const express = require('express');
const {
  login,
  logout,
  getMe,
  changePassword,
  forgotPassword,
  verifyOtp,
  resetPassword,
} = require('../controllers/auth.controller');
const { protect } = require('../middleware/auth');
const {
  loginLimiter,
  forgotPasswordLimiter,
  otpVerifyLimiter,
} = require('../middleware/rateLimiter');

const router = express.Router();

// Authentication & Session
router.post('/login', loginLimiter, login);
router.post('/logout', logout);
router.get('/me', protect, getMe);

// Password Change (First login or authenticated)
router.post('/change-password', protect, changePassword);

// Password Recovery with Real Email OTP
router.post('/forgot-password', forgotPasswordLimiter, forgotPassword);
router.post('/verify-otp', otpVerifyLimiter, verifyOtp);
router.post('/reset-password', resetPassword);

module.exports = router;
