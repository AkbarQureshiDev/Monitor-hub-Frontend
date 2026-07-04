import mongoose from "mongoose";

const ChatRoomSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true
    },
    description: {
      type: String
    },
    isGroup: {
      type: Boolean,
      default: false
    },
    isPublic: {
      type: Boolean,
      default: false
    },
    participants: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    }],
    admin: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    moderators: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }],
    avatar: {
      type: String
    },
    theme: {
      type: String,
      default: "default"
    },
    pinnedMessages: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ChatMessage'
    }],
    lastMessage: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ChatMessage'
    },
    settings: {
      allowInvites: { type: Boolean, default: true },
      allowMedia: { type: Boolean, default: true },
      allowFiles: { type: Boolean, default: true },
      allowVoice: { type: Boolean, default: true },
      slowMode: { type: Number, default: 0 } // seconds between messages
    },
    customName: {
      type: Map,
      of: String,
      default: {}
    }
  },
  { timestamps: true }
);

// Get room display name for specific user
ChatRoomSchema.methods.getDisplayName = function(userId) {
  if (this.customName && this.customName.has(userId)) {
    return this.customName.get(userId);
  }
  return this.name;
};

// Check if user is participant
ChatRoomSchema.methods.isParticipant = function(userId) {
  return this.participants.some(id => id.toString() === userId.toString());
};

// Check if user is admin or moderator
ChatRoomSchema.methods.hasPermission = function(userId) {
  return this.admin.toString() === userId.toString() || 
         this.moderators.some(id => id.toString() === userId.toString());
};

// Add participant to room
ChatRoomSchema.methods.addParticipant = async function(userId) {
  if (!this.isParticipant(userId)) {
    this.participants.push(userId);
    await this.save();
  }
};

// Remove participant from room
ChatRoomSchema.methods.removeParticipant = async function(userId) {
  this.participants = this.participants.filter(
    id => id.toString() !== userId.toString()
  );
  await this.save();
};

export default mongoose.model("ChatRoom", ChatRoomSchema);