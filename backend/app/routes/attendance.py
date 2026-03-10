"""
Attendance marking and session management routes.
Handles class session creation, attendance marking, and reports.
"""

from fastapi import APIRouter, HTTPException, status
from bson import ObjectId
from datetime import datetime, timedelta
from typing import List, Optional
import logging
import json

from app.schemas import (
    ClassSessionCreate, ClassSessionResponse, AttendanceStatus,
    AttendanceRecord, AttendanceResponse, AttendanceMarkRequest,
    ClassSessionEnd, StudentAttendanceHistory, ClassSessionReport,
    AttendanceReportSummary
)
from app.database import get_db
from app.ai_engine.face_recognizer import face_recognizer

logger = logging.getLogger(__name__)
router = APIRouter()


@router.post("/start-session", response_model=ClassSessionResponse)
async def start_attendance_session(session_data: ClassSessionCreate):
    """
    Start a new attendance session (Teacher only).
    
    Args:
        session_data (ClassSessionCreate): Session creation data
        
    Returns:
        ClassSessionResponse: Created session information
        
    Raises:
        HTTPException: If course or teacher not found
    """
    db = get_db()
    
    try:
        course_id = ObjectId(session_data.course_id)
        teacher_id = ObjectId(session_data.teacher_id)
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid course or teacher ID"
        )
    
    # Verify course exists
    course = db.courses.find_one({"_id": course_id})
    if not course:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Course not found"
        )
    
    # Create session
    session = {
        "_id": ObjectId(),
        "session_id": f"SESSION-{datetime.now().strftime('%Y%m%d%H%M%S')}",
        "course_id": course_id,
        "teacher_id": teacher_id,
        "classroom": session_data.classroom,
        "status": "active",
        "start_time": datetime.now(),
        "end_time": None,
        "created_at": datetime.now()
    }
    
    result = db.class_sessions.insert_one(session)
    
    logger.info(f"Attendance session started: {session['session_id']}")
    
    return {
        "id": str(result.inserted_id),
        "session_id": session["session_id"],
        "course_id": str(course_id),
        "teacher_id": str(teacher_id),
        "classroom": session_data.classroom,
        "status": "active",
        "start_time": session["start_time"],
        "end_time": None
    }


@router.post("/end-session/{session_id}")
async def end_attendance_session(session_id: str):
    """
    End an active attendance session (Teacher only).
    
    Args:
        session_id (str): Session ID
        
    Returns:
        dict: Session end confirmation
        
    Raises:
        HTTPException: If session not found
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
    
    # Update session
    end_time = datetime.now()
    db.class_sessions.update_one(
        {"_id": session_obj_id},
        {
            "$set": {
                "status": "completed",
                "end_time": end_time
            }
        }
    )
    
    # Mark absent students who didn't mark attendance
    enrolled_students = db.enrollments.find({"course_id": session["course_id"]})
    for enrollment in enrolled_students:
        student_id = enrollment["student_id"]
        
        # Check if already marked
        existing = db.attendance.find_one({
            "student_id": student_id,
            "session_id": session_obj_id
        })
        
        if not existing:
            # Mark as absent
            db.attendance.insert_one({
                "_id": ObjectId(),
                "student_id": student_id,
                "session_id": session_obj_id,
                "status": "absent",
                "timestamp": end_time,
                "confidence_score": 0.0,
                "created_at": datetime.now()
            })
    
    logger.info(f"Attendance session ended: {session['session_id']}")
    
    return {
        "message": "Session ended successfully",
        "session_id": str(session_obj_id),
        "end_time": end_time
    }


@router.post("/mark", response_model=AttendanceResponse)
async def mark_attendance(attendance_data: AttendanceMarkRequest):
    """
    Mark attendance for a recognized student.
    
    Args:
        attendance_data (AttendanceMarkRequest): Attendance marking data
        
    Returns:
        AttendanceResponse: Attendance record
        
    Raises:
        HTTPException: If session or student not found
    """
    db = get_db()
    
    try:
        session_id = ObjectId(attendance_data.session_id)
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid session ID"
        )
    
    # Verify session exists and is active
    session = db.class_sessions.find_one({"_id": session_id})
    if not session:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Session not found"
        )
    
    if session["status"] != "active":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Session is not active"
        )
    
    # Find matching student from embedding
    from app.ai_engine.face_recognizer import face_recognizer
    
    match = face_recognizer.find_matching_student(
        embedding=attendance_data.embedding,
        threshold=attendance_data.confidence_threshold
    )
    
    if not match:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No matching student found"
        )
    
    student_id = ObjectId(match["student_id"])
    confidence_score = float(match["similarity"])
    
    # Check for duplicate attendance
    existing_attendance = db.attendance.find_one({
        "student_id": student_id,
        "session_id": session_id
    })
    
    if existing_attendance:
        return {
            "id": str(existing_attendance["_id"]),
            "student_id": str(student_id),
            "session_id": str(session_id),
            "status": existing_attendance["status"],
            "timestamp": existing_attendance["timestamp"],
            "confidence_score": existing_attendance["confidence_score"]
        }
    
    # Determine status (present or late)
    session_start = session["start_time"]
    current_time = datetime.now()
    
    # If more than 10 minutes after start, mark as late
    grace_period = timedelta(minutes=10)
    status_val = "late" if (current_time - session_start) > grace_period else "present"
    
    # Create attendance record
    attendance_record = {
        "_id": ObjectId(),
        "student_id": student_id,
        "session_id": session_id,
        "status": status_val,
        "timestamp": current_time,
        "confidence_score": confidence_score,
        "face_image_path": attendance_data.image_path,
        "created_at": datetime.now()
    }
    
    result = db.attendance.insert_one(attendance_record)
    
    logger.info(f"Attendance marked for student {student_id}: {status_val}")
    
    return {
        "id": str(result.inserted_id),
        "student_id": str(student_id),
        "session_id": str(session_id),
        "status": status_val,
        "timestamp": current_time,
        "confidence_score": confidence_score
    }


@router.get("/session/{session_id}", response_model=ClassSessionReport)
async def get_session_report(session_id: str):
    """
    Get detailed report for a class session.
    
    Args:
        session_id (str): Session ID
        
    Returns:
        ClassSessionReport: Session attendance report
        
    Raises:
        HTTPException: If session not found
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
    
    # Get attendance records for session
    attendance_records = list(db.attendance.find({"session_id": session_obj_id}))
    
    # Count statuses
    present_count = sum(1 for r in attendance_records if r["status"] == "present")
    late_count = sum(1 for r in attendance_records if r["status"] == "late")
    absent_count = sum(1 for r in attendance_records if r["status"] == "absent")
    
    # Get total enrolled students
    enrollments = list(db.enrollments.find({"course_id": session["course_id"]}))
    total_students = len(enrollments)
    
    return {
        "session_id": str(session_obj_id),
        "course_id": str(session["course_id"]),
        "teacher_id": str(session["teacher_id"]),
        "start_time": session["start_time"],
        "end_time": session.get("end_time"),
        "total_students": total_students,
        "present_count": present_count,
        "late_count": late_count,
        "absent_count": absent_count,
        "attendance_records": [
            {
                "id": str(r["_id"]),
                "student_id": str(r["student_id"]),
                "session_id": str(r["session_id"]),
                "status": r["status"],
                "timestamp": r["timestamp"],
                "confidence_score": r["confidence_score"]
            }
            for r in attendance_records
        ]
    }


@router.get("/report/student/{student_id}", response_model=StudentAttendanceHistory)
async def get_student_attendance_report(student_id: str, course_id: Optional[str] = None):
    """
    Get attendance history for a student.
    
    Args:
        student_id (str): Student ID
        course_id (Optional[str]): Filter by course
        
    Returns:
        StudentAttendanceHistory: Student attendance report
    """
    db = get_db()
    
    try:
        student_obj_id = ObjectId(student_id)
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid student ID"
        )
    
    # Build query
    query = {"student_id": student_obj_id}
    if course_id:
        try:
            course_obj_id = ObjectId(course_id)
            # Get sessions for the course
            sessions = list(db.class_sessions.find({"course_id": course_obj_id}))
            session_ids = [s["_id"] for s in sessions]
            query["session_id"] = {"$in": session_ids}
        except Exception:
            pass
    
    # Get attendance records
    records = list(db.attendance.find(query).sort("timestamp", -1))
    
    # Calculate summary
    present_count = sum(1 for r in records if r["status"] == "present")
    late_count = sum(1 for r in records if r["status"] == "late")
    absent_count = sum(1 for r in records if r["status"] == "absent")
    total_sessions = len(records)
    
    attendance_percentage = (
        ((present_count + late_count) / total_sessions * 100) if total_sessions > 0 else 0
    )
    
    return {
        "student_id": str(student_obj_id),
        "records": [
            {
                "id": str(r["_id"]),
                "student_id": str(r["student_id"]),
                "session_id": str(r["session_id"]),
                "status": r["status"],
                "timestamp": r["timestamp"],
                "confidence_score": r["confidence_score"]
            }
            for r in records
        ],
        "summary": {
            "total_sessions": total_sessions,
            "present_count": present_count,
            "late_count": late_count,
            "absent_count": absent_count,
            "attendance_percentage": attendance_percentage
        }
    }


@router.get("/report/course/{course_id}")
async def get_course_attendance_report(course_id: str, start_date: Optional[datetime] = None, end_date: Optional[datetime] = None):
    """
    Get attendance report for a course.
    
    Args:
        course_id (str): Course ID
        start_date (Optional[datetime]): Filter from date
        end_date (Optional[datetime]): Filter to date
        
    Returns:
        dict: Course attendance report with statistics
    """
    db = get_db()
    
    try:
        course_obj_id = ObjectId(course_id)
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid course ID"
        )
    
    # Get all sessions for the course
    sessions = list(db.class_sessions.find({"course_id": course_obj_id}))
    
    # Aggregate attendance data
    student_stats = {}
    
    for session in sessions:
        attendance_records = list(db.attendance.find({"session_id": session["_id"]}))
        
        for record in attendance_records:
            student_id = str(record["student_id"])
            if student_id not in student_stats:
                student_stats[student_id] = {
                    "present": 0,
                    "late": 0,
                    "absent": 0
                }
            
            student_stats[student_id][record["status"]] += 1
    
    # Calculate percentages
    for student_id in student_stats:
        stats = student_stats[student_id]
        total = sum(stats.values())
        stats["percentage"] = ((stats["present"] + stats["late"]) / total * 100) if total > 0 else 0
    
    return {
        "course_id": str(course_obj_id),
        "total_sessions": len(sessions),
        "student_statistics": student_stats
    }


# ============ FACE RECOGNITION BASED ATTENDANCE ============

@router.post("/mark-by-face/{session_id}")
async def mark_attendance_by_face(session_id: str, image_data: str, confidence_threshold: float = 0.6):
    """
    Mark attendance using face recognition from camera frame.
    
    Flow:
    1. Receive base64 encoded camera frame
    2. Detect face(s) in frame
    3. Generate embeddings for detected faces
    4. Match against student database
    5. Mark attendance for matched students
    6. Prevent duplicate attendance
    
    Args:
        session_id (str): Active session ID
        image_data (str): Base64 encoded camera frame
        confidence_threshold (float): Minimum similarity threshold (0-1)
        
    Returns:
        dict: List of recognized students and their attendance status
        
    Raises:
        HTTPException: If session invalid or marking fails
    """
    db = get_db()
    
    try:
        session_obj_id = ObjectId(session_id)
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid session ID"
        )
    
    # Verify session is active
    session = db.class_sessions.find_one({"_id": session_obj_id})
    if not session:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Session not found"
        )
    
    if session["status"] != "active":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Session is not active"
        )
    
    # Decode image
    img_array = face_recognizer.decode_base64_image(image_data)
    if img_array is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Failed to decode image"
        )
    
    # Detect all faces in frame
    faces = face_recognizer.detect_faces(img_array)
    if not faces:
        return {
            "session_id": session_id,
            "timestamp": datetime.now(),
            "recognized_students": [],
            "message": "No faces detected in frame"
        }
    
    recognized_students = []
    current_time = datetime.now()
    grace_period = timedelta(minutes=10)
    
    # Process each detected face
    for face_image, box, face_confidence in faces:
        try:
            # Generate embedding for this face
            embedding = face_recognizer.generate_embedding(face_image)
            if embedding is None:
                logger.warning("Failed to generate embedding for detected face")
                continue
            
            # Find matching student
            match = face_recognizer.find_matching_student(
                embedding=embedding.tolist(),
                threshold=confidence_threshold
            )
            
            if not match:
                # Unknown face
                logger.info("Unknown face detected")
                recognized_students.append({
                    "student_id": None,
                    "name": "Unknown",
                    "status": "unknown",
                    "confidence_score": 0.0,
                    "timestamp": current_time
                })
                continue
            
            student_id = ObjectId(match["student_id"])
            confidence_score = float(match["similarity"])
            
            # Check for duplicate attendance
            existing = db.attendance.find_one({
                "student_id": student_id,
                "session_id": session_obj_id
            })
            
            if existing:
                # Already marked
                student = db.students.find_one({"_id": student_id})
                user = db.users.find_one({"_id": student["user_id"]}) if student else None
                
                recognized_students.append({
                    "student_id": str(student_id),
                    "name": f"{user['first_name']} {user['last_name']}" if user else "Unknown",
                    "status": existing["status"],
                    "confidence_score": confidence_score,
                    "timestamp": existing["timestamp"],
                    "duplicate": True
                })
                continue
            
            # Determine status (present or late)
            session_start = session["start_time"]
            status_val = "late" if (current_time - session_start) > grace_period else "present"
            
            # Mark attendance
            attendance_record = {
                "_id": ObjectId(),
                "student_id": student_id,
                "session_id": session_obj_id,
                "status": status_val,
                "timestamp": current_time,
                "confidence_score": confidence_score,
                "face_detected": True,
                "created_at": datetime.now()
            }
            
            db.attendance.insert_one(attendance_record)
            
            # Get student info
            student = db.students.find_one({"_id": student_id})
            user = db.users.find_one({"_id": student["user_id"]}) if student else None
            
            recognized_students.append({
                "student_id": str(student_id),
                "name": f"{user['first_name']} {user['last_name']}" if user else "Unknown",
                "status": status_val,
                "confidence_score": confidence_score,
                "timestamp": current_time
            })
            
            logger.info(f"Attendance marked for {student_id}: {status_val}")
        
        except Exception as e:
            logger.error(f"Error processing face: {e}")
            continue
    
    return {
        "session_id": session_id,
        "timestamp": current_time,
        "recognized_students": recognized_students,
        "total_faces": len(faces),
        "total_recognized": len([s for s in recognized_students if s.get("student_id")])
    }


@router.get("/session/{session_id}/live")
async def get_live_session_status(session_id: str):
    """
    Get live attendance status for active session.
    Used for real-time dashboard during attendance marking.
    
    Args:
        session_id (str): Session ID
        
    Returns:
        dict: Live attendance status with recognized students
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
    
    # Get attendance records for this session
    attendance_records = list(db.attendance.find({"session_id": session_obj_id}))
    
    # Get enrolled students
    enrollments = list(db.enrollments.find({"course_id": session["course_id"]}))
    total_enrolled = len(enrollments)
    
    # Count statuses
    present_count = sum(1 for r in attendance_records if r["status"] == "present")
    late_count = sum(1 for r in attendance_records if r["status"] == "late")
    absent_count = sum(1 for r in attendance_records if r["status"] == "absent")
    
    # Get recognized student details
    recognized_students = []
    for record in attendance_records:
        student_id = record["student_id"]
        student = db.students.find_one({"_id": student_id})
        user = db.users.find_one({"_id": student["user_id"]}) if student else None
        
        if user:
            recognized_students.append({
                "student_id": str(student_id),
                "name": f"{user['first_name']} {user['last_name']}",
                "status": record["status"],
                "confidence_score": record.get("confidence_score", 0),
                "timestamp": record["timestamp"]
            })
    
    return {
        "session_id": session_id,
        "course_id": str(session["course_id"]),
        "status": session["status"],
        "start_time": session["start_time"],
        "total_enrolled": total_enrolled,
        "present_count": present_count,
        "late_count": late_count,
        "absent_count": absent_count,
        "marked_count": present_count + late_count + absent_count,
        "pending_count": total_enrolled - (present_count + late_count + absent_count),
        "recognized_students": recognized_students
    }
