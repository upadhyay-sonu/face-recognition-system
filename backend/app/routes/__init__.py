"""Routes module containing all API endpoint definitions."""

from . import auth, users, faces, attendance, courses, analytics, timetable, notifications, recognition, face_auth, student_attendance

__all__ = [
    'auth',
    'users',
    'faces',
    'attendance',
    'courses',
    'analytics',
    'timetable',
    'notifications',
    'recognition',
    'face_auth',
    'student_attendance'
]
