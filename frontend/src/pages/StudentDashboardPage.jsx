import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { logout } from '../redux/slices/authSlice';

function StudentDashboardPage() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const [attendance, setAttendance] = useState([]);
  const [stats, setStats] = useState({
    total_classes: 0,
    present: 0,
    absent: 0,
    attendance_percentage: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const studentId = user?.student_id || user?.id;
    if (!studentId) {
      navigate('/login');
      return;
    }

    // Fetch attendance records for this student
    fetchAttendance(studentId);
  }, [user]);

  const fetchAttendance = async (studentId) => {
    try {
      const token = localStorage.getItem('token') || localStorage.getItem('accessToken');
      const response = await fetch(
        `http://localhost:8000/api/attendance/student/${studentId}`,
        {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        }
      );

      if (response.ok) {
        const data = await response.json();
        setAttendance(data.records || []);
        setStats(data.summary || {});
      }
    } catch (err) {
      console.error('Failed to fetch attendance:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('accessToken');
    localStorage.removeItem('user');
    dispatch(logout());
    navigate('/login');
  };

  const studentName = user?.name || user?.first_name || 'Student';
  const studentId = user?.student_id || user?.id || 'N/A';

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Student Dashboard</h1>
              <p className="text-gray-600 mt-1">Welcome, {studentName}</p>
            </div>
            <button
              onClick={handleLogout}
              className="bg-red-600 hover:bg-red-700 text-white font-semibold py-2 px-4 rounded-lg transition"
            >
              Logout
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Student Info */}
        <div className="bg-white rounded-lg shadow p-6 mb-8">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-gray-600 text-sm">👤 Student Name</p>
              <p className="text-2xl font-bold text-gray-900">{studentName}</p>
            </div>
            <div>
              <p className="text-gray-600 text-sm">🎓 Student ID</p>
              <p className="text-2xl font-bold text-gray-900">{studentId}</p>
            </div>
          </div>
        </div>

        {/* Attendance Statistics */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <div className="bg-white rounded-lg shadow p-6">
            <p className="text-gray-600 text-sm">📊 Total Classes</p>
            <p className="text-3xl font-bold text-gray-900">{stats.total_classes || 0}</p>
          </div>
          <div className="bg-green-50 rounded-lg shadow p-6 border-l-4 border-green-600">
            <p className="text-gray-600 text-sm">✅ Present</p>
            <p className="text-3xl font-bold text-green-600">{stats.present || 0}</p>
          </div>
          <div className="bg-red-50 rounded-lg shadow p-6 border-l-4 border-red-600">
            <p className="text-gray-600 text-sm">❌ Absent</p>
            <p className="text-3xl font-bold text-red-600">{stats.absent || 0}</p>
          </div>
          <div className="bg-blue-50 rounded-lg shadow p-6 border-l-4 border-blue-600">
            <p className="text-gray-600 text-sm">📈 Attendance %</p>
            <p className="text-3xl font-bold text-blue-600">
              {(stats.attendance_percentage || 0).toFixed(1)}%
            </p>
          </div>
        </div>

        {/* Mark Attendance Button */}
        <div className="mb-8">
          <button
            onClick={() => navigate('/face-attendance')}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-4 rounded-lg transition text-lg"
          >
            📷 Mark Attendance with Face
          </button>
        </div>

        {/* Recent Attendance */}
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="text-xl font-bold text-gray-900">Recent Attendance</h2>
          </div>
          
          {loading ? (
            <div className="px-6 py-12 text-center text-gray-600">
              Loading attendance records...
            </div>
          ) : attendance.length === 0 ? (
            <div className="px-6 py-12 text-center text-gray-600">
              No attendance records yet
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Date</th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Time</th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Status</th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Method</th>
                  </tr>
                </thead>
                <tbody>
                  {attendance.map((record, idx) => (
                    <tr key={idx} className="border-b border-gray-200 hover:bg-gray-50">
                      <td className="px-6 py-4 text-sm text-gray-700">
                        {new Date(record.date).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-700">
                        {record.time ? new Date(record.time).toLocaleTimeString() : 'N/A'}
                      </td>
                      <td className="px-6 py-4 text-sm">
                        <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                          record.status === 'present'
                            ? 'bg-green-100 text-green-800'
                            : 'bg-red-100 text-red-800'
                        }`}>
                          {record.status.toUpperCase()}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-700">
                        {record.method === 'face' ? '📷 Face' : '📧 Email'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default StudentDashboardPage;
