import mongoose from "mongoose";

const attendanceSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  joinedAt: Date,
  leftAt: Date,
  duration: Number, // in minutes
  isMuted: { type: Boolean, default: false },
  hasVideo: { type: Boolean, default: true },
  isScreenSharing: { type: Boolean, default: false },
  handRaised: { type: Boolean, default: false }
});

const meetingMessageSchema = new mongoose.Schema({
  sender: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  message: String,
  type: { 
    type: String, 
    enum: ['text', 'system', 'join', 'leave', 'hand_raised'], 
    default: 'text' 
  },
  timestamp: { type: Date, default: Date.now }
});

const meetingNoteSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  content: String,
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

const actionItemSchema = new mongoose.Schema({
  title: String,
  description: String,
  assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  dueDate: Date,
  status: { type: String, enum: ['pending', 'in-progress', 'completed'], default: 'pending' },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  createdAt: { type: Date, default: Date.now }
});

const meetingFileSchema = new mongoose.Schema({
  fileName: String,
  fileUrl: String,
  fileType: String,
  fileSize: Number,
  uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  uploadedAt: { type: Date, default: Date.now }
});

const meetingSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: String,
  agenda: String,
  meetingType: { 
    type: String, 
    enum: ['online', 'offline'], 
    default: 'online' 
  },
  meetingLink: String,
  location: String, // for offline meetings
  meetingId: { type: String, unique: true },
  host: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  coHosts: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  participants: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  assignedTo: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }], // specific employees
  assignedTeams: [String], // team names
  assignedDepartments: [String], // department names
  scheduledTime: { type: Date, required: true },
  duration: { type: Number, default: 60 }, // in minutes
  priority: { 
    type: String, 
    enum: ['low', 'medium', 'high', 'urgent'], 
    default: 'medium' 
  },
  status: {
    type: String,
    enum: ['scheduled', 'live', 'completed', 'cancelled'],
    default: 'scheduled'
  },
  isEnded: { type: Boolean, default: false },
  isActive: { type: Boolean, default: false },
  settings: {
    allowScreenShare: { type: Boolean, default: true },
    allowChat: { type: Boolean, default: true },
    allowRaiseHand: { type: Boolean, default: true },
    muteOnEntry: { type: Boolean, default: false },
    recordMeeting: { type: Boolean, default: false },
    requirePassword: { type: Boolean, default: false },
    maxParticipants: { type: Number, default: 100 },
    waitingRoom: { type: Boolean, default: false }
  },
  meetingPassword: String,
  attendance: [attendanceSchema],
  messages: [meetingMessageSchema],
  notes: [meetingNoteSchema],
  actionItems: [actionItemSchema],
  files: [meetingFileSchema],
  recordingUrl: String,
  endedAt: Date,
  actualDuration: Number, // actual duration in minutes
  reminderSent: { type: Boolean, default: false }
}, { timestamps: true });

// Index for faster queries
meetingSchema.index({ scheduledTime: 1, status: 1 });
meetingSchema.index({ 'assignedTo': 1 });
meetingSchema.index({ host: 1 });

export default mongoose.model("Meeting", meetingSchema);