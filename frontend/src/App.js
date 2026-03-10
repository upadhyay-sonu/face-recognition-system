/**
 * Main Application Component
 * Routes and layout management
 */

import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { setUser } from './redux/slices/authSlice';
import { authService } from './services/api';

// Pages
import LoginPage from './pages/LoginPage';
import AdminDashboard from './pages/admin/AdminDashboard';
import TeacherDashboard from './pages/teacher/TeacherDashboard';
import StudentDashboard from './pages/student/StudentDashboard';
import FaceRegistration from './pages/student/FaceRegistration';
import AttendanceSession from './pages/teacher/AttendanceSession';
import LiveAttendance from './pages/teacher/LiveAttendance';

// Components
import PrivateRoute from './components/PrivateRoute';
import Navbar from './components/Navbar';

function App() {
  const dispatch = useDispatch();
  const { isAuthenticated, user } = useSelector((state) => state.auth);

  useEffect(() => {
    // Check if user is already logged in
    const token = localStorage.getItem('accessToken');
    const savedUser = localStorage.getItem('user');
    
    if (token && savedUser) {
      dispatch(setUser(JSON.parse(savedUser)));
    }
  }, [dispatch]);

  return (
    <Router>
      {isAuthenticated && <Navbar />}
      <div className="min-h-screen bg-gray-50">
        <Routes>
          {/* Public Routes */}
          <Route
            path="/login"
            element={!isAuthenticated ? <LoginPage /> : <Navigate to="/" />}
          />

          {/* Protected Routes */}
          <Route
            path="/admin/*"
            element={
              <PrivateRoute allowedRoles={['admin']}>
                <AdminDashboard />
              </PrivateRoute>
            }
          />

          <Route
            path="/teacher/*"
            element={
              <PrivateRoute allowedRoles={['teacher']}>
                <TeacherDashboard />
              </PrivateRoute>
            }
          />

          <Route
            path="/student/*"
            element={
              <PrivateRoute allowedRoles={['student']}>
                <StudentDashboard />
              </PrivateRoute>
            }
          />

          <Route
            path="/face-registration"
            element={
              <PrivateRoute allowedRoles={['student']}>
                <FaceRegistration />
              </PrivateRoute>
            }
          />

          <Route
            path="/attendance-session/:sessionId"
            element={
              <PrivateRoute allowedRoles={['teacher']}>
                <AttendanceSession />
              </PrivateRoute>
            }
          />

          <Route
            path="/live-attendance/:sessionId"
            element={
              <PrivateRoute allowedRoles={['teacher']}>
                <LiveAttendance />
              </PrivateRoute>
            }
          />

          {/* Default Route */}
          <Route
            path="/"
            element={
              isAuthenticated ? (
                user?.role === 'admin' ? (
                  <Navigate to="/admin" />
                ) : user?.role === 'teacher' ? (
                  <Navigate to="/teacher" />
                ) : (
                  <Navigate to="/student" />
                )
              ) : (
                <Navigate to="/login" />
              )
            }
          />

          {/* 404 */}
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;
