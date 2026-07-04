import mongoose from "mongoose";

const UserSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true
    },
    password: {
      type: String,
      required: true
    },
    role: {
      type: String,
      enum: ['user', 'admin', 'employee'], // ADDED 'employee' HERE
      default: 'user'
    },
    avatar: {
      type: String,
      default: ""
    },
    online: {
      type: Boolean,
      default: false
    },
    lastSeen: {
      type: Date,
      default: Date.now
    },
    status: {
      type: String,
      default: "Hey there! I'm using ChatApp"
    },
    mutedChats: [{
      type: String
    }],
    blockedUsers: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }],
    theme: {
      type: String,
      enum: ['light', 'dark', 'auto'],
      default: 'auto'
    },
    notifications: {
      messages: { type: Boolean, default: true },
      calls: { type: Boolean, default: true },
      groups: { type: Boolean, default: true }
    },
    privacy: {
      lastSeen: { type: Boolean, default: true },
      profilePhoto: { type: Boolean, default: true },
      status: { type: Boolean, default: true }
    }
  },
  { timestamps: true }
);

// Update lastSeen on login
UserSchema.methods.updateLastSeen = function() {
  this.lastSeen = new Date();
  return this.save();
};

// Toggle online status
UserSchema.methods.setOnline = function(isOnline) {
  this.online = isOnline;
  if (!isOnline) {
    this.lastSeen = new Date();
  }
  return this.save();
};

// Check if user is blocked
UserSchema.methods.isBlocked = function(userId) {
  return this.blockedUsers.some(id => id.toString() === userId.toString());
};

// Check if chat is muted
UserSchema.methods.isChatMuted = function(roomId) {
  return this.mutedChats.includes(roomId);
};

// Toggle mute chat
UserSchema.methods.toggleMuteChat = function(roomId) {
  const index = this.mutedChats.indexOf(roomId);
  if (index === -1) {
    this.mutedChats.push(roomId);
  } else {
    this.mutedChats.splice(index, 1);
  }
  return this.save();
};

export default mongoose.model("User", UserSchema);