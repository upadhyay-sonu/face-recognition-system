/**
 * Modern Admin Dashboard
 * System management with glassmorphic design
 */

import React, { useState, useEffect } from 'react';
import { Routes, Route, useNavigate, useLocation } from 'react-router-dom';
import { analyticsService } from '../../services/api';
import { motion } from 'framer-motion';
import {
  Users,
  BookOpen,
  BarChart3,
  Settings,
  LogOut,
  Menu,
  X,
  TrendingUp,
  Activity,
  Shield,
} from 'lucide-react';

function AdminDashboard() {
  const navigate = useNavigate();
  const location = useLocation();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(true);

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

  const navItems = [
    { icon: BarChart3, label: 'Dashboard', path: '/admin' },
    { icon: Users, label: 'Users', path: '/admin/users' },
    { icon: BookOpen, label: 'Courses', path: '/admin/courses' },
    { icon: Activity, label: 'Analytics', path: '/admin/analytics' },
    { icon: Settings, label: 'Settings', path: '/admin/settings' },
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
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl flex items-center justify-center">
              <Shield className="text-white" size={24} />
            </div>
            <div>
              <h2 className="text-white font-bold text-lg">AdminHub</h2>
              <p className="text-slate-400 text-xs">System Control</p>
            </div>
          </div>
          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden text-slate-400 hover:text-white"
          >
            <X size={20} />
          </button>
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
                      System Dashboard
                    </h1>
                    <p className="text-slate-400">
                      Overview and management of the attendance system
                    </p>
                  </motion.div>

                  {/* Stats Grid */}
                  <motion.div
                    variants={containerVariants}
                    initial="hidden"
                    animate="visible"
                    className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8"
                  >
                    {[
                      {
                        label: 'Total Users',
                        value: stats?.total_users || 0,
                        icon: Users,
                        gradient: 'from-blue-500 to-cyan-600',
                      },
                      {
                        label: 'Teachers',
                        value: stats?.total_teachers || 0,
                        icon: BookOpen,
                        gradient: 'from-emerald-500 to-teal-600',
                      },
                      {
                        label: 'Students',
                        value: stats?.total_students || 0,
                        icon: Users,
                        gradient: 'from-purple-500 to-pink-600',
                      },
                      {
                        label: 'Courses',
                        value: stats?.total_courses || 0,
                        icon: BookOpen,
                        gradient: 'from-orange-500 to-red-600',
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
                            <span>System Active</span>
                          </div>
                        </motion.div>
                      );
                    })}
                  </motion.div>

                  {/* Management Cards */}
                  <motion.div
                    variants={containerVariants}
                    initial="hidden"
                    animate="visible"
                    className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8"
                  >
                    {[
                      {
                        icon: Users,
                        title: 'User Management',
                        description: 'Create, edit, and manage system users',
                        path: '/admin/users',
                        color: 'from-blue-500 to-cyan-600',
                      },
                      {
                        icon: BookOpen,
                        title: 'Course Management',
                        description: 'Manage courses and enrollments',
                        path: '/admin/courses',
                        color: 'from-purple-500 to-pink-600',
                      },
                      {
                        icon: BarChart3,
                        title: 'Analytics & Reports',
                        description: 'View detailed system analytics',
                        path: '/admin/analytics',
                        color: 'from-emerald-500 to-teal-600',
                      },
                      {
                        icon: Settings,
                        title: 'System Settings',
                        description: 'Configure system preferences',
                        path: '/admin/settings',
                        color: 'from-orange-500 to-red-600',
                      },
                    ].map((card, index) => {
                      const Icon = card.icon;
                      return (
                        <motion.button
                          key={index}
                          onClick={() => navigate(card.path)}
                          variants={itemVariants}
                          whileHover={{ scale: 1.02, y: -5 }}
                          className="text-left bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl p-6 shadow-xl hover:shadow-2xl transition-all duration-300 hover:border-indigo-500/50"
                        >
                          <div className="flex items-start justify-between mb-4">
                            <div>
                              <h3 className="text-white font-bold text-lg mb-2">
                                {card.title}
                              </h3>
                              <p className="text-slate-400 text-sm">
                                {card.description}
                              </p>
                            </div>
                            <div
                              className={`bg-gradient-to-br ${card.color} p-3 rounded-xl flex-shrink-0`}
                            >
                              <Icon className="text-white" size={24} />
                            </div>
                          </div>
                          <div className="flex items-center gap-2 text-indigo-400 text-sm pt-4 border-t border-white/10">
                            <TrendingUp size={16} />
                            <span>Manage</span>
                          </div>
                        </motion.button>
                      );
                    })}
                  </motion.div>

                  {/* Today's Activity */}
                  <motion.div
                    variants={itemVariants}
                    className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl p-6 shadow-xl"
                  >
                    <h3 className="text-white font-bold text-lg mb-6 flex items-center gap-2">
                      <Activity className="text-cyan-400" size={24} />
                      Today's Activity
                    </h3>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                      {[
                        {
                          label: 'Active Sessions',
                          value: stats?.today_sessions || 0,
                          color: 'from-blue-500 to-cyan-600',
                        },
                        {
                          label: 'Attendance Marked',
                          value: stats?.today_marked_attendance || 0,
                          color: 'from-emerald-500 to-teal-600',
                        },
                        {
                          label: 'New Registrations',
                          value: stats?.today_registrations || 0,
                          color: 'from-purple-500 to-pink-600',
                        },
                      ].map((activity, index) => (
                        <motion.div
                          key={index}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: index * 0.1 }}
                          className={`bg-gradient-to-br ${activity.color} bg-opacity-10 border border-white/10 rounded-xl p-4`}
                        >
                          <p className="text-slate-400 text-sm font-medium mb-2">
                            {activity.label}
                          </p>
                          <p className="text-3xl font-bold text-white">
                            {activity.value}
                          </p>
                        </motion.div>
                      ))}
                    </div>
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

export default AdminDashboard;
