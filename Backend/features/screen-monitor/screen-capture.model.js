import mongoose from 'mongoose';
import fs from 'fs/promises';
import path from 'path';

const screenCaptureSchema = new mongoose.Schema({
  sessionId: {
    type: String,
    required: true
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  captureType: {
    type: String,
    enum: ['screen', 'webcam', 'both'],
    required: true
  },
  filename: {
    type: String,
    required: true
  },
  filepath: {
    type: String,
    required: true
  },
  fileSize: {
    type: Number,
    required: true
  },
  resolution: {
    width: Number,
    height: Number
  },
  quality: {
    type: String,
    enum: ['low', 'medium', 'high'],
    default: 'medium'
  },
  frameNumber: {
    type: Number,
    default: 0
  },
  timestamp: {
    type: Date,
    default: Date.now
  },
  metadata: {
    fps: Number,
    compression: String,
    format: String,
    duration: Number // for video captures
  },
  isKeyframe: {
    type: Boolean,
    default: false
  },
  retentionPolicy: {
    deleteAfter: {
      type: Date,
      default: () => new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 days
    },
    archived: {
      type: Boolean,
      default: false
    }
  }
}, {
  timestamps: true
});

// Indexes
screenCaptureSchema.index({ sessionId: 1, timestamp: -1 });
screenCaptureSchema.index({ userId: 1, timestamp: -1 });
screenCaptureSchema.index({ 'retentionPolicy.deleteAfter': 1 });

// Method to mark for deletion
screenCaptureSchema.methods.markForDeletion = function(days = 7) {
  this.retentionPolicy.deleteAfter = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  return this.save();
};

// Static method to cleanup old captures
screenCaptureSchema.statics.cleanupOldCaptures = async function() {
  const oldCaptures = await this.find({
    'retentionPolicy.deleteAfter': { $lt: new Date() },
    'retentionPolicy.archived': false
  });

  for (const capture of oldCaptures) {
    try {
      // Delete physical file
      await fs.unlink(capture.filepath);
      // Delete database record
      await this.findByIdAndDelete(capture._id);
    } catch (error) {
      console.error(`Failed to delete capture ${capture._id}:`, error);
    }
  }

  return oldCaptures.length;
};

export default mongoose.model('ScreenCapture', screenCaptureSchema);