/**
 * Attendance Slice
 * Manages attendance data state
 */

import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  sessions: [],
  currentSession: null,
  attendanceRecords: [],
  recognizedStudents: [],
  loading: false,
  error: null,
};

const attendanceSlice = createSlice({
  name: 'attendance',
  initialState,
  reducers: {
    fetchSessionsStart: (state) => {
      state.loading = true;
      state.error = null;
    },
    fetchSessionsSuccess: (state, action) => {
      state.loading = false;
      state.sessions = action.payload;
    },
    fetchSessionsFailure: (state, action) => {
      state.loading = false;
      state.error = action.payload;
    },
    setCurrentSession: (state, action) => {
      state.currentSession = action.payload;
    },
    setAttendanceRecords: (state, action) => {
      state.attendanceRecords = action.payload;
    },
    addRecognizedStudent: (state, action) => {
      const exists = state.recognizedStudents.some(
        (s) => s.student_id === action.payload.student_id
      );
      if (!exists) {
        state.recognizedStudents.push(action.payload);
      }
    },
    removeRecognizedStudent: (state, action) => {
      state.recognizedStudents = state.recognizedStudents.filter(
        (s) => s.student_id !== action.payload
      );
    },
    clearRecognizedStudents: (state) => {
      state.recognizedStudents = [];
    },
    clearError: (state) => {
      state.error = null;
    },
  },
});

export const {
  fetchSessionsStart,
  fetchSessionsSuccess,
  fetchSessionsFailure,
  setCurrentSession,
  setAttendanceRecords,
  addRecognizedStudent,
  removeRecognizedStudent,
  clearRecognizedStudents,
  clearError,
} = attendanceSlice.actions;

export default attendanceSlice.reducer;
