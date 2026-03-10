"""
Course management routes.
Handles course creation, enrollment, and management.
"""

from fastapi import APIRouter, HTTPException, status
from bson import ObjectId
from datetime import datetime
from typing import List, Optional
import logging

from app.schemas import CourseCreate, CourseResponse, EnrollmentCreate, EnrollmentResponse
from app.database import get_db

logger = logging.getLogger(__name__)
router = APIRouter()


@router.get("/", response_model=List[CourseResponse])
async def get_all_courses(teacher_id: Optional[str] = None, skip: int = 0, limit: int = 50):
    """
    Get all courses with optional teacher filter.
    
    Args:
        teacher_id (Optional[str]): Filter by teacher
        skip (int): Skip records
        limit (int): Limit records
        
    Returns:
        List[CourseResponse]: List of courses
    """
    db = get_db()
    courses_collection = db.courses
    
    query = {}
    if teacher_id:
        try:
            query["teacher_id"] = ObjectId(teacher_id)
        except Exception:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid teacher ID"
            )
    
    courses = list(courses_collection.find(query).skip(skip).limit(limit))
    
    return [
        {
            "id": str(course["_id"]),
            "course_code": course["course_code"],
            "course_name": course["course_name"],
            "description": course.get("description"),
            "credits": course.get("credits", 0),
            "teacher_id": str(course["teacher_id"]),
            "created_at": course["created_at"]
        }
        for course in courses
    ]


@router.get("/{course_id}", response_model=CourseResponse)
async def get_course(course_id: str):
    """
    Get course by ID.
    
    Args:
        course_id (str): Course ID
        
    Returns:
        CourseResponse: Course information
        
    Raises:
        HTTPException: If course not found
    """
    db = get_db()
    
    try:
        course_obj_id = ObjectId(course_id)
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid course ID"
        )
    
    course = db.courses.find_one({"_id": course_obj_id})
    if not course:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Course not found"
        )
    
    return {
        "id": str(course["_id"]),
        "course_code": course["course_code"],
        "course_name": course["course_name"],
        "description": course.get("description"),
        "credits": course.get("credits", 0),
        "teacher_id": str(course["teacher_id"]),
        "created_at": course["created_at"]
    }


@router.post("/", response_model=CourseResponse, status_code=status.HTTP_201_CREATED)
async def create_course(course_data: CourseCreate):
    """
    Create a new course (Admin only).
    
    Args:
        course_data (CourseCreate): Course creation data
        
    Returns:
        CourseResponse: Created course
        
    Raises:
        HTTPException: If course code already exists
    """
    db = get_db()
    courses_collection = db.courses
    
    # Check if course code already exists
    if courses_collection.find_one({"course_code": course_data.course_code}):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Course code already exists"
        )
    
    # Verify teacher exists
    try:
        teacher_id = ObjectId(course_data.teacher_id)
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid teacher ID"
        )
    
    teacher = db.users.find_one({"_id": teacher_id, "role": "teacher"})
    if not teacher:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Teacher not found"
        )
    
    # Create course
    new_course = {
        "_id": ObjectId(),
        "course_code": course_data.course_code,
        "course_name": course_data.course_name,
        "description": course_data.description,
        "credits": course_data.credits,
        "teacher_id": teacher_id,
        "created_at": datetime.now(),
        "updated_at": datetime.now()
    }
    
    result = courses_collection.insert_one(new_course)
    
    logger.info(f"Course created: {course_data.course_code}")
    
    return {
        "id": str(result.inserted_id),
        "course_code": course_data.course_code,
        "course_name": course_data.course_name,
        "description": course_data.description,
        "credits": course_data.credits,
        "teacher_id": course_data.teacher_id,
        "created_at": new_course["created_at"]
    }


@router.put("/{course_id}", response_model=CourseResponse)
async def update_course(course_id: str, course_data: dict):
    """
    Update course information (Admin/Teacher only).
    
    Args:
        course_id (str): Course ID
        course_data (dict): Updated course data
        
    Returns:
        CourseResponse: Updated course
        
    Raises:
        HTTPException: If course not found
    """
    db = get_db()
    courses_collection = db.courses
    
    try:
        course_obj_id = ObjectId(course_id)
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid course ID"
        )
    
    # Check if course exists
    course = courses_collection.find_one({"_id": course_obj_id})
    if not course:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Course not found"
        )
    
    # Prepare update data
    update_data = {"updated_at": datetime.now()}
    allowed_fields = ["course_name", "description", "credits"]
    
    for field in allowed_fields:
        if field in course_data:
            update_data[field] = course_data[field]
    
    courses_collection.update_one(
        {"_id": course_obj_id},
        {"$set": update_data}
    )
    
    updated_course = courses_collection.find_one({"_id": course_obj_id})
    
    return {
        "id": str(updated_course["_id"]),
        "course_code": updated_course["course_code"],
        "course_name": updated_course["course_name"],
        "description": updated_course.get("description"),
        "credits": updated_course.get("credits", 0),
        "teacher_id": str(updated_course["teacher_id"]),
        "created_at": updated_course["created_at"]
    }


@router.delete("/{course_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_course(course_id: str):
    """
    Delete a course (Admin only).
    
    Args:
        course_id (str): Course ID
        
    Raises:
        HTTPException: If course not found
    """
    db = get_db()
    
    try:
        course_obj_id = ObjectId(course_id)
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid course ID"
        )
    
    result = db.courses.delete_one({"_id": course_obj_id})
    
    if result.deleted_count == 0:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Course not found"
        )
    
    # Also delete enrollments
    db.enrollments.delete_many({"course_id": course_obj_id})
    
    logger.info(f"Course deleted: {course_id}")


@router.post("/enroll", response_model=EnrollmentResponse, status_code=status.HTTP_201_CREATED)
async def enroll_student(enrollment_data: EnrollmentCreate):
    """
    Enroll a student in a course.
    
    Args:
        enrollment_data (EnrollmentCreate): Enrollment data
        
    Returns:
        EnrollmentResponse: Created enrollment
        
    Raises:
        HTTPException: If student/course not found or already enrolled
    """
    db = get_db()
    
    try:
        student_id = ObjectId(enrollment_data.student_id)
        course_id = ObjectId(enrollment_data.course_id)
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid student or course ID"
        )
    
    # Verify student and course exist
    student = db.students.find_one({"_id": student_id})
    course = db.courses.find_one({"_id": course_id})
    
    if not student or not course:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Student or course not found"
        )
    
    # Check if already enrolled
    existing = db.enrollments.find_one({
        "student_id": student_id,
        "course_id": course_id
    })
    
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Student already enrolled in this course"
        )
    
    # Create enrollment
    enrollment = {
        "_id": ObjectId(),
        "student_id": student_id,
        "course_id": course_id,
        "enrolled_at": datetime.now()
    }
    
    result = db.enrollments.insert_one(enrollment)
    
    logger.info(f"Student {student_id} enrolled in course {course_id}")
    
    return {
        "id": str(result.inserted_id),
        "student_id": str(student_id),
        "course_id": str(course_id),
        "enrolled_at": enrollment["enrolled_at"]
    }


@router.get("/{course_id}/students", response_model=List[dict])
async def get_course_students(course_id: str):
    """
    Get all students enrolled in a course.
    
    Args:
        course_id (str): Course ID
        
    Returns:
        List[dict]: List of enrolled students
    """
    db = get_db()
    
    try:
        course_obj_id = ObjectId(course_id)
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid course ID"
        )
    
    enrollments = list(db.enrollments.find({"course_id": course_obj_id}))
    
    students = []
    for enrollment in enrollments:
        student = db.students.find_one({"_id": enrollment["student_id"]})
        user = db.users.find_one({"_id": student["user_id"]})
        
        if student and user:
            students.append({
                "student_id": str(student["_id"]),
                "user_id": str(user["_id"]),
                "enrollment_number": student["enrollment_number"],
                "first_name": user["first_name"],
                "last_name": user["last_name"],
                "enrolled_at": enrollment["enrolled_at"]
            })
    
    return students


@router.delete("/{course_id}/unenroll/{student_id}", status_code=status.HTTP_204_NO_CONTENT)
async def unenroll_student(course_id: str, student_id: str):
    """
    Unenroll a student from a course.
    
    Args:
        course_id (str): Course ID
        student_id (str): Student ID
    """
    db = get_db()
    
    try:
        course_obj_id = ObjectId(course_id)
        student_obj_id = ObjectId(student_id)
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid IDs"
        )
    
    result = db.enrollments.delete_one({
        "student_id": student_obj_id,
        "course_id": course_obj_id
    })
    
    if result.deleted_count == 0:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Enrollment not found"
        )
    
    logger.info(f"Student {student_id} unenrolled from course {course_id}")
