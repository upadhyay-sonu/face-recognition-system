/**
 * Modern Teacher Dashboard
 * AI SaaS style with sidebar navigation and glass morphism cards
 */

import React, { useState, useEffect } from 'react';
import { Routes, Route, useNavigate, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { analyticsService, attendanceService } from '../../services/api';
import { motion } from 'framer-motion';
import {
  LayoutDashboard,
  Users,
  Calendar,
  PlayCircle,
  Settings,
  LogOut,
  Menu,
  X,
  TrendingUp,
  Clock,
} from 'lucide-react';

function TeacherDashboard() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useSelector((state) => state.auth);
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(true);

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

  const navItems = [
    { icon: LayoutDashboard, label: 'Dashboard', path: '/teacher' },
    { icon: Calendar, label: 'Classes', path: '/teacher/classes' },
    { icon: Users, label: 'Students', path: '/teacher/students' },
    { icon: PlayCircle, label: 'Sessions', path: '/teacher/sessions' },
    { icon: Settings, label: 'Settings', path: '/teacher/settings' },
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
            <h2 className="text-white font-bold text-xl">TeachHub</h2>
            <p className="text-slate-400 text-sm">Attendance System</p>
          </div>
          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden text-slate-400 hover:text-white"
          >
            <X size={20} />
          </button>
        </div>

        {/* User Info */}
        <div className="p-6 border-b border-white/10">
          <motion.div
            whileHover={{ scale: 1.02 }}
            className="bg-gradient-to-br from-indigo-500/20 to-purple-500/20 border border-indigo-500/30 rounded-xl p-4 backdrop-blur"
          >
            <p className="text-white font-semibold text-sm">
              {dashboardData?.teacher_name}
            </p>
            <p className="text-slate-400 text-xs mt-1">{user?.email}</p>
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
                      Welcome back, {dashboardData?.teacher_name}
                    </h1>
                    <p className="text-slate-400">
                      Manage your classes and attendance sessions
                    </p>
                  </motion.div>

                  {/* Stats Grid */}
                  <motion.div
                    variants={containerVariants}
                    initial="hidden"
                    animate="visible"
                    className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8"
                  >
                    {[
                      {
                        label: 'Total Courses',
                        value: dashboardData?.total_courses || 0,
                        icon: Users,
                        gradient: 'from-indigo-500 to-blue-600',
                      },
                      {
                        label: "Today's Classes",
                        value: dashboardData?.today_classes?.length || 0,
                        icon: Calendar,
                        gradient: 'from-purple-500 to-pink-600',
                      },
                      {
                        label: 'Active Sessions',
                        value: dashboardData?.active_sessions || 0,
                        icon: PlayCircle,
                        gradient: 'from-emerald-500 to-teal-600',
                      },
                    ].map((stat, index) => {
                      const Icon = stat.icon;
                      return (
                        <motion.div
                          key={index}
                          variants={itemVariants}
                          whileHover={{ scale: 1.05, y: -5 }}
                          className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl p-6 shadow-xl hover:shadow-2xl transition-all duration-300"
                        >
                          <div className="flex items-start justify-between mb-4">
                            <div>
                              <p className="text-slate-400 text-sm font-medium mb-1">
                                {stat.label}
                              </p>
                              <p className="text-4xl font-bold text-white">
                                {stat.value}
                              </p>
                            </div>
                            <div
                              className={`bg-gradient-to-br ${stat.gradient} p-3 rounded-xl`}
                            >
                              <Icon className="text-white" size={24} />
                            </div>
                          </div>
                          <div className="flex items-center gap-2 text-emerald-400 text-sm">
                            <TrendingUp size={16} />
                            <span>Active & Running</span>
                          </div>
                        </motion.div>
                      );
                    })}
                  </motion.div>

                  {/* Today's Classes */}
                  <motion.div
                    variants={itemVariants}
                    className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl p-6 shadow-xl mb-8"
                  >
                    <h3 className="text-2xl font-bold text-white mb-6">
                      Today's Classes
                    </h3>

                    {dashboardData?.today_classes?.length > 0 ? (
                      <div className="space-y-3">
                        {dashboardData.today_classes.map((cls, index) => (
                          <motion.div
                            key={index}
                            whileHover={{ scale: 1.02 }}
                            className="flex items-center justify-between p-4 bg-gradient-to-r from-white/5 to-white/0 border border-white/10 rounded-xl hover:border-indigo-500/50 transition-all duration-300"
                          >
                            <div className="flex-1">
                              <h4 className="text-white font-semibold mb-1">
                                {cls.course_name}
                              </h4>
                              <p className="text-slate-400 text-sm flex items-center gap-2">
                                <Clock size={14} />
                                {cls.start_time} - {cls.end_time} | Room:{' '}
                                {cls.classroom}
                              </p>
                            </div>
                            <motion.button
                              onClick={() =>
                                handleStartSession(cls.course_id, cls.classroom)
                              }
                              whileHover={{ scale: 1.05 }}
                              whileTap={{ scale: 0.95 }}
                              className="bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white px-6 py-2 rounded-lg font-semibold transition-all duration-300 flex items-center gap-2 ml-4 whitespace-nowrap"
                            >
                              <PlayCircle size={16} />
                              Start
                            </motion.button>
                          </motion.div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-slate-400 text-center py-8">
                        No classes scheduled for today
                      </p>
                    )}
                  </motion.div>

                  {/* Active Sessions */}
                  {dashboardData?.sessions?.length > 0 && (
                    <motion.div
                      variants={itemVariants}
                      className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl p-6 shadow-xl"
                    >
                      <h3 className="text-2xl font-bold text-white mb-6">
                        Active Sessions
                      </h3>

                      <div className="space-y-3">
                        {dashboardData.sessions.map((session) => (
                          <motion.div
                            key={session.session_id}
                            whileHover={{ scale: 1.02 }}
                            className="p-4 bg-gradient-to-r from-emerald-500/10 to-teal-500/10 border border-emerald-500/30 rounded-xl hover:border-emerald-500/50 transition-all duration-300"
                          >
                            <div className="flex items-center justify-between">
                              <div className="flex-1">
                                <div className="flex items-center gap-3 mb-2">
                                  <div className="w-3 h-3 bg-emerald-400 rounded-full animate-pulse" />
                                  <h4 className="text-white font-semibold">
                                    {session.session_code}
                                  </h4>
                                </div>
                                <p className="text-slate-400 text-sm">
                                  Started:{' '}
                                  {new Date(session.started_at).toLocaleTimeString()}
                                </p>
                              </div>
                              <motion.button
                                onClick={() =>
                                  navigate(`/live-attendance/${session.session_id}`)
                                }
                                whileHover={{ scale: 1.05 }}
                                whileTap={{ scale: 0.95 }}
                                className="bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white px-6 py-2 rounded-lg font-semibold transition-all duration-300"
                              >
                                View Session
                              </motion.button>
                            </div>
                          </motion.div>
                        ))}
                      </div>
                    </motion.div>
                  )}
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

export default TeacherDashboard;
