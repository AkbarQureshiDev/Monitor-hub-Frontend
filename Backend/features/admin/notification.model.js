import mongoose from "mongoose";

const notificationSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  type: { 
    type: String, 
    enum: ['meeting_scheduled', 'meeting_starting', 'meeting_cancelled', 'meeting_reminder'],
    required: true 
  },
  title: { type: String, required: true },
  message: { type: String, required: true },
  meeting: { type: mongoose.Schema.Types.ObjectId, ref: "Meeting" },
  read: { type: Boolean, default: false },
  metadata: { type: Object, default: {} }
}, { timestamps: true });

notificationSchema.index({ user: 1, read: 1, createdAt: -1 });

export default mongoose.model("Notification", notificationSchema);