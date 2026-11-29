const express = require('express');
const { getPolicy, updatePolicy } = require('../controllers/leavePolicy.controller');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

// View leave policy & categories (All authenticated users)
router.get('/', protect, getPolicy);

// Update annual entitlement / configure policy (Principal only)
router.put('/', protect, authorize('PRINCIPAL'), updatePolicy);

module.exports = router;
