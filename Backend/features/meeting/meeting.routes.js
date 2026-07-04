import express from "express";
import { protect, adminOnly } from "../../shared/middleware/authMiddleware.js";
import { 
  createMeetingAdmin,
  updateMeetingAdmin,
  listMeetingsAdmin,
  listMeetingsEmployee,
  getMeetingsByCategory,
  deleteMeetingAdmin,
  startMeeting,
  endMeeting,
  joinMeeting,
  leaveMeeting,
  getMeetingDetails,
  addMeetingNote,
  updateMeetingNote,
  addActionItem,
  createTaskFromMeeting,
  uploadMeetingFile,
  getMeetingAnalytics,
  getMeetingMessages,
  sendMeetingMessage,
  updateMeetingSettings,
  verifyMeetingPassword,
  getMeetingForJoin
} from "./meeting.controller.js";

const router = express.Router();

// Employee routes
router.get("/", protect, listMeetingsEmployee);
router.get("/categories", protect, getMeetingsByCategory);
router.get("/:meetingId/details", protect, getMeetingDetails);
router.get("/join/:meetingId", protect, getMeetingForJoin);
router.post("/:meetingId/join", protect, joinMeeting);
router.post("/:meetingId/leave", protect, leaveMeeting);
router.post("/:meetingId/notes", protect, addMeetingNote);
router.put("/:meetingId/notes/:noteId", protect, updateMeetingNote);
router.get("/:meetingId/messages", protect, getMeetingMessages);
router.post("/:meetingId/messages", protect, sendMeetingMessage);
router.post("/:meetingId/verify-password", protect, verifyMeetingPassword);

// Admin routes
router.post("/admin/create", protect, adminOnly, createMeetingAdmin);
router.put("/admin/:id", protect, adminOnly, updateMeetingAdmin);
router.get("/admin/list", protect, adminOnly, listMeetingsAdmin);
router.delete("/admin/:id", protect, adminOnly, deleteMeetingAdmin);
router.post("/admin/:id/start", protect, adminOnly, startMeeting);
router.post("/:id/end", protect, endMeeting);
router.post("/:meetingId/action-items", protect, addActionItem);
router.post("/:meetingId/create-task", protect, createTaskFromMeeting);
router.post("/:meetingId/upload-file", protect, uploadMeetingFile);
router.get("/admin/analytics", protect, adminOnly, getMeetingAnalytics);
router.put("/:meetingId/settings", protect, updateMeetingSettings);

export default router;