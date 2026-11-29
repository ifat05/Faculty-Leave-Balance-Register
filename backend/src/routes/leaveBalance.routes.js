const express = require('express');
const { 
  getAllBalances, 
  getDepartmentBalances, 
  getMyBalance, 
  annualInitialize,
  resolvePending,
  deductLeave,
  recordLossOfPay,
} = require('../controllers/leaveBalance.controller');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

// Principal view of all faculty balances (strictly role: FACULTY)
router.get('/', protect, authorize('PRINCIPAL'), getAllBalances);

// HOD view of departmental faculty balances only (strictly role: FACULTY)
router.get('/department', protect, authorize('HOD'), getDepartmentBalances);

// Faculty personal balance
router.get('/my-balance', protect, getMyBalance);

// Principal explicit annual initialization
router.post('/annual-initialize', protect, authorize('PRINCIPAL'), annualInitialize);
router.post('/sync', protect, authorize('PRINCIPAL'), annualInitialize); // Backwards-compatibility alias

// Principal-authorized resolution of pending balance
router.post('/:id/resolve-pending', protect, authorize('PRINCIPAL'), resolvePending);

// Atomic deductions (Principal only)
router.post('/:id/deduct', protect, authorize('PRINCIPAL'), deductLeave);

// Atomic LOP recording (Principal only)
router.post('/:id/lop', protect, authorize('PRINCIPAL'), recordLossOfPay);

module.exports = router;
