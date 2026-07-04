// controllers/authController.js
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import nodemailer from "nodemailer";
import User from "./user.model.js";
import Attendance from "../presence/attendance.model.js";

/**
 * Generate JWT token
 * @param {string} id - user ID
 * @param {string} role - user role
 * @returns {string} token
 */
const generateToken = (id, role) => {
  return jwt.sign({ id, role }, process.env.JWT_SECRET, { expiresIn: "7d" });
};

/**
 * Find user by ID (used by socketManager)
 */
export const findUserById = async (id) => {
  if (!id) return null;
  try {
    const user = await User.findById(id).select("-password");
    return user || null;
  } catch (err) {
    console.error("findUserById error:", err);
    return null;
  }
};

/**
 * Signup new user
 */
export const signup = async (req, res) => {
  try {
    const { name, email, password, adminSecretKey } = req.body;
    if (!name || !email || !password)
      return res.status(400).json({ error: "Name, email, and password are required." });

    const existingUser = await User.findOne({ email });
    if (existingUser) return res.status(400).json({ error: "Email already in use." });

    const role = adminSecretKey === process.env.ADMIN_SECRET_KEY ? "admin" : "employee";
    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await User.create({
      name,
      email,
      password: hashedPassword,
      role,
    });

    // Create attendance placeholder for employees
    if (role === "employee") {
      const today = new Date().toISOString().slice(0, 10);
      await Attendance.create({
        userId: user._id,
        date: today,
        loginTime: null,
        logoutTime: null,
      });
    }

    res.status(201).json({
      message: `Signup successful as ${role}!`,
      user: { id: user._id, name: user.name, email: user.email, role: user.role },
    });
  } catch (err) {
    console.error("Signup error:", err);
    res.status(500).json({ error: "Server error during signup." });
  }
};

/**
 * Signin user
 */
export const signin = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password)
      return res.status(400).json({ error: "Email and password are required." });

    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ error: "Invalid credentials." });

    const match = await bcrypt.compare(password, user.password);
    if (!match) return res.status(400).json({ error: "Invalid credentials." });

    const token = generateToken(user._id, user.role);

    // Update online status and last seen
    user.online = true;
    user.lastSeen = new Date();
    await user.save();

    // Ensure attendance record exists for today (employees)
    if (user.role === "employee") {
      const today = new Date().toISOString().slice(0, 10);
      let attendance = await Attendance.findOne({ userId: user._id, date: today });
      if (!attendance) {
        await Attendance.create({ userId: user._id, date: today, loginTime: new Date() });
      } else if (!attendance.loginTime) {
        attendance.loginTime = new Date();
        await attendance.save();
      }
    }

    res.json({
      message: "Login successful!",
      token,
      role: user.role,
      user: { id: user._id, name: user.name, email: user.email },
    });
  } catch (err) {
    console.error("Signin error:", err);
    res.status(500).json({ error: "Server error during signin." });
  }
};

/**
 * Verify admin secret key
 */
export const verifyAdminKey = async (req, res) => {
  try {
    const { key } = req.body;
    if (key !== process.env.ADMIN_SECRET_KEY)
      return res.status(401).json({ success: false, error: "Invalid Secret Key." });

    res.json({ success: true, message: "Admin key verified." });
  } catch (err) {
    console.error("verifyAdminKey error:", err);
    res.status(500).json({ error: "Server error." });
  }
};

/**
 * Get current logged-in user
 */
export const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("-password");
    if (!user) return res.status(404).json({ error: "User not found." });

    res.json({ id: user._id, name: user.name, email: user.email, role: user.role });
  } catch (err) {
    console.error("getMe error:", err);
    res.status(500).json({ error: "Server error." });
  }
};

/**
 * Forgot password - send reset email
 */
export const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ error: "User not found." });

    const resetToken = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: "15m" });

    const transporter = nodemailer.createTransport({
      service: process.env.EMAIL_SERVICE || "gmail",
      auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
    });

    const resetLink = `${process.env.FRONTEND_URL || "http://localhost:5173"}/auth/reset-password/${resetToken}`;

    await transporter.sendMail({
      to: email,
      from: process.env.EMAIL_USER,
      subject: "WorkFlow Pro - Password Reset Request",
      html: `
        <h3>Password Reset Request</h3>
        <p>Click the link below to reset your password. This link is valid for 15 minutes:</p>
        <a href="${resetLink}">${resetLink}</a>
      `,
    });

    res.json({ message: "Password reset email sent successfully." });
  } catch (err) {
    console.error("forgotPassword error:", err);
    res.status(500).json({ error: "Server error during forgot password process." });
  }
};

/**
 * Reset password
 */
export const resetPassword = async (req, res) => {
  try {
    const { token, password } = req.body;
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const user = await User.findById(decoded.id);
    if (!user) return res.status(400).json({ error: "Invalid or expired token." });

    user.password = await bcrypt.hash(password, 10);
    await user.save();

    res.json({ message: "Password reset successfully." });
  } catch (err) {
    if (err.name === "TokenExpiredError")
      return res.status(400).json({ error: "Password reset link has expired." });
    if (err.name === "JsonWebTokenError")
      return res.status(400).json({ error: "Invalid password reset token." });

    console.error("resetPassword error:", err);
    res.status(500).json({ error: "Server error during password reset." });
  }
};