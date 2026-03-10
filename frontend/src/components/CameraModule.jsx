import React, { useState } from 'react';
import AttendanceCamera from './AttendanceCamera';
import CameraLogin from './CameraLogin';
import CameraDiagnostics from './CameraDiagnostics';

/**
 * Unified Camera Module
 * Provides multiple camera interfaces for different use cases
 */
export default function CameraModule({ mode = 'login', sessionId, courseId, onClose }) {
  const [showDiagnostics, setShowDiagnostics] = useState(false);

  // Login Mode - Student face login
  if (mode === 'login') {
    return (
      <div className="relative">
        {/* Diagnostics Toggle */}
        <button
          onClick={() => setShowDiagnostics(!showDiagnostics)}
          className="absolute top-4 right-4 bg-gray-600 text-white px-3 py-1 rounded text-xs font-bold z-50 hover:bg-gray-700"
        >
          {showDiagnostics ? '✓ Close Tools' : '🔧 Tools'}
        </button>

        {/* Camera or Diagnostics */}
        {showDiagnostics ? (
          <CameraDiagnostics />
        ) : (
          <CameraLogin
            onSuccess={(imageData) => {
              console.log('✅ Camera login successful');
            }}
            onError={(error) => {
              console.error('❌ Camera login error:', error);
            }}
          />
        )}
      </div>
    );
  }

  // Attendance Mode - Teacher attendance scanning
  if (mode === 'attendance') {
    return (
      <div className="relative">
        {/* Diagnostics Toggle */}
        <button
          onClick={() => setShowDiagnostics(!showDiagnostics)}
          className="absolute top-4 right-4 bg-gray-600 text-white px-3 py-1 rounded text-xs font-bold z-50 hover:bg-gray-700"
        >
          {showDiagnostics ? '✓ Close Tools' : '🔧 Tools'}
        </button>

        {/* Camera or Diagnostics */}
        {showDiagnostics ? (
          <CameraDiagnostics />
        ) : (
          <AttendanceCamera
            sessionId={sessionId}
            courseId={courseId}
            onClose={onClose}
          />
        )}
      </div>
    );
  }

  // Diagnostics Mode - Camera testing and troubleshooting
  if (mode === 'diagnostics') {
    return <CameraDiagnostics />;
  }

  // Default - Login mode
  return (
    <CameraLogin
      onSuccess={(imageData) => {
        console.log('✅ Camera login successful');
      }}
      onError={(error) => {
        console.error('❌ Camera login error:', error);
      }}
    />
  );
}
