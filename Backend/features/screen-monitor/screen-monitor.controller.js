import ScreenSession from './screen-session.model.js';
import ScreenCapture from './screen-capture.model.js';
import User from '../auth/user.model.js';
import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Ensure upload directory exists
const UPLOAD_DIR = path.join(__dirname, '../uploads/screen-captures');
const ensureUploadDir = async () => {
  try {
    await fs.access(UPLOAD_DIR);
  } catch {
    await fs.mkdir(UPLOAD_DIR, { recursive: true });
  }
};

// Start a new screen monitoring session
const startSession = async (req, res) => {
  try {
    const { userId } = req.body;
    const { streamQuality = 'medium', hasWebcam = false, hasAudio = false } = req.body;

    // Check if user exists
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // End any existing active sessions for this user
    await ScreenSession.updateMany(
      { userId, status: 'active' },
      { 
        status: 'ended', 
        endTime: new Date(),
        $inc: { duration: 1 }
      }
    );

    // Create new session
    const sessionId = crypto.randomUUID();
    const session = new ScreenSession({
      userId,
      sessionId,
      streamQuality,
      hasWebcam,
      hasAudio,
      metadata: {
        userAgent: req.headers['user-agent'],
        ipAddress: req.ip,
        screenResolution: req.body.screenResolution,
        browserInfo: req.body.browserInfo
      }
    });

    await session.save();
    await session.addActivity('started', { streamQuality, hasWebcam, hasAudio });

    res.json({
      success: true,
      sessionId,
      message: 'Screen monitoring session started successfully'
    });

  } catch (error) {
    console.error('Start session error:', error);
    res.status(500).json({ error: 'Failed to start monitoring session' });
  }
};

// End screen monitoring session
const endSession = async (req, res) => {
  try {
    const { sessionId } = req.params;

    const session = await ScreenSession.findOne({ sessionId, status: 'active' });
    if (!session) {
      return res.status(404).json({ error: 'Active session not found' });
    }

    await session.endSession();
    await session.addActivity('ended');

    res.json({
      success: true,
      message: 'Session ended successfully',
      duration: session.duration
    });

  } catch (error) {
    console.error('End session error:', error);
    res.status(500).json({ error: 'Failed to end session' });
  }
};

// Save screen capture
const saveCapture = async (req, res) => {
  try {
    await ensureUploadDir();

    const { sessionId, captureType = 'screen', frameNumber = 0 } = req.body;
    const imageData = req.body.imageData; // base64 image data

    if (!imageData) {
      return res.status(400).json({ error: 'No image data provided' });
    }

    // Find session
    const session = await ScreenSession.findOne({ sessionId, status: 'active' });
    if (!session) {
      return res.status(404).json({ error: 'Active session not found' });
    }

    // Decode base64 image
    const base64Data = imageData.replace(/^data:image\/\w+;base64,/, '');
    const buffer = Buffer.from(base64Data, 'base64');

    // Generate filename
    const timestamp = Date.now();
    const filename = `${sessionId}_${captureType}_${timestamp}.jpg`;
    const filepath = path.join(UPLOAD_DIR, filename);

    // Save file
    await fs.writeFile(filepath, buffer);

    // Create database record
    const capture = new ScreenCapture({
      sessionId,
      userId: session.userId,
      captureType,
      filename,
      filepath,
      fileSize: buffer.length,
      frameNumber,
      quality: session.streamQuality,
      metadata: {
        format: 'jpeg',
        compression: 'standard'
      }
    });

    await capture.save();

    // Update session stats
    session.frameCount += 1;
    session.dataTransferred += buffer.length;
    await session.save();

    res.json({
      success: true,
      captureId: capture._id,
      filename,
      size: buffer.length
    });

  } catch (error) {
    console.error('Save capture error:', error);
    res.status(500).json({ error: 'Failed to save capture' });
  }
};

// Get active sessions (for admin)
const getActiveSessions = async (req, res) => {
  try {
    const sessions = await ScreenSession.find({ status: 'active' })
      .populate('userId', 'name email role')
      .sort({ startTime: -1 });

    const sessionsWithStats = sessions.map(session => ({
      sessionId: session.sessionId,
      user: session.userId,
      startTime: session.startTime,
      duration: session.sessionDuration,
      streamQuality: session.streamQuality,
      hasWebcam: session.hasWebcam,
      hasAudio: session.hasAudio,
      frameCount: session.frameCount,
      averageFPS: session.averageFPS,
      dataTransferred: session.dataTransferred,
      adminViewers: session.adminViewers.length
    }));

    res.json(sessionsWithStats);

  } catch (error) {
    console.error('Get active sessions error:', error);
    res.status(500).json({ error: 'Failed to get active sessions' });
  }
};

// Get session history
const getSessionHistory = async (req, res) => {
  try {
    const { userId, page = 1, limit = 20 } = req.query;
    const skip = (page - 1) * limit;

    const query = userId ? { userId } : {};
    
    const sessions = await ScreenSession.find(query)
      .populate('userId', 'name email role')
      .sort({ startTime: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await ScreenSession.countDocuments(query);

    res.json({
      sessions,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });

  } catch (error) {
    console.error('Get session history error:', error);
    res.status(500).json({ error: 'Failed to get session history' });
  }
};

// Get session details
const getSessionDetails = async (req, res) => {
  try {
    const { sessionId } = req.params;

    const session = await ScreenSession.findOne({ sessionId })
      .populate('userId', 'name email role')
      .populate('adminViewers.adminId', 'name email');

    if (!session) {
      return res.status(404).json({ error: 'Session not found' });
    }

    // Get captures for this session
    const captures = await ScreenCapture.find({ sessionId })
      .sort({ timestamp: -1 })
      .limit(50);

    res.json({
      session,
      captures: captures.map(c => ({
        id: c._id,
        captureType: c.captureType,
        filename: c.filename,
        fileSize: c.fileSize,
        timestamp: c.timestamp,
        frameNumber: c.frameNumber,
        quality: c.quality
      }))
    });

  } catch (error) {
    console.error('Get session details error:', error);
    res.status(500).json({ error: 'Failed to get session details' });
  }
};

// Add admin viewer to session
const addAdminViewer = async (req, res) => {
  try {
    const { sessionId } = req.params;
    const adminId = req.user.id;

    const session = await ScreenSession.findOne({ sessionId });
    if (!session) {
      return res.status(404).json({ error: 'Session not found' });
    }

    await session.addViewer(adminId);

    res.json({ success: true, message: 'Admin viewer added' });

  } catch (error) {
    console.error('Add admin viewer error:', error);
    res.status(500).json({ error: 'Failed to add admin viewer' });
  }
};

// Get capture image
const getCaptureImage = async (req, res) => {
  try {
    const { captureId } = req.params;

    const capture = await ScreenCapture.findById(captureId);
    if (!capture) {
      return res.status(404).json({ error: 'Capture not found' });
    }

    // Check if file exists
    try {
      await fs.access(capture.filepath);
    } catch {
      return res.status(404).json({ error: 'Capture file not found' });
    }

    // Set appropriate headers
    res.setHeader('Content-Type', 'image/jpeg');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    
    // Send file
    res.sendFile(path.resolve(capture.filepath));

  } catch (error) {
    console.error('Get capture image error:', error);
    res.status(500).json({ error: 'Failed to get capture image' });
  }
};

// Update session quality
const updateSessionQuality = async (req, res) => {
  try {
    const { sessionId } = req.params;
    const { quality } = req.body;

    if (!['low', 'medium', 'high'].includes(quality)) {
      return res.status(400).json({ error: 'Invalid quality setting' });
    }

    const session = await ScreenSession.findOne({ sessionId, status: 'active' });
    if (!session) {
      return res.status(404).json({ error: 'Active session not found' });
    }

    session.streamQuality = quality;
    await session.save();
    await session.addActivity('quality_changed', { newQuality: quality });

    res.json({ success: true, message: 'Quality updated successfully' });

  } catch (error) {
    console.error('Update session quality error:', error);
    res.status(500).json({ error: 'Failed to update session quality' });
  }
};

// Get monitoring statistics
const getMonitoringStats = async (req, res) => {
  try {
    const { period = '7d' } = req.query;
    
    // Calculate date range
    const now = new Date();
    let startDate;
    
    switch (period) {
      case '1d':
        startDate = new Date(now.getTime() - 24 * 60 * 60 * 1000);
        break;
      case '7d':
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case '30d':
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        break;
      default:
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    }

    // Get statistics
    const [
      totalSessions,
      activeSessions,
      totalUsers,
      activeUsers,
      totalCaptures,
      avgSessionDuration,
      dataTransferred
    ] = await Promise.all([
      ScreenSession.countDocuments({ startTime: { $gte: startDate } }),
      ScreenSession.countDocuments({ status: 'active' }),
      ScreenSession.distinct('userId', { startTime: { $gte: startDate } }).then(users => users.length),
      ScreenSession.distinct('userId', { status: 'active' }).then(users => users.length),
      ScreenCapture.countDocuments({ timestamp: { $gte: startDate } }),
      ScreenSession.aggregate([
        { $match: { startTime: { $gte: startDate }, status: 'ended' } },
        { $group: { _id: null, avgDuration: { $avg: '$duration' } } }
      ]).then(result => result[0]?.avgDuration || 0),
      ScreenSession.aggregate([
        { $match: { startTime: { $gte: startDate } } },
        { $group: { _id: null, totalData: { $sum: '$dataTransferred' } } }
      ]).then(result => result[0]?.totalData || 0)
    ]);

    res.json({
      period,
      stats: {
        totalSessions,
        activeSessions,
        totalUsers,
        activeUsers,
        totalCaptures,
        avgSessionDuration: Math.round(avgSessionDuration),
        dataTransferred
      }
    });

  } catch (error) {
    console.error('Get monitoring stats error:', error);
    res.status(500).json({ error: 'Failed to get monitoring statistics' });
  }
};

// Cleanup old captures (maintenance endpoint)
const cleanupOldCaptures = async (req, res) => {
  try {
    const deletedCount = await ScreenCapture.cleanupOldCaptures();
    
    res.json({
      success: true,
      message: `Cleaned up ${deletedCount} old captures`
    });

  } catch (error) {
    console.error('Cleanup error:', error);
    res.status(500).json({ error: 'Failed to cleanup old captures' });
  }
};

export {
  startSession,
  endSession,
  saveCapture,
  getActiveSessions,
  getSessionHistory,
  getSessionDetails,
  addAdminViewer,
  getCaptureImage,
  updateSessionQuality,
  getMonitoringStats,
  cleanupOldCaptures
};