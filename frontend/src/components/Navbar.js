/**
 * Modern Navigation Bar Component
 * Minimal, glassmorphic navbar with smooth animations
 */

import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { logout } from '../redux/slices/authSlice';
import { motion, AnimatePresence } from 'framer-motion';
import { LogOut, ChevronDown, Fingerprint, User, Settings } from 'lucide-react';

function Navbar() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const [showDropdown, setShowDropdown] = useState(false);

  const handleLogout = () => {
    dispatch(logout());
    localStorage.removeItem('accessToken');
    navigate('/login');
  };

  const getDashboardLink = () => {
    if (user?.role === 'admin') return '/admin';
    if (user?.role === 'teacher') return '/teacher';
    if (user?.role === 'student') return '/student';
    return '/';
  };

  const dropdownVariants = {
    hidden: { opacity: 0, y: -10, scale: 0.95 },
    visible: {
      opacity: 1,
      y: 0,
      scale: 1,
      transition: { duration: 0.2, ease: 'easeOut' },
    },
    exit: {
      opacity: 0,
      y: -10,
      scale: 0.95,
      transition: { duration: 0.15 },
    },
  };

  const navItemVariants = {
    hidden: { opacity: 0, y: -5 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.3, ease: 'easeOut' },
    },
  };

  return (
    <motion.nav
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6 }}
      className="sticky top-0 z-50 bg-white/10 backdrop-blur-xl border-b border-white/20 shadow-lg"
    >
      <div className="px-6 py-4 max-w-7xl mx-auto">
        <div className="flex justify-between items-center">
          {/* Logo */}
          <motion.button
            onClick={() => navigate(getDashboardLink())}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className="flex items-center gap-3"
          >
            <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl flex items-center justify-center">
              <Fingerprint className="text-white" size={24} />
            </div>
            <div className="hidden sm:block">
              <h1 className="text-white font-bold text-lg">BiometricHub</h1>
              <p className="text-slate-400 text-xs">Smart Attendance System</p>
            </div>
          </motion.button>

          {/* Right Section */}
          <div className="flex items-center gap-6">
            {/* Navigation Links - Desktop */}
            <motion.div variants={navItemVariants} className="hidden md:flex items-center gap-4">
              {user?.role === 'teacher' && (
                <Link
                  to="/teacher"
                  className="text-slate-300 hover:text-white transition-colors font-medium"
                >
                  Classes
                </Link>
              )}
              {user?.role === 'student' && (
                <Link
                  to="/student"
                  className="text-slate-300 hover:text-white transition-colors font-medium"
                >
                  My Courses
                </Link>
              )}
            </motion.div>

            {/* User Menu */}
            <motion.div variants={navItemVariants} className="relative">
              <motion.button
                onClick={() => setShowDropdown(!showDropdown)}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="flex items-center gap-3 px-4 py-2 rounded-lg hover:bg-white/10 transition-all duration-300"
              >
                <div className="w-8 h-8 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-lg flex items-center justify-center">
                  <User className="text-white" size={18} />
                </div>
                <div className="hidden sm:flex flex-col items-start">
                  <p className="text-white text-sm font-semibold">
                    {user?.first_name || 'User'}
                  </p>
                  <p className="text-slate-400 text-xs capitalize">{user?.role}</p>
                </div>
                <motion.div
                  animate={{ rotate: showDropdown ? 180 : 0 }}
                  transition={{ duration: 0.2 }}
                >
                  <ChevronDown className="text-slate-400 hidden sm:block" size={18} />
                </motion.div>
              </motion.button>

              {/* Dropdown Menu */}
              <AnimatePresence>
                {showDropdown && (
                  <motion.div
                    variants={dropdownVariants}
                    initial="hidden"
                    animate="visible"
                    exit="exit"
                    className="absolute right-0 mt-3 w-56 bg-gradient-to-br from-slate-900 to-slate-950 border border-white/20 rounded-2xl shadow-2xl backdrop-blur-xl overflow-hidden"
                  >
                    {/* User Info */}
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: 0.1 }}
                      className="px-4 py-4 border-b border-white/10"
                    >
                      <p className="text-white font-semibold text-sm">{user?.email}</p>
                      <p className="text-slate-400 text-xs mt-1 capitalize">{user?.role}</p>
                    </motion.div>

                    {/* Menu Items */}
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: 0.15 }}
                      className="py-2"
                    >
                      <Link
                        to="/profile"
                        onClick={() => setShowDropdown(false)}
                        className="flex items-center gap-3 px-4 py-3 text-slate-300 hover:text-white hover:bg-white/10 transition-all duration-300"
                      >
                        <User size={18} />
                        <span className="text-sm font-medium">Profile</span>
                      </Link>

                      <Link
                        to="/settings"
                        onClick={() => setShowDropdown(false)}
                        className="flex items-center gap-3 px-4 py-3 text-slate-300 hover:text-white hover:bg-white/10 transition-all duration-300"
                      >
                        <Settings size={18} />
                        <span className="text-sm font-medium">Settings</span>
                      </Link>
                    </motion.div>

                    {/* Logout */}
                    <motion.button
                      onClick={handleLogout}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: 0.2 }}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      className="w-full flex items-center gap-3 px-4 py-3 border-t border-white/10 text-red-400 hover:text-red-300 hover:bg-red-500/10 transition-all duration-300 font-medium"
                    >
                      <LogOut size={18} />
                      <span className="text-sm">Logout</span>
                    </motion.button>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          </div>
        </div>
      </div>
    </motion.nav>
  );
}

export default Navbar;
