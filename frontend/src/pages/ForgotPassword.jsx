import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, ArrowLeft, Send, AlertCircle, Info, CheckCircle2 } from 'lucide-react';
import AuthLayout from '../layouts/AuthLayout';
import { validateEmail } from '../utils/validation';
import { forgotPasswordApi } from '../services/api';

export default function ForgotPassword() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim()) {
      setError('Please enter your registered institutional email');
      return;
    }
    if (!validateEmail(email)) {
      setError('Please enter a valid college email format');
      return;
    }

    setError('');
    setIsLoading(true);

    try {
      const cleanEmail = email.trim().toLowerCase();
      const res = await forgotPasswordApi(cleanEmail);

      if (res.success) {
        // Navigate to OTP verification page
        navigate('/verify-otp', {
          state: { 
            email: cleanEmail,
            message: res.message,
          },
        });
      } else {
        setError(res.message || 'Failed to dispatch verification code. Please check server configuration.');
      }
    } catch {
      setError('Network communication failed. Please ensure the backend server is running.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Reset Your Password"
      subtitle="Enter your registered institutional email address to receive a real 6-digit verification code (OTP)."
    >
      {/* Error Alert */}
      {error && (
        <div className="mb-6 p-3.5 rounded-xl border text-xs flex items-start gap-2.5 bg-rose-50 border-rose-200 text-rose-800 animate-in fade-in duration-150">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <div>
            <span className="font-semibold">Reset Request Notice: </span>
            <span>{error}</span>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Email Field */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Registered Institutional Email <span className="text-rose-500">*</span>
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
              <Mail className="w-4 h-4" />
            </div>
            <input
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (error) setError('');
              }}
              placeholder="e.g. faculty@college.edu"
              disabled={isLoading}
              className={`w-full pl-9 pr-3 py-2.5 text-sm rounded-lg border bg-white focus:outline-none transition-colors ${
                error
                  ? 'border-error focus:ring-1 focus:ring-error'
                  : 'border-slate-300 focus:border-secondary focus:ring-1 focus:ring-secondary'
              }`}
            />
          </div>
        </div>

        {/* Real SMTP Delivery Advisory */}
        <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-600 flex items-start gap-2">
          <Info className="w-4 h-4 text-secondary shrink-0 mt-0.5" />
          <p>
            The backend dispatches a real, single-use 6-digit OTP to your registered inbox via Gmail SMTP. 
            The code expires in 5 minutes. If you do not see it in your primary inbox, please check your <strong>Spam</strong> or <strong>Junk</strong> folder.
          </p>
        </div>

        {/* Submit Button */}
        <button
          type="submit"
          disabled={isLoading}
          className="w-full mt-2 py-2.5 px-4 rounded-lg bg-primary hover:bg-primary-hover text-white text-sm font-semibold tracking-wide flex items-center justify-center gap-2 shadow-sm transition-all duration-150 active:scale-99 disabled:opacity-60 cursor-pointer"
        >
          {isLoading ? (
            <div className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
          ) : (
            <>
              <Send className="w-4 h-4" />
              Send Verification Code (OTP)
            </>
          )}
        </button>
      </form>

      {/* Back to Login */}
      <div className="mt-6 pt-4 border-t border-slate-100 text-center">
        <Link
          to="/login"
          className="inline-flex items-center gap-1.5 text-xs text-slate-600 hover:text-primary transition-colors font-medium"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Login
        </Link>
      </div>
    </AuthLayout>
  );
}
