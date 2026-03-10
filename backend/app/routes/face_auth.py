"""
Face Recognition Authentication
Handles face-based login and user authentication
"""

from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel
import logging
from datetime import datetime
from bson import ObjectId
import base64
import numpy as np
from io import BytesIO
from PIL import Image

from app.auth import auth_manager
from app.database import get_db
from app.ai_engine.face_recognizer import face_recognizer

logger = logging.getLogger(__name__)
router = APIRouter()


class FaceLoginRequest(BaseModel):
    """Face login request schema"""
    image: str  # Base64 encoded image


@router.post("/face-login")
async def face_login(request: FaceLoginRequest):
    """
    Authenticate user using face recognition
    
    Process:
    1. Decode base64 image
    2. Detect face using MTCNN
    3. Generate embedding using FaceNet
    4. Compare with stored embeddings
    5. Mark attendance if match found
    6. Return JWT token
    """
    db = get_db()
    
    try:
        # Step 1: Decode image
        # Support both 'image' and 'image_data' field names
        image_input = request.image or request.image_data
        
        if not image_input:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="❌ Image data is required"
            )
        
        # Remove data URL prefix if present
        image_data = image_input
        if image_data.startswith('data:image'):
            image_data = image_data.split(',')[1]
        
        try:
            img_bytes = base64.b64decode(image_data)
            image = Image.open(BytesIO(img_bytes))
            img_array = np.array(image)
        except Exception as e:
            logger.error(f"Image decode error: {e}")
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="❌ Failed to decode image"
            )
        
        logger.info("Image decoded successfully")
        
        # Step 2: Detect faces
        faces = face_recognizer.detect_faces(img_array)
        
        if not faces:
            logger.warning("No faces detected in image")
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="❌ No face detected. Please provide a clear face image."
            )
        
        if len(faces) > 1:
            logger.warning(f"Multiple faces detected: {len(faces)}")
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="❌ Multiple faces detected. Please provide single face."
            )
        
        logger.info("Face detected successfully")
        
        # Step 3: Generate embedding
        face_image, box, confidence = faces[0]
        
        embedding = face_recognizer.generate_embedding(face_image)
        if embedding is None:
            logger.error("Failed to generate embedding")
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="❌ Failed to process face. Poor image quality."
            )
        
        logger.info(f"Embedding generated: {embedding.shape}")
        
        # Step 4: Find matching student
        match = face_recognizer.find_matching_student(
            embedding=embedding.tolist(),
            threshold=0.7
        )
        
        if not match:
            logger.warning("No matching face found - user not registered")
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="❌ Face not registered. Please register your face first."
            )
        
        logger.info(f"Face matched: {match['student_id']}")
        
        # Step 5: Get student information
        try:
            student_id = ObjectId(match['student_id'])
        except Exception:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="❌ Invalid student ID format"
            )
        
        student = db.students.find_one({"_id": student_id})
        if not student:
            logger.error(f"Student not found: {student_id}")
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="❌ Student profile not found"
            )
        
        # Get associated user
        user = db.users.find_one({"_id": student.get("user_id")})
        if not user:
            logger.error(f"User not found for student: {student_id}")
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="❌ User profile not found"
            )
        
        # Check if user is active
        if not user.get("is_active", True):
            logger.warning(f"Inactive user login attempt: {user['email']}")
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="❌ User account is inactive"
            )
        
        # Step 6: Generate JWT token
        access_token = auth_manager.create_access_token(
            user_id=str(user["_id"]),
            role=user.get("role", "student")
        )
        
        # Log login attempt
        try:
            db.login_logs.insert_one({
                "_id": ObjectId(),
                "user_id": user["_id"],
                "login_method": "face_recognition",
                "confidence_score": match.get("similarity", 0),
                "timestamp": datetime.now(),
                "success": True
            })
        except Exception as e:
            logger.warning(f"Failed to log login: {e}")
        
        # Step 7: Mark attendance automatically (daily attendance)
        try:
            from datetime import date
            today = date.today()
            
            # Check if attendance is already marked today
            existing_attendance = db.attendance.find_one({
                "student_id": student_id,
                "date": today
            })
            
            if not existing_attendance:
                # Mark attendance with MongoDB schema
                db.attendance.insert_one({
                    "_id": ObjectId(),
                    "student_id": str(student_id),
                    "name": f"{user.get('first_name', '')} {user.get('last_name', '')}".strip(),
                    "timestamp": datetime.now(),
                    "date": today,
                    "status": "present",
                    "method": "face",
                    "confidence_score": match.get("similarity", 0),
                    "created_at": datetime.now()
                })
                logger.info(f"Attendance marked for student {student_id}")
            else:
                logger.info(f"Attendance already marked for student {student_id} today")
        except Exception as e:
            logger.warning(f"Failed to mark attendance: {e}")
        
        logger.info(f"User {user['email']} logged in via face recognition")
        
        return {
            "token": access_token,
            "access_token": access_token,
            "token_type": "bearer",
            "user_id": str(user["_id"]),
            "student_id": str(student_id),
            "name": f"{user.get('first_name', '')} {user.get('last_name', '')}".strip(),
            "email": user["email"],
            "role": user.get("role", "student"),
            "login_method": "face",
            "confidence": match.get("similarity", 0),
            "message": "✓ Face recognized. ✓ Attendance marked successfully."
        }
    
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Face login error: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"❌ Face login failed: {str(e)}"
        )


@router.post("/face-register")
async def register_face(student_id: str, images: list):
    """
    Register student's face with multiple images
    
    Args:
        student_id: Student ID
        images: List of base64 encoded face images (5-10 images)
    """
    db = get_db()
    
    try:
        student_obj_id = ObjectId(student_id)
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="❌ Invalid student ID"
        )
    
    # Validate image count
    if len(images) < 5:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"❌ Need at least 5 images, got {len(images)}"
        )
    
    if len(images) > 10:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"❌ Maximum 10 images allowed, got {len(images)}"
        )
    
    try:
        # Generate embeddings from all images
        embeddings = face_recognizer.generate_embeddings_from_images(
            base64_images=images,
            student_id=str(student_obj_id)
        )
        
        if embeddings is None:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="❌ Failed to process face images. Ensure clear face images."
            )
        
        # Store or update embedding
        face_data = {
            "student_id": student_obj_id,
            "embedding": embeddings.tolist(),
            "image_count": len(images),
            "created_at": datetime.now(),
            "updated_at": datetime.now()
        }
        
        result = db.face_embeddings.update_one(
            {"student_id": student_obj_id},
            {"$set": face_data},
            upsert=True
        )
        
        logger.info(f"Face registered for student {student_obj_id}")
        
        return {
            "message": "✓ Face registration successful",
            "student_id": str(student_obj_id),
            "images_captured": len(images),
            "status": "registered"
        }
    
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Face registration error: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"❌ Face registration failed: {str(e)}"
        )


@router.get("/face-check/{student_id}")
async def check_face_registration(student_id: str):
    """
    Check if student has registered face
    """
    db = get_db()
    
    try:
        student_obj_id = ObjectId(student_id)
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="❌ Invalid student ID"
        )
    
    embedding = db.face_embeddings.find_one({"student_id": student_obj_id})
    
    if embedding:
        return {
            "registered": True,
            "student_id": str(student_obj_id),
            "images_count": embedding.get("image_count", 0),
            "message": "✓ Face is registered"
        }
    else:
        return {
            "registered": False,
            "student_id": str(student_obj_id),
            "message": "❌ Face not registered yet"
        }
