import React, { useEffect, useRef, useState } from 'react';
import { authService } from '../services/api';

export default function FaceRegistration({ studentId, onComplete }) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [stream, setStream] = useState(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [capturedImages, setCapturedImages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const REQUIRED_IMAGES = 5;

  // Start Camera
  useEffect(() => {
    const startCamera = async () => {
      try {
        const mediaStream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: 'user',
            width: { ideal: 640 },
            height: { ideal: 480 }
          },
          audio: false
        });

        if (videoRef.current) {
          videoRef.current.srcObject = mediaStream;
          setStream(mediaStream);
          setCameraActive(true);
        }
      } catch (err) {
        setError('❌ Camera access denied');
      }
    };

    startCamera();

    return () => {
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
      }
    };
  }, [stream]);

  // Capture Image
  const captureImage = () => {
    if (!videoRef.current || !canvasRef.current) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;

    if (video.readyState === video.HAVE_ENOUGH_DATA) {
      const ctx = canvas.getContext('2d');
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;

      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const imageData = canvas.toDataURL('image/jpeg', 0.9);

      setCapturedImages((prev) => [...prev, imageData]);
      setError('');
    }
  };

  // Submit Registration
  const submitRegistration = async () => {
    if (capturedImages.length < REQUIRED_IMAGES) {
      setError(`❌ Need at least ${REQUIRED_IMAGES} images`);
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await authService.faceRegister(studentId, capturedImages);
      setSuccess('✓ Face registration successful!');
      
      if (onComplete) {
        setTimeout(() => onComplete(true), 1500);
      }
    } catch (err) {
      setError(err.response?.data?.detail || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  // Remove Image
  const removeImage = (index) => {
    setCapturedImages((prev) => prev.filter((_, i) => i !== index));
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-blue-50 border-l-4 border-blue-600 p-4 rounded">
        <h3 className="text-lg font-bold text-gray-800">📷 Face Registration</h3>
        <p className="text-gray-600 text-sm mt-2">
          Capture {REQUIRED_IMAGES}-10 clear face images for registration
        </p>
      </div>

      {/* Error Message */}
      {error && (
        <div className="p-4 bg-red-100 border border-red-400 text-red-700 rounded-lg">
          {error}
        </div>
      )}

      {/* Success Message */}
      {success && (
        <div className="p-4 bg-green-100 border border-green-400 text-green-700 rounded-lg animate-pulse">
          {success}
        </div>
      )}

      {/* Camera Section */}
      <div className="bg-white rounded-lg shadow-lg overflow-hidden">
        <div className="relative bg-black">
          <video
            ref={videoRef}
            autoPlay
            playsInline
            className="w-full h-auto"
            style={{ maxHeight: '400px' }}
          />

          {/* Face Frame */}
          <div className="absolute inset-0 border-4 border-blue-400 opacity-50 pointer-events-none" />

          {/* Status Badge */}
          <div className="absolute top-3 left-3 bg-black bg-opacity-70 text-white px-3 py-1 rounded text-sm font-bold">
            {cameraActive ? '🔴 Ready' : '⚫ Initializing'}
          </div>

          {/* Image Count */}
          <div className="absolute top-3 right-3 bg-black bg-opacity-70 text-white px-3 py-1 rounded text-sm">
            {capturedImages.length}/{REQUIRED_IMAGES}
          </div>
        </div>

        <canvas ref={canvasRef} style={{ display: 'none' }} />

        {/* Instructions */}
        <div className="p-4 space-y-3">
          <ul className="text-sm text-gray-700 space-y-2">
            <li>✓ Position face in center</li>
            <li>✓ Ensure good lighting</li>
            <li>✓ Look directly at camera</li>
            <li>✓ Capture multiple angles</li>
          </ul>

          <button
            onClick={captureImage}
            disabled={!cameraActive || loading}
            className="w-full bg-blue-600 text-white font-bold py-2 rounded hover:bg-blue-700 transition disabled:opacity-50"
          >
            📸 Capture Image ({capturedImages.length}/{REQUIRED_IMAGES})
          </button>
        </div>
      </div>

      {/* Captured Images Preview */}
      {capturedImages.length > 0 && (
        <div className="bg-white rounded-lg shadow-lg p-4">
          <h4 className="font-bold text-gray-800 mb-3">Captured Images ({capturedImages.length})</h4>
          <div className="grid grid-cols-3 gap-3">
            {capturedImages.map((img, idx) => (
              <div key={idx} className="relative group">
                <img
                  src={img}
                  alt={`Face ${idx + 1}`}
                  className="w-full h-24 object-cover rounded border-2 border-blue-600"
                />
                <button
                  onClick={() => removeImage(idx)}
                  className="absolute top-1 right-1 bg-red-600 text-white rounded-full w-6 h-6 flex items-center justify-center opacity-0 group-hover:opacity-100 transition text-xs font-bold"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Submit Button */}
      {capturedImages.length >= REQUIRED_IMAGES && (
        <button
          onClick={submitRegistration}
          disabled={loading}
          className="w-full bg-green-600 text-white font-bold py-3 rounded-lg hover:bg-green-700 transition disabled:opacity-50"
        >
          {loading ? '🔄 Registering...' : '✓ Complete Registration'}
        </button>
      )}

      {/* Progress Bar */}
      <div className="w-full bg-gray-200 rounded-full h-2">
        <div
          className="bg-blue-600 h-2 rounded-full transition-all"
          style={{
            width: `${Math.min((capturedImages.length / REQUIRED_IMAGES) * 100, 100)}%`
          }}
        />
      </div>
      <p className="text-center text-sm text-gray-600">
        {capturedImages.length < REQUIRED_IMAGES
          ? `Capture ${REQUIRED_IMAGES - capturedImages.length} more images`
          : '✓ Ready to register'}
      </p>
    </div>
  );
}
