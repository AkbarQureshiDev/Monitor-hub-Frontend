import express from "express";
import { protect } from "../../shared/middleware/authMiddleware.js";
import {
  getChatHistory,
  getAllChatUsers,
  createGroupChat,
  renameChat,
  searchMessages,
  getChatRoomInfo,
  updateChatRoom,
  sendMessage,
  editMessage,
  deleteMessage,
  reactToMessage,
  starMessage,
  forwardMessage,
  getStarredMessages,
  getMediaFiles,
  markAsRead,
  clearChat,
  getUnreadCount,
  getChatParticipants,
  updateUserStatus,
  uploadFile,
  getUserPresence
} from "./chat.controller.js";
import ChatMessage from "./chat-message.model.js";
import ChatRoom from "./chat-room.model.js";
import User from "../auth/user.model.js";
import multer from "multer";
import path from "path";
import fs from "fs";

const router = express.Router();

// Ensure upload directory exists
const uploadDir = path.join(process.cwd(), 'uploads', 'chat');
console.log("Upload directory:", uploadDir);
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
  console.log("Created upload directory:", uploadDir);
}

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    console.log("Multer destination called for file:", file.originalname);
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const filename = file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname);
    console.log("Generated filename:", filename);
    cb(null, filename);
  }
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    console.log("Multer fileFilter called for:", file.originalname, "type:", file.mimetype);
    const allowedTypes = /jpeg|jpg|png|gif|pdf|doc|docx|txt|mp3|mp4|wav|avi|mov|wmv|flv|webm|ogg|aac|m4a/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype) || 
                     file.mimetype.startsWith('image/') || 
                     file.mimetype.startsWith('video/') || 
                     file.mimetype.startsWith('audio/') ||
                     file.mimetype === 'application/pdf' ||
                     file.mimetype.includes('document') ||
                     file.mimetype === 'text/plain';
    
    if (mimetype && extname) {
      console.log("File accepted:", file.originalname);
      return cb(null, true);
    } else {
      console.log("File rejected:", file.originalname, "mimetype:", file.mimetype);
      cb(new Error('File type not supported. Supported types: images, videos, audio, documents (PDF, DOC, DOCX), and text files'));
    }
  }
});

// User management
router.get("/users", protect, getAllChatUsers);
router.get("/users/presence", protect, getUserPresence);
router.put("/users/status", protect, updateUserStatus);

// Chat rooms
router.get("/rooms", protect, async (req, res) => {
  try {
    const rooms = await ChatRoom.find({
      participants: req.user.id
    }).populate('participants', 'name avatar online');
    
    res.status(200).json(rooms);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch rooms" });
  }
});

router.post("/rooms/create", protect, createGroupChat);
router.get("/rooms/:roomId", protect, getChatRoomInfo);
router.put("/rooms/:roomId", protect, updateChatRoom);
router.get("/rooms/:roomId/participants", protect, getChatParticipants);
router.delete("/rooms/:roomId/leave", protect, async (req, res) => {
  try {
    const room = await ChatRoom.findById(req.params.roomId);
    if (!room) {
      return res.status(404).json({ error: "Room not found" });
    }
    
    await room.removeParticipant(req.user.id);
    res.status(200).json({ success: true });
  } catch (error) {
    res.status(500).json({ error: "Failed to leave room" });
  }
});

// Messages
router.get("/history/:roomId", protect, getChatHistory);
router.post("/send", protect, sendMessage);
router.put("/messages/:messageId", protect, editMessage);
router.delete("/messages/:messageId", protect, deleteMessage);
router.post("/messages/:messageId/react", protect, reactToMessage);
router.post("/messages/:messageId/star", protect, starMessage);
router.post("/messages/:messageId/forward", protect, forwardMessage);
router.get("/messages/starred", protect, getStarredMessages);
router.get("/messages/media/:roomId", protect, getMediaFiles);
router.post("/messages/:messageId/read", protect, markAsRead);
router.get("/messages/unread/:roomId", protect, getUnreadCount);

// Search
router.get("/search", protect, searchMessages);
router.get("/search/users", protect, async (req, res) => {
  try {
    const { q } = req.query;
    const users = await User.find({
      _id: { $ne: req.user.id },
      $or: [
        { name: { $regex: q, $options: "i" } },
        { email: { $regex: q, $options: "i" } }
      ]
    }).select("name avatar email online");
    
    res.status(200).json(users);
  } catch (error) {
    res.status(500).json({ error: "Search failed" });
  }
});

// File upload
router.post("/upload", protect, (req, res, next) => {
  console.log("=== UPLOAD ROUTE DEBUG ===");
  console.log("Content-Type:", req.headers['content-type']);
  console.log("Authorization header present:", !!req.headers.authorization);
  console.log("Request method:", req.method);
  console.log("Request URL:", req.url);
  next();
}, upload.single('file'), (req, res, next) => {
  console.log("=== AFTER MULTER ===");
  console.log("req.file:", req.file);
  console.log("req.body:", req.body);
  next();
}, uploadFile);

// Test upload route without auth (for debugging)
router.post("/test-upload", upload.single('file'), (req, res) => {
  console.log("=== TEST UPLOAD ===");
  console.log("req.file:", req.file);
  if (req.file) {
    res.json({ success: true, file: req.file });
  } else {
    res.status(400).json({ error: "No file received" });
  }
});

// Chat management
router.delete("/clear/:roomId", protect, clearChat);
router.delete("/clear/self/:roomId", protect, async (req, res) => {
  try {
    const { roomId } = req.params;
    const userId = req.user.id;
    
    // Mark messages as deleted for user
    await ChatMessage.updateMany(
      { 
        room: roomId,
        deletedFor: { $ne: userId }
      },
      { $push: { deletedFor: userId } }
    );
    
    res.status(200).json({ success: true });
  } catch (error) {
    res.status(500).json({ error: "Failed to clear chat" });
  }
});

// User settings
router.put("/settings/mute/:roomId", protect, async (req, res) => {
  try {
    const { roomId } = req.params;
    const user = await User.findById(req.user.id);
    
    if (user.mutedChats.includes(roomId)) {
      user.mutedChats = user.mutedChats.filter(id => id !== roomId);
    } else {
      user.mutedChats.push(roomId);
    }
    
    await user.save();
    res.status(200).json({ 
      success: true, 
      muted: user.mutedChats.includes(roomId) 
    });
  } catch (error) {
    res.status(500).json({ error: "Failed to update mute settings" });
  }
});

// Block user
router.post("/block/:userId", protect, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    const targetUserId = req.params.userId;
    
    if (!user.blockedUsers.includes(targetUserId)) {
      user.blockedUsers.push(targetUserId);
      await user.save();
    }
    
    res.status(200).json({ success: true });
  } catch (error) {
    res.status(500).json({ error: "Failed to block user" });
  }
});

router.post("/unblock/:userId", protect, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    const targetUserId = req.params.userId;
    
    user.blockedUsers = user.blockedUsers.filter(id => id.toString() !== targetUserId);
    await user.save();
    
    res.status(200).json({ success: true });
  } catch (error) {
    res.status(500).json({ error: "Failed to unblock user" });
  }
});

// Rename chat route
router.put("/rename/:roomId", protect, renameChat);

export default router;