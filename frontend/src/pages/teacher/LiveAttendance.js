/**
 * Live Attendance Component
 * Real-time attendance marking during class session
 */

import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { attendanceService, notificationService } from '../../services/api';
import CameraRecognition from '../../components/CameraRecognition';

function LiveAttendance() {
  const { sessionId } = useParams();
  const navigate = useNavigate();
  const [sessionData, setSessionData] = useState(null);
  const [recognizedStudents, setRecognizedStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isActive, setIsActive] = useState(true);

  useEffect(() => {
    fetchSessionData();
    // Poll for updates every 2 seconds
    const interval = setInterval(fetchSessionData, 2000);
    return () => clearInterval(interval);
  }, [sessionId]);

  const fetchSessionData = async () => {
    try {
      const response = await attendanceService.getSessionReport(sessionId);
      setSessionData(response.data);
      setLoading(false);
    } catch (error) {
      console.error('Failed to fetch session data:', error);
      if (error.response?.status === 404) {
        setIsActive(false);
      }
    }
  };

  const handleEndSession = async () => {
    try {
      await attendanceService.endSession(sessionId);
      // Send notifications to absent students could go here
      setIsActive(false);
      setTimeout(() => navigate('/teacher'), 2000);
    } catch (error) {
      console.error('Failed to end session:', error);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      {!isActive && (
        <div className="bg-blue-100 border border-blue-400 text-blue-700 px-4 py-3 rounded mb-6">
          Session has ended. Redirecting...
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* Camera Panel */}
        <div className="lg:col-span-2">
          <CameraRecognition
            sessionId={sessionId}
            onRecognition={(result) => {
              // Refresh session data when student is recognized
              fetchSessionData();
            }}
            onError={(error) => console.error('Camera error:', error)}
            isActive={isActive}
            threshold={0.6}
            captureInterval={1000}
          />
        </div>

        {/* Main Content */}
        <div className="lg:col-span-2">
          {/* Session Header */}
          <div className="card mb-6">
            <div className="flex justify-between items-center mb-4">
              <div>
                <h1 className="text-3xl font-bold text-gray-800">
                  Live Attendance Session
                </h1>
                <p className="text-gray-600 mt-2">
                  {sessionData?.course_id} • Room: {sessionData?.classroom || 'N/A'}
                </p>
              </div>
              {isActive && (
                <button
                  onClick={handleEndSession}
                  className="btn-danger"
                >
                  End Session
                </button>
              )}
            </div>
          </div>

          {/* Attendance Summary */}
          <div className="grid grid-cols-4 gap-4 mb-6">
            <div className="card">
              <p className="text-gray-600 text-sm">Total Enrolled</p>
              <p className="text-2xl font-bold text-blue-600">
                {sessionData?.total_students || 0}
              </p>
            </div>

            <div className="card">
              <p className="text-gray-600 text-sm">Present</p>
              <p className="text-2xl font-bold text-green-600">
                {sessionData?.present_count || 0}
              </p>
            </div>

            <div className="card">
              <p className="text-gray-600 text-sm">Late</p>
              <p className="text-2xl font-bold text-yellow-600">
                {sessionData?.late_count || 0}
              </p>
            </div>

            <div className="card">
              <p className="text-gray-600 text-sm">Absent</p>
              <p className="text-2xl font-bold text-red-600">
                {sessionData?.absent_count || 0}
              </p>
            </div>
          </div>

          {/* Attendance Records */}
          <div className="card">
            <h3 className="text-xl font-semibold mb-4">Attendance Records</h3>
            {sessionData?.attendance_records?.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="border-b">
                    <tr>
                      <th className="text-left py-2 px-2">Student ID</th>
                      <th className="text-left py-2 px-2">Status</th>
                      <th className="text-left py-2 px-2">Time</th>
                      <th className="text-left py-2 px-2">Confidence</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sessionData.attendance_records.map((record) => (
                      <tr key={record.id} className="border-b hover:bg-gray-50">
                        <td className="py-2 px-2 text-sm">
                          {record.student_id}
                        </td>
                        <td className="py-2 px-2 text-sm">
                          <span
                            className={`px-2 py-1 rounded text-white text-xs font-semibold ${
                              record.status === 'present'
                                ? 'bg-green-600'
                                : record.status === 'late'
                                ? 'bg-yellow-600'
                                : 'bg-red-600'
                            }`}
                          >
                            {record.status.toUpperCase()}
                          </span>
                        </td>
                        <td className="py-2 px-2 text-sm">
                          {new Date(record.timestamp).toLocaleTimeString()}
                        </td>
                        <td className="py-2 px-2 text-sm">
                          {(record.confidence_score * 100).toFixed(1)}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-gray-600">No attendance records yet</p>
            )}
          </div>
        </div>

        {/* Sidebar */}
        <div>
          {/* Session Status */}
          <div className="card mb-6">
            <div className="flex items-center mb-4">
              <div
                className={`w-3 h-3 rounded-full mr-2 ${
                  isActive ? 'bg-green-600 animate-pulse' : 'bg-gray-600'
                }`}
              ></div>
              <p className="font-semibold">
                {isActive ? 'Session Active' : 'Session Ended'}
              </p>
            </div>

            {sessionData?.start_time && (
              <div className="text-sm text-gray-600">
                <p className="mb-2">
                  <strong>Started:</strong>{' '}
                  {new Date(sessionData.start_time).toLocaleTimeString()}
                </p>
                {sessionData?.end_time && (
                  <p>
                    <strong>Ended:</strong>{' '}
                    {new Date(sessionData.end_time).toLocaleTimeString()}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Attendance Progress */}
          <div className="card">
            <h4 className="font-semibold mb-4">Attendance Progress</h4>

            <div className="mb-4">
              <p className="text-sm text-gray-600 mb-2">Marked Attendance</p>
              <div className="w-full bg-gray-300 rounded-full h-3">
                <div
                  className="h-3 rounded-full bg-blue-600"
                  style={{
                    width: `${
                      sessionData?.total_students
                        ? (
                            ((sessionData.present_count +
                              sessionData.late_count +
                              sessionData.absent_count) /
                              sessionData.total_students) *
                            100
                          ).toFixed(0)
                        : 0
                    }%`,
                  }}
                ></div>
              </div>
              <p className="text-xs text-gray-600 mt-1">
                {sessionData?.present_count +
                  sessionData?.late_count +
                  sessionData?.absent_count}{' '}
                / {sessionData?.total_students}
              </p>
            </div>

            {/* Status Breakdown */}
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600">Present</span>
                <span className="font-semibold text-green-600">
                  {sessionData?.present_count}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Late</span>
                <span className="font-semibold text-yellow-600">
                  {sessionData?.late_count}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Absent</span>
                <span className="font-semibold text-red-600">
                  {sessionData?.absent_count}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default LiveAttendance;
