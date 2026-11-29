const mongoose = require('mongoose');
const FacultyAbsence = require('../models/FacultyAbsence');
const AbsenceReminder = require('../models/AbsenceReminder');
const { findMatchingApplication } = require('./absence.service');
const { sendAbsenceReminderEmail } = require('./email.service');

/**
 * Formats a Date object to YYYY-MM-DD in Asia/Kolkata timezone.
 */
const formatKolkataDateString = (date) => {
  if (!date) return '';
  const d = new Date(date);
  const formatter = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
  return formatter.format(d);
};

/**
 * Bounded fallback write with exponential backoff.
 * Persists known successful SMTP delivery if primary MongoDB transaction failed.
 * Creates next reminder ONLY IF the conditional update confirms parent is still UNAPPLIED.
 */
const executePostSmtpFallback = async (reminder, smtpMessageId, sentAtTime) => {
  let updatedReminder = false;
  const MAX_FALLBACK_RETRIES = 3;

  for (let attempt = 1; attempt <= MAX_FALLBACK_RETRIES; attempt++) {
    try {
      const res = await AbsenceReminder.updateOne(
        { _id: reminder._id, status: 'DISPATCHING' },
        {
          $set: {
            status: 'SENT',
            sentAt: sentAtTime,
            smtpMessageId,
            failureReason: null,
            deliveryContext: 'POST_SMTP_TX_RECOVERY',
          },
        }
      );

      if (res.matchedCount > 0 || res.modifiedCount > 0) {
        updatedReminder = true;
        break;
      } else {
        // Already updated by concurrent process or state changed
        const currentDoc = await AbsenceReminder.findById(reminder._id);
        if (currentDoc && currentDoc.status === 'SENT') {
          updatedReminder = true;
        }
        break;
      }
    } catch (err) {
      if (attempt === MAX_FALLBACK_RETRIES) {
        console.error('[Fallback Error] Failed to persist SENT status after max retries:', err);
        throw err;
      }
      await new Promise((r) => setTimeout(r, 100 * Math.pow(2, attempt)));
    }
  }

  // Next reminder scheduling based on parent status
  const parentAbsence = await FacultyAbsence.findById(reminder.absence);
  if (!parentAbsence) return;

  if (parentAbsence.status === 'UNAPPLIED') {
    // Conditionally advance parent absence cadence ONLY if still UNAPPLIED and currentReminderNumber <= reminder.reminderNumber
    const updateRes = await FacultyAbsence.updateOne(
      {
        _id: parentAbsence._id,
        status: 'UNAPPLIED',
        currentReminderNumber: { $lte: reminder.reminderNumber },
      },
      {
        $set: {
          currentReminderNumber: reminder.reminderNumber + 1,
          currentAttemptNumber: 1,
          lastDispatchedAt: sentAtTime,
          nextScheduledAt: new Date(sentAtTime.getTime() + 48 * 60 * 60 * 1000),
          deliveryIssueFlag: false,
          deliveryIssueReason: null,
        },
      }
    );

    // Create the next reminder ONLY IF the conditional update confirmed parent absence is still UNAPPLIED
    if (updateRes.modifiedCount > 0) {
      const nextReminderNum = reminder.reminderNumber + 1;
      const nextScheduledTime = new Date(sentAtTime.getTime() + 48 * 60 * 60 * 1000);
      try {
        await AbsenceReminder.create({
          absence: parentAbsence._id,
          faculty: reminder.faculty,
          facultyEmail: reminder.facultyEmail,
          reminderNumber: nextReminderNum,
          attemptNumber: 1,
          idempotencyKey: `${parentAbsence._id}-${nextReminderNum}-1`,
          scheduledAt: nextScheduledTime,
          status: 'PENDING',
          deliveryContext: 'SCHEDULED_VIA_POST_SMTP_RECOVERY',
        });
      } catch (createErr) {
        if (createErr.code !== 11000) {
          throw createErr;
        }
        // E11000 duplicate key is safely ignored (idempotent)
      }
    }
  } else if (
    parentAbsence.status === 'RESOLVED_BY_APPLICATION' ||
    parentAbsence.status === 'CANCELLED'
  ) {
    // Parent was resolved or cancelled concurrently: clear nextScheduledAt and schedule zero future reminders
    await FacultyAbsence.updateOne(
      { _id: parentAbsence._id },
      { $set: { nextScheduledAt: null } }
    );
  }
};

/**
 * Dispatches all due absence reminders.
 * Scans for PENDING reminders with scheduledAt <= now.
 * Claims atomically (status = DISPATCHING), checks pre-flight status, invokes SMTP,
 * and executes transactional or fallback state updates.
 */
const dispatchDueReminders = async () => {
  const now = new Date();
  const dueReminders = await AbsenceReminder.find({
    status: 'PENDING',
    scheduledAt: { $lte: now },
  }).limit(50);

  let processedCount = 0;

  for (const reminder of dueReminders) {
    // 1. Atomically claim reminder
    const claimed = await AbsenceReminder.findOneAndUpdate(
      { _id: reminder._id, status: 'PENDING' },
      { $set: { status: 'DISPATCHING', dispatchStartedAt: new Date() } },
      { new: true }
    );

    if (!claimed) continue; // Claimed by another worker or state changed

    const parentAbsence = await FacultyAbsence.findById(claimed.absence);
    if (!parentAbsence) {
      claimed.status = 'CANCELLED';
      claimed.deliveryContext = 'PARENT_ABSENCE_NOT_FOUND';
      await claimed.save();
      continue;
    }

    // 2. Pre-flight Check: Is parent absence already resolved or cancelled?
    if (parentAbsence.status !== 'UNAPPLIED') {
      claimed.status = 'CANCELLED';
      claimed.deliveryContext = 'PARENT_ABSENCE_ALREADY_RESOLVED';
      claimed.failureReason = null;
      await claimed.save();

      parentAbsence.nextScheduledAt = null;
      await parentAbsence.save();
      continue;
    }

    // 3. Pre-flight Check: Has a matching leave application been submitted?
    const matchingApp = await findMatchingApplication(
      claimed.faculty,
      parentAbsence.absenceDate
    );

    if (matchingApp) {
      parentAbsence.status = 'RESOLVED_BY_APPLICATION';
      parentAbsence.leaveApplication = matchingApp._id;
      parentAbsence.leaveApplicationId = matchingApp.applicationId;
      parentAbsence.closedAt = new Date();
      parentAbsence.nextScheduledAt = null;
      await parentAbsence.save();

      claimed.status = 'CANCELLED';
      claimed.deliveryContext = 'MATCHING_APPLICATION_FOUND_DURING_PRE_FLIGHT';
      claimed.failureReason = null;
      await claimed.save();
      continue;
    }

    // 4. Invoke Nodemailer / Gmail SMTP
    const absenceDateFormatted = formatKolkataDateString(parentAbsence.absenceDate);
    let sendResult;
    try {
      sendResult = await sendAbsenceReminderEmail({
        toEmail: claimed.facultyEmail,
        facultyName: parentAbsence.facultyName,
        absenceDateFormatted,
        reminderNumber: claimed.reminderNumber,
        attemptNumber: claimed.attemptNumber,
      });
    } catch (smtpErr) {
      sendResult = {
        success: false,
        error: smtpErr.message || 'SMTP_CONNECTION_ERROR',
      };
    }

    // 5. Handle Post-SMTP Outcomes
    if (sendResult && sendResult.success) {
      const smtpMessageId = sendResult.messageId || `msg-${Date.now()}`;
      const sentTime = new Date();
      let txSucceeded = false;

      const session = await mongoose.startSession();
      session.startTransaction();
      try {
        const absence = await FacultyAbsence.findById(claimed.absence).session(session);
        const isParentResolved =
          absence.status === 'RESOLVED_BY_APPLICATION' || absence.status === 'CANCELLED';
        const deliveryContext = isParentResolved
          ? 'APPLICATION_SUBMITTED_DURING_IN_FLIGHT_DISPATCH'
          : 'NORMAL_DISPATCH';

        // Truthfully record physical successful delivery
        await AbsenceReminder.updateOne(
          { _id: claimed._id },
          {
            $set: {
              status: 'SENT',
              sentAt: sentTime,
              smtpMessageId,
              failureReason: null,
              deliveryContext,
            },
          },
          { session }
        );

        if (!isParentResolved) {
          const nextScheduledTime = new Date(sentTime.getTime() + 48 * 60 * 60 * 1000);
          const nextReminderNum = claimed.reminderNumber + 1;

          await FacultyAbsence.updateOne(
            { _id: absence._id, status: 'UNAPPLIED' },
            {
              $set: {
                currentReminderNumber: nextReminderNum,
                currentAttemptNumber: 1,
                nextScheduledAt: nextScheduledTime,
                lastDispatchedAt: sentTime,
                deliveryIssueFlag: false,
                deliveryIssueReason: null,
              },
            },
            { session }
          );

          await AbsenceReminder.create(
            [
              {
                absence: absence._id,
                faculty: claimed.faculty,
                facultyEmail: claimed.facultyEmail,
                reminderNumber: nextReminderNum,
                attemptNumber: 1,
                idempotencyKey: `${absence._id}-${nextReminderNum}-1`,
                scheduledAt: nextScheduledTime,
                status: 'PENDING',
              },
            ],
            { session }
          );
        } else {
          await FacultyAbsence.updateOne(
            { _id: absence._id },
            { $set: { nextScheduledAt: null } },
            { session }
          );
        }

        await session.commitTransaction();
        txSucceeded = true;
      } catch (txErr) {
        await session.abortTransaction();
      } finally {
        session.endSession();
      }

      if (!txSucceeded) {
        // Primary transaction failed; invoke bounded fallback write
        await executePostSmtpFallback(claimed, smtpMessageId, sentTime);
      }

      processedCount++;
    } else {
      // SMTP Failure Handling
      const failureMsg = (sendResult && sendResult.error) || 'SMTP delivery failed';
      const failTime = new Date();

      if (claimed.attemptNumber < 3) {
        // Mark attempt FAILED, schedule attempt N+1 in 4 hours
        claimed.status = 'FAILED';
        claimed.failureReason = failureMsg;
        claimed.deliveryContext = 'SMTP_ATTEMPT_FAILED';
        await claimed.save();

        const nextAttemptTime = new Date(failTime.getTime() + 4 * 60 * 60 * 1000);
        const nextAttemptNum = claimed.attemptNumber + 1;

        parentAbsence.currentAttemptNumber = nextAttemptNum;
        parentAbsence.nextScheduledAt = nextAttemptTime;
        await parentAbsence.save();

        try {
          await AbsenceReminder.create({
            absence: parentAbsence._id,
            faculty: claimed.faculty,
            facultyEmail: claimed.facultyEmail,
            reminderNumber: claimed.reminderNumber,
            attemptNumber: nextAttemptNum,
            idempotencyKey: `${parentAbsence._id}-${claimed.reminderNumber}-${nextAttemptNum}`,
            scheduledAt: nextAttemptTime,
            status: 'PENDING',
          });
        } catch (dupErr) {
          if (dupErr.code !== 11000) throw dupErr;
        }
      } else {
        // 3rd attempt failed -> Mark FAILED, advance sequence to Reminder N+1 (+48h), flag parent for Principal
        claimed.status = 'FAILED';
        claimed.failureReason = failureMsg;
        claimed.deliveryContext = 'MAX_RETRIES_EXCEEDED';
        await claimed.save();

        const nextScheduledTime = new Date(failTime.getTime() + 48 * 60 * 60 * 1000);
        const nextReminderNum = claimed.reminderNumber + 1;

        parentAbsence.currentReminderNumber = nextReminderNum;
        parentAbsence.currentAttemptNumber = 1;
        parentAbsence.nextScheduledAt = nextScheduledTime;
        parentAbsence.deliveryIssueFlag = true;
        parentAbsence.deliveryIssueReason = `Reminder ${claimed.reminderNumber} failed after 3 delivery attempts: ${failureMsg}`;
        await parentAbsence.save();

        try {
          await AbsenceReminder.create({
            absence: parentAbsence._id,
            faculty: claimed.faculty,
            facultyEmail: claimed.facultyEmail,
            reminderNumber: nextReminderNum,
            attemptNumber: 1,
            idempotencyKey: `${parentAbsence._id}-${nextReminderNum}-1`,
            scheduledAt: nextScheduledTime,
            status: 'PENDING',
          });
        } catch (dupErr) {
          if (dupErr.code !== 11000) throw dupErr;
        }
      }

      processedCount++;
    }
  }

  return processedCount;
};

/**
 * Crash recovery scanner for stale dispatch locks.
 * Queries strictly: { status: 'DISPATCHING', dispatchStartedAt < 10m }.
 * Invariant: Never overwrites SENT, CANCELLED, or SUPERSEDED records.
 */
const recoverStaleLocks = async () => {
  const tenMinutesAgo = new Date(Date.now() - 10 * 60 * 1000);
  const stuckReminders = await AbsenceReminder.find({
    status: 'DISPATCHING',
    dispatchStartedAt: { $lt: tenMinutesAgo },
  });

  let recoveredCount = 0;

  for (const reminder of stuckReminders) {
    const parentAbsence = await FacultyAbsence.findById(reminder.absence);

    if (
      !parentAbsence ||
      parentAbsence.status === 'RESOLVED_BY_APPLICATION' ||
      parentAbsence.status === 'CANCELLED'
    ) {
      reminder.status = 'CANCELLED';
      reminder.failureReason = 'PARENT_ABSENCE_ALREADY_RESOLVED';
      reminder.deliveryContext = 'INDETERMINATE_POST_CRASH_RECOVERY';
      await reminder.save();
    } else {
      reminder.status = 'FAILED';
      reminder.failureReason = 'UNKNOWN_SMTP_OUTCOME_POSSIBLE_DUPLICATE';
      reminder.deliveryContext = 'INDETERMINATE_POST_CRASH_RECOVERY';
      await reminder.save();

      await FacultyAbsence.updateOne(
        { _id: reminder.absence },
        {
          $set: {
            deliveryIssueFlag: true,
            deliveryIssueReason: 'Possible duplicate email: server crash during dispatch',
          },
        }
      );
    }

    recoveredCount++;
  }

  return recoveredCount;
};

module.exports = {
  formatKolkataDateString,
  executePostSmtpFallback,
  dispatchDueReminders,
  recoverStaleLocks,
};
