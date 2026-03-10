# Smart Attendance System - Visual Diagrams

## High-Level System Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                         USER INTERFACE LAYER                     │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │                     Web Browser (React)                   │   │
│  │  ┌────────────────┐  ┌────────────────┐  ┌────────────┐ │   │
│  │  │   Login Page   │  │  Dashboards    │  │   Camera   │ │   │
│  │  │                │→ │  (Teacher/     │→ │ Recognition│ │   │
│  │  │  Auth Service  │  │   Student/     │  │ Component  │ │   │
│  │  │                │  │   Admin)       │  │            │ │   │
│  │  └────────────────┘  └────────────────┘  └────────────┘ │   │
│  │         ↓                    ↓                    ↓          │   │
│  │   Redux Store         Redux Store          Video Stream     │   │
│  │   (auth token)        (user data)         (Camera API)      │   │
│  └──────────────────────────────────────────────────────────┘   │
│                             ↓                                    │
│                    HTTP Requests (Axios)                         │
└─────────────────────────────────────────────────────────────────┘
                             ↓
         ┌───────────────────────────────────────┐
         │      NETWORK / INTERNET (REST API)    │
         │  ┌─────────────────────────────────┐  │
         │  │  Base64 Frame Transmission      │  │
         │  │  JSON Request/Response          │  │
         │  │  JWT Token Auth Header          │  │
         │  └─────────────────────────────────┘  │
         └───────────────────────────────────────┘
                             ↓
┌─────────────────────────────────────────────────────────────────┐
│                     APPLICATION LAYER (FastAPI)                 │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │  API Router Layer                                        │   │
│  │  ├─ /auth - Authentication                              │   │
│  │  ├─ /users - User Management                            │   │
│  │  ├─ /courses - Course Management                        │   │
│  │  ├─ /attendance - Attendance Sessions                   │   │
│  │  ├─ /faces - Face Registration                          │   │
│  │  ├─ /recognition - Real-time Recognition (NEW)          │   │
│  │  └─ /analytics - Dashboard Data                         │   │
│  └──────────────────────────────────────────────────────────┘   │
│                             ↓                                    │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │  Business Logic Layer                                    │   │
│  │  ├─ Request Validation (Pydantic)                        │   │
│  │  ├─ Authentication & Authorization                       │   │
│  │  ├─ Data Processing                                     │   │
│  │  └─ Error Handling                                       │   │
│  └──────────────────────────────────────────────────────────┘   │
│                             ↓                                    │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │  AI/ML Engine Layer                                      │   │
│  │  ┌──────────────────────────────────────────────────┐   │   │
│  │  │ Face Recognition Pipeline                        │   │   │
│  │  ├─ Image Decoding (Pillow)                         │   │   │
│  │  ├─ Face Detection (MTCNN)                          │   │   │
│  │  ├─ Face Preprocessing                             │   │   │
│  │  ├─ Embedding Generation (FaceNet)                 │   │   │
│  │  ├─ Similarity Matching (SciPy)                     │   │   │
│  │  └─ Result Aggregation                             │   │   │
│  │  └──────────────────────────────────────────────────┘   │   │
│  └──────────────────────────────────────────────────────────┘   │
│                             ↓                                    │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │  Data Access Layer (MongoDB)                            │   │
│  │  ├─ User & Authentication                               │   │
│  │  ├─ Student & Course Data                               │   │
│  │  ├─ Face Embeddings (512-dim vectors)                   │   │
│  │  ├─ Attendance Records                                  │   │
│  │  └─ Session Information                                 │   │
│  └──────────────────────────────────────────────────────────┘   │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
                             ↓
┌─────────────────────────────────────────────────────────────────┐
│                    DATA PERSISTENCE LAYER                        │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │            MongoDB Database                              │   │
│  │  Collections:                                            │   │
│  │  ├─ users (authentication & user profiles)              │   │
│  │  ├─ students (student data)                             │   │
│  │  ├─ courses (course information)                        │   │
│  │  ├─ enrollments (student-course mapping)                │   │
│  │  ├─ face_embeddings (512-dim vectors)                   │   │
│  │  ├─ class_sessions (attendance sessions)                │   │
│  │  ├─ attendance (attendance records)                      │   │
│  │  ├─ face_registration_sessions (temp data)              │   │
│  │  └─ [other collections]                                 │   │
│  └──────────────────────────────────────────────────────────┘   │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

---

## Data Flow: Face Registration

```
┌─────────────────────────────────────┐
│  Student Opens Face Registration    │
│          Page                        │
└────────────────┬────────────────────┘
                 ↓
        ┌─────────────────┐
        │ Camera Request  │
        │ Permission      │
        └────────┬────────┘
                 ↓
        ┌─────────────────────────────────────┐
        │ Browser getUserMedia API            │
        │ navigator.mediaDevices.             │
        │   getUserMedia({video: true})       │
        └────────┬────────────────────────────┘
                 ↓
        ┌──────────────────────────────────┐
        │ User Allows Camera                │
        │ Video Stream Starts               │
        └─────────────┬──────────────────┘
                      ↓
        ┌──────────────────────────────────────────┐
        │ Student Clicks "Capture Frames"          │
        │                                          │
        │ Loop: For i = 0 to 25                    │
        │   ├─ Capture frame from <video>         │
        │   ├─ Draw on canvas                      │
        │   ├─ Convert to Base64 (canvas.         │
        │   │   toDataURL('image/jpeg'))          │
        │   └─ Wait 1 second                       │
        └──────────────────┬───────────────────────┘
                           ↓
        ┌────────────────────────────────────────┐
        │ recognitionService.                     │
        │   registerStudentFace(                  │
        │     studentId,                          │
        │     [frame1_b64, frame2_b64, ...]       │
        │   )                                      │
        └──────────────┬─────────────────────────┘
                       ↓
        ┌──────────────────────────────────────────┐
        │ POST /api/faces/register/complete        │
        │                                          │
        │ Body: {                                  │
        │   student_id: "...",                    │
        │   images: [base64_1, base64_2, ...]    │
        │ }                                        │
        └──────────────┬─────────────────────────┘
                       ↓ (Network)
        ┌─────────────────────────────────────┐
        │  BACKEND: /faces/register/complete   │
        └──────────────┬──────────────────────┘
                       ↓
        ┌──────────────────────────────────────────┐
        │ For each Base64 image in request:        │
        │                                          │
        │ Step 1: Decode Base64                    │
        │   ├─ Remove "data:image/jpeg;base64,"  │
        │   ├─ Decode to bytes                     │
        │   └─ Load with PIL Image.open()          │
        │                                          │
        │ Step 2: Convert to numpy array           │
        │   └─ np.array(pil_image)                 │
        │                                          │
        │ Step 3: Detect face with MTCNN           │
        │   ├─ Input: Image tensor                 │
        │   ├─ MTCNN model processes               │
        │   └─ Output: Bounding boxes              │
        │                                          │
        │ Step 4: Extract face region              │
        │   ├─ Get [x1, y1, x2, y2]               │
        │   └─ Crop: image[y1:y2, x1:x2]          │
        │                                          │
        │ Step 5: Preprocess face                  │
        │   ├─ Resize to 160x160                   │
        │   └─ Normalize to [-1, 1]                │
        │                                          │
        │ Step 6: Generate embedding               │
        │   ├─ FaceNet model processes             │
        │   ├─ Input: 160x160x3 tensor             │
        │   ├─ Output: 512-dim vector              │
        │   └─ Collect in list: embeddings[]       │
        │                                          │
        │ Step 7: Repeat for all images            │
        └──────────────┬───────────────────────────┘
                       ↓
        ┌──────────────────────────────────────────┐
        │ Calculate Mean Embedding                 │
        │   ├─ embeddings = [emb1, emb2, ...]      │
        │   └─ mean_emb = np.mean(embeddings)      │
        │       Result: 512-dim vector             │
        └──────────────┬───────────────────────────┘
                       ↓
        ┌──────────────────────────────────────────┐
        │ Store in MongoDB: face_embeddings        │
        │                                          │
        │ Document: {                              │
        │   _id: ObjectId(),                       │
        │   student_id: ObjectId("..."),           │
        │   embedding: [float, float, ...],  (512)│
        │   image_count: 25,                       │
        │   created_at: datetime.now(),            │
        │   updated_at: datetime.now()             │
        │ }                                        │
        └──────────────┬───────────────────────────┘
                       ↓
        ┌──────────────────────────────────────────┐
        │ Return response to frontend:             │
        │                                          │
        │ {                                        │
        │   "id": "embedding_obj_id",             │
        │   "student_id": "student_id",           │
        │   "image_count": 25,                    │
        │   "created_at": "2024-03-10T..."        │
        │ }                                        │
        └──────────────┬───────────────────────────┘
                       ↓
        ┌──────────────────────────────────────────┐
        │ Frontend receives response                │
        │ Update UI: [Face Registered: ✓]          │
        │                                          │
        │ Student can now be recognized in         │
        │ attendance sessions!                     │
        └──────────────────────────────────────────┘
```

---

## Data Flow: Live Attendance Recognition

```
┌──────────────────────────────┐
│  Teacher Starts Session      │
│  (POST /attendance/          │
│   start-session)             │
└────────────┬─────────────────┘
             ↓
    ┌────────────────────────┐
    │ Session Created        │
    │ session_id = "...101"  │
    └────────────┬───────────┘
                 ↓
    ┌──────────────────────────────────────────┐
    │ Navigate to /live-attendance/{sessionId}  │
    │                                          │
    │ LiveAttendance Component                 │
    │ ├─ Loads                                  │
    │ └─ Renders CameraRecognition child        │
    └────────────┬─────────────────────────────┘
                 ↓
    ┌──────────────────────────────────────────┐
    │ CameraRecognition Component               │
    │                                          │
    │ useEffect() on mount:                    │
    │   └─ recognitionService.startCamera()   │
    │      └─ navigator.mediaDevices.          │
    │         getUserMedia()                   │
    │      └─ Set video.srcObject = stream     │
    │                                          │
    │ State: cameraActive = true               │
    │        videoRef.current → <video>        │
    └────────────┬─────────────────────────────┘
                 ↓
    ┌──────────────────────────────────────────┐
    │ Camera Display in UI                      │
    │ <video ref={videoRef}                    │
    │         autoPlay                         │
    │         playsInline                      │
    │         width="100%" />                  │
    │                                          │
    │ Shows: Live video from camera             │
    │        Status indicator (Camera On)      │
    │        Buttons (Start/Stop Recognition)  │
    └────────────┬─────────────────────────────┘
                 ↓
    ┌──────────────────────────────────────────┐
    │ Teacher clicks:                           │
    │ [Start Recognition Button]                │
    │                                          │
    │ handleStartRecognition()                 │
    │   ├─ Check: sessionId exists?             │
    │   └─ shouldContinueRef.current = true    │
    │                                          │
    │ While Loop Starts:                       │
    │   Loop every 1000ms                       │
    │   (configurable)                         │
    └────────────┬─────────────────────────────┘
                 ↓
    ┌──────────────────────────────────────────┐
    │ CONTINUOUS RECOGNITION LOOP (1/sec)      │
    │                                          │
    │ Step 1: Capture Frame                    │
    │   ├─ Get canvas from <video>             │
    │   ├─ ctx.drawImage(videoEl)              │
    │   └─ frameBase64 = canvas.toDataURL()    │
    │                                          │
    │ Step 2: Send to Backend                  │
    │   └─ POST /recognition/recognize-base64  │
    │      Body: {                             │
    │        image_data: frameBase64,          │
    │        session_id: "...101",             │
    │        threshold: 0.6                    │
    │      }                                   │
    │                                          │
    │ Step 3: Wait for Response                │
    │   ├─ HTTP request transmitted            │
    │   ├─ Backend processes (500-1000ms)      │
    │   └─ Response: {                         │
    │       recognized: [{                     │
    │         student_id: "...",               │
    │         status: "present",               │
    │         confidence: 0.92                 │
    │       }],                                │
    │       unknown_count: 0                   │
    │     }                                    │
    │                                          │
    │ Step 4: Update UI                        │
    │   ├─ handleRecognition(result)           │
    │   ├─ setRecognizingStudents([...])       │
    │   └─ Render recognized list              │
    │                                          │
    │ Step 5: Refresh Dashboard                │
    │   ├─ onRecognition(result)               │
    │   ├─ Parent: fetchSessionData()          │
    │   └─ Update stats display                │
    │                                          │
    │ Step 6: Wait 1 second                    │
    │   └─ setTimeout(1000)                    │
    │                                          │
    │ Step 7: REPEAT while                     │
    │         shouldContinueRef.current = true │
    └────────────┬─────────────────────────────┘
                 ↓
    ┌──────────────────────────────────────────┐
    │ BACKEND: /recognition/recognize-base64   │
    │                                          │
    │ Request Handler:                         │
    │                                          │
    │ 1. Validate session (active?)             │
    │                                          │
    │ 2. Decode Base64 Image                   │
    │    ├─ Remove data URL prefix              │
    │    ├─ Base64 decode to bytes              │
    │    └─ PIL Image.open() → numpy array      │
    │                                          │
    │ 3. Detect Faces (MTCNN)                  │
    │    ├─ faces = face_recognizer.           │
    │    │   detect_faces(image)                │
    │    ├─ For each detected face:             │
    │    │   face_image,                        │
    │    │   box=[x1,y1,x2,y2],                │
    │    │   confidence=0.95                    │
    │    └─ List of faces with coordinates     │
    │                                          │
    │ 4. Process Each Face:                    │
    │    For face in faces:                    │
    │                                          │
    │    a) Preprocess                         │
    │       ├─ Resize to 160x160               │
    │       └─ Normalize to [-1, 1]            │
    │                                          │
    │    b) Generate Embedding (FaceNet)       │
    │       ├─ embedding = facenet_model(      │
    │       │    face_160x160)                  │
    │       └─ Result: 512-dim vector          │
    │                                          │
    │    c) Match Against Database             │
    │       ├─ stored_embeddings = db.         │
    │       │   face_embeddings.find({})       │
    │       ├─ For each stored_emb:            │
    │       │   similarity =                    │
    │       │   cosine_similarity(              │
    │       │     embedding,                    │
    │       │     stored_emb                    │
    │       │   )                               │
    │       ├─ If similarity >= 0.6:            │
    │       │   ✓ MATCH FOUND                   │
    │       │   matched_student_id = ...        │
    │       └─ Else: Unknown face               │
    │                                          │
    │    d) Create/Skip Attendance              │
    │       ├─ Check: already marked?           │
    │       │   existing = db.attendance.       │
    │       │     find_one({                    │
    │       │       student_id,                 │
    │       │       session_id                  │
    │       │     })                            │
    │       ├─ If NO existing:                  │
    │       │   ├─ Determine status:            │
    │       │   │  (within 10 min = "present")  │
    │       │   │  (after 10 min = "late")      │
    │       │   └─ db.attendance.insert({       │
    │       │       student_id,                 │
    │       │       session_id,                 │
    │       │       status,                     │
    │       │       timestamp,                  │
    │       │       confidence_score            │
    │       │     })                            │
    │       │   ✓ Attendance recorded           │
    │       │                                   │
    │       └─ If YES existing:                 │
    │           Skip (don't double-mark)        │
    │                                          │
    │ 5. Return Response                       │
    │    {                                      │
    │      success: true,                      │
    │      recognized: [                       │
    │        {                                  │
    │          student_id: "ST001",            │
    │          status: "present",              │
    │          confidence: 0.92,               │
    │          is_new: true                    │
    │        }                                  │
    │      ],                                   │
    │      unknown_count: 0,                    │
    │      timestamp: now()                     │
    │    }                                      │
    └────────────┬─────────────────────────────┘
                 ↓
    ┌──────────────────────────────────────────┐
    │ Frontend Receives Response                │
    │                                          │
    │ handleRecognition() processes:           │
    │                                          │
    │ For each recognized student:             │
    │   ├─ Add to recognizingStudents[]        │
    │   ├─ Display in recognized list          │
    │   └─ Show confidence & timestamp         │
    │                                          │
    │ Parent (LiveAttendance) callback:        │
    │   └─ fetchSessionData() → Update stats   │
    │                                          │
    │ Dashboard updates with:                  │
    │   ├─ New present count                   │
    │   ├─ Attendance percentage               │
    │   ├─ Individual records                  │
    │   └─ Real-time progress bar              │
    └────────────┬─────────────────────────────┘
                 ↓
    ┌──────────────────────────────────────────┐
    │ UI Shows in Real-Time:                   │
    │                                          │
    │ ┌─────────────────┐  ┌────────────────┐ │
    │ │ Live Camera     │  │ Recognized     │ │
    │ │ [Video Stream]  │  │ Students       │ │
    │ │                 │  │                │ │
    │ │ Status: On ●    │  │ ST001 Present  │ │
    │ │ ┌─────────────┐ │  │ ST002 Present  │ │
    │ │ │  Recogn...  │ │  │ ST003 Present  │ │
    │ │ │  Processing │ │  │ ST004 Present  │ │
    │ │ └─────────────┘ │  │ ST005 Late     │ │
    │ └─────────────────┘  └────────────────┘ │
    │                                          │
    │ ┌──────────────────────────────────────┐ │
    │ │ Session Stats                        │ │
    │ │ Present: 24  Late: 1  Absent: 5      │ │
    │ │ Progress: 80% [████████░░░░░░░░░░]  │ │
    │ └──────────────────────────────────────┘ │
    │                                          │
    │ ┌──────────────────────────────────────┐ │
    │ │ Attendance Records Table              │ │
    │ │ ┌──────┬────────┬───────┬────────┐  │ │
    │ │ │ ID   │ Status │ Time  │ Conf.% │  │ │
    │ │ ├──────┼────────┼───────┼────────┤  │ │
    │ │ │ST001 │Present │10:30  │  92%   │  │ │
    │ │ │ST002 │Present │10:31  │  95%   │  │ │
    │ │ │ST003 │Late    │10:42  │  88%   │  │ │
    │ │ └──────┴────────┴───────┴────────┘  │ │
    │ └──────────────────────────────────────┘ │
    └────────────┬─────────────────────────────┘
                 ↓
         [Back to Step 1: Capture next frame]
         [Repeat every 1 second]
                 ↓
    ┌──────────────────────────────────────────┐
    │ Teacher Clicks: [End Session]             │
    │                                          │
    │ handleEndSession()                       │
    │   └─ shouldContinueRef.current = false   │
    │   └─ Loop exits                          │
    │   └─ POST /attendance/end-session/...    │
    │                                          │
    │ Backend:                                 │
    │   ├─ Update session.status = "completed" │
    │   ├─ For each enrolled student:          │
    │   │   ├─ Check: attended?                │
    │   │   └─ If NO: Mark as "absent"         │
    │   └─ Return confirmation                 │
    │                                          │
    │ Frontend:                                │
    │   ├─ Show "Session Ended"                │
    │   ├─ Disable recognition                 │
    │   └─ Show final report                   │
    └──────────────────────────────────────────┘
```

---

## Component Relationship Diagram

```
App.js
├─ <Router>
│  ├─ <Routes>
│  │  ├─ /login → <LoginPage/>
│  │  │           ├─ authService.login()
│  │  │           ├─ Saves token & user to Redux
│  │  │           └─ Redirects to dashboard
│  │  │
│  │  ├─ /teacher/* → <TeacherDashboard/>
│  │  │                ├─ <Routes>
│  │  │                │  ├─ / (Main)
│  │  │                │  │   ├─ analyticsService.getTeacherDashboard()
│  │  │                │  │   ├─ courseService.getAllCourses()
│  │  │                │  │   └─ Shows: Classes, Sessions, Stats
│  │  │                │  │
│  │  │                │  └─ /live-attendance/:sessionId → <LiveAttendance/>
│  │  │                │     ├─ <CameraRecognition/> ← NEW Component
│  │  │                │     │  ├─ useState: cameraActive, isRecognizing
│  │  │                │     │  ├─ useRef: videoRef, shouldContinueRef
│  │  │                │     │  ├─ startCamera()
│  │  │                │     │  ├─ captureFrame()
│  │  │                │     │  ├─ recognizeFromBase64Image()
│  │  │                │     │  └─ Renders:
│  │  │                │     │     ├─ <video> stream
│  │  │                │     │     ├─ Control buttons
│  │  │                │     │     └─ Recognized students list
│  │  │                │     │
│  │  │                │     ├─ attendanceService.getSessionReport()
│  │  │                │     ├─ useState: sessionData, recognizedStudents
│  │  │                │     └─ Renders:
│  │  │                │        ├─ Session header
│  │  │                │        ├─ Stats cards
│  │  │                │        ├─ Attendance table
│  │  │                │        └─ Session sidebar
│  │  │                │
│  │  │                └─ /attendance-session/:courseId → <AttendanceSession/>
│  │  │                   └─ Create session form
│  │  │
│  │  ├─ /student/* → <StudentDashboard/>
│  │  │                ├─ <Routes>
│  │  │                │  ├─ / (Main)
│  │  │                │  │   ├─ analyticsService.getStudentDashboard()
│  │  │                │  │   ├─ faceService.checkFaceRegistration()
│  │  │                │  │   └─ Shows: Attendance, Courses, Status
│  │  │                │  │
│  │  │                │  └─ Navigates to /face-registration
│  │  │                │
│  │  │                └─ /face-registration → <FaceRegistration/>
│  │  │                   ├─ useState: frames[], captureCount
│  │  │                   ├─ useRef: videoRef
│  │  │                   ├─ recognitionService.startCamera()
│  │  │                   ├─ recognitionService.captureMultipleFrames()
│  │  │                   ├─ faceService.registerStudentFace()
│  │  │                   └─ Renders:
│  │  │                      ├─ <video> stream
│  │  │                      ├─ Capture button
│  │  │                      └─ Progress indicator
│  │  │
│  │  └─ /admin/* → <AdminDashboard/>
│  │                ├─ <Routes>
│  │                └─ Admin controls & statistics
│  │
│  └─ {isAuthenticated && <Navbar/>}
│     ├─ Links to dashboards
│     ├─ Notifications
│     └─ Logout
│
└─ Redux Store (useSelector)
   ├─ auth: { isAuthenticated, user, token }
   ├─ user: { profile, role }
   ├─ course: { courses, enrollments }
   └─ attendance: { sessions, records }
```

---

## Database Collections Structure

```
┌──────────────────────────────────────────┐
│          MongoDB Collections              │
├──────────────────────────────────────────┤
│                                          │
│  users                                   │
│  ├─ _id (ObjectId)                       │
│  ├─ email (string, unique)                │
│  ├─ password_hash (string)                │
│  ├─ first_name, last_name                │
│  ├─ role (admin | teacher | student)     │
│  ├─ is_active (boolean)                   │
│  ├─ created_at, updated_at               │
│  └─ [other user fields]                  │
│                                          │
├──────────────────────────────────────────┤
│                                          │
│  students                                │
│  ├─ _id (ObjectId)                       │
│  ├─ user_id (ref: users)                 │
│  ├─ student_id (string, unique)          │
│  ├─ enrollment_number                    │
│  ├─ batch, department                    │
│  ├─ created_at, updated_at               │
│  └─ [other student fields]               │
│                                          │
├──────────────────────────────────────────┤
│                                          │
│  face_embeddings ⭐ KEY COLLECTION       │
│  ├─ _id (ObjectId)                       │
│  ├─ student_id (ref: students)           │
│  ├─ embedding ([float x 512])   ◄────────────┐
│  │                              │ 512-dim    │
│  │                              │ FaceNet    │
│  │                              │ vector     │
│  ├─ image_count (integer)       │            │
│  ├─ created_at, updated_at      │            │
│  └─ [other metadata]            └────────────┘
│                                          │
├──────────────────────────────────────────┤
│                                          │
│  courses                                 │
│  ├─ _id (ObjectId)                       │
│  ├─ teacher_id (ref: users)              │
│  ├─ course_code (string)                 │
│  ├─ course_name (string)                 │
│  ├─ description                          │
│  ├─ semester, department                 │
│  ├─ created_at, updated_at               │
│  └─ [other course fields]                │
│                                          │
├──────────────────────────────────────────┤
│                                          │
│  enrollments                             │
│  ├─ _id (ObjectId)                       │
│  ├─ student_id (ref: students)           │
│  ├─ course_id (ref: courses)             │
│  ├─ enrollment_date                      │
│  └─ status                               │
│                                          │
├──────────────────────────────────────────┤
│                                          │
│  class_sessions                          │
│  ├─ _id (ObjectId)                       │
│  ├─ session_id (string, unique)          │
│  ├─ course_id (ref: courses)             │
│  ├─ teacher_id (ref: users)              │
│  ├─ classroom (string)                   │
│  ├─ status (active | completed)          │
│  ├─ start_time, end_time                 │
│  ├─ created_at                           │
│  └─ [other session fields]               │
│                                          │
├──────────────────────────────────────────┤
│                                          │
│  attendance ⭐ RECORD COLLECTION          │
│  ├─ _id (ObjectId)                       │
│  ├─ student_id (ref: students)           │
│  ├─ session_id (ref: class_sessions)     │
│  ├─ status (present | late | absent)     │
│  ├─ timestamp (datetime)                 │
│  ├─ confidence_score (0.0-1.0)           │
│  ├─ detected_box [x1, y1, x2, y2]        │
│  ├─ created_at                           │
│  └─ [other record fields]                │
│                                          │
└──────────────────────────────────────────┘
```

---

## AI Processing Pipeline

```
Input: Base64 JPEG Image String
    ↓
┌─────────────────────────────────────────┐
│ 1. IMAGE DECODING                       │
│    ├─ Remove "data:image/jpeg;base64," │
│    ├─ base64.b64decode()                │
│    ├─ PIL.Image.open(BytesIO)           │
│    └─ Output: PIL Image object          │
└──────────────┬──────────────────────────┘
               ↓
┌─────────────────────────────────────────┐
│ 2. NUMPY CONVERSION                     │
│    ├─ np.array(pil_image)               │
│    ├─ Shape: (H, W, 3) - RGB            │
│    ├─ Dtype: uint8                      │
│    └─ Output: numpy array                │
└──────────────┬──────────────────────────┘
               ↓
┌─────────────────────────────────────────┐
│ 3. FACE DETECTION (MTCNN)               │
│    ├─ Model: Multi-task CNN              │
│    ├─ Input: (H, W, 3) RGB              │
│    ├─ Processes:                        │
│    │   ├─ Proposal layer (detect faces) │
│    │   ├─ Refinement layer (NMS)        │
│    │   └─ Output layer (landmarks)      │
│    ├─ Output: List of bounding boxes    │
│    │   └─ Each: (x1, y1, x2, y2)        │
│    │   └─ Confidence scores              │
│    └─ Processing: ~300ms                 │
└──────────────┬──────────────────────────┘
               ↓
     ┌─────────────────────────────────┐
     │ For Each Detected Face...        │
     └──────────────┬──────────────────┘
                    ↓
┌─────────────────────────────────────────┐
│ 4. FACE EXTRACTION                      │
│    ├─ Get bounding box: [x1,y1,x2,y2]  │
│    ├─ Crop: image[y1:y2, x1:x2]        │
│    ├─ Output: Face region only          │
│    └─ Shape: (y2-y1, x2-x1, 3)         │
└──────────────┬──────────────────────────┘
               ↓
┌─────────────────────────────────────────┐
│ 5. PREPROCESSING                        │
│    ├─ Resize to 160x160                 │
│    ├─ Convert dtype to float32           │
│    ├─ Normalize: (pixel - 127.5) / 128  │
│    │           → Range: [-1, 1]         │
│    ├─ Transpose: (H, W, 3) → (3, H, W)  │
│    └─ Output: torch tensor (1, 3, 160,  │
│               160)                       │
└──────────────┬──────────────────────────┘
               ↓
┌─────────────────────────────────────────┐
│ 6. EMBEDDING GENERATION (FaceNet)       │
│    ├─ Model: InceptionResnetV1          │
│    ├─   (VGGFace2 pretrained)           │
│    ├─ Input: torch tensor                │
│    │   (1, 3, 160, 160)                  │
│    ├─ Architecture:                      │
│    │   ├─ 5x Conv Blocks                 │
│    │   ├─ Inception layers               │
│    │   ├─ Global avg pooling             │
│    │   └─ L2 normalization               │
│    ├─ Output: embedding vector           │
│    │   └─ Shape: (1, 512)                │
│    │   └─ Normalized to unit sphere      │
│    ├─ Extract from tensor: [0, :]       │
│    ├─ Output: np array (512,)            │
│    └─ Processing: ~200ms                 │
└──────────────┬──────────────────────────┘
               ↓
            [Collect embeddings in list]
               ↓
     └─────────────────────────────────┘
               ↓
┌─────────────────────────────────────────┐
│ 7. SIMILARITY MATCHING                  │
│                                         │
│ For embedding in database:              │
│   ├─ sim = cosine_similarity(           │
│   │     embedding_new,                  │
│   │     embedding_db                    │
│   │   )                                  │
│   ├─ Calculate:                         │
│   │   ├─ Normalize both vectors         │
│   │   ├─ Dot product                    │
│   │   ├─ Result: -1 to 1                │
│   │   └─ Actually: 0 to 1 (faces)       │
│   ├─ Compare: sim >= threshold (0.6)    │
│   └─ If match: Store best match         │
│                                         │
│ Output: Best matching student           │
│         + similarity score              │
└──────────────┬──────────────────────────┘
               ↓
┌─────────────────────────────────────────┐
│ 8. DATABASE OPERATIONS                  │
│                                         │
│ If match found:                         │
│   ├─ Check: attendance record exists?   │
│   ├─ If NO:                             │
│   │   └─ Create attendance record       │
│   │       ├─ student_id = matched_id   │
│   │       ├─ session_id = current      │
│   │       ├─ status = present/late     │
│   │       ├─ confidence = similarity    │
│   │       └─ Insert to MongoDB          │
│   └─ If YES: Skip (don't duplicate)     │
│                                         │
│ If NO match:                            │
│   └─ Mark as "unknown face"             │
│       (count in UI but don't record)    │
│                                         │
│ Database operations: <50ms              │
└──────────────┬──────────────────────────┘
               ↓
         Output: JSON Response
         {
           "success": true,
           "recognized": [
             {
               "student_id": "ST001",
               "status": "present",
               "confidence": 0.92,
               "is_new": true
             }
           ],
           "unknown_count": 0
         }
```

---

This visual representation helps understand the complete system architecture, data flows, and component relationships.
