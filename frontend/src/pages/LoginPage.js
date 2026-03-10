/**
 * Modern Login Page Component
 * Split screen design with glassmorphism and animations
 */

import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { loginSuccess, loginFailure } from '../redux/slices/authSlice';
import { authService } from '../services/api';
import { motion } from 'framer-motion';
import { Mail, Lock, Eye, EyeOff, Fingerprint, ArrowRight } from 'lucide-react';

function LoginPage() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loginMethod, setLoginMethod] = useState('email');

  const handleLogin = async (e) => {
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
        first_name: email.split('@')[0],
        last_name: '',
      };

      dispatch(
        loginSuccess({
          user: userData,
          token: access_token,
        })
      );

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

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.2,
        delayChildren: 0.3,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.8, ease: 'easeOut' },
    },
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-black flex items-center justify-center p-4 overflow-hidden">
      {/* Animated background elements */}
      <div className="absolute inset-0 overflow-hidden">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.3 }}
          transition={{ duration: 2 }}
          className="absolute top-20 left-10 w-72 h-72 bg-purple-600 rounded-full mix-blend-multiply filter blur-3xl"
        />
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.2 }}
          transition={{ duration: 3, delay: 0.5 }}
          className="absolute top-40 right-10 w-72 h-72 bg-blue-600 rounded-full mix-blend-multiply filter blur-3xl"
        />
      </div>

      <div className="relative w-full max-w-5xl">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
          {/* Left Side - Branding */}
          <motion.div
            initial={{ opacity: 0, x: -50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8 }}
            className="hidden lg:flex flex-col justify-center"
          >
            <motion.div
              variants={containerVariants}
              initial="hidden"
              animate="visible"
            >
              <motion.div variants={itemVariants} className="mb-8">
                <div className="w-16 h-16 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-2xl flex items-center justify-center mb-6">
                  <Fingerprint className="text-white" size={32} />
                </div>
                <h1 className="text-5xl font-bold text-white mb-4">
                  Biometric Attendance
                </h1>
                <p className="text-xl text-slate-300 mb-8">
                  Advanced face recognition system for modern educational institutions
                </p>
              </motion.div>

              <motion.div variants={itemVariants} className="space-y-6">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl flex items-center justify-center flex-shrink-0">
                    <span className="text-white font-bold">⚡</span>
                  </div>
                  <div>
                    <h3 className="text-white font-semibold mb-1">Instant Recognition</h3>
                    <p className="text-slate-400">AI-powered face detection in milliseconds</p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-pink-600 rounded-xl flex items-center justify-center flex-shrink-0">
                    <span className="text-white font-bold">🔒</span>
                  </div>
                  <div>
                    <h3 className="text-white font-semibold mb-1">Secure & Private</h3>
                    <p className="text-slate-400">Enterprise-grade encryption for all data</p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-cyan-600 rounded-xl flex items-center justify-center flex-shrink-0">
                    <span className="text-white font-bold">📊</span>
                  </div>
                  <div>
                    <h3 className="text-white font-semibold mb-1">Real-time Analytics</h3>
                    <p className="text-slate-400">Comprehensive attendance insights</p>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          </motion.div>

          {/* Right Side - Login Card */}
          <motion.div
            initial={{ opacity: 0, x: 50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8 }}
          >
            <motion.div
              className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-3xl p-8 shadow-2xl"
              whileHover={{ boxShadow: '0 25px 50px rgba(79, 70, 229, 0.15)' }}
            >
              {/* Header */}
              <motion.div
                variants={containerVariants}
                initial="hidden"
                animate="visible"
                className="mb-8"
              >
                <motion.h2 variants={itemVariants} className="text-3xl font-bold text-white mb-2">
                  Welcome Back
                </motion.h2>
                <motion.p variants={itemVariants} className="text-slate-300">
                  Sign in to your account
                </motion.p>
              </motion.div>

              {/* Error Message */}
              {error && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-red-500/20 border border-red-500/50 text-red-200 px-4 py-3 rounded-xl mb-6 text-sm backdrop-blur"
                >
                  {error}
                </motion.div>
              )}

              {/* Login Method Tabs */}
              <motion.div
                variants={itemVariants}
                className="flex gap-2 mb-8 bg-white/5 p-1 rounded-xl border border-white/10"
              >
                <button
                  onClick={() => setLoginMethod('email')}
                  className={`flex-1 py-2 px-4 rounded-lg font-medium transition-all duration-300 flex items-center justify-center gap-2 ${
                    loginMethod === 'email'
                      ? 'bg-gradient-to-r from-indigo-500 to-purple-600 text-white shadow-lg'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Mail size={18} />
                  Email
                </button>
                <button
                  onClick={() => setLoginMethod('face')}
                  className={`flex-1 py-2 px-4 rounded-lg font-medium transition-all duration-300 flex items-center justify-center gap-2 ${
                    loginMethod === 'face'
                      ? 'bg-gradient-to-r from-indigo-500 to-purple-600 text-white shadow-lg'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Fingerprint size={18} />
                  Face
                </button>
              </motion.div>

              {/* Email Login Form */}
              {loginMethod === 'email' && (
                <motion.form
                  onSubmit={handleLogin}
                  className="space-y-6"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.4 }}
                >
                  {/* Email Input */}
                  <motion.div variants={itemVariants}>
                    <label className="block text-white font-medium mb-3">Email Address</label>
                    <motion.div
                      whileFocus={{ scale: 1.02 }}
                      className="relative"
                    >
                      <Mail className="absolute left-4 top-3.5 text-slate-400" size={20} />
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="your.email@university.edu"
                        className="w-full pl-12 pr-4 py-3 bg-white/10 border border-white/20 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-white placeholder-slate-400 transition-all duration-300 backdrop-blur"
                        required
                      />
                    </motion.div>
                  </motion.div>

                  {/* Password Input */}
                  <motion.div variants={itemVariants}>
                    <label className="block text-white font-medium mb-3">Password</label>
                    <motion.div
                      whileFocus={{ scale: 1.02 }}
                      className="relative"
                    >
                      <Lock className="absolute left-4 top-3.5 text-slate-400" size={20} />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Enter your password"
                        className="w-full pl-12 pr-12 py-3 bg-white/10 border border-white/20 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-white placeholder-slate-400 transition-all duration-300 backdrop-blur"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-4 top-3.5 text-slate-400 hover:text-white transition-colors"
                      >
                        {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                      </button>
                    </motion.div>
                  </motion.div>

                  {/* Login Button */}
                  <motion.button
                    type="submit"
                    disabled={loading}
                    variants={itemVariants}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    className="w-full bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white font-semibold py-3 rounded-xl transition-all duration-300 disabled:opacity-50 flex items-center justify-center gap-2 group shadow-lg"
                  >
                    {loading ? (
                      <>
                        <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent"></div>
                        Signing in...
                      </>
                    ) : (
                      <>
                        Sign In
                        <ArrowRight size={20} className="group-hover:translate-x-1 transition-transform" />
                      </>
                    )}
                  </motion.button>
                </motion.form>
              )}

              {/* Face Login */}
              {loginMethod === 'face' && (
                <motion.div
                  className="space-y-6"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.4 }}
                >
                  <motion.button
                    onClick={() => navigate('/face-attendance')}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    className="w-full bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white font-semibold py-4 rounded-xl transition-all duration-300 flex items-center justify-center gap-3 shadow-lg group"
                  >
                    <Fingerprint size={24} />
                    <span>Start Face Recognition</span>
                    <ArrowRight size={20} className="group-hover:translate-x-1 transition-transform" />
                  </motion.button>

                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2 }}
                    className="bg-blue-500/20 border border-blue-500/50 rounded-xl p-4 backdrop-blur"
                  >
                    <p className="text-sm text-blue-200">
                      Position your face clearly in front of the camera for automatic recognition
                    </p>
                  </motion.div>
                </motion.div>
              )}

              {/* Divider */}
              <motion.div
                variants={itemVariants}
                className="my-8 flex items-center gap-4"
              >
                <div className="flex-1 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent" />
                <span className="text-slate-400 text-sm">Or</span>
                <div className="flex-1 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent" />
              </motion.div>

              {/* Register Link */}
              <motion.div
                variants={itemVariants}
                className="space-y-4"
              >
                <button
                  onClick={() => navigate('/register-user')}
                  className="w-full bg-white/10 hover:bg-white/20 border border-white/20 text-white font-semibold py-3 rounded-xl transition-all duration-300 backdrop-blur"
                >
                  New to platform? Register here
                </button>
              </motion.div>

              {/* Demo Credentials */}
              <motion.div
                variants={itemVariants}
                className="mt-8 pt-8 border-t border-white/10"
              >
                <p className="text-slate-400 text-xs font-medium mb-4 uppercase tracking-wider">Demo Credentials</p>
                <div className="space-y-2 text-xs text-slate-400">
                  <p><span className="text-slate-300">Admin:</span> admin@university.edu / admin123</p>
                  <p><span className="text-slate-300">Teacher:</span> teacher@university.edu / teacher123</p>
                  <p><span className="text-slate-300">Student:</span> student@university.edu / student123</p>
                </div>
              </motion.div>
            </motion.div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}

export default LoginPage;
