/**
 * Teacher Dashboard Component
 * Shows teacher-specific information and controls
 */

import React, { useState, useEffect } from 'react';
import { Routes, Route, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { analyticsService, attendanceService } from '../../services/api';

function TeacherDashboard() {
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.auth);
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user?.id) {
      fetchTeacherDashboard();
    }
  }, [user]);

  const fetchTeacherDashboard = async () => {
    try {
      const response = await analyticsService.getTeacherDashboard(user.id);
      setDashboardData(response.data);
    } catch (error) {
      console.error('Failed to fetch dashboard:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleStartSession = async (courseId, classroom) => {
    try {
      const response = await attendanceService.startSession({
        course_id: courseId,
        teacher_id: user.id,
        classroom,
      });
      navigate(`/live-attendance/${response.data.id}`);
    } catch (error) {
      console.error('Failed to start session:', error);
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
                  Welcome, {dashboardData?.teacher_name}
                </h1>
                <p className="text-gray-600">
                  Manage attendance and monitor your classes
                </p>
              </div>

              {/* Quick Stats */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                <div className="card">
                  <div className="text-3xl font-bold text-blue-600 mb-2">
                    {dashboardData?.total_courses || 0}
                  </div>
                  <p className="text-gray-600">Courses Assigned</p>
                </div>

                <div className="card">
                  <div className="text-3xl font-bold text-green-600 mb-2">
                    {dashboardData?.today_classes?.length || 0}
                  </div>
                  <p className="text-gray-600">Today's Classes</p>
                </div>

                <div className="card">
                  <div className="text-3xl font-bold text-orange-600 mb-2">
                    {dashboardData?.active_sessions || 0}
                  </div>
                  <p className="text-gray-600">Active Sessions</p>
                </div>
              </div>

              {/* Today's Classes */}
              <div className="card mb-8">
                <h3 className="text-2xl font-semibold mb-4">Today's Classes</h3>
                {dashboardData?.today_classes?.length > 0 ? (
                  <div className="space-y-4">
                    {dashboardData.today_classes.map((cls, index) => (
                      <div
                        key={index}
                        className="flex justify-between items-center p-4 bg-gray-50 rounded-lg"
                      >
                        <div>
                          <h4 className="font-semibold">
                            {cls.course_name}
                          </h4>
                          <p className="text-gray-600 text-sm">
                            {cls.start_time} - {cls.end_time} | Room:{' '}
                            {cls.classroom}
                          </p>
                        </div>
                        <button
                          onClick={() =>
                            handleStartSession(cls.course_id, cls.classroom)
                          }
                          className="btn-primary"
                        >
                          Start Attendance
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-600">No classes scheduled for today</p>
                )}
              </div>

              {/* Active Sessions */}
              {dashboardData?.sessions?.length > 0 && (
                <div className="card">
                  <h3 className="text-2xl font-semibold mb-4">
                    Active Sessions
                  </h3>
                  <div className="space-y-4">
                    {dashboardData.sessions.map((session) => (
                      <div
                        key={session.session_id}
                        className="p-4 bg-green-50 rounded-lg border border-green-200"
                      >
                        <div className="flex justify-between items-center">
                          <div>
                            <h4 className="font-semibold">
                              {session.session_code}
                            </h4>
                            <p className="text-gray-600 text-sm">
                              Started: {new Date(session.started_at).toLocaleTimeString()}
                            </p>
                          </div>
                          <button
                            onClick={() =>
                              navigate(`/live-attendance/${session.session_id}`)
                            }
                            className="btn-primary"
                          >
                            View Session
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          }
        />
      </Routes>
    </div>
  );
}

export default TeacherDashboard;
