/**
 * Face Registration Component
 * Captures student face images for attendance system
 */

import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { faceService } from '../../services/api';

function FaceRegistration() {
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.auth);
  const videoRef = useRef(null);
  const canvasRef = useRef(null);

  const [stream, setStream] = useState(null);
  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [step, setStep] = useState('ready'); // ready, capturing, uploading, completed

  useEffect(() => {
    return () => {
      // Clean up stream
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
      }
    };
  }, [stream]);

  const startCamera = async () => {
    try {
      setError('');
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user' },
      });
      setStream(mediaStream);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
      setStep('capturing');
    } catch (err) {
      setError('Cannot access camera. Please check permissions.');
    }
  };

  const captureImage = () => {
    if (videoRef.current && canvasRef.current && images.length < 30) {
      const context = canvasRef.current.getContext('2d');
      context.drawImage(videoRef.current, 0, 0, 320, 240);
      const imageData = canvasRef.current.toDataURL('image/jpeg');
      setImages([...images, imageData]);
      setSuccess(`Image ${images.length + 1}/30 captured`);

      if (images.length + 1 >= 20) {
        setTimeout(() => setSuccess(''), 2000);
      }
    }
  };

  const removeImage = (index) => {
    setImages(images.filter((_, i) => i !== index));
  };

  const uploadFaceData = async () => {
    if (images.length < 20) {
      setError('Please capture at least 20 images');
      return;
    }

    setLoading(true);
    setError('');
    setStep('uploading');

    try {
      await faceService.completeFaceRegistration(user.id, images);
      setSuccess('Face registration completed successfully!');
      setStep('completed');

      setTimeout(() => {
        navigate('/student');
      }, 2000);
    } catch (err) {
      setError(
        err.response?.data?.detail || 'Failed to register face. Please try again.'
      );
      setStep('capturing');
    } finally {
      setLoading(false);
    }
  };

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
      setStream(null);
      setStep('ready');
    }
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-800 mb-2">
            Face Registration
          </h1>
          <p className="text-gray-600">
            Capture 20-30 clear face images for the attendance system
          </p>
        </div>

        {/* Error/Success Messages */}
        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-6">
            {error}
          </div>
        )}

        {success && (
          <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded mb-6">
            {success}
          </div>
        )}

        {/* Camera Section */}
        <div className="card mb-8">
          <div className="aspect-video bg-black rounded-lg overflow-hidden mb-4 flex items-center justify-center">
            {stream ? (
              <video
                ref={videoRef}
                autoPlay
                playsInline
                className="w-full h-full"
              />
            ) : (
              <div className="text-white text-center">
                <p className="text-2xl mb-2">📷</p>
                <p>Camera not started</p>
              </div>
            )}
          </div>

          {/* Canvas for image capture */}
          <canvas
            ref={canvasRef}
            width="320"
            height="240"
            style={{ display: 'none' }}
          ></canvas>

          {/* Camera Controls */}
          <div className="flex gap-4 flex-wrap">
            {!stream ? (
              <button
                onClick={startCamera}
                className="btn-primary flex-1"
                disabled={loading}
              >
                Start Camera
              </button>
            ) : (
              <>
                <button
                  onClick={captureImage}
                  className="btn-primary flex-1"
                  disabled={images.length >= 30 || loading}
                >
                  Capture Image ({images.length}/30)
                </button>
                <button
                  onClick={stopCamera}
                  className="btn-secondary flex-1"
                  disabled={loading}
                >
                  Stop Camera
                </button>
              </>
            )}
          </div>
        </div>

        {/* Captured Images Gallery */}
        {images.length > 0 && (
          <div className="card mb-8">
            <h3 className="text-xl font-semibold mb-4">
              Captured Images ({images.length}/30)
            </h3>
            <div className="grid grid-cols-4 gap-4">
              {images.map((img, index) => (
                <div key={index} className="relative">
                  <img
                    src={img}
                    alt={`Capture ${index + 1}`}
                    className="w-full h-24 object-cover rounded-lg"
                  />
                  <button
                    onClick={() => removeImage(index)}
                    className="absolute top-1 right-1 bg-red-600 text-white rounded-full w-6 h-6 flex items-center justify-center"
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>

            {/* Upload Button */}
            {images.length >= 20 && (
              <button
                onClick={uploadFaceData}
                className="btn-primary w-full mt-6"
                disabled={loading}
              >
                {loading ? 'Processing...' : 'Submit Face Registration'}
              </button>
            )}
          </div>
        )}

        {/* Instructions */}
        <div className="card bg-blue-50 border-l-4 border-blue-600">
          <h3 className="font-semibold text-gray-800 mb-3">
            📋 Instructions
          </h3>
          <ul className="text-gray-700 space-y-2 text-sm">
            <li>✓ Ensure good lighting and clear face visibility</li>
            <li>✓ Face should occupy most of the frame</li>
            <li>✓ Vary angles slightly between captures</li>
            <li>✓ Capture at least 20 images for accuracy</li>
            <li>✓ Remove images with closed eyes or poor visibility</li>
            <li>✓ Process takes a moment after submission</li>
          </ul>
        </div>
      </div>
    </div>
  );
}

export default FaceRegistration;
