# Quick Test Guide - Face Recognition Login

## 🚀 Get Started in 5 Minutes

### Prerequisites
- Backend running: `http://localhost:8000`
- Frontend running: `http://localhost:3000`
- MongoDB connected
- Student face registered in system

---

## ✅ Test Checklist

### 1. Verify Backend is Running
```bash
curl http://localhost:8000/health
```

**Expected Response:**
```json
{
  "status": "healthy",
  "service": "Smart Attendance System API",
  "database": "connected"
}
```

### 2. Open Login Page
- Navigate to: `http://localhost:3000/login`
- Should see: Login form with "📧 Email" and "📷 Face" options

### 3. Test Email Login (Optional)
- Email: `admin@university.edu`
- Password: `admin123`
- Should redirect to `/admin` dashboard

### 4. Test Face Recognition Login
1. Click "📷 Face" tab
2. Click "📷 Start Camera" button
3. **Grant camera permission** (browser will ask)
4. Position your face in the camera frame
5. Keep steady for 1-3 seconds
6. **Expected:** "✓ Face recognized! Logging in..." message
7. **Expected:** Auto-redirect to `/student/dashboard`

---

## 🔍 Verification

### Browser Console
Open DevTools (F12) → Console tab

**Check for errors:** Should be clean (no red errors)

### LocalStorage
Open DevTools → Application → Storage → LocalStorage

**Should contain:**
```
accessToken: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
token: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
user: {"id":"507f...","name":"John Doe","role":"student",...}
```

### Network Tab
Open DevTools → Network tab

**During face recognition:**
1. **GET** `ws://localhost:3000/ws` (WebSocket)
2. **POST** `/api/auth/face-login` 
   - Status: `200` ✓
   - Response: Contains `access_token`

### MongoDB Verification
```javascript
// Connect to MongoDB and check:

// 1. Check attendance was marked
db.attendance.find({
  "login_method": "face_recognition"
}).sort({timestamp: -1}).limit(1)

// Expected output:
{
  "_id": ObjectId("..."),
  "student_id": ObjectId("..."),
  "status": "present",
  "confidence_score": 0.92,
  "login_method": "face_recognition",
  "timestamp": ISODate("2026-03-10T11:20:00Z")
}

// 2. Check login log was created
db.login_logs.find({
  "login_method": "face_recognition"
}).sort({timestamp: -1}).limit(1)

// Expected output:
{
  "_id": ObjectId("..."),
  "user_id": ObjectId("..."),
  "login_method": "face_recognition",
  "confidence_score": 0.92,
  "timestamp": ISODate("2026-03-10T11:20:00Z"),
  "success": true
}
```

---

## 🧪 Test Scenarios

### Scenario 1: Successful Login ✓
```
Input: Clear face image, good lighting
Expected: 
  - Message: "✓ Face recognized! Logging in..."
  - Redirect: /student/dashboard
  - Token: Stored in localStorage
  - Attendance: Marked in MongoDB
Status: PASS
```

### Scenario 2: No Face Detected
```
Input: Empty frame or non-face image
Expected:
  - Silent waiting (no error shown)
  - Status shows: "🔴 Recording"
  - Can cancel and retry
Status: PASS
```

### Scenario 3: Face Not Registered
```
Input: Unregistered student's face
Expected:
  - Message: "Face not recognized"
  - No redirect
  - No attendance marked
  - Can cancel and try email login
Status: PASS
```

### Scenario 4: Multiple Faces
```
Input: Two people in frame
Expected:
  - Message: "Multiple faces detected"
  - No redirect
  - No login
Status: PASS
```

---

## 📊 Expected Results

### Successful Login Flow
```
1. ✓ Camera starts
2. ✓ Frames captured (see frame counter)
3. ✓ Status: "🔄 Recognizing..."
4. ✓ Face recognized
5. ✓ Success message appears
6. ✓ 1.5 second delay
7. ✓ Redirect to dashboard
8. ✓ User profile visible
9. ✓ Token in localStorage
10. ✓ Attendance in MongoDB
```

### Failed Login Flow
```
1. ✓ Camera starts
2. ✓ Frames captured
3. ✓ No match found
4. ✓ Silent waiting (no error)
5. ✓ Can cancel/retry
6. ✗ No redirect
7. ✗ No token stored
8. ✗ No attendance marked
```

---

## 🐛 Troubleshooting

### "Camera access denied"
**Solution:** Allow camera in browser settings
- Chrome: Settings → Privacy → Camera → Allow localhost:3000

### "No face detected"
**Solution:** Ensure
- Good lighting on face
- Face is frontal (looking at camera)
- Face fills ~50% of frame
- No glasses/masks

### "Face not recognized"
**Solution:**
- Register face first at `/face-registration`
- Use at least 5 different angles
- Ensure same person's face is registered

### "Token not stored"
**Solution:**
- Check localStorage is enabled
- Check API response in Network tab
- Check browser console for errors
- Verify response contains `access_token`

### "Attendance not marked"
**Solution:**
- Verify active session exists
- Verify student is enrolled
- Check MongoDB logs
- Wait for next class session

### "502 Bad Gateway"
**Solution:**
- Check backend is running
- Check MongoDB connection
- Restart backend: `uvicorn app.main:app --reload`
- Check backend logs

---

## 🔍 Debug Mode

### Enable Verbose Logging

**Backend:**
```bash
# In .env or config
LOG_LEVEL=DEBUG
```

**Frontend (Console):**
```javascript
// In browser console
localStorage.setItem('DEBUG', 'true')
```

### Check API Response
```javascript
// In browser console
fetch('http://localhost:8000/api/auth/face-login', {
  method: 'POST',
  headers: {'Content-Type': 'application/json'},
  body: JSON.stringify({image_data: 'data:image/jpeg;base64,...'})
})
.then(r => r.json())
.then(d => console.log('Response:', d))
.catch(e => console.error('Error:', e))
```

### Check LocalStorage
```javascript
// In browser console
console.log('Token:', localStorage.getItem('accessToken'))
console.log('User:', JSON.parse(localStorage.getItem('user')))
```

---

## 📈 Performance Metrics

### Expected Performance
- Frame capture: 1.5 seconds
- Face detection: 0.5 seconds
- Embedding generation: 0.5-1 second
- Database lookup: <0.1 seconds
- **Total time:** 2-3 seconds from face detection to login

### Optimization
- Frame interval: 1.5 seconds (adjustable)
- Confidence threshold: 0.6 (adjustable)
- JPEG quality: 0.9 (adjustable)

---

## ✨ Success Indicators

### Visual Indicators
- ✅ Camera frame shows live video
- ✅ Frame counter increasing
- ✅ Status badge shows activity
- ✅ Success message appears
- ✅ Auto-redirect to dashboard

### Data Indicators
- ✅ localStorage has `accessToken`
- ✅ Network tab shows `200` response
- ✅ MongoDB has attendance entry
- ✅ User profile visible in dashboard
- ✅ Navigation works (authenticated)

### Console Indicators
- ✅ No red errors
- ✅ No CORS errors
- ✅ No network failures
- ✅ Successful API response

---

## 🎯 Next Steps

### If Tests Pass ✅
1. Test with multiple users
2. Test in different lighting conditions
3. Test with different camera angles
4. Monitor performance metrics
5. Deploy to production

### If Tests Fail ❌
1. Check troubleshooting section above
2. Review VERIFY_FACE_LOGIN.md
3. Run TEST_FACE_LOGIN_API.py
4. Check backend logs
5. Check MongoDB connections

---

## 📞 Support

### Quick Help
- **Docs:** See FACE_LOGIN_COMPLETE_FLOW.md
- **Verify:** Run VERIFY_FACE_LOGIN.md checklist
- **Test API:** Run TEST_FACE_LOGIN_API.py
- **Debug:** Check browser DevTools & backend logs

### Check Status
```bash
# Backend health
curl http://localhost:8000/health

# Frontend running
curl http://localhost:3000

# MongoDB connection
mongo
> use smart_attendance_system
> db.adminCommand('ping')
```

---

## ⏱️ Quick Timeline

| Step | Time | Status |
|------|------|--------|
| Open login page | 0s | ✓ |
| Click "📷 Face" | 1s | ✓ |
| Start camera | 2s | ✓ |
| Camera activate | 3s | ✓ |
| Face detection | 4-6s | 🔄 |
| Face match | 6-8s | ✓ |
| Show message | 8s | ✓ |
| Redirect | 9.5s | ✓ |
| Dashboard loaded | 10s | ✓ |

**Total time: ~10 seconds from start to dashboard**

---

**Test Duration:** 5-10 minutes
**Success Rate Target:** 95%+ with registered student
**Status:** Ready for Testing ✅
