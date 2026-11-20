import React from 'react';
import DashboardShell from '../../layouts/DashboardShell';
import { CheckSquare, Users, BarChart3 } from 'lucide-react';

export default function HodDashboard() {
  return (
    <DashboardShell
      roleTitle="Head of Department (HOD) Portal"
      roleBadgeColor="bg-amber-100 text-amber-800 border border-amber-300"
    >
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
          <div className="p-3 bg-amber-50 text-amber-600 w-fit rounded-xl mb-4">
            <CheckSquare className="w-6 h-6" />
          </div>
          <h2 className="text-base font-bold text-slate-800">Pending Department Approvals</h2>
          <p className="text-xs text-slate-500 mt-1">
            Review and recommend leave requests submitted by department faculty members.
          </p>
          <div className="mt-4 pt-3 border-t border-slate-100 text-[11px] font-medium text-slate-400">
            Status: Foundation Ready (Phase 4)
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
          <div className="p-3 bg-slate-100 text-slate-600 w-fit rounded-xl mb-4">
            <Users className="w-6 h-6" />
          </div>
          <h2 className="text-base font-bold text-slate-800">Department Faculty Roster</h2>
          <p className="text-xs text-slate-500 mt-1">
            View active leave balances and availability across the department roster.
          </p>
          <div className="mt-4 pt-3 border-t border-slate-100 text-[11px] font-medium text-slate-400">
            Status: Foundation Ready
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
          <div className="p-3 bg-slate-100 text-slate-600 w-fit rounded-xl mb-4">
            <BarChart3 className="w-6 h-6" />
          </div>
          <h2 className="text-base font-bold text-slate-800">Absence Analytics</h2>
          <p className="text-xs text-slate-500 mt-1">
            Departmental absence tracking, repeated absence alerts, and reports.
          </p>
          <div className="mt-4 pt-3 border-t border-slate-100 text-[11px] font-medium text-slate-400">
            Status: Foundation Ready
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}
