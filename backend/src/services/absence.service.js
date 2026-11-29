const mongoose = require('mongoose');
const FacultyAbsence = require('../models/FacultyAbsence');
const AbsenceReminder = require('../models/AbsenceReminder');
const AbsenceAuditLog = require('../models/AbsenceAuditLog');
const LeaveApplication = require('../models/LeaveApplication');
const User = require('../models/User');

const createError = (message, statusCode = 400) => {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
};

/**
 * Normalizes a date input to institutional calendar date components (Asia/Kolkata).
 * Returns { year, month, day } as 1-based integers.
 */
const toKolkataCalendarDate = (dateInput) => {
  if (!dateInput) return null;
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return null;

  const formatter = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
  });

  const parts = formatter.formatToParts(d);
  const map = {};
  for (const p of parts) map[p.type] = p.value;

  return {
    year: parseInt(map.year, 10),
    month: parseInt(map.month, 10),
    day: parseInt(map.day, 10),
  };
};

/**
 * Normalizes any date to UTC midnight representing the Asia/Kolkata calendar day.
 */
const normalizeToKolkataUtcDate = (dateInput) => {
  const cal = toKolkataCalendarDate(dateInput);
  if (!cal) {
    throw createError('Invalid absence date format', 400);
  }
  return new Date(Date.UTC(cal.year, cal.month - 1, cal.day));
};

/**
 * Verifies that the absence date is not in the future relative to today in Asia/Kolkata.
 */
const assertNotInFuture = (normalizedDate) => {
  const todayCal = toKolkataCalendarDate(new Date());
  const todayUtc = Date.UTC(todayCal.year, todayCal.month - 1, todayCal.day);
  if (normalizedDate.getTime() > todayUtc) {
    throw createError('Absence date cannot be in the future', 400);
  }
};

/**
 * Finds a matching leave application for a faculty member and absence date.
 * Matches across all 5 valid leave application statuses.
 */
const findMatchingApplication = async (facultyId, absenceDate, session = null) => {
  const query = LeaveApplication.findOne({
    applicant: facultyId,
    startDate: { $lte: absenceDate },
    endDate: { $gte: absenceDate },
    status: {
      $in: [
        'PENDING_HOD',
        'PENDING_PRINCIPAL',
        'APPROVED',
        'REJECTED_BY_HOD',
        'REJECTED_BY_PRINCIPAL',
      ],
    },
  });

  if (session) {
    query.session(session);
  }
  return await query.exec();
};

/**
 * Records a faculty absence.
 * Enforces role authorization (HOD restricted to own department, Principal unrestricted).
 * Checks future dates and duplicate calendar days.
 * Immediately checks for matching leave application.
 */
const recordAbsence = async (actor, { facultyId, absenceDate, remarks }) => {
  if (!actor || !['HOD', 'PRINCIPAL'].includes(actor.role)) {
    throw createError('Only HOD and Principal are authorized to record absences', 403);
  }

  if (!facultyId) {
    throw createError('Faculty member ID is required', 400);
  }

  const faculty = await User.findById(facultyId);
  if (!faculty || faculty.role !== 'FACULTY') {
    throw createError('Target user must be a valid registered faculty member', 400);
  }

  if (!faculty.isActive) {
    throw createError('Cannot record absence for an inactive or deactivated faculty account', 400);
  }

  // Departmental scoping check for HOD
  if (actor.role === 'HOD' && faculty.department !== actor.department) {
    throw createError(`HOD can only record absences for faculty in their own department (${actor.department})`, 403);
  }

  const normalizedDate = normalizeToKolkataUtcDate(absenceDate);
  assertNotInFuture(normalizedDate);

  // Duplicate check on (faculty, absenceDate)
  const existing = await FacultyAbsence.findOne({
    faculty: faculty._id,
    absenceDate: normalizedDate,
  });

  if (existing) {
    throw createError(
      `An absence record already exists for ${faculty.name} on this date.`,
      409
    );
  }

  // Check matching leave application
  const matchingApp = await findMatchingApplication(faculty._id, normalizedDate);

  const absenceData = {
    faculty: faculty._id,
    facultyName: faculty.name,
    staffId: faculty.staffId || faculty.employeeId || 'STAFF',
    department: faculty.department,
    absenceDate: normalizedDate,
    remarks: remarks ? String(remarks).trim() : '',
    recordedBy: actor._id,
    recordedByName: actor.name,
    recordedByRole: actor.role,
    recordedAt: new Date(),
  };

  if (matchingApp) {
    absenceData.status = 'RESOLVED_BY_APPLICATION';
    absenceData.leaveApplication = matchingApp._id;
    absenceData.leaveApplicationId = matchingApp.applicationId;
    absenceData.closedAt = new Date();
    absenceData.nextScheduledAt = null;

    const absence = await FacultyAbsence.create(absenceData);
    return absence;
  }

  // Unapplied absence -> schedule initial reminder for +24 hours
  const firstScheduledTime = new Date(Date.now() + 24 * 60 * 60 * 1000);
  absenceData.status = 'UNAPPLIED';
  absenceData.currentReminderNumber = 1;
  absenceData.currentAttemptNumber = 1;
  absenceData.nextScheduledAt = firstScheduledTime;

  const absence = await FacultyAbsence.create(absenceData);

  // Create initial reminder
  await AbsenceReminder.create({
    absence: absence._id,
    faculty: faculty._id,
    facultyEmail: faculty.email,
    reminderNumber: 1,
    attemptNumber: 1,
    idempotencyKey: `${absence._id}-1-1`,
    scheduledAt: firstScheduledTime,
    status: 'PENDING',
  });

  return absence;
};

/**
 * Real-time hook invoked when a leave application is created or updated.
 * Automatically resolves any matching unapplied absences and cancels pending reminders.
 */
const resolveAbsencesForApplication = async (application, session = null) => {
  if (!application || !application.applicant || !application.startDate || !application.endDate) {
    return 0;
  }

  const matchingAbsences = await FacultyAbsence.find({
    faculty: application.applicant,
    status: 'UNAPPLIED',
    absenceDate: {
      $gte: application.startDate,
      $lte: application.endDate,
    },
  }).session(session);

  let resolvedCount = 0;
  const now = new Date();

  for (const absence of matchingAbsences) {
    absence.status = 'RESOLVED_BY_APPLICATION';
    absence.leaveApplication = application._id;
    absence.leaveApplicationId = application.applicationId;
    absence.closedAt = now;
    absence.nextScheduledAt = null;
    await absence.save({ session });

    // Cancel all pending reminders for this absence
    await AbsenceReminder.updateMany(
      {
        absence: absence._id,
        status: 'PENDING',
      },
      {
        $set: {
          status: 'CANCELLED',
          deliveryContext: 'APPLICATION_SUBMITTED_PRIOR_TO_DISPATCH',
        },
      },
      { session }
    );

    resolvedCount++;
  }

  return resolvedCount;
};

/**
 * Background 15-minute periodic reconciliation worker.
 * Sweeps all UNAPPLIED absences and verifies if a matching leave application exists.
 */
const reconcileUnappliedAbsences = async () => {
  const unappliedAbsences = await FacultyAbsence.find({ status: 'UNAPPLIED' });
  let resolvedCount = 0;
  const now = new Date();

  for (const absence of unappliedAbsences) {
    const matchingApp = await findMatchingApplication(absence.faculty, absence.absenceDate);
    if (matchingApp) {
      absence.status = 'RESOLVED_BY_APPLICATION';
      absence.leaveApplication = matchingApp._id;
      absence.leaveApplicationId = matchingApp.applicationId;
      absence.closedAt = now;
      absence.nextScheduledAt = null;
      await absence.save();

      await AbsenceReminder.updateMany(
        {
          absence: absence._id,
          status: 'PENDING',
        },
        {
          $set: {
            status: 'CANCELLED',
            deliveryContext: 'CANCELLED_BY_RECONCILIATION',
          },
        }
      );

      resolvedCount++;
    }
  }

  return resolvedCount;
};

/**
 * Principal-only absence correction.
 * Atomically updates absence, handles superseding of reminders, re-evaluates leave applications,
 * and records immutable audit log in a multi-document MongoDB transaction.
 */
const correctAbsence = async (
  actor,
  absenceId,
  { facultyId, absenceDate, remarks, correctionReason }
) => {
  if (!actor || actor.role !== 'PRINCIPAL') {
    throw createError('Only Principal is authorized to correct absence records', 403);
  }

  if (!correctionReason || typeof correctionReason !== 'string' || !correctionReason.trim()) {
    throw createError('Correction reason is mandatory', 400);
  }

  const trimmedReason = correctionReason.trim();
  if (trimmedReason.length < 5 || trimmedReason.length > 500) {
    throw createError('Correction reason must be between 5 and 500 characters', 400);
  }

  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const absence = await FacultyAbsence.findById(absenceId).session(session);
    if (!absence) {
      throw createError('Absence record not found', 404);
    }

    const previousValues = {
      faculty: absence.faculty,
      facultyName: absence.facultyName,
      staffId: absence.staffId,
      department: absence.department,
      absenceDate: absence.absenceDate,
      remarks: absence.remarks,
      status: absence.status,
      leaveApplication: absence.leaveApplication,
    };

    let facultyOrDateChanged = false;
    let targetFaculty = null;
    let targetDate = absence.absenceDate;

    // Check if faculty changed
    if (facultyId && String(facultyId) !== String(absence.faculty)) {
      facultyOrDateChanged = true;
      targetFaculty = await User.findById(facultyId).session(session);
      if (!targetFaculty || targetFaculty.role !== 'FACULTY') {
        throw createError('Target user must be a valid registered faculty member', 400);
      }
      if (!targetFaculty.isActive) {
        throw createError('Cannot assign absence to an inactive or deactivated faculty account', 400);
      }
    } else {
      targetFaculty = await User.findById(absence.faculty).session(session);
    }

    // Check if absenceDate changed
    if (absenceDate) {
      const normalizedNewDate = normalizeToKolkataUtcDate(absenceDate);
      assertNotInFuture(normalizedNewDate);
      if (normalizedNewDate.getTime() !== absence.absenceDate.getTime()) {
        facultyOrDateChanged = true;
        targetDate = normalizedNewDate;
      }
    }

    // Check remarks update
    if (remarks !== undefined) {
      absence.remarks = String(remarks).trim();
    }

    if (facultyOrDateChanged) {
      // Duplicate check for new (targetFaculty, targetDate)
      const duplicate = await FacultyAbsence.findOne({
        _id: { $ne: absence._id },
        faculty: targetFaculty._id,
        absenceDate: targetDate,
      }).session(session);

      if (duplicate) {
        throw createError(
          `Another absence record already exists for ${targetFaculty.name} on this date`,
          409
        );
      }

      // Update faculty and date fields
      absence.faculty = targetFaculty._id;
      absence.facultyName = targetFaculty.name;
      absence.staffId = targetFaculty.staffId || targetFaculty.employeeId || 'STAFF';
      absence.department = targetFaculty.department;
      absence.absenceDate = targetDate;

      // Mark all pending reminders for previous parameters as SUPERSEDED
      await AbsenceReminder.updateMany(
        {
          absence: absence._id,
          status: 'PENDING',
        },
        {
          $set: {
            status: 'SUPERSEDED',
            deliveryContext: 'CORRECTED_BY_PRINCIPAL',
          },
        },
        { session }
      );

      // Re-evaluate matching leave application for new faculty & date
      const matchingApp = await findMatchingApplication(targetFaculty._id, targetDate, session);

      if (matchingApp) {
        absence.status = 'RESOLVED_BY_APPLICATION';
        absence.leaveApplication = matchingApp._id;
        absence.leaveApplicationId = matchingApp.applicationId;
        absence.closedAt = new Date();
        absence.nextScheduledAt = null;
      } else {
        absence.status = 'UNAPPLIED';
        absence.leaveApplication = null;
        absence.leaveApplicationId = null;
        absence.closedAt = null;
        absence.currentReminderNumber = 1;
        absence.currentAttemptNumber = 1;
        absence.deliveryIssueFlag = false;
        absence.deliveryIssueReason = null;

        const nextScheduledTime = new Date(Date.now() + 24 * 60 * 60 * 1000);
        absence.nextScheduledAt = nextScheduledTime;

        // Schedule new initial reminder for the corrected absence
        await AbsenceReminder.create(
          [
            {
              absence: absence._id,
              faculty: targetFaculty._id,
              facultyEmail: targetFaculty.email,
              reminderNumber: 1,
              attemptNumber: 1,
              idempotencyKey: `${absence._id}-1-1-c${Date.now()}`,
              scheduledAt: nextScheduledTime,
              status: 'PENDING',
            },
          ],
          { session }
        );
      }
    }

    await absence.save({ session });

    const updatedValues = {
      faculty: absence.faculty,
      facultyName: absence.facultyName,
      staffId: absence.staffId,
      department: absence.department,
      absenceDate: absence.absenceDate,
      remarks: absence.remarks,
      status: absence.status,
      leaveApplication: absence.leaveApplication,
    };

    // Create immutable audit log entry
    await AbsenceAuditLog.create(
      [
        {
          absence: absence._id,
          previousValues,
          updatedValues,
          correctedBy: actor._id,
          correctedByName: actor.name,
          correctedAt: new Date(),
          correctionReason: trimmedReason,
        },
      ],
      { session }
    );

    await session.commitTransaction();
    return absence;
  } catch (err) {
    await session.abortTransaction();
    throw err;
  } finally {
    session.endSession();
  }
};

/**
 * Get absence records for the authenticated faculty member.
 */
const getFacultyAbsences = async (facultyId, { status, page = 1, limit = 20 } = {}) => {
  const query = { faculty: facultyId };
  if (status) query.status = status;

  const skip = (Math.max(1, parseInt(page, 10)) - 1) * Math.max(1, parseInt(limit, 10));
  const total = await FacultyAbsence.countDocuments(query);
  const absences = await FacultyAbsence.find(query)
    .sort({ absenceDate: -1 })
    .skip(skip)
    .limit(parseInt(limit, 10));

  return { total, page: parseInt(page, 10), limit: parseInt(limit, 10), absences };
};

/**
 * Get absence records for an HOD's department.
 */
const getDepartmentAbsences = async (
  department,
  { status, deliveryIssue, page = 1, limit = 20 } = {}
) => {
  const query = { department };
  if (status) query.status = status;
  if (deliveryIssue === 'true' || deliveryIssue === true) query.deliveryIssueFlag = true;

  const skip = (Math.max(1, parseInt(page, 10)) - 1) * Math.max(1, parseInt(limit, 10));
  const total = await FacultyAbsence.countDocuments(query);
  const absences = await FacultyAbsence.find(query)
    .sort({ absenceDate: -1 })
    .skip(skip)
    .limit(parseInt(limit, 10));

  return { total, page: parseInt(page, 10), limit: parseInt(limit, 10), absences };
};

/**
 * Get all absence records college-wide (Principal only).
 */
const getAllAbsences = async ({
  department,
  status,
  deliveryIssue,
  page = 1,
  limit = 20,
} = {}) => {
  const query = {};
  if (department) query.department = department;
  if (status) query.status = status;
  if (deliveryIssue === 'true' || deliveryIssue === true) query.deliveryIssueFlag = true;

  const skip = (Math.max(1, parseInt(page, 10)) - 1) * Math.max(1, parseInt(limit, 10));
  const total = await FacultyAbsence.countDocuments(query);
  const absences = await FacultyAbsence.find(query)
    .sort({ absenceDate: -1 })
    .skip(skip)
    .limit(parseInt(limit, 10));

  return { total, page: parseInt(page, 10), limit: parseInt(limit, 10), absences };
};

/**
 * Get absence details with role-based scoping check.
 */
const getAbsenceById = async (absenceId, actor) => {
  const absence = await FacultyAbsence.findById(absenceId);
  if (!absence) {
    throw createError('Absence record not found', 404);
  }

  if (actor.role === 'FACULTY' && String(absence.faculty) !== String(actor._id)) {
    throw createError('Access denied: You can only view your own absence records', 403);
  }

  if (actor.role === 'HOD' && absence.department !== actor.department) {
    throw createError(`Access denied: You can only view absences in your department (${actor.department})`, 403);
  }

  return absence;
};

/**
 * Get chronological reminder history for an absence with role-based scoping check.
 */
const getAbsenceReminders = async (absenceId, actor) => {
  const absence = await getAbsenceById(absenceId, actor);
  const reminders = await AbsenceReminder.find({ absence: absence._id }).sort({
    reminderNumber: 1,
    attemptNumber: 1,
  });
  return reminders;
};

/**
 * Get immutable audit history for an absence (Principal only).
 */
const getAbsenceAuditHistory = async (absenceId, actor) => {
  if (!actor || actor.role !== 'PRINCIPAL') {
    throw createError('Only Principal can access absence audit logs', 403);
  }

  const logs = await AbsenceAuditLog.find({ absence: absenceId }).sort({ correctedAt: -1 });
  return logs;
};

/**
 * On-demand manual trigger to re-evaluate matching leave applications for an absence.
 */
const checkApplicationForAbsence = async (absenceId, actor) => {
  const absence = await getAbsenceById(absenceId, actor);

  if (actor.role === 'FACULTY') {
    throw createError('Faculty cannot trigger manual application checks', 403);
  }

  const matchingApp = await findMatchingApplication(absence.faculty, absence.absenceDate);
  if (matchingApp) {
    absence.status = 'RESOLVED_BY_APPLICATION';
    absence.leaveApplication = matchingApp._id;
    absence.leaveApplicationId = matchingApp.applicationId;
    absence.closedAt = new Date();
    absence.nextScheduledAt = null;
    await absence.save();

    await AbsenceReminder.updateMany(
      {
        absence: absence._id,
        status: 'PENDING',
      },
      {
        $set: {
          status: 'CANCELLED',
          deliveryContext: 'APPLICATION_SUBMITTED_PRIOR_TO_DISPATCH',
        },
      }
    );

    return { resolved: true, application: matchingApp, absence };
  }

  return { resolved: false, message: 'No matching leave application found', absence };
};

module.exports = {
  toKolkataCalendarDate,
  normalizeToKolkataUtcDate,
  findMatchingApplication,
  recordAbsence,
  resolveAbsencesForApplication,
  reconcileUnappliedAbsences,
  correctAbsence,
  getFacultyAbsences,
  getDepartmentAbsences,
  getAllAbsences,
  getAbsenceById,
  getAbsenceReminders,
  getAbsenceAuditHistory,
  checkApplicationForAbsence,
};
