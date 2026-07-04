import Presence from "./presence.model.js";
import User from "../auth/user.model.js";
import { logActivity } from "../../shared/utils/activityLogger.js";

// ================================
// Employee check-in
// POST /api/presence/checkin
// ================================
export const checkIn = async (req, res) => {
  try {
    const userId = req.user?.id || req.user?.userId;
    if (!userId) {
      return res.status(401).json({ message: "User not authenticated properly" });
    }

    // Use findOneAndUpdate with upsert to avoid duplicate key race conditions
    const existing = await Presence.findOne({ userId });

    if (existing) {
      if (existing.active) {
        return res.status(400).json({ message: "User already checked in." });
      }
      // Reactivate the existing record
      existing.active = true;
      existing.startTime = new Date();
      existing.lastActivity = new Date();
      existing.endTime = null;
      await existing.save();
      await logActivity(req.user, "CHECKIN", "User checked in", existing._id);
      return res.status(200).json(existing);
    }

    const newPresence = await Presence.create({
      userId,
      active: true,
      startTime: new Date(),
      lastActivity: new Date(),
    });

    await logActivity(req.user, "CHECKIN", "User checked in", newPresence._id);
    res.status(201).json(newPresence);

  } catch (error) {
    console.error("checkIn error:", error);
    res.status(500).json({ message: "Failed to check in.", error: error.message });
  }
};

// ================================
// Employee check-out
// POST /api/presence/checkout
// ================================
export const checkOut = async (req, res) => {
  try {
    const userId = req.user?.id || req.user?.userId;
    if (!userId) {
      return res.status(401).json({ message: "User not authenticated properly" });
    }

    const activePresence = await Presence.findOne({ userId, active: true });
    if (!activePresence) {
      return res.status(400).json({ message: "User is not checked in." });
    }

    activePresence.active = false;
    activePresence.endTime = new Date();
    await activePresence.save();

    await logActivity(req.user, "CHECKOUT", "User checked out", activePresence._id);
    res.status(200).json(activePresence);
    
  } catch (error) {
    console.error("checkOut error:", error);
    res.status(500).json({ 
      message: "Failed to check out.",
      error: error.message 
    });
  }
};

// ================================
// Update last activity timestamp
// POST /api/presence/activity
// ================================
export const updateLastActivity = async (req, res) => {
  try {
    let userId;
    if (req.user?.id) {
      userId = req.user.id;
    } else if (req.user?.userId) {
      userId = req.user.userId;
    } else {
      return res.status(401).json({ message: "User not authenticated properly" });
    }

    const activePresence = await Presence.findOne({ userId, active: true });
    if (!activePresence) {
      return res.status(400).json({ message: "User is not checked in." });
    }

    activePresence.lastActivity = new Date();
    await activePresence.save();
    res.status(200).json({ message: "Last activity updated." });
    
  } catch (error) {
    console.error("updateLastActivity error:", error);
    res.status(500).json({ message: "Failed to update last activity." });
  }
};

// ================================
// Get status for a single user
// GET /api/presence/status/:userId
// ================================
export const getStatus = async (req, res) => {
  try {
    const { userId } = req.params;
    
    // Find the LATEST active presence first
    const activePresence = await Presence.findOne({ userId, active: true })
      .sort({ createdAt: -1 })
      .lean();
    
    // Get all presence history
    const allPresence = await Presence.find({ userId })
      .sort({ startTime: -1 })
      .lean();

    res.status(200).json({
      active: activePresence ? true : false,
      startTime: activePresence?.startTime || null,
      lastActivity: activePresence?.lastActivity || null,
      history: allPresence
    });
  } catch (error) {
    console.error("getStatus error:", error);
    res.status(500).json({ message: "Failed to get status." });
  }
};

// ================================
// Admin: GET ALL PRESENCE STATUSES
// GET /api/presence/all
// ================================
export const getAllPresenceStatuses = async (req, res) => {
  try {
    const statuses = await Presence.find({})
      .populate("userId", "name email role")
      .sort({ lastActivity: -1 })
      .lean();

    const normalized = statuses.map((p) => ({
      _id: p._id,
      userId: p.userId?._id?.toString() || p.userId?.toString(),
      active: p.active,
      startTime: p.startTime,
      endTime: p.endTime,
      lastActivity: p.lastActivity,
      metadata: p.metadata || {},
      user: p.userId
        ? {
            name: p.userId.name,
            email: p.userId.email,
            role: p.userId.role,
          }
        : null,
      createdAt: p.createdAt,
      updatedAt: p.updatedAt,
    }));

    res.status(200).json(normalized);
  } catch (error) {
    console.error("getAllPresenceStatuses error:", error);
    res.status(500).json({
      error: "Server error while fetching presence statuses",
    });
  }
};