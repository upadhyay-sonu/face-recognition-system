"""
Face registration and recognition routes.
Handles face image capture, embedding generation, and face matching.
"""

from fastapi import APIRouter, HTTPException, status, UploadFile, File
from bson import ObjectId
from datetime import datetime
import logging
import base64
from typing import List

from app.schemas import FaceRegistrationStart, FaceRegistrationComplete, FaceEmbeddingResponse
from app.database import get_db
from app.ai_engine.face_recognizer import face_recognizer

logger = logging.getLogger(__name__)
router = APIRouter()


@router.post("/register/start")
async def start_face_registration(data: FaceRegistrationStart):
    """
    Start face registration process for a student.
    
    Args:
        data (FaceRegistrationStart): Student registration data
        
    Returns:
        dict: Registration session information
        
    Raises:
        HTTPException: If student not found
    """
    db = get_db()
    students_collection = db.students
    
    try:
        student_id = ObjectId(data.student_id)
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid student ID"
        )
    
    # Check if student exists
    student = students_collection.find_one({"_id": student_id})
    if not student:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Student not found"
        )
    
    # Create registration session
    session = {
        "_id": ObjectId(),
        "student_id": student_id,
        "started_at": datetime.now(),
        "status": "in_progress",
        "image_count": 0
    }
    
    db.face_registration_sessions.insert_one(session)
    
    return {
        "session_id": str(session["_id"]),
        "student_id": str(student_id),
        "message": "Face registration started. Please capture 20-30 face images.",
        "required_images": 20
    }


@router.post("/register/complete")
async def complete_face_registration(data: FaceRegistrationComplete):
    """
    Complete face registration and generate embeddings.
    
    Args:
        data (FaceRegistrationComplete): Registration completion data with images
        
    Returns:
        FaceEmbeddingResponse: Generated face embeddings
        
    Raises:
        HTTPException: If registration fails
    """
    db = get_db()
    
    try:
        student_id = ObjectId(data.student_id)
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid student ID"
        )
    
    # Validate image count
    if len(data.images) < 20:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Need at least 20 images, got {len(data.images)}"
        )
    
    if len(data.images) > 30:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Maximum 30 images allowed, got {len(data.images)}"
        )
    
    try:
        # Generate face embeddings from images
        # Convert base64 images to numpy arrays and generate embeddings
        embeddings = face_recognizer.generate_embeddings_from_images(
            base64_images=data.images,
            student_id=str(student_id)
        )
        
        if embeddings is None:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Failed to process face images. Ensure clear face images."
            )
        
        # Check if embedding already exists
        embeddings_collection = db.face_embeddings
        existing = embeddings_collection.find_one({"student_id": student_id})
        
        if existing:
            # Update existing embedding
            embeddings_collection.update_one(
                {"student_id": student_id},
                {
                    "$set": {
                        "embedding": embeddings.tolist(),
                        "image_count": len(data.images),
                        "updated_at": datetime.now()
                    }
                }
            )
            embedding_id = str(existing["_id"])
        else:
            # Create new embedding record
            embedding_doc = {
                "_id": ObjectId(),
                "student_id": student_id,
                "embedding": embeddings.tolist(),
                "image_count": len(data.images),
                "created_at": datetime.now(),
                "updated_at": datetime.now()
            }
            result = embeddings_collection.insert_one(embedding_doc)
            embedding_id = str(result.inserted_id)
        
        logger.info(f"Face registration completed for student {student_id}")
        
        return {
            "id": embedding_id,
            "student_id": str(student_id),
            "image_count": len(data.images),
            "created_at": datetime.now()
        }
    
    except Exception as e:
        logger.error(f"Face registration error: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Face registration failed: {str(e)}"
        )


@router.get("/check/{student_id}")
async def check_face_registration(student_id: str):
    """
    Check if student has registered face data.
    
    Args:
        student_id (str): Student ID
        
    Returns:
        dict: Registration status
    """
    db = get_db()
    embeddings_collection = db.face_embeddings
    
    try:
        student_obj_id = ObjectId(student_id)
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid student ID"
        )
    
    embedding = embeddings_collection.find_one({"student_id": student_obj_id})
    
    if embedding:
        return {
            "registered": True,
            "student_id": str(student_obj_id),
            "image_count": embedding.get("image_count", 0),
            "created_at": embedding.get("created_at")
        }
    else:
        return {
            "registered": False,
            "student_id": str(student_obj_id),
            "message": "Student has not registered face data yet"
        }


@router.post("/recognize")
async def recognize_face(embedding: List[float], threshold: float = 0.6):
    """
    Recognize a face from embedding.
    
    Args:
        embedding (List[float]): Face embedding vector
        threshold (float): Similarity threshold (0-1)
        
    Returns:
        dict: Matched student information or unknown face
    """
    db = get_db()
    embeddings_collection = db.face_embeddings
    
    if not embedding or len(embedding) != 128:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid embedding format"
        )
    
    try:
        # Find matching student using embeddings
        match = face_recognizer.find_matching_student(
            embedding=embedding,
            threshold=threshold
        )
        
        if match:
            return {
                "matched": True,
                "student_id": match["student_id"],
                "confidence_score": float(match["similarity"])
            }
        else:
            return {
                "matched": False,
                "message": "Unknown face detected"
            }
    
    except Exception as e:
        logger.error(f"Face recognition error: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Face recognition failed"
        )


@router.get("/", response_model=List[FaceEmbeddingResponse])
async def get_all_face_embeddings(skip: int = 0, limit: int = 50):
    """
    Get all face embeddings (Admin only).
    
    Args:
        skip (int): Skip records
        limit (int): Limit records
        
    Returns:
        List[FaceEmbeddingResponse]: List of embeddings
    """
    db = get_db()
    embeddings_collection = db.face_embeddings
    
    embeddings = list(embeddings_collection.find().skip(skip).limit(limit))
    
    return [
        {
            "id": str(embedding["_id"]),
            "student_id": str(embedding["student_id"]),
            "image_count": embedding.get("image_count", 0),
            "created_at": embedding.get("created_at")
        }
        for embedding in embeddings
    ]


@router.delete("/{student_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_face_embedding(student_id: str):
    """
    Delete face embedding for a student (Admin only).
    
    Args:
        student_id (str): Student ID
        
    Raises:
        HTTPException: If embedding not found
    """
    db = get_db()
    embeddings_collection = db.face_embeddings
    
    try:
        student_obj_id = ObjectId(student_id)
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid student ID"
        )
    
    result = embeddings_collection.delete_one({"student_id": student_obj_id})
    
    if result.deleted_count == 0:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Face embedding not found"
        )
    
    logger.info(f"Face embedding deleted for student {student_id}")
