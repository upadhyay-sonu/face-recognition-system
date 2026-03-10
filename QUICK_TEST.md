# Quick Test Guide

## System Check

Before testing, ensure all services are running:

```bash
# Terminal 1 - Backend
cd backend
source venv/bin/activate  # or venv\Scripts\activate on Windows
python -m uvicorn app.main:app --reload

# Terminal 2 - Frontend
cd frontend
npm start

# Terminal 3 - MongoDB (if not already running)
mongod
```

Expected output:
- Backend: `Uvicorn running on http://127.0.0.1:8000`
- Frontend: `webpack compiled with X warning(s)` on `localhost:3000`
- Both should show `Application startup successful` or `Compiled successfully`

## Health Check

Test backend is working:
```bash
curl http://localhost:8000/health
```

Expected response:
```json
{
  "status": "healthy",
  "service": "Smart Attendance System API",
  "version": "1.0.0",
  "database": "connected"
}
```

## API Documentation

Open browser and navigate to:
```
http://localhost:8000/docs
```

This shows all available endpoints and allows testing them directly.

## User Registration & Login

### Step 1: Create Teacher Account

Using Postman or curl:
```bash
POST http://localhost:8000/api/auth/register
Content-Type: application/json

{
  "email": "teacher@example.com",
  "password": "Teacher@123",
  "first_name": "John",
  "last_name": "Doe",
  "role": "teacher"
}
```

Response:
```json
{
  "id": "60d5ec49b6d4b5001f4e8c1a",
  "email": "teacher@example.com",
  "first_name": "John",
  "last_name": "Doe",
  "role": "teacher"
}
```

### Step 2: Create Student Account

```bash
POST http://localhost:8000/api/auth/register
Content-Type: application/json

{
  "email": "student1@example.com",
  "password": "Student@123",
  "first_name": "Jane",
  "last_name": "Smith",
  "role": "student"
}
```

### Step 3: Login

```bash
POST http://localhost:8000/api/auth/login
Content-Type: application/json

{
  "email": "teacher@example.com",
  "password": "Teacher@123"
}
```

Response includes `access_token`. Use this in subsequent requests:
```
Authorization: Bearer {access_token}
```

## Course Setup

### Create Course (as Teacher)

```bash
POST http://localhost:8000/api/courses/
Authorization: Bearer {teacher_token}
Content-Type: application/json

{
  "course_code": "CS101",
  "course_name": "Introduction to CS",
  "description": "Basics of computer science"
}
```

Response:
```json
{
  "id": "60d5ec49b6d4b5001f4e8c1b",
  "course_code": "CS101",
  "course_name": "Introduction to CS"
}
```

### Enroll Student

```bash
POST http://localhost:8000/api/courses/enroll
Authorization: Bearer {teacher_token}
Content-Type: application/json

{
  "course_id": "60d5ec49b6d4b5001f4e8c1b",
  "student_id": "60d5ec49b6d4b5001f4e8c1c"
}
```

## Face Registration

### 1. Start Registration (as Student)

```bash
POST http://localhost:8000/api/faces/register/start
Authorization: Bearer {student_token}
Content-Type: application/json

{
  "student_id": "60d5ec49b6d4b5001f4e8c1c"
}
```

### 2. Capture Face Images

In frontend, student can:
1. Go to `/face-registration`
2. Click "Enable Camera"
3. Click "Capture Frames"
4. System captures 20-30 images

Or manually capture and send:

```bash
# Convert image to base64 first
# Python example:
import base64
with open('face.jpg', 'rb') as f:
    image_b64 = base64.b64encode(f.read()).decode()
```

### 3. Complete Registration

```bash
POST http://localhost:8000/api/faces/register/complete
Authorization: Bearer {student_token}
Content-Type: application/json

{
  "student_id": "60d5ec49b6d4b5001f4e8c1c",
  "images": [
    "data:image/jpeg;base64,{image_data_1}",
    "data:image/jpeg;base64,{image_data_2}",
    ...
  ]
}
```

### 4. Check Registration

```bash
GET http://localhost:8000/api/faces/check/60d5ec49b6d4b5001f4e8c1c
Authorization: Bearer {student_token}
```

Response:
```json
{
  "registered": true,
  "student_id": "60d5ec49b6d4b5001f4e8c1c",
  "image_count": 25,
  "created_at": "2024-03-10T10:30:00"
}
```

## Attendance Session

### 1. Start Session (as Teacher)

```bash
POST http://localhost:8000/api/attendance/start-session
Authorization: Bearer {teacher_token}
Content-Type: application/json

{
  "course_id": "60d5ec49b6d4b5001f4e8c1b",
  "teacher_id": "60d5ec49b6d4b5001f4e8c1a",
  "classroom": "Room 101"
}
```

Response:
```json
{
  "id": "60d5ec49b6d4b5001f4e8c1d",
  "session_id": "SESSION-20240310103000",
  "course_id": "60d5ec49b6d4b5001f4e8c1b",
  "status": "active",
  "start_time": "2024-03-10T10:30:00"
}
```

### 2. Start Live Recognition (Frontend)

Teacher goes to `/live-attendance/{sessionId}` and:
1. Camera initializes automatically
2. Clicks "Start Recognition"
3. System captures frames every 1 second

Each frame is processed:
```bash
POST http://localhost:8000/api/recognition/recognize-base64
Authorization: Bearer {teacher_token}
Content-Type: application/json

{
  "image_data": "data:image/jpeg;base64,...",
  "session_id": "60d5ec49b6d4b5001f4e8c1d",
  "threshold": 0.6
}
```

Response (if student recognized):
```json
{
  "success": true,
  "recognized": [
    {
      "student_id": "60d5ec49b6d4b5001f4e8c1c",
      "status": "present",
      "confidence": 0.92,
      "is_new": true
    }
  ],
  "unknown_count": 0,
  "timestamp": "2024-03-10T10:35:00"
}
```

### 3. Monitor Session (Real-time)

```bash
GET http://localhost:8000/api/recognition/session-stats/60d5ec49b6d4b5001f4e8c1d
Authorization: Bearer {teacher_token}
```

Response:
```json
{
  "session_id": "60d5ec49b6d4b5001f4e8c1d",
  "status": "active",
  "total_students": 30,
  "present_count": 15,
  "late_count": 2,
  "absent_count": 0,
  "marked_count": 17,
  "pending_count": 13,
  "attendance_percentage": 56.67,
  "timestamp": "2024-03-10T10:45:00"
}
```

### 4. End Session

```bash
POST http://localhost:8000/api/attendance/end-session/60d5ec49b6d4b5001f4e8c1d
Authorization: Bearer {teacher_token}
```

This marks remaining students as "absent".

### 5. View Session Report

```bash
GET http://localhost:8000/api/attendance/session/60d5ec49b6d4b5001f4e8c1d
Authorization: Bearer {teacher_token}
```

Response includes detailed attendance records for all students.

## Student Dashboard

Student can view:
```bash
GET http://localhost:8000/api/analytics/dashboard/student/60d5ec49b6d4b5001f4e8c1c
Authorization: Bearer {student_token}
```

Shows:
- Enrolled courses
- Course attendance percentages
- Individual session records
- Face registration status

## Teacher Dashboard

```bash
GET http://localhost:8000/api/analytics/dashboard/teacher/60d5ec49b6d4b5001f4e8c1a
Authorization: Bearer {teacher_token}
```

Shows:
- Assigned courses
- Today's classes
- Active sessions
- Recent attendance sessions

## Common Test Scenarios

### Scenario 1: Single Student Attendance
1. Create teacher & student
2. Create course & enroll student
3. Student registers face
4. Teacher starts session
5. Student appears in camera
6. Attendance marked automatically

### Scenario 2: Multiple Students
1. Create 5 students
2. Enroll all in same course
3. All register faces
4. Teacher starts session
5. Multiple students appear in frame
6. All automatically marked present/late

### Scenario 3: Duplicate Prevention
1. Student marked as present
2. Student appears again in camera
3. System recognizes but doesn't duplicate mark
4. Dashboard shows student only once with first timestamp

### Scenario 4: Unknown Face
1. Unknown person appears in camera
2. System detects face but confidence < threshold
3. Returns "Unknown face - not registered"
4. No attendance marked
5. Count as "unrecognized" in statistics

## Frontend Testing

### Login Page
- Navigate to `http://localhost:3000/login`
- Login as teacher/student
- Check auth token is saved
- Logout and verify redirect to login

### Teacher Dashboard
- View assigned courses
- View today's classes
- Check active sessions
- Start new attendance session

### Live Attendance
- Camera initializes
- Resolution shows 640x480
- Frame rate ~1 FPS (1 second interval)
- Recognized students appear in list
- Statistics update in real-time

### Student Dashboard
- View enrolled courses
- Check attendance percentage
- View registration status
- See course attendance breakdown

## Database Inspection

Using MongoDB shell:

```bash
# Connect
mongo

# Select database
use smart_attendance_system

# View collections
show collections

# View sample student
db.students.findOne()

# View attendance for a session
db.attendance.find({session_id: ObjectId("...")})

# Count recognized students
db.face_embeddings.countDocuments()

# View session stats
db.class_sessions.findOne({status: "active"})
```

## Debugging

### Check API Logs
Backend logs all requests and errors:
```
INFO:     Uvicorn running on http://127.0.0.1:8000
INFO:app.database:Connected to MongoDB
INFO:app.ai_engine:FaceNet model loaded
INFO:app.main:Attendance marked for student ...
```

### Check Browser Console
Frontend logs to browser console:
- `Camera initialized`
- `Recognition started/stopped`
- `Frame captured and sent`
- `Student recognized: {student_id}`

### Test Individual Endpoints

Use Postman/Insomnia to test:
1. Create dummy data
2. Test recognition with sample images
3. Verify database updates
4. Check response times

## Performance Metrics

Monitor:
- Frame processing time: ~100-500ms
- Recognition latency: ~200-800ms
- Database operations: <100ms
- API response time: <1000ms

Bottlenecks:
- Face detection (MTCNN): ~300ms
- Embedding generation (FaceNet): ~200ms
- Similarity matching: <50ms

## Common Issues & Solutions

| Issue | Solution |
|-------|----------|
| Camera permission denied | Check browser settings, allow camera |
| No faces detected | Ensure proper lighting, front-facing |
| Low recognition accuracy | Register more images, better lighting |
| Database connection error | Start MongoDB, check `MONGODB_URL` |
| CORS errors | Check `CORS_ORIGINS` in backend `.env` |
| Token expired | Re-login to get new token |
| Frame sending too fast | Increase capture interval (ms) |
| High memory usage | Reduce captured frame size |

## Next Steps

After successful testing:
1. Deploy to production server
2. Customize UI with your branding
3. Set up email notifications
4. Configure backup strategy
5. Monitor system performance
6. Gather user feedback

Good luck with your Smart Attendance System!
