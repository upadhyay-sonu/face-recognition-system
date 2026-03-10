# Quick Start Guide - Smart Attendance System

Get the system running in 5 minutes.

## One-Command Setup (Docker)

```bash
docker-compose up -d
```

Then open:
- **Frontend**: http://localhost:3000
- **API Docs**: http://localhost:8000/docs

---

## Manual Setup (5 minutes)

### 1. Backend Setup (2 minutes)

```bash
cd backend

# Create virtual environment
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Copy and configure environment
cp .env.example .env

# Run server
python -m uvicorn app.main:app --reload
```

**Backend running at:** `http://localhost:8000`

### 2. Frontend Setup (2 minutes)

In a new terminal:

```bash
cd frontend

# Install dependencies
npm install

# Start development server
npm start
```

**Frontend running at:** `http://localhost:3000`

### 3. Test Login (1 minute)

Use demo credentials:

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@university.edu | admin123 |
| Teacher | teacher@university.edu | teacher123 |
| Student | student@university.edu | student123 |

---

## Verify Installation

### Backend Health Check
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

### API Documentation
Visit: `http://localhost:8000/docs`

### Database Connection
Check MongoDB connection in backend logs

---

## Quick Test Workflow

### As Admin
1. Login: `admin@university.edu` / `admin123`
2. View dashboard stats
3. See user management options

### As Teacher  
1. Login: `teacher@university.edu` / `teacher123`
2. View today's classes
3. Click "Start Attendance"

### As Student
1. Login: `student@university.edu` / `student123`
2. Go to Face Registration
3. Capture 20-30 images
4. Submit for processing

---

## Key Directories

```
backend/          - FastAPI server
frontend/         - React application
  public/         - Static files
  src/
    components/   - React components
    pages/        - Page components
    services/     - API client
    redux/        - State management
```

---

## Common Commands

### Backend Commands

```bash
# Start server
python -m uvicorn app.main:app --reload

# With custom host/port
python -m uvicorn app.main:app --host 0.0.0.0 --port 8000

# Stop server
Ctrl + C
```

### Frontend Commands

```bash
# Start development
npm start

# Build for production
npm run build

# Run tests
npm test

# Stop server
Ctrl + C
```

### Docker Commands

```bash
# Start all services
docker-compose up -d

# View logs
docker-compose logs -f

# Stop services
docker-compose down

# Rebuild containers
docker-compose up -d --build
```

---

## Troubleshooting

### Port Already in Use

```bash
# Windows - Find process on port 8000
netstat -ano | findstr :8000

# Kill process
taskkill /PID <PID> /F

# macOS/Linux
lsof -i :8000
kill -9 <PID>
```

### Module Not Found Error

```bash
# Reinstall dependencies
pip install -r requirements.txt --force-reinstall

# Or for frontend
rm -rf node_modules
npm install
```

### Database Connection Failed

- Verify MongoDB URI in `.env`
- Check internet connection
- Ensure MongoDB Atlas IP whitelist is updated
- Try with local MongoDB

### Camera Permission Denied

- Grant browser permission to use camera
- Use HTTPS in production
- Check camera is not in use

---

## API Quick Test

### Login
```bash
curl -X POST http://localhost:8000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@university.edu",
    "password": "admin123"
  }'
```

### Get Users (with token)
```bash
curl -H "Authorization: Bearer YOUR_TOKEN" \
  http://localhost:8000/api/users/
```

### Or Use Swagger UI
Visit: `http://localhost:8000/docs` and test endpoints interactively

---

## File Locations

| File | Purpose | Location |
|------|---------|----------|
| Environment | Config variables | `backend/.env` |
| Requirements | Python packages | `backend/requirements.txt` |
| Package.json | Node packages | `frontend/package.json` |
| Database | MongoDB | MongoDB Atlas (cloud) |

---

## Essential Files to Review

1. **README.md** - Full project documentation
2. **SETUP.md** - Detailed setup guide
3. **API_DOCUMENTATION.md** - All API endpoints
4. **PROJECT_SUMMARY.md** - Complete overview

---

## Next Steps

After setup:

1. **Explore Admin Dashboard**
   - Create users
   - Set up courses
   - Create timetable

2. **Test Face Registration**
   - Capture face images
   - Verify registration

3. **Test Attendance**
   - Start session
   - Mark attendance
   - View reports

4. **Review Analytics**
   - Dashboard stats
   - Attendance trends
   - Low attendance alerts

---

## Configuration Customization

Edit `backend/.env` to customize:

```env
# Database
MONGODB_URI=your_connection_string

# Security
JWT_SECRET=your_secret_key
JWT_EXPIRE_HOURS=24

# Face Recognition
FACE_RECOGNITION_THRESHOLD=0.6

# Server
PORT=8000
HOST=0.0.0.0
```

Then restart the server.

---

## Production Checklist

Before deploying to production:

- [ ] Change admin password
- [ ] Update JWT_SECRET
- [ ] Set DEBUG=False
- [ ] Configure CORS_ORIGINS
- [ ] Update MONGODB_URI
- [ ] Enable HTTPS
- [ ] Set up monitoring
- [ ] Configure backups
- [ ] Test all endpoints
- [ ] Review security settings

---

## Support Resources

- **API Docs**: http://localhost:8000/docs (Swagger UI)
- **Setup Guide**: See SETUP.md
- **API Reference**: See API_DOCUMENTATION.md
- **Project Overview**: See PROJECT_SUMMARY.md

---

## Performance Tips

- Keep MongoDB connection string secure
- Use indexed queries for better performance
- Enable gzip compression in production
- Cache frequently accessed data
- Use CDN for static files

---

## System Requirements Verification

```bash
# Check Python version (needs 3.9+)
python --version

# Check Node version (needs 16+)
node --version

# Check pip
pip --version

# Check npm
npm --version
```

---

**That's it! You're ready to go!** 🚀

For more detailed information, refer to the complete documentation files.

**Version:** 1.0.0  
**Last Updated:** January 2024
