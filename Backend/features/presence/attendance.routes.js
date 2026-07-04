import express from "express";
import { protect, adminOnly } from "../../shared/middleware/authMiddleware.js";
import {
  markAttendance,
  getMyAttendance,
  getTodayStatus,
  getAllAttendance,
  getEmployeeAttendance,
  exportAttendanceExcel,
  clearAllAttendance,
} from "./attendance.controller.js";

const router = express.Router();

// Employee routes
router.post("/mark",         protect, markAttendance);
router.get("/my",            protect, getMyAttendance);
router.get("/today-status",  protect, getTodayStatus);

// Admin routes
router.get("/all",                    protect, adminOnly, getAllAttendance);
router.get("/employee/:employeeId",   protect, adminOnly, getEmployeeAttendance);
router.get("/export/:employeeId",     protect, adminOnly, exportAttendanceExcel);
router.delete("/clear-all",           protect, adminOnly, clearAllAttendance);

export default router;
