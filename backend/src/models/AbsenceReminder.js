const mongoose = require('mongoose');

const absenceReminderSchema = new mongoose.Schema(
  {
    absence: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'FacultyAbsence',
      required: true,
      index: true,
    },
    faculty: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    facultyEmail: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    reminderNumber: {
      type: Number,
      required: true,
      min: 1,
    },
    attemptNumber: {
      type: Number,
      required: true,
      min: 1,
      default: 1,
    },
    idempotencyKey: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    scheduledAt: {
      type: Date,
      required: true,
      index: true,
    },
    dispatchStartedAt: {
      type: Date,
      default: null,
    },
    sentAt: {
      type: Date,
      default: null,
    },
    status: {
      type: String,
      enum: ['PENDING', 'DISPATCHING', 'SENT', 'FAILED', 'SUPERSEDED', 'CANCELLED'],
      default: 'PENDING',
      required: true,
      index: true,
    },
    // Exclusively populated on failure (status: FAILED)
    failureReason: {
      type: String,
      default: null,
    },
    // Context tag for operational/delivery state
    deliveryContext: {
      type: String,
      default: null,
    },
    smtpMessageId: {
      type: String,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

absenceReminderSchema.index({ absence: 1, reminderNumber: 1, attemptNumber: 1 });
absenceReminderSchema.index({ status: 1, scheduledAt: 1 });

module.exports = mongoose.model('AbsenceReminder', absenceReminderSchema);
