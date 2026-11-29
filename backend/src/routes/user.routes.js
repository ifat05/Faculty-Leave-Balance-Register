const express = require('express');
const { 
  createUser, 
  getUsers, 
  getUserById, 
  updateUser, 
  toggleUserStatus 
} = require('../controllers/user.controller');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

// List faculty (Principal: all faculty; HOD: departmental faculty only; Faculty: blocked)
router.get('/', protect, authorize('PRINCIPAL', 'HOD'), getUsers);

// Get single faculty profile
router.get('/:id', protect, getUserById);

// Principal-only account creation
router.post('/', protect, authorize('PRINCIPAL'), createUser);

// Principal-only profile modification
router.put('/:id', protect, authorize('PRINCIPAL'), updateUser);

// Principal-only status toggle (activate/deactivate)
router.patch('/:id/status', protect, authorize('PRINCIPAL'), toggleUserStatus);

module.exports = router;
