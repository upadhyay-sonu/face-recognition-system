/**
 * Navigation Bar Component
 * Top navigation with user menu and links
 */

import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { logout } from '../redux/slices/authSlice';
import { notificationService } from '../services/api';

function Navbar() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const [showDropdown, setShowDropdown] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  const handleLogout = () => {
    dispatch(logout());
    navigate('/login');
  };

  const getRolePath = () => {
    if (!user) return '/';
    return `/${user.role}`;
  };

  const getDashboardLink = () => {
    if (user?.role === 'admin') return '/admin';
    if (user?.role === 'teacher') return '/teacher';
    if (user?.role === 'student') return '/student';
    return '/';
  };

  return (
    <nav className="bg-blue-600 text-white shadow-lg">
      <div className="container mx-auto px-4 py-4">
        <div className="flex justify-between items-center">
          {/* Logo */}
          <Link to={getDashboardLink()} className="text-2xl font-bold">
            Smart Attendance
          </Link>

          {/* Navigation Links */}
          <div className="hidden md:flex space-x-6">
            <Link to={getDashboardLink()} className="hover:text-blue-200">
              Dashboard
            </Link>
            {user?.role === 'teacher' && (
              <Link to="/teacher/sessions" className="hover:text-blue-200">
                Sessions
              </Link>
            )}
            {user?.role === 'student' && (
              <Link to="/student/attendance" className="hover:text-blue-200">
                Attendance
              </Link>
            )}
          </div>

          {/* User Menu */}
          <div className="flex items-center space-x-4 relative">
            {/* Notifications */}
            <div className="relative">
              <button className="text-xl hover:text-blue-200 relative">
                🔔
                {unreadCount > 0 && (
                  <span className="absolute top-0 right-0 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </button>
            </div>

            {/* User Dropdown */}
            <div className="relative">
              <button
                onClick={() => setShowDropdown(!showDropdown)}
                className="flex items-center space-x-2 hover:text-blue-200"
              >
                <span>👤</span>
                <span>{user?.first_name || 'User'}</span>
              </button>

              {showDropdown && (
                <div className="absolute right-0 mt-2 w-48 bg-white text-gray-800 rounded-lg shadow-lg py-2 z-50">
                  <div className="px-4 py-2 border-b">
                    <p className="font-semibold">{user?.email}</p>
                    <p className="text-sm text-gray-600 capitalize">
                      {user?.role}
                    </p>
                  </div>

                  <Link
                    to="/profile"
                    className="block px-4 py-2 hover:bg-gray-100"
                    onClick={() => setShowDropdown(false)}
                  >
                    Profile
                  </Link>

                  <button
                    onClick={handleLogout}
                    className="block w-full text-left px-4 py-2 hover:bg-gray-100 text-red-600"
                  >
                    Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
}

export default Navbar;
