/**
 * Enhanced Login Page with Face Recognition
 * Supports both email/password and face recognition login
 */

import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { loginSuccess, loginFailure } from '../redux/slices/authSlice';
import { authService } from '../services/api';
import CameraAuth from '../components/CameraAuth';

function LoginPageWithFace() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showCamera, setShowCamera] = useState(false);
  const [loginMethod, setLoginMethod] = useState('email'); // 'email' or 'face'
  const cameraRef = useRef(null);

  // ============ EMAIL LOGIN ============
  const handleEmailLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const response = await authService.login({ email, password });
      const { access_token, user_id, role } = response.data;

      const userData = {
        id: user_id,
        email,
        role,
        login_method: 'email',
      };

      dispatch(loginSuccess({ user: userData, token: access_token }));

      // Redirect based on role
      if (role === 'admin') {
        navigate('/admin');
      } else if (role === 'teacher') {
        navigate('/teacher');
      } else {
        navigate('/student');
      }
    } catch (err) {
      const errorMsg = err.response?.data?.detail || 'Invalid email or password';
      setError(errorMsg);
      dispatch(loginFailure(errorMsg));
    } finally {
      setLoading(false);
    }
  };

  // ============ FACE RECOGNITION LOGIN ============
   const handleFaceLoginSuccess = async (imageData) => {
     try {
       // Send image to backend for face recognition
       const response = await authService.faceLogin(imageData);
       const { token, access_token, user_id, role, student_id, name, email } = response.data;

       // Use either token or access_token
       const authToken = token || access_token;

       const userData = {
         id: user_id,
         student_id,
         name,
         email,
         role,
         login_method: 'face_recognition',
       };

       // Store in Redux
       dispatch(loginSuccess({ user: userData, token: authToken }));

       // Store in localStorage for frontend
       localStorage.setItem('accessToken', authToken);
       localStorage.setItem('token', authToken);
       localStorage.setItem('user', JSON.stringify(userData));

       // Close camera
       setShowCamera(false);

       // Redirect based on role
       if (role === 'admin') {
         navigate('/admin/dashboard');
       } else if (role === 'teacher') {
         navigate('/teacher/dashboard');
       } else {
         navigate('/student/dashboard');
       }
       
       return response.data; // Return response for CameraAuth to handle
     } catch (err) {
       const errorMsg =
         err.response?.data?.detail || 'Face recognition failed. Please try again.';
       setError(errorMsg);
       dispatch(loginFailure(errorMsg));
       throw err; // Re-throw for CameraAuth to handle
     }
   };

  const handleFaceLoginError = (errorMsg) => {
    setError(errorMsg);
    dispatch(loginFailure(errorMsg));
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-600 to-blue-800 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="bg-white rounded-lg shadow-xl p-8">
          {/* Header */}
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-gray-800">
              Smart Attendance
            </h1>
            <p className="text-gray-600 mt-2">
              AI-Powered Face Recognition System
            </p>
          </div>

          {/* Error Message */}
          {error && (
            <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-6 text-sm">
              {error}
            </div>
          )}

          {/* Camera View */}
          {showCamera ? (
            <div>
              <CameraAuth
                onSuccess={handleFaceLoginSuccess}
                onError={handleFaceLoginError}
                loading={loading}
              />
              <button
                type="button"
                onClick={() => setShowCamera(false)}
                className="w-full mt-4 bg-gray-500 hover:bg-gray-600 text-white font-semibold py-2 px-4 rounded transition"
              >
                Cancel & Back
              </button>
            </div>
          ) : (
            <>
              {/* Login Method Tabs */}
              <div className="flex gap-2 mb-6">
                <button
                  onClick={() => setLoginMethod('email')}
                  className={`flex-1 py-2 px-4 rounded font-semibold transition ${
                    loginMethod === 'email'
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-200 text-gray-800 hover:bg-gray-300'
                  }`}
                >
                  Email Login
                </button>
                <button
                  onClick={() => setLoginMethod('face')}
                  className={`flex-1 py-2 px-4 rounded font-semibold transition ${
                    loginMethod === 'face'
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-200 text-gray-800 hover:bg-gray-300'
                  }`}
                >
                  Face Login
                </button>
              </div>

              {/* Email Login Form */}
              {loginMethod === 'email' && (
                <form onSubmit={handleEmailLogin} className="space-y-6">
                  {/* Email */}
                  <div>
                    <label className="block text-gray-700 font-semibold mb-2">
                      Email
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="your.email@university.edu"
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                      required
                    />
                  </div>

                  {/* Password */}
                  <div>
                    <label className="block text-gray-700 font-semibold mb-2">
                      Password
                    </label>
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                      required
                    />
                  </div>

                  {/* Remember & Forgot */}
                  <div className="flex justify-between items-center text-sm">
                    <label className="flex items-center">
                      <input type="checkbox" className="mr-2" />
                      <span className="text-gray-600">Remember me</span>
                    </label>
                    <a href="#" className="text-blue-600 hover:text-blue-800">
                      Forgot password?
                    </a>
                  </div>

                  {/* Login Button */}
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-lg transition disabled:opacity-50"
                  >
                    {loading ? 'Logging in...' : 'Login'}
                  </button>
                </form>
              )}

              {/* Face Login */}
              {loginMethod === 'face' && (
                <div className="space-y-4">
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                    <p className="text-gray-700 text-center">
                      Click the button below to start face recognition login.
                    </p>
                    <p className="text-gray-600 text-center text-sm mt-2">
                      Make sure you have a clear face image and good lighting.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowCamera(true)}
                    disabled={loading}
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-lg transition disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    <svg
                      className="w-5 h-5"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z"
                      />
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M15 13a3 3 0 11-6 0 3 3 0 016 0z"
                      />
                    </svg>
                    Start Camera
                  </button>
                </div>
              )}
            </>
          )}

          {/* Demo Credentials */}
          <div className="mt-8 p-4 bg-blue-50 rounded-lg border border-blue-200">
            <h3 className="font-semibold text-gray-800 mb-2 text-sm">
              Demo Credentials:
            </h3>
            <div className="text-xs text-gray-700 space-y-1">
              <p>
                <strong>Admin:</strong> admin@university.edu / admin123
              </p>
              <p>
                <strong>Teacher:</strong> teacher@university.edu / teacher123
              </p>
              <p>
                <strong>Student:</strong> student@university.edu / student123
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default LoginPageWithFace;
