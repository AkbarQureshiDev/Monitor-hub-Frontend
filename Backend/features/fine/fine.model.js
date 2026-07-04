import mongoose from 'mongoose';

const FineSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
    },
    reason: {
        type: String,
        required: true,
    },
    amount: {
        type: Number,
        required: true,
        min: 1,
    },
    assignedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
    },
    isPaid: {
        type: Boolean,
        default: false,
    },
    paidDate: {
        type: Date,
    }
}, { timestamps: true });

export default mongoose.model('Fine', FineSchema);
