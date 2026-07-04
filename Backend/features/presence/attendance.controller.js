import Attendance from "./attendance.model.js";
import User from "../auth/user.model.js";
import { logActivity } from "../../shared/utils/activityLogger.js";

const todayStr = () => new Date().toISOString().split("T")[0];

// ─────────────────────────────────────────────
// POST /api/attendance/mark
// Employee marks attendance for today (once per day)
// ─────────────────────────────────────────────
export const markAttendance = async (req, res) => {
  try {
    const userId = req.user?.id || req.user?.userId;
    if (!userId) return res.status(401).json({ message: "Not authenticated." });

    const date = todayStr();

    // Already marked today?
    const existing = await Attendance.findOne({ userId, date });
    if (existing) {
      return res.status(400).json({ message: "Attendance already marked for today.", attendance: existing });
    }

    const attendance = await Attendance.create({
      userId,
      date,
      loginTime: new Date(),
      status: "present",
    });

    await logActivity(req.user, "ATTENDANCE_MARKED", `Marked attendance for ${date}`, attendance._id);
    res.status(201).json({ message: "Attendance marked successfully.", attendance });
  } catch (err) {
    console.error("markAttendance error:", err);
    res.status(500).json({ message: "Server error.", error: err.message });
  }
};

// ─────────────────────────────────────────────
// GET /api/attendance/my
// Employee: get own attendance history
// ─────────────────────────────────────────────
export const getMyAttendance = async (req, res) => {
  try {
    const userId = req.user?.id || req.user?.userId;
    const records = await Attendance.find({ userId }).sort({ date: -1 });
    res.status(200).json(records);
  } catch (err) {
    res.status(500).json({ message: "Server error.", error: err.message });
  }
};

// ─────────────────────────────────────────────
// GET /api/attendance/today-status
// Employee: did I mark attendance today?
// ─────────────────────────────────────────────
export const getTodayStatus = async (req, res) => {
  try {
    const userId = req.user?.id || req.user?.userId;
    const record = await Attendance.findOne({ userId, date: todayStr() });
    res.status(200).json({ marked: !!record, attendance: record || null });
  } catch (err) {
    res.status(500).json({ message: "Server error.", error: err.message });
  }
};

// ─────────────────────────────────────────────
// GET /api/attendance/all
// Admin: all attendance records with user info
// ─────────────────────────────────────────────
export const getAllAttendance = async (req, res) => {
  try {
    if (req.user.role !== "admin") return res.status(403).json({ message: "Access denied." });

    const records = await Attendance.find({})
      .populate("userId", "name email")
      .sort({ date: -1, createdAt: -1 });

    res.status(200).json(records);
  } catch (err) {
    res.status(500).json({ message: "Server error.", error: err.message });
  }
};

// ─────────────────────────────────────────────
// GET /api/attendance/employee/:employeeId
// Admin: attendance for a specific employee
// ─────────────────────────────────────────────
export const getEmployeeAttendance = async (req, res) => {
  try {
    if (req.user.role !== "admin") return res.status(403).json({ message: "Access denied." });

    const { employeeId } = req.params;
    const records = await Attendance.find({ userId: employeeId })
      .populate("userId", "name email")
      .sort({ date: -1 });

    res.status(200).json(records);
  } catch (err) {
    res.status(500).json({ message: "Server error.", error: err.message });
  }
};

// ─────────────────────────────────────────────
// GET /api/attendance/export/:employeeId
// Admin: export one employee's attendance as Excel
// ─────────────────────────────────────────────
export const exportAttendanceExcel = async (req, res) => {
  try {
    if (req.user.role !== "admin") return res.status(403).json({ message: "Access denied." });

    const { employeeId } = req.params;

    const employee = await User.findById(employeeId).select("name email");
    if (!employee) return res.status(404).json({ message: "Employee not found." });

    const records = await Attendance.find({ userId: employeeId }).sort({ date: 1 });

    // Dynamic import for xlsx (ESM compatible)
    const XLSX = (await import("xlsx")).default;

    const rows = records.map((r, i) => ({
      "#": i + 1,
      Date: r.date,
      Status: r.status.charAt(0).toUpperCase() + r.status.slice(1),
      "Login Time": r.loginTime ? new Date(r.loginTime).toLocaleTimeString() : "-",
      "Logout Time": r.logoutTime ? new Date(r.logoutTime).toLocaleTimeString() : "-",
    }));

    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Attendance");

    // Column widths
    ws["!cols"] = [{ wch: 5 }, { wch: 14 }, { wch: 12 }, { wch: 14 }, { wch: 14 }];

    const buffer = XLSX.write(wb, { type: "buffer", bookType: "xlsx" });

    const filename = `${employee.name.replace(/\s+/g, "_")}_Attendance.xlsx`;
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
    res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    res.send(buffer);
  } catch (err) {
    console.error("exportAttendanceExcel error:", err);
    res.status(500).json({ message: "Export failed.", error: err.message });
  }
};

// ─────────────────────────────────────────────
// DELETE /api/attendance/clear-all
// Admin: wipe all attendance records
// ─────────────────────────────────────────────
export const clearAllAttendance = async (req, res) => {
  try {
    const result = await Attendance.deleteMany({});
    res.status(200).json({ message: `Cleared ${result.deletedCount} attendance records.` });
  } catch (err) {
    console.error("clearAllAttendance error:", err);
    res.status(500).json({ message: "Server error.", error: err.message });
  }
};
