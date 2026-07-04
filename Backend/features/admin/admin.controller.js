// controllers/adminController.js
import User from "../auth/user.model.js";
import Meeting from "../meeting/meeting.model.js"; // Ensure this model exists

// ------------------ User Management ------------------

// GET /api/admin/employees
export const getAllUsers = async (req, res) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ error: "Access denied." });
  }

  try {
    const users = await User.find({}).select("-password").sort({ createdAt: -1 });
    res.status(200).json(users);
  } catch (err) {
    console.error("getAllUsers error:", err);
    res.status(500).json({ error: "Server error fetching users." });
  }
};

// ------------------ Meeting Management ------------------

// POST /api/admin/meetings
export const scheduleMeeting = async (req, res) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ error: "Access denied." });
  }

  try {
    const { title, description, scheduledTime, meetingId } = req.body;

    const meeting = new Meeting({
      title,
      description,
      scheduledTime,
      meetingId,
      host: req.user.id,
    });

    await meeting.save();
    await meeting.populate("host", "name email");

    res.status(201).json({ message: "Meeting scheduled successfully.", meeting });
  } catch (err) {
    console.error("scheduleMeeting error:", err);
    res.status(500).json({ error: "Server error during meeting scheduling." });
  }
};

// GET /api/admin/meetings
export const getAllMeetings = async (req, res) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ error: "Access denied." });
  }

  try {
    const meetings = await Meeting.find({})
      .populate("host", "name email")
      .sort({ scheduledTime: 1 });

    res.status(200).json(meetings);
  } catch (err) {
    console.error("getAllMeetings error:", err);
    res.status(500).json({ error: "Server error fetching meetings." });
  }
};

// DELETE /api/admin/meetings/:id
export const deleteMeeting = async (req, res) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ error: "Access denied." });
  }

  try {
    const meetingId = req.params.id;
    const meeting = await Meeting.findByIdAndDelete(meetingId);

    if (!meeting) {
      return res.status(404).json({ error: "Meeting not found." });
    }

    res.status(200).json({ message: "Meeting deleted successfully." });
  } catch (err) {
    console.error("deleteMeeting error:", err);
    res.status(500).json({ error: "Server error during meeting deletion." });
  }
};
