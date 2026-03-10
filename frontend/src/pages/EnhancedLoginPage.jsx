import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { loginSuccess } from '../redux/slices/authSlice';
import { authService } from '../services/api';
import CameraLogin from '../components/CameraLogin';

export default function EnhancedLoginPage() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [loginMethod, setLoginMethod] = useState('email');
  const [showCamera, setShowCamera] = useState(false);
  const [faceLoading, setFaceLoading] = useState(false);

  // Email Login
  const handleEmailLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const response = await authService.login({ email, password });
      const { access_token, user_id, role } = response.data;

      dispatch(loginSuccess({
        user: {
          id: user_id,
          email,
          role,
          login_method: 'email'
        },
        token: access_token
      }));

      if (role === 'teacher') {
        navigate('/teacher/dashboard');
      } else {
        navigate('/student/dashboard');
      }
    } catch (err) {
      setError(err.response?.data?.detail || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  // Face Login Success
  const handleFaceLoginSuccess = async (imageData) => {
    setFaceLoading(true);
    setError('');

    try {
      const response = await authService.faceLogin(imageData);
      const { 
        access_token, 
        token, 
        user_id, 
        student_id, 
        name,
        role,
        login_method,
        message
      } = response.data;

      // Use access_token from auth endpoint
      const authToken = access_token || token;
      const finalUserId = user_id || student_id;

      // Store token and user data in localStorage
      localStorage.setItem('accessToken', authToken);
      localStorage.setItem('token', authToken);
      localStorage.setItem('user', JSON.stringify({
        id: finalUserId,
        student_id: student_id,
        name: name || `User ${finalUserId}`,
        role: role || 'student',
        email: '',
        login_method: 'face'
      }));

      // Dispatch to Redux
      dispatch(loginSuccess({
        user: {
          id: finalUserId,
          student_id: student_id,
          name: name || `User ${finalUserId}`,
          role: role || 'student',
          login_method: 'face'
        },
        token: authToken
      }));

      // Show success message briefly then navigate
      setTimeout(() => {
        navigate('/student/dashboard');
      }, 1500);
    } catch (err) {
      setError(err.response?.data?.detail || 'Face recognition failed');
      setShowCamera(false);
    } finally {
      setFaceLoading(false);
    }
  };

  const handleFaceError = (errorMsg) => {
    setError(errorMsg);
    setShowCamera(false);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-600 to-blue-900 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Card */}
        <div className="bg-white rounded-2xl shadow-2xl p-8">
          {/* Header */}
          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold text-gray-900 mb-2">
              🎓 Attendance
            </h1>
            <p className="text-gray-600">
              Smart Face Recognition System
            </p>
          </div>

          {/* Error Message */}
          {error && (
            <div className="mb-6 p-4 bg-red-100 border border-red-400 text-red-700 rounded-lg text-sm">
              {error}
            </div>
          )}

          {/* Success Message */}
          {faceLoading && (
            <div className="mb-6 p-4 bg-green-100 border border-green-400 text-green-700 rounded-lg text-sm animate-pulse">
              ✓ Face recognized! Logging in...
            </div>
          )}

          {/* Login Method Tabs */}
          {!showCamera && (
            <div className="flex gap-3 mb-8">
              <button
                onClick={() => setLoginMethod('email')}
                className={`flex-1 py-3 px-4 rounded-lg font-semibold transition-all ${
                  loginMethod === 'email'
                    ? 'bg-blue-600 text-white shadow-lg'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                📧 Email
              </button>
              <button
                onClick={() => setLoginMethod('face')}
                className={`flex-1 py-3 px-4 rounded-lg font-semibold transition-all ${
                  loginMethod === 'face'
                    ? 'bg-blue-600 text-white shadow-lg'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                📷 Face
              </button>
            </div>
          )}

          {/* Camera View */}
          {showCamera ? (
            <div>
              <CameraLogin
                onSuccess={handleFaceLoginSuccess}
                onError={handleFaceError}
                loading={faceLoading}
              />
              <button
                onClick={() => setShowCamera(false)}
                className="w-full mt-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600 font-semibold transition"
              >
                ✕ Cancel
              </button>
            </div>
          ) : (
            <>
              {/* Email Login Form */}
              {loginMethod === 'email' && (
                <form onSubmit={handleEmailLogin} className="space-y-5">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Email
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="your.email@university.edu"
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Password
                    </label>
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      required
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full bg-blue-600 text-white font-bold py-3 rounded-lg hover:bg-blue-700 transition disabled:opacity-50"
                  >
                    {loading ? '🔄 Logging in...' : '🔓 Login'}
                  </button>
                </form>
              )}

              {/* Face Login Section */}
              {loginMethod === 'face' && (
                <div className="space-y-5">
                  <div className="bg-blue-50 border-l-4 border-blue-500 p-4 rounded">
                    <p className="text-gray-800 font-medium">📷 Face Recognition Login</p>
                    <p className="text-gray-600 text-sm mt-2">
                      Click the button below to start face recognition login. Make sure you have good lighting.
                    </p>
                  </div>

                  <button
                    onClick={() => setShowCamera(true)}
                    disabled={loading}
                    className="w-full bg-gradient-to-r from-blue-600 to-blue-700 text-white font-bold py-3 rounded-lg hover:shadow-lg transition disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    📷 Start Camera
                  </button>
                </div>
              )}
            </>
          )}

          {/* Footer */}
          <div className="mt-8 pt-6 border-t border-gray-200">
            <p className="text-center text-gray-600 text-sm">
              Demo: admin@university.edu / admin123
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
