"""Routes module containing all API endpoint definitions."""

from . import auth, users, faces, attendance, courses, analytics, timetable, notifications, recognition, face_auth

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
    'face_auth'
]
