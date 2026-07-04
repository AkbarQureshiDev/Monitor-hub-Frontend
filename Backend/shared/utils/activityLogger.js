import ActivityLog from "../../features/activity/activity-log.model.js";

// Database logging
export const logActivity = async (user, action, description, targetId = null) => {
  try {
    const userId = user._id || user.id;
    if (!userId) {
      console.error("Failed to log activity: no userId on user object", user);
      return;
    }
    await ActivityLog.create({
      userId,
      action,
      description,
      role: user.role,
      targetId,
    });
  } catch (error) {
    console.error("Failed to log activity:", error.message);
  }
};

// Console logging (optional)
export const logActivityConsole = (user, action, description, refId = null) => {
  console.log(`[Activity] ${user.name} (${user._id}) ${action}: ${description} Ref: ${refId}`);
};
