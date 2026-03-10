/**
 * Modern Live Attendance Scanner
 * Futuristic biometric scanner interface with real-time recognition
 */

import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { attendanceService } from '../../services/api';
import CameraRecognition from '../../components/CameraRecognition';
import { motion } from 'framer-motion';
import {
  X,
  CheckCircle,
  Clock,
  Users,
  Eye,
  Activity,
  ArrowLeft,
} from 'lucide-react';

function LiveAttendance() {
  const { sessionId } = useParams();
  const navigate = useNavigate();
  const [sessionData, setSessionData] = useState(null);
  const [recognizedStudents, setRecognizedStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isActive, setIsActive] = useState(true);

  useEffect(() => {
    fetchSessionData();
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
      setIsActive(false);
      setTimeout(() => navigate('/teacher'), 2000);
    } catch (error) {
      console.error('Failed to end session:', error);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-black">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
          className="w-12 h-12 border-3 border-indigo-500 border-t-transparent rounded-full"
        />
      </div>
    );
  }

  const presentCount = sessionData?.present_count || 0;
  const lateCount = sessionData?.late_count || 0;
  const absentCount = sessionData?.absent_count || 0;
  const totalStudents = sessionData?.total_students || 1;
  const markedPercentage = Math.round(
    ((presentCount + lateCount + absentCount) / totalStudents) * 100
  );

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
        delayChildren: 0.1,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.5, ease: 'easeOut' },
    },
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-black p-6">
      {/* Animated Background */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <motion.div
          animate={{
            opacity: [0.2, 0.3, 0.2],
          }}
          transition={{ duration: 3, repeat: Infinity }}
          className="absolute top-20 right-20 w-96 h-96 bg-cyan-500 rounded-full mix-blend-multiply filter blur-3xl"
        />
      </div>

      {motion.div && (
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative mb-8"
        >
          <button
            onClick={() => navigate('/teacher')}
            className="flex items-center gap-2 text-slate-300 hover:text-white transition-colors"
          >
            <ArrowLeft size={20} />
            Back to Dashboard
          </button>
        </motion.div>
      )}

      {!isActive && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative mb-6 bg-blue-500/20 border border-blue-500/50 text-blue-200 px-4 py-3 rounded-xl backdrop-blur"
        >
          Session has ended. Redirecting...
        </motion.div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 relative">
        {/* Left - Camera Scanner */}
        <motion.div
          initial={{ opacity: 0, x: -30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6 }}
          className="lg:col-span-2"
        >
          <div className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl p-6 shadow-2xl overflow-hidden">
            <div className="mb-4">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-white font-bold text-xl">Biometric Scanner</h2>
                {isActive && (
                  <motion.div
                    animate={{ scale: [1, 1.1, 1] }}
                    transition={{ duration: 2, repeat: Infinity }}
                    className="flex items-center gap-2"
                  >
                    <div className="w-3 h-3 bg-green-400 rounded-full animate-pulse" />
                    <span className="text-green-400 text-sm font-semibold">LIVE</span>
                  </motion.div>
                )}
              </div>
              <p className="text-slate-400 text-sm">Position your face for automatic recognition</p>
            </div>

            <CameraRecognition
              sessionId={sessionId}
              onRecognition={(result) => {
                fetchSessionData();
              }}
              onError={(error) => console.error('Camera error:', error)}
              isActive={isActive}
              threshold={0.6}
              captureInterval={1000}
            />
          </div>

          {/* Session Info Card */}
          <motion.div
            variants={itemVariants}
            className="mt-6 bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl p-6 shadow-xl"
          >
            <h3 className="text-white font-bold text-lg mb-4">Session Information</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <p className="text-slate-400 text-xs font-medium uppercase mb-1">
                  Course
                </p>
                <p className="text-white font-semibold">
                  {sessionData?.course_id || 'N/A'}
                </p>
              </div>
              <div>
                <p className="text-slate-400 text-xs font-medium uppercase mb-1">
                  Classroom
                </p>
                <p className="text-white font-semibold">
                  {sessionData?.classroom || 'N/A'}
                </p>
              </div>
              <div>
                <p className="text-slate-400 text-xs font-medium uppercase mb-1">
                  Started At
                </p>
                <p className="text-white font-semibold">
                  {sessionData?.start_time
                    ? new Date(sessionData.start_time).toLocaleTimeString()
                    : 'N/A'}
                </p>
              </div>
              <div>
                <p className="text-slate-400 text-xs font-medium uppercase mb-1">
                  Session ID
                </p>
                <p className="text-white font-semibold text-sm">{sessionId?.slice(0, 8)}...</p>
              </div>
            </div>
          </motion.div>
        </motion.div>

        {/* Right - Stats & Records */}
        <motion.div
          initial={{ opacity: 0, x: 30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6 }}
          className="space-y-6"
        >
          {/* Attendance Stats */}
          <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            className="space-y-4"
          >
            {/* Total Students */}
            <motion.div
              variants={itemVariants}
              className="bg-gradient-to-br from-blue-500/20 to-cyan-500/20 border border-blue-500/30 rounded-2xl p-6 backdrop-blur"
            >
              <div className="flex items-center justify-between mb-2">
                <p className="text-slate-400 text-sm font-medium">Total Enrolled</p>
                <Users className="text-blue-400" size={20} />
              </div>
              <p className="text-4xl font-bold text-white">{totalStudents}</p>
            </motion.div>

            {/* Present */}
            <motion.div
              variants={itemVariants}
              className="bg-gradient-to-br from-emerald-500/20 to-teal-500/20 border border-emerald-500/30 rounded-2xl p-6 backdrop-blur"
            >
              <div className="flex items-center justify-between mb-2">
                <p className="text-slate-400 text-sm font-medium">Present</p>
                <CheckCircle className="text-emerald-400" size={20} />
              </div>
              <p className="text-4xl font-bold text-emerald-400">{presentCount}</p>
            </motion.div>

            {/* Late */}
            <motion.div
              variants={itemVariants}
              className="bg-gradient-to-br from-amber-500/20 to-orange-500/20 border border-amber-500/30 rounded-2xl p-6 backdrop-blur"
            >
              <div className="flex items-center justify-between mb-2">
                <p className="text-slate-400 text-sm font-medium">Late</p>
                <Clock className="text-amber-400" size={20} />
              </div>
              <p className="text-4xl font-bold text-amber-400">{lateCount}</p>
            </motion.div>

            {/* Absent */}
            <motion.div
              variants={itemVariants}
              className="bg-gradient-to-br from-red-500/20 to-pink-500/20 border border-red-500/30 rounded-2xl p-6 backdrop-blur"
            >
              <div className="flex items-center justify-between mb-2">
                <p className="text-slate-400 text-sm font-medium">Absent</p>
                <X className="text-red-400" size={20} />
              </div>
              <p className="text-4xl font-bold text-red-400">{absentCount}</p>
            </motion.div>
          </motion.div>

          {/* Progress */}
          <motion.div
            variants={itemVariants}
            className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl p-6 shadow-xl"
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-white font-semibold">Marked Progress</h3>
              <Activity className="text-indigo-400" size={20} />
            </div>

            <div className="mb-4">
              <div className="flex justify-between items-center mb-2">
                <p className="text-slate-400 text-sm">
                  {presentCount + lateCount + absentCount} / {totalStudents}
                </p>
                <p className="text-white font-bold text-lg">{markedPercentage}%</p>
              </div>
              <div className="w-full bg-white/10 rounded-full h-3 overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${markedPercentage}%` }}
                  transition={{ duration: 0.8 }}
                  className="h-full bg-gradient-to-r from-indigo-500 to-purple-600 rounded-full"
                />
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-emerald-400">Present</span>
                <span className="text-white font-semibold">
                  {presentCount} ({totalStudents > 0 ? Math.round((presentCount / totalStudents) * 100) : 0}%)
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-amber-400">Late</span>
                <span className="text-white font-semibold">
                  {lateCount} ({totalStudents > 0 ? Math.round((lateCount / totalStudents) * 100) : 0}%)
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-red-400">Absent</span>
                <span className="text-white font-semibold">
                  {absentCount} ({totalStudents > 0 ? Math.round((absentCount / totalStudents) * 100) : 0}%)
                </span>
              </div>
            </div>
          </motion.div>

          {/* End Session Button */}
          {isActive && (
            <motion.button
              onClick={handleEndSession}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="w-full bg-gradient-to-r from-red-600 to-pink-600 hover:from-red-700 hover:to-pink-700 text-white font-semibold py-4 rounded-xl transition-all duration-300 shadow-lg"
            >
              End Session
            </motion.button>
          )}
        </motion.div>
      </div>

      {/* Attendance Records Table */}
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.2 }}
        className="mt-8 bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl p-6 shadow-xl relative"
      >
        <h3 className="text-white font-bold text-lg mb-6">Attendance Records</h3>

        {sessionData?.attendance_records?.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/10">
                  <th className="text-left py-3 px-4 text-slate-400 font-semibold">
                    Student ID
                  </th>
                  <th className="text-left py-3 px-4 text-slate-400 font-semibold">
                    Name
                  </th>
                  <th className="text-left py-3 px-4 text-slate-400 font-semibold">
                    Status
                  </th>
                  <th className="text-left py-3 px-4 text-slate-400 font-semibold">
                    Time
                  </th>
                  <th className="text-left py-3 px-4 text-slate-400 font-semibold">
                    Confidence
                  </th>
                </tr>
              </thead>
              <tbody>
                {sessionData.attendance_records.map((record, index) => (
                  <motion.tr
                    key={record.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.05 }}
                    className="border-b border-white/5 hover:bg-white/5 transition-colors"
                  >
                    <td className="py-3 px-4 text-slate-300">{record.student_id}</td>
                    <td className="py-3 px-4 text-white">{record.student_name || 'N/A'}</td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-semibold ${
                          record.status === 'present'
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : record.status === 'late'
                            ? 'bg-amber-500/20 text-amber-300'
                            : 'bg-red-500/20 text-red-300'
                        }`}
                      >
                        {record.status === 'present' && <CheckCircle size={14} />}
                        {record.status === 'late' && <Clock size={14} />}
                        {record.status === 'absent' && <X size={14} />}
                        {record.status.toUpperCase()}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-400">
                      {new Date(record.timestamp).toLocaleTimeString()}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <div className="w-12 bg-white/10 rounded-full h-1.5 overflow-hidden">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{
                              width: `${record.confidence_score * 100}%`,
                            }}
                            transition={{ duration: 0.5 }}
                            className="h-full bg-gradient-to-r from-indigo-500 to-purple-600"
                          />
                        </div>
                        <span className="text-white font-semibold text-sm">
                          {(record.confidence_score * 100).toFixed(0)}%
                        </span>
                      </div>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-slate-400 text-center py-12">No attendance records yet</p>
        )}
      </motion.div>
    </div>
  );
}

export default LiveAttendance;
