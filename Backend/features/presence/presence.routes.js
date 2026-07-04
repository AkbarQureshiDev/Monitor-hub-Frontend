import express from "express";
import { protect, adminOnly } from "../../shared/middleware/authMiddleware.js";
import {
  checkIn,
  checkOut,
  getStatus,
  updateLastActivity,
  getAllPresenceStatuses,
} from "./presence.controller.js";

const router = express.Router();

// Employee presence actions
router.post("/checkin", protect, checkIn);
router.post("/checkout", protect, checkOut);
router.post("/activity", protect, updateLastActivity);

// Status for a single user
router.get("/status/:userId", protect, getStatus);

// Admin: all presence statuses
router.get("/all", protect, adminOnly, getAllPresenceStatuses);

export default router;
