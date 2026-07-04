import Meeting from "./meeting.model.js";
import User from "../auth/user.model.js";
import Task from "../task/task.model.js";
import { getIo } from "../../shared/utils/socketManager.js";

// Generate unique meeting ID
const generateMeetingId = () => {
  return `MTG-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
};

// Create Meeting (Admin)
export const createMeetingAdmin = async (req, res) => {
  try {
    const { 
      title, 
      description, 
      agenda,
      meetingType,
      meetingLink,
      location,
      scheduledTime, 
      duration,
      priority,
      assignedTo,
      assignedTeams,
      assignedDepartments,
      settings, 
      meetingPassword 
    } = req.body;
    
    const meetingId = generateMeetingId();
    
    const newMeeting = new Meeting({
      title,
      description,
      agenda,
      meetingType: meetingType || 'online',
      meetingLink,
      location,
      scheduledTime,
      duration: duration || 60,
      priority: priority || 'medium',
      meetingId,
      host: req.user.id,
      assignedTo: assignedTo || [],
      assignedTeams: assignedTeams || [],
      assignedDepartments: assignedDepartments || [],
      participants: [],
      status: 'scheduled',
      isEnded: false,
      settings: {
        allowScreenShare: settings?.allowScreenShare ?? true,
        allowChat: settings?.allowChat ?? true,
        allowRaiseHand: settings?.allowRaiseHand ?? true,
        muteOnEntry: settings?.muteOnEntry ?? false,
        recordMeeting: settings?.recordMeeting ?? false,
        requirePassword: settings?.requirePassword ?? false,
        maxParticipants: settings?.maxParticipants ?? 100,
        waitingRoom: settings?.waitingRoom ?? false
      },
      meetingPassword: settings?.requirePassword ? meetingPassword : null
    });
    
    await newMeeting.save();
    const populatedMeeting = await Meeting.findById(newMeeting._id)
      .populate("host", "name avatar email")
      .populate("assignedTo", "name avatar email")
      .populate("coHosts", "name avatar email");
    
    // Send real-time notification to assigned employees
    const io = getIo();
    if (io) {
      // Notify all assigned employees
      if (assignedTo && assignedTo.length > 0) {
        assignedTo.forEach(userId => {
          io.to(userId.toString()).emit("newMeetingAssigned", {
            meeting: populatedMeeting,
            message: `You have been assigned to meeting: ${title}`
          });
        });
      }
      
      // Broadcast to all for general notification
      io.emit("newMeetingScheduled", {
        meeting: {
          _id: populatedMeeting._id,
          title: populatedMeeting.title,
          scheduledTime: populatedMeeting.scheduledTime,
          meetingId: populatedMeeting.meetingId,
          host: populatedMeeting.host,
          priority: populatedMeeting.priority
        },
        message: `New meeting scheduled: ${title}`
      });
    }
    
    // Schedule reminder notification (5 minutes before)
    scheduleReminder(populatedMeeting);
    
    res.status(201).json({ 
      message: "Meeting scheduled successfully", 
      meeting: populatedMeeting 
    });
  } catch (error) {
    console.error('Create meeting error:', error);
    res.status(500).json({ error: error.message || "Failed to schedule meeting" });
  }
};

// Schedule meeting reminder
const scheduleReminder = (meeting) => {
  const notificationTime = new Date(meeting.scheduledTime);
  notificationTime.setMinutes(notificationTime.getMinutes() - 5);
  
  const now = new Date();
  if (notificationTime > now) {
    const timeUntilNotification = notificationTime.getTime() - now.getTime();
    setTimeout(async () => {
      const io = getIo();
      if (io) {
        // Update reminder sent flag
        await Meeting.findByIdAndUpdate(meeting._id, { reminderSent: true });
        
        // Send to assigned employees
        if (meeting.assignedTo && meeting.assignedTo.length > 0) {
          meeting.assignedTo.forEach(userId => {
            const userIdStr = userId._id ? userId._id.toString() : userId.toString();
            io.to(userIdStr).emit("meetingReminder", {
              meetingId: meeting.meetingId,
              title: meeting.title,
              scheduledTime: meeting.scheduledTime,
              meetingLink: meeting.meetingLink,
              message: `Meeting "${meeting.title}" starts in 5 minutes`
            });
          });
        }
      }
    }, timeUntilNotification);
  }
};

// Update Meeting (Admin)
export const updateMeetingAdmin = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;
    
    const meeting = await Meeting.findById(id);
    if (!meeting) {
      return res.status(404).json({ error: "Meeting not found" });
    }
    
    // Update meeting fields
    Object.keys(updateData).forEach(key => {
      if (key !== '_id' && key !== 'meetingId') {
        meeting[key] = updateData[key];
      }
    });
    
    await meeting.save();
    
    const populatedMeeting = await Meeting.findById(id)
      .populate("host", "name avatar email")
      .populate("assignedTo", "name avatar email")
      .populate("coHosts", "name avatar email");
    
    // Notify assigned employees about update
    const io = getIo();
    if (io && meeting.assignedTo) {
      meeting.assignedTo.forEach(userId => {
        io.to(userId.toString()).emit("meetingUpdated", {
          meeting: populatedMeeting,
          message: `Meeting "${meeting.title}" has been updated`
        });
      });
    }
    
    res.json({ 
      message: "Meeting updated successfully", 
      meeting: populatedMeeting 
    });
  } catch (error) {
    console.error('Update meeting error:', error);
    res.status(500).json({ error: "Failed to update meeting" });
  }
};

// List Meetings (Admin)
export const listMeetingsAdmin = async (req, res) => {
  try {
    const { status, startDate, endDate } = req.query;
    
    let query = {};
    if (status) {
      query.status = status;
    }
    if (startDate && endDate) {
      query.scheduledTime = {
        $gte: new Date(startDate),
        $lte: new Date(endDate)
      };
    }
    
    const meetings = await Meeting.find(query)
      .populate("host", "name avatar email")
      .populate("assignedTo", "name avatar email")
      .populate("coHosts", "name avatar email")
      .sort({ scheduledTime: -1 });
      
    res.json(meetings);
  } catch (err) {
    console.error('List meetings error:', err);
    res.status(500).json({ error: "Failed to fetch meetings" });
  }
};

// List Meetings (Employee)
export const listMeetingsEmployee = async (req, res) => {
  try {
    const userId = req.user.id;
    const { status } = req.query;
    
    let query = {
      $or: [
        { assignedTo: userId },
        { host: userId },
        { coHosts: userId }
      ]
    };
    
    if (status) {
      query.status = status;
    }
    
    const meetings = await Meeting.find(query)
      .populate("host", "name avatar email")
      .populate("assignedTo", "name avatar email")
      .populate("coHosts", "name avatar email")
      .sort({ scheduledTime: 1 });
      
    res.json(meetings);
  } catch (err) {
    console.error('List employee meetings error:', err);
    res.status(500).json({ error: "Error fetching meetings" });
  }
};

// Get Meeting by Category (Upcoming, Live, Completed)
export const getMeetingsByCategory = async (req, res) => {
  try {
    const userId = req.user.id;
    const now = new Date();
    
    const baseQuery = {
      $or: [
        { assignedTo: userId },
        { host: userId },
        { coHosts: userId }
      ]
    };
    
    const upcoming = await Meeting.find({
      ...baseQuery,
      status: 'scheduled',
      scheduledTime: { $gt: now }
    })
      .populate("host", "name avatar email")
      .populate("assignedTo", "name avatar email")
      .sort({ scheduledTime: 1 });
    
    const live = await Meeting.find({
      ...baseQuery,
      status: 'live'
    })
      .populate("host", "name avatar email")
      .populate("assignedTo", "name avatar email")
      .sort({ scheduledTime: -1 });
    
    const completed = await Meeting.find({
      ...baseQuery,
      status: 'completed'
    })
      .populate("host", "name avatar email")
      .populate("assignedTo", "name avatar email")
      .populate("attendance.user", "name avatar")
      .sort({ scheduledTime: -1 })
      .limit(50);
    
    res.json({ upcoming, live, completed });
  } catch (error) {
    console.error('Get meetings by category error:', error);
    res.status(500).json({ error: "Failed to fetch meetings" });
  }
};

// Delete Meeting (Admin)
export const deleteMeetingAdmin = async (req, res) => {
  try {
    const meeting = await Meeting.findById(req.params.id);
    if (!meeting) {
      return res.status(404).json({ error: "Meeting not found" });
    }
    
    // Send notification about meeting cancellation
    const io = getIo();
    if (io && meeting.assignedTo) {
      meeting.assignedTo.forEach(userId => {
        io.to(userId.toString()).emit("meetingCancelled", {
          meetingId: meeting.meetingId,
          title: meeting.title,
          message: `Meeting "${meeting.title}" has been cancelled`
        });
      });
    }
    
    await Meeting.findByIdAndDelete(req.params.id);
    res.json({ message: "Meeting deleted successfully" });
  } catch (err) {
    console.error('Delete meeting error:', err);
    res.status(500).json({ error: "Delete failed" });
  }
};

// Start Meeting (Change status to live)
export const startMeeting = async (req, res) => {
  try {
    const meeting = await Meeting.findById(req.params.id);
    if (!meeting) {
      return res.status(404).json({ error: "Meeting not found" });
    }
    
    meeting.status = 'live';
    meeting.isActive = true;
    await meeting.save();
    
    const io = getIo();
    if (io && meeting.assignedTo) {
      meeting.assignedTo.forEach(userId => {
        io.to(userId.toString()).emit("meetingStarted", {
          meetingId: meeting.meetingId,
          title: meeting.title,
          meetingLink: meeting.meetingLink,
          message: `Meeting "${meeting.title}" is now live`
        });
      });
    }
    
    res.json({ message: "Meeting started", meeting });
  } catch (error) {
    console.error('Start meeting error:', error);
    res.status(500).json({ error: "Failed to start meeting" });
  }
};

// End Meeting
export const endMeeting = async (req, res) => {
  try {
    const meeting = await Meeting.findById(req.params.id);
    if (!meeting) {
      return res.status(404).json({ error: "Meeting not found" });
    }
    
    // Only host or co-hosts can end meeting
    const isHost = meeting.host.toString() === req.user.id;
    const isCoHost = meeting.coHosts.some(coHost => coHost.toString() === req.user.id);
    
    if (!isHost && !isCoHost) {
      return res.status(403).json({ error: "Only host or co-hosts can end meeting" });
    }
    
    meeting.status = 'completed';
    meeting.isEnded = true;
    meeting.isActive = false;
    meeting.endedAt = new Date();
    
    // Calculate actual duration
    const startTime = new Date(meeting.scheduledTime);
    const endTime = new Date();
    meeting.actualDuration = Math.floor((endTime - startTime) / 1000 / 60);
    
    await meeting.save();
    
    // Send notification about meeting ended
    const io = getIo();
    if (io) {
      io.to(meeting.meetingId).emit("meetingEnded", {
        meetingId: meeting.meetingId,
        title: meeting.title,
        duration: meeting.actualDuration,
        endedBy: req.user.id
      });
    }
    
    res.json({ success: true, duration: meeting.actualDuration });
  } catch (err) {
    console.error('End meeting error:', err);
    res.status(500).json({ error: "Failed to end meeting" });
  }
};

// Join Meeting (Track attendance)
export const joinMeeting = async (req, res) => {
  try {
    const { meetingId } = req.params;
    const userId = req.user.id;
    
    const meeting = await Meeting.findOne({ meetingId });
    if (!meeting) {
      return res.status(404).json({ error: "Meeting not found" });
    }
    
    // Check if user is already in attendance
    const existingAttendance = meeting.attendance.find(
      a => a.user.toString() === userId && !a.leftAt
    );
    
    if (existingAttendance) {
      return res.json({ message: "Already joined", attendance: existingAttendance });
    }
    
    // Add attendance record
    meeting.attendance.push({
      user: userId,
      joinedAt: new Date()
    });
    
    await meeting.save();
    
    const io = getIo();
    if (io) {
      io.to(meetingId).emit("userJoined", {
        userId,
        meetingId,
        timestamp: new Date()
      });
    }
    
    res.json({ message: "Joined meeting successfully" });
  } catch (error) {
    console.error('Join meeting error:', error);
    res.status(500).json({ error: "Failed to join meeting" });
  }
};

// Leave Meeting (Update attendance)
export const leaveMeeting = async (req, res) => {
  try {
    const { meetingId } = req.params;
    const userId = req.user.id;
    
    const meeting = await Meeting.findOne({ meetingId });
    if (!meeting) {
      return res.status(404).json({ error: "Meeting not found" });
    }
    
    // Find active attendance record
    const attendance = meeting.attendance.find(
      a => a.user.toString() === userId && !a.leftAt
    );
    
    if (attendance) {
      attendance.leftAt = new Date();
      // Calculate duration in minutes
      const duration = Math.floor((attendance.leftAt - attendance.joinedAt) / 1000 / 60);
      attendance.duration = duration;
      
      await meeting.save();
      
      const io = getIo();
      if (io) {
        io.to(meetingId).emit("userLeft", {
          userId,
          meetingId,
          duration,
          timestamp: new Date()
        });
      }
    }
    
    res.json({ message: "Left meeting successfully" });
  } catch (error) {
    console.error('Leave meeting error:', error);
    res.status(500).json({ error: "Failed to leave meeting" });
  }
};

// Get Meeting Details
export const getMeetingDetails = async (req, res) => {
  try {
    const meeting = await Meeting.findOne({ meetingId: req.params.meetingId })
      .populate("host", "name avatar email")
      .populate("assignedTo", "name avatar email department")
      .populate("coHosts", "name avatar email")
      .populate("attendance.user", "name avatar")
      .populate("messages.sender", "name avatar")
      .populate("notes.user", "name avatar")
      .populate("actionItems.assignedTo", "name avatar")
      .populate("actionItems.createdBy", "name avatar")
      .populate("files.uploadedBy", "name avatar");
    
    if (!meeting) {
      return res.status(404).json({ error: "Meeting not found" });
    }
    
    res.json(meeting);
  } catch (error) {
    console.error('Get meeting details error:', error);
    res.status(500).json({ error: "Failed to fetch meeting details" });
  }
};

// Add Meeting Note
export const addMeetingNote = async (req, res) => {
  try {
    const { meetingId } = req.params;
    const { content } = req.body;
    const userId = req.user.id;
    
    const meeting = await Meeting.findOne({ meetingId });
    if (!meeting) {
      return res.status(404).json({ error: "Meeting not found" });
    }
    
    meeting.notes.push({
      user: userId,
      content,
      createdAt: new Date(),
      updatedAt: new Date()
    });
    
    await meeting.save();
    
    const populatedMeeting = await Meeting.findOne({ meetingId })
      .populate("notes.user", "name avatar");
    
    res.json({ 
      message: "Note added successfully", 
      notes: populatedMeeting.notes 
    });
  } catch (error) {
    console.error('Add note error:', error);
    res.status(500).json({ error: "Failed to add note" });
  }
};

// Update Meeting Note
export const updateMeetingNote = async (req, res) => {
  try {
    const { meetingId, noteId } = req.params;
    const { content } = req.body;
    const userId = req.user.id;
    
    const meeting = await Meeting.findOne({ meetingId });
    if (!meeting) {
      return res.status(404).json({ error: "Meeting not found" });
    }
    
    const note = meeting.notes.id(noteId);
    if (!note) {
      return res.status(404).json({ error: "Note not found" });
    }
    
    // Only note creator can update
    if (note.user.toString() !== userId) {
      return res.status(403).json({ error: "Unauthorized" });
    }
    
    note.content = content;
    note.updatedAt = new Date();
    
    await meeting.save();
    
    res.json({ message: "Note updated successfully", note });
  } catch (error) {
    console.error('Update note error:', error);
    res.status(500).json({ error: "Failed to update note" });
  }
};

// Add Action Item
export const addActionItem = async (req, res) => {
  try {
    const { meetingId } = req.params;
    const { title, description, assignedTo, dueDate } = req.body;
    const userId = req.user.id;
    
    const meeting = await Meeting.findOne({ meetingId });
    if (!meeting) {
      return res.status(404).json({ error: "Meeting not found" });
    }
    
    meeting.actionItems.push({
      title,
      description,
      assignedTo,
      dueDate,
      status: 'pending',
      createdBy: userId,
      createdAt: new Date()
    });
    
    await meeting.save();
    
    const populatedMeeting = await Meeting.findOne({ meetingId })
      .populate("actionItems.assignedTo", "name avatar")
      .populate("actionItems.createdBy", "name avatar");
    
    // Notify assigned user
    const io = getIo();
    if (io && assignedTo) {
      io.to(assignedTo.toString()).emit("actionItemAssigned", {
        meetingTitle: meeting.title,
        actionItem: populatedMeeting.actionItems[populatedMeeting.actionItems.length - 1],
        message: `New action item assigned from meeting: ${meeting.title}`
      });
    }
    
    res.json({ 
      message: "Action item added successfully", 
      actionItems: populatedMeeting.actionItems 
    });
  } catch (error) {
    console.error('Add action item error:', error);
    res.status(500).json({ error: "Failed to add action item" });
  }
};

// Create Task from Meeting
export const createTaskFromMeeting = async (req, res) => {
  try {
    const { meetingId } = req.params;
    const { title, description, assignedTo, dueDate, priority } = req.body;
    
    const meeting = await Meeting.findOne({ meetingId });
    if (!meeting) {
      return res.status(404).json({ error: "Meeting not found" });
    }
    
    const newTask = new Task({
      title,
      description: description || `Task created from meeting: ${meeting.title}`,
      assignedTo,
      createdBy: req.user.id,
      dueDate,
      priority: priority || 'medium',
      status: 'pending',
      relatedMeeting: meeting._id
    });
    
    await newTask.save();
    
    const populatedTask = await Task.findById(newTask._id)
      .populate("assignedTo", "name avatar email")
      .populate("createdBy", "name avatar");
    
    // Notify assigned user
    const io = getIo();
    if (io && assignedTo) {
      io.to(assignedTo.toString()).emit("taskAssigned", {
        task: populatedTask,
        message: `New task assigned from meeting: ${meeting.title}`
      });
    }
    
    res.json({ 
      message: "Task created successfully", 
      task: populatedTask 
    });
  } catch (error) {
    console.error('Create task from meeting error:', error);
    res.status(500).json({ error: "Failed to create task" });
  }
};

// Upload Meeting File
export const uploadMeetingFile = async (req, res) => {
  try {
    const { meetingId } = req.params;
    const { fileName, fileUrl, fileType, fileSize } = req.body;
    const userId = req.user.id;
    
    const meeting = await Meeting.findOne({ meetingId });
    if (!meeting) {
      return res.status(404).json({ error: "Meeting not found" });
    }
    
    meeting.files.push({
      fileName,
      fileUrl,
      fileType,
      fileSize,
      uploadedBy: userId,
      uploadedAt: new Date()
    });
    
    await meeting.save();
    
    const populatedMeeting = await Meeting.findOne({ meetingId })
      .populate("files.uploadedBy", "name avatar");
    
    res.json({ 
      message: "File uploaded successfully", 
      files: populatedMeeting.files 
    });
  } catch (error) {
    console.error('Upload file error:', error);
    res.status(500).json({ error: "Failed to upload file" });
  }
};

// Get Meeting Analytics (Admin)
export const getMeetingAnalytics = async (req, res) => {
  try {
    const totalMeetings = await Meeting.countDocuments();
    const upcomingMeetings = await Meeting.countDocuments({ status: 'scheduled' });
    const completedMeetings = await Meeting.countDocuments({ status: 'completed' });
    const liveMeetings = await Meeting.countDocuments({ status: 'live' });
    
    // Calculate average attendance rate
    const meetingsWithAttendance = await Meeting.find({ 
      status: 'completed',
      'attendance.0': { $exists: true }
    });
    
    let totalAttendanceRate = 0;
    meetingsWithAttendance.forEach(meeting => {
      const assignedCount = meeting.assignedTo.length || 1;
      const attendedCount = meeting.attendance.length;
      const rate = (attendedCount / assignedCount) * 100;
      totalAttendanceRate += rate;
    });
    
    const averageAttendanceRate = meetingsWithAttendance.length > 0
      ? Math.round(totalAttendanceRate / meetingsWithAttendance.length)
      : 0;
    
    // Get meetings by priority
    const highPriority = await Meeting.countDocuments({ priority: 'high', status: { $ne: 'completed' } });
    const urgentPriority = await Meeting.countDocuments({ priority: 'urgent', status: { $ne: 'completed' } });
    
    res.json({
      totalMeetings,
      upcomingMeetings,
      completedMeetings,
      liveMeetings,
      averageAttendanceRate,
      highPriority,
      urgentPriority
    });
  } catch (error) {
    console.error('Get analytics error:', error);
    res.status(500).json({ error: "Failed to fetch analytics" });
  }
};

// Get Meeting Messages
export const getMeetingMessages = async (req, res) => {
  try {
    const meeting = await Meeting.findOne({ meetingId: req.params.meetingId })
      .populate("messages.sender", "name avatar")
      .select("messages");
    
    if (!meeting) {
      return res.status(404).json({ error: "Meeting not found" });
    }
    
    res.json(meeting.messages);
  } catch (error) {
    console.error('Get messages error:', error);
    res.status(500).json({ error: "Failed to fetch messages" });
  }
};

// Send Meeting Message
export const sendMeetingMessage = async (req, res) => {
  try {
    const { meetingId } = req.params;
    const { message } = req.body;
    const userId = req.user.id;
    
    const meeting = await Meeting.findOne({ meetingId });
    if (!meeting) {
      return res.status(404).json({ error: "Meeting not found" });
    }
    
    const newMessage = {
      sender: userId,
      message,
      type: 'text',
      timestamp: new Date()
    };
    
    meeting.messages.push(newMessage);
    await meeting.save();
    
    const populatedMeeting = await Meeting.findOne({ meetingId })
      .populate("messages.sender", "name avatar");
    
    const latestMessage = populatedMeeting.messages[populatedMeeting.messages.length - 1];
    
    // Broadcast message via Socket.IO
    const io = getIo();
    if (io) {
      io.to(meetingId).emit("newMeetingMessage", {
        meetingId,
        message: latestMessage
      });
    }
    
    res.json({ message: "Message sent", data: latestMessage });
  } catch (error) {
    console.error('Send message error:', error);
    res.status(500).json({ error: "Failed to send message" });
  }
};

// Update Meeting Settings
export const updateMeetingSettings = async (req, res) => {
  try {
    const { settings } = req.body;
    const meeting = await Meeting.findOne({ meetingId: req.params.meetingId });
    
    if (!meeting) {
      return res.status(404).json({ error: "Meeting not found" });
    }
    
    // Only host can update settings
    if (meeting.host.toString() !== req.user.id) {
      return res.status(403).json({ error: "Only host can update settings" });
    }
    
    meeting.settings = { ...meeting.settings, ...settings };
    
    if (settings.requirePassword === false) {
      meeting.meetingPassword = null;
    } else if (settings.requirePassword && req.body.meetingPassword) {
      meeting.meetingPassword = req.body.meetingPassword;
    }
    
    await meeting.save();
    
    res.json({ success: true, settings: meeting.settings });
  } catch (error) {
    console.error('Update settings error:', error);
    res.status(500).json({ error: "Failed to update settings" });
  }
};

// Verify Meeting Password
export const verifyMeetingPassword = async (req, res) => {
  try {
    const { meetingId } = req.params;
    const { password } = req.body;
    
    const meeting = await Meeting.findOne({ meetingId });
    
    if (!meeting) {
      return res.status(404).json({ error: "Meeting not found" });
    }
    
    if (!meeting.settings.requirePassword) {
      return res.json({ success: true, accessGranted: true });
    }
    
    const isPasswordCorrect = meeting.meetingPassword === password;
    
    res.json({ 
      success: true, 
      accessGranted: isPasswordCorrect 
    });
  } catch (error) {
    console.error('Verify password error:', error);
    res.status(500).json({ error: "Failed to verify password" });
  }
};

// Get Meeting for Join
export const getMeetingForJoin = async (req, res) => {
  try {
    const meeting = await Meeting.findOne({ meetingId: req.params.meetingId })
      .populate("host", "name avatar email")
      .select("title description agenda meetingId meetingLink meetingType scheduledTime duration status settings host priority");
    
    if (!meeting) {
      return res.status(404).json({ error: "Meeting not found" });
    }
    
    if (meeting.status === 'completed' || meeting.status === 'cancelled') {
      return res.status(400).json({ error: "This meeting has ended" });
    }
    
    res.json(meeting);
  } catch (error) {
    console.error('Get meeting for join error:', error);
    res.status(500).json({ error: "Failed to fetch meeting" });
  }
};
