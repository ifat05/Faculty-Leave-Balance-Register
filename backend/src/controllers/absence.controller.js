const absenceService = require('../services/absence.service');

/**
 * Record a faculty absence.
 * Role: HOD (own department only) or PRINCIPAL (any department).
 * POST /api/absences
 */
const recordAbsence = async (req, res, next) => {
  try {
    const { facultyId, absenceDate, remarks } = req.body;
    const absence = await absenceService.recordAbsence(req.user, {
      facultyId,
      absenceDate,
      remarks,
    });

    res.status(201).json({
      success: true,
      message: 'Faculty absence recorded successfully',
      absence,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Get personal absence records for the authenticated faculty member.
 * Role: FACULTY.
 * GET /api/absences/my
 */
const getMyAbsences = async (req, res, next) => {
  try {
    const result = await absenceService.getFacultyAbsences(req.user._id, req.query);
    res.json({
      success: true,
      ...result,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Get absence records for the HOD's department.
 * Role: HOD.
 * GET /api/absences/department
 */
const getDepartmentAbsences = async (req, res, next) => {
  try {
    const result = await absenceService.getDepartmentAbsences(
      req.user.department,
      req.query
    );
    res.json({
      success: true,
      ...result,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Get all absence records college-wide.
 * Role: PRINCIPAL.
 * GET /api/absences/all
 */
const getAllAbsences = async (req, res, next) => {
  try {
    const result = await absenceService.getAllAbsences(req.query);
    res.json({
      success: true,
      ...result,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Get pending (UNAPPLIED) absence records.
 * Role: HOD (own department), PRINCIPAL (all).
 * GET /api/absences/pending
 */
const getPendingAbsences = async (req, res, next) => {
  try {
    let result;
    if (req.user.role === 'HOD') {
      result = await absenceService.getDepartmentAbsences(req.user.department, {
        ...req.query,
        status: 'UNAPPLIED',
      });
    } else {
      result = await absenceService.getAllAbsences({
        ...req.query,
        status: 'UNAPPLIED',
      });
    }

    res.json({
      success: true,
      ...result,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Get detailed absence record by ID with role-based scoping.
 * Role: FACULTY (own only), HOD (department only), PRINCIPAL (all).
 * GET /api/absences/:id
 */
const getAbsenceById = async (req, res, next) => {
  try {
    const absence = await absenceService.getAbsenceById(req.params.id, req.user);
    res.json({
      success: true,
      absence,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Get complete reminder delivery history for an absence.
 * Role: FACULTY (own only), HOD (department only), PRINCIPAL (all).
 * GET /api/absences/:id/reminders
 */
const getAbsenceReminders = async (req, res, next) => {
  try {
    const reminders = await absenceService.getAbsenceReminders(
      req.params.id,
      req.user
    );
    res.json({
      success: true,
      reminders,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Get immutable audit history for an absence.
 * Role: PRINCIPAL only.
 * GET /api/absences/:id/audit-history
 */
const getAbsenceAuditHistory = async (req, res, next) => {
  try {
    const auditLogs = await absenceService.getAbsenceAuditHistory(
      req.params.id,
      req.user
    );
    res.json({
      success: true,
      auditLogs,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * On-demand manual trigger to re-evaluate matching leave applications.
 * Role: HOD (department), PRINCIPAL (all).
 * POST /api/absences/:id/check-application
 */
const checkApplication = async (req, res, next) => {
  try {
    const result = await absenceService.checkApplicationForAbsence(
      req.params.id,
      req.user
    );
    res.json({
      success: true,
      ...result,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Trigger background reconciliation sweep manually.
 * Role: PRINCIPAL only.
 * POST /api/absences/reconcile
 */
const triggerReconcile = async (req, res, next) => {
  try {
    const resolvedCount = await absenceService.reconcileUnappliedAbsences();
    res.json({
      success: true,
      message: `Reconciliation sweep completed. ${resolvedCount} unapplied absences resolved.`,
      resolvedCount,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Principal-only absence correction.
 * Role: PRINCIPAL only.
 * PATCH /api/absences/:id
 */
const correctAbsence = async (req, res, next) => {
  try {
    const { facultyId, absenceDate, remarks, correctionReason } = req.body;
    const absence = await absenceService.correctAbsence(req.user, req.params.id, {
      facultyId,
      absenceDate,
      remarks,
      correctionReason,
    });

    res.json({
      success: true,
      message: 'Absence record corrected successfully',
      absence,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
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
};
