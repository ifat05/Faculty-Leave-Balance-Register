import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  Mail, 
  Lock, 
  Eye, 
  EyeOff, 
  LogIn, 
  AlertCircle, 
  UserPlus, 
  KeyRound, 
  Sparkles,
  CheckCircle2
} from 'lucide-react';
import AuthLayout from '../layouts/AuthLayout';
import { DEMO_ACCOUNTS } from '../data/demoAccounts';
import { validateEmail } from '../utils/validation';

export default function Login() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    rememberMe: false,
  });
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [demoMessage, setDemoMessage] = useState(null);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
    if (demoMessage) setDemoMessage(null);
  };

  const fillDemoAccount = (account) => {
    setFormData({
      email: account.email,
      password: account.password,
      rememberMe: true,
    });
    setErrors({});
    setDemoMessage({
      type: 'info',
      text: `Loaded demo credentials for ${account.role} (${account.name}).`,
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const newErrors = {};

    if (!formData.email.trim()) {
      newErrors.email = 'Registered institutional email is required';
    } else if (!validateEmail(formData.email)) {
      newErrors.email = 'Please enter a valid college email address';
    }

    if (!formData.password) {
      newErrors.password = 'Password is required';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setIsLoading(true);

    // Demonstration login simulation (Phase 1A frontend demonstration)
    setTimeout(() => {
      setIsLoading(false);
      const matched = DEMO_ACCOUNTS.find(
        (a) => a.email.toLowerCase() === formData.email.trim().toLowerCase()
      );

      if (matched) {
        setDemoMessage({
          type: 'success',
          text: `Demo Verification Successful for ${matched.role} (${matched.name}). In Phase 2, this will redirect to the ${matched.role} Dashboard with real JWT credentials.`,
        });
      } else {
        setDemoMessage({
          type: 'success',
          text: `Demo Form Validated. Entered Email: ${formData.email}. Backend authentication will be connected in Phase 2.`,
        });
      }
    }, 600);
  };

  return (
    <AuthLayout
      title="Welcome Back"
      subtitle="Please enter your institutional credentials to access your portal."
    >
      {/* Demonstration Banner */}
      <div className="mb-6 p-4 rounded-xl bg-slate-50 border border-slate-200">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-secondary flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-secondary" />
            Quick-Fill Demonstration Accounts
          </span>
          <span className="text-[11px] text-slate-400">Phase 1A Frontend Demo</span>
        </div>
        <p className="text-xs text-slate-500 mb-3">
          Click any role below to prefill demo credentials:
        </p>
        <div className="grid grid-cols-2 gap-2">
          {DEMO_ACCOUNTS.map((acc) => (
            <button
              key={acc.roleCode}
              type="button"
              onClick={() => fillDemoAccount(acc)}
              className="text-left p-2.5 rounded-lg border border-slate-200 bg-white hover:border-secondary hover:bg-slate-50/80 transition-all text-xs group cursor-pointer"
            >
              <div className="font-semibold text-slate-700 group-hover:text-primary">
                {acc.role}
              </div>
              <div className="text-[11px] text-slate-400 truncate">
                {acc.email}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Demo Feedback Alert */}
      {demoMessage && (
        <div
          className={`mb-6 p-3.5 rounded-xl border text-xs flex items-start gap-2.5 ${
            demoMessage.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-blue-50 border-blue-200 text-blue-800'
          }`}
        >
          {demoMessage.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
          )}
          <span>{demoMessage.text}</span>
        </div>
      )}

      {/* Login Form */}
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Email Field */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Institutional Email Address <span className="text-rose-500">*</span>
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
              placeholder="e.g. faculty@college.edu"
              className={`w-full pl-9 pr-3 py-2.5 text-sm rounded-lg border bg-white focus:outline-none transition-colors ${
                errors.email
                  ? 'border-error focus:ring-1 focus:ring-error'
                  : 'border-slate-300 focus:border-secondary focus:ring-1 focus:ring-secondary'
              }`}
            />
          </div>
          {errors.email && (
            <p className="text-xs text-error mt-1 flex items-center gap-1">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              {errors.email}
            </p>
          )}
        </div>

        {/* Password Field */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="block text-xs font-semibold text-slate-700">
              Password <span className="text-rose-500">*</span>
            </label>
            <Link
              to="/forgot-password"
              className="text-xs text-secondary hover:text-primary transition-colors font-medium"
            >
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
              <Lock className="w-4 h-4" />
            </div>
            <input
              type={showPassword ? 'text' : 'password'}
              name="password"
              value={formData.password}
              onChange={handleChange}
              placeholder="Enter your portal password"
              className={`w-full pl-9 pr-10 py-2.5 text-sm rounded-lg border bg-white focus:outline-none transition-colors ${
                errors.password
                  ? 'border-error focus:ring-1 focus:ring-error'
                  : 'border-slate-300 focus:border-secondary focus:ring-1 focus:ring-secondary'
              }`}
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          {errors.password && (
            <p className="text-xs text-error mt-1 flex items-center gap-1">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              {errors.password}
            </p>
          )}
        </div>

        {/* Remember Me */}
        <div className="flex items-center justify-between pt-1">
          <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-600">
            <input
              type="checkbox"
              name="rememberMe"
              checked={formData.rememberMe}
              onChange={handleChange}
              className="w-4 h-4 rounded text-primary border-slate-300 focus:ring-secondary"
            />
            Remember me on this institutional device
          </label>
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
              <LogIn className="w-4 h-4" />
              Sign In to Portal
            </>
          )}
        </button>
      </form>

      {/* Administrative Links & First Login Notice */}
      <div className="mt-8 pt-6 border-t border-slate-100 space-y-3 text-center text-xs">
        <div>
          <Link
            to="/change-password"
            className="inline-flex items-center gap-1.5 text-slate-600 hover:text-primary font-medium transition-colors"
          >
            <KeyRound className="w-3.5 h-3.5 text-secondary" />
            First login with a temporary password? Click here
          </Link>
        </div>
        <div className="pt-2 border-t border-slate-50">
          <span className="text-slate-400">System Administrator access: </span>
          <Link
            to="/create-account"
            className="inline-flex items-center gap-1 text-secondary hover:text-primary font-semibold transition-colors ml-1"
          >
            <UserPlus className="w-3.5 h-3.5" />
            Register Faculty Account
          </Link>
        </div>
      </div>
    </AuthLayout>
  );
}
