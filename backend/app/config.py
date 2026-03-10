"""
Configuration module for the Smart Attendance System.
Loads environment variables and sets up application configuration.
"""

from pydantic_settings import BaseSettings
from functools import lru_cache
from typing import List
import logging

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


class Settings(BaseSettings):
    """Application settings loaded from environment variables."""
    
    # MongoDB Configuration
    MONGODB_URI: str = "mongodb+srv://usonu0166_db_user:jZDPTVv3XdeNmaxW@cluster0.cq6tatl.mongodb.net/"
    DATABASE_NAME: str = "smart_attendance_system"
    
    # JWT Configuration
    JWT_SECRET: str = "super_secret_key_change_in_production"
    JWT_ALGORITHM: str = "HS256"
    JWT_EXPIRE_HOURS: int = 24
    
    # API Configuration
    API_TITLE: str = "University Smart Attendance System"
    API_VERSION: str = "1.0.0"
    DEBUG: bool = False
    LOG_LEVEL: str = "INFO"
    
    # CORS Configuration
    CORS_ORIGINS: List[str] = [
        "http://localhost:3000",
        "http://localhost:5173",
        "http://127.0.0.1:3000"
    ]
    
    # Face Recognition Configuration
    FACE_RECOGNITION_THRESHOLD: float = 0.6
    FACE_DETECTION_CONFIDENCE: float = 0.5
    LIVENESS_THRESHOLD: float = 0.7
    MAX_FACE_IMAGES_FOR_REGISTRATION: int = 30
    MIN_FACE_IMAGES_FOR_REGISTRATION: int = 20
    
    # Server Configuration
    HOST: str = "0.0.0.0"
    PORT: int = 8000
    WORKERS: int = 4
    
    # Email Configuration
    SMTP_SERVER: str = "smtp.gmail.com"
    SMTP_PORT: int = 587
    SMTP_USER: str = "your_email@gmail.com"
    SMTP_PASSWORD: str = "your_app_password"
    SENDER_EMAIL: str = "your_email@gmail.com"
    
    # Admin User Configuration
    ADMIN_EMAIL: str = "admin@university.edu"
    ADMIN_PASSWORD: str = "admin123"
    
    class Config:
        """Pydantic settings configuration."""
        env_file = ".env"
        case_sensitive = True
    
    def get_db_uri(self) -> str:
        """Get MongoDB connection URI."""
        return self.MONGODB_URI
    
    def get_jwt_secret(self) -> str:
        """Get JWT secret key."""
        return self.JWT_SECRET


@lru_cache()
def get_settings() -> Settings:
    """
    Get cached application settings.
    
    Returns:
        Settings: Application settings instance
    """
    return Settings()


# Export settings
settings = get_settings()
