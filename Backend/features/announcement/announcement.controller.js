// backend/controllers/announcementController.js
import Announcement from './announcement.model.js';

// Only admin can create
export const createAnnouncement = async (req, res) => {
  if (req.user.role !== 'admin')
    return res.status(403).json({ error: 'Access denied' });

  try {
    const announcement = await Announcement.create({
      ...req.body,
      postedBy: req.user.id,
    });

    await announcement.populate('postedBy', 'name email');

    res.status(201).json(announcement);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to create announcement' });
  }
};

// Everyone logged in can read
export const getAllAnnouncements = async (req, res) => {
  try {
    const announcements = await Announcement.find()
      .populate('postedBy', 'name email role')
      .sort({ createdAt: -1 });

    res.json(announcements);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch announcements' });
  }
};

// Only admin can update
export const updateAnnouncement = async (req, res) => {
  try {
    const updated = await Announcement.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true }
    ).populate('postedBy', 'name email');

    res.json(updated);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to update announcement' });
  }
};

// Only admin can delete
export const deleteAnnouncement = async (req, res) => {
  try {
    await Announcement.findByIdAndDelete(req.params.id);
    res.json({ message: 'Deleted' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to delete announcement' });
  }
};
