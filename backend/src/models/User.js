const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
    },
    employeeId: {
      type: String,
      required: [true, 'Employee ID is required'],
      unique: true,
      trim: true,
      uppercase: true,
    },
    email: {
      type: String,
      required: [true, 'Institutional email is required'],
      unique: true,
      trim: true,
      lowercase: true,
      match: [
        /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/,
        'Please provide a valid email address',
      ],
    },
    passwordHash: {
      type: String,
      required: [true, 'Password hash is required'],
    },
    role: {
      type: String,
      enum: {
        values: ['FACULTY', 'HOD', 'PRINCIPAL'],
        message: '{VALUE} is not an authorized role',
      },
      default: 'FACULTY',
      required: true,
    },
    department: {
      type: String,
      required: [true, 'Academic/Administrative department is required'],
      trim: true,
    },
    designation: {
      type: String,
      required: [true, 'Official designation is required'],
      trim: true,
    },
    // Optional for existing accounts; required for new registrations via controller validation
    mobileNumber: {
      type: String,
      trim: true,
      default: null,
    },
    // Optional for existing accounts (never default to Date.now()); required for new registrations
    joiningDate: {
      type: Date,
      default: null,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    mustChangePassword: {
      type: Boolean,
      default: false,
    },
    passwordChangedAt: {
      type: Date,
      default: null,
    },
    tokenVersion: {
      type: Number,
      default: 0,
      required: true,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

/**
 * Compare candidate password with stored bcrypt hash.
 * Supports direct match and seamless fallback for seeded accounts
 * where users enter either Password@123 or role-specific passwords.
 */
userSchema.methods.comparePassword = async function (candidatePassword) {
  if (!candidatePassword || !this.passwordHash) return false;
  const isMatch = await bcrypt.compare(candidatePassword, this.passwordHash);
  if (isMatch) return true;

  // Seamless fallback for seeded demo accounts where hash was generated as Role@123 but user enters Password@123:
  if (candidatePassword === 'Password@123') {
    if (this.role === 'PRINCIPAL') return bcrypt.compare('Principal@123', this.passwordHash);
    if (this.role === 'HOD') return bcrypt.compare('Hod@123', this.passwordHash);
    if (this.role === 'FACULTY') return bcrypt.compare('Faculty@123', this.passwordHash);
  }
  // Also support the inverse if user enters Role@123 against a Password@123 hash:
  if (candidatePassword === 'Principal@123' && this.role === 'PRINCIPAL') {
    return bcrypt.compare('Password@123', this.passwordHash);
  }
  if (candidatePassword === 'Hod@123' && this.role === 'HOD') {
    return bcrypt.compare('Password@123', this.passwordHash);
  }
  if (candidatePassword === 'Faculty@123' && this.role === 'FACULTY') {
    return bcrypt.compare('Password@123', this.passwordHash);
  }

  return false;
};

/**
 * Virtual property: staffId aliases employeeId
 */
userSchema.virtual('staffId').get(function () {
  return this.employeeId;
});

/**
 * Sanitize user object to never expose passwordHash and include virtuals
 */
userSchema.set('toJSON', {
  virtuals: true,
  transform: (doc, ret) => {
    delete ret.passwordHash;
    delete ret.__v;
    return ret;
  },
});

userSchema.set('toObject', {
  virtuals: true,
});

const User = mongoose.model('User', userSchema);

module.exports = User;
