import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import cookieParser from "cookie-parser";
import morgan from "morgan";
import path from "path";
import { createServer } from "http";

// Shared imports
import { connectDB } from "./shared/config/index.js";
import { setupSocketIo } from "./shared/utils/index.js";

// Feature imports
import { authRoutes } from "./features/auth/index.js";
import { adminRoutes } from "./features/admin/index.js";
import { presenceRoutes, attendanceRoutes, Presence } from "./features/presence/index.js";
import { meetingRoutes } from "./features/meeting/index.js";
import { taskRoutes } from "./features/task/index.js";
import { announcementRoutes } from "./features/announcement/index.js";
import { eventRoutes } from "./features/event/index.js";
import { fineRoutes } from "./features/fine/index.js";
import { activityRoutes } from "./features/activity/index.js";
import { chatRoutes } from "./features/chat/index.js";
import { screenMonitorRoutes } from "./features/screen-monitor/index.js";

dotenv.config();

// ------------------ DB ------------------
connectDB();

// ------------------ APP ------------------
const app = express();
const server = createServer(app);

// ------------------ MIDDLEWARE ------------------
app.use(
  cors({
    origin: ["http://localhost:5173", "http://localhost:5000", process.env.CLIENT_URL].filter(Boolean),
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "socket-id"]
  })
);

app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));
app.use(cookieParser());
app.use(morgan("dev"));

// Serve static files from uploads directory
app.use('/uploads', express.static('uploads'));

// Serve test upload page
app.get('/test-upload', (req, res) => {
  res.sendFile(path.join(process.cwd(), 'test-upload.html'));
});

// ------------------ SOCKET.IO ------------------
setupSocketIo(server);

// ------------------ TEST ROUTE (for debugging) ------------------
app.post('/api/test-checkin', async (req, res) => {
  try {
    const userId = "65d4f8a5e8b7c91234abcd12";
    
    console.log("Test checkin with userId:", userId);
    
    const existing = await Presence.findOne({ userId, active: true });
    if (existing) {
      return res.status(400).json({ message: "User already checked in." });
    }

    const newPresence = await Presence.create({
      userId,
      active: true,
      startTime: new Date(),
      lastActivity: new Date(),
    });

    console.log("Test checkin successful:", newPresence);
    
    res.status(201).json(newPresence);
  } catch (error) {
    console.error("Test checkin error:", error.message);
    console.error("Error stack:", error.stack);
    res.status(500).json({
      message: "Failed to check in.",
      error: error.message,
      stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
});

// ------------------ SOCKET.IO HEALTH CHECK ------------------
app.get("/socket.io/", (req, res) => {
  res.json({
    status: "Socket.IO server is running",
    transports: ["polling", "websocket"],
    cors: ["http://localhost:5173", "http://localhost:5000"]
  });
});

// ------------------ ROUTES ------------------
app.use("/api/auth", authRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/presence", presenceRoutes);
app.use("/api/attendance", attendanceRoutes);
app.use("/api/meetings", meetingRoutes);
app.use("/api/tasks", taskRoutes);
app.use("/api/announcements", announcementRoutes);
app.use("/api/events", eventRoutes);
app.use("/api/fines", fineRoutes);
app.use("/api/activitylogs", activityRoutes);
app.use("/api/chat", chatRoutes);
app.use("/api/screen-monitor", screenMonitorRoutes);

// ------------------ HEALTH CHECK ------------------
app.get("/", (req, res) => {
  res.send("🚀 MonitorHub API running");
});

// ------------------ SERVER ------------------
const PORT = process.env.PORT || 5000;

// Add error handling for server
server.on('error', (error) => {
  if (error.code === 'EADDRINUSE') {
    console.error(`❌ Port ${PORT} is already in use`);
    process.exit(1);
  } else {
    console.error('❌ Server error:', error);
  }
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`🌐 HTTP: http://localhost:${PORT}`);
  console.log(`🔌 WebSocket: ws://localhost:${PORT}`);
  console.log(`✅ CORS enabled for: http://localhost:5173, http://localhost:5000`);
}
);