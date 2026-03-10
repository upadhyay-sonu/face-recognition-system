import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { authService } from "../services/api";

export default function CameraLogin({ onSuccess, onError, loading = false }) {
  const navigate = useNavigate();
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const captureIntervalRef = useRef(null);
  const videoReadyRef = useRef(false);

  const [cameraActive, setCameraActive] = useState(false);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [frameCount, setFrameCount] = useState(0);
  const [processing, setProcessing] = useState(false);
  const [attendanceMarked, setAttendanceMarked] = useState(false);
  const processedFramesRef = useRef(new Set());

  // Start Camera
  useEffect(() => {
    console.log("🎥 Starting camera...");
    const startCamera = async () => {
      try {
        const mediaStream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: "user",
            width: { ideal: 640 },
            height: { ideal: 480 },
          },
          audio: false,
        });

        console.log("✓ Camera stream obtained");

        if (videoRef.current) {
          videoRef.current.srcObject = mediaStream;

          // Wait for video to be ready
          const handleCanPlay = () => {
            console.log("✓ Video ready to play");
            videoReadyRef.current = true;
            setCameraActive(true);
          };

          videoRef.current.addEventListener("canplay", handleCanPlay, {
            once: true,
          });
        }
      } catch (err) {
        console.error("❌ Camera error:", err);
        const errorMsg =
          "❌ Camera access denied. Please allow camera permission.";
        setError(errorMsg);
        if (onError) onError(errorMsg);
      }
    };

    startCamera();

    return () => {
      console.log("🔴 Stopping camera...");
      if (videoRef.current && videoRef.current.srcObject) {
        videoRef.current.srcObject.getTracks().forEach((track) => {
          track.stop();
        });
      }
      if (captureIntervalRef.current) {
        clearInterval(captureIntervalRef.current);
      }
      setCameraActive(false);
    };
  }, [onError]);

  // Auto-Capture Frames and Send for Face Recognition
  useEffect(() => {
    if (
      !cameraActive ||
      !videoReadyRef.current ||
      !videoRef.current ||
      !canvasRef.current ||
      loading
    ) {
      console.log("⏸ Skipping capture setup - camera not ready");
      return;
    }

    console.log("🔄 Starting frame capture loop...");

    captureIntervalRef.current = setInterval(async () => {
      const video = videoRef.current;
      const canvas = canvasRef.current;

      if (!video || !canvas) return;

      // Check if video has enough data
      if (video.readyState !== video.HAVE_ENOUGH_DATA) {
        console.log("⏳ Video not ready, skipping frame");
        return;
      }

      try {
        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;

        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const imageData = canvas.toDataURL("image/jpeg", 0.9);

        setFrameCount((prev) => prev + 1);
        console.log(`📸 Frame captured (${canvas.width}x${canvas.height})`);

        // Skip processing the same frame multiple times
        if (processedFramesRef.current.has(imageData)) {
          console.log("⏭ Skipping duplicate frame");
          return;
        }

        processedFramesRef.current.add(imageData);
        if (processedFramesRef.current.size > 5) {
          const firstEntry = processedFramesRef.current.values().next().value;
          processedFramesRef.current.delete(firstEntry);
        }

        // Send to backend for face recognition login
        if (!processing && !attendanceMarked) {
          setProcessing(true);
          console.log("📤 Sending frame to backend for face recognition...");

          try {
            const response = await authService.faceLogin(imageData);

            console.log("📥 Backend response:", response.data);

            if (response && response.data && response.data.token) {
              // Success! Face recognized and attendance marked
              console.log("✅ Face login successful!");
              console.log("✅ Attendance marked!");

              // Mark that attendance has been processed
              setAttendanceMarked(true);

              // Show success message
              setSuccessMessage(
                "👤 Face recognized\n🎓 Attendance marked successfully",
              );

              // Stop camera immediately
              if (videoRef.current && videoRef.current.srcObject) {
                videoRef.current.srcObject.getTracks().forEach((track) => {
                  track.stop();
                });
              }
              if (captureIntervalRef.current) {
                clearInterval(captureIntervalRef.current);
              }

              // Store token and user info in localStorage
              localStorage.setItem("accessToken", response.data.token);
              localStorage.setItem("token", response.data.token);
              localStorage.setItem(
                "user",
                JSON.stringify({
                  user_id: response.data.user_id,
                  student_id: response.data.student_id,
                  name: response.data.name,
                  email: response.data.email,
                  role: response.data.role,
                }),
              );

              setProcessing(false);

              // Redirect to dashboard after 2 seconds
              setTimeout(() => {
                if (onSuccess) {
                  onSuccess(response.data);
                }
                navigate("/student/dashboard");
              }, 2000);
            }
          } catch (err) {
            // Silent failures for frames where face is not recognized
            const errorMsg = err.response?.data?.detail || "";
            if (
              !errorMsg.includes("No face") &&
              !errorMsg.includes("not recognized")
            ) {
              console.error("❌ Face recognition error:", errorMsg);
            }
            setProcessing(false);
          }
        }
      } catch (err) {
        console.error("❌ Frame capture error:", err);
      }
    }, 1500); // Every 1.5 seconds to avoid too many requests

    return () => {
      if (captureIntervalRef.current) {
        clearInterval(captureIntervalRef.current);
        console.log("🛑 Stopped frame capture loop");
      }
    };
  }, [cameraActive, loading, processing, onSuccess]);

  return (
    <div className="space-y-4">
      {/* Error */}
      {error && (
        <div className="p-3 bg-red-100 border border-red-400 text-red-700 rounded-lg text-sm">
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
          style={{ maxHeight: "350px" }}
        />

        {/* Face Detection Frame */}
        <div className="absolute inset-0 border-4 border-blue-400 opacity-50 rounded-lg pointer-events-none" />

        {/* Status Badge */}
        <div className="absolute top-3 left-3 bg-black bg-opacity-60 text-white px-3 py-1 rounded text-sm font-semibold">
          {attendanceMarked
            ? "✅ Success!"
            : processing
              ? "🔄 Recognizing..."
              : cameraActive
                ? "🔴 Recording"
                : "⚫ Initializing"}
        </div>

        {/* Frame Count */}
        <div className="absolute top-3 right-3 bg-black bg-opacity-60 text-white px-3 py-1 rounded text-sm">
          📊 {frameCount} frames
        </div>
      </div>

      {/* Hidden Canvas */}
      <canvas ref={canvasRef} style={{ display: "none" }} />

      {/* Instructions */}
      <div className="bg-gray-100 p-4 rounded-lg text-sm space-y-2">
        <p className="font-semibold text-gray-800">📸 Instructions:</p>
        <ul className="text-gray-700 space-y-1 ml-2">
          <li>✓ Position your face in the center</li>
          <li>✓ Ensure good lighting on your face</li>
          <li>✓ Look directly at the camera</li>
          <li>✓ System automatically captures frames</li>
        </ul>
      </div>

      {/* Status */}
      <div className="text-center text-xs text-gray-600 p-2">
        {loading ? (
          <span className="text-blue-600 font-semibold">
            🔄 Processing face...
          </span>
        ) : (
          <span>Frames captured: {frameCount}</span>
        )}
      </div>
    </div>
  );
}
