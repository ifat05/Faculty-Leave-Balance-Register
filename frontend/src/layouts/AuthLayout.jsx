import React from 'react';
import { Link } from 'react-router-dom';
import { GraduationCap, ShieldCheck, Activity } from 'lucide-react';

export default function AuthLayout({ children, subtitle, title }) {
  return (
    <div className="min-h-screen bg-portal-bg flex flex-col justify-between items-center px-4 py-8 sm:py-12">
      {/* Top Header / University Seal */}
      <header className="w-full max-w-4xl flex flex-col items-center text-center mb-6 sm:mb-8">
        <Link 
          to="/login"
          className="flex items-center gap-3.5 group transition-transform duration-150 active:scale-98"
        >
          <div className="w-12 h-12 rounded-xl bg-primary text-white flex items-center justify-center shadow-md shadow-primary/20 group-hover:bg-primary-hover transition-colors">
            <GraduationCap className="w-7 h-7" />
          </div>
          <div className="text-left">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-primary leading-tight">
              Faculty Leave Balance Register
            </h1>
            <p className="text-xs sm:text-sm font-medium text-secondary">
              Academic Administration Portal
            </p>
          </div>
        </Link>
      </header>

      {/* Main Form Container */}
      <main className="w-full max-w-xl">
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200/80 p-6 sm:p-10">
          {(title || subtitle) && (
            <div className="mb-6 pb-4 border-b border-slate-100">
              {title && (
                <h2 className="text-xl sm:text-2xl font-bold text-slate-800 tracking-tight">
                  {title}
                </h2>
              )}
              {subtitle && (
                <p className="text-xs sm:text-sm text-slate-500 mt-1.5 leading-relaxed">
                  {subtitle}
                </p>
              )}
            </div>
          )}
          {children}
        </div>
      </main>

      {/* Institutional Footer */}
      <footer className="w-full max-w-4xl text-center mt-8 text-xs text-slate-500 space-y-2">
        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
          <span className="inline-flex items-center gap-1.5 font-medium text-slate-600">
            <ShieldCheck className="w-3.5 h-3.5 text-secondary" />
            Official Institutional Portal
          </span>
          <span className="text-slate-300">•</span>
          <span className="text-slate-500">Authorized Personnel Only</span>
          <span className="text-slate-300">•</span>
          <Link 
            to="/foundation-status" 
            className="inline-flex items-center gap-1 text-secondary hover:text-primary transition-colors underline font-medium"
          >
            <Activity className="w-3.5 h-3.5" />
            Phase 0 Foundation Status
          </Link>
        </div>
        <p className="text-[11px] text-slate-400">
          © {new Date().getFullYear()} College Administration & Faculty Affairs. All rights reserved.
        </p>
      </footer>
    </div>
  );
}
