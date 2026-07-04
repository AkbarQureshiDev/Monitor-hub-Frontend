import express from 'express';
import { protect } from '../../shared/middleware/authMiddleware.js';
import {
  assignFine,
  getAllFines,
  getMyFines,
  markFinePaid,
  deleteFine,
  editFine
} from './fine.controller.js';

const router = express.Router();

// Employee route (GET /api/fines/my)
router.get('/my', protect, getMyFines);

// Admin routes (GET/POST /api/fines)
router.get('/', protect, getAllFines);
router.post('/', protect, assignFine);

// Specific ID routes — put these before other subpaths to be explicit
router.put('/:id', protect, editFine);
router.delete('/:id', protect, deleteFine);

// Mark paid (Admin or employee can mark their own fines)
router.put('/:id/paid', protect, markFinePaid);

export default router;
