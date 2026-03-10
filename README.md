# University Smart Attendance System - Face Recognition

A production-ready AI-powered face recognition attendance system designed for universities. Automatically marks attendance using facial recognition with anti-fraud mechanisms.

## 🎯 Features

### Core Features
- **Real-Time Face Recognition**: Detects and recognizes students using advanced AI
- **Multi-Role System**: Admin, Teacher, and Student roles with RBAC
- **Liveness Detection**: Prevents spoofing with blink and head movement detection
- **Attendance Analytics**: Comprehensive reports and insights
- **Live Tracking**: Real-time attendance updates via WebSockets
- **Session Management**: Teachers control attendance sessions

### Security Features
- JWT-based authentication
- Bcrypt password hashing
- Anti-spoof detection (liveness)
- Unknown face alerts
- Duplicate attendance prevention
- Role-based access control

### Admin Features
- User management
- Course and classroom management
- Timetable creation
- System analytics
- Attendance reports

### Teacher Features
- Start/end attendance sessions
- Live student recognition
- Attendance reports
- Class management

### Student Features
- Face registration
- Attendance history
- Course-wise attendance percentage
- Low attendance alerts

## 🛠️ Technology Stack

### Backend
- **Framework**: FastAPI
- **Language**: Python 3.9+
- **Authentication**: JWT
- **Password**: bcrypt
- **Real-time**: WebSockets

### AI/ML
- **Face Detection**: MTCNN, YOLOv8
- **Face Recognition**: FaceNet, DeepFace
- **Liveness Detection**: OpenCV
- **Libraries**: TensorFlow, PyTorch, NumPy

### Frontend
- **Framework**: React.js
- **Styling**: Tailwind CSS
- **State Management**: Redux
- **HTTP Client**: Axios
- **Real-time**: Socket.io

### Database
- **Primary**: MongoDB
- **Collections**: users, students, teachers, courses, enrollments, face_embeddings, class_sessions, attendance, timetable, notifications

### Deployment
- **Backend**: Docker, Gunicorn
- **Frontend**: Docker, Nginx
- **Orchestration**: Docker Compose

## 📁 Project Structure

```
Face Recognition system/
├── backend/                    # FastAPI backend
│   ├── app/
│   │   ├── __init__.py
│   │   ├── main.py            # Entry point
│   │   ├── config.py          # Configuration
│   │   ├── database.py        # MongoDB connection
│   │   ├── auth/              # Authentication module
│   │   ├── routes/            # API routes
│   │   ├── models/            # Pydantic models
│   │   ├── schemas/           # Database schemas
│   │   ├── services/          # Business logic
│   │   └── middleware/        # Custom middleware
│   ├── ai_engine/             # Face recognition engine
│   ├── requirements.txt
│   ├── Dockerfile
│   └── .env
├── frontend/                  # React frontend
│   ├── public/
│   ├── src/
│   │   ├── components/        # React components
│   │   ├── pages/             # Page components
│   │   ├── services/          # API services
│   │   ├── redux/             # State management
│   │   ├── styles/            # Tailwind CSS
│   │   ├── App.js
│   │   └── index.js
│   ├── package.json
│   └── Dockerfile
├── ai_engine/                 # Standalone AI engine
│   ├── face_detector.py
│   ├── face_recognizer.py
│   ├── liveness_detector.py
│   └── utils.py
├── models/                    # Pre-trained models
│   ├── facenet_model.h5
│   └── mtcnn_weights/
├── database/
│   ├── schemas.py
│   └── connection.py
├── docker-compose.yml
└── SETUP.md                   # Setup guide
```

## 🚀 Quick Start

### Prerequisites
- Python 3.9+
- Node.js 16+
- MongoDB Atlas Account
- Webcam for face capture

### Backend Setup

```bash
cd backend
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt

# Configure environment
cp .env.example .env
# Update .env with MongoDB connection string

# Run server
python -m uvicorn app.main:app --reload
```

### Frontend Setup

```bash
cd frontend
npm install
npm start
```

### Access the System

- Frontend: `http://localhost:3000`
- API Documentation: `http://localhost:8000/docs`

## 📚 API Documentation

### Authentication Endpoints

```
POST /api/auth/register
POST /api/auth/login
POST /api/auth/logout
GET /api/auth/me
```

### Face Registration

```
POST /api/faces/register
GET /api/faces/check
```

### Attendance Session

```
POST /api/attendance/start-session
POST /api/attendance/end-session
POST /api/attendance/mark
GET /api/attendance/session/{session_id}
```

### Reports

```
GET /api/attendance/report/student/{student_id}
GET /api/attendance/report/class/{class_id}
GET /api/attendance/report/course/{course_id}
```

### User Management

```
GET /api/users
POST /api/users
PUT /api/users/{user_id}
DELETE /api/users/{user_id}
```

### Course Management

```
GET /api/courses
POST /api/courses
PUT /api/courses/{course_id}
```

### Timetable

```
GET /api/timetable/{course_id}
POST /api/timetable
```

## 🔐 Security

- All passwords hashed with bcrypt (10 rounds)
- JWT tokens with 24-hour expiry
- CORS enabled with specific origins
- Rate limiting on API endpoints
- Liveness detection prevents spoofing
- Unknown face alerts
- Duplicate attendance prevention

## 📊 Database Schema

### Users Collection
```json
{
  "_id": ObjectId,
  "email": "string",
  "password_hash": "string",
  "first_name": "string",
  "last_name": "string",
  "role": "admin|teacher|student",
  "created_at": "datetime",
  "updated_at": "datetime"
}
```

### Face Embeddings Collection
```json
{
  "_id": ObjectId,
  "student_id": ObjectId,
  "embedding": [float],
  "image_count": "integer",
  "created_at": "datetime"
}
```

### Attendance Collection
```json
{
  "_id": ObjectId,
  "student_id": ObjectId,
  "session_id": ObjectId,
  "timestamp": "datetime",
  "status": "present|late|absent",
  "confidence_score": "float"
}
```

## 🎓 Usage Guide

### Admin Flow
1. Register users (teachers, students)
2. Create courses and classrooms
3. Set timetable
4. Monitor analytics

### Teacher Flow
1. View today's classes
2. Start attendance session
3. Live students appear as recognized
4. End session
5. View attendance reports

### Student Flow
1. Register face (20-30 images)
2. Attend class during session
3. View attendance history
4. Check course attendance percentage

## 📈 Performance

- Processes 50+ faces simultaneously
- Sub-100ms face detection and recognition
- Real-time attendance updates
- Scalable architecture with load balancing

## 🔧 Configuration

Edit `.env` file:

```env
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/database
JWT_SECRET=your_secret_key
JWT_EXPIRE=24h
CORS_ORIGINS=http://localhost:3000
FACE_RECOGNITION_THRESHOLD=0.6
```

## 📝 Deployment

### Docker Deployment

```bash
docker-compose up -d
```

### Production Deployment

See DEPLOYMENT.md for detailed instructions on deploying to cloud platforms (AWS, Azure, Google Cloud).

## 🤝 Contributing

Follow clean code principles:
- Write modular, reusable code
- Add docstrings to functions
- Include type hints
- Follow PEP 8 for Python
- Follow Airbnb style for JavaScript

## 📄 License

Educational Use Only

## ✉️ Support

For issues and questions, please refer to the documentation or contact the development team.

---

**Built with ❤️ for Education Technology**
