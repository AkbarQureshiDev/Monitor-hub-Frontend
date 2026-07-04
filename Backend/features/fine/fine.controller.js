import Fine from './fine.model.js';
import { logActivity } from '../../shared/utils/activityLogger.js';

// Assign Fine (Admin)
export const assignFine = async (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Access denied.' });

  try {
    const { userId, reason, amount } = req.body;
    if (!userId || !reason || !amount || amount <= 0)
      return res.status(400).json({ error: 'Invalid fine data.' });

    const fine = await Fine.create({
      userId,
      reason,
      amount,
      assignedBy: req.user.id,
    });

    await fine.populate([
      { path: 'userId', select: 'name email' },
      { path: 'assignedBy', select: 'name' },
    ]);

    logActivity(req.user, 'FINE_ASSIGNED', `Assigned ₹${amount} fine to ${fine.userId.name}`, fine._id);
    res.status(201).json({ fine });
  } catch (err) {
    console.error('assignFine error:', err);
    res.status(500).json({ error: 'Server error while assigning fine.' });
  }
};

// Get All Fines (Admin)
export const getAllFines = async (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Access denied.' });

  try {
    const fines = await Fine.find()
      .populate('userId', 'name email')
      .populate('assignedBy', 'name')
      .sort({ createdAt: -1 });

    res.json(fines);
  } catch (err) {
    console.error('getAllFines error:', err);
    res.status(500).json({ error: 'Failed to fetch fines.' });
  }
};

// Get My Fines (Employee) – only unpaid
export const getMyFines = async (req, res) => {
  try {
    const fines = await Fine.find({ userId: req.user.id, isPaid: false })
      .populate('assignedBy', 'name')
      .sort({ createdAt: -1 });

    res.json(fines);
  } catch (err) {
    console.error('getMyFines error:', err);
    res.status(500).json({ error: 'Failed to fetch personal fines.' });
  }
};

// Mark Fine Paid
export const markFinePaid = async (req, res) => {
  try {
    console.log('markFinePaid ID:', req.params.id);
    const fine = await Fine.findById(req.params.id).populate('userId', 'name');
    if (!fine) return res.status(404).json({ error: 'Fine not found.' });

    const requesterId = req.user.id;
    if (req.user.role !== 'admin' && fine.userId._id.toString() !== requesterId)
      return res.status(403).json({ error: 'Access denied.' });

    if (fine.isPaid) return res.status(400).json({ error: 'Fine already paid.' });

    fine.isPaid = true;
    fine.paidDate = new Date();
    await fine.save();

    logActivity(req.user, 'FINE_PAID', `Fine of ₹${fine.amount} for ${fine.userId.name} marked as paid`, fine._id);
    res.json({ fine });
  } catch (err) {
    console.error('markFinePaid error:', err);
    res.status(500).json({ error: 'Failed to update fine.' });
  }
};

// Delete Fine (Admin)
export const deleteFine = async (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Access denied.' });

  try {
    console.log('deleteFine ID:', req.params.id);
    const fine = await Fine.findById(req.params.id).populate('userId', 'name');
    if (!fine) return res.status(404).json({ error: 'Fine not found.' });

    const result = await Fine.deleteOne({ _id: fine._id });
    if (result.deletedCount === 0) {
      return res.status(500).json({ error: 'Delete operation failed.' });
    }

    logActivity(req.user, 'FINE_DELETED', `Deleted fine of ₹${fine.amount} for ${fine.userId.name}`, fine._id);
    res.json({ message: 'Fine deleted successfully.' });
  } catch (err) {
    console.error('deleteFine error:', err);
    res.status(500).json({ error: 'Failed to delete fine.' });
  }
};

// Edit Fine (Admin)
export const editFine = async (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Access denied.' });

  try {
    console.log('editFine ID:', req.params.id);

    const fine = await Fine.findById(req.params.id);
    if (!fine) return res.status(404).json({ error: 'Fine not found.' });

    const { userId, reason, amount } = req.body;
    if (!userId || !reason || !amount || amount <= 0)
      return res.status(400).json({ error: 'Invalid fine data.' });

    fine.userId = userId;
    fine.reason = reason;
    fine.amount = amount;
    await fine.save();

    await fine.populate([
      { path: 'userId', select: 'name email' },
      { path: 'assignedBy', select: 'name' },
    ]);

    logActivity(req.user, 'FINE_EDITED', `Edited fine for ${fine.userId.name}`, fine._id);
    res.json({ fine });
  } catch (err) {
    console.error('editFine error:', err);
    res.status(500).json({ error: 'Failed to update fine.' });
  }
};
