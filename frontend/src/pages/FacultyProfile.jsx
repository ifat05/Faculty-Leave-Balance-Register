import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import DashboardShell from '../layouts/DashboardShell';
import { 
  User, 
  Mail, 
  Phone, 
  Building2, 
  Calendar, 
  PlusCircle,
  ArrowLeft
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getMyLeaveBalanceApi } from '../services/api';

export default function FacultyProfile() {
  const { user } = useAuth();
  const [balanceData, setBalanceData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadBalance() {
      setLoading(true);
      try {
        const res = await getMyLeaveBalanceApi();
        if (res.success) {
          setBalanceData(res);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    loadBalance();
  }, []);

  const balance = balanceData?.balance;

  return (
    <DashboardShell>
      <div className="space-y-6 max-w-5xl mx-auto">
        {/* Navigation Breadcrumb */}
        <div className="flex items-center justify-between">
          <Link
            to={user?.role === 'PRINCIPAL' ? '/dashboard/principal' : user?.role === 'HOD' ? '/dashboard/hod' : '/dashboard/faculty'}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-500 hover:text-[#0f2b48]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Dashboard</span>
          </Link>

          {user?.role === 'FACULTY' && (
            <Link
              to="/leave/apply"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#0d9488] hover:bg-[#0f766e] text-white text-xs font-semibold rounded-lg shadow-xs"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>Apply for Leave</span>
            </Link>
          )}
        </div>

        {/* Profile and Leave Balance Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* PROFILE CARD */}
          <div className="bg-white rounded-xl shadow-xs border border-gray-200 p-6 flex flex-col justify-between">
            <div>
              <h2 className="text-base font-bold text-[#0f2b48] border-b border-gray-100 pb-3 mb-4">
                Profile Information
              </h2>
              <div className="divide-y divide-gray-100 text-sm">
                <div className="py-2.5 grid grid-cols-3">
                  <span className="text-gray-500 font-medium">Staff ID</span>
                  <span className="col-span-2 text-gray-800 font-semibold">{user?.employeeId || user?.staffId || '—'}</span>
                </div>
                <div className="py-2.5 grid grid-cols-3">
                  <span className="text-gray-500 font-medium">Full Name</span>
                  <span className="col-span-2 text-gray-800 font-semibold">{user?.name || '—'}</span>
                </div>
                <div className="py-2.5 grid grid-cols-3">
                  <span className="text-gray-500 font-medium">Department</span>
                  <span className="col-span-2 text-gray-800 font-medium">{user?.department || '—'}</span>
                </div>
                <div className="py-2.5 grid grid-cols-3">
                  <span className="text-gray-500 font-medium">Designation</span>
                  <span className="col-span-2 text-gray-800 font-medium">{user?.designation || user?.role}</span>
                </div>
                <div className="py-2.5 grid grid-cols-3">
                  <span className="text-gray-500 font-medium">Role</span>
                  <span className="col-span-2 text-gray-800 font-semibold">{user?.role}</span>
                </div>
                <div className="py-2.5 grid grid-cols-3">
                  <span className="text-gray-500 font-medium">Email Address</span>
                  <span className="col-span-2 text-gray-800 font-medium">{user?.email || '—'}</span>
                </div>
                <div className="py-2.5 grid grid-cols-3">
                  <span className="text-gray-500 font-medium">Mobile Number</span>
                  <span className="col-span-2 text-gray-800 font-medium">{user?.mobileNumber || '+91 98495 94256'}</span>
                </div>
              </div>
            </div>

            <div className="pt-3 mt-4 border-t border-gray-100 text-xs text-gray-400">
              Account Status: <strong className="text-emerald-700">Active</strong>
            </div>
          </div>

          {/* LEAVE BALANCE CARD */}
          <div className="bg-white rounded-xl shadow-xs border border-gray-200 p-6 flex flex-col justify-between">
            <div>
              <h2 className="text-base font-bold text-[#0f2b48] border-b border-gray-100 pb-3 mb-4">
                Leave Balance ({balance?.year || new Date().getFullYear()})
              </h2>

              {loading ? (
                <div className="py-12 text-center text-xs text-gray-400">Loading leave balance...</div>
              ) : (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-3 text-xs mb-3">
                    <div className="p-3 bg-gray-50 border border-gray-200 rounded-lg">
                      <span className="text-gray-500 block text-[11px]">Total Leave (Annual)</span>
                      <strong className="text-base text-gray-800">{balance ? balance.annualEntitlement : 0} Days</strong>
                    </div>
                    <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg">
                      <span className="text-emerald-700 block text-[11px] font-semibold">Remaining Leave</span>
                      <strong className="text-base text-[#16a34a]">{balance ? balance.remainingBalance : 0} Days</strong>
                    </div>
                    <div className="p-3 bg-gray-50 border border-gray-200 rounded-lg">
                      <span className="text-gray-500 block text-[11px]">Leave Used</span>
                      <strong className="text-base text-gray-700">{balance ? balance.approvedLeaveUsed : 0} Days</strong>
                    </div>
                    <div className="p-3 bg-orange-50 border border-orange-200 rounded-lg">
                      <span className="text-orange-700 block text-[11px] font-semibold">Loss of Pay (LOP)</span>
                      <strong className="text-base text-[#ea580c]">{balance ? balance.lopDays : 0} Days</strong>
                    </div>
                  </div>

                  <h3 className="font-semibold text-gray-700 text-xs mb-2">Leave Types:</h3>
                  <div className="space-y-1.5 text-xs">
                    <div className="flex justify-between py-1.5 px-3 rounded bg-gray-50 border border-gray-100">
                      <span className="font-semibold text-[#0f2b48]">Casual Leave (CL)</span>
                      <span className="text-gray-600">From common paid leave balance</span>
                    </div>
                    <div className="flex justify-between py-1.5 px-3 rounded bg-gray-50 border border-gray-100">
                      <span className="font-semibold text-[#0f2b48]">Duty Leave (DL)</span>
                      <span className="text-gray-600">From common paid leave balance</span>
                    </div>
                    <div className="flex justify-between py-1.5 px-3 rounded bg-gray-50 border border-gray-100">
                      <span className="font-semibold text-[#0f2b48]">Commuted / Medical Leave</span>
                      <span className="text-gray-600">From common paid leave balance</span>
                    </div>
                    <div className="flex justify-between py-1.5 px-3 rounded bg-gray-50 border border-gray-100">
                      <span className="font-semibold text-[#0f2b48]">Earned Leave (EL)</span>
                      <span className="text-gray-600">From common paid leave balance</span>
                    </div>
                    <div className="flex justify-between py-1.5 px-3 rounded bg-gray-50 border border-gray-100">
                      <span className="font-semibold text-[#0f2b48]">Compensatory Leave</span>
                      <span className="text-gray-600">From common paid leave balance</span>
                    </div>
                    <div className="flex justify-between py-1.5 px-3 rounded bg-gray-50 border border-gray-100">
                      <span className="font-semibold text-gray-700">Loss of Pay (LOP)</span>
                      <span className="text-gray-600">Unpaid absence (does not reduce balance)</span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="pt-3 mt-4 border-t border-gray-100 text-xs text-gray-500">
              Annual leave cycle: January 1 – December 31
            </div>
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}
