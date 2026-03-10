"""
MongoDB database connection and initialization module.
Manages connection pooling and database setup.
"""

from pymongo import MongoClient
from pymongo.errors import ConnectionFailure
from contextlib import contextmanager
import logging
from typing import Optional
from app.config import get_settings

logger = logging.getLogger(__name__)

# Global database client
_client: Optional[MongoClient] = None
_db = None


def connect_to_db():
    """
    Connect to MongoDB database.
    
    Raises:
        ConnectionFailure: If connection cannot be established
    """
    global _client, _db
    
    try:
        settings = get_settings()
        _client = MongoClient(settings.MONGODB_URI, serverSelectionTimeoutMS=5000)
        
        # Verify connection
        _client.admin.command('ping')
        
        _db = _client[settings.DATABASE_NAME]
        logger.info(f"Connected to MongoDB: {settings.DATABASE_NAME}")
        
        # Create indexes
        _create_indexes()
        
    except ConnectionFailure as e:
        logger.error(f"Failed to connect to MongoDB: {e}")
        raise


def close_db():
    """Close MongoDB connection."""
    global _client
    if _client:
        _client.close()
        logger.info("MongoDB connection closed")


def get_db():
    """
    Get database instance.
    
    Returns:
        Database: MongoDB database instance
    """
    if _db is None:
        connect_to_db()
    return _db


def _create_indexes():
    """Create necessary MongoDB indexes for performance optimization."""
    try:
        db = get_db()
        
        # User indexes
        db.users.create_index("email", unique=True)
        db.users.create_index("role")
        
        # Student indexes
        db.students.create_index("user_id", unique=True)
        db.students.create_index("enrollment_number", unique=True)
        
        # Face embeddings indexes
        db.face_embeddings.create_index("student_id")
        db.face_embeddings.create_index([("student_id", 1), ("created_at", -1)])
        
        # Class sessions indexes
        db.class_sessions.create_index("course_id")
        db.class_sessions.create_index("teacher_id")
        db.class_sessions.create_index([("start_time", -1)])
        
        # Attendance indexes
         db.attendance.create_index("student_id")
         db.attendance.create_index("session_id")
         db.attendance.create_index([("student_id", 1), ("session_id", 1)], unique=True)
         db.attendance.create_index([("session_id", 1), ("timestamp", -1)])
         db.attendance.create_index([("student_id", 1), ("date", 1)], unique=False)
         db.attendance.create_index("date")
        
        # Timetable indexes
        db.timetable.create_index("course_id")
        db.timetable.create_index([("course_id", 1), ("day", 1)])
        
        # Enrollments indexes
        db.enrollments.create_index([("student_id", 1), ("course_id", 1)], unique=True)
        db.enrollments.create_index("course_id")
        
        # Courses indexes
        db.courses.create_index("course_code", unique=True)
        db.courses.create_index("teacher_id")
        
        # Notifications indexes
        db.notifications.create_index("user_id")
        db.notifications.create_index([("user_id", 1), ("created_at", -1)])
        db.notifications.create_index([("created_at", 1)], expireAfterSeconds=2592000)  # 30 days TTL
        
        logger.info("Database indexes created successfully")
        
    except Exception as e:
        logger.warning(f"Error creating indexes: {e}")


@contextmanager
def get_db_context():
    """
    Context manager for database operations.
    
    Yields:
        Database: MongoDB database instance
    """
    try:
        db = get_db()
        yield db
    finally:
        pass


# Collections helper functions
def get_collection(collection_name: str):
    """
    Get a specific collection from the database.
    
    Args:
        collection_name (str): Name of the collection
        
    Returns:
        Collection: MongoDB collection instance
    """
    return get_db()[collection_name]
