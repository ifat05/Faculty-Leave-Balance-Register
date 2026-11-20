import React from 'react';
import { Link } from 'react-router-dom';
import { FileQuestion, ArrowLeft, Home } from 'lucide-react';
import AuthLayout from '../layouts/AuthLayout';

export default function NotFound() {
  return (
    <AuthLayout
      title="404 - Page Not Found"
      subtitle="The requested administrative page or resource could not be located."
    >
      <div className="text-center py-6 space-y-4">
        <div className="w-16 h-16 bg-slate-100 text-slate-500 rounded-2xl flex items-center justify-center mx-auto border border-slate-200">
          <FileQuestion className="w-9 h-9" />
        </div>
        <p className="text-xs sm:text-sm text-slate-600 max-w-sm mx-auto leading-relaxed">
          The link you followed may be incorrect, expired, or access may be restricted by portal security policy.
        </p>

        <div className="pt-4 flex flex-col sm:flex-row gap-2.5 justify-center">
          <Link
            to="/login"
            className="py-2.5 px-4 rounded-lg bg-primary hover:bg-primary-hover text-white text-xs font-semibold tracking-wide flex items-center justify-center gap-2 shadow-xs transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Return to Portal Login
          </Link>
          <Link
            to="/foundation-status"
            className="py-2.5 px-4 rounded-lg border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-medium flex items-center justify-center gap-2 transition-colors"
          >
            <Home className="w-4 h-4 text-slate-400" />
            Foundation Status
          </Link>
        </div>
      </div>
    </AuthLayout>
  );
}
