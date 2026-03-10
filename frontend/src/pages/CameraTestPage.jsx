import React, { useState } from 'react';
import CameraModule from '../components/CameraModule';
import CameraDiagnostics from '../components/CameraDiagnostics';

/**
 * Camera Test Page
 * Complete testing interface for all camera functionalities
 */
export default function CameraTestPage() {
  const [activeTest, setActiveTest] = useState('login');

  return (
    <div className="min-h-screen bg-gray-900 text-white p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2">📷 Camera System Test</h1>
          <p className="text-gray-400">Complete testing interface for face recognition camera pipeline</p>
        </div>

        {/* Test Selection */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          {[
            { id: 'login', name: '👤 Login Test', icon: '🔐' },
            { id: 'attendance', name: '📋 Attendance Test', icon: '✅' },
            { id: 'diagnostics', name: '🔧 Diagnostics', icon: '⚙️' },
            { id: 'info', name: 'ℹ️ Information', icon: '📖' }
          ].map((test) => (
            <button
              key={test.id}
              onClick={() => setActiveTest(test.id)}
              className={`p-4 rounded-lg font-bold transition ${
                activeTest === test.id
                  ? 'bg-blue-600 text-white shadow-lg'
                  : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
              }`}
            >
              <div className="text-2xl mb-2">{test.icon}</div>
              <div>{test.name}</div>
            </button>
          ))}
        </div>

        {/* Test Content */}
        <div className="bg-gray-800 rounded-lg shadow-xl p-6 min-h-96">
          {/* Login Test */}
          {activeTest === 'login' && (
            <div>
              <h2 className="text-2xl font-bold mb-4">👤 Student Face Login Test</h2>
              <p className="text-gray-400 mb-6">
                Test the student face recognition login system. The camera will capture frames and send them to the backend for face recognition.
              </p>
              <div className="bg-gray-700 rounded-lg p-6 mb-6">
                <CameraModule mode="login" />
              </div>
              <div className="bg-blue-900 border border-blue-400 rounded-lg p-4">
                <p className="text-sm">
                  <strong>Expected behavior:</strong> Camera starts → Frames captured every 1-2 seconds → Face recognized (if registered) → Token stored → Redirect to dashboard
                </p>
              </div>
            </div>
          )}

          {/* Attendance Test */}
          {activeTest === 'attendance' && (
            <div>
              <h2 className="text-2xl font-bold mb-4">📋 Teacher Attendance Test</h2>
              <p className="text-gray-400 mb-6">
                Test the teacher attendance scanning system. The camera will continuously scan and mark students present.
              </p>
              <div className="bg-gray-700 rounded-lg p-6 mb-6">
                <CameraModule 
                  mode="attendance" 
                  sessionId="test-session-123"
                  courseId="test-course-456"
                  onClose={() => setActiveTest('info')}
                />
              </div>
              <div className="bg-blue-900 border border-blue-400 rounded-lg p-4">
                <p className="text-sm">
                  <strong>Expected behavior:</strong> Camera starts → Continuously scans for faces → Recognizes students → Shows list of recognized students → Marks attendance automatically
                </p>
              </div>
            </div>
          )}

          {/* Diagnostics */}
          {activeTest === 'diagnostics' && (
            <div>
              <h2 className="text-2xl font-bold mb-4">🔧 Full System Diagnostics</h2>
              <p className="text-gray-400 mb-6">
                Complete diagnostic tool for testing and troubleshooting the camera pipeline. Shows real-time logs and frame statistics.
              </p>
              <CameraDiagnostics />
            </div>
          )}

          {/* Information */}
          {activeTest === 'info' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-bold mb-4">📖 System Information</h2>
              </div>

              {/* How It Works */}
              <div className="bg-gray-700 rounded-lg p-6">
                <h3 className="text-xl font-bold mb-4">🔄 How the Camera Pipeline Works</h3>
                <div className="space-y-3 text-sm text-gray-300">
                  <div className="flex gap-3">
                    <span className="text-blue-400 font-bold">1.</span>
                    <div>Camera starts and requests browser permission</div>
                  </div>
                  <div className="flex gap-3">
                    <span className="text-blue-400 font-bold">2.</span>
                    <div>Video stream attached to video element</div>
                  </div>
                  <div className="flex gap-3">
                    <span className="text-blue-400 font-bold">3.</span>
                    <div>System waits for video to be ready (canplay event)</div>
                  </div>
                  <div className="flex gap-3">
                    <span className="text-blue-400 font-bold">4.</span>
                    <div>Frames captured every 1-2 seconds using canvas</div>
                  </div>
                  <div className="flex gap-3">
                    <span className="text-blue-400 font-bold">5.</span>
                    <div>Frame converted to base64 JPEG image</div>
                  </div>
                  <div className="flex gap-3">
                    <span className="text-blue-400 font-bold">6.</span>
                    <div>Image sent to backend via POST /api/auth/face-login</div>
                  </div>
                  <div className="flex gap-3">
                    <span className="text-blue-400 font-bold">7.</span>
                    <div>Backend detects faces and generates embeddings</div>
                  </div>
                  <div className="flex gap-3">
                    <span className="text-blue-400 font-bold">8.</span>
                    <div>Face matched against database (MongoDB)</div>
                  </div>
                  <div className="flex gap-3">
                    <span className="text-blue-400 font-bold">9.</span>
                    <div>If match: Generate JWT token and mark attendance</div>
                  </div>
                  <div className="flex gap-3">
                    <span className="text-blue-400 font-bold">10.</span>
                    <div>Frontend stores token and redirects user</div>
                  </div>
                </div>
              </div>

              {/* System Requirements */}
              <div className="bg-gray-700 rounded-lg p-6">
                <h3 className="text-xl font-bold mb-4">⚙️ System Requirements</h3>
                <ul className="space-y-2 text-sm text-gray-300">
                  <li>✓ Modern browser with WebRTC support (Chrome, Firefox, Safari, Edge)</li>
                  <li>✓ Webcam/camera device connected and enabled</li>
                  <li>✓ Camera permission granted in browser settings</li>
                  <li>✓ Backend running on http://localhost:8000</li>
                  <li>✓ MongoDB connected and initialized</li>
                  <li>✓ FaceNet and MTCNN models loaded in backend</li>
                  <li>✓ CORS configured for localhost:3000</li>
                </ul>
              </div>

              {/* Troubleshooting */}
              <div className="bg-yellow-900 border border-yellow-400 rounded-lg p-6">
                <h3 className="text-xl font-bold mb-4">🔧 Common Issues & Solutions</h3>
                <div className="space-y-3 text-sm text-gray-200">
                  <div>
                    <p className="font-bold text-yellow-400">❌ Camera permission denied</p>
                    <p>→ Check browser settings and allow camera for this site</p>
                  </div>
                  <div>
                    <p className="font-bold text-yellow-400">❌ No frames in console</p>
                    <p>→ Wait 2-3 seconds for video to initialize, check video element</p>
                  </div>
                  <div>
                    <p className="font-bold text-yellow-400">❌ Frames not sent to backend</p>
                    <p>→ Check Network tab, verify backend is running on port 8000</p>
                  </div>
                  <div>
                    <p className="font-bold text-yellow-400">❌ Face not recognized</p>
                    <p>→ Register face first, ensure good lighting, position face clearly</p>
                  </div>
                  <div>
                    <p className="font-bold text-yellow-400">❌ Token not stored</p>
                    <p>→ Check browser localStorage is enabled, verify API response includes access_token</p>
                  </div>
                </div>
              </div>

              {/* Files Modified */}
              <div className="bg-gray-700 rounded-lg p-6">
                <h3 className="text-xl font-bold mb-4">📄 Modified Components</h3>
                <ul className="space-y-2 text-sm text-gray-300 font-mono">
                  <li>✓ components/AttendanceCamera.jsx (NEW)</li>
                  <li>✓ components/CameraLogin.jsx (FIXED)</li>
                  <li>✓ components/CameraDiagnostics.jsx (NEW)</li>
                  <li>✓ components/CameraModule.jsx (NEW)</li>
                  <li>✓ pages/CameraTestPage.jsx (NEW)</li>
                </ul>
              </div>

              {/* Developer Console Tips */}
              <div className="bg-blue-900 border border-blue-400 rounded-lg p-6">
                <h3 className="text-xl font-bold mb-4">💻 Developer Console Tips</h3>
                <p className="text-sm text-gray-300 mb-3">Open DevTools (F12) and look for these logs:</p>
                <ul className="space-y-2 text-sm text-gray-300 font-mono bg-black bg-opacity-30 p-3 rounded">
                  <li>🎥 Starting camera...</li>
                  <li>✓ Camera stream obtained</li>
                  <li>✓ Video ready to play</li>
                  <li>📸 Frame captured</li>
                  <li>📤 Sending frame to backend...</li>
                  <li>✅ Face recognized!</li>
                  <li>💾 Storing token in localStorage...</li>
                  <li>🔐 Dispatching login action...</li>
                </ul>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="mt-8 text-center text-gray-500 text-sm">
          <p>Camera System Test Suite • All components production-ready</p>
          <p>For detailed logs, open browser DevTools (F12) → Console tab</p>
        </div>
      </div>
    </div>
  );
}
