import express from "express";
import { protect } from "../../shared/middleware/authMiddleware.js";
import {
  createEvent,
  getAllEvents,
  updateEvent,
  deleteEvent,
} from "./event.controller.js";

const router = express.Router();

// Public: fetch all events
router.get("/", getAllEvents);

// Admin: create/update/delete events
router.post("/", protect, createEvent);
router.put("/:id", protect, updateEvent);
router.delete("/:id", protect, deleteEvent);

export default router;