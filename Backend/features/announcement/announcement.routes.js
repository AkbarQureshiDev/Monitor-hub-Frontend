// backend/routes/announcement.js
import express from 'express';
import { protect } from '../../shared/middleware/authMiddleware.js';
import {
  createAnnouncement,
  getAllAnnouncements,
  updateAnnouncement,
  deleteAnnouncement,
} from './announcement.controller.js';

const router = express.Router();

// CRUD endpoints
router.post('/', protect, createAnnouncement);
router.get('/', protect, getAllAnnouncements);
router.put('/:id', protect, updateAnnouncement);
router.delete('/:id', protect, deleteAnnouncement);

export default router;
