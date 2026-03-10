"""
Main FastAPI application entry point.
Initializes the API server with all routes and middleware.
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
import logging
from contextlib import asynccontextmanager

from app.config import get_settings
from app.database import connect_to_db, close_db, get_db, get_collection
from app.routes import auth, users, faces, attendance, courses, analytics, timetable, notifications, recognition, face_auth, student_attendance

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# Get settings
settings = get_settings()


@asynccontextmanager
async def lifespan(app: FastAPI):
    """
    Lifespan context manager for application startup and shutdown.
    
    Args:
        app (FastAPI): FastAPI application instance
    """
    # Startup
    logger.info("Starting Smart Attendance System API...")
    try:
        connect_to_db()
        _initialize_admin_user()
        logger.info("Application startup successful")
    except Exception as e:
        logger.error(f"Application startup failed: {e}")
        raise
    
    yield
    
    # Shutdown
    logger.info("Shutting down Smart Attendance System API...")
    close_db()


# Create FastAPI application
app = FastAPI(
    title=settings.API_TITLE,
    description="AI-powered face recognition attendance system for universities",
    version=settings.API_VERSION,
    lifespan=lifespan
)

# Configure CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ============ Health Check Endpoint ============

@app.get("/health", tags=["Health"])
async def health_check():
    """
    Health check endpoint for monitoring.
    
    Returns:
        dict: Health status
    """
    try:
        db = get_db()
        db.admin.command('ping')
        return {
            "status": "healthy",
            "service": "Smart Attendance System API",
            "version": settings.API_VERSION,
            "database": "connected"
        }
    except Exception as e:
        return JSONResponse(
            status_code=503,
            content={
                "status": "unhealthy",
                "error": str(e)
            }
        )


@app.get("/", tags=["Root"])
async def root():
    """
    Root endpoint providing API information.
    
    Returns:
        dict: API information
    """
    return {
        "message": "Welcome to Smart Attendance System API",
        "version": settings.API_VERSION,
        "documentation": "/docs",
        "openapi_schema": "/openapi.json"
    }


# ============ Include Routers ============

app.include_router(
    auth.router,
    prefix="/api/auth",
    tags=["Authentication"]
)

app.include_router(
    users.router,
    prefix="/api/users",
    tags=["Users"]
)

app.include_router(
    faces.router,
    prefix="/api/faces",
    tags=["Face Recognition"]
)

app.include_router(
    attendance.router,
    prefix="/api/attendance",
    tags=["Attendance"]
)

app.include_router(
    courses.router,
    prefix="/api/courses",
    tags=["Courses"]
)

app.include_router(
    analytics.router,
    prefix="/api/analytics",
    tags=["Analytics"]
)

app.include_router(
    timetable.router,
    prefix="/api/timetable",
    tags=["Timetable"]
)

app.include_router(
    notifications.router,
    prefix="/api/notifications",
    tags=["Notifications"]
)

app.include_router(
    recognition.router,
    prefix="/api/recognition",
    tags=["Real-time Recognition"]
)

app.include_router(
    face_auth.router,
    prefix="/api/auth",
    tags=["Face Authentication"]
)

app.include_router(
    student_attendance.router,
    prefix="/api/auth",
    tags=["Student Attendance"]
)


# ============ Error Handlers ============

@app.exception_handler(Exception)
async def global_exception_handler(request, exc):
    """
    Global exception handler for unhandled errors.
    
    Args:
        request: HTTP request
        exc: Exception instance
        
    Returns:
        JSONResponse: Error response
    """
    logger.error(f"Unhandled exception: {exc}", exc_info=True)
    return JSONResponse(
        status_code=500,
        content={
            "detail": "Internal server error",
            "error_type": type(exc).__name__
        }
    )


# ============ Helper Functions ============

def _initialize_admin_user():
    """
    Initialize admin user on first run if not exists.
    This is only for development purposes.
    """
    try:
        from app.auth import auth_manager
        from bson import ObjectId
        
        db = get_db()
        users_collection = db.users
        
        # Check if admin exists
        admin = users_collection.find_one({"role": "admin"})
        
        if not admin:
            # Create default admin user
            admin_user = {
                "_id": ObjectId(),
                "email": settings.ADMIN_EMAIL,
                "password_hash": auth_manager.hash_password(settings.ADMIN_PASSWORD),
                "first_name": "System",
                "last_name": "Administrator",
                "role": "admin",
                "created_at": __import__('datetime').datetime.now(),
                "updated_at": __import__('datetime').datetime.now(),
                "is_active": True
            }
            
            users_collection.insert_one(admin_user)
            logger.info(f"Created default admin user: {settings.ADMIN_EMAIL}")
            logger.warning("IMPORTANT: Change admin password in production!")
    
    except Exception as e:
        logger.warning(f"Could not initialize admin user: {e}")


if __name__ == "__main__":
    import uvicorn
    
    uvicorn.run(
        "app.main:app",
        host=settings.HOST,
        port=settings.PORT,
        reload=settings.DEBUG,
        workers=1 if settings.DEBUG else settings.WORKERS,
        log_level=settings.LOG_LEVEL.lower()
    )
