"""
Authentication routes for user login and registration.
Handles JWT token generation and user authentication.
Includes email/password login and face recognition login.
"""

from fastapi import APIRouter, HTTPException, status
from datetime import datetime
from bson import ObjectId
import logging
import base64
from typing import Optional

from app.schemas import UserRegister, UserLogin, TokenResponse, UserResponse, FaceLoginRequest
from app.auth import auth_manager
from app.database import get_db
from app.ai_engine.face_recognizer import face_recognizer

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


# ============ FACE RECOGNITION LOGIN ============

@router.post("/face-login", response_model=TokenResponse)
async def face_recognition_login(request: FaceLoginRequest):
    """
    Authenticate user using face recognition.
    
    Flow:
    1. Decode base64 image
    2. Detect face in image
    3. Generate face embedding
    4. Match against stored embeddings
    5. Return JWT token if match found
    
    Args:
        image_data (str): Base64 encoded face image
        
    Returns:
        TokenResponse: JWT token and user information
        
    Raises:
        HTTPException: If face not recognized or no match found
    """
    db = get_db()
    
    try:
        # Validate image input
        if not request.image_data:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Image data is required"
            )
        
        # Step 1: Decode base64 image
        img_array = face_recognizer.decode_base64_image(request.image_data)
        if img_array is None:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Failed to decode image. Ensure valid base64 encoded image."
            )
        
        logger.info("Image decoded successfully")
        
        # Step 2: Detect faces in image
        faces = face_recognizer.detect_faces(img_array)
        if not faces:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="No face detected in image. Please provide a clear face image."
            )
        
        if len(faces) > 1:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Multiple faces detected. Please provide image with single face."
            )
        
        logger.info(f"Face detected: {len(faces)} face(s)")
        
        # Step 3: Extract face and generate embedding
        face_image, box, confidence = faces[0]
        
        logger.info(f"Face confidence: {confidence}")
        
        embedding = face_recognizer.generate_embedding(face_image)
        if embedding is None:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Failed to generate face embedding. Poor image quality."
            )
        
        logger.info(f"Embedding generated: {embedding.shape}")
        
        # Step 4: Find matching student in database
        match = face_recognizer.find_matching_student(
            embedding=embedding.tolist(),
            threshold=0.6  # Cosine similarity threshold
        )
        
        if not match:
            logger.warning("No matching face found in database")
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Face not recognized. Please register your face first or use email login."
            )
        
        logger.info(f"Face matched: {match['student_id']} with similarity {match['similarity']}")
        
        # Step 5: Get student and associated user
        student_id = ObjectId(match["student_id"])
        student = db.students.find_one({"_id": student_id})
        
        if not student:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Student not found"
            )
        
        # Get user information
        user = db.users.find_one({"_id": student["user_id"]})
        if not user:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="User not found"
            )
        
        # Check if user is active
        if not user.get("is_active", True):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="User account is inactive"
            )
        
        # Step 6: Create JWT token
        access_token = auth_manager.create_access_token(
            user_id=str(user["_id"]),
            role=user["role"]
        )
        
        # Log face login
        db.login_logs.insert_one({
            "_id": ObjectId(),
            "user_id": user["_id"],
            "login_method": "face_recognition",
            "confidence_score": match["similarity"],
            "timestamp": datetime.now(),
            "ip_address": None  # Will be set if needed
        })
        
        logger.info(f"User {user['email']} logged in via face recognition")
        
        return {
            "access_token": access_token,
            "token": access_token,
            "token_type": "bearer",
            "user_id": str(user["_id"]),
            "student_id": str(student_id),
            "role": user.get("role", "student"),
            "name": f"{user.get('first_name', '')} {user.get('last_name', '')}".strip(),
            "email": user["email"],
            "login_method": "face",
            "confidence": match.get("similarity", 0),
            "message": "Face recognized! Logged in successfully."
        }
    
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Face login error: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Face login failed: {str(e)}"
        )


# ============ FACE CHECK (REAL-TIME) ============

@router.post("/face-check")
async def face_check(request: dict):
    """
    Check if captured face exists in database.
    Used for real-time face recognition during camera capture.
    
    Process:
    1. Decode base64 image
    2. Detect face using MTCNN
    3. Generate embedding using FaceNet
    4. Compare with stored embeddings
    5. Return user info if match found
    
    Args:
        image (str): Base64 encoded image
        
    Returns:
        dict: {user_found: bool, token: str, ...} if found
    """
    db = get_db()
    
    try:
        # Get image from request
        image_data = request.get("image", "")
        
        if not image_data:
            return {
                "user_found": False,
                "detail": "No image provided"
            }
        
        # Step 1: Decode image
        img_array = face_recognizer.decode_base64_image(image_data)
        if img_array is None:
            return {
                "user_found": False,
                "detail": "Failed to decode image"
            }
        
        # Step 2: Detect faces
        faces = face_recognizer.detect_faces(img_array)
        if not faces:
            return {
                "user_found": False,
                "detail": "No face detected"
            }
        
        if len(faces) > 1:
            return {
                "user_found": False,
                "detail": "Multiple faces detected"
            }
        
        # Step 3: Generate embedding
        face_image, box, confidence = faces[0]
        embedding = face_recognizer.generate_embedding(face_image)
        
        if embedding is None:
            return {
                "user_found": False,
                "detail": "Failed to generate embedding"
            }
        
        logger.info(f"Generated embedding: {embedding.shape}")
        
        # Step 4: Find matching user
        match = face_recognizer.find_matching_student(
            embedding=embedding.tolist(),
            threshold=0.6
        )
        
        if not match:
            logger.info("No matching face found")
            return {
                "user_found": False,
                "detail": "Face not recognized"
            }
        
        logger.info(f"Face matched: {match.get('user_id')}")
        
        # Step 5: Get user information
        user_id = ObjectId(match.get("user_id"))
        user = db.users.find_one({"_id": user_id})
        
        if not user:
            logger.error(f"User not found: {user_id}")
            return {
                "user_found": False,
                "detail": "User profile not found"
            }
        
        # Check if user is active
        if not user.get("is_active", True):
            logger.warning(f"Inactive user login attempt: {user.get('email')}")
            return {
                "user_found": False,
                "detail": "User account is inactive"
            }
        
        # Step 6: Mark attendance
        try:
            from datetime import date
            today = date.today()
            
            # Check if already marked today
            existing = db.attendance.find_one({
                "user_id": str(user_id),
                "date": today
            })
            
            if not existing:
                db.attendance.insert_one({
                    "_id": ObjectId(),
                    "user_id": str(user_id),
                    "name": user.get("name", ""),
                    "email": user.get("email", ""),
                    "timestamp": datetime.now(),
                    "date": today,
                    "status": "present",
                    "method": "face",
                    "confidence": match.get("similarity", 0),
                    "created_at": datetime.now()
                })
                logger.info(f"Attendance marked for user: {user_id}")
            else:
                logger.info(f"Attendance already marked for user: {user_id} today")
        except Exception as e:
            logger.warning(f"Failed to mark attendance: {e}")
        
        # Step 7: Generate JWT token
        access_token = auth_manager.create_access_token(
            user_id=str(user["_id"]),
            role=user.get("role", "student")
        )
        
        logger.info(f"User {user.get('email')} logged in via face recognition")
        
        return {
            "user_found": True,
            "token": access_token,
            "access_token": access_token,
            "user_id": str(user["_id"]),
            "name": user.get("name", ""),
            "email": user.get("email", ""),
            "role": user.get("role", "student"),
            "confidence": match.get("similarity", 0),
            "message": "✓ Face recognized. ✓ Attendance marked."
        }
    
    except Exception as e:
        logger.error(f"Face check error: {e}", exc_info=True)
        return {
            "user_found": False,
            "detail": f"Face check failed: {str(e)}"
        }


# ============ FACE REGISTRATION ============

@router.post("/register-face")
async def register_user_with_face(request: dict):
    """
    Register a new user with face recognition.
    
    Process:
    1. Receive multiple face frames
    2. Detect faces in each frame
    3. Generate embeddings
    4. Average embeddings
    5. Store user with face embedding
    6. Mark attendance
    7. Return JWT token
    
    Args:
        name (str): User's full name
        email (str): User's email
        frames (List[str]): Base64 encoded face images
    
    Returns:
        dict: JWT token and user information
    """
    db = get_db()
    
    try:
        # Extract data from request
        name = request.get("name", "").strip()
        email = request.get("email", "").strip()
        frames = request.get("frames", [])
        
        # Validate inputs
        if not name:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="❌ Name is required"
            )
        
        if not email:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="❌ Email is required"
            )
        
        if not frames or len(frames) < 5:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="❌ Need at least 5 frames to register"
            )
        
        if len(frames) > 10:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="❌ Maximum 10 frames allowed"
            )
        
        # Check if email already exists
        existing_user = db.users.find_one({"email": email})
        if existing_user:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="❌ Email already registered"
            )
        
        logger.info(f"Registering new user: {name} ({email}) with {len(frames)} frames")
        
        # Generate embeddings from all frames
        embeddings = face_recognizer.generate_embeddings_from_images(
            base64_images=frames,
            student_id="new_user"
        )
        
        if embeddings is None:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="❌ Failed to process face images. Ensure clear face images."
            )
        
        # Create user document
        user_id = ObjectId()
        new_user = {
            "_id": user_id,
            "name": name,
            "email": email,
            "face_embeddings": embeddings.tolist(),
            "is_active": True,
            "role": "student",
            "created_at": datetime.now(),
            "updated_at": datetime.now()
        }
        
        # Insert user
        db.users.insert_one(new_user)
        logger.info(f"User registered: {user_id}")
        
        # Mark attendance
        try:
            from datetime import date
            today = date.today()
            
            db.attendance.insert_one({
                "_id": ObjectId(),
                "user_id": str(user_id),
                "name": name,
                "email": email,
                "timestamp": datetime.now(),
                "date": today,
                "status": "present",
                "method": "face",
                "registration": True,
                "created_at": datetime.now()
            })
            logger.info(f"Attendance marked for new user: {user_id}")
        except Exception as e:
            logger.warning(f"Failed to mark attendance: {e}")
        
        # Generate JWT token
        access_token = auth_manager.create_access_token(
            user_id=str(user_id),
            role="student"
        )
        
        logger.info(f"JWT token generated for user: {user_id}")
        
        return {
            "token": access_token,
            "access_token": access_token,
            "token_type": "bearer",
            "user_id": str(user_id),
            "name": name,
            "email": email,
            "role": "student",
            "registered": True,
            "message": "✓ User registered successfully. ✓ Attendance marked."
        }
    
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Face registration error: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"❌ Registration failed: {str(e)}"
        )
