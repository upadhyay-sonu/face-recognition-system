"""
Pydantic schemas for request/response validation.
Defines data models for all API endpoints.
"""

from pydantic import BaseModel, EmailStr, Field, validator
from typing import Optional, List
from datetime import datetime
from enum import Enum


# ============ Authentication Models ============

class UserRole(str, Enum):
    """User role enumeration."""
    ADMIN = "admin"
    TEACHER = "teacher"
    STUDENT = "student"


class UserRegister(BaseModel):
    """User registration request model."""
    email: EmailStr
    password: str = Field(..., min_length=6)
    first_name: str = Field(..., min_length=2)
    last_name: str = Field(..., min_length=2)
    role: UserRole
    
    @validator('password')
    def validate_password(cls, v):
        """Validate password strength."""
        if not any(c.isupper() for c in v):
            raise ValueError('Password must contain at least one uppercase letter')
        if not any(c.isdigit() for c in v):
            raise ValueError('Password must contain at least one digit')
        return v


class UserLogin(BaseModel):
    """User login request model."""
    email: EmailStr
    password: str


class FaceLoginRequest(BaseModel):
    """Face recognition login request model."""
    image: Optional[str] = None  # Base64 encoded image (preferred)
    image_data: Optional[str] = None  # Base64 encoded image (fallback)
    
    class Config:
        allow_population_by_field_name = True


class TokenResponse(BaseModel):
    """Token response model."""
    access_token: str
    token_type: str = "bearer"
    user_id: str
    role: UserRole


class UserResponse(BaseModel):
    """User response model."""
    id: str = Field(..., alias="_id")
    email: str
    first_name: str
    last_name: str
    role: UserRole
    created_at: datetime
    
    class Config:
        populate_by_name = True


# ============ Student Models ============

class StudentCreate(BaseModel):
    """Student creation model."""
    user_id: str
    enrollment_number: str
    batch: str
    department: str


class StudentResponse(BaseModel):
    """Student response model."""
    id: str = Field(..., alias="_id")
    user_id: str
    enrollment_number: str
    batch: str
    department: str
    
    class Config:
        populate_by_name = True


# ============ Face Registration Models ============

class FaceImageUpload(BaseModel):
    """Face image upload model."""
    image_data: str  # Base64 encoded image
    timestamp: datetime = Field(default_factory=datetime.now)


class FaceRegistrationStart(BaseModel):
    """Face registration start model."""
    student_id: str


class FaceRegistrationComplete(BaseModel):
    """Face registration completion model."""
    student_id: str
    images: List[str]  # List of base64 encoded images


class FaceEmbeddingResponse(BaseModel):
    """Face embedding response model."""
    id: str = Field(..., alias="_id")
    student_id: str
    image_count: int
    created_at: datetime
    
    class Config:
        populate_by_name = True


# ============ Course Models ============

class CourseCreate(BaseModel):
    """Course creation model."""
    course_code: str
    course_name: str
    description: Optional[str] = None
    credits: int
    teacher_id: str


class CourseResponse(BaseModel):
    """Course response model."""
    id: str = Field(..., alias="_id")
    course_code: str
    course_name: str
    description: Optional[str]
    credits: int
    teacher_id: str
    created_at: datetime
    
    class Config:
        populate_by_name = True


# ============ Enrollment Models ============

class EnrollmentCreate(BaseModel):
    """Enrollment creation model."""
    student_id: str
    course_id: str


class EnrollmentResponse(BaseModel):
    """Enrollment response model."""
    id: str = Field(..., alias="_id")
    student_id: str
    course_id: str
    enrolled_at: datetime
    
    class Config:
        populate_by_name = True


# ============ Timetable Models ============

class DayOfWeek(str, Enum):
    """Day of week enumeration."""
    MONDAY = "monday"
    TUESDAY = "tuesday"
    WEDNESDAY = "wednesday"
    THURSDAY = "thursday"
    FRIDAY = "friday"
    SATURDAY = "saturday"
    SUNDAY = "sunday"


class TimetableCreate(BaseModel):
    """Timetable creation model."""
    course_id: str
    day: DayOfWeek
    start_time: str  # HH:MM format
    end_time: str    # HH:MM format
    classroom: str


class TimetableResponse(BaseModel):
    """Timetable response model."""
    id: str = Field(..., alias="_id")
    course_id: str
    day: DayOfWeek
    start_time: str
    end_time: str
    classroom: str
    created_at: datetime
    
    class Config:
        populate_by_name = True


# ============ Class Session Models ============

class SessionStatus(str, Enum):
    """Session status enumeration."""
    PENDING = "pending"
    ACTIVE = "active"
    COMPLETED = "completed"


class ClassSessionCreate(BaseModel):
    """Class session creation model."""
    course_id: str
    teacher_id: str
    classroom: str


class ClassSessionResponse(BaseModel):
    """Class session response model."""
    id: str = Field(..., alias="_id")
    session_id: str
    course_id: str
    teacher_id: str
    classroom: str
    status: SessionStatus
    start_time: datetime
    end_time: Optional[datetime] = None
    
    class Config:
        populate_by_name = True


class ClassSessionEnd(BaseModel):
    """Class session end model."""
    session_id: str


# ============ Attendance Models ============

class AttendanceStatus(str, Enum):
    """Attendance status enumeration."""
    PRESENT = "present"
    LATE = "late"
    ABSENT = "absent"


class AttendanceRecord(BaseModel):
    """Attendance record model."""
    student_id: str
    session_id: str
    status: AttendanceStatus
    timestamp: datetime = Field(default_factory=datetime.now)
    confidence_score: float
    face_image_path: Optional[str] = None


class AttendanceResponse(BaseModel):
    """Attendance response model."""
    id: str = Field(..., alias="_id")
    student_id: str
    session_id: str
    status: AttendanceStatus
    timestamp: datetime
    confidence_score: float
    
    class Config:
        populate_by_name = True


class AttendanceMarkRequest(BaseModel):
    """Mark attendance request model."""
    session_id: str
    embedding: List[float]
    image_path: Optional[str] = None
    confidence_threshold: float = 0.6


# ============ Notification Models ============

class NotificationType(str, Enum):
    """Notification type enumeration."""
    ATTENDANCE_ALERT = "attendance_alert"
    LOW_ATTENDANCE = "low_attendance"
    SESSION_START = "session_start"
    UNKNOWN_FACE = "unknown_face"
    SYSTEM_ALERT = "system_alert"


class NotificationCreate(BaseModel):
    """Notification creation model."""
    user_id: str
    type: NotificationType
    title: str
    message: str
    data: Optional[dict] = None


class NotificationResponse(BaseModel):
    """Notification response model."""
    id: str = Field(..., alias="_id")
    user_id: str
    type: NotificationType
    title: str
    message: str
    read: bool = False
    created_at: datetime
    
    class Config:
        populate_by_name = True


# ============ Report Models ============

class AttendanceReportSummary(BaseModel):
    """Attendance report summary model."""
    total_sessions: int
    present_count: int
    late_count: int
    absent_count: int
    attendance_percentage: float


class CourseAttendanceReport(BaseModel):
    """Course attendance report model."""
    course_id: str
    course_name: str
    attendance_summary: AttendanceReportSummary
    dates: List[datetime]
    statuses: List[str]


class StudentAttendanceHistory(BaseModel):
    """Student attendance history model."""
    student_id: str
    records: List[AttendanceResponse]
    summary: AttendanceReportSummary


class ClassSessionReport(BaseModel):
    """Class session report model."""
    session_id: str
    course_id: str
    teacher_id: str
    start_time: datetime
    end_time: Optional[datetime]
    total_students: int
    present_count: int
    late_count: int
    absent_count: int
    attendance_records: List[AttendanceResponse]


# ============ Analytics Models ============

class DashboardStats(BaseModel):
    """Dashboard statistics model."""
    total_users: int
    total_teachers: int
    total_students: int
    total_courses: int
    today_sessions: int
    today_marked_attendance: int


class AttendanceTrend(BaseModel):
    """Attendance trend model."""
    date: datetime
    total_sessions: int
    present_count: int
    attendance_percentage: float


# ============ Live Attendance Models ============

class LiveAttendanceUpdate(BaseModel):
    """Live attendance update model."""
    session_id: str
    student_id: str
    status: AttendanceStatus
    timestamp: datetime
    confidence_score: float


class RecognizedFaceData(BaseModel):
    """Recognized face data model."""
    student_id: str
    student_name: str
    confidence_score: float
    timestamp: datetime
