const mongoose = require('mongoose');

const absenceAuditLogSchema = new mongoose.Schema(
  {
    absence: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'FacultyAbsence',
      required: true,
      index: true,
    },
    previousValues: {
      faculty: mongoose.Schema.Types.ObjectId,
      facultyName: String,
      staffId: String,
      department: String,
      absenceDate: Date,
      remarks: String,
      status: String,
      leaveApplication: mongoose.Schema.Types.ObjectId,
    },
    updatedValues: {
      faculty: mongoose.Schema.Types.ObjectId,
      facultyName: String,
      staffId: String,
      department: String,
      absenceDate: Date,
      remarks: String,
      status: String,
      leaveApplication: mongoose.Schema.Types.ObjectId,
    },
    correctedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    correctedByName: {
      type: String,
      required: true,
    },
    correctedAt: {
      type: Date,
      default: Date.now,
      required: true,
    },
    correctionReason: {
      type: String,
      required: [true, 'Correction reason is mandatory'],
      trim: true,
      minlength: [5, 'Correction reason must be at least 5 characters'],
      maxlength: [500, 'Correction reason cannot exceed 500 characters'],
    },
  },
  {
    timestamps: true,
  }
);

absenceAuditLogSchema.index({ absence: 1, createdAt: -1 });

module.exports = mongoose.model('AbsenceAuditLog', absenceAuditLogSchema);
