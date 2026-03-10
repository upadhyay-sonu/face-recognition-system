/**
 * Modern Student Dashboard
 * Clean, minimal design with attendance analytics
 */

import React, { useState, useEffect } from 'react';
import { Routes, Route, Link, useNavigate, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { analyticsService, faceService } from '../../services/api';
import { motion } from 'framer-motion';
import {
  LayoutDashboard,
  Fingerprint,
  CalendarDays,
  Settings,
  LogOut,
  Menu,
  X,
  AlertCircle,
  Check,
  TrendingUp,
  Clock,
} from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis } from 'recharts';

function StudentDashboard() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useSelector((state) => state.auth);
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [faceRegistered, setFaceRegistered] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);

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

  const navItems = [
    { icon: LayoutDashboard, label: 'Dashboard', path: '/student' },
    { icon: Fingerprint, label: 'Face Registration', path: '/face-registration' },
    { icon: CalendarDays, label: 'Attendance', path: '/student/attendance' },
    { icon: Settings, label: 'Settings', path: '/student/settings' },
  ];

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
        delayChildren: 0.1,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.5, ease: 'easeOut' },
    },
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-black">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
          className="w-12 h-12 border-3 border-indigo-500 border-t-transparent rounded-full"
        />
      </div>
    );
  }

  const attendanceChartData = dashboardData?.course_attendance?.map((course) => ({
    name: course.course_code,
    percentage: course.attendance_percentage,
  })) || [];

  const statusBreakdown = [
    {
      name: 'Present',
      value: dashboardData?.course_attendance?.reduce((sum, c) => sum + (c.present || 0), 0) || 0,
      color: '#10b981',
    },
    {
      name: 'Late',
      value: dashboardData?.course_attendance?.reduce((sum, c) => sum + (c.late || 0), 0) || 0,
      color: '#f59e0b',
    },
    {
      name: 'Absent',
      value: dashboardData?.course_attendance?.reduce((sum, c) => sum + (c.absent || 0), 0) || 0,
      color: '#ef4444',
    },
  ];

  return (
    <div className="flex h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-black overflow-hidden">
      {/* Sidebar */}
      <motion.div
        initial={{ x: -300 }}
        animate={{ x: sidebarOpen ? 0 : -300 }}
        transition={{ duration: 0.3 }}
        className="fixed lg:static w-64 h-screen bg-white/10 backdrop-blur-xl border-r border-white/20 z-40 overflow-y-auto"
      >
        {/* Sidebar Header */}
        <div className="p-6 border-b border-white/10 flex items-center justify-between">
          <div>
            <h2 className="text-white font-bold text-xl">StudentHub</h2>
            <p className="text-slate-400 text-sm">Attendance Tracker</p>
          </div>
          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden text-slate-400 hover:text-white"
          >
            <X size={20} />
          </button>
        </div>

        {/* User Profile */}
        <div className="p-6 border-b border-white/10">
          <motion.div
            whileHover={{ scale: 1.02 }}
            className="bg-gradient-to-br from-indigo-500/20 to-purple-500/20 border border-indigo-500/30 rounded-xl p-4 backdrop-blur"
          >
            <p className="text-white font-semibold text-sm">
              {dashboardData?.student_name}
            </p>
            <p className="text-slate-400 text-xs mt-1">{dashboardData?.enrollment_number}</p>
            <p className="text-slate-500 text-xs mt-1">{dashboardData?.department}</p>
          </motion.div>
        </div>

        {/* Navigation */}
        <nav className="p-6 space-y-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;

            return (
              <motion.button
                key={item.path}
                onClick={() => {
                  navigate(item.path);
                  setSidebarOpen(false);
                }}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-300 ${
                  isActive
                    ? 'bg-gradient-to-r from-indigo-500 to-purple-600 text-white shadow-lg'
                    : 'text-slate-300 hover:bg-white/10'
                }`}
              >
                <Icon size={20} />
                <span className="font-medium">{item.label}</span>
              </motion.button>
            );
          })}
        </nav>

        {/* Logout Button */}
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => {
            localStorage.removeItem('accessToken');
            navigate('/login');
          }}
          className="m-6 w-[calc(100%-48px)] flex items-center gap-3 px-4 py-3 rounded-xl text-slate-300 hover:bg-red-500/20 hover:text-red-300 transition-all duration-300 border border-red-500/20"
        >
          <LogOut size={20} />
          <span className="font-medium">Logout</span>
        </motion.button>
      </motion.div>

      {/* Main Content */}
      <div className="flex-1 overflow-auto">
        {/* Mobile Menu Button */}
        <div className="lg:hidden sticky top-0 bg-gradient-to-r from-slate-950 to-slate-900 border-b border-white/10 p-4 z-30">
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="text-white hover:text-slate-300 transition-colors"
          >
            <Menu size={24} />
          </button>
        </div>

        {/* Dashboard Content */}
        <div className="p-6 md:p-8">
          <Routes>
            <Route
              path="/"
              element={
                <motion.div
                  variants={containerVariants}
                  initial="hidden"
                  animate="visible"
                >
                  {/* Header */}
                  <motion.div variants={itemVariants} className="mb-10">
                    <h1 className="text-4xl font-bold text-white mb-2">
                      Welcome, {dashboardData?.student_name}
                    </h1>
                    <p className="text-slate-400">
                      {dashboardData?.enrollment_number} • {dashboardData?.department}
                    </p>
                  </motion.div>

                  {/* Face Registration Alert */}
                  {!faceRegistered && (
                    <motion.div
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="mb-8 bg-gradient-to-r from-amber-500/20 to-orange-500/20 border border-amber-500/50 rounded-2xl p-4 backdrop-blur flex items-start gap-4"
                    >
                      <AlertCircle className="text-amber-400 flex-shrink-0 mt-1" size={24} />
                      <div className="flex-1">
                        <h3 className="text-white font-semibold mb-1">
                          Face Registration Required
                        </h3>
                        <p className="text-slate-300 text-sm mb-4">
                          Register your biometric profile to enable automatic attendance marking.
                        </p>
                        <Link
                          to="/face-registration"
                          className="inline-block bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white px-6 py-2 rounded-lg font-semibold transition-all duration-300"
                        >
                          Register Face Now
                        </Link>
                      </div>
                    </motion.div>
                  )}

                  {/* Stats Grid */}
                  <motion.div
                    variants={containerVariants}
                    initial="hidden"
                    animate="visible"
                    className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8"
                  >
                    {[
                      {
                        label: 'Enrolled Courses',
                        value: dashboardData?.enrolled_courses || 0,
                        gradient: 'from-blue-500 to-cyan-600',
                      },
                      {
                        label: 'Face Status',
                        value: faceRegistered ? '✓ Registered' : '✗ Pending',
                        gradient: faceRegistered ? 'from-emerald-500 to-teal-600' : 'from-red-500 to-pink-600',
                      },
                      {
                        label: 'Good Standing',
                        value:
                          dashboardData?.course_attendance?.filter(
                            (c) => c.attendance_percentage >= 75
                          ).length || 0,
                        gradient: 'from-purple-500 to-pink-600',
                      },
                      {
                        label: 'Low Attendance',
                        value:
                          dashboardData?.course_attendance?.filter(
                            (c) => c.attendance_percentage < 75
                          ).length || 0,
                        gradient: 'from-orange-500 to-red-600',
                      },
                    ].map((stat, index) => (
                      <motion.div
                        key={index}
                        variants={itemVariants}
                        whileHover={{ scale: 1.05, y: -5 }}
                        className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl p-6 shadow-xl"
                      >
                        <p className="text-slate-400 text-sm font-medium mb-2">
                          {stat.label}
                        </p>
                        <p className="text-3xl font-bold bg-gradient-to-r {stat.gradient} bg-clip-text text-transparent">
                          {stat.value}
                        </p>
                      </motion.div>
                    ))}
                  </motion.div>

                  {/* Charts Row */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
                    {/* Attendance Overview */}
                    {statusBreakdown.some((s) => s.value > 0) && (
                      <motion.div
                        variants={itemVariants}
                        className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl p-6 shadow-xl"
                      >
                        <h3 className="text-white font-bold text-lg mb-6">
                          Attendance Overview
                        </h3>
                        <ResponsiveContainer width="100%" height={300}>
                          <PieChart>
                            <Pie
                              data={statusBreakdown}
                              cx="50%"
                              cy="50%"
                              innerRadius={60}
                              outerRadius={100}
                              paddingAngle={5}
                              dataKey="value"
                            >
                              {statusBreakdown.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={entry.color} />
                              ))}
                            </Pie>
                          </PieChart>
                        </ResponsiveContainer>
                        <div className="grid grid-cols-3 gap-4 mt-6">
                          {statusBreakdown.map((item) => (
                            <div key={item.name} className="text-center">
                              <div
                                className="inline-block w-3 h-3 rounded-full mb-2"
                                style={{ backgroundColor: item.color }}
                              />
                              <p className="text-slate-400 text-sm">{item.name}</p>
                              <p className="text-white font-bold text-lg">
                                {item.value}
                              </p>
                            </div>
                          ))}
                        </div>
                      </motion.div>
                    )}

                    {/* Course Attendance Chart */}
                    {attendanceChartData.length > 0 && (
                      <motion.div
                        variants={itemVariants}
                        className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl p-6 shadow-xl"
                      >
                        <h3 className="text-white font-bold text-lg mb-6">
                          Course Attendance Rates
                        </h3>
                        <ResponsiveContainer width="100%" height={300}>
                          <BarChart data={attendanceChartData}>
                            <XAxis dataKey="name" stroke="#94a3b8" />
                            <YAxis stroke="#94a3b8" />
                            <Bar
                              dataKey="percentage"
                              fill="#8b5cf6"
                              radius={[8, 8, 0, 0]}
                            />
                          </BarChart>
                        </ResponsiveContainer>
                      </motion.div>
                    )}
                  </div>

                  {/* Course Attendance Details */}
                  <motion.div
                    variants={itemVariants}
                    className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl p-6 shadow-xl"
                  >
                    <h3 className="text-white font-bold text-lg mb-6">
                      Course Attendance Details
                    </h3>

                    {dashboardData?.course_attendance?.length > 0 ? (
                      <div className="space-y-4">
                        {dashboardData.course_attendance.map((course) => (
                          <motion.div
                            key={course.course_id}
                            whileHover={{ scale: 1.01 }}
                            className="p-4 bg-gradient-to-r from-white/5 to-white/0 border border-white/10 rounded-xl hover:border-indigo-500/50 transition-all duration-300"
                          >
                            <div className="flex items-start justify-between mb-3">
                              <div>
                                <h4 className="text-white font-semibold">
                                  {course.course_code}: {course.course_name}
                                </h4>
                                <p className="text-slate-400 text-sm mt-1">
                                  {course.classes_attended} / {course.total_classes} classes attended
                                </p>
                              </div>
                              <motion.div
                                className={`text-2xl font-bold ${
                                  course.attendance_percentage >= 75
                                    ? 'text-emerald-400'
                                    : 'text-orange-400'
                                }`}
                              >
                                {course.attendance_percentage}%
                              </motion.div>
                            </div>

                            {/* Progress Bar */}
                            <div className="w-full bg-white/10 rounded-full h-2 overflow-hidden">
                              <motion.div
                                initial={{ width: 0 }}
                                animate={{
                                  width: `${course.attendance_percentage}%`,
                                }}
                                transition={{ duration: 0.8, delay: 0.2 }}
                                className={`h-full rounded-full ${
                                  course.attendance_percentage >= 75
                                    ? 'bg-gradient-to-r from-emerald-500 to-teal-600'
                                    : 'bg-gradient-to-r from-orange-500 to-red-600'
                                }`}
                              />
                            </div>

                            {/* Status Breakdown */}
                            <div className="grid grid-cols-3 gap-4 mt-4">
                              <div className="bg-white/5 rounded-lg p-3">
                                <p className="text-slate-400 text-xs mb-1">Present</p>
                                <p className="text-emerald-400 font-bold">
                                  {course.present}
                                </p>
                              </div>
                              <div className="bg-white/5 rounded-lg p-3">
                                <p className="text-slate-400 text-xs mb-1">Late</p>
                                <p className="text-amber-400 font-bold">
                                  {course.late}
                                </p>
                              </div>
                              <div className="bg-white/5 rounded-lg p-3">
                                <p className="text-slate-400 text-xs mb-1">Absent</p>
                                <p className="text-red-400 font-bold">
                                  {course.absent}
                                </p>
                              </div>
                            </div>
                          </motion.div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-slate-400 text-center py-8">
                        No courses enrolled yet
                      </p>
                    )}
                  </motion.div>
                </motion.div>
              }
            />
          </Routes>
        </div>
      </div>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden fixed inset-0 bg-black/50 backdrop-blur-sm z-30"
        />
      )}
    </div>
  );
}

export default StudentDashboard;
