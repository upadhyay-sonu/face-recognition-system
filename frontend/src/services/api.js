/**
 * API Service Module
 * Handles all HTTP requests to the backend API
 */

import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:8000/api';

// Create axios instance
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add token to requests
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('accessToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Handle response errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('accessToken');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// ============ Authentication ============
export const authService = {
  register: (userData) => api.post('/auth/register', userData),
  login: (credentials) => api.post('/auth/login', credentials),
  faceLogin: (imageData) => {
    // Send base64 image for face recognition login
    return api.post('/auth/face-login', {
      image: imageData
    });
  },
  logout: () => api.post('/auth/logout'),
  getCurrentUser: () => api.get('/auth/me'),
};

// ============ Users ============
export const userService = {
  getAllUsers: (role, skip = 0, limit = 50) =>
    api.get('/users/', { params: { role, skip, limit } }),
  getUserById: (userId) => api.get(`/users/${userId}`),
  createUser: (userData) => api.post('/users/', userData),
  updateUser: (userId, userData) => api.put(`/users/${userId}`, userData),
  deleteUser: (userId) => api.delete(`/users/${userId}`),
  getUserCountByRole: () => api.get('/users/count/by-role'),
};

// ============ Face Recognition ============
export const faceService = {
  startFaceRegistration: (studentId) =>
    api.post('/faces/register/start', { student_id: studentId }),
  completeFaceRegistration: (studentId, images) =>
    api.post('/faces/register/complete', { student_id: studentId, images }),
  checkFaceRegistration: (studentId) =>
    api.get(`/faces/check/${studentId}`),
  recognizeFace: (embedding, threshold = 0.6) =>
    api.post('/faces/recognize', { embedding, threshold }),
  getAllEmbeddings: (skip = 0, limit = 50) =>
    api.get('/faces/', { params: { skip, limit } }),
  deleteFaceEmbedding: (studentId) =>
    api.delete(`/faces/${studentId}`),
};

// ============ Attendance ============
export const attendanceService = {
  startSession: (sessionData) =>
    api.post('/attendance/start-session', sessionData),
  endSession: (sessionId) =>
    api.post(`/attendance/end-session/${sessionId}`),
  markAttendance: (attendanceData) =>
    api.post('/attendance/mark', attendanceData),
  markAttendanceByFace: (sessionId, imageData, confidenceThreshold = 0.6) =>
    api.post(`/attendance/mark-by-face/${sessionId}`, imageData, {
      params: { confidence_threshold: confidenceThreshold },
      headers: { 'Content-Type': 'application/octet-stream' },
    }),
  getSessionReport: (sessionId) =>
    api.get(`/attendance/session/${sessionId}`),
  getLiveSessionStatus: (sessionId) =>
    api.get(`/attendance/session/${sessionId}/live`),
  getStudentAttendance: (studentId, courseId) =>
    api.get(`/attendance/report/student/${studentId}`, {
      params: { course_id: courseId },
    }),
  getCourseAttendance: (courseId, startDate, endDate) =>
    api.get(`/attendance/report/course/${courseId}`, {
      params: { start_date: startDate, end_date: endDate },
    }),
};

// ============ Courses ============
export const courseService = {
  getAllCourses: (teacherId, skip = 0, limit = 50) =>
    api.get('/courses/', { params: { teacher_id: teacherId, skip, limit } }),
  getCourseById: (courseId) => api.get(`/courses/${courseId}`),
  createCourse: (courseData) => api.post('/courses/', courseData),
  updateCourse: (courseId, courseData) =>
    api.put(`/courses/${courseId}`, courseData),
  deleteCourse: (courseId) => api.delete(`/courses/${courseId}`),
  enrollStudent: (enrollmentData) =>
    api.post('/courses/enroll', enrollmentData),
  getCourseStudents: (courseId) =>
    api.get(`/courses/${courseId}/students`),
  unenrollStudent: (courseId, studentId) =>
    api.delete(`/courses/${courseId}/unenroll/${studentId}`),
};

// ============ Timetable ============
export const timetableService = {
  getCourseTimetable: (courseId) =>
    api.get(`/timetable/course/${courseId}`),
  getTimetableByDay: (day) => api.get(`/timetable/${day}`),
  createTimetableEntry: (entryData) =>
    api.post('/timetable/', entryData),
  updateTimetableEntry: (entryId, entryData) =>
    api.put(`/timetable/${entryId}`, entryData),
  deleteTimetableEntry: (entryId) =>
    api.delete(`/timetable/${entryId}`),
};

// ============ Analytics ============
export const analyticsService = {
  getAdminDashboard: () => api.get('/analytics/dashboard/admin'),
  getTeacherDashboard: (teacherId) =>
    api.get(`/analytics/dashboard/teacher/${teacherId}`),
  getStudentDashboard: (studentId) =>
    api.get(`/analytics/dashboard/student/${studentId}`),
  getAttendanceTrends: (days = 30, courseId) =>
    api.get('/analytics/attendance/trends', {
      params: { days, course_id: courseId },
    }),
  getLowAttendanceStudents: (threshold = 75) =>
    api.get('/analytics/low-attendance', { params: { threshold } }),
  getClassStatistics: (classId) =>
    api.get(`/analytics/class-statistics/${classId}`),
};

// ============ Notifications ============
export const notificationService = {
  getUserNotifications: (userId, unreadOnly = false, skip = 0, limit = 50) =>
    api.get(`/notifications/user/${userId}`, {
      params: { unread_only: unreadOnly, skip, limit },
    }),
  createNotification: (notificationData) =>
    api.post('/notifications/', notificationData),
  markAsRead: (notificationId) =>
    api.put(`/notifications/${notificationId}/read`),
  markAllAsRead: (userId) =>
    api.put(`/notifications/user/${userId}/read-all`),
  deleteNotification: (notificationId) =>
    api.delete(`/notifications/${notificationId}`),
  getUnreadCount: (userId) =>
    api.get(`/notifications/count/unread/${userId}`),
  sendLowAttendanceAlerts: (threshold = 75) =>
    api.post('/notifications/send-low-attendance-alerts', { threshold }),
  sendSessionAlerts: (sessionId) =>
    api.post(`/notifications/send-session-alerts/${sessionId}`),
};

export default api;
