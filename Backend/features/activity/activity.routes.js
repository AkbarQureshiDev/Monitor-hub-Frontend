import express from 'express';
import { protect } from '../../shared/middleware/authMiddleware.js';
import {
  getRecentActivityLogs,
  getMyActivityLogs
} from './activity.controller.js';

const router = express.Router();

router.get('/my', protect, getMyActivityLogs);
router.get('/', protect, getRecentActivityLogs);

export default router;
