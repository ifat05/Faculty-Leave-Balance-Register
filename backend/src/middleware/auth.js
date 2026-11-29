const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const User = require('../models/User');
const { getCookieName, getJwtSecret } = require('../services/token.service');

/**
 * Protect middleware: Authenticates requests exclusively via HTTP-only cookie
 * Enforces valid JWT signature, active account status, and matching tokenVersion
 */
const protect = async (req, res, next) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      const { connectDB } = require('../config/db');
      await connectDB();
    }

    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({
        success: false,
        message: 'Database connection unavailable. Please try again later.',
      });
    }

    const cookieName = getCookieName();
    const token = req.cookies ? req.cookies[cookieName] : null;

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required. Please sign in to access this portal.',
      });
    }

    // Verify JWT
    let decoded;
    try {
      decoded = jwt.verify(token, getJwtSecret());
    } catch (err) {
      if (err.name === 'TokenExpiredError') {
        return res.status(401).json({
          success: false,
          message: 'Your session has expired. Please log in again.',
        });
      }
      return res.status(401).json({
        success: false,
        message: 'Invalid session token. Please sign in again.',
      });
    }

    // Fetch user from MongoDB
    const user = await User.findById(decoded.id);

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'The account associated with this session no longer exists.',
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: 'Your institutional account has been deactivated. Contact the administrator.',
      });
    }

    // Enforce tokenVersion check to invalidate older sessions after password reset
    if (decoded.tokenVersion !== user.tokenVersion) {
      return res.status(401).json({
        success: false,
        message: 'Your session has been invalidated due to a security update or password reset. Please log in again.',
      });
    }

    // Attach authenticated user to request
    req.user = user;
    next();
  } catch (error) {
    console.error('[Auth Protect Error]', error);
    return res.status(500).json({
      success: false,
      message: 'Authentication error encountered.',
    });
  }
};

/**
 * Authorize middleware: Enforces role-based permissions
 * @param  {...string} roles - Allowed roles (e.g. 'ADMIN', 'HOD', 'PRINCIPAL', 'FACULTY')
 */
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required.',
      });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Access denied. The ${req.user.role} role is not authorized to access this resource.`,
      });
    }

    next();
  };
};

module.exports = {
  protect,
  authorize,
};
