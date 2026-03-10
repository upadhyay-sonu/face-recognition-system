/**
 * Camera Recognition Component
 * Live camera feed with real-time face recognition
 * 
 * Features:
 * - Auto camera initialization
 * - Frame capture every 1 second
 * - Real-time face recognition
 * - Recognized students display
 * - Error handling
 */

import React, { useState, useEffect, useRef } from 'react';
import api from '../services/api';

function CameraRecognition({ sessionId, onRecognition }) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  
  const [cameraActive, setCameraActive] = useState(false);
  const [isRecognizing, setIsRecognizing] = useState(false);
  const [cameraError, setCameraError] = useState(null);
  const [recognizedStudents, setRecognizedStudents] = useState([]);
  const [stats, setStats] = useState({
    total: 0,
    present: 0,
    late: 0,
    absent: 0
  });

  // Initialize camera on mount
  useEffect(() => {
    if (!sessionId) return;
    
    const initCamera = async () => {
      try {
        setCameraError(null);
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
        }
      } catch (error) {
        setCameraError(`Camera Error: ${error.message}`);
        console.error('Camera initialization failed:', error);
      }
    };

    initCamera();

    // Cleanup on unmount
    return () => {
      if (videoRef.current && videoRef.current.srcObject) {
        videoRef.current.srcObject.getTracks().forEach(track => track.stop());
      }
      setCameraActive(false);
    };
  }, [sessionId]);

  // Capture frame from video and convert to base64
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

  // Start continuous face recognition
  const handleStartRecognition = async () => {
    if (!cameraActive || !sessionId) {
      setCameraError('Camera not ready or session not started');
      return;
    }

    setIsRecognizing(true);
    setCameraError(null);

    try {
      // Continuous recognition loop
      let shouldContinue = true;
      
      const recognitionLoop = setInterval(async () => {
        if (!shouldContinue) {
          clearInterval(recognitionLoop);
          setIsRecognizing(false);
          return;
        }

        try {
          // Capture frame
          const frameBase64 = captureFrame();
          if (!frameBase64) return;

          // Send to backend for recognition
          const response = await api.post('/recognition/recognize-base64', {
            image_data: frameBase64,
            session_id: sessionId,
            threshold: 0.6
          });

          const result = response.data;

          // Handle successful recognition
          if (result.success && result.matched && result.student_id) {
            // Add to recognized list
            setRecognizedStudents(prev => {
              const exists = prev.find(s => s.student_id === result.student_id);
              if (exists) {
                return prev.map(s =>
                  s.student_id === result.student_id
                    ? { ...result, timestamp: new Date().toLocaleTimeString() }
                    : s
                );
              }
              return [
                {
                  ...result,
                  timestamp: new Date().toLocaleTimeString()
                },
                ...prev
              ].slice(0, 20); // Keep last 20
            });

            // Notify parent component
            if (onRecognition) {
              onRecognition(result);
            }

            // Update stats
            if (result.message === 'Marked present' || result.message.includes('present')) {
              setStats(prev => ({ ...prev, present: prev.present + 1 }));
            } else if (result.message === 'Marked late' || result.message.includes('late')) {
              setStats(prev => ({ ...prev, late: prev.late + 1 }));
            }
          }
        } catch (error) {
          console.error('Recognition error:', error);
          // Don't stop loop on single error
        }
      }, 1000); // Capture every 1 second

      // Stop function for cleanup
      return () => {
        shouldContinue = false;
        clearInterval(recognitionLoop);
      };

    } catch (error) {
      setCameraError(`Recognition Error: ${error.message}`);
      console.error('Recognition loop error:', error);
      setIsRecognizing(false);
    }
  };

  // Stop recognition
  const handleStopRecognition = () => {
    setIsRecognizing(false);
  };

  return (
    <div className="w-full">
      {/* Camera Error Alert */}
      {cameraError && (
        <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg">
          <p className="text-red-700 text-sm font-medium">{cameraError}</p>
        </div>
      )}

      {/* Camera Section */}
      <div className="bg-white rounded-lg shadow-lg overflow-hidden mb-6">
        {/* Camera Display */}
        <div className="relative bg-black aspect-video w-full overflow-hidden">
          <video
            ref={videoRef}
            autoPlay
            playsInline
            className="w-full h-full object-cover"
            onLoadedMetadata={() => console.log('Video loaded')}
          />
          
          {/* Hidden canvas for frame capture */}
          <canvas ref={canvasRef} style={{ display: 'none' }} />

          {/* Status Badge */}
          <div className="absolute top-4 right-4">
            <div className={`flex items-center gap-2 px-3 py-2 rounded-full text-white text-sm font-semibold ${
              cameraActive ? 'bg-green-500/90' : 'bg-gray-500/90'
            }`}>
              <div className={`w-2 h-2 rounded-full ${cameraActive ? 'bg-white animate-pulse' : 'bg-gray-300'}`} />
              {cameraActive ? 'Camera On' : 'Camera Off'}
            </div>
          </div>

          {/* Recognition Status */}
          {isRecognizing && (
            <div className="absolute bottom-4 left-4">
              <div className="flex items-center gap-2 px-3 py-2 rounded-full bg-blue-600 text-white text-sm font-semibold">
                <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" />
                Recognizing...
              </div>
            </div>
          )}
        </div>

        {/* Controls */}
        <div className="p-4 bg-gray-50 border-t border-gray-200">
          <div className="flex gap-3">
            {!isRecognizing ? (
              <button
                onClick={handleStartRecognition}
                disabled={!cameraActive}
                className={`flex-1 px-4 py-2 rounded-lg font-semibold text-white transition ${
                  cameraActive
                    ? 'bg-green-600 hover:bg-green-700 cursor-pointer'
                    : 'bg-gray-400 cursor-not-allowed opacity-50'
                }`}
              >
                Start Recognition
              </button>
            ) : (
              <button
                onClick={handleStopRecognition}
                className="flex-1 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg font-semibold transition"
              >
                Stop Recognition
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Statistics Section */}
      <div className="grid grid-cols-4 gap-3 mb-6">
        <div className="bg-white p-4 rounded-lg shadow">
          <p className="text-gray-600 text-sm mb-1">Total Present</p>
          <p className="text-3xl font-bold text-green-600">{stats.present}</p>
        </div>
        <div className="bg-white p-4 rounded-lg shadow">
          <p className="text-gray-600 text-sm mb-1">Late</p>
          <p className="text-3xl font-bold text-yellow-600">{stats.late}</p>
        </div>
        <div className="bg-white p-4 rounded-lg shadow">
          <p className="text-gray-600 text-sm mb-1">Recognized</p>
          <p className="text-3xl font-bold text-blue-600">{recognizedStudents.length}</p>
        </div>
        <div className="bg-white p-4 rounded-lg shadow">
          <p className="text-gray-600 text-sm mb-1">Status</p>
          <p className="text-sm font-semibold text-gray-700">
            {isRecognizing ? '🔴 Active' : '⚫ Inactive'}
          </p>
        </div>
      </div>

      {/* Recognized Students List */}
      {recognizedStudents.length > 0 && (
        <div className="bg-white rounded-lg shadow-lg">
          <div className="p-4 border-b border-gray-200">
            <h3 className="text-lg font-semibold text-gray-800">Recognized Students</h3>
          </div>
          
          <div className="divide-y max-h-96 overflow-y-auto">
            {recognizedStudents.map((student, idx) => (
              <div
                key={idx}
                className="p-4 flex items-center justify-between hover:bg-gray-50 transition"
              >
                <div className="flex-1">
                  <p className="font-semibold text-gray-800">{student.student_name}</p>
                  <p className="text-sm text-gray-600">ID: {student.student_id}</p>
                  <p className="text-xs text-gray-500">{student.timestamp}</p>
                </div>
                
                <div className="text-right">
                  <span className={`px-3 py-1 rounded-full text-white text-sm font-semibold ${
                    student.message?.includes('present')
                      ? 'bg-green-600'
                      : student.message?.includes('late')
                      ? 'bg-yellow-600'
                      : 'bg-gray-600'
                  }`}>
                    {student.message?.includes('present')
                      ? 'PRESENT'
                      : student.message?.includes('late')
                      ? 'LATE'
                      : 'MARKED'}
                  </span>
                  <p className="text-xs text-gray-600 mt-1">
                    {(student.confidence * 100).toFixed(1)}% match
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Empty State */}
      {recognizedStudents.length === 0 && isRecognizing && (
        <div className="bg-white rounded-lg shadow-lg p-8 text-center">
          <p className="text-gray-600">Scanning for faces...</p>
          <p className="text-sm text-gray-500 mt-2">Students will appear here when recognized</p>
        </div>
      )}
    </div>
  );
}

export default CameraRecognition;
