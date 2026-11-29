import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
  GraduationCap, 
  LogOut, 
  HelpCircle, 
  X, 
  CheckCircle, 
  BookOpen,
  Calendar,
  Clock,
  ShieldCheck
} from 'lucide-react';

export default function DashboardShell({ children }) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [showManual, setShowManual] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const currentPath = location.pathname;

  // Active tab helper
  const isActive = (path) => currentPath === path;

  return (
    <div className="min-h-screen bg-[#f3f4f6] text-[#374151] flex flex-col font-sans">
      {/* Top Institutional Header */}
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-[#0f2b48] text-white flex items-center justify-center shadow-xs">
              <GraduationCap className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-base sm:text-lg font-bold text-[#0f2b48] leading-tight">
                Faculty Leave Balance Register
              </h1>
              <p className="text-xs text-gray-500 font-medium">
                Academic Administration & Staff Portal • Campus Belagavi
              </p>
            </div>
          </div>

          <div className="hidden md:flex items-center gap-4 text-xs">
            <div className="text-right">
              <span className="font-semibold text-gray-800 block">{user?.name}</span>
              <span className="text-gray-500">{user?.employeeId} • {user?.department}</span>
            </div>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-50 text-[#0f2b48] border border-blue-200 uppercase">
              {user?.role}
            </span>
          </div>
        </div>
      </header>

      {/* Main Navigation Menu Bar (Follows reference screenshot) */}
      <nav className="bg-[#0f2b48] text-white shadow-sm sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-wrap items-center justify-between gap-1 py-1">
          {/* Left Navigation Tabs */}
          <div className="flex items-center flex-wrap gap-1 py-1 text-xs font-medium">
            {/* FACULTY NAV */}
            {user?.role === 'FACULTY' && (
              <>
                <Link
                  to="/dashboard/faculty"
                  className={`px-3.5 py-1.5 rounded transition-colors ${
                    isActive('/dashboard/faculty')
                      ? 'bg-[#b91c1c] text-white font-semibold shadow-xs'
                      : 'hover:bg-[#163b61] text-gray-100'
                  }`}
                >
                  Dashboard
                </Link>
                <Link
                  to="/leave/apply"
                  className={`px-3.5 py-1.5 rounded transition-colors ${
                    isActive('/leave/apply')
                      ? 'bg-[#0d9488] text-white font-semibold'
                      : 'hover:bg-[#163b61] text-gray-100'
                  }`}
                >
                  Apply Leave
                </Link>
                <Link
                  to="/leave/my-applications"
                  className={`px-3.5 py-1.5 rounded transition-colors ${
                    isActive('/leave/my-applications')
                      ? 'bg-[#0d9488] text-white font-semibold'
                      : 'hover:bg-[#163b61] text-gray-100'
                  }`}
                >
                  Leave List
                </Link>
                <Link
                  to="/leave/adjustments"
                  className={`px-3.5 py-1.5 rounded transition-colors ${
                    isActive('/leave/adjustments')
                      ? 'bg-[#0d9488] text-white font-semibold'
                      : 'hover:bg-[#163b61] text-gray-100'
                  }`}
                >
                  Adjustment Leave List
                </Link>
                <Link
                  to="/absences/my"
                  className={`px-3.5 py-1.5 rounded transition-colors ${
                    isActive('/absences/my')
                      ? 'bg-[#0d9488] text-white font-semibold'
                      : 'hover:bg-[#163b61] text-gray-100'
                  }`}
                >
                  My Absences
                </Link>
                <Link
                  to="/change-password"
                  className={`px-3.5 py-1.5 rounded transition-colors ${
                    isActive('/change-password')
                      ? 'bg-[#0d9488] text-white font-semibold'
                      : 'hover:bg-[#163b61] text-gray-100'
                  }`}
                >
                  Change Password
                </Link>
                <Link
                  to="/profile"
                  className={`px-3.5 py-1.5 rounded transition-colors ${
                    isActive('/profile')
                      ? 'bg-[#0d9488] text-white font-semibold'
                      : 'hover:bg-[#163b61] text-gray-100'
                  }`}
                >
                  Profile
                </Link>
              </>
            )}

            {/* HOD NAV */}
            {user?.role === 'HOD' && (
              <>
                <Link
                  to="/dashboard/hod"
                  className={`px-3.5 py-1.5 rounded transition-colors ${
                    isActive('/dashboard/hod')
                      ? 'bg-[#b91c1c] text-white font-semibold shadow-xs'
                      : 'hover:bg-[#163b61] text-gray-100'
                  }`}
                >
                  Dashboard
                </Link>
                <Link
                  to="/leave/apply"
                  className={`px-3.5 py-1.5 rounded transition-colors ${
                    isActive('/leave/apply')
                      ? 'bg-[#0d9488] text-white font-semibold'
                      : 'hover:bg-[#163b61] text-gray-100'
                  }`}
                >
                  Apply Leave
                </Link>
                <Link
                  to="/leave/my-applications"
                  className={`px-3.5 py-1.5 rounded transition-colors ${
                    isActive('/leave/my-applications')
                      ? 'bg-[#0d9488] text-white font-semibold'
                      : 'hover:bg-[#163b61] text-gray-100'
                  }`}
                >
                  Leave List
                </Link>
                <Link
                  to="/leave/hod-approvals"
                  className={`px-3.5 py-1.5 rounded transition-colors ${
                    isActive('/leave/hod-approvals')
                      ? 'bg-[#0d9488] text-white font-semibold'
                      : 'hover:bg-[#163b61] text-gray-100'
                  }`}
                >
                  Leave Approvals
                </Link>
                <Link
                  to="/leave/adjustments"
                  className={`px-3.5 py-1.5 rounded transition-colors ${
                    isActive('/leave/adjustments')
                      ? 'bg-[#0d9488] text-white font-semibold'
                      : 'hover:bg-[#163b61] text-gray-100'
                  }`}
                >
                  Adjustment Leave List
                </Link>
                <Link
                  to="/leave-balances"
                  className={`px-3.5 py-1.5 rounded transition-colors ${
                    isActive('/leave-balances')
                      ? 'bg-[#0d9488] text-white font-semibold'
                      : 'hover:bg-[#163b61] text-gray-100'
                  }`}
                >
                  Department Balances
                </Link>
                <Link
                  to="/faculty-directory"
                  className={`px-3.5 py-1.5 rounded transition-colors ${
                    isActive('/faculty-directory')
                      ? 'bg-[#0d9488] text-white font-semibold'
                      : 'hover:bg-[#163b61] text-gray-100'
                  }`}
                >
                  Faculty Directory
                </Link>
                <Link
                  to="/absences/department"
                  className={`px-3.5 py-1.5 rounded transition-colors ${
                    isActive('/absences/department')
                      ? 'bg-[#0d9488] text-white font-semibold'
                      : 'hover:bg-[#163b61] text-gray-100'
                  }`}
                >
                  Department Absences
                </Link>
                <Link
                  to="/absences/my"
                  className={`px-3.5 py-1.5 rounded transition-colors ${
                    isActive('/absences/my')
                      ? 'bg-[#0d9488] text-white font-semibold'
                      : 'hover:bg-[#163b61] text-gray-100'
                  }`}
                >
                  My Absences
                </Link>
                <Link
                  to="/change-password"
                  className={`px-3.5 py-1.5 rounded transition-colors ${
                    isActive('/change-password')
                      ? 'bg-[#0d9488] text-white font-semibold'
                      : 'hover:bg-[#163b61] text-gray-100'
                  }`}
                >
                  Change Password
                </Link>
                <Link
                  to="/profile"
                  className={`px-3.5 py-1.5 rounded transition-colors ${
                    isActive('/profile')
                      ? 'bg-[#0d9488] text-white font-semibold'
                      : 'hover:bg-[#163b61] text-gray-100'
                  }`}
                >
                  Profile
                </Link>
              </>
            )}

            {/* PRINCIPAL NAV */}
            {user?.role === 'PRINCIPAL' && (
              <>
                <Link
                  to="/dashboard/principal"
                  className={`px-3.5 py-1.5 rounded transition-colors ${
                    isActive('/dashboard/principal')
                      ? 'bg-[#b91c1c] text-white font-semibold shadow-xs'
                      : 'hover:bg-[#163b61] text-gray-100'
                  }`}
                >
                  Dashboard
                </Link>
                <Link
                  to="/leave/principal-approvals"
                  className={`px-3.5 py-1.5 rounded transition-colors ${
                    isActive('/leave/principal-approvals')
                      ? 'bg-[#0d9488] text-white font-semibold'
                      : 'hover:bg-[#163b61] text-gray-100'
                  }`}
                >
                  Leave Approvals
                </Link>
                <Link
                  to="/leave-balances"
                  className={`px-3.5 py-1.5 rounded transition-colors ${
                    isActive('/leave-balances')
                      ? 'bg-[#0d9488] text-white font-semibold'
                      : 'hover:bg-[#163b61] text-gray-100'
                  }`}
                >
                  Leave Balances
                </Link>
                <Link
                  to="/leave-policy"
                  className={`px-3.5 py-1.5 rounded transition-colors ${
                    isActive('/leave-policy')
                      ? 'bg-[#0d9488] text-white font-semibold'
                      : 'hover:bg-[#163b61] text-gray-100'
                  }`}
                >
                  Leave Policy
                </Link>
                <Link
                  to="/faculty-directory"
                  className={`px-3.5 py-1.5 rounded transition-colors ${
                    isActive('/faculty-directory')
                      ? 'bg-[#0d9488] text-white font-semibold'
                      : 'hover:bg-[#163b61] text-gray-100'
                  }`}
                >
                  Faculty Directory
                </Link>
                <Link
                  to="/create-account"
                  className={`px-3.5 py-1.5 rounded transition-colors ${
                    isActive('/create-account')
                      ? 'bg-[#0d9488] text-white font-semibold'
                      : 'hover:bg-[#163b61] text-gray-100'
                  }`}
                >
                  Register Faculty
                </Link>
                <Link
                  to="/absences/all"
                  className={`px-3.5 py-1.5 rounded transition-colors ${
                    isActive('/absences/all')
                      ? 'bg-[#0d9488] text-white font-semibold'
                      : 'hover:bg-[#163b61] text-gray-100'
                  }`}
                >
                  Absence Register
                </Link>
                <Link
                  to="/change-password"
                  className={`px-3.5 py-1.5 rounded transition-colors ${
                    isActive('/change-password')
                      ? 'bg-[#0d9488] text-white font-semibold'
                      : 'hover:bg-[#163b61] text-gray-100'
                  }`}
                >
                  Change Password
                </Link>
                <Link
                  to="/profile"
                  className={`px-3.5 py-1.5 rounded transition-colors ${
                    isActive('/profile')
                      ? 'bg-[#0d9488] text-white font-semibold'
                      : 'hover:bg-[#163b61] text-gray-100'
                  }`}
                >
                  Profile
                </Link>
              </>
            )}
          </div>

          {/* Right Action Buttons (User Manual & Logout) */}
          <div className="flex items-center gap-2 py-1">
            <button
              type="button"
              onClick={() => setShowManual(true)}
              className="px-3 py-1.5 rounded text-xs font-semibold bg-[#163b61] hover:bg-[#1e4d7d] text-white transition-colors cursor-pointer flex items-center gap-1.5"
            >
              <HelpCircle className="w-3.5 h-3.5" />
              <span>User Manual</span>
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="px-3 py-1.5 rounded text-xs font-semibold bg-[#b91c1c] hover:bg-[#991b1b] text-white transition-colors cursor-pointer flex items-center gap-1.5"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </nav>

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6">
        {children}
      </main>

      {/* Simple Footer */}
      <footer className="bg-white border-t border-gray-200 py-3 text-center text-xs text-gray-500">
        Faculty Leave Balance Register • Academic Administration System
      </footer>

      {/* User Manual Modal */}
      {showManual && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-lg max-w-lg w-full p-6 relative">
            <button
              onClick={() => setShowManual(false)}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2.5 mb-4 text-[#0f2b48]">
              <BookOpen className="w-6 h-6 text-[#0d9488]" />
              <h2 className="text-lg font-bold">User Manual & Leave Guide</h2>
            </div>
            <div className="space-y-3 text-xs text-gray-600 leading-relaxed max-h-[70vh] overflow-y-auto pr-2">
              <div className="p-3 bg-gray-50 rounded-lg border border-gray-200">
                <h3 className="font-bold text-gray-800 text-sm mb-1">1. How to Apply for Leave</h3>
                <p>Click on <strong>Apply Leave</strong> from the top menu. Choose your leave type, pick your start date and end date, enter the number of days, and mention the reason. If you have classes on those dates, enter the substitute teacher's name.</p>
              </div>
              <div className="p-3 bg-gray-50 rounded-lg border border-gray-200">
                <h3 className="font-bold text-gray-800 text-sm mb-1">2. Two-Step Approval Process</h3>
                <p>Your request first goes to your <strong>Head of Department (HOD)</strong> for review. Once recommended, it goes to the <strong>Principal</strong> for final approval. Your remaining leave balance is only deducted after the Principal approves.</p>
              </div>
              <div className="p-3 bg-gray-50 rounded-lg border border-gray-200">
                <h3 className="font-bold text-gray-800 text-sm mb-1">3. Status Colors</h3>
                <ul className="space-y-1 mt-1 font-medium">
                  <li className="flex items-center gap-2 text-emerald-700">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-600" />
                    <strong>Green (Approved):</strong> Your leave request is approved.
                  </li>
                  <li className="flex items-center gap-2 text-amber-700">
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                    <strong>Orange (Waiting for Approval):</strong> Request is under review.
                  </li>
                  <li className="flex items-center gap-2 text-rose-700">
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-600" />
                    <strong>Red (Rejected):</strong> Request was not approved.
                  </li>
                </ul>
              </div>
              <div className="p-3 bg-gray-50 rounded-lg border border-gray-200">
                <h3 className="font-bold text-gray-800 text-sm mb-1">4. Checking Your Balance</h3>
                <p>Your dashboard displays your remaining leave for all 6 categories. If you run out of paid leave, you may apply for <strong>Loss of Pay (LOP)</strong>.</p>
              </div>
            </div>
            <div className="mt-5 text-right">
              <button
                type="button"
                onClick={() => setShowManual(false)}
                className="px-4 py-2 bg-[#0d9488] hover:bg-[#0f766e] text-white text-xs font-semibold rounded-lg cursor-pointer"
              >
                Close Guide
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
