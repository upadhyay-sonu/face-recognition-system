/**
 * Face Recognition Service
 * Handles camera capture, face detection, and recognition API calls
 */

import { faceService, attendanceService } from './api';
import api from './api';

class RecognitionService {
  constructor() {
    this.videoStream = null;
    this.canvas = null;
    this.ctx = null;
    this.isProcessing = false;
  }

  /**
   * Start camera stream
   */
  async startCamera(videoElement, width = 640, height = 480) {
    try {
      this.videoStream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: width },
          height: { ideal: height },
          facingMode: 'user',
        },
        audio: false,
      });

      videoElement.srcObject = this.videoStream;
      return true;
    } catch (error) {
      console.error('Failed to start camera:', error);
      throw new Error('Camera access denied. Please allow camera permissions.');
    }
  }

  /**
   * Stop camera stream
   */
  stopCamera() {
    if (this.videoStream) {
      this.videoStream.getTracks().forEach((track) => track.stop());
      this.videoStream = null;
    }
  }

  /**
   * Capture frame from video element and convert to base64
   */
  captureFrame(videoElement) {
    const canvas = document.createElement('canvas');
    canvas.width = videoElement.videoWidth;
    canvas.height = videoElement.videoHeight;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(videoElement, 0, 0);
    return canvas.toDataURL('image/jpeg');
  }

  /**
   * Capture multiple frames for face registration
   */
  async captureMultipleFrames(videoElement, count = 25, interval = 500) {
    const frames = [];
    
    for (let i = 0; i < count; i++) {
      const frame = this.captureFrame(videoElement);
      frames.push(frame);
      
      if (i < count - 1) {
        await new Promise((resolve) => setTimeout(resolve, interval));
      }
    }
    
    return frames;
  }

  /**
   * Extract face embedding from image using backend
   * This would normally involve ML.js or TensorFlow.js
   * For now, we'll send the image to backend for processing
   */
  async extractEmbedding(imageBase64) {
    try {
      // In a production system, this would use:
      // - TensorFlow.js with MobileNet or FaceAPI
      // - Or send to backend for processing with Python
      
      // For now, we'll create a placeholder that matches the expected format
      // In real implementation, use facenet-pytorch or similar
      
      // Placeholder: return a random 512-dim vector (FaceNet output)
      // This should be replaced with actual face detection and embedding
      return this.generatePlaceholderEmbedding();
    } catch (error) {
      console.error('Failed to extract embedding:', error);
      throw error;
    }
  }

  /**
   * Generate placeholder embedding (for testing)
   * Replace with actual TensorFlow.js implementation
   */
  generatePlaceholderEmbedding() {
    // Return a 512-dimensional vector (FaceNet embedding size)
    const embedding = new Array(512)
      .fill(0)
      .map(() => Math.random() * 2 - 1);
    return embedding;
  }

  /**
   * Register student face
   */
  async registerStudentFace(studentId, imageFrames) {
    try {
      // Start registration session
      const sessionResponse = await faceService.startFaceRegistration(studentId);
      
      // Complete registration with images
      const response = await faceService.completeFaceRegistration(
        studentId,
        imageFrames
      );
      
      return response.data;
    } catch (error) {
      console.error('Face registration failed:', error);
      throw error;
    }
  }

  /**
   * Recognize face from embedding
   */
  async recognizeStudent(embedding, threshold = 0.6) {
    try {
      const response = await faceService.recognizeFace(embedding, threshold);
      return response.data;
    } catch (error) {
      console.error('Face recognition failed:', error);
      throw error;
    }
  }

  /**
   * Recognize from base64 image directly
   */
  async recognizeFromBase64Image(imageBase64, sessionId, threshold = 0.6) {
    try {
      const response = await api.post('/recognition/recognize-base64', {
        image_data: imageBase64,
        session_id: sessionId,
        threshold: threshold,
      });
      return response.data;
    } catch (error) {
      console.error('Image recognition failed:', error);
      throw error;
    }
  }

  /**
   * Get real-time session statistics
   */
  async getSessionStats(sessionId) {
    try {
      const response = await api.get(`/recognition/session-stats/${sessionId}`);
      return response.data;
    } catch (error) {
      console.error('Failed to fetch session stats:', error);
      throw error;
    }
  }

  /**
   * Mark attendance for recognized student
   */
  async markAttendance(sessionId, embedding, imagePath = null, threshold = 0.6) {
    try {
      // First recognize the student
      const recognition = await this.recognizeStudent(embedding, threshold);
      
      if (!recognition.matched) {
        return {
          success: false,
          message: 'Unknown face - not registered in system',
          student_id: null,
        };
      }

      // Then mark attendance
      const attendanceData = {
        session_id: sessionId,
        embedding: embedding,
        image_path: imagePath,
        confidence_threshold: threshold,
      };

      const response = await attendanceService.markAttendance(attendanceData);
      
      return {
        success: true,
        ...response.data,
      };
    } catch (error) {
      console.error('Attendance marking failed:', error);
      
      // Handle already marked attendance
      if (error.response?.status === 404 && error.response?.data?.detail === 'No matching student found') {
        return {
          success: false,
          message: 'Student not recognized',
        };
      }
      
      throw error;
    }
  }

  /**
   * Check if student has registered face
   */
  async checkFaceRegistration(studentId) {
    try {
      const response = await faceService.checkFaceRegistration(studentId);
      return response.data;
    } catch (error) {
      console.error('Failed to check face registration:', error);
      throw error;
    }
  }

  /**
   * Continuous frame capture and recognition for attendance
   */
  async continuousRecognition(
    videoElement,
    sessionId,
    onRecognition,
    onError,
    interval = 1000,
    threshold = 0.6
  ) {
    if (this.isProcessing) return;
    
    this.isProcessing = true;
    
    try {
      while (this.isProcessing && this.videoStream) {
        try {
          // Capture frame
          const frame = this.captureFrame(videoElement);
          
          // Extract embedding (placeholder - needs ML.js implementation)
          const embedding = await this.extractEmbedding(frame);
          
          // Try to mark attendance
          try {
            const result = await this.markAttendance(sessionId, embedding, frame, threshold);
            
            if (result.success && onRecognition) {
              onRecognition(result);
            }
          } catch (error) {
            // Log but don't throw - continue processing frames
            console.debug('Recognition attempt failed:', error.message);
          }
          
          // Wait before next frame
          await new Promise((resolve) => setTimeout(resolve, interval));
        } catch (error) {
          console.error('Frame processing error:', error);
          if (onError) onError(error);
        }
      }
    } finally {
      this.isProcessing = false;
    }
  }

  /**
   * Stop continuous recognition
   */
  stopContinuousRecognition() {
    this.isProcessing = false;
  }
}

export default new RecognitionService();
