/**
 * Camera Authentication Component
 * Captures user face for login or attendance marking
 * Streams camera feed and converts to base64 for backend
 */

import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

function CameraAuth({ onSuccess, onError, loading = false }) {
  const navigate = useNavigate();
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [stream, setStream] = useState(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [captureCount, setCaptureCount] = useState(0);
  const [processing, setProcessing] = useState(false);
  const [attendanceMarked, setAttendanceMarked] = useState(false);
  const [showRegisterBtn, setShowRegisterBtn] = useState(false);
  const [registrationFrames, setRegistrationFrames] = useState([]);
  const [registering, setRegistering] = useState(false);
  const [userName, setUserName] = useState("");
  const [userEmail, setUserEmail] = useState("");

  // Initialize camera
  useEffect(() => {
    const initCamera = async () => {
      try {
        // Request camera permission
        const mediaStream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: "user",
            width: { ideal: 640 },
            height: { ideal: 480 },
          },
          audio: false,
        });

        // Set video element source
        if (videoRef.current) {
          videoRef.current.srcObject = mediaStream;
          setStream(mediaStream);
          setCameraActive(true);
        }
      } catch (err) {
        const errorMsg =
          "Camera access denied. Please allow camera permission.";
        setError(errorMsg);
        if (onError) onError(errorMsg);
      }
    };

    initCamera();

    // Cleanup: Stop camera on unmount
    return () => {
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
      }
    };
  }, [onError, stream]);

  // ============ SEND FRAME TO BACKEND ============
  const sendFrameToBackend = async (imageData) => {
    try {
      const response = await fetch("http://localhost:8000/api/auth/face-login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          image: imageData,
        }),
      });

      const data = await response.json();

      // Check if face was recognized and user logged in
      if (response.ok && data.token) {
        console.log("✅ Face recognized!");
        console.log("✅ Attendance marked!");

        setSuccessMessage(
          "👤 Face recognized\n🎓 Attendance marked\nLogging in...",
        );

        // Stop camera
        if (stream) {
          stream.getTracks().forEach((track) => track.stop());
        }

        // Store token and user info
        localStorage.setItem("token", data.token || data.access_token);
        localStorage.setItem("accessToken", data.token || data.access_token);
        localStorage.setItem(
          "user",
          JSON.stringify({
            name: data.name,
            email: data.email,
            user_id: data.user_id || data.student_id,
            role: data.role,
          }),
        );

        // Mark attendance as processed
        setAttendanceMarked(true);

        // Redirect after 2 seconds
        setTimeout(() => {
          navigate("/student/dashboard");
        }, 2000);

        return true;
      } else if (!response.ok && response.status === 401) {
        // Face not recognized
        console.log("📸 Unknown face - ready to register");
        // Show register button if we have enough frames
        if (registrationFrames.length >= 5) {
          setShowRegisterBtn(true);
        }
        return false;
      }
      return false;
    } catch (err) {
      const errorMsg = err.message || "";
      if (!errorMsg.includes("No face")) {
        console.error("❌ Error checking face:", err);
      }
      return false;
    }
  };

  // ============ CAPTURE FACE FRAME ============
  const captureFrame = async () => {
    if (
      !videoRef.current ||
      !canvasRef.current ||
      processing ||
      attendanceMarked
    ) {
      return;
    }

    try {
      setProcessing(true);
      const canvas = canvasRef.current;
      const context = canvas.getContext("2d");

      // Set canvas size to match video
      canvas.width = videoRef.current.videoWidth;
      canvas.height = videoRef.current.videoHeight;

      // Draw current frame from video to canvas
      context.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);

      // Convert canvas to base64 JPEG image
      const imageData = canvas.toDataURL("image/jpeg", 0.9);

      // Increment capture count
      setCaptureCount((prev) => prev + 1);

      // Accumulate frames for registration (max 10)
      setRegistrationFrames((prev) => {
        if (prev.length < 10) {
          return [...prev, imageData];
        }
        return prev;
      });

      // Send frame to backend for face recognition
      const recognized = await sendFrameToBackend(imageData);

      if (recognized) {
        // User recognized and logged in
        return;
      }

      // Flash effect
      canvas.style.opacity = "0.5";
      setTimeout(() => {
        canvas.style.opacity = "0";
      }, 200);
    } catch (err) {
      const errorMsg = "Failed to capture frame: " + err.message;
      setError(errorMsg);
      if (onError) onError(errorMsg);
    } finally {
      setProcessing(false);
    }
  };

  // ============ AUTO CAPTURE MODE ============
  // Automatically capture face every 2 seconds
  useEffect(() => {
    if (!cameraActive || processing || loading || attendanceMarked) {
      return;
    }

    const interval = setInterval(() => {
      captureFrame();
    }, 2000); // Capture every 2 seconds

    return () => clearInterval(interval);
  }, [cameraActive, processing, loading, attendanceMarked]);

  // ============ MANUAL CAPTURE ============
  const handleManualCapture = () => {
    captureFrame();
  };

  // ============ REGISTRATION HANDLER ============
  const handleRegisterUser = async () => {
    if (!userName.trim() || !userEmail.trim()) {
      setError("Please enter both name and email");
      return;
    }

    if (registrationFrames.length < 5) {
      setError("Need at least 5 frames to register");
      return;
    }

    setRegistering(true);
    setError("");

    try {
       const response = await fetch("http://localhost:8000/api/auth/register-face", {
         method: "POST",
         headers: {
           "Content-Type": "application/json",
         },
         body: JSON.stringify({
           name: userName,
           email: userEmail,
           frames: registrationFrames.slice(-10), // Last 10 frames
         }),
       });

       const data = await response.json();

       if (!response.ok) {
         setError(data.detail || "Registration failed");
         setRegistering(false);
         return;
       }

       if (data && (data.token || data.access_token)) {
         console.log("✅ User registered successfully!");
         console.log("✅ Attendance marked!");

         setSuccessMessage(
           "👤 User Registered Successfully\n🎓 Attendance Marked\nLogging in...",
         );

         // Stop camera
         if (stream) {
           stream.getTracks().forEach((track) => track.stop());
         }

         // Store token and user info
         const authToken = data.token || data.access_token;
         localStorage.setItem("token", authToken);
         localStorage.setItem("accessToken", authToken);
         localStorage.setItem(
           "user",
           JSON.stringify({
             user_id: data.user_id,
             name: data.name,
             email: data.email,
             role: data.role || "student",
           }),
         );

        setShowRegisterBtn(false);
        setAttendanceMarked(true);

        // Redirect after 2 seconds
        setTimeout(() => {
          navigate("/student/dashboard");
        }, 2000);
      }
    } catch (err) {
      setError("Registration error: " + err.message);
      console.error("Registration error:", err);
      setRegistering(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Error Message */}
      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded text-sm">
          {error}
        </div>
      )}

      {/* Success Message */}
      {successMessage && (
        <div className="p-4 bg-green-100 border border-green-400 text-green-700 rounded-lg text-center font-semibold whitespace-pre-line">
          {successMessage}
        </div>
      )}

      {/* Video Feed */}
      <div className="relative bg-black rounded-lg overflow-hidden">
        <video
          ref={videoRef}
          autoPlay
          playsInline
          className="w-full h-auto"
          style={{ maxHeight: "400px" }}
        />

        {/* Capture Overlay */}
        <div className="absolute inset-0 border-4 border-yellow-400 opacity-30 pointer-events-none rounded-lg" />

        {/* Capture Indicator */}
        {processing && (
          <div className="absolute inset-0 bg-yellow-400 opacity-20 flex items-center justify-center">
            <div className="animate-pulse">
              <div className="w-16 h-16 bg-yellow-400 rounded-full opacity-75" />
            </div>
          </div>
        )}

        {/* Status Badge */}
        <div className="absolute top-4 left-4 bg-black bg-opacity-50 text-white px-3 py-1 rounded text-sm font-semibold">
          {attendanceMarked
            ? "✅ Success!"
            : cameraActive
              ? "🔴 Recording"
              : "⚫ Initializing"}
        </div>

        {/* Capture Count Badge */}
        <div className="absolute top-4 right-4 bg-blue-600 text-white px-3 py-1 rounded text-sm font-semibold">
          Frames: {captureCount}
        </div>
      </div>

      {/* Hidden Canvas for Frame Capture */}
      <canvas ref={canvasRef} style={{ display: "none" }} />

      {/* Instructions */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-sm">
        <p className="text-gray-800">
          <strong>📸 Instructions:</strong>
        </p>
        <ul className="text-gray-700 mt-2 space-y-1 list-disc list-inside text-xs">
          <li>Position your face clearly in the center</li>
          <li>Ensure good lighting on your face</li>
          <li>Look directly at the camera</li>
          <li>Frames are captured automatically every 2 seconds</li>
          <li>Or click "Capture" button for manual capture</li>
        </ul>
      </div>

      {/* Manual Capture Button */}
      {!showRegisterBtn && (
        <button
          type="button"
          onClick={handleManualCapture}
          disabled={!cameraActive || processing || loading}
          className="w-full bg-yellow-500 hover:bg-yellow-600 text-white font-semibold py-2 px-4 rounded transition disabled:opacity-50 flex items-center justify-center gap-2"
        >
          {processing ? (
            <>
              <span className="animate-spin">⏳</span>
              Processing...
            </>
          ) : (
            <>📷 Capture Now</>
          )}
        </button>
      )}

      {/* Register Button - Shown when face not recognized */}
      {showRegisterBtn && !attendanceMarked && (
        <div className="space-y-3 bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">
              Full Name
            </label>
            <input
              type="text"
              value={userName}
              onChange={(e) => setUserName(e.target.value)}
              placeholder="Enter your full name"
              className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">
              Email
            </label>
            <input
              type="email"
              value={userEmail}
              onChange={(e) => setUserEmail(e.target.value)}
              placeholder="Enter your email"
              className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <button
            type="button"
            onClick={handleRegisterUser}
            disabled={registering || !userName.trim() || !userEmail.trim()}
            className="w-full bg-green-600 hover:bg-green-700 text-white font-semibold py-2 px-4 rounded transition disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {registering ? (
              <>
                <span className="animate-spin">⏳</span>
                Registering...
              </>
            ) : (
              <>👤 Register User</>
            )}
          </button>
          <p className="text-xs text-gray-600 text-center">
            Frames captured: {registrationFrames.length}/10
          </p>
        </div>
      )}

      {/* Info */}
      <p className="text-xs text-gray-600 text-center">
        Automatic captures: {captureCount} | Frames for registration:{" "}
        {registrationFrames.length}
      </p>
    </div>
  );
}

export default CameraAuth;
