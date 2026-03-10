"""
Authentication routes for user login and registration.
Handles JWT token generation and user authentication.
"""

from fastapi import APIRouter, HTTPException, status
from datetime import datetime
from bson import ObjectId
import logging

from app.schemas import UserRegister, UserLogin, TokenResponse, UserResponse
from app.auth import auth_manager
from app.database import get_db

logger = logging.getLogger(__name__)
router = APIRouter()


@router.post("/register", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
async def register(user_data: UserRegister):
    """
    Register a new user.
    
    Args:
        user_data (UserRegister): User registration data
        
    Returns:
        UserResponse: Created user data
        
    Raises:
        HTTPException: If email already exists
    """
    db = get_db()
    users_collection = db.users
    
    # Check if email already exists
    existing_user = users_collection.find_one({"email": user_data.email})
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Email already registered"
        )
    
    # Create new user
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
    
    # Return created user
    created_user = users_collection.find_one({"_id": result.inserted_id})
    
    return {
        "id": str(created_user["_id"]),
        "email": created_user["email"],
        "first_name": created_user["first_name"],
        "last_name": created_user["last_name"],
        "role": created_user["role"],
        "created_at": created_user["created_at"]
    }


@router.post("/login", response_model=TokenResponse)
async def login(credentials: UserLogin):
    """
    Authenticate user and return JWT token.
    
    Args:
        credentials (UserLogin): User login credentials
        
    Returns:
        TokenResponse: JWT token and user information
        
    Raises:
        HTTPException: If credentials are invalid
    """
    db = get_db()
    users_collection = db.users
    
    # Find user by email
    user = users_collection.find_one({"email": credentials.email})
    
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password"
        )
    
    # Verify password
    if not auth_manager.verify_password(credentials.password, user["password_hash"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password"
        )
    
    # Check if user is active
    if not user.get("is_active", True):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User account is inactive"
        )
    
    # Create JWT token
    access_token = auth_manager.create_access_token(
        user_id=str(user["_id"]),
        role=user["role"]
    )
    
    logger.info(f"User {user['email']} logged in successfully")
    
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user_id": str(user["_id"]),
        "role": user["role"]
    }


@router.get("/me", response_model=UserResponse)
async def get_current_user(token: str = None):
    """
    Get current authenticated user information.
    
    Args:
        token (str): JWT token from Authorization header
        
    Returns:
        UserResponse: Current user information
        
    Raises:
        HTTPException: If token is invalid or user not found
    """
    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Not authenticated"
        )
    
    # Verify token
    token_data = auth_manager.verify_token(token)
    if not token_data:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token"
        )
    
    db = get_db()
    users_collection = db.users
    
    # Get user from database
    user = users_collection.find_one({"_id": ObjectId(token_data["user_id"])})
    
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


@router.post("/logout")
async def logout(token: str = None):
    """
    Logout user (token invalidation on client side).
    
    Args:
        token (str): JWT token
        
    Returns:
        dict: Logout success message
    """
    # In a stateless JWT implementation, logout is handled on client side
    # In production, you might want to implement token blacklisting
    return {"message": "Logged out successfully"}
