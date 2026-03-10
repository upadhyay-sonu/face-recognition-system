import React, { useEffect, useRef, useState } from 'react';

export default function CameraDiagnostics() {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  
  const [logs, setLogs] = useState([]);
  const [cameraStatus, setCameraStatus] = useState('Idle');
  const [videoInfo, setVideoInfo] = useState({});
  const [testActive, setTestActive] = useState(false);
  const [framesSent, setFramesSent] = useState(0);

  const addLog = (message, type = 'info') => {
    console.log(message);
    setLogs((prev) => [...prev, { message, type, timestamp: new Date().toLocaleTimeString() }]);
  };

  const startCameraTest = async () => {
    addLog('🎥 Starting camera test...', 'info');
    setTestActive(true);

    try {
      addLog('📋 Requesting camera access...', 'info');
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'user',
          width: { ideal: 1280 },
          height: { ideal: 720 }
        },
        audio: false
      });

      addLog('✅ Camera access granted', 'success');
      setCameraStatus('Camera Ready');

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        addLog('📹 Stream attached to video element', 'info');

        // Wait for metadata
        videoRef.current.onloadedmetadata = () => {
          addLog('✓ Video metadata loaded', 'success');
          setVideoInfo({
            width: videoRef.current.videoWidth,
            height: videoRef.current.videoHeight,
            readyState: videoRef.current.readyState
          });
        };

        // Start frame capture after video is playing
        videoRef.current.onplay = () => {
          addLog('▶️ Video playback started', 'success');
          startFrameCapture();
        };
      }
    } catch (err) {
      addLog(`❌ Camera error: ${err.message}`, 'error');
      setCameraStatus('Error');
      setTestActive(false);
    }
  };

  const startFrameCapture = () => {
    addLog('🔄 Starting frame capture loop...', 'info');

    const captureInterval = setInterval(() => {
      const video = videoRef.current;
      const canvas = canvasRef.current;

      if (!video || !canvas) {
        addLog('❌ Video or canvas reference missing', 'error');
        clearInterval(captureInterval);
        return;
      }

      // Log video state
      const readyStateNames = {
        0: 'HAVE_NOTHING',
        1: 'HAVE_METADATA',
        2: 'HAVE_CURRENT_DATA',
        3: 'HAVE_FUTURE_DATA',
        4: 'HAVE_ENOUGH_DATA'
      };

      if (video.readyState !== video.HAVE_ENOUGH_DATA) {
        addLog(`⏳ Video not ready (state: ${readyStateNames[video.readyState]})`, 'warn');
        return;
      }

      try {
        // Capture frame
        const ctx = canvas.getContext('2d');
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;

        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const imageData = canvas.toDataURL('image/jpeg', 0.85);

        addLog(
          `📸 Frame captured: ${canvas.width}x${canvas.height} (${Math.round(imageData.length / 1024)}KB)`,
          'success'
        );

        // Send to backend
        sendFrameToBackend(imageData);

        setFramesSent((prev) => prev + 1);
      } catch (err) {
        addLog(`❌ Frame capture error: ${err.message}`, 'error');
        clearInterval(captureInterval);
      }
    }, 2000); // Every 2 seconds for testing

    return () => {
      clearInterval(captureInterval);
      addLog('🛑 Frame capture stopped', 'info');
    };
  };

  const sendFrameToBackend = async (imageData) => {
    addLog('📤 Sending frame to backend...', 'info');

    try {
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

      if (response.ok) {
        addLog(`✅ Backend response (200): Face recognized - ${data.name}`, 'success');
      } else if (response.status === 400) {
        addLog('⚠️ Backend response (400): No face detected', 'warn');
      } else if (response.status === 401) {
        addLog('⚠️ Backend response (401): Face not recognized', 'warn');
      } else {
        addLog(`⚠️ Backend response (${response.status}): ${data.detail}`, 'warn');
      }
    } catch (err) {
      addLog(`❌ Backend error: ${err.message}`, 'error');
    }
  };

  const stopTest = () => {
    addLog('🛑 Stopping camera test...', 'info');
    if (videoRef.current && videoRef.current.srcObject) {
      videoRef.current.srcObject.getTracks().forEach((track) => {
        track.stop();
        addLog(`Stopped ${track.kind} track`, 'info');
      });
    }
    setTestActive(false);
    setCameraStatus('Stopped');
  };

  const clearLogs = () => {
    setLogs([]);
    addLog('Logs cleared', 'info');
  };

  return (
    <div className="p-6 bg-gray-100 min-h-screen">
      <div className="max-w-6xl mx-auto">
        <h1 className="text-3xl font-bold mb-6">📷 Camera Diagnostics</h1>

        {/* Controls */}
        <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
          <div className="flex gap-4 flex-wrap mb-4">
            <button
              onClick={startCameraTest}
              disabled={testActive}
              className="bg-blue-600 text-white px-6 py-2 rounded-lg font-bold hover:bg-blue-700 disabled:opacity-50"
            >
              🎥 Start Test
            </button>
            <button
              onClick={stopTest}
              disabled={!testActive}
              className="bg-red-600 text-white px-6 py-2 rounded-lg font-bold hover:bg-red-700 disabled:opacity-50"
            >
              ⏹ Stop Test
            </button>
            <button
              onClick={clearLogs}
              className="bg-gray-600 text-white px-6 py-2 rounded-lg font-bold hover:bg-gray-700"
            >
              🗑 Clear Logs
            </button>
          </div>

          {/* Status */}
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
              <p className="text-sm text-gray-600">Camera Status</p>
              <p className="text-2xl font-bold text-blue-600">{cameraStatus}</p>
            </div>
            <div className="bg-green-50 p-4 rounded-lg border border-green-200">
              <p className="text-sm text-gray-600">Frames Captured</p>
              <p className="text-2xl font-bold text-green-600">{framesSent}</p>
            </div>
          </div>

          {/* Video Info */}
          {Object.keys(videoInfo).length > 0 && (
            <div className="mt-4 bg-gray-50 p-4 rounded-lg border border-gray-200">
              <p className="font-bold text-gray-800 mb-2">📹 Video Information</p>
              <div className="grid grid-cols-3 gap-4 text-sm">
                <div>
                  <span className="text-gray-600">Resolution:</span>
                  <p className="font-mono text-gray-800">
                    {videoInfo.width}x{videoInfo.height}
                  </p>
                </div>
                <div>
                  <span className="text-gray-600">Ready State:</span>
                  <p className="font-mono text-gray-800">{videoInfo.readyState}/4</p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Camera and Canvas */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          {/* Video */}
          <div className="bg-white rounded-lg shadow-lg p-6">
            <h2 className="text-xl font-bold mb-4">📹 Camera Feed</h2>
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="w-full rounded-lg bg-black border-2 border-blue-400"
            />
          </div>

          {/* Canvas */}
          <div className="bg-white rounded-lg shadow-lg p-6">
            <h2 className="text-xl font-bold mb-4">🖼️ Captured Frame</h2>
            <canvas
              ref={canvasRef}
              className="w-full rounded-lg bg-black border-2 border-green-400"
            />
          </div>
        </div>

        {/* Logs */}
        <div className="bg-white rounded-lg shadow-lg p-6">
          <h2 className="text-xl font-bold mb-4">📋 Diagnostic Logs</h2>
          <div className="bg-gray-900 text-white p-4 rounded-lg font-mono text-sm max-h-96 overflow-y-auto space-y-1">
            {logs.length === 0 ? (
              <p className="text-gray-500">No logs yet. Start the test to see diagnostic messages.</p>
            ) : (
              logs.map((log, idx) => (
                <div key={idx} className={`text-${
                  log.type === 'success' ? 'green-400' :
                  log.type === 'error' ? 'red-400' :
                  log.type === 'warn' ? 'yellow-400' :
                  'blue-400'
                }`}>
                  <span className="text-gray-500">[{log.timestamp}]</span> {log.message}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
