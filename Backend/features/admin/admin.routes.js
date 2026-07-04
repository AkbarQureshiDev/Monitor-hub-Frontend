// routes/admin.js
import express from "express";
import { protect, adminOnly } from "../../shared/middleware/authMiddleware.js";
import {
  createMeetingAdmin,
  listMeetingsAdmin,
  deleteMeetingAdmin
} from "../meeting/meeting.controller.js";
import {
  getAllUsers,
  scheduleMeeting,
  getAllMeetings,
  deleteMeeting
} from "./admin.controller.js";

const router = express.Router();

// Employee/User routes
router.get("/employees", protect, adminOnly, getAllUsers);

// Meeting routes
router.post("/meetings", protect, adminOnly, createMeetingAdmin);
router.get("/meetings", protect, adminOnly, listMeetingsAdmin);
router.delete("/meetings/:id", protect, adminOnly, deleteMeetingAdmin);

export default router;