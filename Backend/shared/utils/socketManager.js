import { Server } from "socket.io";
import jwt from "jsonwebtoken";
import User from "../../features/auth/user.model.js";
import ChatMessage from "../../features/chat/chat-message.model.js";
import ChatRoom from "../../features/chat/chat-room.model.js";
import Meeting from "../../features/meeting/meeting.model.js";
import ScreenSession from "../../features/screen-monitor/screen-session.model.js";
import ScreenCapture from "../../features/screen-monitor/screen-capture.model.js";
import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';

let io;

const onlineUsers = new Map();
const meetingRooms = {};
const screenStreams = new Map(); // userId -> stream data
const adminViewers = new Map(); // sessionId -> Set of admin userIds
const streamStats = new Map(); // userId -> stats

// Helper function to save screen captures
const saveScreenCapture = async (sessionId, userId, screenData, webcamData, frameNumber, isScreenshot = false) => {
  try {
    const UPLOAD_DIR = path.join(process.cwd(), 'uploads/screen-captures');
    
    // Ensure upload directory exists
    try {
      await fs.access(UPLOAD_DIR);
    } catch {
      await fs.mkdir(UPLOAD_DIR, { recursive: true });
    }

    const timestamp = Date.now();
    const captureId = crypto.randomUUID();
    
    // Save screen capture if available
    if (screenData) {
      const base64Data = screenData.replace(/^data:image\/\w+;base64,/, '');
      const buffer = Buffer.from(base64Data, 'base64');
      
      const filename = `${sessionId}_screen_${timestamp}.jpg`;
      const filepath = path.join(UPLOAD_DIR, filename);
      
      await fs.writeFile(filepath, buffer);
      
      // Create database record
      const capture = new ScreenCapture({
        sessionId,
        userId,
        captureType: isScreenshot ? 'screenshot' : 'screen',
        filename,
        filepath,
        fileSize: buffer.length,
        frameNumber,
        metadata: {
          format: 'jpeg',
          compression: 'standard',
          isScreenshot
        }
      });
      
      await capture.save();
      return capture._id;
    }
    
    return null;
  } catch (error) {
    console.error('Save capture error:', error);
    throw error;
  }
};

const getPrivateRoomId = (a, b) => [a, b].sort().join("_");

const setupSocketIo = (server) => {
  io = new Server(server, {
    cors: {
      origin: [
        "http://localhost:5173",
        "http://localhost:5000",
        process.env.CLIENT_URL,
      ].filter(Boolean),
      credentials: true,
      methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    },
    pingTimeout: 60000,
    pingInterval: 25000,
    transports: ["polling", "websocket"],
    allowEIO3: true,
    connectionStateRecovery: {
      maxDisconnectionDuration: 2 * 60 * 1000,
      skipMiddlewares: true,
    },
  });

  io.engine.on("connection_error", (err) => {
    console.log("🔴 Socket.IO connection error:", {
      code: err.code,
      message: err.message,
      context: err.context,
    });
  });

  io.engine.on("initial_headers", (headers, request) => {
    headers["Access-Control-Allow-Credentials"] = "true";
  });

  io.use(async (socket, next) => {
    try {
      const token =
        socket.handshake.auth?.token ||
        socket.handshake.headers?.authorization?.replace("Bearer ", "");

      if (!token) {
        console.log("⚠️ No token provided for socket connection");
        return next(new Error("Authentication token required"));
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id).select("-password");

      if (!user) {
        console.log("⚠️ User not found for socket connection");
        return next(new Error("User not found"));
      }

      socket.user = user;
      socket.userId = user._id.toString();
      console.log(
        `✅ Socket auth successful for user: ${user.name} (${user._id})`,
      );
      next();
    } catch (err) {
      console.error("🔴 Socket auth error:", err.message);
      if (err.name === "JsonWebTokenError") {
        return next(new Error("Invalid token"));
      }
      if (err.name === "TokenExpiredError") {
        return next(new Error("Token expired"));
      }
      next(new Error("Socket authentication failed"));
    }
  });

  io.on("connection", (socket) => {
    const userId = socket.user._id.toString();
    const userName = socket.user.name;

    console.log(
      `🔌 User connected: ${userName} (${userId}), Socket ID: ${socket.id}`,
    );

    onlineUsers.set(userId, socket.id);

    User.findByIdAndUpdate(userId, {
      online: true,
      lastSeen: new Date(),
    }).catch((err) => console.error("Error updating user online status:", err));

    socket.broadcast.emit("userOnline", {
      userId,
      name: userName,
      avatar: socket.user.avatar,
    });

    const onlineList = Array.from(onlineUsers.keys());
    socket.emit("onlineUsers", onlineList);

    socket.join(userId);
    socket.join("global");

    ChatRoom.find({ participants: userId, isGroup: true })
      .then((groups) => {
        groups.forEach((group) => {
          socket.join(group._id.toString());
          console.log(`   Joined group room: ${group.name} (${group._id})`);
        });
      })
      .catch((err) => console.error("Error joining group rooms:", err));

    socket.emit("connected", {
      message: "Socket.IO connection established",
      userId,
      userName,
      socketId: socket.id,
      timestamp: new Date(),
    });

    // ================= MEETING NOTIFICATIONS =================
    socket.on("joinMeetingRoom", ({ meetingId, userId }) => {
      socket.join(`meeting:${meetingId}`);
      socket.join(`user:${userId}`);
      console.log(`User ${userId} joined meeting room: ${meetingId}`);
    });

    socket.on("leaveMeetingRoom", ({ meetingId, userId }) => {
      socket.leave(`meeting:${meetingId}`);
      socket.leave(`user:${userId}`);
    });

    // ================= SCREEN MONITORING EVENTS =================
    
    // Register user for screen monitoring
    socket.on("registerUser", ({ userId, userRole, userName, userEmail }) => {
      socket.userRole = userRole;
      socket.monitoringUserId = userId;
      
      console.log(`📝 User registered for monitoring: ${userName} (${userRole}) - Socket ID: ${socket.id}`);
      
      // If admin, send current active streams
      if (userRole === 'admin') {
        const activeStreams = Array.from(screenStreams.entries()).map(([uid, data]) => ({
          userId: uid,
          ...data
        }));
        console.log(`📋 Sending ${activeStreams.length} initial streams to admin ${userName}`);
        socket.emit('initialStreams', activeStreams);
      }
    });

    // Handle incoming stream data from employees
    socket.on("streamData", async (data) => {
      console.log(`📺 Received streamData from ${data.user?.name} (${data.userId})`);
      
      try {
        const { userId, user, screen, webcam, timestamp } = data;
        
        // Store stream data
        screenStreams.set(userId, {
          screen,
          webcam,
          timestamp,
          user,
          lastUpdated: new Date().toISOString()
        });

        console.log(`📊 Stored stream data for ${user.name}, total active streams: ${screenStreams.size}`);

        // Update stream stats
        const stats = streamStats.get(userId) || { frameCount: 0, startTime: Date.now() };
        stats.frameCount++;
        stats.lastFrame = Date.now();
        stats.fps = Math.round(stats.frameCount / ((Date.now() - stats.startTime) / 1000));
        streamStats.set(userId, stats);

        // Find active session
        const session = await ScreenSession.findOne({ 
          userId, 
          status: 'active' 
        });

        if (session) {
          // Update session stats
          session.frameCount++;
          session.averageFPS = stats.fps;
          await session.save();

          // Save capture if needed (every 10th frame for storage efficiency)
          if (stats.frameCount % 10 === 0) {
            try {
              await saveScreenCapture(session.sessionId, userId, screen, webcam, stats.frameCount);
            } catch (captureError) {
              console.error('Failed to save capture:', captureError);
            }
          }
        }

        // Broadcast to all admin users
        const adminSockets = Array.from(onlineUsers.entries())
          .filter(([uid, socketId]) => {
            const adminSocket = io.sockets.sockets.get(socketId);
            return adminSocket && adminSocket.userRole === 'admin';
          });

        console.log(`📡 Broadcasting to ${adminSockets.length} admin users`);

        adminSockets.forEach(([adminId, socketId]) => {
          console.log(`📤 Sending liveStream to admin ${adminId}`);
          io.to(socketId).emit('liveStream', data);
        });

        console.log(`📺 Stream data processed for ${user.name} (${userId})`);

      } catch (error) {
        console.error('Stream data error:', error);
        socket.emit('streamError', { message: 'Failed to process stream data' });
      }
    });

    // Handle stream end
    socket.on("endStream", async (userId) => {
      try {
        // Remove from active streams
        screenStreams.delete(userId);
        streamStats.delete(userId);

        // End active session
        const session = await ScreenSession.findOne({ 
          userId, 
          status: 'active' 
        });

        if (session) {
          await session.endSession();
          await session.addActivity('ended', { reason: 'user_stopped' });
        }

        // Notify all admins
        const adminSockets = Array.from(onlineUsers.entries())
          .filter(([uid, socketId]) => {
            const adminSocket = io.sockets.sockets.get(socketId);
            return adminSocket && adminSocket.userRole === 'admin';
          });

        adminSockets.forEach(([adminId, socketId]) => {
          io.to(socketId).emit('endStream', userId);
        });

        console.log(`📺 Stream ended for user: ${userId}`);

      } catch (error) {
        console.error('End stream error:', error);
      }
    });

    // Admin requests specific stream
    socket.on("requestStream", (userId) => {
      if (socket.userRole !== 'admin') {
        socket.emit('error', { message: 'Admin access required' });
        return;
      }

      const streamData = screenStreams.get(userId);
      if (streamData) {
        socket.emit('streamUpdate', {
          userId,
          ...streamData
        });
      } else {
        socket.emit('streamError', { message: 'Stream not available' });
      }
    });

    // Admin starts viewing a session
    socket.on("startViewing", async ({ sessionId }) => {
      if (socket.userRole !== 'admin') {
        socket.emit('error', { message: 'Admin access required' });
        return;
      }

      try {
        const session = await ScreenSession.findOne({ sessionId });
        if (session) {
          await session.addViewer(userId);
          
          // Track admin viewers
          if (!adminViewers.has(sessionId)) {
            adminViewers.set(sessionId, new Set());
          }
          adminViewers.get(sessionId).add(userId);

          socket.emit('viewingStarted', { sessionId });
        }
      } catch (error) {
        console.error('Start viewing error:', error);
        socket.emit('error', { message: 'Failed to start viewing session' });
      }
    });

    // Admin stops viewing a session
    socket.on("stopViewing", ({ sessionId }) => {
      if (adminViewers.has(sessionId)) {
        adminViewers.get(sessionId).delete(userId);
        if (adminViewers.get(sessionId).size === 0) {
          adminViewers.delete(sessionId);
        }
      }
      socket.emit('viewingStopped', { sessionId });
    });

    // Get active monitoring sessions
    socket.on("getActiveSessions", async () => {
      if (socket.userRole !== 'admin') {
        socket.emit('error', { message: 'Admin access required' });
        return;
      }

      try {
        const sessions = await ScreenSession.find({ status: 'active' })
          .populate('userId', 'name email role')
          .sort({ startTime: -1 });

        const sessionsWithStreams = sessions.map(session => {
          const streamData = screenStreams.get(session.userId._id.toString());
          const stats = streamStats.get(session.userId._id.toString());
          
          return {
            sessionId: session.sessionId,
            user: session.userId,
            startTime: session.startTime,
            duration: session.sessionDuration,
            streamQuality: session.streamQuality,
            hasWebcam: session.hasWebcam,
            frameCount: session.frameCount,
            averageFPS: session.averageFPS,
            isStreaming: !!streamData,
            lastUpdate: streamData?.lastUpdated,
            currentFPS: stats?.fps || 0
          };
        });

        socket.emit('activeSessionsList', sessionsWithStreams);

      } catch (error) {
        console.error('Get active sessions error:', error);
        socket.emit('error', { message: 'Failed to get active sessions' });
      }
    });

    // Update stream quality
    socket.on("updateStreamQuality", async ({ sessionId, quality }) => {
      try {
        const session = await ScreenSession.findOne({ sessionId, status: 'active' });
        if (session) {
          session.streamQuality = quality;
          await session.save();
          await session.addActivity('quality_changed', { newQuality: quality });

          // Notify the employee
          const employeeSocket = onlineUsers.get(session.userId.toString());
          if (employeeSocket) {
            io.to(employeeSocket).emit('qualityUpdate', { quality });
          }

          socket.emit('qualityUpdated', { sessionId, quality });
        }
      } catch (error) {
        console.error('Update quality error:', error);
        socket.emit('error', { message: 'Failed to update stream quality' });
      }
    });

    // Take screenshot
    socket.on("takeScreenshot", async ({ userId }) => {
      if (socket.userRole !== 'admin') {
        socket.emit('error', { message: 'Admin access required' });
        return;
      }

      try {
        const streamData = screenStreams.get(userId);
        if (!streamData) {
          socket.emit('error', { message: 'No active stream for this user' });
          return;
        }

        const session = await ScreenSession.findOne({ userId, status: 'active' });
        if (session) {
          const captureId = await saveScreenCapture(
            session.sessionId, 
            userId, 
            streamData.screen, 
            streamData.webcam, 
            Date.now(),
            true // mark as screenshot
          );

          socket.emit('screenshotTaken', { 
            captureId, 
            timestamp: new Date().toISOString() 
          });
        }
      } catch (error) {
        console.error('Screenshot error:', error);
        socket.emit('error', { message: 'Failed to take screenshot' });
      }
    });

    // ================= EXISTING EVENTS (KEEP THESE) =================
    socket.on("endStream", (uId) => {
      socket.broadcast.emit("endStream", uId);
    });

    socket.on(
      "sendChatMessage",
      async ({ recipientId, message, attachments = [], replyTo }, callback) => {
        try {
          let room;
          if (recipientId === "global" || recipientId.startsWith("group_")) {
            room = recipientId;
          } else {
            room = getPrivateRoomId(userId, recipientId);
          }

          console.log(`📨 Sending message from ${userName} to room: ${room}`);

          const chat = await ChatMessage.create({
            sender: userId,
            message,
            room,
            attachments,
            replyTo,
          });

          const populated = await chat.populate("sender", "name avatar online");

          const messageData = {
            _id: chat._id,
            senderId: userId,
            senderName: populated.sender.name,
            senderAvatar: populated.sender.avatar,
            message: chat.message,
            timestamp: chat.createdAt,
            room,
            attachments,
            replyTo,
          };

          io.to(room).emit("receiveChatMessage", messageData);

          if (callback) {
            callback({ success: true, messageId: chat._id });
          }

          if (room !== "global" && !room.startsWith("group_")) {
            const recipientSocketId = onlineUsers.get(recipientId);
            if (recipientSocketId) {
              io.to(recipientSocketId).emit("newMessageNotification", {
                from: userId,
                fromName: userName,
                message: message,
                room,
              });
            }
          }

          if (room.startsWith("group_")) {
            await ChatRoom.findByIdAndUpdate(room, {
              lastMessage: chat._id,
            }).catch((err) =>
              console.error("Error updating last message:", err),
            );
          }
        } catch (err) {
          console.error("Chat error:", err);
          socket.emit("chatError", { message: "Failed to send message" });
          if (callback) {
            callback({ success: false, error: err.message });
          }
        }
      },
    );

    socket.on("typing", ({ roomId }) => {
      socket.to(roomId).emit("userTyping", {
        userId,
        name: userName,
        roomId,
      });
    });

    socket.on("stopTyping", ({ roomId }) => {
      socket.to(roomId).emit("userStoppedTyping", { userId, roomId });
    });

    socket.on(
      "editMessage",
      async ({ messageId, newContent, roomId }, callback) => {
        try {
          const message = await ChatMessage.findById(messageId);
          if (!message || message.sender.toString() !== userId) {
            const error = "Permission denied";
            socket.emit("error", { message: error });
            if (callback) callback({ success: false, error });
            return;
          }

          message.message = newContent;
          message.edited = true;
          await message.save();

          io.to(roomId).emit("messageEdited", {
            messageId,
            newContent,
            editedAt: message.updatedAt,
          });

          if (callback) callback({ success: true });
        } catch (err) {
          console.error("Edit message error:", err);
          if (callback) callback({ success: false, error: err.message });
        }
      },
    );

    socket.on(
      "deleteMessage",
      async ({ messageId, forEveryone, roomId }, callback) => {
        try {
          const message = await ChatMessage.findById(messageId);
          if (!message) {
            if (callback)
              callback({ success: false, error: "Message not found" });
            return;
          }

          if (forEveryone) {
            if (message.room.startsWith("group_")) {
              const room = await ChatRoom.findById(message.room);
              if (!room || !room.hasPermission(userId)) {
                const error = "Permission denied";
                socket.emit("error", { message: error });
                if (callback) callback({ success: false, error });
                return;
              }
            } else if (message.sender.toString() !== userId) {
              const error = "Permission denied";
              socket.emit("error", { message: error });
              if (callback) callback({ success: false, error });
              return;
            }

            await message.deleteOne();
            io.to(roomId).emit("messageDeleted", {
              messageId,
              forEveryone: true,
            });
          } else {
            await message.deleteForUser(userId);
            socket.emit("messageDeleted", { messageId, forEveryone: false });
          }

          if (callback) callback({ success: true });
        } catch (err) {
          console.error("Delete message error:", err);
          if (callback) callback({ success: false, error: err.message });
        }
      },
    );

    socket.on(
      "reactToMessage",
      async ({ messageId, emoji, action }, callback) => {
        try {
          const message = await ChatMessage.findById(messageId);
          if (!message) {
            if (callback)
              callback({ success: false, error: "Message not found" });
            return;
          }

          if (action === "add") {
            await message.addReaction(emoji, userId);
          } else if (action === "remove") {
            await message.removeReaction(emoji, userId);
          }

          const updatedMessage = await ChatMessage.findById(messageId);
          io.to(message.room).emit("messageReaction", {
            messageId,
            emoji,
            userId,
            reactions: updatedMessage.reactions,
          });

          if (callback) callback({ success: true });
        } catch (err) {
          console.error("Reaction error:", err);
          if (callback) callback({ success: false, error: err.message });
        }
      },
    );

    socket.on("callUser", ({ to, signal, type = "audio" }) => {
      const targetSocket = onlineUsers.get(to);
      if (targetSocket) {
        io.to(targetSocket).emit("incomingCall", {
          from: userId,
          name: userName,
          avatar: socket.user.avatar,
          signal,
          type,
          timestamp: new Date(),
        });
      }
    });

    socket.on("answerCall", ({ to, signal }) => {
      const targetSocket = onlineUsers.get(to);
      if (targetSocket) {
        io.to(targetSocket).emit("callAccepted", {
          signal,
          acceptorId: userId,
          acceptorName: userName,
        });
      }
    });

    socket.on("rejectCall", ({ to, reason }) => {
      const targetSocket = onlineUsers.get(to);
      if (targetSocket) {
        io.to(targetSocket).emit("callRejected", {
          rejectorId: userId,
          rejectorName: userName,
          reason,
        });
      }
    });

    socket.on("endCall", ({ to }) => {
      const targetSocket = onlineUsers.get(to);
      if (targetSocket) {
        io.to(targetSocket).emit("callEnded", {
          endedBy: userId,
          endedAt: new Date(),
        });
      }
    });

    // ================= MEETINGS =================
    socket.on("joinMeeting", async ({ meetingId }) => {
      socket.join(meetingId);

      if (!meetingRooms[meetingId]) meetingRooms[meetingId] = {};
      meetingRooms[meetingId][userId] = userName;

      await Meeting.updateOne(
        { meetingId, "attendance.user": { $ne: userId } },
        {
          $push: {
            attendance: { user: userId, joinedAt: new Date() },
          },
        },
      );

      socket.to(meetingId).emit("meetingUserJoined", {
        userId,
        name: userName,
      });

      // Also join notification room
      socket.emit("joinMeetingRoom", { meetingId, userId });
    });

    socket.on("leaveMeeting", async ({ meetingId }) => {
      socket.leave(meetingId);

      if (meetingRooms[meetingId]) {
        delete meetingRooms[meetingId][userId];
      }

      await Meeting.updateOne(
        { meetingId, "attendance.user": userId },
        {
          $set: { "attendance.$.leftAt": new Date() },
        },
      );

      socket.to(meetingId).emit("meetingUserLeft", {
        userId,
        name: userName,
      });

      // Also leave notification room
      socket.emit("leaveMeetingRoom", { meetingId, userId });
    });

    socket.on("endMeetingForAll", async ({ meetingId }) => {
      await Meeting.updateOne({ meetingId }, { isEnded: true });
      io.to(meetingId).emit("forceLeave");
    });

    socket.on("joinRoom", (roomId, callback) => {
      socket.join(roomId);
      console.log(`User ${userName} joined room: ${roomId}`);
      socket.emit("roomJoined", { roomId });
      if (callback) callback({ success: true, roomId });
    });

    socket.on("leaveRoom", (roomId, callback) => {
      socket.leave(roomId);
      console.log(`User ${userName} left room: ${roomId}`);
      socket.emit("roomLeft", { roomId });
      if (callback) callback({ success: true, roomId });
    });

    socket.on("updateStatus", async ({ status }) => {
      try {
        await User.findByIdAndUpdate(userId, { status });
        socket.broadcast.emit("userStatusUpdated", {
          userId,
          status,
        });
      } catch (err) {
        console.error("Update status error:", err);
      }
    });

    socket.on("markAsRead", async ({ messageId }) => {
      try {
        const message = await ChatMessage.findById(messageId);
        if (message) {
          await message.markAsRead(userId);
          socket.to(message.room).emit("messageRead", {
            messageId,
            userId,
            readAt: new Date(),
          });
        }
      } catch (err) {
        console.error("Mark as read error:", err);
      }
    });

    socket.on("chatCleared", ({ roomId }) => {
      console.log(`🗑️ Chat cleared for room: ${roomId} by user: ${userName}`);
      // Notify all users in the room that chat has been cleared
      io.to(roomId).emit("chatCleared", { roomId });
    });

    socket.on("ping", (callback) => {
      if (callback) callback({ pong: Date.now() });
    });

    socket.on("disconnect", (reason) => {
      console.log(
        `❌ User disconnected: ${userName} (${userId}), Reason: ${reason}, Socket ID: ${socket.id}`,
      );

      onlineUsers.delete(userId);

      User.findByIdAndUpdate(userId, {
        online: false,
        lastSeen: new Date(),
      }).catch((err) =>
        console.error("Error updating user offline status:", err),
      );

      socket.broadcast.emit("userOffline", {
        userId,
        lastSeen: new Date(),
      });

      for (const mId of Object.keys(meetingRooms)) {
        if (meetingRooms[mId]?.[userId]) {
          delete meetingRooms[mId][userId];
          socket.to(mId).emit("meetingUserLeft", {
            userId,
            name: userName,
          });
        }
      }

      socket.broadcast.emit("endStream", userId);
    });
  });

  console.log(
    "✅ Socket.IO server initialized with polling + websocket transports",
  );
  return io;
};

export const getIo = () => io;
export default setupSocketIo;
