"""
Real-time face recognition routes for attendance marking.
Handles image frame processing, embedding generation, and recognition.
"""

from fastapi import APIRouter, HTTPException, status, File, UploadFile, Form
from bson import ObjectId
from datetime import datetime, timedelta
import logging
import base64
from typing import Optional
import numpy as np

from app.database import get_db
from app.ai_engine.face_recognizer import face_recognizer

logger = logging.getLogger(__name__)
router = APIRouter()


@router.post("/recognize-image")
async def recognize_from_image(
    image: UploadFile = File(...),
    session_id: str = Form(...),
    threshold: float = Form(default=0.6)
):
    """
    Recognize face from uploaded image and mark attendance if matched.
    
    Args:
        image (UploadFile): Face image file
        session_id (str): Current session ID
        threshold (float): Similarity threshold (0-1)
        
    Returns:
        dict: Recognition result with attendance status
    """
    db = get_db()
    
    try:
        # Validate session exists
        try:
            session_obj_id = ObjectId(session_id)
        except Exception:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid session ID"
            )
        
        session = db.class_sessions.find_one({"_id": session_obj_id})
        if not session or session["status"] != "active":
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Session not found or inactive"
            )
        
        # Read image file
        image_bytes = await image.read()
        
        # Detect faces in image
        try:
            # Convert bytes to numpy array for processing
            from PIL import Image
            from io import BytesIO
            
            img = Image.open(BytesIO(image_bytes))
            img_array = np.array(img)
            
            # Detect faces
            faces = face_recognizer.detect_faces(img_array)
            
            if not faces:
                return {
                    "success": False,
                    "message": "No face detected in image",
                    "recognized": [],
                    "unknown_count": 0
                }
            
            recognized_students = []
            
            # Process each detected face
            for face_image, box, confidence in faces:
                try:
                    # Generate embedding for detected face
                    embedding = face_recognizer.generate_embedding(face_image)
                    
                    if embedding is None:
                        continue
                    
                    # Find matching student
                    match = face_recognizer.find_matching_student(
                        embedding=embedding.tolist(),
                        threshold=threshold
                    )
                    
                    if match:
                        student_id = ObjectId(match["student_id"])
                        similarity = float(match["similarity"])
                        
                        # Check for duplicate attendance
                        existing = db.attendance.find_one({
                            "student_id": student_id,
                            "session_id": session_obj_id
                        })
                        
                        if not existing:
                            # Determine status (present/late)
                            session_start = session["start_time"]
                            current_time = datetime.now()
                            grace_period = timedelta(minutes=10)
                            status_val = "late" if (current_time - session_start) > grace_period else "present"
                            
                            # Create attendance record
                            attendance_record = {
                                "_id": ObjectId(),
                                "student_id": student_id,
                                "session_id": session_obj_id,
                                "status": status_val,
                                "timestamp": current_time,
                                "confidence_score": similarity,
                                "detected_box": box.tolist(),
                                "created_at": datetime.now()
                            }
                            
                            db.attendance.insert_one(attendance_record)
                            logger.info(f"Attendance marked for student {student_id}: {status_val}")
                            
                            recognized_students.append({
                                "student_id": str(student_id),
                                "status": status_val,
                                "confidence": similarity,
                                "timestamp": current_time,
                                "is_new": True
                            })
                        else:
                            # Already marked for this session
                            recognized_students.append({
                                "student_id": str(student_id),
                                "status": existing["status"],
                                "confidence": existing["confidence_score"],
                                "timestamp": existing["timestamp"],
                                "is_new": False
                            })
                    
                except Exception as e:
                    logger.error(f"Failed to process detected face: {e}")
                    continue
            
            return {
                "success": True,
                "recognized": recognized_students,
                "unknown_count": max(0, len(faces) - len(recognized_students)),
                "total_faces": len(faces),
                "timestamp": datetime.now()
            }
        
        except Exception as e:
            logger.error(f"Image processing error: {e}")
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=f"Failed to process image: {str(e)}"
            )
    
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Recognition error: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Face recognition failed"
        )


@router.post("/recognize-base64")
async def recognize_from_base64(
    image_data: str,
    session_id: str,
    threshold: float = 0.6
):
    """
    Recognize face from base64 encoded image.
    
    Args:
        image_data (str): Base64 encoded image
        session_id (str): Current session ID
        threshold (float): Similarity threshold
        
    Returns:
        dict: Recognition result
    """
    db = get_db()
    
    try:
        # Validate session
        try:
            session_obj_id = ObjectId(session_id)
        except Exception:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid session ID"
            )
        
        session = db.class_sessions.find_one({"_id": session_obj_id})
        if not session or session["status"] != "active":
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Session not found or inactive"
            )
        
        # Decode base64 image
        img_array = face_recognizer.decode_base64_image(image_data)
        
        if img_array is None:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid image format"
            )
        
        # Detect faces
        faces = face_recognizer.detect_faces(img_array)
        
        if not faces:
            return {
                "success": False,
                "message": "No face detected",
                "recognized": [],
                "timestamp": datetime.now()
            }
        
        recognized_students = []
        
        # Process each face
        for face_image, box, conf in faces:
            try:
                embedding = face_recognizer.generate_embedding(face_image)
                
                if embedding is None:
                    continue
                
                match = face_recognizer.find_matching_student(
                    embedding=embedding.tolist(),
                    threshold=threshold
                )
                
                if match:
                    student_id = ObjectId(match["student_id"])
                    similarity = float(match["similarity"])
                    
                    # Check for duplicate
                    existing = db.attendance.find_one({
                        "student_id": student_id,
                        "session_id": session_obj_id
                    })
                    
                    if not existing:
                        # Mark attendance
                        session_start = session["start_time"]
                        current_time = datetime.now()
                        grace_period = timedelta(minutes=10)
                        status_val = "late" if (current_time - session_start) > grace_period else "present"
                        
                        db.attendance.insert_one({
                            "_id": ObjectId(),
                            "student_id": student_id,
                            "session_id": session_obj_id,
                            "status": status_val,
                            "timestamp": current_time,
                            "confidence_score": similarity,
                            "created_at": datetime.now()
                        })
                        
                        recognized_students.append({
                            "student_id": str(student_id),
                            "status": status_val,
                            "confidence": similarity,
                            "is_new": True
                        })
                    else:
                        recognized_students.append({
                            "student_id": str(student_id),
                            "status": existing["status"],
                            "confidence": existing["confidence_score"],
                            "is_new": False
                        })
            
            except Exception as e:
                logger.error(f"Face processing error: {e}")
                continue
        
        return {
            "success": True,
            "recognized": recognized_students,
            "timestamp": datetime.now()
        }
    
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Recognition error: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Recognition failed"
        )


@router.get("/session-stats/{session_id}")
async def get_session_stats(session_id: str):
    """
    Get real-time session statistics for dashboard update.
    
    Args:
        session_id (str): Session ID
        
    Returns:
        dict: Session statistics
    """
    db = get_db()
    
    try:
        session_obj_id = ObjectId(session_id)
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid session ID"
        )
    
    session = db.class_sessions.find_one({"_id": session_obj_id})
    if not session:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Session not found"
        )
    
    # Get attendance records
    records = list(db.attendance.find({"session_id": session_obj_id}))
    
    present_count = sum(1 for r in records if r["status"] == "present")
    late_count = sum(1 for r in records if r["status"] == "late")
    absent_count = sum(1 for r in records if r["status"] == "absent")
    
    # Get enrolled students
    enrollments = list(db.enrollments.find({"course_id": session["course_id"]}))
    total_students = len(enrollments)
    
    return {
        "session_id": str(session_obj_id),
        "status": session["status"],
        "total_students": total_students,
        "present_count": present_count,
        "late_count": late_count,
        "absent_count": absent_count,
        "marked_count": present_count + late_count + absent_count,
        "pending_count": max(0, total_students - (present_count + late_count + absent_count)),
        "attendance_percentage": (
            ((present_count + late_count) / total_students * 100) 
            if total_students > 0 else 0
        ),
        "timestamp": datetime.now()
    }
