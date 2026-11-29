const express = require('express');
const { getDatabaseStatus } = require('../config/db');
const { isEmailConfigured } = require('../services/email.service');

const router = express.Router();

/**
 * @route   GET /api/health
 * @desc    API and Database Health check
 * @access  Public
 */
router.get('/health', (req, res) => {
  const dbStatus = getDatabaseStatus();

  res.status(200).json({
    success: true,
    message: 'Faculty Leave Balance Register API is running',
    database: dbStatus,
    emailService: {
      configured: isEmailConfigured(),
    },
    environment: process.env.NODE_ENV || 'development',
    timestamp: new Date().toISOString(),
  });
});

module.exports = router;
