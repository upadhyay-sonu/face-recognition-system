# API Documentation - Smart Attendance System

Complete REST API documentation for the University Smart Attendance System.

**Base URL:** `http://localhost:8000/api`

**Authentication:** JWT Bearer Token in Authorization header

## Authentication Endpoints

### Register User
```http
POST /auth/register
Content-Type: application/json

{
  "email": "user@university.edu",
  "password": "SecurePass123",
  "first_name": "John",
  "last_name": "Doe",
  "role": "student"  // admin, teacher, student
}
```

**Response (201):**
```json
{
  "id": "507f1f77bcf86cd799439011",
  "email": "user@university.edu",
  "first_name": "John",
  "last_name": "Doe",
  "role": "student",
  "created_at": "2024-01-15T10:00:00Z"
}
```

### Login
```http
POST /auth/login
Content-Type: application/json

{
  "email": "user@university.edu",
  "password": "SecurePass123"
}
```

**Response (200):**
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "token_type": "bearer",
  "user_id": "507f1f77bcf86cd799439011",
  "role": "student"
}
```

### Get Current User
```http
GET /auth/me
Authorization: Bearer {token}
```

**Response (200):**
```json
{
  "id": "507f1f77bcf86cd799439011",
  "email": "user@university.edu",
  "first_name": "John",
  "last_name": "Doe",
  "role": "student",
  "created_at": "2024-01-15T10:00:00Z"
}
```

## User Management Endpoints

### Get All Users
```http
GET /users/?role=student&skip=0&limit=50
Authorization: Bearer {token}
```

**Query Parameters:**
- `role` (optional): Filter by role
- `skip`: Pagination offset
- `limit`: Number of records

### Get User by ID
```http
GET /users/{user_id}
Authorization: Bearer {token}
```

### Create User
```http
POST /users/
Authorization: Bearer {token}
Content-Type: application/json

{
  "email": "newuser@university.edu",
  "password": "SecurePass123",
  "first_name": "Jane",
  "last_name": "Smith",
  "role": "teacher"
}
```

### Update User
```http
PUT /users/{user_id}
Authorization: Bearer {token}
Content-Type: application/json

{
  "first_name": "Jane",
  "last_name": "Smith",
  "is_active": true
}
```

### Delete User
```http
DELETE /users/{user_id}
Authorization: Bearer {token}
```

**Response (204):** No content

### Count Users by Role
```http
GET /users/count/by-role
Authorization: Bearer {token}
```

**Response:**
```json
{
  "admin": 1,
  "teacher": 5,
  "student": 150,
  "total": 156
}
```

## Face Recognition Endpoints

### Start Face Registration
```http
POST /faces/register/start
Authorization: Bearer {token}
Content-Type: application/json

{
  "student_id": "507f1f77bcf86cd799439011"
}
```

**Response:**
```json
{
  "session_id": "face_session_123",
  "student_id": "507f1f77bcf86cd799439011",
  "message": "Face registration started. Please capture 20-30 face images.",
  "required_images": 20
}
```

### Complete Face Registration
```http
POST /faces/register/complete
Authorization: Bearer {token}
Content-Type: application/json

{
  "student_id": "507f1f77bcf86cd799439011",
  "images": [
    "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEAYABgAAD...",
    "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEAYABgAAD...",
    // ... 20-30 base64 encoded images
  ]
}
```

**Response:**
```json
{
  "id": "507f1f77bcf86cd799439012",
  "student_id": "507f1f77bcf86cd799439011",
  "image_count": 25,
  "created_at": "2024-01-15T10:30:00Z"
}
```

### Check Face Registration Status
```http
GET /faces/check/{student_id}
Authorization: Bearer {token}
```

**Response:**
```json
{
  "registered": true,
  "student_id": "507f1f77bcf86cd799439011",
  "image_count": 25,
  "created_at": "2024-01-15T10:30:00Z"
}
```

### Recognize Face
```http
POST /faces/recognize
Authorization: Bearer {token}
Content-Type: application/json

{
  "embedding": [0.123, -0.456, 0.789, ...],  // 512-dimensional vector
  "threshold": 0.6
}
```

**Response:**
```json
{
  "matched": true,
  "student_id": "507f1f77bcf86cd799439011",
  "confidence_score": 0.92
}
```

## Course Management Endpoints

### Get All Courses
```http
GET /courses/?teacher_id={teacher_id}&skip=0&limit=50
Authorization: Bearer {token}
```

### Get Course by ID
```http
GET /courses/{course_id}
Authorization: Bearer {token}
```

### Create Course
```http
POST /courses/
Authorization: Bearer {token}
Content-Type: application/json

{
  "course_code": "CS101",
  "course_name": "Introduction to Programming",
  "description": "Learn programming basics",
  "credits": 4,
  "teacher_id": "507f1f77bcf86cd799439013"
}
```

### Update Course
```http
PUT /courses/{course_id}
Authorization: Bearer {token}
Content-Type: application/json

{
  "course_name": "Advanced Programming",
  "credits": 4
}
```

### Delete Course
```http
DELETE /courses/{course_id}
Authorization: Bearer {token}
```

### Enroll Student
```http
POST /courses/enroll
Authorization: Bearer {token}
Content-Type: application/json

{
  "student_id": "507f1f77bcf86cd799439011",
  "course_id": "507f1f77bcf86cd799439014"
}
```

### Get Course Students
```http
GET /courses/{course_id}/students
Authorization: Bearer {token}
```

### Unenroll Student
```http
DELETE /courses/{course_id}/unenroll/{student_id}
Authorization: Bearer {token}
```

## Attendance Endpoints

### Start Attendance Session
```http
POST /attendance/start-session
Authorization: Bearer {token}
Content-Type: application/json

{
  "course_id": "507f1f77bcf86cd799439014",
  "teacher_id": "507f1f77bcf86cd799439013",
  "classroom": "Room 101"
}
```

**Response:**
```json
{
  "id": "507f1f77bcf86cd799439015",
  "session_id": "SESSION-20240115100000",
  "course_id": "507f1f77bcf86cd799439014",
  "teacher_id": "507f1f77bcf86cd799439013",
  "classroom": "Room 101",
  "status": "active",
  "start_time": "2024-01-15T10:00:00Z",
  "end_time": null
}
```

### Mark Attendance
```http
POST /attendance/mark
Authorization: Bearer {token}
Content-Type: application/json

{
  "session_id": "507f1f77bcf86cd799439015",
  "embedding": [0.123, -0.456, 0.789, ...],  // 512-dimensional face embedding
  "confidence_threshold": 0.6,
  "image_path": "attendance/img_001.jpg"
}
```

**Response:**
```json
{
  "id": "507f1f77bcf86cd799439016",
  "student_id": "507f1f77bcf86cd799439011",
  "session_id": "507f1f77bcf86cd799439015",
  "status": "present",
  "timestamp": "2024-01-15T10:05:00Z",
  "confidence_score": 0.92
}
```

### End Attendance Session
```http
POST /attendance/end-session/{session_id}
Authorization: Bearer {token}
```

**Response:**
```json
{
  "message": "Session ended successfully",
  "session_id": "507f1f77bcf86cd799439015",
  "end_time": "2024-01-15T11:00:00Z"
}
```

### Get Session Report
```http
GET /attendance/session/{session_id}
Authorization: Bearer {token}
```

**Response:**
```json
{
  "session_id": "507f1f77bcf86cd799439015",
  "course_id": "507f1f77bcf86cd799439014",
  "teacher_id": "507f1f77bcf86cd799439013",
  "start_time": "2024-01-15T10:00:00Z",
  "end_time": "2024-01-15T11:00:00Z",
  "total_students": 50,
  "present_count": 45,
  "late_count": 3,
  "absent_count": 2,
  "attendance_records": [...]
}
```

### Get Student Attendance Report
```http
GET /attendance/report/student/{student_id}?course_id={course_id}
Authorization: Bearer {token}
```

### Get Course Attendance Report
```http
GET /attendance/report/course/{course_id}?start_date=2024-01-01&end_date=2024-01-31
Authorization: Bearer {token}
```

## Timetable Endpoints

### Get Course Timetable
```http
GET /timetable/course/{course_id}
Authorization: Bearer {token}
```

### Get Timetable by Day
```http
GET /timetable/monday
Authorization: Bearer {token}
```

**Days:** monday, tuesday, wednesday, thursday, friday, saturday, sunday

### Create Timetable Entry
```http
POST /timetable/
Authorization: Bearer {token}
Content-Type: application/json

{
  "course_id": "507f1f77bcf86cd799439014",
  "day": "monday",
  "start_time": "10:00",
  "end_time": "11:30",
  "classroom": "Room 101"
}
```

### Update Timetable Entry
```http
PUT /timetable/{entry_id}
Authorization: Bearer {token}
Content-Type: application/json

{
  "start_time": "09:00",
  "end_time": "10:30"
}
```

### Delete Timetable Entry
```http
DELETE /timetable/{entry_id}
Authorization: Bearer {token}
```

## Analytics Endpoints

### Get Admin Dashboard
```http
GET /analytics/dashboard/admin
Authorization: Bearer {token}
```

**Response:**
```json
{
  "total_users": 156,
  "total_teachers": 5,
  "total_students": 150,
  "total_courses": 20,
  "today_sessions": 5,
  "today_marked_attendance": 200
}
```

### Get Teacher Dashboard
```http
GET /analytics/dashboard/teacher/{teacher_id}
Authorization: Bearer {token}
```

### Get Student Dashboard
```http
GET /analytics/dashboard/student/{student_id}
Authorization: Bearer {token}
```

### Get Attendance Trends
```http
GET /analytics/attendance/trends?days=30&course_id={course_id}
Authorization: Bearer {token}
```

### Get Low Attendance Students
```http
GET /analytics/low-attendance?threshold=75
Authorization: Bearer {token}
```

### Get Class Statistics
```http
GET /analytics/class-statistics/{session_id}
Authorization: Bearer {token}
```

## Notification Endpoints

### Get User Notifications
```http
GET /notifications/user/{user_id}?unread_only=false&skip=0&limit=50
Authorization: Bearer {token}
```

### Create Notification
```http
POST /notifications/
Authorization: Bearer {token}
Content-Type: application/json

{
  "user_id": "507f1f77bcf86cd799439011",
  "type": "attendance_alert",
  "title": "Attendance Alert",
  "message": "Your attendance is below 75%",
  "data": {"percentage": 72}
}
```

### Mark Notification as Read
```http
PUT /notifications/{notification_id}/read
Authorization: Bearer {token}
```

### Mark All Notifications as Read
```http
PUT /notifications/user/{user_id}/read-all
Authorization: Bearer {token}
```

### Delete Notification
```http
DELETE /notifications/{notification_id}
Authorization: Bearer {token}
```

### Get Unread Count
```http
GET /notifications/count/unread/{user_id}
Authorization: Bearer {token}
```

## Error Responses

### 400 Bad Request
```json
{
  "detail": "Invalid request data"
}
```

### 401 Unauthorized
```json
{
  "detail": "Not authenticated"
}
```

### 403 Forbidden
```json
{
  "detail": "User account is inactive"
}
```

### 404 Not Found
```json
{
  "detail": "Resource not found"
}
```

### 409 Conflict
```json
{
  "detail": "Email already registered"
}
```

### 500 Internal Server Error
```json
{
  "detail": "Internal server error",
  "error_type": "Exception"
}
```

## Status Codes

| Code | Meaning |
|------|---------|
| 200 | OK |
| 201 | Created |
| 204 | No Content |
| 400 | Bad Request |
| 401 | Unauthorized |
| 403 | Forbidden |
| 404 | Not Found |
| 409 | Conflict |
| 500 | Server Error |

## Rate Limiting

- 100 requests per minute per IP
- 1000 requests per hour per user

---

**Last Updated:** January 2024
**Version:** 1.0.0
