import express from 'express';
import {
  startSession,
  endSession,
  saveCapture,
  getActiveSessions,
  getSessionHistory,
  getSessionDetails,
  addAdminViewer,
  getCaptureImage,
  updateSessionQuality,
  getMonitoringStats,
  cleanupOldCaptures
} from './screen-monitor.controller.js';
import { protect } from '../../shared/middleware/authMiddleware.js';
import { adminOnly } from '../../shared/middleware/adminOnly.js';
import multer from 'multer';

const router = express.Router();

// Configure multer for file uploads
const upload = multer({
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'), false);
    }
  }
});

// Employee routes
router.post('/session/start', protect, startSession);
router.put('/session/:sessionId/end', protect, endSession);
router.post('/capture', protect, upload.single('image'), saveCapture);

// Admin routes
router.get('/sessions/active', protect, adminOnly, getActiveSessions);
router.get('/sessions/history', protect, adminOnly, getSessionHistory);
router.get('/sessions/:sessionId', protect, adminOnly, getSessionDetails);
router.post('/sessions/:sessionId/viewer', protect, adminOnly, addAdminViewer);
router.put('/sessions/:sessionId/quality', protect, adminOnly, updateSessionQuality);
router.get('/stats', protect, adminOnly, getMonitoringStats);

// Capture routes
router.get('/capture/:captureId/image', protect, adminOnly, getCaptureImage);

// Maintenance routes
router.delete('/cleanup', protect, adminOnly, cleanupOldCaptures);

export default router;