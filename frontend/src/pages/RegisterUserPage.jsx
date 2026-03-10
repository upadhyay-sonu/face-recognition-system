/**
 * Modern Registration Page
 * User information + biometric capture with glassmorphism UI
 */

import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { User, Mail, Fingerprint, Camera, X, Check, ArrowLeft } from 'lucide-react';

function RegisterUserPage() {
  const navigate = useNavigate();
  const videoRef = useRef(null);
  const canvasRef = useRef(null);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [studentId, setStudentId] = useState('');
  const [cameraActive, setCameraActive] = useState(false);
  const [capturedImages, setCapturedImages] = useState([]);
  const [registering, setRegistering] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [stream, setStream] = useState(null);

  const startCamera = async () => {
    try {
      setError('');
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      });

      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
        setStream(mediaStream);
        setCameraActive(true);
      }
    } catch (err) {
      setError('Camera access denied. Please allow camera permission.');
    }
  };

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
      setStream(null);
    }
    setCameraActive(false);
  };

  const captureFrame = () => {
    if (!videoRef.current || !canvasRef.current) return;
    if (capturedImages.length >= 10) {
      setError('Maximum 10 images captured');
      return;
    }

    try {
      const canvas = canvasRef.current;
      const context = canvas.getContext('2d');
      canvas.width = videoRef.current.videoWidth;
      canvas.height = videoRef.current.videoHeight;
      context.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);

      const imageData = canvas.toDataURL('image/jpeg', 0.95);
      setCapturedImages((prev) => [...prev, imageData]);
      setError('');
    } catch (err) {
      setError('Failed to capture image');
    }
  };

  const removeImage = (index) => {
    setCapturedImages((prev) => prev.filter((_, i) => i !== index));
  };

  const handleRegister = async (e) => {
    e.preventDefault();

    if (!name.trim() || !email.trim() || !studentId.trim()) {
      setError('Please fill all fields');
      return;
    }

    if (capturedImages.length < 10) {
      setError(`Need 10 images. Captured: ${capturedImages.length}`);
      return;
    }

    setRegistering(true);
    setError('');

    try {
      const response = await fetch('http://localhost:8000/api/auth/register-user', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          email,
          student_id: studentId,
          images: capturedImages,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.detail || 'Registration failed');
        setRegistering(false);
        return;
      }

      stopCamera();
      setSuccess('User Registered Successfully');
      setTimeout(() => {
        navigate('/login');
      }, 2000);
    } catch (err) {
      setError('Registration error: ' + err.message);
      setRegistering(false);
    }
  };

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
        delayChildren: 0.2,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.6, ease: 'easeOut' },
    },
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-black p-4 pt-20">
      {/* Animated background */}
      <div className="absolute inset-0 overflow-hidden">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.3 }}
          transition={{ duration: 2 }}
          className="absolute top-0 right-0 w-96 h-96 bg-purple-600 rounded-full mix-blend-multiply filter blur-3xl"
        />
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.2 }}
          transition={{ duration: 3, delay: 0.5 }}
          className="absolute bottom-0 left-0 w-96 h-96 bg-blue-600 rounded-full mix-blend-multiply filter blur-3xl"
        />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="relative max-w-3xl mx-auto"
      >
        {/* Header */}
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="mb-8"
        >
          <motion.button
            onClick={() => navigate('/login')}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className="mb-6 flex items-center gap-2 text-slate-300 hover:text-white transition-colors"
          >
            <ArrowLeft size={20} />
            Back to Login
          </motion.button>

          <motion.div variants={itemVariants}>
            <h1 className="text-4xl font-bold text-white mb-3">
              Join Our Community
            </h1>
            <p className="text-xl text-slate-300">
              Register your biometric profile for seamless attendance tracking
            </p>
          </motion.div>
        </motion.div>

        {/* Main Card */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-3xl p-8 shadow-2xl"
        >
          {/* Error Message */}
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-red-500/20 border border-red-500/50 text-red-200 px-4 py-3 rounded-xl mb-6 text-sm backdrop-blur flex items-center gap-2"
            >
              <X size={18} />
              {error}
            </motion.div>
          )}

          {/* Success Message */}
          {success && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-green-500/20 border border-green-500/50 text-green-200 px-4 py-3 rounded-xl mb-6 text-sm backdrop-blur flex items-center justify-center gap-2 font-semibold"
            >
              <Check size={18} />
              {success}
            </motion.div>
          )}

          <form onSubmit={handleRegister} className="space-y-8">
            {/* Form Section */}
            <motion.div
              variants={containerVariants}
              initial="hidden"
              animate="visible"
              className="space-y-6"
            >
              {/* Full Name */}
              <motion.div variants={itemVariants}>
                <label className="block text-white font-medium mb-3">Full Name</label>
                <motion.div
                  whileFocus={{ scale: 1.02 }}
                  className="relative"
                >
                  <User className="absolute left-4 top-3.5 text-slate-400" size={20} />
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="John Doe"
                    className="w-full pl-12 pr-4 py-3 bg-white/10 border border-white/20 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-white placeholder-slate-400 transition-all duration-300 backdrop-blur"
                    disabled={cameraActive || registering}
                    required
                  />
                </motion.div>
              </motion.div>

              {/* Email */}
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
                    placeholder="john@university.edu"
                    className="w-full pl-12 pr-4 py-3 bg-white/10 border border-white/20 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-white placeholder-slate-400 transition-all duration-300 backdrop-blur"
                    disabled={cameraActive || registering}
                    required
                  />
                </motion.div>
              </motion.div>

              {/* Student ID */}
              <motion.div variants={itemVariants}>
                <label className="block text-white font-medium mb-3">Student ID</label>
                <motion.div
                  whileFocus={{ scale: 1.02 }}
                  className="relative"
                >
                  <Fingerprint className="absolute left-4 top-3.5 text-slate-400" size={20} />
                  <input
                    type="text"
                    value={studentId}
                    onChange={(e) => setStudentId(e.target.value)}
                    placeholder="STU-2024-001"
                    className="w-full pl-12 pr-4 py-3 bg-white/10 border border-white/20 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-white placeholder-slate-400 transition-all duration-300 backdrop-blur"
                    disabled={cameraActive || registering}
                    required
                  />
                </motion.div>
              </motion.div>
            </motion.div>

            {/* Camera Section */}
            <motion.div
              variants={itemVariants}
              className="border border-indigo-500/30 rounded-2xl p-6 bg-gradient-to-br from-indigo-500/10 to-purple-500/10 backdrop-blur"
            >
              <div className="flex items-center gap-3 mb-4">
                <Camera className="text-indigo-400" size={24} />
                <label className="text-white font-semibold">
                  Capture Face Images (10 Required)
                </label>
              </div>

              {!cameraActive ? (
                <motion.button
                  type="button"
                  onClick={startCamera}
                  disabled={registering}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className="w-full bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white font-semibold py-4 rounded-xl transition-all duration-300 disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  <Camera size={20} />
                  Start Camera
                </motion.button>
              ) : (
                <div className="space-y-4">
                  {/* Video Preview with Scan Line */}
                  <motion.div
                    className="relative bg-black rounded-2xl overflow-hidden aspect-video flex items-center justify-center"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                  >
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      className="w-full h-full object-cover"
                    />

                    {/* Scan Line Animation */}
                    <motion.div
                      animate={{ top: ['0%', '100%'] }}
                      transition={{ duration: 1.5, repeat: Infinity }}
                      className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-b from-cyan-400 to-transparent"
                    />

                    {/* Scan Frame */}
                    <div className="absolute inset-0 rounded-2xl border-2 border-cyan-500/50 pointer-events-none" />

                    {/* Image Counter */}
                    <motion.div
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="absolute top-4 right-4 bg-gradient-to-r from-indigo-600 to-purple-600 text-white px-4 py-2 rounded-lg font-semibold text-sm shadow-lg backdrop-blur"
                    >
                      {capturedImages.length}/10
                    </motion.div>
                  </motion.div>

                  {/* Capture Button */}
                  <motion.button
                    type="button"
                    onClick={captureFrame}
                    disabled={capturedImages.length >= 10}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    className="w-full bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white font-semibold py-3 rounded-xl transition-all duration-300 disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    <Camera size={20} />
                    Capture Face ({capturedImages.length}/10)
                  </motion.button>

                  {/* Stop Camera Button */}
                  <motion.button
                    type="button"
                    onClick={stopCamera}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    className="w-full bg-white/10 hover:bg-white/20 border border-white/20 text-white font-semibold py-3 rounded-xl transition-all duration-300 backdrop-blur"
                  >
                    Stop Camera
                  </motion.button>

                  {/* Captured Images Preview */}
                  {capturedImages.length > 0 && (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="pt-4"
                    >
                      <p className="text-slate-300 text-sm mb-3">Captured: {capturedImages.length} images</p>
                      <div className="grid grid-cols-5 gap-2 max-h-24 overflow-y-auto">
                        {capturedImages.map((img, idx) => (
                          <motion.div
                            key={idx}
                            whileHover={{ scale: 1.05 }}
                            className="relative group"
                          >
                            <div className="w-full h-20 rounded-lg border border-white/20 overflow-hidden bg-black">
                              <img src={img} alt={`Capture ${idx + 1}`} className="w-full h-full object-cover" />
                            </div>
                            <motion.button
                              type="button"
                              onClick={() => removeImage(idx)}
                              whileHover={{ scale: 1.1 }}
                              className="absolute -top-2 -right-2 bg-red-600 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                            >
                              <X size={14} />
                            </motion.button>
                          </motion.div>
                        ))}
                      </div>
                    </motion.div>
                  )}
                </div>
              )}
            </motion.div>

            {/* Hidden Canvas */}
            <canvas ref={canvasRef} style={{ display: 'none' }} />

            {/* Action Buttons */}
            <motion.div
              variants={containerVariants}
              initial="hidden"
              animate="visible"
              className="grid grid-cols-2 gap-4 pt-4"
            >
              <motion.button
                type="submit"
                disabled={registering || capturedImages.length < 10}
                variants={itemVariants}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white font-semibold py-3 rounded-xl transition-all duration-300 disabled:opacity-50 flex items-center justify-center gap-2 col-span-2"
              >
                {registering ? (
                  <>
                    <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent" />
                    Registering...
                  </>
                ) : (
                  <>
                    <Check size={20} />
                    Complete Registration
                  </>
                )}
              </motion.button>
            </motion.div>
          </form>
        </motion.div>
      </motion.div>
    </div>
  );
}

export default RegisterUserPage;
