const express = require('express');
const { protect, authorize } = require('../middleware/auth');
const {
  createApplicationHandler,
  getMyApplicationsHandler,
  getMyAdjustmentsHandler,
  getPendingHodApplicationsHandler,
  getDepartmentApplicationsHandler,
  hodReviewApplicationHandler,
  getPendingPrincipalApplicationsHandler,
  getAllApplicationsHandler,
  principalReviewApplicationHandler,
  getApplicationByIdHandler,
} = require('../controllers/leaveApplication.controller');

const router = express.Router();

// Apply authentication to all leave application endpoints
router.use(protect);

// Self-Service Endpoints (Faculty & HOD)
router.post('/', authorize('FACULTY', 'HOD'), createApplicationHandler);
router.get('/my', authorize('FACULTY', 'HOD'), getMyApplicationsHandler);
router.get('/adjustments', authorize('FACULTY', 'HOD'), getMyAdjustmentsHandler);

// HOD Department Endpoints
router.get('/pending-hod', authorize('HOD'), getPendingHodApplicationsHandler);
router.get('/department', authorize('HOD'), getDepartmentApplicationsHandler);
router.post('/:id/hod-review', authorize('HOD'), hodReviewApplicationHandler);

// Principal Executive Endpoints
router.get('/pending-principal', authorize('PRINCIPAL'), getPendingPrincipalApplicationsHandler);
router.get('/all', authorize('PRINCIPAL'), getAllApplicationsHandler);
router.post('/:id/principal-review', authorize('PRINCIPAL'), principalReviewApplicationHandler);

// Single Application Details (Role-scoped within service)
router.get('/:id', authorize('FACULTY', 'HOD', 'PRINCIPAL'), getApplicationByIdHandler);

module.exports = router;
