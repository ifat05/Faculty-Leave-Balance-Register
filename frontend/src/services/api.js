/**
 * Unified API Client for Faculty Leave Balance Register
 * Uses credentials: 'include' for secure HTTP-only cookie session handling
 */

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

/**
 * Generic fetch wrapper handling JSON responses, errors, and HTTP-only cookies
 */
const request = async (endpoint, options = {}) => {
  const url = `${API_BASE_URL}${endpoint}`;
  const defaultHeaders = {
    'Content-Type': 'application/json',
  };

  const config = {
    ...options,
    headers: {
      ...defaultHeaders,
      ...options.headers,
    },
    credentials: 'include', // Essential: sends and receives HTTP-only cookies across requests
  };

  try {
    const res = await fetch(url, config);
    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      return {
        success: false,
        status: res.status,
        message: data.message || `Request failed with status ${res.status}`,
        error: data.error || null,
        remainingCooldown: data.remainingCooldown || null,
      };
    }

    return {
      success: true,
      status: res.status,
      ...data,
    };
  } catch (error) {
    return {
      success: false,
      message: error.message || 'Unable to connect to the backend server. Please verify the server is running.',
    };
  }
};

/**
 * Phase 0 Health Check
 */
export const checkHealth = async () => {
  return request('/health', { method: 'GET' });
};

/**
 * Phase 2 Authentication Endpoints
 */

// Login user and establish HTTP-only cookie session
export const loginApi = async (credentials) => {
  return request('/auth/login', {
    method: 'POST',
    body: JSON.stringify(credentials),
  });
};

// Logout user and clear HTTP-only session cookie
export const logoutApi = async () => {
  return request('/auth/logout', {
    method: 'POST',
  });
};

// Retrieve current authenticated session user
export const getMeApi = async () => {
  return request('/auth/me', {
    method: 'GET',
  });
};

// First login or authenticated password change
export const changePasswordApi = async (passwordData) => {
  return request('/auth/change-password', {
    method: 'POST',
    body: JSON.stringify(passwordData),
  });
};

// Request 6-digit OTP dispatched to registered email
export const forgotPasswordApi = async (email) => {
  return request('/auth/forgot-password', {
    method: 'POST',
    body: JSON.stringify({ email }),
  });
};

// Verify 6-digit OTP and obtain short-lived reset authorization token
export const verifyOtpApi = async (email, otp) => {
  return request('/auth/verify-otp', {
    method: 'POST',
    body: JSON.stringify({ email, otp }),
  });
};

// Reset password using single-use reset authorization token
export const resetPasswordApi = async (resetData) => {
  return request('/auth/reset-password', {
    method: 'POST',
    body: JSON.stringify(resetData),
  });
};

// Admin user creation
export const createUserApi = async (userData) => {
  return request('/users', {
    method: 'POST',
    body: JSON.stringify(userData),
  });
};
