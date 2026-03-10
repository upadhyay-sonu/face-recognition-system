import React, { useState } from 'react';
import { useParams } from 'react-router-dom';
import AttendanceCamera from '../components/AttendanceCamera';
import { attendanceService } from '../services/api';

export default function TeacherAttendance() {
  const { courseId } = useParams();
  const [sessionId, setSessionId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [sessionActive, setSessionActive] = useState(false);

  const startAttendanceSession = async () => {
    setLoading(true);
    setError('');

    try {
      const response = await attendanceService.startSession({
        course_id: courseId,
        teacher_id: localStorage.getItem('userId'),
        classroom: 'Class A'
      });

      setSessionId(response.data._id);
      setSessionActive(true);
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to start session');
    } finally {
      setLoading(false);
    }
  };

  const handleSessionEnd = () => {
    setSessionActive(false);
    setSessionId(null);
  };

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 to-blue-800 text-white p-6 shadow-lg">
        <h1 className="text-3xl font-bold">🎓 Attendance Marking</h1>
        <p className="text-blue-100 mt-2">Real-time face recognition attendance</p>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto">
        {error && (
          <div className="m-6 p-4 bg-red-100 border border-red-400 text-red-700 rounded-lg">
            {error}
          </div>
        )}

        {!sessionActive ? (
          <div className="m-6 bg-white rounded-lg shadow-lg p-8 text-center">
            <div className="mb-8">
              <div className="text-6xl mb-4">📷</div>
              <h2 className="text-2xl font-bold text-gray-800 mb-2">
                Start Attendance Session
              </h2>
              <p className="text-gray-600">
                Click the button below to start face recognition attendance marking
              </p>
            </div>

            <button
              onClick={startAttendanceSession}
              disabled={loading}
              className="bg-gradient-to-r from-blue-600 to-blue-700 text-white font-bold py-4 px-8 rounded-lg hover:shadow-lg transition disabled:opacity-50 text-lg inline-flex items-center gap-2"
            >
              {loading ? '🔄 Starting...' : '🎬 Start Attendance'}
            </button>
          </div>
        ) : (
          <div className="m-6">
            <AttendanceCamera sessionId={sessionId} courseId={courseId} />
          </div>
        )}
      </div>
    </div>
  );
}
