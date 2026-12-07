const User = require("../models/User");

async function requireAuth(req, res, next) {
  try {
    if (!req.session.userId) {
      return res.status(401).json({
        message: "Please log in.",
      });
    }

    const user = await User.findById(req.session.userId);

    if (!user) {
      return res.status(401).json({
        message: "Account no longer exists. Please log in again.",
      });
    }

    req.user = user;
    next();
  } catch (error) {
    console.error("Authentication check failed:", error.name);

    return res.status(500).json({
      message: "Unable to verify your account.",
    });
  }
}

module.exports = requireAuth;