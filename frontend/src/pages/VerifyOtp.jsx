import React, { useState, useEffect, useRef } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import { 
  ShieldCheck, 
  Clock, 
  RotateCcw, 
  ArrowLeft, 
  AlertCircle, 
  CheckCircle2, 
  Mail 
} from 'lucide-react';
import AuthLayout from '../layouts/AuthLayout';
import { verifyOtpApi, forgotPasswordApi } from '../services/api';

export default function VerifyOtp() {
  const location = useLocation();
  const navigate = useNavigate();
  const recipientEmail = location.state?.email || '';

  // 6 digit OTP input state
  const [digits, setDigits] = useState(['', '', '', '', '', '']);
  const inputRefs = useRef([]);

  // 5-minute (300 seconds) OTP expiration timer
  const [timeLeft, setTimeLeft] = useState(300);

  // 60-second Resend Cooldown (enforced both client & backend)
  const [resendCooldown, setResendCooldown] = useState(60);

  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState(location.state?.message || '');
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);

  // Redirect to forgot-password if email is missing
  useEffect(() => {
    if (!recipientEmail) {
      navigate('/forgot-password', { replace: true });
    }
  }, [recipientEmail, navigate]);

  // Countdown timer effect
  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  // Resend cooldown timer effect
  useEffect(() => {
    if (resendCooldown > 0) {
      const cooldownTimer = setTimeout(() => {
        setResendCooldown((prev) => prev - 1);
      }, 1000);
      return () => clearTimeout(cooldownTimer);
    }
  }, [resendCooldown]);

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const handleDigitChange = (index, value) => {
    const cleanVal = value.replace(/[^0-9]/g, '');
    const newDigits = [...digits];

    if (cleanVal.length > 1) {
      // Handle paste
      const pastedDigits = cleanVal.slice(0, 6).split('');
      pastedDigits.forEach((char, i) => {
        if (index + i < 6) newDigits[index + i] = char;
      });
      setDigits(newDigits);
      const nextIndex = Math.min(5, index + pastedDigits.length);
      inputRefs.current[nextIndex]?.focus();
    } else {
      newDigits[index] = cleanVal;
      setDigits(newDigits);
      if (cleanVal && index < 5) {
        inputRefs.current[index + 1]?.focus();
      }
    }

    if (error) setError('');
  };

  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleResend = async () => {
    if (resendCooldown > 0 || isResending) return;

    setIsResending(true);
    setError('');

    try {
      const res = await forgotPasswordApi(recipientEmail);
      if (res.success) {
        setDigits(['', '', '', '', '', '']);
        setTimeLeft(300); // Reset 5 min timer
        setResendCooldown(60); // 60s cooldown enforced
        setSuccessMsg('A fresh verification code has been dispatched to your email.');
        setTimeout(() => setSuccessMsg(''), 5000);
        inputRefs.current[0]?.focus();
      } else {
        if (res.remainingCooldown) {
          setResendCooldown(res.remainingCooldown);
        }
        setError(res.message || 'Failed to resend code. Please try again.');
      }
    } catch {
      setError('Network communication failed during resend.');
    } finally {
      setIsResending(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const otpCode = digits.join('');

    if (timeLeft === 0) {
      setError('The verification code has expired. Please click "Resend Code" to obtain a fresh OTP.');
      return;
    }

    if (otpCode.length < 6) {
      setError('Please enter all 6 digits of the verification code.');
      return;
    }

    setIsVerifying(true);
    setError('');

    try {
      const res = await verifyOtpApi(recipientEmail, otpCode);

      if (res.success && res.resetToken) {
        // Forward to Reset Password with single-use reset authorization token
        navigate('/reset-password', {
          state: {
            email: recipientEmail,
            resetToken: res.resetToken,
          },
        });
      } else {
        setError(res.message || 'Verification failed. Please check the code and try again.');
      }
    } catch {
      setError('Server error during code verification.');
    } finally {
      setIsVerifying(false);
    }
  };

  return (
    <AuthLayout
      title="Verify Identity (OTP)"
      subtitle={`Enter the 6-digit code dispatched to ${recipientEmail}`}
    >
      {/* Expiration Timer Indicator */}
      <div className="flex items-center justify-between bg-slate-50 border border-slate-200 px-4 py-2.5 rounded-xl mb-6 text-xs">
        <div className="flex items-center gap-2 text-slate-600">
          <Clock className={`w-4 h-4 ${timeLeft < 60 ? 'text-rose-500 animate-pulse' : 'text-slate-500'}`} />
          <span>Code Expiration:</span>
        </div>
        <span className={`font-mono font-bold text-sm ${timeLeft < 60 ? 'text-rose-600' : 'text-primary'}`}>
          {formatTime(timeLeft)}
        </span>
      </div>

      {/* Success Notification */}
      {successMsg && (
        <div className="mb-4 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex flex-col gap-1">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span className="font-medium">{successMsg}</span>
          </div>
          <p className="text-[11px] text-emerald-700 pl-6">
            If you do not see the email in your Primary inbox, please check your <strong>Spam</strong> or <strong>Junk</strong> folder.
          </p>
        </div>
      )}

      {/* Error Alert */}
      {error && (
        <div className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2 animate-in fade-in duration-150">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* OTP Form */}
      <form onSubmit={handleSubmit} className="space-y-6">
        <div>
          <label className="block text-xs font-semibold text-slate-700 text-center mb-3">
            Enter 6-Digit Email Verification Code
          </label>
          <div className="flex justify-center gap-2 sm:gap-3">
            {digits.map((digit, idx) => (
              <input
                key={idx}
                ref={(el) => (inputRefs.current[idx] = el)}
                type="text"
                inputMode="numeric"
                maxLength={1}
                value={digit}
                onChange={(e) => handleDigitChange(idx, e.target.value)}
                onKeyDown={(e) => handleKeyDown(idx, e)}
                disabled={timeLeft === 0 || isVerifying}
                className={`w-11 h-13 sm:w-12 sm:h-14 text-center text-xl font-mono font-bold rounded-xl border bg-white focus:outline-none transition-all shadow-2xs ${
                  timeLeft === 0
                    ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed'
                    : error
                    ? 'border-error ring-1 ring-error'
                    : digit
                    ? 'border-secondary ring-1 ring-secondary/30 text-primary'
                    : 'border-slate-300 focus:border-secondary focus:ring-1 focus:ring-secondary'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="space-y-3">
          <button
            type="submit"
            disabled={isVerifying || timeLeft === 0}
            className="w-full py-2.5 px-4 rounded-lg bg-primary hover:bg-primary-hover text-white text-sm font-semibold tracking-wide flex items-center justify-center gap-2 shadow-sm transition-all duration-150 active:scale-99 disabled:opacity-50 cursor-pointer"
          >
            {isVerifying ? (
              <div className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
            ) : (
              <>
                <ShieldCheck className="w-4 h-4" />
                Verify Code & Set Password
              </>
            )}
          </button>

          {/* Resend OTP button with 60s cooldown */}
          <div className="text-center">
            <button
              type="button"
              onClick={handleResend}
              disabled={resendCooldown > 0 || isResending}
              className={`inline-flex items-center gap-1.5 text-xs font-medium transition-colors ${
                resendCooldown > 0 || isResending
                  ? 'text-slate-400 cursor-not-allowed'
                  : 'text-secondary hover:text-primary cursor-pointer'
              }`}
            >
              <RotateCcw className={`w-3 h-3 ${isResending ? 'animate-spin' : ''}`} />
              {resendCooldown > 0 ? (
                <span>Resend Code available in {resendCooldown}s</span>
              ) : isResending ? (
                <span>Sending new code...</span>
              ) : (
                <span>Did not receive code? Resend Code</span>
              )}
            </button>
          </div>
        </div>
      </form>

      {/* Navigation */}
      <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
        <Link
          to="/forgot-password"
          className="inline-flex items-center gap-1 text-slate-600 hover:text-primary transition-colors font-medium"
        >
          <ArrowLeft className="w-3 h-3" />
          Change Email
        </Link>
        <Link
          to="/login"
          className="text-secondary hover:text-primary font-medium"
        >
          Cancel & Return to Login
        </Link>
      </div>
    </AuthLayout>
  );
}
