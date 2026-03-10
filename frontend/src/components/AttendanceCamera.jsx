import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { loginSuccess } from '../redux/slices/authSlice';

export default function AttendanceCamera({ sessionId, courseId, onClose }) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const captureIntervalRef = useRef(null);
  const videoReadyRef = useRef(false);
  
  const navigate = useNavigate();
  const dispatch = useDispatch();
  
  const [cameraActive, setCameraActive] = useState(false);
  const [status, setStatus] = useState('🔴 Starting camera...');
  const [recognizedStudents, setRecognizedStudents] = useState([]);
  const [frameCount, setFrameCount] = useState(0);
  const [error, setError] = useState('');
  const [processing, setProcessing] = useState(false);

  // ============ START CAMERA ============
  useEffect(() => {
    console.log('🎥 Initializing camera...');
    const startCamera = async () => {
      try {
        const mediaStream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: 'user',
            width: { ideal: 1280 },
            height: { ideal: 720 }
          },
          audio: false
        });

        console.log('✓ Camera stream obtained');

        if (videoRef.current) {
          videoRef.current.srcObject = mediaStream;

          // Wait for video to load metadata before starting capture
          const handleCanPlay = () => {
            console.log('✓ Video ready to play');
            console.log(`Video dimensions: ${videoRef.current.videoWidth}x${videoRef.current.videoHeight}`);
            videoReadyRef.current = true;
            setCameraActive(true);
            setStatus('🔴 Recording - Waiting for face...');
          };

          videoRef.current.addEventListener('canplay', handleCanPlay, { once: true });
        }
      } catch (err) {
        console.error('❌ Camera error:', err);
        setError('Camera access denied. Please allow camera permission.');
        setStatus('❌ Camera failed');
      }
    };

    startCamera();

    return () => {
      console.log('🔴 Stopping camera...');
      if (videoRef.current && videoRef.current.srcObject) {
        videoRef.current.srcObject.getTracks().forEach((track) => {
          track.stop();
          console.log('Stopped track:', track.kind);
        });
      }
      if (captureIntervalRef.current) {
        clearInterval(captureIntervalRef.current);
      }
      setCameraActive(false);
    };
  }, []);

  // ============ CAPTURE FRAMES EVERY 1 SECOND ============
  useEffect(() => {
    if (!cameraActive || !videoReadyRef.current || !videoRef.current || !canvasRef.current) {
      console.log('⏸ Skipping capture - camera not ready');
      return;
    }

    console.log('🔄 Starting frame capture loop...');

    captureIntervalRef.current = setInterval(async () => {
      const video = videoRef.current;
      const canvas = canvasRef.current;

      if (!video || !canvas) return;

      // Wait for video to have enough data
      if (video.readyState !== video.HAVE_ENOUGH_DATA) {
        console.log('⏳ Video not ready, skipping frame');
        return;
      }

      try {
        // Capture frame to canvas
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          console.error('Could not get canvas context');
          return;
        }

        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;

        // Draw video frame to canvas
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

        // Convert to base64 JPEG
        const imageData = canvas.toDataURL('image/jpeg', 0.85);

        setFrameCount((prev) => prev + 1);
        console.log(`📸 Frame captured #${frameCount + 1} (${canvas.width}x${canvas.height})`);

        // Send frame to backend
        await sendFrameToBackend(imageData);
      } catch (err) {
        console.error('❌ Frame capture error:', err);
      }
    }, 1000); // Capture every 1 second

    return () => {
      if (captureIntervalRef.current) {
        clearInterval(captureIntervalRef.current);
        console.log('🛑 Stopped frame capture loop');
      }
    };
  }, [cameraActive]);

  // ============ SEND FRAME TO BACKEND ============
  const sendFrameToBackend = async (imageData) => {
    if (processing) {
      console.log('⏳ Already processing, skipping frame');
      return;
    }

    try {
      setProcessing(true);
      setStatus('🔄 Analyzing face...');

      console.log('📤 Sending frame to backend...');

      const response = await fetch('http://localhost:8000/api/auth/face-login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          image_data: imageData
        })
      });

      const data = await response.json();
      console.log('📥 Backend response:', data);

      if (response.ok && data.access_token) {
        // ✓ Face recognized!
        console.log('✅ FACE RECOGNIZED!');
        console.log('Student:', data.name);
        console.log('Confidence:', data.confidence);

        setStatus(`✅ Welcome ${data.name}!`);
        setProcessing(false);

        // Add to recognized students list
        if (data.name) {
          setRecognizedStudents((prev) => [
            ...prev,
            {
              name: data.name,
              student_id: data.student_id,
              status: 'present',
              confidence: data.confidence
            }
          ]);
        }

        // Store token in localStorage
        console.log('💾 Storing token in localStorage...');
        localStorage.setItem('accessToken', data.access_token);
        localStorage.setItem('token', data.access_token);
        localStorage.setItem('user', JSON.stringify({
          id: data.user_id,
          student_id: data.student_id,
          name: data.name,
          email: data.email,
          role: data.role,
          login_method: 'face'
        }));

        // Dispatch Redux action
        console.log('🔐 Dispatching login action...');
        dispatch(loginSuccess({
          user: {
            id: data.user_id,
            student_id: data.student_id,
            name: data.name,
            email: data.email,
            role: data.role,
            login_method: 'face'
          },
          token: data.access_token
        }));

        // Stop camera and redirect
        console.log('🎯 Redirecting to dashboard in 2 seconds...');
        setTimeout(() => {
          if (videoRef.current && videoRef.current.srcObject) {
            videoRef.current.srcObject.getTracks().forEach((track) => track.stop());
          }
          if (captureIntervalRef.current) {
            clearInterval(captureIntervalRef.current);
          }
          navigate('/student/dashboard');
        }, 2000);
      } else if (response.status === 401) {
        // Face not recognized
        console.log('⚠️ Face not recognized');
        setStatus('❓ Face not recognized. Try again.');
        setProcessing(false);
      } else if (response.status === 400) {
        // No face detected
        console.log('⚠️ No face detected');
        setStatus('👤 Position your face in the camera');
        setProcessing(false);
      } else {
        console.error('Unexpected response:', response.status);
        setStatus('⚠️ Error. Trying again...');
        setProcessing(false);
      }
    } catch (err) {
      console.error('❌ Backend error:', err);
      setStatus('⚠️ Connection error. Retrying...');
      setProcessing(false);
    }
  };

  // ============ RENDER ============
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-600 to-blue-900 flex items-center justify-center p-4">
      <div className="w-full max-w-2xl">
        {/* Camera Container */}
        <div className="bg-white rounded-2xl shadow-2xl overflow-hidden">
          {/* Header */}
          <div className="bg-blue-600 text-white p-6 text-center">
            <h2 className="text-3xl font-bold mb-2">📷 Face Recognition Login</h2>
            <p className="text-blue-100">Position your face in the camera</p>
          </div>

          {/* Error Message */}
          {error && (
            <div className="bg-red-100 border border-red-400 text-red-700 px-6 py-4 m-6 rounded-lg">
              {error}
            </div>
          )}

          {/* Camera Feed */}
          <div className="relative bg-black p-6">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="w-full rounded-lg border-4 border-blue-400"
              style={{ maxHeight: '400px' }}
            />

            {/* Face Detection Frame */}
            <div className="absolute inset-6 border-4 border-blue-400 opacity-30 rounded-lg pointer-events-none" />

            {/* Status Badge */}
            <div className="absolute top-8 left-8 bg-black bg-opacity-70 text-white px-4 py-2 rounded-lg text-sm font-bold">
              {cameraActive ? '🔴 Recording' : '⚫ Loading...'}
            </div>

            {/* Frame Count */}
            <div className="absolute top-8 right-8 bg-black bg-opacity-70 text-white px-4 py-2 rounded-lg text-sm font-mono">
              📊 {frameCount} frames
            </div>

            {/* Processing Indicator */}
            {processing && (
              <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-50 rounded-lg">
                <div className="bg-white p-6 rounded-lg shadow-xl">
                  <div className="animate-spin text-4xl mb-2">⚙️</div>
                  <p className="text-gray-800 font-semibold">Processing face...</p>
                </div>
              </div>
            )}
          </div>

          {/* Status Display */}
          <div className="bg-blue-50 p-6 border-b border-blue-200">
            <div className="text-center">
              <p className="text-2xl font-bold text-gray-800 mb-2">{status}</p>
              <p className="text-sm text-gray-600">
                {cameraActive && !error ? '✓ Camera is active' : '⏳ Initializing...'}
              </p>
            </div>
          </div>

          {/* Hidden Canvas for Frame Capture */}
          <canvas ref={canvasRef} style={{ display: 'none' }} />

          {/* Instructions */}
          <div className="bg-gray-50 p-6">
            <div className="space-y-3">
              <p className="font-bold text-gray-800">📸 Instructions:</p>
              <ul className="text-sm text-gray-700 space-y-2">
                <li>✓ Make sure your face is clearly visible</li>
                <li>✓ Ensure good lighting on your face</li>
                <li>✓ Look directly at the camera</li>
                <li>✓ Stay within the frame</li>
                <li>✓ System will auto-recognize registered students</li>
              </ul>
            </div>
          </div>

          {/* Recognized Students */}
          {recognizedStudents.length > 0 && (
            <div className="bg-green-50 p-6 border-t border-green-200">
              <p className="font-bold text-green-800 mb-3">
                ✅ Recognized Students ({recognizedStudents.length})
              </p>
              <div className="space-y-2">
                {recognizedStudents.map((student, idx) => (
                  <div
                    key={idx}
                    className="bg-white p-3 rounded-lg border border-green-200 flex justify-between items-center"
                  >
                    <div>
                      <p className="font-semibold text-gray-800">{student.name}</p>
                      <p className="text-xs text-gray-600">{student.student_id}</p>
                    </div>
                    <span className="bg-green-200 text-green-800 px-3 py-1 rounded text-sm font-bold">
                      ✓ Present
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Close Button */}
          <div className="p-6 bg-gray-100 border-t border-gray-200">
            <button
              onClick={onClose}
              className="w-full bg-gray-600 text-white font-bold py-3 rounded-lg hover:bg-gray-700 transition"
            >
              ✕ Close Camera
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
