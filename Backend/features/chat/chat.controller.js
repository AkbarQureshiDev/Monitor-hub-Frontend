import ChatMessage from "./chat-message.model.js";
import ChatRoom from "./chat-room.model.js";
import User from "../auth/user.model.js";
import mongoose from "mongoose";

const getPrivateRoomId = (a, b) => [a, b].sort().join("_");

// GET /api/chat/history/:roomId
export const getChatHistory = async (req, res) => {
  const { roomId } = req.params;
  const userId = req.user.id.toString();

  const finalRoomId =
    roomId === "global" || roomId.includes("_") || roomId.startsWith("group_")
      ? roomId
      : getPrivateRoomId(userId, roomId);

  try {
    const history = await ChatMessage.find({ 
      room: finalRoomId,
      deletedFor: { $ne: userId }
    })
      .populate("sender", "name avatar online role")
      .populate({
        path: "replyTo",
        populate: { path: "sender", select: "name avatar" }
      })
      .sort({ createdAt: 1 })
      .limit(200);

    res.status(200).json(history);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch chat history" });
  }
};

// GET /api/chat/users
export const getAllChatUsers = async (req, res) => {
  try {
    const users = await User.find({ 
      _id: { $ne: req.user.id },
      blockedUsers: { $ne: req.user.id }
    }).select("name role avatar online lastSeen email status");

    // Get last messages for each user
    const usersWithLastMessage = await Promise.all(
      users.map(async (user) => {
        const roomId = getPrivateRoomId(req.user.id, user._id);
        const lastMessage = await ChatMessage.findOne({ 
          room: roomId,
          deletedFor: { $ne: req.user.id }
        })
          .sort({ createdAt: -1 })
          .populate("sender", "name");

        // Get unread count
        const unreadCount = await ChatMessage.countDocuments({
          room: roomId,
          sender: { $ne: req.user.id },
          readBy: { $ne: req.user.id }
        });

        return {
          ...user.toObject(),
          lastMessage: lastMessage ? {
            text: lastMessage.message,
            time: lastMessage.createdAt,
            sender: lastMessage.sender.name
          } : null,
          unreadCount,
          isBlocked: req.user.blockedUsers?.includes(user._id) || false
        };
      })
    );

    // Get group chats
    const groups = await ChatRoom.find({
      participants: req.user.id,
      isGroup: true
    }).populate('participants', 'name avatar');

    const groupChats = await Promise.all(
      groups.map(async (group) => {
        const lastMessage = await ChatMessage.findOne({ 
          room: group._id,
          deletedFor: { $ne: req.user.id }
        })
          .sort({ createdAt: -1 })
          .populate("sender", "name");

        const unreadCount = await ChatMessage.countDocuments({
          room: group._id,
          sender: { $ne: req.user.id },
          readBy: { $ne: req.user.id }
        });

        return {
          _id: group._id,
          name: group.name,
          avatar: group.avatar,
          isGroup: true,
          participants: group.participants.length,
          lastMessage: lastMessage ? {
            text: lastMessage.message,
            time: lastMessage.createdAt,
            sender: lastMessage.sender.name
          } : null,
          unreadCount
        };
      })
    );

    res.status(200).json([
      { 
        _id: "global", 
        name: "🌍 Global Chat", 
        role: "room", 
        avatar: "🌍",
        online: true,
        participants: await User.countDocuments(),
        lastMessage: null,
        unreadCount: 0
      },
      ...usersWithLastMessage,
      ...groupChats
    ]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch users" });
  }
};

// POST /api/chat/rooms/create
export const createGroupChat = async (req, res) => {
  const { name, participants, description, isPublic } = req.body;
  const userId = req.user.id;

  try {
    const group = await ChatRoom.create({
      name,
      description,
      isGroup: true,
      isPublic: isPublic || false,
      participants: [...participants, userId],
      admin: userId,
      createdAt: new Date()
    });

    const populatedGroup = await group.populate('participants', 'name avatar');
    
    res.status(201).json(populatedGroup);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to create group" });
  }
};

// PUT /api/chat/rooms/:roomId
export const updateChatRoom = async (req, res) => {
  const { roomId } = req.params;
  const updates = req.body;
  const userId = req.user.id;

  try {
    const room = await ChatRoom.findById(roomId);
    
    if (!room) {
      return res.status(404).json({ error: "Room not found" });
    }

    // Check if user has permission
    if (!room.hasPermission(userId)) {
      return res.status(403).json({ error: "Permission denied" });
    }

    // Update custom name if provided
    if (updates.customName) {
      room.customName.set(userId, updates.customName);
      delete updates.customName;
    }

    Object.assign(room, updates);
    await room.save();
    
    res.status(200).json(room);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to update room" });
  }
};

// GET /api/chat/rooms/:roomId
export const getChatRoomInfo = async (req, res) => {
  try {
    const room = await ChatRoom.findById(req.params.roomId)
      .populate('participants', 'name avatar online')
      .populate('admin', 'name avatar')
      .populate('moderators', 'name avatar')
      .populate('pinnedMessages');

    if (!room) {
      return res.status(404).json({ error: "Room not found" });
    }

    res.status(200).json(room);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch room info" });
  }
};

// POST /api/chat/send
export const sendMessage = async (req, res) => {
  try {
    const { recipientId, message, attachments, replyTo } = req.body;
    const senderId = req.user.id;

    let roomId;
    if (recipientId === "global" || recipientId.startsWith("group_")) {
      roomId = recipientId;
    } else {
      roomId = getPrivateRoomId(senderId, recipientId);
    }

    const chatMessage = await ChatMessage.create({
      sender: senderId,
      message,
      room: roomId,
      attachments,
      replyTo
    });

    // Update room's last message
    if (recipientId.startsWith("group_")) {
      await ChatRoom.findByIdAndUpdate(recipientId, {
        lastMessage: chatMessage._id
      });
    }

    const populatedMessage = await chatMessage.populate("sender", "name avatar online");

    res.status(201).json(populatedMessage);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to send message" });
  }
};

// PUT /api/chat/messages/:messageId
export const editMessage = async (req, res) => {
  try {
    const { messageId } = req.params;
    const { message } = req.body;

    const chatMessage = await ChatMessage.findById(messageId);
    
    if (!chatMessage) {
      return res.status(404).json({ error: "Message not found" });
    }

    // Check if user is the sender
    if (chatMessage.sender.toString() !== req.user.id.toString()) {
      return res.status(403).json({ error: "Permission denied" });
    }

    chatMessage.message = message;
    chatMessage.edited = true;
    await chatMessage.save();

    res.status(200).json(chatMessage);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to edit message" });
  }
};

// DELETE /api/chat/messages/:messageId
export const deleteMessage = async (req, res) => {
  try {
    const { messageId } = req.params;
    const { forEveryone } = req.body;
    const userId = req.user.id;

    const chatMessage = await ChatMessage.findById(messageId);
    
    if (!chatMessage) {
      return res.status(404).json({ error: "Message not found" });
    }

    if (forEveryone) {
      // Check permission for group messages
      if (chatMessage.room.startsWith("group_")) {
        const room = await ChatRoom.findOne({ _id: chatMessage.room });
        if (!room.hasPermission(userId)) {
          return res.status(403).json({ error: "Permission denied" });
        }
      } else if (chatMessage.sender.toString() !== userId.toString()) {
        return res.status(403).json({ error: "Permission denied" });
      }
      
      await chatMessage.deleteOne();
    } else {
      // Soft delete for user
      await chatMessage.deleteForUser(userId);
    }

    res.status(200).json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to delete message" });
  }
};

// POST /api/chat/messages/:messageId/react
export const reactToMessage = async (req, res) => {
  try {
    const { messageId } = req.params;
    const { emoji, action } = req.body; // action: 'add' or 'remove'
    const userId = req.user.id;

    const chatMessage = await ChatMessage.findById(messageId);
    
    if (!chatMessage) {
      return res.status(404).json({ error: "Message not found" });
    }

    if (action === 'add') {
      await chatMessage.addReaction(emoji, userId);
    } else if (action === 'remove') {
      await chatMessage.removeReaction(emoji, userId);
    }

    const updatedMessage = await ChatMessage.findById(messageId);
    res.status(200).json(updatedMessage);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to react to message" });
  }
};

// POST /api/chat/messages/:messageId/star
export const starMessage = async (req, res) => {
  try {
    const { messageId } = req.params;
    const { star } = req.body; // true to star, false to unstar
    const userId = req.user.id;

    const chatMessage = await ChatMessage.findById(messageId);
    
    if (!chatMessage) {
      return res.status(404).json({ error: "Message not found" });
    }

    if (star) {
      if (!chatMessage.starredBy.includes(userId)) {
        chatMessage.starredBy.push(userId);
      }
    } else {
      chatMessage.starredBy = chatMessage.starredBy.filter(
        id => id.toString() !== userId.toString()
      );
    }

    await chatMessage.save();
    res.status(200).json(chatMessage);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to star message" });
  }
};

// POST /api/chat/messages/:messageId/forward
export const forwardMessage = async (req, res) => {
  try {
    const { messageId } = req.params;
    const { to, message } = req.body;
    const userId = req.user.id;

    // Get the original message
    const originalMessage = await ChatMessage.findById(messageId)
      .populate("sender", "name avatar");
    
    if (!originalMessage) {
      return res.status(404).json({ error: "Message not found" });
    }

    // Create forwarded message
    const forwardedMessage = await ChatMessage.create({
      sender: userId,
      message: message || `Forwarded: ${originalMessage.message}`,
      room: to.includes('_') || to === 'global' || to.startsWith('group_') 
        ? to 
        : getPrivateRoomId(userId, to),
      forwarded: true,
      originalMessage: {
        id: originalMessage._id,
        sender: originalMessage.sender.name,
        message: originalMessage.message,
        timestamp: originalMessage.createdAt
      }
    });

    const populatedMessage = await forwardedMessage.populate("sender", "name avatar");

    res.status(201).json(populatedMessage);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to forward message" });
  }
};

// GET /api/chat/messages/starred
export const getStarredMessages = async (req, res) => {
  try {
    const starredMessages = await ChatMessage.find({
      starredBy: req.user.id,
      deletedFor: { $ne: req.user.id }
    })
      .populate("sender", "name avatar")
      .sort({ createdAt: -1 });

    res.status(200).json(starredMessages);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch starred messages" });
  }
};

// GET /api/chat/messages/media/:roomId
export const getMediaFiles = async (req, res) => {
  try {
    const { roomId } = req.params;
    const userId = req.user.id;

    const mediaMessages = await ChatMessage.find({
      room: roomId,
      deletedFor: { $ne: userId },
      attachments: { $exists: true, $ne: [] }
    })
      .populate("sender", "name avatar")
      .sort({ createdAt: -1 });

    res.status(200).json(mediaMessages);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch media files" });
  }
};

// POST /api/chat/messages/:messageId/read
export const markAsRead = async (req, res) => {
  try {
    const { messageId } = req.params;
    const userId = req.user.id;

    const chatMessage = await ChatMessage.findById(messageId);
    
    if (!chatMessage) {
      return res.status(404).json({ error: "Message not found" });
    }

    await chatMessage.markAsRead(userId);
    res.status(200).json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to mark as read" });
  }
};

// GET /api/chat/messages/unread/:roomId
export const getUnreadCount = async (req, res) => {
  try {
    const { roomId } = req.params;
    const userId = req.user.id;

    const count = await ChatMessage.countDocuments({
      room: roomId,
      sender: { $ne: userId },
      readBy: { $ne: userId }
    });

    res.status(200).json({ count });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to get unread count" });
  }
};

// POST /api/chat/upload
export const uploadFile = async (req, res) => {
  try {
    console.log("Upload request received");
    console.log("req.file:", req.file);
    console.log("req.files:", req.files);
    
    if (!req.file) {
      console.log("No file in request");
      return res.status(400).json({ error: "No file uploaded" });
    }

    const fileUrl = `${req.protocol}://${req.get('host')}/uploads/chat/${req.file.filename}`;
    
    console.log("File uploaded successfully:", {
      filename: req.file.filename,
      originalname: req.file.originalname,
      size: req.file.size,
      url: fileUrl
    });
    
    res.status(200).json({
      url: fileUrl,
      name: req.file.originalname,
      type: req.file.mimetype,
      size: req.file.size
    });
  } catch (err) {
    console.error("Upload error:", err);
    res.status(500).json({ error: "Failed to upload file" });
  }
};

// DELETE /api/chat/clear/:roomId
export const clearChat = async (req, res) => {
  try {
    const { roomId } = req.params;
    const userId = req.user.id;

    // Check if user is admin (for group chats)
    if (roomId.startsWith("group_")) {
      const room = await ChatRoom.findById(roomId);
      if (room && !room.hasPermission(userId)) {
        return res.status(403).json({ error: "Permission denied" });
      }
    }

    await ChatMessage.deleteMany({ room: roomId });
    res.status(200).json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to clear chat" });
  }
};

// GET /api/chat/search
export const searchMessages = async (req, res) => {
  const { q } = req.query;
  const userId = req.user.id;

  try {
    const messages = await ChatMessage.find({
      $or: [
        { room: { $regex: userId } },
        { room: "global" },
        { room: { $regex: "^group_" } }
      ],
      deletedFor: { $ne: userId },
      $or: [
        { message: { $regex: q, $options: "i" } },
        { "attachments.name": { $regex: q, $options: "i" } }
      ]
    })
      .populate("sender", "name avatar")
      .sort({ createdAt: -1 })
      .limit(50);

    res.status(200).json(messages);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Search failed" });
  }
};

// PUT /api/chat/users/status
export const updateUserStatus = async (req, res) => {
  try {
    const { status, online } = req.body;
    const user = await User.findById(req.user.id);

    if (status !== undefined) user.status = status;
    if (online !== undefined) {
      user.online = online;
      user.lastSeen = new Date();
    }

    await user.save();
    res.status(200).json(user);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to update status" });
  }
};

// GET /api/chat/users/presence
export const getUserPresence = async (req, res) => {
  try {
    const { userIds } = req.query;
    const ids = Array.isArray(userIds) ? userIds : userIds.split(',');

    const users = await User.find({
      _id: { $in: ids }
    }).select("online lastSeen");

    const presence = {};
    users.forEach(user => {
      presence[user._id] = {
        online: user.online,
        lastSeen: user.lastSeen
      };
    });

    res.status(200).json(presence);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to get user presence" });
  }
};

// GET /api/chat/rooms/:roomId/participants
export const getChatParticipants = async (req, res) => {
  try {
    const { roomId } = req.params;
    
    let participants = [];
    
    if (roomId === "global") {
      participants = await User.find({})
        .select("name avatar online role lastSeen")
        .limit(50);
    } else if (roomId.startsWith("group_")) {
      const room = await ChatRoom.findById(roomId)
        .populate('participants', 'name avatar online role lastSeen');
      participants = room?.participants || [];
    } else {
      // Private chat
      const userIds = roomId.split('_');
      participants = await User.find({ _id: { $in: userIds } })
        .select("name avatar online role lastSeen");
    }

    res.status(200).json(participants);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch participants" });
  }
};

// PUT /api/chat/rename/:roomId
export const renameChat = async (req, res) => {
  const { roomId } = req.params;
  const { name } = req.body;
  const userId = req.user.id;

  try {
    // For group chats
    if (roomId.startsWith("group_")) {
      const room = await ChatRoom.findById(roomId);
      
      if (!room) {
        return res.status(404).json({ error: "Room not found" });
      }

      // Check if user has permission
      if (!room.hasPermission(userId)) {
        return res.status(403).json({ error: "Permission denied" });
      }

      room.name = name;
      await room.save();

      res.status(200).json({
        success: true,
        roomId,
        newName: name
      });
    } else {
      // For private chats, update custom name
      const user = await User.findById(userId);
      
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }

      // In a real app, you'd save this to a UserSettings model
      // For now, just return success
      res.status(200).json({
        success: true,
        roomId,
        newName: name
      });
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to rename chat" });
  }
};