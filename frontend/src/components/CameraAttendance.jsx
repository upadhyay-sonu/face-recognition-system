/**
 * Camera Attendance Component
 * Continuously captures frames from camera for real-time attendance marking
 * Sends frames to backend for face detection and recognition
 */

import React, { useEffect, useRef, useState } from 'react';

function CameraAttendance({ sessionId, onFrameCapture, loading = false }) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [stream, setStream] = useState(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [error, setError] = useState('');
  const [frameCount, setFrameCount] = useState(0);
  const [fps, setFps] = useState(0);
  const frameCountRef = useRef(0);
  const fpsTimerRef = useRef(null);

  // ============ INITIALIZE CAMERA ============
  useEffect(() => {
    const initCamera = async () => {
      try {
        const mediaStream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: 'user',
            width: { ideal: 640 },
            height: { ideal: 480 },
          },
          audio: false,
        });

        if (videoRef.current) {
          videoRef.current.srcObject = mediaStream;
          setStream(mediaStream);
          setCameraActive(true);
          setError('');
        }
      } catch (err) {
        const errorMsg = 'Camera access denied: ' + err.message;
        setError(errorMsg);
      }
    };

    initCamera();

    return () => {
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
      }
    };
  }, [stream]);

  // ============ CONTINUOUS FRAME CAPTURE ============
  useEffect(() => {
    if (!cameraActive || !videoRef.current || !canvasRef.current || loading) {
      return;
    }

    const captureFrame = () => {
      const video = videoRef.current;
      const canvas = canvasRef.current;

      if (video.readyState === video.HAVE_ENOUGH_DATA) {
        const context = canvas.getContext('2d');

        // Set canvas size
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;

        // Draw video frame
        context.drawImage(video, 0, 0, canvas.width, canvas.height);

        // Convert to base64 JPEG
        const imageData = canvas.toDataURL('image/jpeg', 0.85);

        // Send to parent
        if (onFrameCapture && imageData) {
          onFrameCapture(imageData);
        }

        // Update frame count
        frameCountRef.current += 1;
        setFrameCount((prev) => prev + 1);
      }

      // Continue capturing
      requestAnimationFrame(captureFrame);
    };

    // Start frame capture loop
    const animationId = requestAnimationFrame(captureFrame);

    return () => cancelAnimationFrame(animationId);
  }, [cameraActive, onFrameCapture, loading]);

  // ============ CALCULATE FPS ============
  useEffect(() => {
    const timer = setInterval(() => {
      setFps(frameCountRef.current);
      frameCountRef.current = 0;
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  return (
    <div className="space-y-3">
      {/* Error */}
      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-3 py-2 rounded text-sm">
          {error}
        </div>
      )}

      {/* Video Feed */}
      <div className="relative bg-black rounded-lg overflow-hidden">
        <video
          ref={videoRef}
          autoPlay
          playsInline
          className="w-full h-auto"
          style={{ maxHeight: '300px' }}
        />

        {/* Border */}
        <div className="absolute inset-0 border-2 border-purple-400 opacity-50 pointer-events-none rounded-lg" />

        {/* Status Indicator */}
        <div className="absolute top-2 left-2 flex items-center gap-2 bg-black bg-opacity-60 text-white px-2 py-1 rounded text-xs font-semibold">
          <span className={`w-2 h-2 rounded-full ${cameraActive ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`} />
          {cameraActive ? 'Recording' : 'Inactive'}
        </div>

        {/* FPS Counter */}
        <div className="absolute top-2 right-2 bg-black bg-opacity-60 text-white px-2 py-1 rounded text-xs font-semibold">
          {fps} FPS
        </div>

        {/* Frame Counter */}
        <div className="absolute bottom-2 left-2 bg-black bg-opacity-60 text-white px-2 py-1 rounded text-xs">
          Frames: {frameCount}
        </div>
      </div>

      {/* Hidden Canvas */}
      <canvas ref={canvasRef} style={{ display: 'none' }} />

      {/* Info */}
      <div className="bg-gray-100 rounded-lg p-2 text-xs text-gray-700 space-y-1">
        <p><strong>📸 Status:</strong> {cameraActive ? 'Capturing frames continuously' : 'Camera initializing'}</p>
        <p><strong>🎬 Frame Rate:</strong> {fps} frames per second</p>
        <p><strong>📊 Total Frames:</strong> {frameCount}</p>
      </div>
    </div>
  );
}

export default CameraAttendance;
