"""
Notification management routes.
Handles notification creation and retrieval.
"""

from fastapi import APIRouter, HTTPException, status
from bson import ObjectId
from datetime import datetime
from typing import List, Optional
import logging

from app.schemas import NotificationCreate, NotificationResponse
from app.database import get_db

logger = logging.getLogger(__name__)
router = APIRouter()


@router.get("/user/{user_id}", response_model=List[NotificationResponse])
async def get_user_notifications(
    user_id: str,
    unread_only: bool = False,
    skip: int = 0,
    limit: int = 50
):
    """
    Get notifications for a user.
    
    Args:
        user_id (str): User ID
        unread_only (bool): Filter unread notifications only
        skip (int): Skip records
        limit (int): Limit records
        
    Returns:
        List[NotificationResponse]: List of notifications
    """
    db = get_db()
    
    try:
        user_obj_id = ObjectId(user_id)
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid user ID"
        )
    
    query = {"user_id": user_obj_id}
    if unread_only:
        query["read"] = False
    
    notifications = list(
        db.notifications.find(query)
        .sort("created_at", -1)
        .skip(skip)
        .limit(limit)
    )
    
    return [
        {
            "id": str(n["_id"]),
            "user_id": str(n["user_id"]),
            "type": n["type"],
            "title": n["title"],
            "message": n["message"],
            "read": n.get("read", False),
            "created_at": n["created_at"]
        }
        for n in notifications
    ]


@router.post("/", status_code=status.HTTP_201_CREATED)
async def create_notification(notification_data: NotificationCreate):
    """
    Create a new notification.
    
    Args:
        notification_data (NotificationCreate): Notification data
        
    Returns:
        dict: Created notification
    """
    db = get_db()
    
    try:
        user_id = ObjectId(notification_data.user_id)
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid user ID"
        )
    
    notification = {
        "_id": ObjectId(),
        "user_id": user_id,
        "type": notification_data.type.value,
        "title": notification_data.title,
        "message": notification_data.message,
        "data": notification_data.data,
        "read": False,
        "created_at": datetime.now()
    }
    
    result = db.notifications.insert_one(notification)
    
    logger.info(f"Notification created for user {user_id}")
    
    return {
        "id": str(result.inserted_id),
        "message": "Notification created successfully"
    }


@router.put("/{notification_id}/read")
async def mark_notification_as_read(notification_id: str):
    """
    Mark notification as read.
    
    Args:
        notification_id (str): Notification ID
        
    Returns:
        dict: Update confirmation
    """
    db = get_db()
    
    try:
        notif_obj_id = ObjectId(notification_id)
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid notification ID"
        )
    
    result = db.notifications.update_one(
        {"_id": notif_obj_id},
        {"$set": {"read": True}}
    )
    
    if result.matched_count == 0:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Notification not found"
        )
    
    return {
        "message": "Notification marked as read"
    }


@router.put("/user/{user_id}/read-all")
async def mark_all_notifications_as_read(user_id: str):
    """
    Mark all notifications for a user as read.
    
    Args:
        user_id (str): User ID
        
    Returns:
        dict: Update confirmation with count
    """
    db = get_db()
    
    try:
        user_obj_id = ObjectId(user_id)
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid user ID"
        )
    
    result = db.notifications.update_many(
        {"user_id": user_obj_id, "read": False},
        {"$set": {"read": True}}
    )
    
    return {
        "message": "All notifications marked as read",
        "count": result.modified_count
    }


@router.delete("/{notification_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_notification(notification_id: str):
    """
    Delete a notification.
    
    Args:
        notification_id (str): Notification ID
    """
    db = get_db()
    
    try:
        notif_obj_id = ObjectId(notification_id)
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid notification ID"
        )
    
    result = db.notifications.delete_one({"_id": notif_obj_id})
    
    if result.deleted_count == 0:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Notification not found"
        )
    
    logger.info(f"Notification deleted: {notification_id}")


@router.get("/count/unread/{user_id}")
async def get_unread_notification_count(user_id: str):
    """
    Get count of unread notifications for a user.
    
    Args:
        user_id (str): User ID
        
    Returns:
        dict: Unread count
    """
    db = get_db()
    
    try:
        user_obj_id = ObjectId(user_id)
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid user ID"
        )
    
    count = db.notifications.count_documents({
        "user_id": user_obj_id,
        "read": False
    })
    
    return {
        "user_id": str(user_obj_id),
        "unread_count": count
    }


@router.post("/send-low-attendance-alerts")
async def send_low_attendance_alerts(threshold: float = 75.0):
    """
    Send notifications to students with low attendance.
    
    Args:
        threshold (float): Attendance percentage threshold
        
    Returns:
        dict: Alerts sent count
    """
    db = get_db()
    
    # Get students with low attendance
    students = list(db.students.find({}))
    alerts_sent = 0
    
    for student in students:
        attendance_records = list(db.attendance.find({"student_id": student["_id"]}))
        
        if len(attendance_records) > 0:
            present = sum(1 for r in attendance_records if r["status"] == "present")
            late = sum(1 for r in attendance_records if r["status"] == "late")
            total = len(attendance_records)
            
            percentage = ((present + late) / total * 100) if total > 0 else 0
            
            if percentage < threshold:
                # Create notification
                notification = {
                    "_id": ObjectId(),
                    "user_id": student["user_id"],
                    "type": "low_attendance",
                    "title": "Low Attendance Alert",
                    "message": f"Your attendance is {percentage:.1f}%. Attend more classes!",
                    "data": {
                        "percentage": percentage,
                        "threshold": threshold
                    },
                    "read": False,
                    "created_at": datetime.now()
                }
                
                db.notifications.insert_one(notification)
                alerts_sent += 1
    
    logger.info(f"Low attendance alerts sent: {alerts_sent}")
    
    return {
        "message": f"Low attendance alerts sent to {alerts_sent} students",
        "count": alerts_sent
    }


@router.post("/send-session-alerts/{session_id}")
async def send_session_started_alerts(session_id: str):
    """
    Send notifications to enrolled students when session starts.
    
    Args:
        session_id (str): Class session ID
        
    Returns:
        dict: Alerts sent count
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
    
    # Get enrolled students
    course_id = session["course_id"]
    enrollments = list(db.enrollments.find({"course_id": course_id}))
    
    alerts_sent = 0
    for enrollment in enrollments:
        student = db.students.find_one({"_id": enrollment["student_id"]})
        user = db.users.find_one({"_id": student["user_id"]})
        
        # Create notification
        notification = {
            "_id": ObjectId(),
            "user_id": student["user_id"],
            "type": "session_start",
            "title": "Attendance Session Started",
            "message": "Your class attendance session has started. Please mark your attendance.",
            "data": {
                "session_id": str(session_obj_id),
                "course_id": str(course_id)
            },
            "read": False,
            "created_at": datetime.now()
        }
        
        db.notifications.insert_one(notification)
        alerts_sent += 1
    
    logger.info(f"Session alerts sent to {alerts_sent} students")
    
    return {
        "message": f"Session alerts sent to {alerts_sent} enrolled students",
        "count": alerts_sent
    }
