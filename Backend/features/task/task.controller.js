import Task from './task.model.js';
import { logActivity } from '../../shared/utils/activityLogger.js';

// ADMIN: Create task
export const createTask = async (req, res) => {
    if (req.user.role !== 'admin') return res.status(403).json({ error: 'Access denied.' });
    try {
        const { title, description, assignee, dueDate } = req.body;
        const task = new Task({ title, description, assignee, dueDate, assignedBy: req.user.id, status: 'pending' });
        await task.save();
        await task.populate('assignee', 'name email');
        logActivity(req.user, 'TASK_CREATED', `Created task "${task.title}" and assigned to ${task.assignee.name}.`, task._id);
        res.status(201).json({ message: 'Task assigned successfully.', task });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Server error during task creation.' });
    }
};

// EMPLOYEE: Get tasks assigned to logged-in user
export const getMyTasks = async (req, res) => {
    try {
        const tasks = await Task.find({ assignee: req.user.id }).populate('assignedBy', 'name email').sort({ dueDate: 1 });
        res.status(200).json(tasks);
    } catch (error) {
        res.status(500).json({ error: 'Server error while fetching tasks.' });
    }
};

// ADMIN: Get all tasks
export const getAllTasks = async (req, res) => {
    if (req.user.role !== 'admin') return res.status(403).json({ error: 'Access denied.' });
    try {
        const tasks = await Task.find({}).populate('assignee', 'name email').populate('assignedBy', 'name email').sort({ createdAt: -1 });
        res.status(200).json(tasks);
    } catch (error) {
        res.status(500).json({ error: 'Server error while fetching all tasks.' });
    }
};

// EMPLOYEE & ADMIN: Update status
export const updateTaskStatus = async (req, res) => {
    try {
        const { status } = req.body;
        const task = await Task.findById(req.params.id).populate('assignee', 'name');
        if (!task) return res.status(404).json({ error: 'Task not found.' });
        if (req.user.role !== 'admin' && task.assignee._id.toString() !== req.user.id.toString()) return res.status(403).json({ error: 'Access denied.' });
        const oldStatus = task.status;
        task.status = status;
        await task.save();
        logActivity(req.user, 'TASK_STATUS_CHANGE', `${req.user.name} updated status of task "${task.title}" from ${oldStatus} to ${status}.`, task._id);
        res.status(200).json({ message: 'Task status updated.', task });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Server error during task update.' });
    }
};

// ADMIN: Delete task
export const deleteTask = async (req, res) => {
    if (req.user.role !== 'admin') return res.status(403).json({ error: 'Access denied.' });
    try {
        const task = await Task.findByIdAndDelete(req.params.id);
        if (!task) return res.status(404).json({ error: 'Task not found.' });
        logActivity(req.user, 'TASK_DELETED', `${req.user.name} deleted task: "${task.title}".`, task._id);
        res.status(200).json({ message: 'Task deleted successfully.' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Server error during task deletion.' });
    }
};