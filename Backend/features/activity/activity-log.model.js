import mongoose from 'mongoose';

const ActivityLogSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
    },
    action: {
        type: String, // e.g., 'TASK_CREATED', 'MEETING_SCHEDULED', 'FINE_ASSIGNED'
        required: true,
    },
    description: {
        type: String, // e.g., 'Assigned Task "Update Dashboard UI" to John Doe'
        required: true,
    },
    role: {
        type: String,
        enum: ['employee', 'admin'],
    },
    targetId: { // Optional: ID of the resource affected (Task, Meeting, etc.)
        type: mongoose.Schema.Types.ObjectId,
        default: null,
    }
}, { timestamps: true });

const ActivityLog = mongoose.model('ActivityLog', ActivityLogSchema);
export default ActivityLog;