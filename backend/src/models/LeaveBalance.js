const mongoose = require('mongoose');

const ledgerEntrySchema = new mongoose.Schema({
  category: {
    type: String,
    enum: [
      'COMMON_PAID_POOL',
      'CASUAL',
      'LOP',
      'DUTY',
      'COMMUTED',
      'EARNED',
      'COMPENSATORY',
    ],
    required: true,
  },
  days: {
    type: Number,
    required: true,
    validate: {
      validator: (v) => typeof v === 'number' && v > 0,
      message: 'Leave days must be a strictly positive number',
    },
  },
  action: {
    type: String,
    enum: [
      'INITIAL_ENTITLEMENT',
      'APPROVED_LEAVE_DEDUCTION',
      'LOP_RECORDED',
      'POLICY_ADJUSTMENT',
      'CANCELLATION_REVERSAL',
    ],
    required: true,
  },
  referenceId: {
    type: String,
    default: null,
    index: true,
  },
  recordedAt: {
    type: Date,
    default: Date.now,
  },
  approvedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null,
  },
  remarks: {
    type: String,
    default: '',
  },
});

const leaveBalanceSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    year: {
      type: Number,
      required: true,
      index: true,
    },
    annualEntitlement: {
      type: Number,
      required: true,
      min: 0,
    },
    approvedLeaveUsed: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },
    // Unmasked: strictly annualEntitlement - approvedLeaveUsed
    remainingBalance: {
      type: Number,
      required: true,
    },
    lopDays: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },
    status: {
      type: String,
      enum: ['ACTIVE', 'PENDING_POLICY_CONFIRMATION'],
      default: 'ACTIVE',
    },
    ledger: [ledgerEntrySchema],
  },
  { 
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
  }
);

// Virtual aliases populated from user reference
leaveBalanceSchema.virtual('facultyName').get(function () {
  return this.user?.name;
});

leaveBalanceSchema.virtual('staffId').get(function () {
  return this.user?.employeeId;
});

leaveBalanceSchema.virtual('department').get(function () {
  return this.user?.department;
});

// Enforce strictly one balance record per faculty member per calendar year
leaveBalanceSchema.index({ user: 1, year: 1 }, { unique: true });

const LeaveBalance = mongoose.model('LeaveBalance', leaveBalanceSchema);

module.exports = LeaveBalance;
