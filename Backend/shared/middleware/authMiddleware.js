  // middleware/authMiddleware.js
  import jwt from "jsonwebtoken";
  import User from "../../features/auth/user.model.js";

  /**
   * Protect middleware: verifies JWT and attaches user info to req.user
   */
  export const protect = async (req, res, next) => {
    try {
      let token;

      // 1. Check Authorization header
      if (req.headers.authorization?.startsWith("Bearer")) {
        token = req.headers.authorization.split(" ")[1];
      }
      // 2. Fallback: cookies
      else if (req.cookies?.token) {
        token = req.cookies.token;
      }

      if (!token) {
        return res.status(401).json({ error: "Not authorized, token missing." });
      }

      // 3. Verify token
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      if (!decoded?.id) {
        return res.status(401).json({ error: "Token invalid or corrupted." });
      }

      // 4. Fetch user from DB
      const user = await User.findById(decoded.id).select("-password");
      if (!user) {
        return res.status(401).json({ error: "Not authorized, user not found." });
      }

      // 5. Attach user info to req.user
      req.user = {
        id: user._id,   // ✅ must exist for createdBy
        role: user.role,
        name: user.name,
        email: user.email,
      };

      next();
    } catch (err) {
      console.error("Protect middleware error:", err);
      res.status(401).json({ error: "Not authorized, token failed or expired." });
    }
  };

  /**
   * Restrict middleware: role-based access control
   */
  export const restrictTo = (roles = []) => (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        error: `Access denied. Only roles [${roles.join(", ")}] can access this resource.`,
      });
    }
    next();
  };

  // Convenience exports
  export const adminOnly = restrictTo(["admin"]);
  export const managerOrAdmin = restrictTo(["admin", "manager"]);