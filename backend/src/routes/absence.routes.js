const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const {
  recordAbsence,
  getMyAbsences,
  getDepartmentAbsences,
  getAllAbsences,
  getPendingAbsences,
  getAbsenceById,
  getAbsenceReminders,
  getAbsenceAuditHistory,
  checkApplication,
  triggerReconcile,
  correctAbsence,
} = require('../controllers/absence.controller');

// 1. Record absence (HOD, PRINCIPAL)
router.post('/', protect, authorize('HOD', 'PRINCIPAL'), recordAbsence);

// 2. Personal absence history (FACULTY)
router.get('/my', protect, authorize('FACULTY'), getMyAbsences);

// 3. Department absence history (HOD)
router.get('/department', protect, authorize('HOD'), getDepartmentAbsences);

// 4. College-wide absence register (PRINCIPAL)
router.get('/all', protect, authorize('PRINCIPAL'), getAllAbsences);

// 5. Unapplied / pending absences (HOD, PRINCIPAL)
router.get('/pending', protect, authorize('HOD', 'PRINCIPAL'), getPendingAbsences);

// 6. Manual trigger for reconciliation sweep across all unapplied absences (PRINCIPAL)
router.post('/reconcile', protect, authorize('PRINCIPAL'), triggerReconcile);

// 7. Scoped absence detail lookup (FACULTY, HOD, PRINCIPAL)
router.get('/:id', protect, authorize('FACULTY', 'HOD', 'PRINCIPAL'), getAbsenceById);

// 8. Complete chronological reminder attempts (FACULTY, HOD, PRINCIPAL)
router.get('/:id/reminders', protect, authorize('FACULTY', 'HOD', 'PRINCIPAL'), getAbsenceReminders);

// 9. Chronological audit entries and field snapshots (PRINCIPAL)
router.get('/:id/audit-history', protect, authorize('PRINCIPAL'), getAbsenceAuditHistory);

// 10. Manual re-evaluation of matching leave applications (HOD, PRINCIPAL)
router.post('/:id/check-application', protect, authorize('HOD', 'PRINCIPAL'), checkApplication);

// 11. Principal absence correction with mandatory reason (PRINCIPAL)
router.patch('/:id', protect, authorize('PRINCIPAL'), correctAbsence);

module.exports = router;
