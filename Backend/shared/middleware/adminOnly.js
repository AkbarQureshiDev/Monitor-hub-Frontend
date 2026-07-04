// middleware/adminOnly.js

export const adminOnly = (req, res, next) => {
  try {
    // ensure user is authenticated first
    if (!req.user) {
      return res.status(401).json({
        error: "Not authorized. Please login first.",
      });
    }

    // ensure user role is admin
    if (req.user.role !== "admin") {
      return res.status(403).json({
        error: "Access denied. Admin access required.",
      });
    }

    // access granted
    next();
  } catch (err) {
    console.error("Admin middleware error:", err);
    res.status(500).json({
      error: "Server error in admin authorization middleware.",
    });
  }
};
