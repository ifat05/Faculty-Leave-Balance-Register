import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  KeyRound, 
  Lock, 
  Eye, 
  EyeOff, 
  ShieldAlert, 
  CheckCircle2, 
  AlertCircle, 
  ArrowRight,
  Check,
  X 
} from 'lucide-react';
import AuthLayout from '../layouts/AuthLayout';
import { evaluatePassword } from '../utils/validation';
import { changePasswordApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { getRoleDashboard } from '../components/ProtectedRoute';

export default function ChangePassword() {
  const navigate = useNavigate();
  const { user, refreshUser } = useAuth();

  const [formData, setFormData] = useState({
    temporaryPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  const [showTempPassword, setShowTempPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const pwdEvaluation = evaluatePassword(formData.newPassword);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
    if (serverError) setServerError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const newErrors = {};

    if (!formData.temporaryPassword.trim()) {
      newErrors.temporaryPassword = 'Current temporary/existing password is required';
    }

    if (!formData.newPassword) {
      newErrors.newPassword = 'New password is required';
    } else if (!pwdEvaluation.isValid) {
      newErrors.newPassword = 'New password must satisfy all minimum security rules';
    } else if (formData.newPassword === formData.temporaryPassword) {
      newErrors.newPassword = 'New password cannot be the same as your temporary password';
    }

    if (!formData.confirmPassword) {
      newErrors.confirmPassword = 'Confirm new password is required';
    } else if (formData.newPassword !== formData.confirmPassword) {
      newErrors.confirmPassword = 'New passwords do not match';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setIsSubmitting(true);
    setServerError('');

    try {
      const res = await changePasswordApi({
        currentPassword: formData.temporaryPassword,
        newPassword: formData.newPassword,
        confirmPassword: formData.confirmPassword,
      });

      if (res.success) {
        setIsSuccess(true);
        // Refresh session user in AuthContext so mustChangePassword becomes false
        await refreshUser();
      } else {
        setServerError(res.message || 'Failed to update password. Please check your current password.');
      }
    } catch {
      setServerError('A network error occurred while updating your password.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Change Temporary Password"
      subtitle="First-time login credential setup required by institutional security policy."
    >
      {/* First-login Security Notice Banner */}
      <div className="mb-6 p-4 rounded-xl bg-amber-50/70 border border-amber-200/90 flex items-start gap-3">
        <ShieldAlert className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
        <div className="text-xs text-amber-900 space-y-1">
          <p className="font-semibold">
            First Login Requirement (FR-13)
          </p>
          <p className="text-amber-800">
            You are logging in with a temporary password issued by the Administrator. 
            You must establish a secure permanent password before portal access can be granted.
          </p>
        </div>
      </div>

      {/* Server Error Alert */}
      {serverError && (
        <div className="mb-6 p-3.5 rounded-xl border text-xs flex items-start gap-2.5 bg-rose-50 border-rose-200 text-rose-800 animate-in fade-in duration-150">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <div>
            <span className="font-semibold">Update Error: </span>
            <span>{serverError}</span>
          </div>
        </div>
      )}

      {isSuccess ? (
        /* Success Screen */
        <div className="text-center py-4 space-y-4 animate-in fade-in duration-200">
          <div className="w-14 h-14 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mx-auto border border-emerald-200">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-800">
              Permanent Password Configured
            </h3>
            <p className="text-xs text-slate-500 mt-1.5 max-w-sm mx-auto">
              Your temporary password requirement has been satisfied. 
              Your account is now fully active.
            </p>
          </div>

          <div className="pt-4">
            <button
              onClick={() => navigate(getRoleDashboard(user?.role || 'FACULTY'), { replace: true })}
              className="w-full py-2.5 px-4 rounded-lg bg-primary hover:bg-primary-hover text-white text-sm font-semibold tracking-wide flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer"
            >
              Proceed to My Dashboard
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      ) : (
        /* Form */
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Temporary Password */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Current Temporary Password <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                <KeyRound className="w-4 h-4" />
              </div>
              <input
                type={showTempPassword ? 'text' : 'password'}
                name="temporaryPassword"
                value={formData.temporaryPassword}
                onChange={handleChange}
                placeholder="Enter temporary password provided by Administrator"
                disabled={isSubmitting}
                className={`w-full pl-9 pr-10 py-2.5 text-sm rounded-lg border bg-white focus:outline-none transition-colors ${
                  errors.temporaryPassword
                    ? 'border-error focus:ring-1 focus:ring-error'
                    : 'border-slate-300 focus:border-secondary focus:ring-1 focus:ring-secondary'
                }`}
              />
              <button
                type="button"
                onClick={() => setShowTempPassword(!showTempPassword)}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 cursor-pointer"
                aria-label={showTempPassword ? 'Hide password' : 'Show password'}
              >
                {showTempPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {errors.temporaryPassword && (
              <p className="text-xs text-error mt-1 flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                {errors.temporaryPassword}
              </p>
            )}
          </div>

          {/* New Permanent Password */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              New Permanent Password <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                <Lock className="w-4 h-4" />
              </div>
              <input
                type={showNewPassword ? 'text' : 'password'}
                name="newPassword"
                value={formData.newPassword}
                onChange={handleChange}
                placeholder="Must be different from temporary password"
                disabled={isSubmitting}
                className={`w-full pl-9 pr-10 py-2.5 text-sm rounded-lg border bg-white focus:outline-none transition-colors ${
                  errors.newPassword
                    ? 'border-error focus:ring-1 focus:ring-error'
                    : 'border-slate-300 focus:border-secondary focus:ring-1 focus:ring-secondary'
                }`}
              />
              <button
                type="button"
                onClick={() => setShowNewPassword(!showNewPassword)}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 cursor-pointer"
                aria-label={showNewPassword ? 'Hide password' : 'Show password'}
              >
                {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {errors.newPassword && (
              <p className="text-xs text-error mt-1 flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                {errors.newPassword}
              </p>
            )}
          </div>

          {/* Dynamic Strength Indicator */}
          {formData.newPassword && (
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-500">Password Strength:</span>
                <span className={`font-semibold ${
                  pwdEvaluation.color === 'success' 
                    ? 'text-emerald-600' 
                    : pwdEvaluation.color === 'warning' 
                    ? 'text-amber-600' 
                    : 'text-rose-600'
                }`}>
                  {pwdEvaluation.label}
                </span>
              </div>
              <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all duration-300 ${
                    pwdEvaluation.color === 'success'
                      ? 'bg-emerald-500'
                      : pwdEvaluation.color === 'warning'
                      ? 'bg-amber-500'
                      : 'bg-rose-500'
                  }`}
                  style={{ width: `${pwdEvaluation.percentage}%` }}
                />
              </div>

              {/* Requirement Checklist */}
              <div className="grid grid-cols-2 gap-1.5 pt-1 text-[11px] text-slate-600">
                <div className="flex items-center gap-1.5">
                  {pwdEvaluation.checks.minLength ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <X className="w-3.5 h-3.5 text-slate-400" />
                  )}
                  <span>Min 8 characters</span>
                </div>
                <div className="flex items-center gap-1.5">
                  {pwdEvaluation.checks.hasUpper ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <X className="w-3.5 h-3.5 text-slate-400" />
                  )}
                  <span>Uppercase letter</span>
                </div>
                <div className="flex items-center gap-1.5">
                  {pwdEvaluation.checks.hasLower ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <X className="w-3.5 h-3.5 text-slate-400" />
                  )}
                  <span>Lowercase letter</span>
                </div>
                <div className="flex items-center gap-1.5">
                  {pwdEvaluation.checks.hasNumber && pwdEvaluation.checks.hasSpecial ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <X className="w-3.5 h-3.5 text-slate-400" />
                  )}
                  <span>Number & special char</span>
                </div>
              </div>
            </div>
          )}

          {/* Confirm Password */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Confirm New Permanent Password <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                <Lock className="w-4 h-4" />
              </div>
              <input
                type={showConfirmPassword ? 'text' : 'password'}
                name="confirmPassword"
                value={formData.confirmPassword}
                onChange={handleChange}
                placeholder="Re-enter your new permanent password"
                disabled={isSubmitting}
                className={`w-full pl-9 pr-10 py-2.5 text-sm rounded-lg border bg-white focus:outline-none transition-colors ${
                  errors.confirmPassword
                    ? 'border-error focus:ring-1 focus:ring-error'
                    : 'border-slate-300 focus:border-secondary focus:ring-1 focus:ring-secondary'
                }`}
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 cursor-pointer"
                aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
              >
                {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {errors.confirmPassword && (
              <p className="text-xs text-error mt-1 flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                {errors.confirmPassword}
              </p>
            )}
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full mt-2 py-2.5 px-4 rounded-lg bg-primary hover:bg-primary-hover text-white text-sm font-semibold tracking-wide flex items-center justify-center gap-2 shadow-sm transition-all duration-150 active:scale-99 disabled:opacity-60 cursor-pointer"
          >
            {isSubmitting ? (
              <div className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
            ) : (
              'Save Permanent Password & Access Dashboard'
            )}
          </button>
        </form>
      )}

      {/* Return to Login */}
      {!isSuccess && (
        <div className="mt-6 pt-4 border-t border-slate-100 text-center">
          <Link
            to="/login"
            className="text-xs text-slate-500 hover:text-primary transition-colors font-medium"
          >
            Cancel and Return to Login
          </Link>
        </div>
      )}
    </AuthLayout>
  );
}
