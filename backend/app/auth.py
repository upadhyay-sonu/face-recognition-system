"""
Authentication module for JWT token generation and verification.
Implements JWT-based authentication with role-based access control.
"""

from datetime import datetime, timedelta
from typing import Optional
from jose import JWTError, jwt
from passlib.context import CryptContext
import logging

from app.config import get_settings

logger = logging.getLogger(__name__)

# Password hashing context
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


class AuthenticationManager:
    """Manager for authentication operations including token creation and verification."""
    
    def __init__(self):
        """Initialize authentication manager with settings."""
        self.settings = get_settings()
    
    def hash_password(self, password: str) -> str:
        """
        Hash a password using bcrypt.
        
        Args:
            password (str): Plain text password
            
        Returns:
            str: Hashed password
        """
        return pwd_context.hash(password)
    
    def verify_password(self, plain_password: str, hashed_password: str) -> bool:
        """
        Verify a password against its hash.
        
        Args:
            plain_password (str): Plain text password
            hashed_password (str): Hashed password
            
        Returns:
            bool: True if password matches, False otherwise
        """
        return pwd_context.verify(plain_password, hashed_password)
    
    def create_access_token(self, user_id: str, role: str, expires_delta: Optional[timedelta] = None) -> str:
        """
        Create a JWT access token.
        
        Args:
            user_id (str): User ID
            role (str): User role
            expires_delta (Optional[timedelta]): Token expiration time delta
            
        Returns:
            str: JWT token
        """
        if expires_delta is None:
            expires_delta = timedelta(hours=self.settings.JWT_EXPIRE_HOURS)
        
        expire = datetime.utcnow() + expires_delta
        
        to_encode = {
            "sub": user_id,
            "role": role,
            "exp": expire,
            "iat": datetime.utcnow()
        }
        
        encoded_jwt = jwt.encode(
            to_encode,
            self.settings.JWT_SECRET,
            algorithm=self.settings.JWT_ALGORITHM
        )
        
        return encoded_jwt
    
    def verify_token(self, token: str) -> Optional[dict]:
        """
        Verify and decode a JWT token.
        
        Args:
            token (str): JWT token
            
        Returns:
            Optional[dict]: Decoded token payload or None if invalid
        """
        try:
            payload = jwt.decode(
                token,
                self.settings.JWT_SECRET,
                algorithms=[self.settings.JWT_ALGORITHM]
            )
            user_id: str = payload.get("sub")
            role: str = payload.get("role")
            
            if user_id is None:
                return None
            
            return {
                "user_id": user_id,
                "role": role,
                "exp": payload.get("exp")
            }
        except JWTError as e:
            logger.warning(f"Token verification failed: {e}")
            return None
    
    def decode_token(self, token: str) -> Optional[dict]:
        """
        Decode a JWT token without verification.
        
        Args:
            token (str): JWT token
            
        Returns:
            Optional[dict]: Decoded payload or None
        """
        try:
            payload = jwt.decode(
                token,
                self.settings.JWT_SECRET,
                algorithms=[self.settings.JWT_ALGORITHM],
                options={"verify_signature": True}
            )
            return payload
        except JWTError:
            return None


# Global authentication manager instance
auth_manager = AuthenticationManager()
