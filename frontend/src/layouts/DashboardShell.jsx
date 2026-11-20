import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
  GraduationCap, 
  LogOut, 
  User, 
  Building2, 
  BadgeCheck, 
  Briefcase, 
  ShieldCheck, 
  AlertCircle 
} from 'lucide-react';

export default function DashboardShell({ roleTitle, roleBadgeColor, children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-portal-bg flex flex-col">
      {/* Top Academic Navigation Bar */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          {/* Institution Branding */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary text-white flex items-center justify-center shadow-xs">
              <GraduationCap className="w-6 h-6" />
            </div>
            <div>
              <span className="text-base font-bold text-primary block leading-tight">
                Faculty Leave Balance Register
              </span>
              <span className="text-xs text-slate-500 font-medium">
                Academic Administration Portal
              </span>
            </div>
          </div>

          {/* User Profile & Logout */}
          <div className="flex items-center gap-3 sm:gap-4">
            <div className="hidden sm:flex flex-col text-right">
              <span className="text-xs font-bold text-slate-800">
                {user?.name}
              </span>
              <span className="text-[11px] text-slate-500">
                {user?.employeeId} • {user?.department}
              </span>
            </div>

            <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wider ${roleBadgeColor}`}>
              {user?.role}
            </span>

            <button
              onClick={handleLogout}
              className="flex items-center gap-1.5 text-xs font-semibold text-rose-600 hover:text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
              title="Sign Out"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Profile Card Banner */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 mb-8 shadow-xs">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-100">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-slate-100 text-slate-600 flex items-center justify-center font-bold text-xl border border-slate-200">
                {user?.name ? user.name.charAt(0) : 'U'}
              </div>
              <div>
                <h1 className="text-xl sm:text-2xl font-bold text-slate-800">
                  {roleTitle}
                </h1>
                <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                  Welcome back, <strong className="text-slate-700">{user?.name}</strong>. Your session is active.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 text-xs">
              <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-lg text-slate-700">
                <BadgeCheck className="w-3.5 h-3.5 text-secondary" />
                <span>ID: {user?.employeeId}</span>
              </div>
              <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-lg text-slate-700">
                <Building2 className="w-3.5 h-3.5 text-secondary" />
                <span>{user?.department}</span>
              </div>
              <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-lg text-slate-700">
                <Briefcase className="w-3.5 h-3.5 text-secondary" />
                <span>{user?.designation}</span>
              </div>
            </div>
          </div>

          {/* Phase 2 Notification */}
          <div className="mt-4 p-3.5 bg-blue-50 border border-blue-200 rounded-xl flex items-start gap-3 text-xs text-blue-900">
            <ShieldCheck className="w-4 h-4 text-secondary shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">
                Phase 2 Authenticated Session Active
              </p>
              <p className="text-blue-800 mt-0.5">
                Role-based access control and secure HTTP-only cookie authentication are fully enforced. 
                Leave balances, leave applications, and approval workflows will be introduced in subsequent phases.
              </p>
            </div>
          </div>
        </div>

        {/* Dashboard Slot */}
        {children}
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 py-4 text-center text-xs text-slate-400">
        © {new Date().getFullYear()} College Administration & Faculty Affairs. Authenticated as {user?.role}.
      </footer>
    </div>
  );
}
