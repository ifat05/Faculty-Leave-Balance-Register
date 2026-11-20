const mongoose = require('mongoose');

const otpRecordSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    otpHash: {
      type: String,
      required: true,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
    attempts: {
      type: Number,
      default: 0,
      min: 0,
    },
    usedAt: {
      type: Date,
      default: null,
    },
    lastSentAt: {
      type: Date,
      default: Date.now,
    },
    // Single-use, short-lived (10 min) password reset authorization token hash
    resetTokenHash: {
      type: String,
      default: null,
      index: true,
    },
    resetTokenExpiresAt: {
      type: Date,
      default: null,
    },
    resetTokenUsedAt: {
      type: Date,
      default: null,
    },
    createdAt: {
      type: Date,
      default: Date.now,
      // Auto-expire documents after 30 minutes (1800 seconds) via MongoDB TTL index
      expires: 1800,
    },
  },
  {
    timestamps: false,
  }
);

// Indexes for fast lookup
otpRecordSchema.index({ email: 1, createdAt: -1 });

const OTPRecord = mongoose.model('OTPRecord', otpRecordSchema);

module.exports = OTPRecord;
