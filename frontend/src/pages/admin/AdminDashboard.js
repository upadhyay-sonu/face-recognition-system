/**
 * Admin Dashboard Component
 * Shows system statistics and management options
 */

import React, { useState, useEffect } from 'react';
import { Routes, Route, Link } from 'react-router-dom';
import { analyticsService, userService } from '../../services/api';

function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardStats();
  }, []);

  const fetchDashboardStats = async () => {
    try {
      const response = await analyticsService.getAdminDashboard();
      setStats(response.data);
    } catch (error) {
      console.error('Failed to fetch dashboard stats:', error);
    } finally {
      setLoading(false);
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
                  Admin Dashboard
                </h1>
                <p className="text-gray-600">
                  System overview and management
                </p>
              </div>

              {/* Statistics Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                {/* Total Users */}
                <div className="card">
                  <div className="text-3xl font-bold text-blue-600 mb-2">
                    {stats?.total_users || 0}
                  </div>
                  <p className="text-gray-600">Total Users</p>
                </div>

                {/* Teachers */}
                <div className="card">
                  <div className="text-3xl font-bold text-green-600 mb-2">
                    {stats?.total_teachers || 0}
                  </div>
                  <p className="text-gray-600">Teachers</p>
                </div>

                {/* Students */}
                <div className="card">
                  <div className="text-3xl font-bold text-purple-600 mb-2">
                    {stats?.total_students || 0}
                  </div>
                  <p className="text-gray-600">Students</p>
                </div>

                {/* Courses */}
                <div className="card">
                  <div className="text-3xl font-bold text-orange-600 mb-2">
                    {stats?.total_courses || 0}
                  </div>
                  <p className="text-gray-600">Courses</p>
                </div>
              </div>

              {/* Management Links */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Link
                  to="/admin/users"
                  className="card hover:shadow-xl transition"
                >
                  <h3 className="text-xl font-semibold mb-2">👥 User Management</h3>
                  <p className="text-gray-600 text-sm">
                    Create, edit, and manage users
                  </p>
                </Link>

                <Link
                  to="/admin/courses"
                  className="card hover:shadow-xl transition"
                >
                  <h3 className="text-xl font-semibold mb-2">📚 Courses</h3>
                  <p className="text-gray-600 text-sm">
                    Manage courses and enrollments
                  </p>
                </Link>

                <Link
                  to="/admin/timetable"
                  className="card hover:shadow-xl transition"
                >
                  <h3 className="text-xl font-semibold mb-2">📅 Timetable</h3>
                  <p className="text-gray-600 text-sm">
                    Create and manage class schedules
                  </p>
                </Link>

                <Link
                  to="/admin/analytics"
                  className="card hover:shadow-xl transition"
                >
                  <h3 className="text-xl font-semibold mb-2">📊 Analytics</h3>
                  <p className="text-gray-600 text-sm">
                    View system analytics and reports
                  </p>
                </Link>
              </div>

              {/* Today's Sessions */}
              <div className="mt-8 card">
                <h3 className="text-xl font-semibold mb-4">Today's Activity</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-blue-50 p-4 rounded">
                    <p className="text-gray-600 text-sm">Active Sessions</p>
                    <p className="text-2xl font-bold text-blue-600">
                      {stats?.today_sessions || 0}
                    </p>
                  </div>
                  <div className="bg-green-50 p-4 rounded">
                    <p className="text-gray-600 text-sm">Attendance Marked</p>
                    <p className="text-2xl font-bold text-green-600">
                      {stats?.today_marked_attendance || 0}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          }
        />
      </Routes>
    </div>
  );
}

export default AdminDashboard;
