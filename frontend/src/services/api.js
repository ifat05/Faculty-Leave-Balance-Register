/**
 * Unified API Client for Faculty Leave Balance Register
 * Uses credentials: 'include' for secure HTTP-only cookie session handling
 */

const resolveApiBaseUrl = () => {
  if (import.meta.env.VITE_API_URL) {
    return import.meta.env.VITE_API_URL.replace(/\/+$/, '');
  }
  // If deployed on Render or any non-localhost host without explicit env var, route to production backend
  if (typeof window !== 'undefined' && window.location.hostname.includes('onrender.com')) {
    return 'https://faculty-leave-backend.onrender.com/api';
  }
  return 'http://localhost:5000/api';
};

const API_BASE_URL = resolveApiBaseUrl();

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
 * System Health Check
 */
export const checkHealth = async () => {
  return request('/health', { method: 'GET' });
};

/**
 * Authentication Endpoints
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

// Principal-authorized faculty user creation
export const createUserApi = async (userData) => {
  return request('/users', {
    method: 'POST',
    body: JSON.stringify(userData),
  });
};

/**
 * Faculty Management & Profile APIs
 */

// Get faculty directory (Principal: all; HOD: departmental)
export const getUsersApi = async (params = {}) => {
  const query = new URLSearchParams();
  if (params.search) query.append('search', params.search);
  if (params.department) query.append('department', params.department);
  if (params.status) query.append('status', params.status);
  if (params.page) query.append('page', params.page);
  if (params.limit) query.append('limit', params.limit);
  const queryString = query.toString() ? `?${query.toString()}` : '';
  return request(`/users${queryString}`, { method: 'GET' });
};

// Get single faculty profile
export const getUserByIdApi = async (id) => {
  return request(`/users/${id}`, { method: 'GET' });
};

// Update faculty information (Principal only)
export const updateUserApi = async (id, userData) => {
  return request(`/users/${id}`, {
    method: 'PUT',
    body: JSON.stringify(userData),
  });
};

// Toggle faculty active/inactive status (Principal only)
export const toggleUserStatusApi = async (id, isActive) => {
  return request(`/users/${id}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ isActive }),
  });
};

/**
 * Leave Policy & Category APIs
 */

// Get active institutional leave policy
export const getLeavePolicyApi = async (year) => {
  const query = year ? `?year=${year}` : '';
  return request(`/leave-policy${query}`, { method: 'GET' });
};

// Update or configure leave policy (Principal only)
export const updateLeavePolicyApi = async (policyData) => {
  return request('/leave-policy', {
    method: 'PUT',
    body: JSON.stringify(policyData),
  });
};

/**
 * Leave Balance APIs
 */

// Get all faculty balances (Principal only)
export const getAllLeaveBalancesApi = async (params = {}) => {
  const query = new URLSearchParams();
  if (params.year) query.append('year', params.year);
  if (params.department) query.append('department', params.department);
  if (params.search) query.append('search', params.search);
  if (params.page) query.append('page', params.page);
  if (params.limit) query.append('limit', params.limit);
  const queryString = query.toString() ? `?${query.toString()}` : '';
  return request(`/leave-balances${queryString}`, { method: 'GET' });
};

// Get departmental faculty balances (HOD only)
export const getDepartmentLeaveBalancesApi = async (params = {}) => {
  const query = new URLSearchParams();
  if (params.year) query.append('year', params.year);
  if (params.search) query.append('search', params.search);
  const queryString = query.toString() ? `?${query.toString()}` : '';
  return request(`/leave-balances/department${queryString}`, { method: 'GET' });
};

// Get personal leave balance (Faculty & Authenticated Users)
export const getMyLeaveBalanceApi = async (year) => {
  const query = year ? `?year=${year}` : '';
  return request(`/leave-balances/my-balance${query}`, { method: 'GET' });
};

// Initialize annual leave balances (Principal only)
export const annualInitializeBalancesApi = async (year) => {
  return request('/leave-balances/annual-initialize', {
    method: 'POST',
    body: JSON.stringify({ year }),
  });
};

// Backward-compatibility alias
export const syncLeaveBalancesApi = annualInitializeBalancesApi;

// Principal-authorized resolution of pending balance
export const resolvePendingBalanceApi = async (balanceId, resolutionData = {}) => {
  return request(`/leave-balances/${balanceId}/resolve-pending`, {
    method: 'POST',
    body: JSON.stringify(resolutionData),
  });
};

/**
 * Leave Application & Workflow APIs
 */

// Submit a new leave application (Faculty)
export const createLeaveApplicationApi = async (applicationData) => {
  return request('/leave-applications', {
    method: 'POST',
    body: JSON.stringify(applicationData),
  });
};

// Get personal leave applications (Faculty)
export const getMyLeaveApplicationsApi = async (params = {}) => {
  const query = new URLSearchParams();
  if (params.status) query.append('status', params.status);
  if (params.year) query.append('year', params.year);
  if (params.page) query.append('page', params.page);
  if (params.limit) query.append('limit', params.limit);
  const queryString = query.toString() ? `?${query.toString()}` : '';
  return request(`/leave-applications/my${queryString}`, { method: 'GET' });
};

// Get personal workload adjustments (Faculty)
export const getMyWorkAdjustmentsApi = async (year) => {
  const query = year ? `?year=${year}` : '';
  return request(`/leave-applications/adjustments${query}`, { method: 'GET' });
};

// Get pending applications for HOD review (HOD)
export const getPendingHodApplicationsApi = async (params = {}) => {
  const query = new URLSearchParams();
  if (params.page) query.append('page', params.page);
  if (params.limit) query.append('limit', params.limit);
  const queryString = query.toString() ? `?${query.toString()}` : '';
  return request(`/leave-applications/pending-hod${queryString}`, { method: 'GET' });
};

// Get all departmental applications (HOD)
export const getDepartmentApplicationsApi = async (params = {}) => {
  const query = new URLSearchParams();
  if (params.status) query.append('status', params.status);
  if (params.year) query.append('year', params.year);
  if (params.page) query.append('page', params.page);
  if (params.limit) query.append('limit', params.limit);
  const queryString = query.toString() ? `?${query.toString()}` : '';
  return request(`/leave-applications/department${queryString}`, { method: 'GET' });
};

// Review application by HOD (RECOMMENDED / REJECTED)
export const hodReviewApplicationApi = async (applicationId, reviewData) => {
  return request(`/leave-applications/${applicationId}/hod-review`, {
    method: 'POST',
    body: JSON.stringify(reviewData),
  });
};

// Get pending applications for Principal review (Principal)
export const getPendingPrincipalApplicationsApi = async (params = {}) => {
  const query = new URLSearchParams();
  if (params.page) query.append('page', params.page);
  if (params.limit) query.append('limit', params.limit);
  const queryString = query.toString() ? `?${query.toString()}` : '';
  return request(`/leave-applications/pending-principal${queryString}`, { method: 'GET' });
};

// Get all college-wide applications (Principal)
export const getAllApplicationsApi = async (params = {}) => {
  const query = new URLSearchParams();
  if (params.department) query.append('department', params.department);
  if (params.status) query.append('status', params.status);
  if (params.year) query.append('year', params.year);
  if (params.staffId) query.append('staffId', params.staffId);
  if (params.page) query.append('page', params.page);
  if (params.limit) query.append('limit', params.limit);
  const queryString = query.toString() ? `?${query.toString()}` : '';
  return request(`/leave-applications/all${queryString}`, { method: 'GET' });
};

// Final review by Principal (APPROVED / REJECTED)
export const principalReviewApplicationApi = async (applicationId, reviewData) => {
  return request(`/leave-applications/${applicationId}/principal-review`, {
    method: 'POST',
    body: JSON.stringify(reviewData),
  });
};

// Get single application details by ID
export const getLeaveApplicationByIdApi = async (applicationId) => {
  return request(`/leave-applications/${applicationId}`, { method: 'GET' });
};

/**
 * Unapplied Leave Detection & Absence Reminder Endpoints
 */

// Record a new faculty absence (HOD, Principal)
export const recordAbsenceApi = async (absenceData) => {
  return request('/absences', {
    method: 'POST',
    body: JSON.stringify(absenceData),
  });
};

// Get personal absences for authenticated faculty member (Faculty)
export const getMyAbsencesApi = async (params = {}) => {
  const query = new URLSearchParams();
  if (params.status) query.append('status', params.status);
  if (params.page) query.append('page', params.page);
  if (params.limit) query.append('limit', params.limit);
  const queryString = query.toString() ? `?${query.toString()}` : '';
  return request(`/absences/my${queryString}`, { method: 'GET' });
};

// Get department absences (HOD)
export const getDepartmentAbsencesApi = async (params = {}) => {
  const query = new URLSearchParams();
  if (params.status) query.append('status', params.status);
  if (params.deliveryIssue) query.append('deliveryIssue', params.deliveryIssue);
  if (params.page) query.append('page', params.page);
  if (params.limit) query.append('limit', params.limit);
  const queryString = query.toString() ? `?${query.toString()}` : '';
  return request(`/absences/department${queryString}`, { method: 'GET' });
};

// Get all college-wide absences (Principal)
export const getAllAbsencesApi = async (params = {}) => {
  const query = new URLSearchParams();
  if (params.department) query.append('department', params.department);
  if (params.status) query.append('status', params.status);
  if (params.deliveryIssue) query.append('deliveryIssue', params.deliveryIssue);
  if (params.page) query.append('page', params.page);
  if (params.limit) query.append('limit', params.limit);
  const queryString = query.toString() ? `?${query.toString()}` : '';
  return request(`/absences/all${queryString}`, { method: 'GET' });
};

// Get pending/unapplied absences (HOD, Principal)
export const getPendingAbsencesApi = async (params = {}) => {
  const query = new URLSearchParams();
  if (params.page) query.append('page', params.page);
  if (params.limit) query.append('limit', params.limit);
  const queryString = query.toString() ? `?${query.toString()}` : '';
  return request(`/absences/pending${queryString}`, { method: 'GET' });
};

// Get single absence by ID (Faculty, HOD, Principal)
export const getAbsenceByIdApi = async (id) => {
  return request(`/absences/${id}`, { method: 'GET' });
};

// Get reminder delivery history for an absence (Faculty, HOD, Principal)
export const getAbsenceRemindersApi = async (id) => {
  return request(`/absences/${id}/reminders`, { method: 'GET' });
};

// Get audit history for an absence (Principal)
export const getAbsenceAuditHistoryApi = async (id) => {
  return request(`/absences/${id}/audit-history`, { method: 'GET' });
};

// Check for matching leave application on-demand (HOD, Principal)
export const checkAbsenceApplicationApi = async (id) => {
  return request(`/absences/${id}/check-application`, { method: 'POST' });
};

// Run manual reconciliation sweep across unapplied absences (Principal)
export const reconcileAbsencesApi = async () => {
  return request('/absences/reconcile', { method: 'POST' });
};

// Principal absence correction with mandatory reason (Principal)
export const correctAbsenceApi = async (id, correctionData) => {
  return request(`/absences/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(correctionData),
  });
};

