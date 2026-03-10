/**
 * Modern Face Attendance Page
 * Futuristic scanner interface for marking attendance
 */

import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { loginSuccess } from '../redux/slices/authSlice';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, CheckCircle, AlertCircle, Loader, Fingerprint } from 'lucide-react';

function FaceAttendancePage() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const videoRef = useRef(null);
  const canvasRef = useRef(null);

  const [cameraActive, setCameraActive] = useState(false);
  const [recognizing, setRecognizing] = useState(false);
  const [recognized, setRecognized] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [stream, setStream] = useState(null);
  const [captureCount, setCaptureCount] = useState(0);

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
      setError('Camera access denied. Please enable camera permissions.');
    }
  };

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
      setStream(null);
    }
    setCameraActive(false);
  };

  const captureAndRecognize = async () => {
    if (!videoRef.current || !canvasRef.current) return;

    try {
      const canvas = canvasRef.current;
      const context = canvas.getContext('2d');
      canvas.width = videoRef.current.videoWidth;
      canvas.height = videoRef.current.videoHeight;
      context.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);

      const imageData = canvas.toDataURL('image/jpeg', 0.95);
      setCaptureCount((prev) => prev + 1);

      const response = await fetch('http://localhost:8000/api/auth/face-attendance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image: imageData }),
      });

      const data = await response.json();

      if (response.ok && data.recognized) {
        setSuccess(data.message || 'Attendance marked successfully');
        setRecognized(data);

        dispatch(loginSuccess({
          user: {
            id: data.student_id,
            name: data.name,
            email: data.email,
            student_id: data.student_id,
            role: 'student',
          },
          token: data.token || 'attendance_token',
        }));

        stopCamera();

        setTimeout(() => {
          navigate('/student-dashboard');
        }, 3000);
      }
    } catch (err) {
      console.log('Capture attempt:', err.message);
    }
  };

  useEffect(() => {
    if (!cameraActive || recognizing || recognized) return;

    const interval = setInterval(() => {
      captureAndRecognize();
    }, 2000);

    return () => clearInterval(interval);
  }, [cameraActive, recognizing, recognized]);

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
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-black p-6 pt-20">
      {/* Animated Background */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <motion.div
          animate={{
            opacity: [0.2, 0.3, 0.2],
          }}
          transition={{ duration: 4, repeat: Infinity }}
          className="absolute top-0 right-0 w-96 h-96 bg-cyan-500 rounded-full mix-blend-multiply filter blur-3xl"
        />
        <motion.div
          animate={{
            opacity: [0.2, 0.3, 0.2],
          }}
          transition={{ duration: 4, repeat: Infinity, delay: 1 }}
          className="absolute bottom-0 left-0 w-96 h-96 bg-purple-500 rounded-full mix-blend-multiply filter blur-3xl"
        />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="relative max-w-2xl mx-auto"
      >
        {/* Back Button */}
        <motion.button
          onClick={() => navigate('/login')}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          className="mb-8 flex items-center gap-2 text-slate-300 hover:text-white transition-colors"
        >
          <ArrowLeft size={20} />
          Back to Login
        </motion.button>

        {/* Main Card */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6 }}
          className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-3xl p-8 shadow-2xl"
        >
          {/* Header */}
          <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            className="text-center mb-10"
          >
            <motion.div variants={itemVariants} className="mb-4">
              <div className="w-16 h-16 bg-gradient-to-br from-cyan-500 to-blue-600 rounded-2xl flex items-center justify-center mx-auto">
                <Fingerprint className="text-white" size={32} />
              </div>
            </motion.div>

            <motion.h1 variants={itemVariants} className="text-4xl font-bold text-white mb-3">
              Mark Attendance
            </motion.h1>
            <motion.p variants={itemVariants} className="text-slate-300 text-lg">
              Face Recognition Biometric Scanner
            </motion.p>
          </motion.div>

          {/* Error Message */}
          <AnimatePresence>
            {error && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="mb-6 bg-red-500/20 border border-red-500/50 text-red-200 px-4 py-3 rounded-xl backdrop-blur flex items-center gap-3"
              >
                <AlertCircle size={20} />
                {error}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Success Message */}
          <AnimatePresence>
            {success && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="mb-6 bg-emerald-500/20 border border-emerald-500/50 text-emerald-200 px-4 py-4 rounded-xl backdrop-blur flex items-center gap-3 font-semibold"
              >
                <CheckCircle size={24} />
                <div>
                  <p>Attendance Marked Successfully!</p>
                  {recognized && (
                    <p className="text-sm text-emerald-300 mt-1">
                      {recognized.name} • {recognized.student_id}
                    </p>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Camera Section */}
          {!cameraActive ? (
            <motion.div
              variants={itemVariants}
              className="space-y-6"
            >
              <motion.button
                onClick={startCamera}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="w-full bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700 text-white font-semibold py-4 rounded-2xl transition-all duration-300 flex items-center justify-center gap-3 shadow-lg"
              >
                <Fingerprint size={24} />
                Start Face Scanner
              </motion.button>

              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                className="bg-blue-500/20 border border-blue-500/50 rounded-xl p-6 backdrop-blur"
              >
                <h3 className="text-white font-semibold mb-4">Scanner Requirements</h3>
                <ul className="space-y-3 text-slate-300 text-sm">
                  <li className="flex items-start gap-3">
                    <span className="text-cyan-400 mt-1">✓</span>
                    <span>Position your face clearly in the center</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="text-cyan-400 mt-1">✓</span>
                    <span>Ensure good lighting conditions</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="text-cyan-400 mt-1">✓</span>
                    <span>Look directly at the camera</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="text-cyan-400 mt-1">✓</span>
                    <span>Keep your face visible throughout the scan</span>
                  </li>
                </ul>
              </motion.div>
            </motion.div>
          ) : (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="space-y-6"
            >
              {/* Video Preview with Scanner Effects */}
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="relative rounded-2xl overflow-hidden bg-black aspect-video"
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
                  transition={{
                    duration: 1.5,
                    repeat: Infinity,
                    ease: 'linear',
                  }}
                  className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-b from-cyan-400 via-cyan-300 to-transparent"
                />

                {/* Frame Border */}
                <div className="absolute inset-0 border-2 border-cyan-500/30 rounded-2xl pointer-events-none" />

                {/* Corner Markers */}
                <motion.div
                  animate={{ opacity: [0.3, 1, 0.3] }}
                  transition={{ duration: 2, repeat: Infinity }}
                  className="absolute top-4 left-4 w-6 h-6 border-t-2 border-l-2 border-cyan-400"
                />
                <motion.div
                  animate={{ opacity: [0.3, 1, 0.3] }}
                  transition={{ duration: 2, repeat: Infinity, delay: 0.3 }}
                  className="absolute top-4 right-4 w-6 h-6 border-t-2 border-r-2 border-cyan-400"
                />
                <motion.div
                  animate={{ opacity: [0.3, 1, 0.3] }}
                  transition={{ duration: 2, repeat: Infinity, delay: 0.6 }}
                  className="absolute bottom-4 left-4 w-6 h-6 border-b-2 border-l-2 border-cyan-400"
                />
                <motion.div
                  animate={{ opacity: [0.3, 1, 0.3] }}
                  transition={{ duration: 2, repeat: Infinity, delay: 0.9 }}
                  className="absolute bottom-4 right-4 w-6 h-6 border-b-2 border-r-2 border-cyan-400"
                />

                {/* Status Badge */}
                <motion.div
                  animate={{ scale: [1, 1.1, 1] }}
                  transition={{ duration: 2, repeat: Infinity }}
                  className="absolute top-4 left-1/2 transform -translate-x-1/2"
                >
                  <div className="flex items-center gap-2 bg-black/60 backdrop-blur px-4 py-2 rounded-full border border-cyan-500/50">
                    <div className="w-2 h-2 bg-cyan-400 rounded-full animate-pulse" />
                    <span className="text-cyan-400 font-semibold text-sm">SCANNING</span>
                  </div>
                </motion.div>

                {/* Capture Count */}
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="absolute bottom-4 right-4 bg-black/60 backdrop-blur px-4 py-2 rounded-full border border-slate-500/50"
                >
                  <p className="text-slate-300 font-semibold text-sm">
                    Frames: {captureCount}
                  </p>
                </motion.div>
              </motion.div>

              {/* Instructions */}
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="bg-gradient-to-r from-cyan-500/10 to-blue-500/10 border border-cyan-500/30 rounded-xl p-4 backdrop-blur"
              >
                <p className="text-slate-300 text-sm text-center">
                  <span className="text-cyan-400 font-semibold">Scanning in progress...</span>
                  <br />
                  Keep your face visible to the camera
                </p>
              </motion.div>

              {/* Stop Button */}
              <motion.button
                onClick={stopCamera}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="w-full bg-red-500/20 hover:bg-red-500/30 border border-red-500/50 hover:border-red-500/70 text-red-300 font-semibold py-3 rounded-xl transition-all duration-300"
              >
                Cancel Scanning
              </motion.button>
            </motion.div>
          )}

          {/* Hidden Canvas */}
          <canvas ref={canvasRef} style={{ display: 'none' }} />
        </motion.div>
      </motion.div>
    </div>
  );
}

export default FaceAttendancePage;
