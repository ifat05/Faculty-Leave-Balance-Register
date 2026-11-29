const mongoose = require('mongoose');

const facultyAbsenceSchema = new mongoose.Schema(
  {
    faculty: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Faculty reference is required'],
      index: true,
    },
    facultyName: {
      type: String,
      required: true,
      trim: true,
    },
    staffId: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
    },
    department: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    // Normalized Asia/Kolkata calendar date (UTC midnight)
    absenceDate: {
      type: Date,
      required: [true, 'Absence date is mandatory'],
      index: true,
    },
    remarks: {
      type: String,
      trim: true,
      default: '',
      maxlength: [500, 'Remarks cannot exceed 500 characters'],
    },
    recordedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    recordedByName: {
      type: String,
      required: true,
    },
    recordedByRole: {
      type: String,
      enum: ['HOD', 'PRINCIPAL'],
      required: true,
    },
    recordedAt: {
      type: Date,
      default: Date.now,
      required: true,
    },
    status: {
      type: String,
      enum: ['UNAPPLIED', 'RESOLVED_BY_APPLICATION', 'CANCELLED'],
      default: 'UNAPPLIED',
      index: true,
    },
    leaveApplication: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'LeaveApplication',
      default: null,
      index: true,
    },
    leaveApplicationId: {
      type: String,
      default: null,
    },
    closedAt: {
      type: Date,
      default: null,
    },
    currentReminderNumber: {
      type: Number,
      default: 1,
      min: 1,
    },
    currentAttemptNumber: {
      type: Number,
      default: 1,
      min: 1,
    },
    nextScheduledAt: {
      type: Date,
      default: null,
      index: true,
    },
    lastDispatchedAt: {
      type: Date,
      default: null,
    },
    deliveryIssueFlag: {
      type: Boolean,
      default: false,
      index: true,
    },
    deliveryIssueReason: {
      type: String,
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

facultyAbsenceSchema.index({ faculty: 1, absenceDate: 1 }, { unique: true });
facultyAbsenceSchema.index({ department: 1, status: 1, absenceDate: -1 });
facultyAbsenceSchema.index({ status: 1, nextScheduledAt: 1 });
facultyAbsenceSchema.index({ status: 1, deliveryIssueFlag: 1 });

module.exports = mongoose.model('FacultyAbsence', facultyAbsenceSchema);
