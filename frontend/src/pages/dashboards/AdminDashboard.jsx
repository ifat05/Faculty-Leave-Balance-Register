import React from 'react';
import { Link } from 'react-router-dom';
import DashboardShell from '../../layouts/DashboardShell';
import { UserPlus, Users, Settings, ArrowRight } from 'lucide-react';

export default function AdminDashboard() {
  return (
    <DashboardShell
      roleTitle="Administrator Dashboard"
      roleBadgeColor="bg-blue-100 text-blue-800 border border-blue-300"
    >
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Account Provisioning Card (Active in Phase 2!) */}
        <div className="bg-white p-6 rounded-2xl border border-secondary/30 shadow-xs relative overflow-hidden group hover:border-secondary transition-colors">
          <div className="p-3 bg-primary text-white w-fit rounded-xl mb-4 shadow-2xs">
            <UserPlus className="w-6 h-6" />
          </div>
          <h2 className="text-base font-bold text-slate-800">Register Faculty Account</h2>
          <p className="text-xs text-slate-500 mt-1 mb-4">
            Provision official accounts for faculty, HODs, or principals with temporary passwords.
          </p>
          <Link
            to="/create-account"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:text-secondary transition-colors"
          >
            Open Account Form
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
          <div className="p-3 bg-slate-100 text-slate-600 w-fit rounded-xl mb-4">
            <Users className="w-6 h-6" />
          </div>
          <h2 className="text-base font-bold text-slate-800">Faculty Roster & Directory</h2>
          <p className="text-xs text-slate-500 mt-1">
            Manage faculty records, designations, and department rosters (Scheduled for Phase 3).
          </p>
          <div className="mt-4 pt-3 border-t border-slate-100 text-[11px] font-medium text-slate-400">
            Status: Foundation Ready
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
          <div className="p-3 bg-slate-100 text-slate-600 w-fit rounded-xl mb-4">
            <Settings className="w-6 h-6" />
          </div>
          <h2 className="text-base font-bold text-slate-800">System Configuration</h2>
          <p className="text-xs text-slate-500 mt-1">
            Configure leave categories, quotas, and institutional holiday calendars.
          </p>
          <div className="mt-4 pt-3 border-t border-slate-100 text-[11px] font-medium text-slate-400">
            Status: Foundation Ready
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}
