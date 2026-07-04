// routes/auth.js
import express from "express";
const router = express.Router();

import {
  signup,
  signin,
  verifyAdminKey,
  getMe,
  forgotPassword,
  resetPassword,
} from "./auth.controller.js";

import { protect } from "../../shared/middleware/authMiddleware.js";

// --- Auth Routes ---
router.post("/signup", signup);                  // Create a new user
router.post("/signin", signin);                  // Login
router.post("/verify-admin-key", verifyAdminKey); // Admin secret key verification
router.get("/me", protect, getMe);              // Get current logged-in user
router.post("/forgot-password", forgotPassword); // Request password reset
router.post("/reset-password", resetPassword);   // Reset password using token

export default router;
