/**
 * Validation utilities for Faculty Leave Balance Register
 */

/**
 * Validates standard email address format
 */
export const validateEmail = (email) => {
  if (!email || typeof email !== 'string') return false;
  const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  return emailRegex.test(email.trim());
};

/**
 * Evaluates password strength and requirements
 * - Minimum 8 characters
 * - Uppercase letter
 * - Lowercase letter
 * - Number
 * - Special character
 */
export const evaluatePassword = (password) => {
  const pwd = password || '';
  const checks = {
    minLength: pwd.length >= 8,
    hasUpper: /[A-Z]/.test(pwd),
    hasLower: /[a-z]/.test(pwd),
    hasNumber: /[0-9]/.test(pwd),
    hasSpecial: /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(pwd),
  };

  const passedCount = Object.values(checks).filter(Boolean).length;

  let score = 0;
  let label = 'Very Weak';
  let color = 'error';

  if (!pwd) {
    score = 0;
    label = 'Not entered';
  } else if (passedCount <= 2) {
    score = 1;
    label = 'Weak';
    color = 'error';
  } else if (passedCount === 3 || passedCount === 4) {
    score = 2;
    label = 'Moderate';
    color = 'warning';
  } else if (passedCount === 5) {
    score = 3;
    label = 'Strong';
    color = 'success';
  }

  return {
    checks,
    isValid: checks.minLength && checks.hasUpper && checks.hasLower && (checks.hasNumber || checks.hasSpecial),
    score,
    label,
    color,
    percentage: Math.min(100, Math.round((passedCount / 5) * 100)),
  };
};

/**
 * Generates a cryptographically secure temporary password using window.crypto.getRandomValues
 */
export const generateSecureTemporaryPassword = (length = 12) => {
  const charset = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%&*';
  const array = new Uint32Array(length);
  window.crypto.getRandomValues(array);
  
  let password = 'FLR-';
  for (let i = 0; i < length; i++) {
    password += charset[array[i] % charset.length];
  }
  return password;
};

/**
 * Validates Employee ID format and uniqueness
 */
export const validateEmployeeId = (empId, existingList = []) => {
  if (!empId || !empId.trim()) {
    return { valid: false, error: 'Employee ID is required' };
  }
  const cleanId = empId.trim().toUpperCase();
  if (cleanId.length < 3) {
    return { valid: false, error: 'Employee ID must be at least 3 characters' };
  }
  const isDuplicate = existingList.some(
    (item) => item.toUpperCase() === cleanId
  );
  if (isDuplicate) {
    return { valid: false, error: `Employee ID ${cleanId} already exists in the records` };
  }
  return { valid: true, cleanId };
};
