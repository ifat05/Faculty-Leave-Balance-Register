import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import DashboardShell from '../../layouts/DashboardShell';
import { useAuth } from '../../context/AuthContext';
import { getMyLeaveBalanceApi, getMyLeaveApplicationsApi } from '../../services/api';
import { 
  Eye, 
  Calendar, 
  Clock, 
  PlusCircle, 
  CheckCircle2, 
  AlertCircle, 
  X,
  FileText,
  User
} from 'lucide-react';

export default function FacultyDashboard() {
  const { user } = useAuth();
  const [balance, setBalance] = useState(null);
  const [balanceLoading, setBalanceLoading] = useState(true);
  const [recentApplications, setRecentApplications] = useState([]);
  const [appsLoading, setAppsLoading] = useState(true);
  const [selectedApp, setSelectedApp] = useState(null);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    // 1. Fetch balance
    setBalanceLoading(true);
    try {
      const bRes = await getMyLeaveBalanceApi();
      if (bRes.success && bRes.balance) {
        setBalance(bRes.balance);
      }
    } catch (err) {
      console.error('Balance fetch error', err);
    } finally {
      setBalanceLoading(false);
    }

    // 2. Fetch last 5 applications
    setAppsLoading(true);
    try {
      const aRes = await getMyLeaveApplicationsApi({ page: 1, limit: 5 });
      if (aRes.success && aRes.applications) {
        setRecentApplications(aRes.applications);
      }
    } catch (err) {
      console.error('Applications fetch error', err);
    } finally {
      setAppsLoading(false);
    }
  };

  // Helper for human-readable category name
  const formatCategory = (cat) => {
    switch (cat) {
      case 'CASUAL': return 'Casual Leave';
      case 'DUTY': return 'Duty Leave';
      case 'COMMUTED': return 'Commuted Leave';
      case 'EARNED': return 'Earned Leave';
      case 'COMPENSATORY': return 'Compensatory Leave';
      case 'LOP': return 'Loss of Pay';
      default: return cat || 'Leave';
    }
  };

  // Status badges using required palette (Green = Approved, Orange = Pending, Red = Rejected)
  const getHodBadge = (app) => {
    if (app.status === 'PENDING_HOD') {
      return (
        <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-orange-100 text-[#ea580c] border border-orange-200">
          Waiting for Approval
        </span>
      );
    }
    if (app.status === 'REJECTED_BY_HOD') {
      return (
        <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-red-100 text-[#dc2626] border border-red-200">
          Rejected
        </span>
      );
    }
    // If HOD approved or reached principal / approved
    return (
      <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-[#16a34a] border border-emerald-200">
        Approved
      </span>
    );
  };

  const getPrincipalBadge = (app) => {
    if (app.status === 'APPROVED') {
      return (
        <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-[#16a34a] border border-emerald-200">
          Approved
        </span>
      );
    }
    if (app.status === 'REJECTED_BY_PRINCIPAL') {
      return (
        <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-red-100 text-[#dc2626] border border-red-200">
          Rejected
        </span>
      );
    }
    if (app.status === 'REJECTED_BY_HOD') {
      return (
        <span className="inline-block px-3 py-1 rounded-full text-xs font-medium text-gray-400">
          —
        </span>
      );
    }
    return (
      <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-orange-100 text-[#ea580c] border border-orange-200">
        Waiting for Approval
      </span>
    );
  };

  const remainingPaid = balance ? balance.remainingBalance : 0;
  const totalPaid = balance ? balance.annualEntitlement : 0;
  const lopDays = balance ? balance.lopDays : 0;

  return (
    <DashboardShell>
      <div className="space-y-6">
        {/* TOP SECTION: Two cards side by side (matches reference screenshots) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* LEFT CARD: Profile */}
          <div className="bg-white rounded-xl shadow-xs border border-gray-200 p-6 flex flex-col justify-between">
            <div>
              <h2 className="text-base font-bold text-[#0f2b48] border-b border-gray-100 pb-3 mb-4">
                Profile
              </h2>
              <div className="divide-y divide-gray-100 text-sm">
                <div className="py-2.5 grid grid-cols-3">
                  <span className="text-gray-500 font-medium">Staff Id</span>
                  <span className="col-span-2 text-gray-800 font-semibold">{user?.employeeId || '—'}</span>
                </div>
                <div className="py-2.5 grid grid-cols-3">
                  <span className="text-gray-500 font-medium">Name</span>
                  <span className="col-span-2 text-gray-800 font-semibold">{user?.name || '—'}</span>
                </div>
                <div className="py-2.5 grid grid-cols-3">
                  <span className="text-gray-500 font-medium">Department</span>
                  <span className="col-span-2 text-gray-800 font-medium">{user?.department || '—'}</span>
                </div>
                <div className="py-2.5 grid grid-cols-3">
                  <span className="text-gray-500 font-medium">Email ID</span>
                  <span className="col-span-2 text-gray-800 font-medium">{user?.email || '—'}</span>
                </div>
                <div className="py-2.5 grid grid-cols-3">
                  <span className="text-gray-500 font-medium">Mobile</span>
                  <span className="col-span-2 text-gray-800 font-medium">{user?.mobileNumber || '—'}</span>
                </div>
              </div>
            </div>
            <div className="pt-4 mt-2 border-t border-gray-100 flex items-center justify-between text-xs text-gray-500">
              <span>Designation: <strong className="text-gray-700">{user?.designation || 'Faculty'}</strong></span>
              <Link to="/profile" className="text-[#0d9488] font-semibold hover:underline">
                View Full Profile →
              </Link>
            </div>
          </div>

          {/* RIGHT CARD: Leave balance */}
          <div className="bg-white rounded-xl shadow-xs border border-gray-200 p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between border-b border-gray-100 pb-3 mb-4">
                <h2 className="text-base font-bold text-[#0f2b48]">
                  Leave balance ({balance?.year || new Date().getFullYear()})
                </h2>
                <Link
                  to="/leave/apply"
                  className="px-3 py-1.5 bg-[#0d9488] hover:bg-[#0f766e] text-white text-xs font-semibold rounded-lg shadow-xs transition-colors flex items-center gap-1.5"
                >
                  <PlusCircle className="w-3.5 h-3.5" />
                  <span>Apply for Leave</span>
                </Link>
              </div>

              {balanceLoading ? (
                <div className="py-8 text-center text-xs text-gray-400">Loading leave balances...</div>
              ) : (
                <div className="space-y-2.5 text-xs">
                  {/* Category Rows matching screenshot */}
                  <div className="flex items-center justify-between py-1.5 px-3 rounded-lg bg-gray-50 border border-gray-100">
                    <span className="font-bold text-[#0f2b48]">CASUAL</span>
                    <span className="text-gray-700">
                      Remaining <strong className="text-[#0d9488] text-sm">{remainingPaid}</strong> (Total {totalPaid})
                    </span>
                  </div>

                  <div className="flex items-center justify-between py-1.5 px-3 rounded-lg bg-gray-50 border border-gray-100">
                    <span className="font-bold text-gray-600">LOP (Loss of Pay)</span>
                    <span className="text-gray-700">
                      Used <strong className="text-[#ea580c] text-sm">{lopDays}</strong> Days
                    </span>
                  </div>

                  <div className="flex items-center justify-between py-1.5 px-3 rounded-lg bg-gray-50 border border-gray-100">
                    <span className="font-bold text-[#0f2b48]">DUTY</span>
                    <span className="text-gray-700">
                      Remaining <strong className="text-[#0d9488] text-sm">{remainingPaid}</strong> (Total {totalPaid})
                    </span>
                  </div>

                  <div className="flex items-center justify-between py-1.5 px-3 rounded-lg bg-gray-50 border border-gray-100">
                    <span className="font-bold text-[#0f2b48]">COMMUTED</span>
                    <span className="text-gray-700">
                      Remaining <strong className="text-[#0d9488] text-sm">{remainingPaid}</strong> (Total {totalPaid})
                    </span>
                  </div>

                  <div className="flex items-center justify-between py-1.5 px-3 rounded-lg bg-gray-50 border border-gray-100">
                    <span className="font-bold text-[#0f2b48]">EARNED</span>
                    <span className="text-gray-700">
                      Remaining <strong className="text-[#0d9488] text-sm">{remainingPaid}</strong> (Total {totalPaid})
                    </span>
                  </div>

                  <div className="flex items-center justify-between py-1.5 px-3 rounded-lg bg-gray-50 border border-gray-100">
                    <span className="font-bold text-[#0f2b48]">COMPENSATORY</span>
                    <span className="text-gray-700">
                      Remaining <strong className="text-[#0d9488] text-sm">{remainingPaid}</strong> (Total {totalPaid})
                    </span>
                  </div>
                </div>
              )}
            </div>

            <div className="pt-3 mt-3 border-t border-gray-100 flex items-center justify-between text-xs text-gray-500">
              <span>All 5 paid leave types share the common annual pool.</span>
              <Link to="/leave/my-applications" className="text-[#0d9488] font-semibold hover:underline">
                View History →
              </Link>
            </div>
          </div>
        </div>

        {/* BOTTOM SECTION: Table Card (Last 5 applied leave details – 2026) */}
        <div className="bg-white rounded-xl shadow-xs border border-gray-200 p-6">
          <div className="flex items-center justify-between border-b border-gray-100 pb-4 mb-4">
            <div>
              <h2 className="text-base font-bold text-[#0f2b48]">
                Last 5 applied leave details – {new Date().getFullYear()}
              </h2>
              <p className="text-xs text-gray-500 mt-0.5">
                Track your recent leave requests and their current approval status.
              </p>
            </div>
            <Link
              to="/leave/my-applications"
              className="text-xs font-semibold text-[#0d9488] hover:text-[#0f766e] flex items-center gap-1"
            >
              <span>View All Requests</span>
              <span>→</span>
            </Link>
          </div>

          {appsLoading ? (
            <div className="py-12 text-center text-xs text-gray-400">Loading recent leave requests...</div>
          ) : recentApplications.length === 0 ? (
            <div className="py-12 text-center text-gray-500 text-xs">
              <Calendar className="w-8 h-8 text-gray-300 mx-auto mb-2" />
              <p className="font-semibold text-gray-700 mb-1">No leave requests submitted yet.</p>
              <p className="text-gray-400 mb-4">When you submit a leave request, it will appear here.</p>
              <Link
                to="/leave/apply"
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0d9488] hover:bg-[#0f766e] text-white text-xs font-semibold rounded-lg"
              >
                <PlusCircle className="w-4 h-4" />
                <span>Apply for Leave</span>
              </Link>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-gray-200 text-gray-600 bg-gray-50/50">
                    <th className="py-3 px-3 font-semibold">#</th>
                    <th className="py-3 px-3 font-semibold">From</th>
                    <th className="py-3 px-3 font-semibold">To</th>
                    <th className="py-3 px-3 font-semibold">Type</th>
                    <th className="py-3 px-3 font-semibold text-center">HOD</th>
                    <th className="py-3 px-3 font-semibold text-center">Principal</th>
                    <th className="py-3 px-3 font-semibold text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {recentApplications.map((app, index) => (
                    <tr key={app._id || app.applicationId || index} className="hover:bg-gray-50/80 transition-colors">
                      <td className="py-3 px-3 font-mono font-medium text-gray-800">
                        {app.applicationId || `#${index + 1}`}
                      </td>
                      <td className="py-3 px-3 text-gray-700 whitespace-nowrap">
                        {app.startDate ? new Date(app.startDate).toLocaleDateString('en-IN') : '—'}
                      </td>
                      <td className="py-3 px-3 text-gray-700 whitespace-nowrap">
                        {app.endDate ? new Date(app.endDate).toLocaleDateString('en-IN') : '—'}
                      </td>
                      <td className="py-3 px-3 text-gray-800 font-medium">
                        {formatCategory(app.category)} ({app.days} {app.days === 1 ? 'Day' : 'Days'})
                      </td>
                      <td className="py-3 px-3 text-center">
                        {getHodBadge(app)}
                      </td>
                      <td className="py-3 px-3 text-center">
                        {getPrincipalBadge(app)}
                      </td>
                      <td className="py-3 px-3 text-center">
                        <button
                          type="button"
                          onClick={() => setSelectedApp(app)}
                          className="inline-flex items-center justify-center w-7 h-7 rounded-full text-[#0d9488] hover:bg-teal-50 border border-teal-200 hover:border-teal-400 transition-colors cursor-pointer"
                          title="View Details"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* DETAIL MODAL */}
      {selectedApp && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-lg max-w-lg w-full p-6 relative">
            <button
              onClick={() => setSelectedApp(null)}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2 mb-4">
              <FileText className="w-5 h-5 text-[#0d9488]" />
              <h3 className="text-base font-bold text-[#0f2b48]">
                Leave Request Details: {selectedApp.applicationId}
              </h3>
            </div>

            <div className="space-y-3 text-xs text-gray-700 divide-y divide-gray-100 max-h-[70vh] overflow-y-auto pr-1">
              <div className="grid grid-cols-2 gap-2 pt-2">
                <div>
                  <span className="text-gray-400 block font-medium">Leave Type</span>
                  <span className="font-semibold text-gray-800">{formatCategory(selectedApp.category)}</span>
                </div>
                <div>
                  <span className="text-gray-400 block font-medium">Number of Days</span>
                  <span className="font-semibold text-gray-800">{selectedApp.days} Days</span>
                  {selectedApp.lopDays > 0 && (
                    <span className="block text-[11px] text-amber-700 font-medium">
                      ({selectedApp.paidDays || 0} Paid + {selectedApp.lopDays} Loss of Pay)
                    </span>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-2">
                <div>
                  <span className="text-gray-400 block font-medium">From Date</span>
                  <span className="font-semibold text-gray-800">
                    {selectedApp.startDate ? new Date(selectedApp.startDate).toLocaleDateString('en-IN') : '—'}
                  </span>
                </div>
                <div>
                  <span className="text-gray-400 block font-medium">To Date</span>
                  <span className="font-semibold text-gray-800">
                    {selectedApp.endDate ? new Date(selectedApp.endDate).toLocaleDateString('en-IN') : '—'}
                  </span>
                </div>
              </div>

              <div className="pt-2">
                <span className="text-gray-400 block font-medium">Reason for Leave</span>
                <p className="mt-1 p-2 bg-gray-50 rounded border border-gray-200 text-gray-800">
                  {selectedApp.reason || 'None provided'}
                </p>
              </div>

              {/* Work Adjustments */}
              <div className="pt-2">
                <span className="text-gray-400 block font-medium mb-1">
                  Classes or Work Adjusted ({selectedApp.classesToAdjust || 0})
                </span>
                {selectedApp.workAdjustments && selectedApp.workAdjustments.length > 0 ? (
                  <div className="space-y-1.5 mt-1">
                    {selectedApp.workAdjustments.map((adj, i) => (
                      <div key={i} className="p-2 bg-gray-50 rounded border border-gray-200 flex justify-between">
                        <span><strong>{adj.classDetails || 'Class'}</strong> on {adj.date ? new Date(adj.date).toLocaleDateString('en-IN') : '—'}</span>
                        <span className="text-gray-500">Substitute: <strong>{adj.adjustedWith}</strong></span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-400 italic">No classes needed adjustment.</p>
                )}
              </div>

              {/* Approval Status */}
              <div className="grid grid-cols-2 gap-2 pt-2">
                <div>
                  <span className="text-gray-400 block font-medium mb-1">HOD Review</span>
                  {getHodBadge(selectedApp)}
                  {selectedApp.hodRemarks && (
                    <p className="text-[11px] text-gray-500 mt-1 italic">Remarks: {selectedApp.hodRemarks}</p>
                  )}
                </div>
                <div>
                  <span className="text-gray-400 block font-medium mb-1">Principal Decision</span>
                  {getPrincipalBadge(selectedApp)}
                  {selectedApp.principalRemarks && (
                    <p className="text-[11px] text-gray-500 mt-1 italic">Remarks: {selectedApp.principalRemarks}</p>
                  )}
                </div>
              </div>
            </div>

            <div className="mt-5 text-right">
              <button
                type="button"
                onClick={() => setSelectedApp(null)}
                className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-semibold rounded-lg cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
