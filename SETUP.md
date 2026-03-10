# Setup Guide - Smart Attendance System

Complete guide to set up the University Smart Attendance System locally and in production.

## Prerequisites

- **Python 3.9+** (for backend)
- **Node.js 16+** (for frontend)
- **MongoDB Atlas Account** (or local MongoDB)
- **Git**
- **Webcam** (for face capture)

## Database Connection String

You have been provided with a MongoDB connection string. Keep it secure and update `.env` files.

```
mongodb+srv://usonu0166_db_user:jZDPTVv3XdeNmaxW@cluster0.cq6tatl.mongodb.net/
```

## Backend Setup

### Step 1: Navigate to Backend Directory

```bash
cd backend
```

### Step 2: Create Virtual Environment

```bash
# Windows
python -m venv venv
venv\Scripts\activate

# macOS/Linux
python3 -m venv venv
source venv/bin/activate
```

### Step 3: Install Dependencies

```bash
pip install -r requirements.txt
```

### Step 4: Configure Environment Variables

```bash
# Copy example env file
cp .env.example .env

# Edit .env with your settings
# Update MONGODB_URI with your connection string
```

**Important .env variables:**

```env
MONGODB_URI=mongodb+srv://usonu0166_db_user:jZDPTVv3XdeNmaxW@cluster0.cq6tatl.mongodb.net/
DATABASE_NAME=smart_attendance_system
JWT_SECRET=your_super_secret_key_change_in_production
DEBUG=True  # Set to False in production
CORS_ORIGINS=["http://localhost:3000"]
```

### Step 5: Run Backend Server

```bash
python -m uvicorn app.main:app --reload
```

**Server will start at:** `http://localhost:8000`

**API Documentation:** `http://localhost:8000/docs`

**Health Check:** `http://localhost:8000/health`

## Frontend Setup

### Step 1: Navigate to Frontend Directory

```bash
cd frontend
```

### Step 2: Install Dependencies

```bash
npm install
```

### Step 3: Create .env File

```bash
# Create .env file
echo "REACT_APP_API_URL=http://localhost:8000/api" > .env
```

### Step 4: Start Development Server

```bash
npm start
```

**Application will open at:** `http://localhost:3000`

## First Time Setup

### 1. Initialize Admin User

The system automatically creates a default admin user on first run:

- **Email:** `admin@university.edu`
- **Password:** `admin123`

⚠️ **IMPORTANT:** Change this password in production!

### 2. Create Demo Data (Optional)

After logging in as admin, you can:

1. Create teacher users
2. Create student users  
3. Create courses
4. Set up timetables
5. Enroll students

### 3. Test the System

#### As Student:
1. Login with student credentials
2. Go to Face Registration
3. Capture 20-30 face images
4. Wait for processing

#### As Teacher:
1. Login with teacher credentials
2. View today's classes
3. Click "Start Attendance"
4. Monitoring should show live recognized students

#### As Admin:
1. Login with admin credentials
2. View system statistics
3. Manage users and courses
4. Monitor analytics

## Running with Docker

### Build and Run with Docker Compose

```bash
# From project root
docker-compose up -d
```

This will:
- Start backend on port 8000
- Start frontend on port 3000
- Create network for communication

### Stop Services

```bash
docker-compose down
```

## API Testing

### Using cURL

```bash
# Health check
curl http://localhost:8000/health

# Login
curl -X POST http://localhost:8000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@university.edu",
    "password": "admin123"
  }'

# Get all users
curl -H "Authorization: Bearer YOUR_TOKEN" \
  http://localhost:8000/api/users/
```

### Using Swagger UI

Visit `http://localhost:8000/docs` to test API endpoints interactively.

## Important Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user

### Face Recognition
- `POST /api/faces/register/start` - Start face registration
- `POST /api/faces/register/complete` - Complete registration
- `GET /api/faces/check/{student_id}` - Check registration status
- `POST /api/faces/recognize` - Recognize face

### Attendance
- `POST /api/attendance/start-session` - Start attendance session
- `POST /api/attendance/mark` - Mark attendance
- `POST /api/attendance/end-session/{session_id}` - End session
- `GET /api/attendance/session/{session_id}` - Get session report

### Analytics
- `GET /api/analytics/dashboard/admin` - Admin dashboard
- `GET /api/analytics/dashboard/teacher/{teacher_id}` - Teacher dashboard
- `GET /api/analytics/dashboard/student/{student_id}` - Student dashboard

## Troubleshooting

### Port Already in Use

```bash
# Find and kill process on port 8000
# Windows
netstat -ano | findstr :8000
taskkill /PID <PID> /F

# macOS/Linux
lsof -i :8000
kill -9 <PID>
```

### Camera Not Working

- Check browser camera permissions
- Ensure camera is not in use by another app
- For HTTPS, camera requires secure context

### MongoDB Connection Failed

- Verify connection string is correct
- Check MongoDB Atlas IP whitelist
- Ensure network access is enabled

### CORS Errors

- Update `CORS_ORIGINS` in `.env`
- Include frontend URL in allowed origins
- Restart backend after changes

## Production Deployment

### Environment Variables (Production)

```env
DEBUG=False
JWT_SECRET=use_a_strong_random_secret_key
MONGODB_URI=your_production_mongodb_uri
CORS_ORIGINS=["https://yourdomain.com"]
```

### Security Checklist

- [ ] Change default admin password
- [ ] Use strong JWT secret
- [ ] Enable HTTPS
- [ ] Set proper CORS origins
- [ ] Use environment variables for secrets
- [ ] Enable MongoDB encryption
- [ ] Set up regular backups
- [ ] Configure rate limiting
- [ ] Setup logging and monitoring

### Database Indexes

Indexes are automatically created on startup. Verify in MongoDB Atlas:

```javascript
db.users.getIndexes()
db.face_embeddings.getIndexes()
db.attendance.getIndexes()
```

## Performance Optimization

### Backend
- Use uvicorn with multiple workers for production
- Implement caching for frequently accessed data
- Use connection pooling for MongoDB
- Enable gzip compression

### Frontend
- Build for production: `npm run build`
- Use Nginx for serving static files
- Enable gzip compression
- Implement service workers for offline support

## Monitoring

### Health Check Endpoint

```bash
curl http://localhost:8000/health
```

Returns:
```json
{
  "status": "healthy",
  "service": "Smart Attendance System API",
  "database": "connected"
}
```

### Logs

Backend logs are printed to console. For production:
- Use logging services (ELK, Splunk)
- Monitor error rates
- Track API response times

## Support

For issues or questions:
1. Check the logs
2. Review API documentation at `/docs`
3. Ensure all prerequisites are installed
4. Verify environment variables are correct

---

**Last Updated:** 2024
**Version:** 1.0.0
