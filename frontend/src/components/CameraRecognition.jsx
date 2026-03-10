/**
 * Modern Camera Recognition Component
 * Futuristic biometric scanner with Framer Motion animations
 */

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import recognitionService from '../services/recognitionService';
import { AlertCircle, CheckCircle, Loader } from 'lucide-react';

function CameraRecognition({
  sessionId,
  onRecognition,
  onError,
  isActive = true,
  threshold = 0.6,
  captureInterval = 1000,
}) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const shouldContinueRef = useRef(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState(null);
  const [recognizingStudents, setRecognizingStudents] = useState([]);
  const [isRecognizing, setIsRecognizing] = useState(false);
  const [lastRecognized, setLastRecognized] = useState(null);

  useEffect(() => {
    if (!isActive) return;

    const initCamera = async () => {
      try {
        setCameraError(null);
        await recognitionService.startCamera(videoRef.current);
        setCameraActive(true);
        handleStartRecognition();
      } catch (error) {
        setCameraError(error.message);
        console.error('Camera initialization error:', error);
      }
    };

    initCamera();

    return () => {
      shouldContinueRef.current = false;
      recognitionService.stopCamera();
      setCameraActive(false);
    };
  }, [isActive]);

  const handleRecognition = (result) => {
    if (result.success && result.student_id) {
      setLastRecognized(result);

      setRecognizingStudents((prev) => {
        const exists = prev.find((s) => s.student_id === result.student_id);
        if (exists) {
          return prev.map((s) =>
            s.student_id === result.student_id ? result : s
          );
        }
        return [result, ...prev].slice(0, 20);
      });

      if (onRecognition) {
        onRecognition(result);
      }
    }
  };

  const handleStartRecognition = async () => {
    if (!cameraActive || !sessionId) {
      setCameraError('Camera not ready or session not found');
      return;
    }

    setIsRecognizing(true);
    shouldContinueRef.current = true;

    try {
      while (shouldContinueRef.current && isActive) {
        try {
          const frameBase64 = recognitionService.captureFrame(videoRef.current);

          const result = await recognitionService.recognizeFromBase64Image(
            frameBase64,
            sessionId,
            threshold
          );

          handleRecognition(result);

          await new Promise((resolve) =>
            setTimeout(resolve, captureInterval)
          );
        } catch (error) {
          console.error('Recognition error:', error);
          if (onError) {
            onError(error);
          }
        }
      }
    } finally {
      setIsRecognizing(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Camera Feed Container */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5 }}
        className="relative rounded-2xl overflow-hidden bg-black aspect-video"
      >
        {/* Error State */}
        {cameraError && (
          <div className="absolute inset-0 flex items-center justify-center bg-black z-10">
            <div className="text-center">
              <AlertCircle className="text-red-500 mx-auto mb-3" size={48} />
              <p className="text-red-400 font-semibold">Camera Error</p>
              <p className="text-red-300 text-sm mt-1">{cameraError}</p>
            </div>
          </div>
        )}

        {/* Video Element */}
        <video
          ref={videoRef}
          autoPlay
          playsInline
          className="w-full h-full object-cover"
        />

        {/* Scan Line Animation */}
        {isRecognizing && (
          <motion.div
            animate={{ top: ['0%', '100%'] }}
            transition={{
              duration: 1.5,
              repeat: Infinity,
              ease: 'linear',
            }}
            className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-b from-cyan-400 via-cyan-300 to-transparent"
          />
        )}

        {/* Scanner Frame */}
        <div className="absolute inset-0 border-2 border-cyan-500/30 rounded-2xl pointer-events-none" />

        {/* Corner Markers */}
        {isRecognizing && (
          <>
            <motion.div
              animate={{
                opacity: [0.3, 1, 0.3],
              }}
              transition={{ duration: 2, repeat: Infinity }}
              className="absolute top-4 left-4 w-6 h-6 border-t-2 border-l-2 border-cyan-400"
            />
            <motion.div
              animate={{
                opacity: [0.3, 1, 0.3],
              }}
              transition={{ duration: 2, repeat: Infinity, delay: 0.3 }}
              className="absolute top-4 right-4 w-6 h-6 border-t-2 border-r-2 border-cyan-400"
            />
            <motion.div
              animate={{
                opacity: [0.3, 1, 0.3],
              }}
              transition={{ duration: 2, repeat: Infinity, delay: 0.6 }}
              className="absolute bottom-4 left-4 w-6 h-6 border-b-2 border-l-2 border-cyan-400"
            />
            <motion.div
              animate={{
                opacity: [0.3, 1, 0.3],
              }}
              transition={{ duration: 2, repeat: Infinity, delay: 0.9 }}
              className="absolute bottom-4 right-4 w-6 h-6 border-b-2 border-r-2 border-cyan-400"
            />
          </>
        )}

        {/* Status Badge */}
        <motion.div
          animate={{
            scale: [1, 1.1, 1],
          }}
          transition={{
            duration: 2,
            repeat: Infinity,
          }}
          className="absolute top-4 left-1/2 transform -translate-x-1/2"
        >
          <div className="flex items-center gap-2 bg-black/60 backdrop-blur px-4 py-2 rounded-full border border-cyan-500/50">
            <div className="w-2 h-2 bg-cyan-400 rounded-full animate-pulse" />
            <span className="text-cyan-400 font-semibold text-sm">
              {isRecognizing ? 'SCANNING' : 'READY'}
            </span>
          </div>
        </motion.div>

        {/* Last Recognition Indicator */}
        <AnimatePresence>
          {lastRecognized && (
            <motion.div
              initial={{ opacity: 0, scale: 0 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0 }}
              transition={{ duration: 0.3 }}
              className="absolute bottom-4 left-1/2 transform -translate-x-1/2"
            >
              <div className="flex items-center gap-2 bg-emerald-500/20 backdrop-blur border border-emerald-500/50 px-4 py-2 rounded-full">
                <CheckCircle className="text-emerald-400" size={18} />
                <span className="text-emerald-300 font-semibold text-sm">
                  Recognized
                </span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Loading Indicator */}
        {isRecognizing && !cameraActive && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/40 backdrop-blur">
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
              className="w-12 h-12 border-3 border-cyan-500 border-t-transparent rounded-full"
            />
          </div>
        )}
      </motion.div>

      {/* Hidden Canvas for Frame Capture */}
      <canvas ref={canvasRef} style={{ display: 'none' }} />

      {/* Recognized Students List */}
      {recognizingStudents.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white/5 backdrop-blur border border-white/10 rounded-xl p-4"
        >
          <p className="text-slate-400 text-sm font-semibold mb-4 uppercase tracking-wider">
            Recently Recognized ({recognizingStudents.length})
          </p>

          <div className="space-y-2 max-h-48 overflow-y-auto">
            <AnimatePresence>
              {recognizingStudents.map((student, index) => (
                <motion.div
                  key={student.student_id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  transition={{ delay: index * 0.05 }}
                  className="flex items-center justify-between p-3 bg-gradient-to-r from-emerald-500/10 to-teal-500/10 border border-emerald-500/20 rounded-lg hover:border-emerald-500/50 transition-all"
                >
                  <div className="flex-1">
                    <p className="text-white font-medium text-sm">
                      {student.student_name || student.student_id}
                    </p>
                    <p className="text-slate-400 text-xs">
                      ID: {student.student_id}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="w-16 bg-white/10 rounded-full h-1.5 overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{
                          width: `${(student.confidence_score || 0) * 100}%`,
                        }}
                        transition={{ duration: 0.5 }}
                        className="h-full bg-gradient-to-r from-emerald-500 to-teal-600"
                      />
                    </div>
                    <span className="text-emerald-400 font-semibold text-sm whitespace-nowrap">
                      {((student.confidence_score || 0) * 100).toFixed(0)}%
                    </span>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </motion.div>
      )}
    </div>
  );
}

export default CameraRecognition;
