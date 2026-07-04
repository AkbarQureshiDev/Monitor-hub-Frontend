import mongoose from "mongoose";

const AttachmentSchema = new mongoose.Schema({
  url: {
    type: String,
    required: true
  },
  name: {
    type: String,
    required: true
  },
  type: {
    type: String,
    required: true
  },
  size: {
    type: Number,
    required: true
  },
  thumbnail: {
    type: String
  }
});

const ChatMessageSchema = new mongoose.Schema(
  {
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    message: {
      type: String,
      trim: true
    },
    room: {
      type: String,
      required: true,
      index: true
    },
    attachments: [AttachmentSchema],
    replyTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "ChatMessage"
    },
    readBy: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }],
    reactions: {
      type: Map,
      of: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
      }],
      default: {}
    },
    edited: {
      type: Boolean,
      default: false
    },
    pinned: {
      type: Boolean,
      default: false
    },
    deletedFor: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }],
    forwarded: {
      type: Boolean,
      default: false
    },
    starredBy: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }]
  },
  { timestamps: true }
);

// Add reaction to message
ChatMessageSchema.methods.addReaction = async function(emoji, userId) {
  if (!this.reactions) {
    this.reactions = new Map();
  }
  
  const users = this.reactions.get(emoji) || [];
  if (!users.includes(userId)) {
    users.push(userId);
    this.reactions.set(emoji, users);
  }
  
  return this.save();
};

// Remove reaction from message
ChatMessageSchema.methods.removeReaction = async function(emoji, userId) {
  if (this.reactions && this.reactions.has(emoji)) {
    const users = this.reactions.get(emoji);
    const updatedUsers = users.filter(id => id.toString() !== userId.toString());
    
    if (updatedUsers.length === 0) {
      this.reactions.delete(emoji);
    } else {
      this.reactions.set(emoji, updatedUsers);
    }
  }
  
  return this.save();
};

// Mark as read by user
ChatMessageSchema.methods.markAsRead = async function(userId) {
  if (!this.readBy.includes(userId)) {
    this.readBy.push(userId);
  }
  return this.save();
};

// Check if user has read the message
ChatMessageSchema.methods.hasRead = function(userId) {
  return this.readBy.some(id => id.toString() === userId.toString());
};

// Soft delete for user
ChatMessageSchema.methods.deleteForUser = async function(userId) {
  if (!this.deletedFor.includes(userId)) {
    this.deletedFor.push(userId);
  }
  return this.save();
};

export default mongoose.model("ChatMessage", ChatMessageSchema);