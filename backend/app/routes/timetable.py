"""
Timetable management routes.
Handles schedule creation and retrieval.
"""

from fastapi import APIRouter, HTTPException, status
from bson import ObjectId
from datetime import datetime
from typing import List, Optional
import logging

from app.schemas import TimetableCreate, TimetableResponse, DayOfWeek
from app.database import get_db

logger = logging.getLogger(__name__)
router = APIRouter()


@router.get("/course/{course_id}", response_model=List[TimetableResponse])
async def get_course_timetable(course_id: str):
    """
    Get timetable for a course.
    
    Args:
        course_id (str): Course ID
        
    Returns:
        List[TimetableResponse]: Course timetable
    """
    db = get_db()
    
    try:
        course_obj_id = ObjectId(course_id)
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid course ID"
        )
    
    entries = list(db.timetable.find({"course_id": course_obj_id}).sort("day", 1))
    
    return [
        {
            "id": str(entry["_id"]),
            "course_id": str(entry["course_id"]),
            "day": entry["day"],
            "start_time": entry["start_time"],
            "end_time": entry["end_time"],
            "classroom": entry["classroom"],
            "created_at": entry["created_at"]
        }
        for entry in entries
    ]


@router.get("/{day}")
async def get_timetable_by_day(day: DayOfWeek):
    """
    Get all classes scheduled for a specific day.
    
    Args:
        day (DayOfWeek): Day of week
        
    Returns:
        List[dict]: Classes scheduled for the day
    """
    db = get_db()
    
    entries = list(db.timetable.find({"day": day.value}))
    
    results = []
    for entry in entries:
        course = db.courses.find_one({"_id": entry["course_id"]})
        if course:
            results.append({
                "id": str(entry["_id"]),
                "course_id": str(entry["course_id"]),
                "course_code": course["course_code"],
                "course_name": course["course_name"],
                "day": entry["day"],
                "start_time": entry["start_time"],
                "end_time": entry["end_time"],
                "classroom": entry["classroom"]
            })
    
    return results


@router.post("/", response_model=TimetableResponse, status_code=status.HTTP_201_CREATED)
async def create_timetable_entry(entry_data: TimetableCreate):
    """
    Create timetable entry for a course.
    
    Args:
        entry_data (TimetableCreate): Timetable entry data
        
    Returns:
        TimetableResponse: Created timetable entry
        
    Raises:
        HTTPException: If course not found
    """
    db = get_db()
    
    try:
        course_id = ObjectId(entry_data.course_id)
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid course ID"
        )
    
    # Verify course exists
    course = db.courses.find_one({"_id": course_id})
    if not course:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Course not found"
        )
    
    # Validate time format (HH:MM)
    try:
        datetime.strptime(entry_data.start_time, "%H:%M")
        datetime.strptime(entry_data.end_time, "%H:%M")
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid time format. Use HH:MM"
        )
    
    # Create entry
    entry = {
        "_id": ObjectId(),
        "course_id": course_id,
        "day": entry_data.day.value,
        "start_time": entry_data.start_time,
        "end_time": entry_data.end_time,
        "classroom": entry_data.classroom,
        "created_at": datetime.now(),
        "updated_at": datetime.now()
    }
    
    result = db.timetable.insert_one(entry)
    
    logger.info(f"Timetable entry created for course {course_id}")
    
    return {
        "id": str(result.inserted_id),
        "course_id": str(course_id),
        "day": entry_data.day,
        "start_time": entry_data.start_time,
        "end_time": entry_data.end_time,
        "classroom": entry_data.classroom,
        "created_at": entry["created_at"]
    }


@router.put("/{entry_id}", response_model=TimetableResponse)
async def update_timetable_entry(entry_id: str, entry_data: dict):
    """
    Update timetable entry.
    
    Args:
        entry_id (str): Entry ID
        entry_data (dict): Updated data
        
    Returns:
        TimetableResponse: Updated entry
    """
    db = get_db()
    
    try:
        entry_obj_id = ObjectId(entry_id)
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid entry ID"
        )
    
    # Check if entry exists
    entry = db.timetable.find_one({"_id": entry_obj_id})
    if not entry:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Timetable entry not found"
        )
    
    # Prepare update data
    update_data = {"updated_at": datetime.now()}
    allowed_fields = ["start_time", "end_time", "classroom"]
    
    for field in allowed_fields:
        if field in entry_data:
            update_data[field] = entry_data[field]
    
    db.timetable.update_one(
        {"_id": entry_obj_id},
        {"$set": update_data}
    )
    
    updated_entry = db.timetable.find_one({"_id": entry_obj_id})
    
    return {
        "id": str(updated_entry["_id"]),
        "course_id": str(updated_entry["course_id"]),
        "day": updated_entry["day"],
        "start_time": updated_entry["start_time"],
        "end_time": updated_entry["end_time"],
        "classroom": updated_entry["classroom"],
        "created_at": updated_entry["created_at"]
    }


@router.delete("/{entry_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_timetable_entry(entry_id: str):
    """
    Delete timetable entry.
    
    Args:
        entry_id (str): Entry ID
    """
    db = get_db()
    
    try:
        entry_obj_id = ObjectId(entry_id)
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid entry ID"
        )
    
    result = db.timetable.delete_one({"_id": entry_obj_id})
    
    if result.deleted_count == 0:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Timetable entry not found"
        )
    
    logger.info(f"Timetable entry deleted: {entry_id}")
