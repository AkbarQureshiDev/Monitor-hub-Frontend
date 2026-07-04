import express from "express";
import { protect } from "../../shared/middleware/authMiddleware.js";
import {
  getAllTasks,
  createTask,
  deleteTask,
  getMyTasks,
  updateTaskStatus
} from "./task.controller.js";

const router = express.Router();

// Employee routes
router.get("/my", protect, getMyTasks);
router.put("/status/:id", protect, updateTaskStatus);

// Admin routes
router.get("/", protect, getAllTasks);
router.post("/", protect, createTask);
router.delete("/:id", protect, deleteTask);

export default router;
