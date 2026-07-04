import ActivityLog from './activity-log.model.js';

// @desc    Get recent activity logs (Admin only)
// @route   GET /api/activitylogs
// @access  Private/Admin
export const getRecentActivityLogs = async (req, res) => {
    if (req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Access denied. Admin access required.' });
    }

    try {
        const logs = await ActivityLog.find({})
            .populate('userId', 'name role')
            .sort({ createdAt: -1 }) // Newest first
            .limit(100);

        res.status(200).json(logs);
    } catch (error) {
        res.status(500).json({ error: 'Server error while fetching activity logs.' });
    }
};

// @desc    Get user's own activity logs (Employee)
// @route   GET /api/activitylogs/my
// @access  Private/Employee
export const getMyActivityLogs = async (req, res) => {
    try {
        const logs = await ActivityLog.find({ userId: req.user.id })
            .sort({ createdAt: -1 })
            .limit(50); 
            
        res.status(200).json(logs);
    } catch (error) {
        res.status(500).json({ error: 'Server error while fetching personal activity logs.' });
    }
};