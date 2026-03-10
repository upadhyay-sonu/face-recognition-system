/**
 * Student Face Registration Component
 * Captures face images and generates embeddings
 */

import React, { useState, useRef, useEffect } from 'react';
import api from '../services/api';

function StudentRegistration({ studentId, onSuccess }) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);

  const [stage, setStage] = useState('initial'); // initial, camera, capturing, processing, success
  const [cameraActive, setCameraActive] = useState(false);
  const [capturedFrames, setCapturedFrames] = useState([]);
  const [error, setError] = useState(null);
  const [progress, setProgress] = useState(0);
  const [registrationStatus, setRegistrationStatus] = useState('');

  // Initialize camera
  const initCamera = async () => {
    try {
      setError(null);
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 640 },
          height: { ideal: 480 },
          facingMode: 'user'
        },
        audio: false
      });

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        setCameraActive(true);
        setStage('camera');
      }
    } catch (err) {
      setError(`Camera Error: ${err.message}`);
      console.error('Camera init failed:', err);
    }
  };

  // Capture frame from video
  const captureFrame = () => {
    if (!videoRef.current || !canvasRef.current) return null;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    ctx.drawImage(video, 0, 0);
    return canvas.toDataURL('image/jpeg');
  };

  // Start capturing multiple frames
  const handleStartCapture = async () => {
    setStage('capturing');
    setCapturedFrames([]);
    setProgress(0);
    setRegistrationStatus('Capturing face images...');

    try {
      const frames = [];
      const totalFrames = 10; // Capture 10 images

      for (let i = 0; i < totalFrames; i++) {
        const frameBase64 = captureFrame();
        if (frameBase64) {
          frames.push(frameBase64);
          setProgress(((i + 1) / totalFrames) * 100);
        }

        // Wait 1 second before next capture
        await new Promise(resolve => setTimeout(resolve, 1000));
      }

      setCapturedFrames(frames);
      setRegistrationStatus(`Captured ${frames.length} images`);
      setStage('processing');

      // Auto submit after capture
      await submitFaceRegistration(frames);
    } catch (err) {
      setError(`Capture Error: ${err.message}`);
      console.error('Capture failed:', err);
      setStage('camera');
    }
  };

  // Submit captured frames to backend
  const submitFaceRegistration = async (frames) => {
    if (!frames || frames.length === 0) {
      setError('No frames captured');
      return;
    }

    try {
      setRegistrationStatus('Processing face images...');

      // Step 1: Start registration
      const startResponse = await api.post('/faces/register/start', {
        student_id: studentId
      });

      if (!startResponse.data) {
        throw new Error('Failed to start registration');
      }

      setProgress(50);
      setRegistrationStatus('Generating face embeddings...');

      // Step 2: Complete registration with images
      const completeResponse = await api.post('/faces/register/complete', {
        student_id: studentId,
        images: frames
      });

      if (completeResponse.data) {
        setProgress(100);
        setRegistrationStatus('✅ Face Registration Successful!');
        setStage('success');

        // Cleanup camera
        if (videoRef.current && videoRef.current.srcObject) {
          videoRef.current.srcObject.getTracks().forEach(track => track.stop());
        }

        // Notify parent
        if (onSuccess) {
          onSuccess(completeResponse.data);
        }
      }
    } catch (err) {
      setError(`Registration Error: ${err.response?.data?.detail || err.message}`);
      console.error('Registration failed:', err);
      setStage('camera');
    }
  };

  // Reset registration
  const handleReset = async () => {
    setCapturedFrames([]);
    setError(null);
    setProgress(0);
    setRegistrationStatus('');

    if (videoRef.current && videoRef.current.srcObject) {
      videoRef.current.srcObject.getTracks().forEach(track => track.stop());
    }

    setStage('initial');
    setCameraActive(false);
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (videoRef.current && videoRef.current.srcObject) {
        videoRef.current.srcObject.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  return (
    <div className="w-full max-w-2xl mx-auto">
      {/* Error Alert */}
      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
          <p className="text-red-700 text-sm font-medium">{error}</p>
        </div>
      )}

      {/* Initial Stage */}
      {stage === 'initial' && (
        <div className="bg-white rounded-lg shadow-lg p-8 text-center">
          <div className="mb-6">
            <div className="w-16 h-16 mx-auto bg-blue-100 rounded-full flex items-center justify-center">
              <svg className="w-8 h-8 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            </div>
          </div>
          
          <h2 className="text-2xl font-bold text-gray-800 mb-2">Register Your Face</h2>
          <p className="text-gray-600 mb-6">
            We'll capture 10 images of your face to create a unique face profile for attendance marking.
          </p>

          <div className="bg-blue-50 rounded-lg p-4 mb-6 text-left">
            <h3 className="font-semibold text-blue-900 mb-2">Instructions:</h3>
            <ul className="text-sm text-blue-800 space-y-2">
              <li>✓ Ensure good lighting</li>
              <li>✓ Face the camera directly</li>
              <li>✓ Remove sunglasses or hats</li>
              <li>✓ Images will be captured automatically</li>
              <li>✓ Processing takes about 30 seconds</li>
            </ul>
          </div>

          <button
            onClick={initCamera}
            className="w-full px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg transition"
          >
            Start Camera
          </button>
        </div>
      )}

      {/* Camera Stage */}
      {stage === 'camera' && cameraActive && (
        <div className="bg-white rounded-lg shadow-lg overflow-hidden">
          <div className="relative bg-black aspect-video">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              className="w-full h-full object-cover"
            />
            <canvas ref={canvasRef} style={{ display: 'none' }} />

            {/* Status Badge */}
            <div className="absolute top-4 right-4">
              <div className="flex items-center gap-2 px-3 py-2 rounded-full bg-green-500 text-white text-sm font-semibold">
                <div className="w-2 h-2 bg-white rounded-full animate-pulse" />
                Camera Active
              </div>
            </div>
          </div>

          <div className="p-6 border-t border-gray-200">
            <p className="text-center text-gray-600 mb-4">
              Ready to capture your face? Make sure you're in good lighting.
            </p>

            <div className="flex gap-3">
              <button
                onClick={handleStartCapture}
                className="flex-1 px-6 py-3 bg-green-600 hover:bg-green-700 text-white font-semibold rounded-lg transition"
              >
                Capture 10 Images
              </button>
              <button
                onClick={handleReset}
                className="px-6 py-3 bg-gray-300 hover:bg-gray-400 text-gray-800 font-semibold rounded-lg transition"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Capturing Stage */}
      {stage === 'capturing' && (
        <div className="bg-white rounded-lg shadow-lg p-8 text-center">
          <div className="mb-6">
            <div className="w-16 h-16 mx-auto bg-blue-100 rounded-full flex items-center justify-center">
              <div className="animate-spin rounded-full h-10 w-10 border-4 border-blue-200 border-t-blue-600" />
            </div>
          </div>

          <h2 className="text-xl font-bold text-gray-800 mb-2">Capturing Images...</h2>
          <p className="text-gray-600 mb-6">{registrationStatus}</p>

          {/* Progress Bar */}
          <div className="bg-gray-200 rounded-full h-3 overflow-hidden">
            <div
              className="bg-blue-600 h-full transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
          <p className="text-sm text-gray-600 mt-2">{Math.round(progress)}%</p>
        </div>
      )}

      {/* Processing Stage */}
      {stage === 'processing' && (
        <div className="bg-white rounded-lg shadow-lg p-8 text-center">
          <div className="mb-6">
            <div className="w-16 h-16 mx-auto bg-purple-100 rounded-full flex items-center justify-center">
              <div className="animate-spin rounded-full h-10 w-10 border-4 border-purple-200 border-t-purple-600" />
            </div>
          </div>

          <h2 className="text-xl font-bold text-gray-800 mb-2">Processing...</h2>
          <p className="text-gray-600 mb-6">{registrationStatus}</p>

          <div className="bg-gray-200 rounded-full h-3 overflow-hidden">
            <div
              className="bg-purple-600 h-full transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
          <p className="text-sm text-gray-600 mt-2">{Math.round(progress)}%</p>
        </div>
      )}

      {/* Success Stage */}
      {stage === 'success' && (
        <div className="bg-white rounded-lg shadow-lg p-8 text-center">
          <div className="mb-6">
            <div className="w-16 h-16 mx-auto bg-green-100 rounded-full flex items-center justify-center">
              <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
          </div>

          <h2 className="text-2xl font-bold text-green-600 mb-2">Registration Successful!</h2>
          <p className="text-gray-600 mb-6">
            Your face has been registered. You are now ready for automatic attendance marking.
          </p>

          <div className="bg-green-50 rounded-lg p-4 mb-6">
            <p className="text-sm text-green-800">
              ✓ {capturedFrames.length} face images captured<br/>
              ✓ Face embedding generated<br/>
              ✓ Ready for attendance sessions
            </p>
          </div>

          <button
            onClick={handleReset}
            className="w-full px-6 py-3 bg-green-600 hover:bg-green-700 text-white font-semibold rounded-lg transition"
          >
            Done
          </button>
        </div>
      )}
    </div>
  );
}

export default StudentRegistration;
