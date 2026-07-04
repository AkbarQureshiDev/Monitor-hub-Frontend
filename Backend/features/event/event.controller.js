import Event from "./event.model.js";

// Get all events (public or admin)
export const getAllEvents = async (req, res) => {
  try {
    let query = {};
    
    if (!req.user || req.user.role !== 'admin') {
      query = { startTime: { $gte: new Date() } };
     }
    
    const events = await Event.find(query).populate("createdBy", "name email").sort({ startTime: 1 });
    res.json(events);
  } catch (err) {
    console.error("Error fetching events:", err.message);
    res.status(500).json({ error: "Failed to fetch events" });
  }
};

// Create event (admin only)
export const createEvent = async (req, res) => {
  try {
    if (!req.user || req.user.role !== "admin") {
      return res.status(403).json({ error: "Access denied" });
    }

    const { title, description, location, type, startTime } = req.body;

    if (!title || !location || !startTime) {
      return res.status(400).json({ error: "Title, location, and startTime are required" });
    }

    const event = await Event.create({
      title,
      description,
      location,
      type,
      startTime,
      createdBy: req.user.id,
    });

    await event.populate("createdBy", "name email");

    res.status(201).json({ event });
  } catch (err) {
    console.error("Error creating event:", err.message);
    res.status(500).json({ error: "Failed to create event" });
  }
};

// Update event (admin only)
export const updateEvent = async (req, res) => {
  try {
    if (!req.user || req.user.role !== "admin") {
      return res.status(403).json({ error: "Access denied" });
    }

    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ error: "Event not found" });

    const { title, description, location, type, startTime } = req.body;
    if (title !== undefined) event.title = title;
    if (description !== undefined) event.description = description;
    if (location !== undefined) event.location = location;
    if (type !== undefined) event.type = type;
    if (startTime !== undefined) event.startTime = startTime;

    await event.save();
    await event.populate("createdBy", "name email");

    res.json({ event });
  } catch (err) {
    console.error("Error updating event:", err.message);
    res.status(500).json({ error: "Failed to update event" });
  }
};

// Delete event (admin only)
export const deleteEvent = async (req, res) => {
  try {
    if (!req.user || req.user.role !== "admin") {
      return res.status(403).json({ error: "Access denied" });
    }

    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ error: "Event not found" });

    await event.deleteOne();
    res.json({ message: "Event deleted successfully" });
  } catch (err) {
    console.error("Error deleting event:", err.message);
    res.status(500).json({ error: "Failed to delete event" });
  }
};