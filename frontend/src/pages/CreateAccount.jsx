import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { 
  ShieldAlert, 
  User, 
  Mail, 
  BadgeCheck, 
  Building2, 
  Briefcase, 
  Shield, 
  ArrowLeft, 
  Key, 
  CheckCircle2, 
  Copy, 
  AlertCircle 
} from 'lucide-react';
import AuthLayout from '../layouts/AuthLayout';
import { 
  DEPARTMENTS, 
  DESIGNATIONS, 
  ROLES, 
  EXISTING_EMPLOYEE_IDS 
} from '../data/demoAccounts';
import { 
  validateEmail, 
  validateEmployeeId, 
  generateSecureTemporaryPassword 
} from '../utils/validation';

export default function CreateAccount() {
  const [formData, setFormData] = useState({
    fullName: '',
    employeeId: '',
    email: '',
    department: DEPARTMENTS[0],
    designation: DESIGNATIONS[2], // Assistant Professor
    role: 'FACULTY',
    accountStatus: 'ACTIVE',
  });

  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [createdModal, setCreatedModal] = useState(null);
  const [copied, setCopied] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const newErrors = {};

    if (!formData.fullName.trim()) {
      newErrors.fullName = 'Full name is required';
    }

    const empCheck = validateEmployeeId(formData.employeeId, EXISTING_EMPLOYEE_IDS);
    if (!empCheck.valid) {
      newErrors.employeeId = empCheck.error;
    }

    if (!formData.email.trim()) {
      newErrors.email = 'Institutional email is required';
    } else if (!validateEmail(formData.email)) {
      newErrors.email = 'Please provide a valid college email format';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setIsSubmitting(true);

    setTimeout(() => {
      setIsSubmitting(false);
      // Cryptographically secure temporary password generated using window.crypto.getRandomValues()
      const tempPassword = generateSecureTemporaryPassword(10);
      setCreatedModal({
        ...formData,
        tempPassword,
      });
    }, 700);
  };

  const copyToClipboard = () => {
    if (createdModal?.tempPassword) {
      navigator.clipboard.writeText(createdModal.tempPassword);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <AuthLayout
      title="Register Faculty Account"
      subtitle="Administrative portal for registering new faculty and institutional staff."
    >
      {/* Strict Administrative Notice */}
      <div className="mb-6 p-4 rounded-xl bg-amber-50/70 border border-amber-200/90 flex items-start gap-3">
        <ShieldAlert className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
        <div className="text-xs text-amber-800 space-y-1">
          <p className="font-semibold text-amber-900">
            Authorized Administrative Interface
          </p>
          <p>
            Public faculty self-registration is strictly disallowed by college policy. 
            Accounts must be provisioned by the Administrator. Full RBAC enforcement will be integrated with the backend in Phase 2.
          </p>
        </div>
      </div>

      {/* Account Creation Form */}
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Full Name */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Faculty / Staff Full Name <span className="text-rose-500">*</span>
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
              <User className="w-4 h-4" />
            </div>
            <input
              type="text"
              name="fullName"
              value={formData.fullName}
              onChange={handleChange}
              placeholder="e.g. Dr. Arthur Pendelton"
              className={`w-full pl-9 pr-3 py-2 text-sm rounded-lg border bg-white focus:outline-none transition-colors ${
                errors.fullName
                  ? 'border-error focus:ring-1 focus:ring-error'
                  : 'border-slate-300 focus:border-secondary focus:ring-1 focus:ring-secondary'
              }`}
            />
          </div>
          {errors.fullName && (
            <p className="text-xs text-error mt-1 flex items-center gap-1">
              <AlertCircle className="w-3.5 h-3.5" />
              {errors.fullName}
            </p>
          )}
        </div>

        {/* Employee ID & Email Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Employee ID */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Employee ID <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                <BadgeCheck className="w-4 h-4" />
              </div>
              <input
                type="text"
                name="employeeId"
                value={formData.employeeId}
                onChange={handleChange}
                placeholder="e.g. EMP-2045"
                className={`w-full pl-9 pr-3 py-2 text-sm rounded-lg border bg-white focus:outline-none uppercase transition-colors ${
                  errors.employeeId
                    ? 'border-error focus:ring-1 focus:ring-error'
                    : 'border-slate-300 focus:border-secondary focus:ring-1 focus:ring-secondary'
                }`}
              />
            </div>
            {errors.employeeId ? (
              <p className="text-xs text-error mt-1 flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5" />
                {errors.employeeId}
              </p>
            ) : (
              <p className="text-[11px] text-slate-400 mt-1">
                Taken demo IDs: EMP-1001 to EMP-1004
              </p>
            )}
          </div>

          {/* Email Address */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Institutional Email <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                <Mail className="w-4 h-4" />
              </div>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="e.g. a.pendelton@college.edu"
                className={`w-full pl-9 pr-3 py-2 text-sm rounded-lg border bg-white focus:outline-none transition-colors ${
                  errors.email
                    ? 'border-error focus:ring-1 focus:ring-error'
                    : 'border-slate-300 focus:border-secondary focus:ring-1 focus:ring-secondary'
                }`}
              />
            </div>
            {errors.email && (
              <p className="text-xs text-error mt-1 flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5" />
                {errors.email}
              </p>
            )}
          </div>
        </div>

        {/* Department & Designation Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Department */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Department <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                <Building2 className="w-4 h-4" />
              </div>
              <select
                name="department"
                value={formData.department}
                onChange={handleChange}
                className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-300 bg-white focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary"
              >
                {DEPARTMENTS.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Designation */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Designation <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                <Briefcase className="w-4 h-4" />
              </div>
              <select
                name="designation"
                value={formData.designation}
                onChange={handleChange}
                className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-300 bg-white focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary"
              >
                {DESIGNATIONS.map((desig) => (
                  <option key={desig} value={desig}>
                    {desig}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Role & Status Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Role */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Assigned Role <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                <Shield className="w-4 h-4" />
              </div>
              <select
                name="role"
                value={formData.role}
                onChange={handleChange}
                className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-300 bg-white focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary"
              >
                {ROLES.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.label} ({r.value})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Account Status */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Account Status
            </label>
            <select
              name="accountStatus"
              value={formData.accountStatus}
              onChange={handleChange}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary"
            >
              <option value="ACTIVE">Active (Can Log In)</option>
              <option value="INACTIVE">Inactive (Suspended)</option>
            </select>
          </div>
        </div>

        {/* Security Notice on Temporary Passwords */}
        <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-600 flex items-start gap-2">
          <Key className="w-4 h-4 text-secondary shrink-0 mt-0.5" />
          <p>
            Upon account provisioning, the system will generate a cryptographically secure 
            temporary password. The faculty member must change this password during their first login.
          </p>
        </div>

        {/* Submit Button */}
        <div className="pt-2">
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-2.5 px-4 rounded-lg bg-primary hover:bg-primary-hover text-white text-sm font-semibold tracking-wide flex items-center justify-center gap-2 shadow-sm transition-all duration-150 active:scale-99 disabled:opacity-60 cursor-pointer"
          >
            {isSubmitting ? (
              <div className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
            ) : (
              'Create Faculty Account & Issue Temporary Password'
            )}
          </button>
        </div>
      </form>

      {/* Back to Login */}
      <div className="mt-6 pt-4 border-t border-slate-100 text-center">
        <Link
          to="/login"
          className="inline-flex items-center gap-1.5 text-xs text-slate-600 hover:text-primary transition-colors font-medium"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Return to Portal Login
        </Link>
      </div>

      {/* Success Confirmation Modal */}
      {createdModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-slate-200 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center gap-3 text-emerald-600 mb-4">
              <div className="p-2.5 bg-emerald-50 rounded-xl">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-800">
                  Account Successfully Provisioned
                </h3>
                <span className="text-xs text-emerald-700 font-medium">
                  Frontend Demonstration Flow
                </span>
              </div>
            </div>

            <div className="space-y-3 text-xs bg-slate-50 p-4 rounded-xl border border-slate-200 text-slate-700 mb-4">
              <div className="flex justify-between py-1 border-b border-slate-200/60">
                <span className="text-slate-400">Faculty Name:</span>
                <span className="font-semibold text-slate-800">{createdModal.fullName}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-200/60">
                <span className="text-slate-400">Employee ID:</span>
                <span className="font-semibold text-slate-800">{createdModal.employeeId}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-200/60">
                <span className="text-slate-400">Official Email:</span>
                <span className="font-semibold text-slate-800">{createdModal.email}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-200/60">
                <span className="text-slate-400">Department:</span>
                <span className="font-medium text-slate-700">{createdModal.department}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-200/60">
                <span className="text-slate-400">Role Assigned:</span>
                <span className="font-bold text-primary">{createdModal.role}</span>
              </div>

              {/* Temporary Password Box */}
              <div className="pt-2">
                <span className="text-slate-500 font-medium block mb-1">
                  Generated Temporary Password:
                </span>
                <div className="flex items-center justify-between bg-white px-3 py-2 rounded-lg border border-secondary/30">
                  <code className="text-sm font-mono font-bold text-primary tracking-wider">
                    {createdModal.tempPassword}
                  </code>
                  <button
                    type="button"
                    onClick={copyToClipboard}
                    className="flex items-center gap-1 text-[11px] text-secondary hover:text-primary font-medium px-2 py-1 rounded bg-slate-50 hover:bg-slate-100 transition-colors cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    {copied ? 'Copied!' : 'Copy'}
                  </button>
                </div>
              </div>
            </div>

            <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg text-xs text-blue-800 mb-6 flex items-start gap-2">
              <Key className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
              <p>
                <strong>Security Requirement:</strong> The user will be prompted to change 
                this temporary password at <code className="bg-blue-100 px-1 py-0.5 rounded">/change-password</code> immediately upon first login.
              </p>
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setCreatedModal(null)}
                className="flex-1 py-2 px-3 text-xs font-semibold rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                Create Another Account
              </button>
              <Link
                to="/login"
                className="flex-1 py-2 px-3 text-xs font-semibold rounded-lg bg-primary hover:bg-primary-hover text-white text-center transition-colors shadow-xs"
              >
                Return to Login
              </Link>
            </div>
          </div>
        </div>
      )}
    </AuthLayout>
  );
}
