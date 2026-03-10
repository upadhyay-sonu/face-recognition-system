"""
Student Attendance Registration and Face Recognition Login
Handles user registration with face images and attendance marking
"""

from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel
from datetime import datetime, date
from bson import ObjectId
import logging
import base64
import numpy as np
from io import BytesIO
from PIL import Image

from app.auth import auth_manager
from app.database import get_db
from app.ai_engine.face_recognizer import face_recognizer

logger = logging.getLogger(__name__)
router = APIRouter()


class RegisterUserRequest(BaseModel):
    """Register user with face images"""
    name: str
    email: str
    student_id: str
    images: list  # List of base64 images


class FaceAttendanceRequest(BaseModel):
    """Face attendance login request"""
    image: str  # Base64 encoded image


@router.post("/register-user")
async def register_user(request: RegisterUserRequest):
    """
    Register a new student with face images
    
    Process:
    1. Validate input data
    2. Check if user already exists
    3. Decode and process images
    4. Extract embeddings from images
    5. Store user and embeddings in MongoDB
    6. Return success response
    """
    db = get_db()
    
    try:
        # Validate inputs
        if not request.name.strip():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Name is required"
            )
        
        if not request.email.strip():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Email is required"
            )
        
        if not request.student_id.strip():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Student ID is required"
            )
        
        if not request.images or len(request.images) < 10:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Need 10 images, got {len(request.images) if request.images else 0}"
            )
        
        # Check if email already registered
        existing_user = db.users.find_one({"email": request.email})
        if existing_user:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Email already registered"
            )
        
        # Check if student_id already registered
        existing_student = db.users.find_one({"student_id": request.student_id})
        if existing_student:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Student ID already registered"
            )
        
        logger.info(f"Registering new student: {request.name} ({request.student_id})")
        
        # Generate embeddings from images
        embeddings = face_recognizer.generate_embeddings_from_images(
            base64_images=request.images,
            student_id=request.student_id
        )
        
        if embeddings is None:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Failed to process face images. Ensure clear face images."
            )
        
        # Create user document
        user_id = ObjectId()
        new_user = {
            "_id": user_id,
            "name": request.name,
            "email": request.email,
            "student_id": request.student_id,
            "face_images": request.images[:10],  # Store first 10 images
            "embeddings": embeddings.tolist(),
            "role": "student",
            "is_active": True,
            "created_at": datetime.now(),
            "updated_at": datetime.now()
        }
        
        # Insert user into database
        db.users.insert_one(new_user)
        logger.info(f"User registered: {user_id}")
        
        # Also store embeddings in face_embeddings collection
        try:
            db.face_embeddings.insert_one({
                "_id": ObjectId(),
                "user_id": user_id,
                "student_id": request.student_id,
                "embedding": embeddings.tolist(),
                "image_count": len(request.images),
                "created_at": datetime.now()
            })
        except Exception as e:
            logger.warning(f"Failed to store embeddings: {e}")
        
        return {
            "success": True,
            "message": "👤 User Registered Successfully",
            "user_id": str(user_id),
            "name": request.name,
            "student_id": request.student_id,
            "email": request.email
        }
    
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Registration error: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Registration failed: {str(e)}"
        )


@router.post("/face-attendance")
async def face_attendance(request: FaceAttendanceRequest):
    """
    Mark attendance using face recognition
    
    Process:
    1. Decode base64 image
    2. Detect face using MTCNN
    3. Generate embedding using FaceNet
    4. Compare with stored embeddings (threshold: 0.7)
    5. Mark attendance if recognized
    6. Return response
    """
    db = get_db()
    
    try:
        # Validate image input
        if not request.image:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Image data is required"
            )
        
        # Decode base64 image
        image_data = request.image
        if image_data.startswith('data:image'):
            image_data = image_data.split(',')[1]
        
        try:
            img_bytes = base64.b64decode(image_data)
            image = Image.open(BytesIO(img_bytes))
            img_array = np.array(image)
        except Exception as e:
            logger.error(f"Image decode error: {e}")
            return {
                "recognized": False,
                "detail": "Failed to decode image"
            }
        
        # Detect faces
        faces = face_recognizer.detect_faces(img_array)
        if not faces:
            return {
                "recognized": False,
                "detail": "No face detected"
            }
        
        if len(faces) > 1:
            return {
                "recognized": False,
                "detail": "Multiple faces detected"
            }
        
        logger.info("Face detected successfully")
        
        # Generate embedding
        face_image, box, confidence = faces[0]
        embedding = face_recognizer.generate_embedding(face_image)
        
        if embedding is None:
            return {
                "recognized": False,
                "detail": "Failed to process face"
            }
        
        logger.info(f"Embedding generated: {embedding.shape}")
        
        # Find matching user by comparing embeddings
        all_users = db.users.find({"embeddings": {"$exists": True}})
        
        best_match = None
        best_similarity = 0
        threshold = 0.7
        
        for user in all_users:
            user_embeddings = user.get("embeddings", [])
            if not user_embeddings:
                continue
            
            # Calculate cosine similarity
            user_embedding = np.array(user_embeddings)
            norm_user = np.linalg.norm(user_embedding)
            norm_current = np.linalg.norm(embedding)
            
            if norm_user == 0 or norm_current == 0:
                continue
            
            similarity = np.dot(embedding, user_embedding) / (norm_current * norm_user)
            
            logger.debug(f"Similarity with {user.get('student_id')}: {similarity}")
            
            if similarity > best_similarity:
                best_similarity = similarity
                best_match = user
        
        if best_match is None or best_similarity < threshold:
            logger.warning(f"No matching face found (best similarity: {best_similarity})")
            return {
                "recognized": False,
                "detail": "Face not recognized"
            }
        
        logger.info(f"Face matched: {best_match['student_id']} (similarity: {best_similarity})")
        
        # Check if attendance already marked today
        today = date.today()
        existing_attendance = db.attendance.find_one({
            "student_id": best_match["student_id"],
            "date": today
        })
        
        if existing_attendance:
            return {
                "recognized": True,
                "name": best_match["name"],
                "student_id": best_match["student_id"],
                "email": best_match["email"],
                "attendance_marked": True,
                "message": "Attendance already marked today",
                "token": "attendance_token"
            }
        
        # Insert attendance record
        try:
            db.attendance.insert_one({
                "_id": ObjectId(),
                "student_id": best_match["student_id"],
                "user_id": str(best_match["_id"]),
                "name": best_match["name"],
                "email": best_match["email"],
                "date": today,
                "time": datetime.now(),
                "timestamp": datetime.now(),
                "status": "present",
                "method": "face",
                "confidence": float(best_similarity),
                "created_at": datetime.now()
            })
            logger.info(f"Attendance marked for {best_match['student_id']}")
        except Exception as e:
            logger.warning(f"Failed to mark attendance: {e}")
        
        return {
            "recognized": True,
            "name": best_match["name"],
            "student_id": best_match["student_id"],
            "email": best_match["email"],
            "attendance_marked": True,
            "confidence": float(best_similarity),
            "message": "✅ Attendance Marked Successfully",
            "token": "attendance_token"
        }
    
    except Exception as e:
        logger.error(f"Face attendance error: {e}", exc_info=True)
        return {
            "recognized": False,
            "detail": f"Error: {str(e)}"
        }
