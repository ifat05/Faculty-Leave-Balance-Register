import React from 'react';
import DashboardShell from '../../layouts/DashboardShell';
import { Award, CheckCircle2, TrendingUp } from 'lucide-react';

export default function PrincipalDashboard() {
  return (
    <DashboardShell
      roleTitle="Principal Executive Portal"
      roleBadgeColor="bg-purple-100 text-purple-800 border border-purple-300"
    >
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
          <div className="p-3 bg-purple-50 text-purple-600 w-fit rounded-xl mb-4">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <h2 className="text-base font-bold text-slate-800">Final Executive Approvals</h2>
          <p className="text-xs text-slate-500 mt-1">
            Institutional final approvals for faculty leave applications endorsed by HODs.
          </p>
          <div className="mt-4 pt-3 border-t border-slate-100 text-[11px] font-medium text-slate-400">
            Status: Foundation Ready (Phase 4)
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
          <div className="p-3 bg-slate-100 text-slate-600 w-fit rounded-xl mb-4">
            <Award className="w-6 h-6" />
          </div>
          <h2 className="text-base font-bold text-slate-800">College-Wide Faculty Overview</h2>
          <p className="text-xs text-slate-500 mt-1">
            Comprehensive college overview of teaching attendance and leave liabilities.
          </p>
          <div className="mt-4 pt-3 border-t border-slate-100 text-[11px] font-medium text-slate-400">
            Status: Foundation Ready
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
          <div className="p-3 bg-slate-100 text-slate-600 w-fit rounded-xl mb-4">
            <TrendingUp className="w-6 h-6" />
          </div>
          <h2 className="text-base font-bold text-slate-800">Institutional Reports</h2>
          <p className="text-xs text-slate-500 mt-1">
            Annual leave reports, statutory audits, and accreditation compliance data.
          </p>
          <div className="mt-4 pt-3 border-t border-slate-100 text-[11px] font-medium text-slate-400">
            Status: Foundation Ready
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}
