const mongoose = require('mongoose');

// Structured Work Adjustment Schema (matches reference UI)
const workAdjustmentSchema = new mongoose.Schema(
  {
    date: {
      type: Date,
      required: [true, 'Adjustment date is mandatory'],
    },
    classDetails: {
      type: String,
      required: [true, 'Class details (course, time, room) are mandatory'],
      trim: true,
    },
    adjustedWith: {
      type: String,
      required: [true, 'Colleague faculty name or ID is mandatory'],
      trim: true,
    },
  },
  { _id: false }
);

// Review Decision Sub-schema
const reviewDecisionSchema = new mongoose.Schema(
  {
    decision: {
      type: String,
      enum: ['RECOMMENDED', 'APPROVED', 'REJECTED'],
      required: true,
    },
    decidedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    decidedByName: {
      type: String,
      required: true,
    },
    decidedAt: {
      type: Date,
      default: Date.now,
    },
    remarks: {
      type: String,
      trim: true,
      default: '',
    },
  },
  { _id: false }
);

// Balance Impact Audit Schema
const balanceImpactSchema = new mongoose.Schema(
  {
    impactType: {
      type: String,
      enum: ['PAID_DEDUCTION', 'LOP_RECORDED', 'SPLIT_DEDUCTION_LOP', 'NONE'],
      default: 'NONE',
      required: true,
    },
    isSettled: {
      type: Boolean,
      default: false,
      required: true,
    },
    balanceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'LeaveBalance',
      default: null,
    },
    daysImpacted: {
      type: Number,
      default: 0,
      min: 0,
    },
    paidDaysDeducted: {
      type: Number,
      default: 0,
      min: 0,
    },
    lopDaysRecorded: {
      type: Number,
      default: 0,
      min: 0,
    },
    transactionAction: {
      type: String,
      enum: ['APPROVED_LEAVE_DEDUCTION', 'LOP_RECORDED', 'SPLIT_DEDUCTION_LOP', null],
      default: null,
    },
    settledAt: {
      type: Date,
      default: null,
    },
  },
  { _id: false }
);

const leaveApplicationSchema = new mongoose.Schema(
  {
    applicationId: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
      index: true,
    },
    applicant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    applicantName: {
      type: String,
      required: true,
    },
    applicantStaffId: {
      type: String,
      required: true,
      uppercase: true,
    },
    department: {
      type: String,
      required: true,
      index: true,
    },
    year: {
      type: Number,
      required: true,
      index: true,
    },
    category: {
      type: String,
      required: true,
      enum: ['CASUAL', 'DUTY', 'COMMUTED', 'EARNED', 'COMPENSATORY', 'LOP'],
      uppercase: true,
    },
    startDate: {
      type: Date,
      required: true,
    },
    endDate: {
      type: Date,
      required: true,
    },
    days: {
      type: Number,
      required: true,
      validate: {
        validator: (v) => Number.isInteger(v) && v >= 1,
        message: 'Leave days must be a whole positive integer',
      },
    },
    paidDays: {
      type: Number,
      default: 0,
      min: 0,
    },
    lopDays: {
      type: Number,
      default: 0,
      min: 0,
    },
    reason: {
      type: String,
      required: [true, 'Reason for leave is mandatory'],
      trim: true,
      maxlength: [500, 'Reason cannot exceed 500 characters'],
    },
    classesToAdjust: {
      type: Number,
      required: true,
      min: [0, 'Classes to adjust cannot be negative'],
      default: 0,
    },
    workAdjustments: {
      type: [workAdjustmentSchema],
      default: [],
    },
    status: {
      type: String,
      enum: [
        'PENDING_HOD',
        'PENDING_PRINCIPAL',
        'APPROVED',
        'REJECTED_BY_HOD',
        'REJECTED_BY_PRINCIPAL',
      ],
      default: 'PENDING_HOD',
      index: true,
    },
    hodDecision: {
      type: reviewDecisionSchema,
      default: null,
    },
    principalDecision: {
      type: reviewDecisionSchema,
      default: null,
    },
    balanceImpact: {
      type: balanceImpactSchema,
      default: () => ({
        impactType: 'NONE',
        isSettled: false,
        balanceId: null,
        daysImpacted: 0,
        transactionAction: null,
        settledAt: null,
      }),
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// High-performance compound indexes
leaveApplicationSchema.index({ department: 1, status: 1, createdAt: -1 });
leaveApplicationSchema.index({ applicant: 1, year: 1, createdAt: -1 });
leaveApplicationSchema.index({ status: 1, createdAt: -1 });

const LeaveApplication = mongoose.model('LeaveApplication', leaveApplicationSchema);

module.exports = LeaveApplication;
