/**
 * Student Dashboard Component
 * Shows student attendance and enrollment information
 */

import React, { useState, useEffect } from 'react';
import { Routes, Route, Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { analyticsService, faceService } from '../../services/api';

function StudentDashboard() {
  const { user } = useSelector((state) => state.auth);
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [faceRegistered, setFaceRegistered] = useState(false);

  useEffect(() => {
    if (user?.id) {
      fetchStudentDashboard();
      checkFaceRegistration();
    }
  }, [user]);

  const fetchStudentDashboard = async () => {
    try {
      const response = await analyticsService.getStudentDashboard(user.id);
      setDashboardData(response.data);
    } catch (error) {
      console.error('Failed to fetch dashboard:', error);
    } finally {
      setLoading(false);
    }
  };

  const checkFaceRegistration = async () => {
    try {
      const response = await faceService.checkFaceRegistration(user.id);
      setFaceRegistered(response.data.registered);
    } catch (error) {
      console.error('Failed to check face registration:', error);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <Routes>
        <Route
          path="/"
          element={
            <div>
              {/* Header */}
              <div className="mb-8">
                <h1 className="text-4xl font-bold text-gray-800 mb-2">
                  Welcome, {dashboardData?.student_name}
                </h1>
                <p className="text-gray-600">
                  {dashboardData?.enrollment_number} • {dashboardData?.batch} •{' '}
                  {dashboardData?.department}
                </p>
              </div>

              {/* Face Registration Alert */}
              {!faceRegistered && (
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-8">
                  <h3 className="font-semibold text-yellow-800 mb-2">
                    ⚠️ Face Registration Required
                  </h3>
                  <p className="text-yellow-700 mb-4">
                    Please register your face to enable automatic attendance marking.
                  </p>
                  <Link
                    to="/face-registration"
                    className="btn-primary inline-block"
                  >
                    Register Face Now
                  </Link>
                </div>
              )}

              {/* Course Attendance Overview */}
              <div className="grid grid-cols-1 gap-6 mb-8">
                <div className="card">
                  <h3 className="text-2xl font-semibold mb-4">
                    Course Attendance
                  </h3>
                  {dashboardData?.course_attendance?.length > 0 ? (
                    <div className="space-y-4">
                      {dashboardData.course_attendance.map((course) => (
                        <div
                          key={course.course_id}
                          className="p-4 bg-gray-50 rounded-lg"
                        >
                          <div className="flex justify-between items-center mb-2">
                            <div>
                              <h4 className="font-semibold">
                                {course.course_code}: {course.course_name}
                              </h4>
                              <p className="text-gray-600 text-sm">
                                {course.total_classes} classes •{' '}
                                {course.classes_attended} attended
                              </p>
                            </div>
                            <div className="text-right">
                              <p
                                className={`text-2xl font-bold ${
                                  course.attendance_percentage >= 75
                                    ? 'text-green-600'
                                    : 'text-orange-600'
                                }`}
                              >
                                {course.attendance_percentage}%
                              </p>
                            </div>
                          </div>

                          {/* Attendance Bar */}
                          <div className="w-full bg-gray-300 rounded-full h-2">
                            <div
                              className={`h-2 rounded-full ${
                                course.attendance_percentage >= 75
                                  ? 'bg-green-600'
                                  : 'bg-orange-600'
                              }`}
                              style={{
                                width: `${course.attendance_percentage}%`,
                              }}
                            ></div>
                          </div>

                          {/* Attendance Details */}
                          <div className="grid grid-cols-3 gap-2 mt-3 text-sm">
                            <div>
                              <p className="text-gray-600">Present</p>
                              <p className="font-semibold text-green-600">
                                {course.present}
                              </p>
                            </div>
                            <div>
                              <p className="text-gray-600">Late</p>
                              <p className="font-semibold text-blue-600">
                                {course.late}
                              </p>
                            </div>
                            <div>
                              <p className="text-gray-600">Absent</p>
                              <p className="font-semibold text-red-600">
                                {course.absent}
                              </p>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-gray-600">
                      No courses enrolled yet
                    </p>
                  )}
                </div>
              </div>

              {/* Summary Stats */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <div className="card">
                  <div className="text-3xl font-bold text-blue-600 mb-2">
                    {dashboardData?.enrolled_courses || 0}
                  </div>
                  <p className="text-gray-600">Enrolled Courses</p>
                </div>

                <div className="card">
                  <div className="text-3xl font-bold text-green-600 mb-2">
                    {faceRegistered ? '✓' : '✗'}
                  </div>
                  <p className="text-gray-600">Face Registered</p>
                </div>

                <div className="card">
                  <div className="text-3xl font-bold text-purple-600 mb-2">
                    {dashboardData?.course_attendance?.filter(
                      (c) => c.attendance_percentage >= 75
                    ).length || 0}
                  </div>
                  <p className="text-gray-600">Good Standing</p>
                </div>

                <div className="card">
                  <div className="text-3xl font-bold text-orange-600 mb-2">
                    {dashboardData?.course_attendance?.filter(
                      (c) => c.attendance_percentage < 75
                    ).length || 0}
                  </div>
                  <p className="text-gray-600">Low Attendance</p>
                </div>
              </div>
            </div>
          }
        />
      </Routes>
    </div>
  );
}

export default StudentDashboard;
