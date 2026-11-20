import React from 'react';
import DashboardShell from '../../layouts/DashboardShell';
import { Calendar, FileText, Clock, AlertCircle } from 'lucide-react';

export default function FacultyDashboard() {
  return (
    <DashboardShell
      roleTitle="Faculty Portal Dashboard"
      roleBadgeColor="bg-emerald-100 text-emerald-800 border border-emerald-300"
    >
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Placeholder cards for Phase 3+ */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
          <div className="p-3 bg-blue-50 text-secondary w-fit rounded-xl mb-4">
            <Calendar className="w-6 h-6" />
          </div>
          <h2 className="text-base font-bold text-slate-800">Leave Balance Summary</h2>
          <p className="text-xs text-slate-500 mt-1">
            Casual, Medical, and Academic leave balance tracking (Scheduled for Phase 3).
          </p>
          <div className="mt-4 pt-3 border-t border-slate-100 text-[11px] font-medium text-slate-400">
            Status: Foundation Ready
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
          <div className="p-3 bg-emerald-50 text-emerald-600 w-fit rounded-xl mb-4">
            <FileText className="w-6 h-6" />
          </div>
          <h2 className="text-base font-bold text-slate-800">Apply for Leave</h2>
          <p className="text-xs text-slate-500 mt-1">
            Submit leave applications with date calculations and document attachments (Phase 4).
          </p>
          <div className="mt-4 pt-3 border-t border-slate-100 text-[11px] font-medium text-slate-400">
            Status: Foundation Ready
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
          <div className="p-3 bg-purple-50 text-purple-600 w-fit rounded-xl mb-4">
            <Clock className="w-6 h-6" />
          </div>
          <h2 className="text-base font-bold text-slate-800">Application History</h2>
          <p className="text-xs text-slate-500 mt-1">
            View pending, approved, and rejected leave requests and supervisor remarks.
          </p>
          <div className="mt-4 pt-3 border-t border-slate-100 text-[11px] font-medium text-slate-400">
            Status: Foundation Ready
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}
