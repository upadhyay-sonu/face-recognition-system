/**
 * Real-Time Attendance Dashboard
 * Shows live attendance marking with face recognition
 * Teacher can start session, view recognized students, and end session
 */

import React, { useState, useRef, useEffect } from 'react';
import { attendanceService } from '../services/api';
import CameraAttendance from './CameraAttendance';

function AttendanceDashboard({ courseId, sessionId, onSessionEnd }) {
  const [sessionData, setSessionData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [recognizedStudents, setRecognizedStudents] = useState([]);
  const [refreshInterval, setRefreshInterval] = useState(3000); // Refresh every 3 seconds
  const intervalRef = useRef(null);

  // ============ FETCH LIVE STATUS ============
  const fetchLiveStatus = async () => {
    if (!sessionId) return;

    try {
      const response = await attendanceService.getLiveSessionStatus(sessionId);
      setSessionData(response.data);

      // Update recognized students
      const students = response.data.recognized_students || [];
      setRecognizedStudents(students);
    } catch (err) {
      console.error('Failed to fetch live status:', err);
    }
  };

  // ============ SET UP AUTO-REFRESH ============
  useEffect(() => {
    // Fetch initial data
    fetchLiveStatus();

    // Set up auto-refresh
    intervalRef.current = setInterval(() => {
      fetchLiveStatus();
    }, refreshInterval);

    // Cleanup
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [sessionId, refreshInterval]);

  // ============ HANDLE CAMERA FRAME ============
  const handleFrameCapture = async (imageData) => {
    if (!sessionId || loading) return;

    try {
      setLoading(true);

      // Send frame to backend for attendance marking
      const response = await attendanceService.markAttendanceByFace(
        sessionId,
        imageData,
        0.6 // confidence threshold
      );

      // Update recognized students
      const newStudents = response.data.recognized_students || [];
      setRecognizedStudents((prev) => {
        // Merge with existing, avoiding duplicates
        const studentMap = new Map(prev.map((s) => [s.student_id, s]));
        newStudents.forEach((s) => studentMap.set(s.student_id, s));
        return Array.from(studentMap.values());
      });

      // Refresh live status
      await fetchLiveStatus();
    } catch (err) {
      console.error('Attendance marking failed:', err);
      // Don't show error to user during auto-capture
    } finally {
      setLoading(false);
    }
  };

  // ============ END SESSION ============
  const handleEndSession = async () => {
    if (!sessionId || !window.confirm('Are you sure? This will end the session.')) {
      return;
    }

    try {
      setLoading(true);
      await attendanceService.endSession(sessionId);
      setError('');

      if (onSessionEnd) {
        onSessionEnd();
      }
    } catch (err) {
      const errorMsg = err.response?.data?.detail || 'Failed to end session';
      setError(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  if (!sessionData) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-gray-600">Loading session data...</div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Left: Camera Feed */}
      <div className="lg:col-span-1">
        <div className="bg-white rounded-lg shadow-lg p-4">
          <h2 className="text-xl font-bold text-gray-800 mb-4">📹 Live Camera</h2>
          <CameraAttendance
            sessionId={sessionId}
            onFrameCapture={handleFrameCapture}
            loading={loading}
          />
        </div>
      </div>

      {/* Right: Statistics and Recognized Students */}
      <div className="lg:col-span-2 space-y-6">
        {/* Error Message */}
        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
            {error}
          </div>
        )}

        {/* Session Statistics */}
        <div className="bg-white rounded-lg shadow-lg p-6">
          <h2 className="text-xl font-bold text-gray-800 mb-4">📊 Session Statistics</h2>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            {/* Total Enrolled */}
            <div className="bg-blue-50 rounded-lg p-4 border-l-4 border-blue-600">
              <p className="text-gray-600 text-sm font-semibold">Total Enrolled</p>
              <p className="text-3xl font-bold text-blue-600">{sessionData.total_enrolled}</p>
            </div>

            {/* Present */}
            <div className="bg-green-50 rounded-lg p-4 border-l-4 border-green-600">
              <p className="text-gray-600 text-sm font-semibold">Present</p>
              <p className="text-3xl font-bold text-green-600">{sessionData.present_count}</p>
            </div>

            {/* Late */}
            <div className="bg-yellow-50 rounded-lg p-4 border-l-4 border-yellow-600">
              <p className="text-gray-600 text-sm font-semibold">Late</p>
              <p className="text-3xl font-bold text-yellow-600">{sessionData.late_count}</p>
            </div>

            {/* Pending */}
            <div className="bg-red-50 rounded-lg p-4 border-l-4 border-red-600">
              <p className="text-gray-600 text-sm font-semibold">Pending</p>
              <p className="text-3xl font-bold text-red-600">{sessionData.pending_count}</p>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="bg-gray-200 rounded-full h-3 overflow-hidden">
            <div
              className="h-full bg-green-500 transition-all duration-300"
              style={{
                width: `${sessionData.total_enrolled > 0 ? (sessionData.marked_count / sessionData.total_enrolled) * 100 : 0}%`,
              }}
            />
          </div>
          <p className="text-sm text-gray-600 mt-2">
            {sessionData.marked_count} of {sessionData.total_enrolled} students marked
          </p>
        </div>

        {/* Recognized Students List */}
        <div className="bg-white rounded-lg shadow-lg p-6">
          <h2 className="text-xl font-bold text-gray-800 mb-4">
            👥 Recognized Students ({recognizedStudents.length})
          </h2>

          <div className="max-h-96 overflow-y-auto space-y-2">
            {recognizedStudents.length === 0 ? (
              <p className="text-gray-500 text-center py-8">No students recognized yet</p>
            ) : (
              recognizedStudents.map((student, index) => (
                <div
                  key={index}
                  className={`flex items-center justify-between p-3 rounded-lg border ${
                    student.status === 'present'
                      ? 'bg-green-50 border-green-300'
                      : student.status === 'late'
                      ? 'bg-yellow-50 border-yellow-300'
                      : 'bg-red-50 border-red-300'
                  }`}
                >
                  <div className="flex-1">
                    <p className="font-semibold text-gray-800">{student.name}</p>
                    <p className="text-xs text-gray-600">{student.student_id}</p>
                  </div>

                  <div className="flex items-center gap-3">
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-semibold ${
                        student.status === 'present'
                          ? 'bg-green-200 text-green-800'
                          : student.status === 'late'
                          ? 'bg-yellow-200 text-yellow-800'
                          : student.status === 'unknown'
                          ? 'bg-gray-200 text-gray-800'
                          : 'bg-red-200 text-red-800'
                      }`}
                    >
                      {student.status === 'present'
                        ? '✓ Present'
                        : student.status === 'late'
                        ? '⏱ Late'
                        : student.status === 'unknown'
                        ? '❓ Unknown'
                        : '✗ Absent'}
                    </span>

                    {student.confidence_score > 0 && (
                      <span className="text-xs text-gray-600 font-mono">
                        {(student.confidence_score * 100).toFixed(1)}%
                      </span>
                    )}

                    {student.duplicate && (
                      <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">
                        Duplicate
                      </span>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-3">
          {/* Refresh Button */}
          <button
            onClick={fetchLiveStatus}
            disabled={loading}
            className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-4 rounded transition disabled:opacity-50"
          >
            🔄 Refresh Now
          </button>

          {/* End Session Button */}
          <button
            onClick={handleEndSession}
            disabled={loading}
            className="flex-1 bg-red-600 hover:bg-red-700 text-white font-semibold py-2 px-4 rounded transition disabled:opacity-50"
          >
            ⏹ End Session
          </button>
        </div>
      </div>
    </div>
  );
}

export default AttendanceDashboard;
