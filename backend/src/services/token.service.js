const jwt = require('jsonwebtoken');
const crypto = require('crypto');

const getCookieName = () => process.env.COOKIE_NAME || 'flr_token';
const getJwtSecret = () => process.env.JWT_SECRET || 'dev_jwt_secret_faculty_leave_balance_register_2026';
const getJwtExpiresIn = () => process.env.JWT_EXPIRES_IN || '1d';

/**
 * Generate a signed JWT containing user ID, role, and tokenVersion
 */
const generateToken = (user) => {
  return jwt.sign(
    {
      id: user._id.toString(),
      role: user.role,
      tokenVersion: user.tokenVersion,
    },
    getJwtSecret(),
    {
      expiresIn: getJwtExpiresIn(),
    }
  );
};

const isProductionEnvironment = () => {
  return process.env.NODE_ENV === 'production' || process.env.RENDER === 'true';
};

/**
 * Set HTTP-only authentication cookie on Express response
 */
const setAuthCookie = (res, token) => {
  const isProduction = isProductionEnvironment();

  res.cookie(getCookieName(), token, {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? 'none' : 'lax',
    maxAge: 24 * 60 * 60 * 1000, // 1 day
    path: '/',
  });
};

/**
 * Clear authentication cookie upon logout
 */
const clearAuthCookie = (res) => {
  const isProduction = isProductionEnvironment();

  res.clearCookie(getCookieName(), {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? 'none' : 'lax',
    path: '/',
  });
};

/**
 * Generate a cryptographically random, single-use password reset authorization token
 * Returns both the plaintext token (sent to client) and its SHA-256 hash (stored in database)
 */
const generateResetAuthorization = () => {
  const rawToken = crypto.randomBytes(32).toString('hex');
  const hashedToken = crypto.createHash('sha256').update(rawToken).digest('hex');
  return { rawToken, hashedToken };
};

/**
 * Hash a candidate reset authorization token using SHA-256 for database lookup
 */
const hashResetToken = (rawToken) => {
  if (!rawToken) return null;
  return crypto.createHash('sha256').update(rawToken).digest('hex');
};

module.exports = {
  getCookieName,
  getJwtSecret,
  generateToken,
  setAuthCookie,
  clearAuthCookie,
  generateResetAuthorization,
  hashResetToken,
};
