const express = require('express');
const { createUser } = require('../controllers/user.controller');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

// Admin-only account creation
router.post('/', protect, authorize('ADMIN'), createUser);

module.exports = router;
