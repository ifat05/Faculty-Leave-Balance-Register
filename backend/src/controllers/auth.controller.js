const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const User = require('../models/User');
const OTPRecord = require('../models/OTPRecord');
const { 
  generateToken, 
  setAuthCookie, 
  clearAuthCookie, 
  generateResetAuthorization, 
  hashResetToken 
} = require('../services/token.service');
const { sendPasswordResetOtp, isEmailConfigured } = require('../services/email.service');
const { recordFailedLogin, resetAccountFailedAttempts } = require('../middleware/rateLimiter');

/**
 * Validates password strength rules
 */
const validatePasswordRules = (password) => {
  if (!password || typeof password !== 'string') return false;
  const minLength = password.length >= 8;
  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const hasSpecial = /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(password);
  return minLength && hasUpper && hasLower && hasNumber && hasSpecial;
};

/**
 * @desc    Log in user and establish HTTP-only cookie session
 * @route   POST /api/auth/login
 * @access  Public
 */
const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide both institutional email and password.',
      });
    }

    const cleanEmail = email.trim().toLowerCase();

    // Check database connection readiness (attempt immediate reconnect if not ready)
    if (mongoose.connection.readyState !== 1) {
      const { connectDB } = require('../config/db');
      await connectDB();
    }

    if (mongoose.connection.readyState !== 1) {
      console.warn(`[Auth Diagnostic] Login aborted for ${cleanEmail}: Database not connected (readyState: ${mongoose.connection.readyState})`);
      return res.status(503).json({
        success: false,
        message: 'Database connection unavailable. Please ensure MongoDB is connected and try again.',
      });
    }

    if (process.env.NODE_ENV === 'development') {
      console.log(`[Auth Diagnostic] Processing login attempt for: ${cleanEmail}`);
    }

    // Find user in MongoDB
    const user = await User.findOne({ email: cleanEmail });

    if (!user) {
      recordFailedLogin(cleanEmail);
      if (process.env.NODE_ENV === 'development') {
        console.log(`[Auth Diagnostic] Login failed: User not found for ${cleanEmail}`);
      }
      return res.status(401).json({
        success: false,
        message: 'Invalid institutional email or password.',
      });
    }

    // Check account status
    if (!user.isActive) {
      if (process.env.NODE_ENV === 'development') {
        console.log(`[Auth Diagnostic] Login rejected: Account deactivated for ${cleanEmail}`);
      }
      return res.status(403).json({
        success: false,
        message: 'Your account has been deactivated. Please contact the administrator.',
      });
    }

    // Verify password hash
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      recordFailedLogin(cleanEmail);
      if (process.env.NODE_ENV === 'development') {
        console.log(`[Auth Diagnostic] Login failed: Password mismatch for ${cleanEmail}`);
      }
      return res.status(401).json({
        success: false,
        message: 'Invalid institutional email or password.',
      });
    }

    // Reset failed login attempts on successful credentials match
    resetAccountFailedAttempts(cleanEmail);

    // Generate JWT containing tokenVersion
    const token = generateToken(user);

    // Set secure HTTP-only cookie
    setAuthCookie(res, token);

    if (process.env.NODE_ENV === 'development') {
      console.log(`[Auth Diagnostic] Login successful for: ${cleanEmail} (Role: ${user.role})`);
    }

    return res.status(200).json({
      success: true,
      message: 'Authentication successful.',
      user: user.toJSON(),
      mustChangePassword: user.mustChangePassword,
    });
  } catch (error) {
    console.error('[Login Controller Error]', error.message);
    if (error.name === 'MongooseError' && error.message.includes('buffering timed out')) {
      return res.status(503).json({
        success: false,
        message: 'Database connection unavailable. Please try again later.',
      });
    }
    return res.status(500).json({
      success: false,
      message: 'Authentication service unavailable. Please try again later.',
    });
  }
};

/**
 * @desc    Log out user and clear HTTP-only session cookie
 * @route   POST /api/auth/logout
 * @access  Public
 */
const logout = async (req, res) => {
  try {
    clearAuthCookie(res);
    return res.status(200).json({
      success: true,
      message: 'Successfully logged out.',
    });
  } catch (error) {
    console.error('[Logout Controller Error]', error);
    return res.status(500).json({
      success: false,
      message: 'An error occurred during logout.',
    });
  }
};

/**
 * @desc    Get current authenticated user profile
 * @route   GET /api/auth/me
 * @access  Private (Protected by HTTP-only cookie)
 */
const getMe = async (req, res) => {
  try {
    return res.status(200).json({
      success: true,
      user: req.user.toJSON(),
    });
  } catch (error) {
    console.error('[GetMe Controller Error]', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve session data.',
    });
  }
};

/**
 * @desc    First-time login or authenticated password change
 * @route   POST /api/auth/change-password
 * @access  Private (Protected by HTTP-only cookie)
 */
const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword, confirmPassword } = req.body;
    const user = req.user;

    if (!currentPassword || !newPassword || !confirmPassword) {
      return res.status(400).json({
        success: false,
        message: 'All password fields are required.',
      });
    }

    // Verify current / temporary password
    const isCurrentValid = await user.comparePassword(currentPassword);
    if (!isCurrentValid) {
      return res.status(400).json({
        success: false,
        message: 'Current/temporary password is incorrect.',
      });
    }

    // Check that new password is not identical to current
    if (currentPassword === newPassword) {
      return res.status(400).json({
        success: false,
        message: 'New password cannot be the same as your current/temporary password.',
      });
    }

    // Verify confirmation matches
    if (newPassword !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: 'New passwords do not match.',
      });
    }

    // Validate password security rules on backend
    if (!validatePasswordRules(newPassword)) {
      return res.status(400).json({
        success: false,
        message: 'New password must have at least 8 characters, with at least one uppercase letter, one lowercase letter, one number, and one special character.',
      });
    }

    // Hash new password
    const salt = await bcrypt.genSalt(12);
    const newHash = await bcrypt.hash(newPassword, salt);

    user.passwordHash = newHash;
    user.mustChangePassword = false;
    user.passwordChangedAt = new Date();
    user.tokenVersion += 1; // Increment tokenVersion to invalidate older sessions
    await user.save();

    // Issue a fresh cookie containing the updated tokenVersion
    const newToken = generateToken(user);
    setAuthCookie(res, newToken);

    return res.status(200).json({
      success: true,
      message: 'Password changed successfully. Your account is now secured.',
      user: user.toJSON(),
    });
  } catch (error) {
    console.error('[ChangePassword Controller Error]', error);
    return res.status(500).json({
      success: false,
      message: 'An error occurred while updating the password.',
    });
  }
};

/**
 * @desc    Request a 6-digit OTP dispatched to user's registered email via Gmail SMTP
 * @route   POST /api/auth/forgot-password
 * @access  Public (Rate-limited)
 */
const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email || !email.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Registered institutional email is required.',
      });
    }

    const cleanEmail = email.trim().toLowerCase();

    // Check backend 60-second resend cooldown against recent active OTP record
    const recentOtp = await OTPRecord.findOne({ email: cleanEmail }).sort({ lastSentAt: -1 });
    if (recentOtp && recentOtp.lastSentAt) {
      const elapsedMs = Date.now() - new Date(recentOtp.lastSentAt).getTime();
      const cooldownMs = 60 * 1000;
      if (elapsedMs < cooldownMs) {
        const remainingSec = Math.ceil((cooldownMs - elapsedMs) / 1000);
        return res.status(429).json({
          success: false,
          message: `Please wait ${remainingSec} second(s) before requesting another verification code.`,
          remainingCooldown: remainingSec,
        });
      }
    }

    // Check if user exists and is active
    const user = await User.findOne({ email: cleanEmail });

    // If user does not exist or is inactive:
    // Do NOT expose whether an email exists in the system (Security Rule 9)
    if (!user || !user.isActive) {
      return res.status(200).json({
        success: true,
        message: 'If an active account exists with that institutional email, a 6-digit verification code has been dispatched.',
      });
    }

    // Check if Gmail SMTP is configured before attempting delivery
    if (!isEmailConfigured()) {
      return res.status(503).json({
        success: false,
        error: 'EMAIL_CONFIG_MISSING',
        message: 'Gmail SMTP credentials are not configured on this server. Please configure EMAIL_USER and EMAIL_PASS in backend/.env.',
      });
    }

    // Generate a cryptographically random 6-digit OTP
    const rawOtp = crypto.randomInt(100000, 1000000).toString();

    // Hash the OTP with bcrypt
    const salt = await bcrypt.genSalt(10);
    const otpHash = await bcrypt.hash(rawOtp, salt);

    // Invalidate prior active OTP records for this user
    await OTPRecord.deleteMany({ userId: user._id });

    // Store new OTP record (expires in 5 minutes)
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000);
    const otpRecord = new OTPRecord({
      userId: user._id,
      email: cleanEmail,
      otpHash,
      expiresAt,
      attempts: 0,
      lastSentAt: new Date(),
    });
    await otpRecord.save();

    // Send real email via Gmail SMTP
    const emailResult = await sendPasswordResetOtp(user.email, rawOtp);

    if (!emailResult.success) {
      // If delivery failed, delete the OTP record so user is not blocked
      await OTPRecord.findByIdAndDelete(otpRecord._id);
      return res.status(502).json({
        success: false,
        message: `Failed to deliver verification email: ${emailResult.message || 'SMTP error'}. Check your Gmail configuration.`,
      });
    }

    return res.status(200).json({
      success: true,
      message: 'If an active account exists with that institutional email, a 6-digit verification code has been dispatched.',
    });
  } catch (error) {
    console.error('[ForgotPassword Controller Error]', error);
    return res.status(500).json({
      success: false,
      message: 'An error occurred while processing the password reset request.',
    });
  }
};

/**
 * @desc    Verify 6-digit OTP and issue a short-lived single-use reset authorization token
 * @route   POST /api/auth/verify-otp
 * @access  Public (Rate-limited)
 */
const verifyOtp = async (req, res) => {
  try {
    const { email, otp } = req.body;

    if (!email || !otp) {
      return res.status(400).json({
        success: false,
        message: 'Email address and 6-digit verification code are required.',
      });
    }

    const cleanEmail = email.trim().toLowerCase();
    const cleanOtp = String(otp).trim();

    if (cleanOtp.length !== 6 || !/^\d{6}$/.test(cleanOtp)) {
      return res.status(400).json({
        success: false,
        message: 'Verification code must be exactly 6 digits.',
      });
    }

    // Find the latest active OTP record
    const otpRecord = await OTPRecord.findOne({
      email: cleanEmail,
      usedAt: null,
    }).sort({ createdAt: -1 });

    if (!otpRecord) {
      return res.status(400).json({
        success: false,
        message: 'No active verification code found for this email. Please request a new code.',
      });
    }

    // Check if attempts are exhausted (max 5)
    if (otpRecord.attempts >= 5) {
      return res.status(400).json({
        success: false,
        message: 'Maximum verification attempts (5/5) exceeded. Please request a fresh code.',
      });
    }

    // Check if expired (5 minutes)
    if (new Date() > new Date(otpRecord.expiresAt)) {
      return res.status(400).json({
        success: false,
        message: 'The verification code has expired (validity is 5 minutes). Please request a new code.',
      });
    }

    // Increment attempts count in database
    otpRecord.attempts += 1;
    await otpRecord.save();

    // Verify OTP using bcrypt
    const isOtpValid = await bcrypt.compare(cleanOtp, otpRecord.otpHash);

    if (!isOtpValid) {
      const remainingAttempts = 5 - otpRecord.attempts;
      return res.status(400).json({
        success: false,
        message: `Incorrect verification code. ${remainingAttempts} attempt(s) remaining.`,
      });
    }

    // Mark OTP as used
    otpRecord.usedAt = new Date();

    // Generate single-use, 10-minute reset authorization token
    const { rawToken, hashedToken } = generateResetAuthorization();
    otpRecord.resetTokenHash = hashedToken;
    otpRecord.resetTokenExpiresAt = new Date(Date.now() + 10 * 60 * 1000);
    otpRecord.resetTokenUsedAt = null;
    await otpRecord.save();

    return res.status(200).json({
      success: true,
      message: 'Verification code validated successfully.',
      resetToken: rawToken, // Client receives raw token; database stores SHA-256 hash
    });
  } catch (error) {
    console.error('[VerifyOtp Controller Error]', error);
    return res.status(500).json({
      success: false,
      message: 'An error occurred during verification.',
    });
  }
};

/**
 * @desc    Reset password using single-use reset authorization token
 * @route   POST /api/auth/reset-password
 * @access  Public
 */
const resetPassword = async (req, res) => {
  try {
    const { email, resetToken, newPassword, confirmPassword } = req.body;

    if (!email || !resetToken || !newPassword || !confirmPassword) {
      return res.status(400).json({
        success: false,
        message: 'All fields are required to reset password.',
      });
    }

    const cleanEmail = email.trim().toLowerCase();

    if (newPassword !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: 'Passwords do not match.',
      });
    }

    if (!validatePasswordRules(newPassword)) {
      return res.status(400).json({
        success: false,
        message: 'Password must have at least 8 characters, including uppercase, lowercase, number, and special character.',
      });
    }

    // Hash the provided resetToken with SHA-256 to look up in DB
    const hashedToken = hashResetToken(resetToken);

    // Find the OTPRecord with matching token hash that has not been used
    const otpRecord = await OTPRecord.findOne({
      email: cleanEmail,
      resetTokenHash: hashedToken,
      resetTokenUsedAt: null,
    });

    if (!otpRecord) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or already used password reset authorization. Please request a new code.',
      });
    }

    // Verify reset token expiration (10 minutes)
    if (new Date() > new Date(otpRecord.resetTokenExpiresAt)) {
      return res.status(400).json({
        success: false,
        message: 'Password reset authorization has expired. Please restart the forgot-password flow.',
      });
    }

    // Mark reset authorization as used immediately (single-use)
    otpRecord.resetTokenUsedAt = new Date();
    await otpRecord.save();

    // Fetch user
    const user = await User.findById(otpRecord.userId);
    if (!user) {
      return res.status(400).json({
        success: false,
        message: 'Account not found.',
      });
    }

    // Hash new password
    const salt = await bcrypt.genSalt(12);
    const newHash = await bcrypt.hash(newPassword, salt);

    user.passwordHash = newHash;
    user.mustChangePassword = false;
    user.passwordChangedAt = new Date();
    user.tokenVersion += 1; // Invalidate older sessions
    await user.save();

    // Invalidate all outstanding OTP records and authorizations for this user
    await OTPRecord.deleteMany({ userId: user._id });

    // Clear any active auth cookie
    clearAuthCookie(res);

    return res.status(200).json({
      success: true,
      message: 'Your password has been successfully reset. Please sign in with your new credentials.',
    });
  } catch (error) {
    console.error('[ResetPassword Controller Error]', error);
    return res.status(500).json({
      success: false,
      message: 'An error occurred while resetting your password.',
    });
  }
};

module.exports = {
  login,
  logout,
  getMe,
  changePassword,
  forgotPassword,
  verifyOtp,
  resetPassword,
};
