# Face Recognition System - Testing Guide

Complete testing procedures for all face recognition features.

---

## 🎯 Test Scenarios

### Scenario 1: Face Registration
**Goal:** Verify that students can register their faces

**Steps:**
1. Navigate to student registration page
2. Fill in basic information
3. Click "Register Face"
4. Camera opens
5. Capture 5-10 face images
6. Submit for processing

**Expected Results:**
- ✅ Camera opens without permission errors
- ✅ Each frame captured shows feedback
- ✅ Embeddings generated successfully
- ✅ Success message displays
- ✅ Embeddings stored in MongoDB

**Verification:**
```javascript
// In MongoDB console
db.face_embeddings.findOne({ student_id: ObjectId("...") })
// Should have embedding array with 512 floats
```

---

### Scenario 2: Face Login
**Goal:** Verify users can login using face recognition

**Steps:**
1. Navigate to login page
2. Click "Face Login" tab
3. Click "Start Camera"
4. Position face in frame
5. Wait for auto-capture or click "Capture"
6. System matches face and authenticates

**Expected Results:**
- ✅ Camera opens and shows video stream
- ✅ Border appears around face area
- ✅ FPS counter shows frame rate
- ✅ Frame counter increments
- ✅ On successful match: redirects to dashboard
- ✅ On failed match: shows error message

**Test Cases:**

**Test 2.1: Successful Face Login**
- Register face first
- Wait for exact match
- Verify redirect to dashboard
- Check JWT token in localStorage

**Test 2.2: Unknown Face**
- Try logging in with unknown face
- Verify error: "Face not recognized"
- Verify NOT redirected

**Test 2.3: Multiple Faces in Frame**
- Stand with another person
- Verify error: "Multiple faces detected"
- Verify NOT redirected

**Test 2.4: No Face in Frame**
- Show blank image
- Verify error: "No face detected"
- Verify NOT redirected

**Test 2.5: Poor Lighting**
- Capture with bad lighting
- Verify low confidence score or error
- System should reject

---

### Scenario 3: Real-Time Attendance Marking
**Goal:** Verify face detection and attendance marking during active session

**Prerequisites:**
- Teacher logged in
- Course created with enrolled students
- All students registered faces

**Steps:**
1. Teacher starts attendance session
2. Camera feed shows in dashboard
3. Each student walks past camera
4. Real-time statistics update
5. Teacher ends session

**Expected Results:**

**Test 3.1: Single Student Recognition**
- ✅ Student face detected
- ✅ Name appears in "Recognized Students" list
- ✅ Status shows "Present"
- ✅ Confidence score displays
- ✅ Attendance record created in database
- ✅ Statistics update

**Test 3.2: Multiple Students in Frame**
- ✅ All faces detected (up to 5-10)
- ✅ Each student marked individually
- ✅ All appear in recognized list
- ✅ No duplicate marks

**Test 3.3: Duplicate Prevention**
- Same student walks past twice
- First time: Marked "Present"
- Second time: Shows "Duplicate" indicator
- Only one record in database
- Statistics not double-counted

**Test 3.4: Grace Period (10 minutes)**
- Session starts at 10:00 AM
- Student 1 marks at 10:08 AM → Status: "Present"
- Student 2 marks at 10:12 AM → Status: "Late"
- Verify in database

**Test 3.5: Unknown Student**
- Person with unregistered face appears
- Shows "Unknown" in list
- NOT marked in attendance
- NOT counted in statistics

**Test 3.6: Poor Quality Image**
- Blurry frame / bad angle
- System should skip or low confidence
- Not marked if below threshold

---

### Scenario 4: Live Dashboard
**Goal:** Verify real-time attendance dashboard accuracy

**Metrics to Verify:**

| Metric | Expected Behavior |
|--------|------------------|
| Total Enrolled | Matches course enrollment count |
| Present Count | Increments as faces matched |
| Late Count | Increments after 10-min grace |
| Pending Count | Decrements as students mark |
| Marked Count | Total = Present + Late + Absent |
| Progress Bar | Fills as students marked |

**Test 4.1: Real-Time Updates**
- Refresh interval: every 3 seconds
- Statistics update in real-time
- No manual refresh needed
- Camera FPS > 15 fps

**Test 4.2: Recognized Students List**
```
Expected format:
[
  {
    "student_id": "507f...",
    "name": "John Doe",
    "status": "present",
    "confidence_score": 0.89,
    "timestamp": "2024-03-10T10:30:00"
  }
]
```

**Test 4.3: Session Statistics Summary**
```
Verify displayed:
- Session ID
- Course ID
- Start Time
- Status (Active/Completed)
- All student counts
```

---

### Scenario 5: Error Handling
**Goal:** Verify graceful error handling

**Test 5.1: Camera Permission Denied**
- User denies camera permission
- App shows: "Camera access denied"
- No crash
- User can retry

**Test 5.2: Network Error During Login**
- Simulate network timeout
- App shows: "Connection error"
- No token generated
- User not authenticated

**Test 5.3: Server Error (500)**
- Backend throws error
- App shows: "Face login failed"
- No token generated
- Can retry

**Test 5.4: Invalid Session**
- Try marking attendance with fake session ID
- Error: "Session not found"
- Attendance not marked

**Test 5.5: Inactive Session**
- Session already ended
- Try to mark attendance
- Error: "Session is not active"
- Attendance not marked

---

### Scenario 6: Security Tests
**Goal:** Verify security measures

**Test 6.1: Duplicate Attendance Prevention**
```python
# Insert two attendance records with same student_id and session_id
# Only one should be created
db.attendance.find({
  "student_id": ObjectId("..."),
  "session_id": ObjectId("...")
})
// Should return: 1 record (or 0 if new)
```

**Test 6.2: Unknown Face Not Marked**
- Try to authenticate with non-student face
- Verify: No attendance record created
- Verify: No JWT token generated

**Test 6.3: Confidence Threshold**
- Default: 0.6
- Test with 0.9: Stricter (fewer matches)
- Test with 0.4: Lenient (more matches)
- Verify threshold respected

**Test 6.4: Login Attempt Logging**
```javascript
// Verify all login attempts logged
db.login_logs.find({})
// Should contain:
// - user_id
// - login_method ("face_recognition" or "email")
// - confidence_score
// - timestamp
```

**Test 6.5: Active User Verification**
- Disable student user account
- Try face login
- Error: "User account is inactive"
- Not authenticated

---

## 🔬 Technical Tests

### API Endpoint Tests

#### Test 1: POST /api/auth/face-login

**Valid Request:**
```bash
curl -X POST http://localhost:8000/api/auth/face-login \
  -H "Content-Type: application/json" \
  -d '{
    "image_data": "iVBORw0KGgoAAAANSUhEUgAAAAUA..."
  }'
```

**Expected Response:**
```json
{
  "access_token": "eyJhbGc...",
  "token_type": "bearer",
  "user_id": "507f1f77bcf86cd799439011",
  "role": "student"
}
```

**Test Cases:**
- ✅ Valid base64 image → 200 OK
- ✅ Missing image_data → 400 Bad Request
- ✅ Invalid base64 → 400 Bad Request
- ✅ No face detected → 401 Unauthorized
- ✅ Multiple faces → 400 Bad Request
- ✅ Unknown face → 401 Unauthorized

#### Test 2: POST /api/attendance/mark-by-face/{session_id}

**Valid Request:**
```bash
curl -X POST http://localhost:8000/api/attendance/mark-by-face/SESSION_ID \
  -H "Authorization: Bearer TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "image_data": "iVBORw0KGgoAAAANSUhEUgAAAAUA...",
    "confidence_threshold": 0.6
  }'
```

**Expected Response:**
```json
{
  "session_id": "507f...",
  "timestamp": "2024-03-10T10:30:00",
  "recognized_students": [
    {
      "student_id": "507f...",
      "name": "John Doe",
      "status": "present",
      "confidence_score": 0.89,
      "timestamp": "2024-03-10T10:30:00"
    }
  ],
  "total_faces": 3,
  "total_recognized": 2
}
```

**Test Cases:**
- ✅ Valid frame → 200 OK with recognition data
- ✅ No faces → 200 OK with empty list
- ✅ Invalid session → 404 Not Found
- ✅ Inactive session → 400 Bad Request
- ✅ Multiple faces → All processed

#### Test 3: GET /api/attendance/session/{session_id}/live

**Request:**
```bash
curl -X GET http://localhost:8000/api/attendance/session/SESSION_ID/live \
  -H "Authorization: Bearer TOKEN"
```

**Expected Response:**
```json
{
  "session_id": "507f...",
  "course_id": "507f...",
  "status": "active",
  "start_time": "2024-03-10T10:00:00",
  "total_enrolled": 50,
  "present_count": 35,
  "late_count": 5,
  "absent_count": 0,
  "marked_count": 40,
  "pending_count": 10,
  "recognized_students": [...]
}
```

**Test Cases:**
- ✅ Active session → 200 OK with real-time data
- ✅ Completed session → 200 OK with final data
- ✅ Invalid session → 404 Not Found

---

## 📊 Performance Tests

### Test 1: Frame Processing Speed

**Measure:**
- Time to process one frame
- FPS (frames per second)
- Response latency

**Expected:**
- Frame processing: < 500ms
- FPS: > 15 fps for real-time
- Response time: < 1 second

**Test:**
```python
import time
start = time.time()
# Send frame and get response
end = time.time()
print(f"Processing time: {(end-start)*1000:.2f}ms")
```

### Test 2: Database Query Performance

**Measure:**
- Time to find matching embedding
- Time to create attendance record

**Expected:**
- Find matching: < 100ms (for ~1000 students)
- Create record: < 50ms

**Test:**
```python
# In MongoDB
db.face_embeddings.find().explain("executionStats")
# Check executionStages.stage = "COLLSCAN" or "IXSCAN"
```

### Test 3: Concurrent Users

**Test:**
- Multiple teachers marking attendance simultaneously
- Multiple students logging in
- No race conditions

**Verification:**
```javascript
// Multiple requests at same time
// Verify no duplicate attendance records
db.attendance.aggregate([
  { $group: { _id: { student_id: "$student_id", session_id: "$session_id" }, count: { $sum: 1 } } },
  { $match: { count: { $gt: 1 } } }
])
// Should return: empty (no duplicates)
```

---

## 🗄️ Database Tests

### MongoDB Collection Verification

**Test 1: Face Embeddings Collection**
```javascript
// Check embedding structure
db.face_embeddings.findOne()

// Expected fields:
{
  _id: ObjectId,
  student_id: ObjectId,
  embedding: [512 floats],  // 512-dimensional
  image_count: Int,
  created_at: ISODate,
  updated_at: ISODate
}

// Verify size
db.face_embeddings.aggregate([
  { $project: { embedding_length: { $size: "$embedding" } } }
])
// Should show: 512 for all
```

**Test 2: Attendance Collection**
```javascript
// Check attendance records
db.attendance.findOne()

// Expected fields:
{
  _id: ObjectId,
  student_id: ObjectId,
  session_id: ObjectId,
  status: "present|late|absent",
  timestamp: ISODate,
  confidence_score: Float,  // 0-1
  face_detected: Boolean,
  created_at: ISODate
}
```

**Test 3: Login Logs Collection**
```javascript
// Check login attempts
db.login_logs.find({}).limit(5)

// Expected fields:
{
  _id: ObjectId,
  user_id: ObjectId,
  login_method: "face_recognition|email",
  confidence_score: Float,  // Only for face
  timestamp: ISODate,
  ip_address: String
}
```

**Test 4: Indexes**
```javascript
// Verify indexes for performance
db.face_embeddings.getIndexes()
// Should have: student_id, (student_id + created_at)

db.attendance.getIndexes()
// Should have: student_id, session_id, (student_id + session_id unique)
```

---

## 📱 Frontend Tests

### Component Rendering

**Test 1: LoginPageWithFace**
- [ ] Page renders without errors
- [ ] Both tabs visible (Email / Face)
- [ ] Switching tabs works
- [ ] Demo credentials display
- [ ] Forms have required fields

**Test 2: CameraAuth**
- [ ] Camera opens on mount
- [ ] Video feed visible
- [ ] Border/overlay shows
- [ ] FPS counter updates
- [ ] Frame counter increments
- [ ] Buttons functional

**Test 3: CameraAttendance**
- [ ] Continuous frame capture
- [ ] FPS > 15
- [ ] Frame counter increases
- [ ] Status indicator shows "Recording"
- [ ] Handles no faces gracefully

**Test 4: AttendanceDashboard**
- [ ] Dashboard renders
- [ ] Statistics display
- [ ] Recognized students list updates
- [ ] Colors match status (Green/Yellow/Red)
- [ ] Action buttons functional

---

## 🧪 Integration Tests

### End-to-End Flow 1: Face Registration → Face Login

**Steps:**
1. Create new student account (email login)
2. Register 5 face images
3. Logout
4. Face login with registered face
5. Verify redirected to student dashboard

**Verification:**
```
✅ Embeddings stored in face_embeddings
✅ Login log entry created
✅ JWT token generated
✅ User authenticated
```

### End-to-End Flow 2: Attendance Marking

**Steps:**
1. Teacher creates course and enrolls students
2. Students register faces
3. Teacher starts attendance session
4. Students face detection and marking
5. Teacher ends session
6. Verify attendance records

**Verification:**
```
✅ Session created with status "active"
✅ Each student marked once
✅ No duplicate records
✅ Correct status (Present/Late/Absent)
✅ Confidence scores recorded
```

---

## 📈 Coverage Checklist

### Frontend Coverage
- [ ] Login page renders correctly
- [ ] Camera component activates
- [ ] Frame capture works
- [ ] API calls successful
- [ ] Error messages display
- [ ] Navigation works
- [ ] Dashboard updates real-time

### Backend Coverage
- [ ] Face recognition endpoint works
- [ ] Attendance marking works
- [ ] Duplicate prevention works
- [ ] Error handling works
- [ ] Database operations correct
- [ ] Logging captures events
- [ ] Performance acceptable

### Database Coverage
- [ ] Collections created
- [ ] Indexes present
- [ ] Data types correct
- [ ] Unique constraints work
- [ ] Queries performant

### Security Coverage
- [ ] JWT tokens validated
- [ ] Permissions checked
- [ ] SQL injection prevented
- [ ] CORS configured
- [ ] Rate limiting ready

---

## ✅ Sign-Off Checklist

- [ ] All test scenarios passed
- [ ] API tests 100% successful
- [ ] Performance meets requirements
- [ ] Security tests passed
- [ ] Database operations verified
- [ ] Frontend components working
- [ ] Integration tests successful
- [ ] No critical bugs found
- [ ] Documentation complete
- [ ] Ready for deployment

---

**System Ready for Deployment** ✅
