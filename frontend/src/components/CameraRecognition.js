/**
 * Camera Recognition Component
 * Live camera feed with face recognition
 */

import React, { useState, useEffect, useRef } from 'react';
import recognitionService from '../services/recognitionService';

function CameraRecognition({
  sessionId,
  onRecognition,
  onError,
  isActive = true,
  threshold = 0.6,
  captureInterval = 1000,
}) {
  const videoRef = useRef(null);
  const shouldContinueRef = useRef(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState(null);
  const [recognizingStudents, setRecognizingStudents] = useState([]);
  const [isRecognizing, setIsRecognizing] = useState(false);

  /**
   * Initialize camera on mount
   */
  useEffect(() => {
    if (!isActive) return;

    const initCamera = async () => {
      try {
        setCameraError(null);
        await recognitionService.startCamera(videoRef.current);
        setCameraActive(true);
      } catch (error) {
        setCameraError(error.message);
        console.error('Camera initialization error:', error);
      }
    };

    initCamera();

    return () => {
      recognitionService.stopCamera();
      setCameraActive(false);
    };
  }, [isActive]);

  /**
   * Handle recognition results
   */
  const handleRecognition = (result) => {
    if (result.success && result.student_id) {
      // Add to recognized list
      setRecognizingStudents((prev) => {
        const exists = prev.find((s) => s.student_id === result.student_id);
        if (exists) {
          // Update existing
          return prev.map((s) =>
            s.student_id === result.student_id ? result : s
          );
        }
        // Add new
        return [result, ...prev].slice(0, 20); // Keep last 20
      });

      // Notify parent
      if (onRecognition) {
        onRecognition(result);
      }
    }
  };

  /**
   * Start continuous recognition
   */
  const handleStartRecognition = async () => {
    if (!cameraActive || !sessionId) {
      setCameraError('Camera not ready or session not found');
      return;
    }

    setIsRecognizing(true);
    shouldContinueRef.current = true;

    try {
      // Continuous recognition loop
      while (shouldContinueRef.current) {
        try {
          // Capture frame
          const frameBase64 = recognitionService.captureFrame(videoRef.current);

          // Send to backend for recognition
          const result = await recognitionService.recognizeFromBase64Image(
            frameBase64,
            sessionId,
            threshold
          );

          // Handle recognized students
          if (result.success && result.recognized && result.recognized.length > 0) {
            result.recognized.forEach((student) => {
              handleRecognition({
                success: true,
                student_id: student.student_id,
                status: student.status,
                confidence_score: student.confidence,
                timestamp: new Date(),
              });
            });
          }
        } catch (error) {
          console.debug('Recognition attempt failed:', error.message);
        }

        // Wait before next capture
        await new Promise((resolve) => setTimeout(resolve, captureInterval));
      }
    } catch (error) {
      setCameraError(error.message);
      if (onError) onError(error);
    } finally {
      setIsRecognizing(false);
    }
  };

  /**
   * Stop continuous recognition
   */
  const handleStopRecognition = () => {
    shouldContinueRef.current = false;
    setIsRecognizing(false);
  };

  return (
    <div className="card">
      <div className="mb-6">
        <h3 className="text-xl font-semibold mb-4">Live Camera Feed</h3>

        {/* Camera Error */}
        {cameraError && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
            <p className="font-semibold">Camera Error</p>
            <p className="text-sm">{cameraError}</p>
          </div>
        )}

        {/* Video Element */}
        <div className="relative bg-black rounded-lg overflow-hidden mb-4">
          <video
            ref={videoRef}
            autoPlay
            playsInline
            width="100%"
            className="w-full h-auto"
            style={{ maxHeight: '480px' }}
          />

          {/* Status Indicator */}
          <div className="absolute top-4 right-4 flex items-center">
            <div
              className={`w-3 h-3 rounded-full mr-2 ${
                cameraActive ? 'bg-green-500 animate-pulse' : 'bg-red-500'
              }`}
            />
            <span className="text-white text-sm font-semibold">
              {cameraActive ? 'Camera On' : 'Camera Off'}
            </span>
          </div>

          {/* Recognition Status */}
          {isRecognizing && (
            <div className="absolute bottom-4 left-4">
              <div className="flex items-center bg-blue-600 text-white px-3 py-2 rounded">
                <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent mr-2" />
                <span className="text-sm font-semibold">Recognizing...</span>
              </div>
            </div>
          )}
        </div>

        {/* Camera Controls */}
        <div className="flex gap-3 mb-4">
          {!cameraActive && (
            <button
              onClick={() => {
                const initCamera = async () => {
                  try {
                    setCameraError(null);
                    await recognitionService.startCamera(videoRef.current);
                    setCameraActive(true);
                  } catch (error) {
                    setCameraError(error.message);
                  }
                };
                initCamera();
              }}
              className="btn-primary flex-1"
            >
              Enable Camera
            </button>
          )}

          {cameraActive && !isRecognizing && (
            <button
              onClick={handleStartRecognition}
              disabled={!sessionId}
              className="btn-success flex-1"
            >
              Start Recognition
            </button>
          )}

          {isRecognizing && (
            <button
              onClick={handleStopRecognition}
              className="btn-danger flex-1"
            >
              Stop Recognition
            </button>
          )}
        </div>

        {/* Settings */}
        <div className="bg-gray-50 p-4 rounded">
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <label className="block text-gray-600 mb-1">
                Recognition Threshold
              </label>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                defaultValue={threshold}
                className="w-full"
              />
              <p className="text-xs text-gray-500 mt-1">
                {(threshold * 100).toFixed(0)}% confidence
              </p>
            </div>
            <div>
              <label className="block text-gray-600 mb-1">
                Capture Interval (ms)
              </label>
              <input
                type="number"
                min="500"
                max="5000"
                step="100"
                defaultValue={captureInterval}
                className="w-full px-3 py-2 border rounded"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Recognized Students List */}
      {recognizingStudents.length > 0 && (
        <div>
          <h4 className="text-lg font-semibold mb-3">Recognized Students</h4>
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {recognizingStudents.map((student, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between bg-green-50 border border-green-200 p-3 rounded"
              >
                <div className="flex-1">
                  <p className="font-semibold text-green-800">
                    {student.student_id}
                  </p>
                  <p className="text-xs text-green-600">
                    {new Date(student.timestamp).toLocaleTimeString()}
                  </p>
                </div>
                <div className="text-right">
                  <span
                    className={`px-2 py-1 rounded text-xs font-semibold ${
                      student.status === 'present'
                        ? 'bg-green-600 text-white'
                        : 'bg-yellow-600 text-white'
                    }`}
                  >
                    {student.status.toUpperCase()}
                  </span>
                  <p className="text-xs text-gray-600 mt-1">
                    {(student.confidence_score * 100).toFixed(1)}%
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default CameraRecognition;
