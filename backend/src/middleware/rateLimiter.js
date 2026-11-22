const rateLimit = require('express-rate-limit');

/**
 * In-memory store for tracking repeated failed login attempts per account
 * Map: normalizedEmail -> { count: number, firstFailedAt: number, lockedUntil: number | null }
 */
const failedAccountLogins = new Map();

// Configuration for per-account brute force protection
const MAX_FAILED_ATTEMPTS = 5;         // Lockout after 5 consecutive failed attempts
const LOCKOUT_DURATION_MS = 60 * 1000; // 60-second cooldown
const ATTEMPT_WINDOW_MS = 15 * 60 * 1000; // Inactivity reset window (15 minutes)

// Periodic cleanup of expired records every 5 minutes
setInterval(() => {
  const now = Date.now();
  for (const [email, record] of failedAccountLogins.entries()) {
    const isLockoutExpired = !record.lockedUntil || now > record.lockedUntil;
    const isWindowExpired = now - record.firstFailedAt > ATTEMPT_WINDOW_MS;
    if (isLockoutExpired && isWindowExpired) {
      failedAccountLogins.delete(email);
    }
  }
}, 5 * 60 * 1000).unref();

/**
 * Checks if an account is currently locked out due to repeated failed logins
 * @param {string} email
 * @returns {{ isLocked: boolean, remainingSeconds: number }}
 */
const getAccountLockoutStatus = (email) => {
  if (!email) return { isLocked: false, remainingSeconds: 0 };
  const normalizedEmail = email.trim().toLowerCase();
  const record = failedAccountLogins.get(normalizedEmail);

  if (!record) return { isLocked: false, remainingSeconds: 0 };

  const now = Date.now();

  // If currently locked out
  if (record.lockedUntil) {
    if (now < record.lockedUntil) {
      const remainingSeconds = Math.ceil((record.lockedUntil - now) / 1000);
      return { isLocked: true, remainingSeconds };
    }
    // Lockout period has elapsed -> reset counter
    failedAccountLogins.delete(normalizedEmail);
    return { isLocked: false, remainingSeconds: 0 };
  }

  // If window expired without hitting threshold
  if (now - record.firstFailedAt > ATTEMPT_WINDOW_MS) {
    failedAccountLogins.delete(normalizedEmail);
    return { isLocked: false, remainingSeconds: 0 };
  }

  return { isLocked: false, remainingSeconds: 0 };
};

/**
 * Middleware: Checks per-account lockout before login execution
 */
const accountLoginLimiter = (req, res, next) => {
  const email = req.body && req.body.email ? req.body.email : null;
  if (!email) return next();

  const status = getAccountLockoutStatus(email);
  if (status.isLocked) {
    return res.status(429).json({
      success: false,
      message: `Too many failed login attempts for this account. Please wait ${status.remainingSeconds} second(s) before trying again.`,
      remainingCooldown: status.remainingSeconds,
    });
  }

  next();
};

/**
 * Records a failed login attempt for an account
 * @param {string} email
 */
const recordFailedLogin = (email) => {
  if (!email) return;
  const normalizedEmail = email.trim().toLowerCase();
  const now = Date.now();
  let record = failedAccountLogins.get(normalizedEmail);

  if (record && now - record.firstFailedAt > ATTEMPT_WINDOW_MS) {
    record = null;
  }

  if (!record) {
    record = {
      count: 1,
      firstFailedAt: now,
      lockedUntil: null,
    };
  } else {
    record.count += 1;
  }

  if (record.count >= MAX_FAILED_ATTEMPTS) {
    record.lockedUntil = now + LOCKOUT_DURATION_MS;
  }

  failedAccountLogins.set(normalizedEmail, record);
};

/**
 * Resets the failed login counter for an account upon successful login
 * @param {string} email
 */
const resetAccountFailedAttempts = (email) => {
  if (!email) return;
  const normalizedEmail = email.trim().toLowerCase();
  failedAccountLogins.delete(normalizedEmail);
};

// Alias for backward compatibility
const loginLimiter = accountLoginLimiter;

/**
 * Rate limiter for forgot-password OTP requests:
 * Max 5 requests per 15 minutes per IP
 */
const forgotPasswordLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: {
    success: false,
    message: 'Too many password reset requests. Please try again after 15 minutes.',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

/**
 * Rate limiter for OTP verification attempts:
 * Max 10 attempts per 15 minutes per IP
 */
const otpVerifyLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: {
    success: false,
    message: 'Too many verification attempts. Please wait 15 minutes before retrying.',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

module.exports = {
  loginLimiter,
  accountLoginLimiter,
  recordFailedLogin,
  resetAccountFailedAttempts,
  forgotPasswordLimiter,
  otpVerifyLimiter,
};
