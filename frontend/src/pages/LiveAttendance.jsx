/**
 * Live Attendance Page
 * Real-time face recognition and attendance marking
 */

import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import CameraRecognition from '../components/CameraRecognition';
import api from '../services/api';

function LiveAttendance() {
  const { sessionId } = useParams();
  const navigate = useNavigate();

  const [sessionData, setSessionData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [attendanceRecords, setAttendanceRecords] = useState([]);
  const [stats, setStats] = useState({
    present: 0,
    late: 0,
    absent: 0,
    total: 0
  });

  // Load session data
  useEffect(() => {
    loadSessionData();
    const interval = setInterval(loadSessionData, 3000); // Refresh every 3 seconds
    return () => clearInterval(interval);
  }, [sessionId]);

  const loadSessionData = async () => {
    try {
      if (!sessionId) {
        setError('No session ID provided');
        return;
      }

      const response = await api.get(`/attendance/session/${sessionId}`);
      
      if (response.data) {
        setSessionData(response.data);
        setAttendanceRecords(response.data.attendance_records || []);
        
        // Update stats
        setStats({
          present: response.data.present_count || 0,
          late: response.data.late_count || 0,
          absent: response.data.absent_count || 0,
          total: response.data.total_students || 0
        });
        
        setError(null);
      }
      setLoading(false);
    } catch (err) {
      console.error('Failed to load session data:', err);
      setError(err.response?.data?.detail || 'Failed to load session');
      setLoading(false);
    }
  };

  const handleEndSession = async () => {
    if (!window.confirm('End attendance session?')) return;

    try {
      await api.post(`/attendance/end-session/${sessionId}`);
      alert('Session ended successfully');
      navigate('/teacher');
    } catch (err) {
      alert('Failed to end session: ' + (err.response?.data?.detail || err.message));
    }
  };

  const handleRecognition = (result) => {
    // Refresh session data when a student is recognized
    loadSessionData();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-100">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-4 border-blue-200 border-t-blue-600 mx-auto mb-4" />
          <p className="text-gray-600">Loading session...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-100">
        <div className="bg-white p-8 rounded-lg shadow-lg max-w-md">
          <h2 className="text-xl font-bold text-red-600 mb-4">Error</h2>
          <p className="text-gray-700 mb-6">{error}</p>
          <button
            onClick={() => navigate('/teacher')}
            className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Header */}
      <div className="bg-white shadow-sm sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 py-4 flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">Live Attendance</h1>
            <p className="text-sm text-gray-600 mt-1">
              Session: {sessionData?.session_id}
            </p>
          </div>
          
          <button
            onClick={handleEndSession}
            className="px-6 py-2 bg-red-600 hover:bg-red-700 text-white font-semibold rounded-lg transition"
          >
            End Session
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Camera Panel - Takes 2 columns on large screens */}
          <div className="lg:col-span-2">
            <CameraRecognition 
              sessionId={sessionId} 
              onRecognition={handleRecognition}
            />
          </div>

          {/* Statistics Panel */}
          <div className="space-y-6">
            {/* Stats Cards */}
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-white p-4 rounded-lg shadow">
                <p className="text-gray-600 text-sm mb-1">Total Students</p>
                <p className="text-3xl font-bold text-blue-600">{stats.total}</p>
              </div>

              <div className="bg-white p-4 rounded-lg shadow">
                <p className="text-gray-600 text-sm mb-1">Present</p>
                <p className="text-3xl font-bold text-green-600">{stats.present}</p>
              </div>

              <div className="bg-white p-4 rounded-lg shadow">
                <p className="text-gray-600 text-sm mb-1">Late</p>
                <p className="text-3xl font-bold text-yellow-600">{stats.late}</p>
              </div>

              <div className="bg-white p-4 rounded-lg shadow">
                <p className="text-gray-600 text-sm mb-1">Absent</p>
                <p className="text-3xl font-bold text-red-600">{stats.absent}</p>
              </div>
            </div>

            {/* Progress Bar */}
            <div className="bg-white p-6 rounded-lg shadow">
              <h3 className="font-semibold text-gray-800 mb-4">Attendance Progress</h3>
              
              <div className="mb-4">
                <div className="flex justify-between text-sm text-gray-600 mb-2">
                  <span>Marked</span>
                  <span>{stats.present + stats.late} / {stats.total}</span>
                </div>
                <div className="bg-gray-200 rounded-full h-3 overflow-hidden">
                  <div
                    className="bg-blue-600 h-full transition-all duration-500"
                    style={{
                      width: stats.total > 0 ? `${((stats.present + stats.late) / stats.total) * 100}%` : '0%'
                    }}
                  />
                </div>
              </div>

              <div className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">✓ Present</span>
                  <span className="font-semibold text-green-600">{stats.present}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">⏱ Late</span>
                  <span className="font-semibold text-yellow-600">{stats.late}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">✗ Absent</span>
                  <span className="font-semibold text-red-600">{stats.absent}</span>
                </div>
              </div>
            </div>

            {/* Session Info */}
            <div className="bg-white p-6 rounded-lg shadow">
              <h3 className="font-semibold text-gray-800 mb-4">Session Info</h3>
              
              <div className="space-y-3 text-sm">
                <div>
                  <p className="text-gray-600">Course</p>
                  <p className="font-semibold text-gray-800">{sessionData?.course_id}</p>
                </div>
                
                <div>
                  <p className="text-gray-600">Classroom</p>
                  <p className="font-semibold text-gray-800">{sessionData?.classroom || 'N/A'}</p>
                </div>
                
                <div>
                  <p className="text-gray-600">Started</p>
                  <p className="font-semibold text-gray-800">
                    {sessionData?.start_time ? new Date(sessionData.start_time).toLocaleTimeString() : 'N/A'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Attendance Records Table */}
        {attendanceRecords.length > 0 && (
          <div className="mt-8 bg-white rounded-lg shadow">
            <div className="p-6 border-b border-gray-200">
              <h2 className="text-xl font-bold text-gray-800">Attendance Records</h2>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Student ID</th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Status</th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Time</th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Confidence</th>
                  </tr>
                </thead>
                
                <tbody className="divide-y divide-gray-200">
                  {attendanceRecords.map((record) => (
                    <tr key={record.id} className="hover:bg-gray-50 transition">
                      <td className="px-6 py-4 text-sm text-gray-800">{record.student_id}</td>
                      
                      <td className="px-6 py-4 text-sm">
                        <span className={`px-3 py-1 rounded-full text-white text-xs font-semibold ${
                          record.status === 'present'
                            ? 'bg-green-600'
                            : record.status === 'late'
                            ? 'bg-yellow-600'
                            : 'bg-red-600'
                        }`}>
                          {record.status.toUpperCase()}
                        </span>
                      </td>
                      
                      <td className="px-6 py-4 text-sm text-gray-600">
                        {new Date(record.timestamp).toLocaleTimeString()}
                      </td>
                      
                      <td className="px-6 py-4 text-sm text-gray-600">
                        {(record.confidence_score * 100).toFixed(1)}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Empty State */}
        {attendanceRecords.length === 0 && (
          <div className="mt-8 text-center py-12 bg-white rounded-lg shadow">
            <p className="text-gray-600">No attendance records yet. Start the camera to begin recognition.</p>
          </div>
        )}
      </div>
    </div>
  );
}

export default LiveAttendance;
