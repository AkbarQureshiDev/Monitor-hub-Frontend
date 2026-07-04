import mongoose from 'mongoose';

const screenSessionSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  sessionId: {
    type: String,
    required: true,
    unique: true
  },
  startTime: {
    type: Date,
    default: Date.now
  },
  endTime: {
    type: Date
  },
  duration: {
    type: Number, // in seconds
    default: 0
  },
  status: {
    type: String,
    enum: ['active', 'paused', 'ended'],
    default: 'active'
  },
  streamQuality: {
    type: String,
    enum: ['low', 'medium', 'high'],
    default: 'medium'
  },
  hasWebcam: {
    type: Boolean,
    default: false
  },
  hasAudio: {
    type: Boolean,
    default: false
  },
  frameCount: {
    type: Number,
    default: 0
  },
  averageFPS: {
    type: Number,
    default: 0
  },
  dataTransferred: {
    type: Number, // in bytes
    default: 0
  },
  screenshots: [{
    timestamp: Date,
    filename: String,
    size: Number
  }],
  activities: [{
    timestamp: Date,
    action: String, // 'started', 'paused', 'resumed', 'ended', 'quality_changed'
    details: mongoose.Schema.Types.Mixed
  }],
  adminViewers: [{
    adminId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    viewedAt: Date,
    duration: Number // viewing duration in seconds
  }],
  metadata: {
    userAgent: String,
    screenResolution: String,
    browserInfo: String,
    ipAddress: String
  }
}, {
  timestamps: true
});

// Indexes for better performance
screenSessionSchema.index({ userId: 1, status: 1 });
screenSessionSchema.index({ startTime: -1 });
screenSessionSchema.index({ sessionId: 1 });

// Virtual for session duration
screenSessionSchema.virtual('sessionDuration').get(function() {
  if (this.endTime) {
    return Math.floor((this.endTime - this.startTime) / 1000);
  }
  return Math.floor((Date.now() - this.startTime) / 1000);
});

// Method to end session
screenSessionSchema.methods.endSession = function() {
  this.endTime = new Date();
  this.status = 'ended';
  this.duration = Math.floor((this.endTime - this.startTime) / 1000);
  return this.save();
};

// Method to add activity
screenSessionSchema.methods.addActivity = function(action, details = {}) {
  this.activities.push({
    timestamp: new Date(),
    action,
    details
  });
  return this.save();
};

// Method to add admin viewer
screenSessionSchema.methods.addViewer = function(adminId) {
  const existingViewer = this.adminViewers.find(v => v.adminId.toString() === adminId.toString());
  if (!existingViewer) {
    this.adminViewers.push({
      adminId,
      viewedAt: new Date(),
      duration: 0
    });
  }
  return this.save();
};

export default mongoose.model('ScreenSession', screenSessionSchema);