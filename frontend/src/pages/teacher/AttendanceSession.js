/**
 * Attendance Session Component
 * Setup for starting attendance sessions
 */

import React from 'react';
import { useNavigate } from 'react-router-dom';

function AttendanceSession() {
  const navigate = useNavigate();

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-2xl mx-auto card">
        <h1 className="text-3xl font-bold text-gray-800 mb-4">
          Start Attendance Session
        </h1>
        <p className="text-gray-600 mb-8">
          Configure and start an attendance session for your class
        </p>

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
          <p className="text-gray-700">
            Use the teacher dashboard to start attendance sessions. 
            Select a class and click "Start Attendance" to begin.
          </p>
          <button
            onClick={() => navigate('/teacher')}
            className="btn-primary mt-4"
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    </div>
  );
}

export default AttendanceSession;
