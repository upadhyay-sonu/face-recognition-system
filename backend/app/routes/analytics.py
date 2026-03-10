"""
Analytics and dashboard routes.
Provides statistics and insights for all roles.
"""

from fastapi import APIRouter, HTTPException, status
from bson import ObjectId
from datetime import datetime, timedelta
from typing import Optional, List
import logging

from app.schemas import DashboardStats, AttendanceTrend
from app.database import get_db

logger = logging.getLogger(__name__)
router = APIRouter()


@router.get("/dashboard/admin", response_model=DashboardStats)
async def get_admin_dashboard():
    """
    Get admin dashboard statistics.
    
    Returns:
        DashboardStats: Overall system statistics
    """
    db = get_db()
    
    # Count users by role
    admin_count = db.users.count_documents({"role": "admin"})
    teacher_count = db.users.count_documents({"role": "teacher"})
    student_count = db.users.count_documents({"role": "student"})
    total_users = admin_count + teacher_count + student_count
    
    # Count courses
    total_courses = db.courses.count_documents({})
    
    # Count today's sessions
    today_start = datetime.now().replace(hour=0, minute=0, second=0, microsecond=0)
    today_sessions = db.class_sessions.count_documents({
        "start_time": {"$gte": today_start}
    })
    
    # Count today's marked attendance
    today_attendance = db.attendance.count_documents({
        "created_at": {"$gte": today_start}
    })
    
    return {
        "total_users": total_users,
        "total_teachers": teacher_count,
        "total_students": student_count,
        "total_courses": total_courses,
        "today_sessions": today_sessions,
        "today_marked_attendance": today_attendance
    }


@router.get("/dashboard/teacher/{teacher_id}")
async def get_teacher_dashboard(teacher_id: str):
    """
    Get teacher dashboard with today's classes.
    
    Args:
        teacher_id (str): Teacher ID
        
    Returns:
        dict: Teacher dashboard data
    """
    db = get_db()
    
    try:
        teacher_obj_id = ObjectId(teacher_id)
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid teacher ID"
        )
    
    # Get teacher info
    teacher = db.users.find_one({"_id": teacher_obj_id, "role": "teacher"})
    if not teacher:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Teacher not found"
        )
    
    # Get today's classes from timetable
    today = datetime.now().strftime("%A").lower()
    
    today_timetable = list(db.timetable.find({"day": today}))
    
    # Get courses taught by this teacher
    teacher_courses = list(db.courses.find({"teacher_id": teacher_obj_id}))
    course_ids = [c["_id"] for c in teacher_courses]
    
    # Filter today's classes for this teacher
    today_classes = [
        t for t in today_timetable
        if t["course_id"] in course_ids
    ]
    
    # Get active sessions for today
    today_start = datetime.now().replace(hour=0, minute=0, second=0, microsecond=0)
    today_sessions = list(db.class_sessions.find({
        "teacher_id": teacher_obj_id,
        "start_time": {"$gte": today_start},
        "status": "active"
    }))
    
    return {
        "teacher_id": str(teacher_obj_id),
        "teacher_name": f"{teacher['first_name']} {teacher['last_name']}",
        "total_courses": len(teacher_courses),
        "today_classes": [
            {
                "course_id": str(t["course_id"]),
                "course_name": next(
                    (c["course_name"] for c in teacher_courses if c["_id"] == t["course_id"]),
                    "Unknown"
                ),
                "classroom": t["classroom"],
                "start_time": t["start_time"],
                "end_time": t["end_time"]
            }
            for t in today_classes
        ],
        "active_sessions": len(today_sessions),
        "sessions": [
            {
                "session_id": str(s["_id"]),
                "session_code": s["session_id"],
                "course_id": str(s["course_id"]),
                "started_at": s["start_time"],
                "status": s["status"]
            }
            for s in today_sessions
        ]
    }


@router.get("/dashboard/student/{student_id}")
async def get_student_dashboard(student_id: str):
    """
    Get student dashboard with attendance info.
    
    Args:
        student_id (str): Student ID
        
    Returns:
        dict: Student dashboard data
    """
    db = get_db()
    
    try:
        student_obj_id = ObjectId(student_id)
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid student ID"
        )
    
    # Get student info
    student = db.students.find_one({"_id": student_obj_id})
    if not student:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Student not found"
        )
    
    user = db.users.find_one({"_id": student["user_id"]})
    
    # Get enrolled courses
    enrollments = list(db.enrollments.find({"student_id": student_obj_id}))
    
    course_attendance = []
    for enrollment in enrollments:
        course = db.courses.find_one({"_id": enrollment["course_id"]})
        
        # Get attendance records for this course
        sessions = list(db.class_sessions.find({"course_id": enrollment["course_id"]}))
        session_ids = [s["_id"] for s in sessions]
        
        attendance_records = list(db.attendance.find({
            "student_id": student_obj_id,
            "session_id": {"$in": session_ids}
        }))
        
        present = sum(1 for r in attendance_records if r["status"] == "present")
        late = sum(1 for r in attendance_records if r["status"] == "late")
        absent = sum(1 for r in attendance_records if r["status"] == "absent")
        total = len(attendance_records)
        
        percentage = (
            ((present + late) / total * 100) if total > 0 else 0
        )
        
        course_attendance.append({
            "course_id": str(enrollment["course_id"]),
            "course_code": course["course_code"],
            "course_name": course["course_name"],
            "total_classes": len(sessions),
            "present": present,
            "late": late,
            "absent": absent,
            "attendance_percentage": round(percentage, 2)
        })
    
    # Get face registration status
    face_embedding = db.face_embeddings.find_one({"student_id": student_obj_id})
    
    return {
        "student_id": str(student_obj_id),
        "student_name": f"{user['first_name']} {user['last_name']}",
        "enrollment_number": student["enrollment_number"],
        "batch": student["batch"],
        "department": student["department"],
        "face_registered": face_embedding is not None,
        "enrolled_courses": len(enrollments),
        "course_attendance": course_attendance
    }


@router.get("/attendance/trends")
async def get_attendance_trends(
    days: int = 30,
    course_id: Optional[str] = None
) -> List[AttendanceTrend]:
    """
    Get attendance trends over time.
    
    Args:
        days (int): Number of days to analyze
        course_id (Optional[str]): Filter by course
        
    Returns:
        List[AttendanceTrend]: Daily attendance trends
    """
    db = get_db()
    
    # Calculate date range
    end_date = datetime.now()
    start_date = end_date - timedelta(days=days)
    
    # Build query
    query = {
        "created_at": {
            "$gte": start_date,
            "$lte": end_date
        }
    }
    
    if course_id:
        try:
            course_obj_id = ObjectId(course_id)
            sessions = list(db.class_sessions.find({"course_id": course_obj_id}))
            session_ids = [s["_id"] for s in sessions]
            query["session_id"] = {"$in": session_ids}
        except Exception:
            pass
    
    # Get attendance records
    records = list(db.attendance.find(query))
    
    # Group by date
    daily_stats = {}
    for record in records:
        date_key = record["created_at"].date().isoformat()
        
        if date_key not in daily_stats:
            daily_stats[date_key] = {
                "date": record["created_at"].date(),
                "total_sessions": 0,
                "present_count": 0,
                "marked_count": 0
            }
        
        daily_stats[date_key]["marked_count"] += 1
        if record["status"] in ["present", "late"]:
            daily_stats[date_key]["present_count"] += 1
    
    # Count unique sessions per day
    for record in records:
        date_key = record["created_at"].date().isoformat()
        # This is simplified; a more accurate count would need session grouping
    
    # Convert to list
    trends = []
    for date_key in sorted(daily_stats.keys()):
        stats = daily_stats[date_key]
        total = stats["marked_count"] if stats["marked_count"] > 0 else 1
        
        trends.append({
            "date": datetime.combine(stats["date"], datetime.min.time()),
            "total_sessions": stats["total_sessions"],
            "present_count": stats["present_count"],
            "attendance_percentage": round(
                (stats["present_count"] / total * 100) if total > 0 else 0,
                2
            )
        })
    
    return trends


@router.get("/low-attendance")
async def get_low_attendance_students(threshold: float = 75.0):
    """
    Get students with low attendance.
    
    Args:
        threshold (float): Attendance percentage threshold
        
    Returns:
        List[dict]: Students with low attendance
    """
    db = get_db()
    
    # Get all students
    students = list(db.students.find({}))
    
    low_attendance_students = []
    
    for student in students:
        # Get all attendance records for this student
        attendance_records = list(db.attendance.find({"student_id": student["_id"]}))
        
        if len(attendance_records) > 0:
            present = sum(1 for r in attendance_records if r["status"] == "present")
            late = sum(1 for r in attendance_records if r["status"] == "late")
            total = len(attendance_records)
            
            percentage = ((present + late) / total * 100) if total > 0 else 0
            
            if percentage < threshold:
                user = db.users.find_one({"_id": student["user_id"]})
                low_attendance_students.append({
                    "student_id": str(student["_id"]),
                    "student_name": f"{user['first_name']} {user['last_name']}",
                    "enrollment_number": student["enrollment_number"],
                    "attendance_percentage": round(percentage, 2),
                    "total_classes": total,
                    "classes_attended": present + late
                })
    
    return sorted(low_attendance_students, key=lambda x: x["attendance_percentage"])


@router.get("/class-statistics/{class_id}")
async def get_class_statistics(class_id: str):
    """
    Get detailed statistics for a class session.
    
    Args:
        class_id (str): Class session ID
        
    Returns:
        dict: Class statistics
    """
    db = get_db()
    
    try:
        class_obj_id = ObjectId(class_id)
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid class ID"
        )
    
    session = db.class_sessions.find_one({"_id": class_obj_id})
    if not session:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Class session not found"
        )
    
    # Get attendance records
    attendance_records = list(db.attendance.find({"session_id": class_obj_id}))
    
    present_count = sum(1 for r in attendance_records if r["status"] == "present")
    late_count = sum(1 for r in attendance_records if r["status"] == "late")
    absent_count = sum(1 for r in attendance_records if r["status"] == "absent")
    
    total_marked = len(attendance_records)
    total_enrolled = db.enrollments.count_documents({"course_id": session["course_id"]})
    
    return {
        "session_id": str(class_obj_id),
        "course_id": str(session["course_id"]),
        "total_enrolled": total_enrolled,
        "total_marked": total_marked,
        "present": present_count,
        "late": late_count,
        "absent": absent_count,
        "present_percentage": round((present_count / total_enrolled * 100) if total_enrolled > 0 else 0, 2),
        "attendance_rate": round((total_marked / total_enrolled * 100) if total_enrolled > 0 else 0, 2),
        "duration_minutes": int((session.get("end_time", datetime.now()) - session["start_time"]).total_seconds() / 60) if session.get("end_time") else None
    }
