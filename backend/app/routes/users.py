"""
User management routes.
Handles user CRUD operations and role management.
"""

from fastapi import APIRouter, HTTPException, status
from bson import ObjectId
from datetime import datetime
from typing import List
import logging

from app.schemas import UserResponse, UserRegister
from app.database import get_db
from app.auth import auth_manager

logger = logging.getLogger(__name__)
router = APIRouter()


@router.get("/", response_model=List[UserResponse])
async def get_all_users(role: str = None, skip: int = 0, limit: int = 50):
    """
    Get all users with optional role filter.
    
    Args:
        role (str): Filter by role (admin, teacher, student)
        skip (int): Skip records
        limit (int): Limit records
        
    Returns:
        List[UserResponse]: List of users
    """
    db = get_db()
    users_collection = db.users
    
    # Build filter query
    query = {}
    if role:
        query["role"] = role
    
    # Get users
    users = list(users_collection.find(query).skip(skip).limit(limit))
    
    return [
        {
            "id": str(user["_id"]),
            "email": user["email"],
            "first_name": user["first_name"],
            "last_name": user["last_name"],
            "role": user["role"],
            "created_at": user["created_at"]
        }
        for user in users
    ]


@router.get("/{user_id}", response_model=UserResponse)
async def get_user(user_id: str):
    """
    Get user by ID.
    
    Args:
        user_id (str): User ID
        
    Returns:
        UserResponse: User information
        
    Raises:
        HTTPException: If user not found
    """
    db = get_db()
    users_collection = db.users
    
    try:
        user = users_collection.find_one({"_id": ObjectId(user_id)})
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid user ID"
        )
    
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    
    return {
        "id": str(user["_id"]),
        "email": user["email"],
        "first_name": user["first_name"],
        "last_name": user["last_name"],
        "role": user["role"],
        "created_at": user["created_at"]
    }


@router.post("/", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
async def create_user(user_data: UserRegister):
    """
    Create a new user (Admin only).
    
    Args:
        user_data (UserRegister): User creation data
        
    Returns:
        UserResponse: Created user
        
    Raises:
        HTTPException: If email already exists
    """
    db = get_db()
    users_collection = db.users
    
    # Check if email exists
    if users_collection.find_one({"email": user_data.email}):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Email already exists"
        )
    
    # Create user
    new_user = {
        "_id": ObjectId(),
        "email": user_data.email,
        "password_hash": auth_manager.hash_password(user_data.password),
        "first_name": user_data.first_name,
        "last_name": user_data.last_name,
        "role": user_data.role.value,
        "created_at": datetime.now(),
        "updated_at": datetime.now(),
        "is_active": True
    }
    
    result = users_collection.insert_one(new_user)
    created_user = users_collection.find_one({"_id": result.inserted_id})
    
    return {
        "id": str(created_user["_id"]),
        "email": created_user["email"],
        "first_name": created_user["first_name"],
        "last_name": created_user["last_name"],
        "role": created_user["role"],
        "created_at": created_user["created_at"]
    }


@router.put("/{user_id}", response_model=UserResponse)
async def update_user(user_id: str, user_data: dict):
    """
    Update user information.
    
    Args:
        user_id (str): User ID
        user_data (dict): Updated user data
        
    Returns:
        UserResponse: Updated user
        
    Raises:
        HTTPException: If user not found
    """
    db = get_db()
    users_collection = db.users
    
    try:
        user_obj_id = ObjectId(user_id)
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid user ID"
        )
    
    # Check if user exists
    existing_user = users_collection.find_one({"_id": user_obj_id})
    if not existing_user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    
    # Update fields
    update_data = {
        "updated_at": datetime.now()
    }
    
    # Only allow specific fields to be updated
    allowed_fields = ["first_name", "last_name", "is_active"]
    for field in allowed_fields:
        if field in user_data:
            update_data[field] = user_data[field]
    
    users_collection.update_one(
        {"_id": user_obj_id},
        {"$set": update_data}
    )
    
    updated_user = users_collection.find_one({"_id": user_obj_id})
    
    return {
        "id": str(updated_user["_id"]),
        "email": updated_user["email"],
        "first_name": updated_user["first_name"],
        "last_name": updated_user["last_name"],
        "role": updated_user["role"],
        "created_at": updated_user["created_at"]
    }


@router.delete("/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_user(user_id: str):
    """
    Delete user (Admin only).
    
    Args:
        user_id (str): User ID
        
    Raises:
        HTTPException: If user not found
    """
    db = get_db()
    users_collection = db.users
    
    try:
        user_obj_id = ObjectId(user_id)
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid user ID"
        )
    
    result = users_collection.delete_one({"_id": user_obj_id})
    
    if result.deleted_count == 0:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    
    logger.info(f"User {user_id} deleted")


@router.get("/count/by-role", response_model=dict)
async def count_users_by_role():
    """
    Get count of users by role.
    
    Returns:
        dict: Count of users by each role
    """
    db = get_db()
    users_collection = db.users
    
    counts = {
        "admin": users_collection.count_documents({"role": "admin"}),
        "teacher": users_collection.count_documents({"role": "teacher"}),
        "student": users_collection.count_documents({"role": "student"}),
        "total": users_collection.count_documents({})
    }
    
    return counts
