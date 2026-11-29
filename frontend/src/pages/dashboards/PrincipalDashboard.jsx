import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import DashboardShell from '../../layouts/DashboardShell';
import { useAuth } from '../../context/AuthContext';
import { 
  getPendingPrincipalApplicationsApi, 
  principalReviewApplicationApi 
} from '../../services/api';
import { 
  CheckCircle2, 
  AlertCircle, 
  X, 
  Users, 
  UserPlus, 
  Settings, 
  Calendar, 
  CalendarX2,
  CheckSquare
} from 'lucide-react';

export default function PrincipalDashboard() {
  const { user } = useAuth();
  const [pendingApps, setPendingApps] = useState([]);
  const [totalPending, setTotalPending] = useState(0);
  const [loading, setLoading] = useState(true);

  // Decision Modal State
  const [selectedApp, setSelectedApp] = useState(null);
  const [decision, setDecision] = useState('APPROVED');
  const [remarks, setRemarks] = useState('');
  const [decisionLoading, setDecisionLoading] = useState(false);
  const [decisionError, setDecisionError] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);

  useEffect(() => {
    fetchPendingRequests();
  }, []);

  const fetchPendingRequests = async () => {
    setLoading(true);
    try {
      const res = await getPendingPrincipalApplicationsApi({ page: 1, limit: 5 });
      if (res.success) {
        setPendingApps(res.applications || []);
        setTotalPending(res.total || 0);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenDecision = (app, initialDecision = 'APPROVED') => {
    setSelectedApp(app);
    setDecision(initialDecision);
    setRemarks('');
    setDecisionError(null);
  };

  const handleDecisionSubmit = async (e) => {
    e.preventDefault();
    setDecisionError(null);

    const action = decision === 'APPROVED' ? 'APPROVE' : 'REJECT';

    if (action === 'REJECT' && !remarks.trim()) {
      setDecisionError('Please provide remarks explaining the reason for rejection.');
      return;
    }

    setDecisionLoading(true);

    try {
      const res = await principalReviewApplicationApi(selectedApp.applicationId, {
        action,
        remarks: remarks.trim() || undefined,
      });

      if (res.success) {
        setSuccessMsg(`Leave request ${selectedApp.applicationId} ${action === 'APPROVE' ? 'approved successfully' : 'rejected'}.`);
        setSelectedApp(null);
        fetchPendingRequests();
        setTimeout(() => setSuccessMsg(null), 4000);
      } else {
        setDecisionError(res.message || 'Could not process decision.');
      }
    } catch (err) {
      setDecisionError(err.message || 'Error processing decision.');
    } finally {
      setDecisionLoading(false);
    }
  };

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

  return (
    <DashboardShell>
      <div className="space-y-6">
        {/* Success Alert */}
        {successMsg && (
          <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* TOP SECTION: Two cards side by side */}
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
                  <span className="text-gray-500 font-medium">Office</span>
                  <span className="col-span-2 text-gray-800 font-medium">{user?.department || 'Administrative Office'}</span>
                </div>
                <div className="py-2.5 grid grid-cols-3">
                  <span className="text-gray-500 font-medium">Role / Title</span>
                  <span className="col-span-2 text-gray-800 font-medium">{user?.designation || 'Principal'}</span>
                </div>
                <div className="py-2.5 grid grid-cols-3">
                  <span className="text-gray-500 font-medium">Email ID</span>
                  <span className="col-span-2 text-gray-800 font-medium">{user?.email || '—'}</span>
                </div>
              </div>
            </div>
            <div className="pt-3 mt-2 border-t border-gray-100 flex items-center justify-between text-xs text-gray-500">
              <span>Authority: <strong className="text-gray-700">Final Leave Approval & Institutional Oversight</strong></span>
              <Link to="/profile" className="text-[#0d9488] font-semibold hover:underline">
                View My Profile →
              </Link>
            </div>
          </div>

          {/* RIGHT CARD: College Administration Overview */}
          <div className="bg-white rounded-xl shadow-xs border border-gray-200 p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between border-b border-gray-100 pb-3 mb-4">
                <h2 className="text-base font-bold text-[#0f2b48]">
                  College Leave Overview
                </h2>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-[#0f2b48] border border-blue-200">
                  Campus Administration
                </span>
              </div>

              <div className="space-y-2.5 text-xs">
                <div className="flex items-center justify-between p-3 rounded-lg bg-orange-50/60 border border-orange-200">
                  <div>
                    <span className="font-bold text-gray-800 block">Leave Requests Waiting for Final Approval</span>
                    <span className="text-gray-500 text-[11px]">Recommended by HODs, waiting for your decision</span>
                  </div>
                  <Link
                    to="/leave/principal-approvals"
                    className="px-3 py-1 bg-[#ea580c] hover:bg-[#c2410c] text-white font-bold rounded-lg shadow-2xs text-xs"
                  >
                    {totalPending} Waiting
                  </Link>
                </div>

                <div className="flex items-center justify-between p-2.5 rounded-lg bg-gray-50 border border-gray-200">
                  <span className="font-medium text-gray-700">Faculty Directory & Profiles</span>
                  <Link to="/faculty-directory" className="text-[#0d9488] font-semibold hover:underline">
                    View Roster →
                  </Link>
                </div>

                <div className="flex items-center justify-between p-2.5 rounded-lg bg-gray-50 border border-gray-200">
                  <span className="font-medium text-gray-700">Register New Faculty Account</span>
                  <Link to="/create-account" className="text-[#0d9488] font-semibold hover:underline">
                    Register Faculty →
                  </Link>
                </div>

                <div className="flex items-center justify-between p-2.5 rounded-lg bg-gray-50 border border-gray-200">
                  <span className="font-medium text-gray-700">Annual Leave Policy & Entitlement</span>
                  <Link to="/leave-policy" className="text-[#0d9488] font-semibold hover:underline">
                    Configure Policy →
                  </Link>
                </div>

                <div className="flex items-center justify-between p-2.5 rounded-lg bg-gray-50 border border-gray-200">
                  <span className="font-medium text-gray-700">Campus-Wide Absence Register</span>
                  <Link to="/absences/all" className="text-[#0d9488] font-semibold hover:underline">
                    Check Absences →
                  </Link>
                </div>
              </div>
            </div>

            <div className="pt-3 mt-3 border-t border-gray-100 flex items-center justify-between text-xs text-gray-500">
              <span>Leave balance deductions only occur after Principal approval.</span>
              <Link to="/leave/principal-approvals" className="text-[#0d9488] font-semibold hover:underline">
                Open Approvals Desk →
              </Link>
            </div>
          </div>
        </div>

        {/* BOTTOM SECTION: Requests Waiting for Principal Approval */}
        <div className="bg-white rounded-xl shadow-xs border border-gray-200 p-6">
          <div className="flex items-center justify-between border-b border-gray-100 pb-4 mb-4">
            <div>
              <h2 className="text-base font-bold text-[#0f2b48]">
                Leave Requests Waiting for Principal Approval ({totalPending})
              </h2>
              <p className="text-xs text-gray-500 mt-0.5">
                Review applications endorsed by HODs and approve or reject them.
              </p>
            </div>
            <Link
              to="/leave/principal-approvals"
              className="text-xs font-semibold text-[#0d9488] hover:text-[#0f766e] flex items-center gap-1"
            >
              <span>View All College Requests</span>
              <span>→</span>
            </Link>
          </div>

          {loading ? (
            <div className="py-12 text-center text-xs text-gray-400">Loading pending applications...</div>
          ) : pendingApps.length === 0 ? (
            <div className="py-12 text-center text-gray-500 text-xs">
              <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
              <p className="font-semibold text-gray-700 mb-1">All caught up!</p>
              <p className="text-gray-400">No leave requests are currently waiting for Principal approval.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-gray-200 text-gray-600 bg-gray-50/50">
                    <th className="py-3 px-3 font-semibold">Request #</th>
                    <th className="py-3 px-3 font-semibold">Faculty Name</th>
                    <th className="py-3 px-3 font-semibold">Department</th>
                    <th className="py-3 px-3 font-semibold">Leave Type</th>
                    <th className="py-3 px-3 font-semibold">Dates</th>
                    <th className="py-3 px-3 font-semibold text-center">Days</th>
                    <th className="py-3 px-3 font-semibold">HOD Note</th>
                    <th className="py-3 px-3 font-semibold text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {pendingApps.map((app) => (
                    <tr key={app._id} className="hover:bg-gray-50/80 transition-colors">
                      <td className="py-3 px-3 font-mono font-bold text-gray-800">
                        {app.applicationId}
                      </td>
                      <td className="py-3 px-3 font-semibold text-gray-800">
                        {app.user?.name || app.userName || 'Faculty'}
                        <span className="block text-[11px] text-gray-400 font-normal">
                          {app.user?.employeeId || app.employeeId}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-gray-700">
                        {app.user?.department || app.department || '—'}
                      </td>
                      <td className="py-3 px-3 text-gray-800">
                        {formatCategory(app.category)}
                      </td>
                      <td className="py-3 px-3 text-gray-700 whitespace-nowrap">
                        {new Date(app.startDate).toLocaleDateString('en-IN')} &rarr; {new Date(app.endDate).toLocaleDateString('en-IN')}
                      </td>
                      <td className="py-3 px-3 text-center font-bold text-gray-800">
                        {app.days}
                      </td>
                      <td className="py-3 px-3 text-gray-600 max-w-xs truncate">
                        {app.hodRemarks || <span className="text-gray-400 italic">Recommended</span>}
                      </td>
                      <td className="py-3 px-3 text-center">
                        <button
                          type="button"
                          onClick={() => handleOpenDecision(app)}
                          className="px-3 py-1.5 bg-[#0d9488] hover:bg-[#0f766e] text-white text-xs font-semibold rounded-lg shadow-2xs transition-colors cursor-pointer"
                        >
                          Review & Decide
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

      {/* DECISION MODAL */}
      {selectedApp && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-lg max-w-lg w-full p-6 relative">
            <button
              onClick={() => setSelectedApp(null)}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-base font-bold text-[#0f2b48] mb-4">
              Final Approval Decision: {selectedApp.applicationId}
            </h3>

            {decisionError && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-lg">
                {decisionError}
              </div>
            )}

            <div className="space-y-3 text-xs text-gray-700 divide-y divide-gray-100 max-h-[60vh] overflow-y-auto pr-1">
              <div className="grid grid-cols-2 gap-2 pt-2">
                <div>
                  <span className="text-gray-400 block font-medium">Faculty</span>
                  <span className="font-semibold text-gray-800">{selectedApp.user?.name || selectedApp.userName}</span>
                </div>
                <div>
                  <span className="text-gray-400 block font-medium">Department</span>
                  <span className="font-semibold text-gray-800">{selectedApp.user?.department || selectedApp.department}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-2">
                <div>
                  <span className="text-gray-400 block font-medium">Leave Type & Days</span>
                  <span className="font-semibold text-gray-800">
                    {formatCategory(selectedApp.category)} ({selectedApp.days} Days)
                  </span>
                </div>
                <div>
                  <span className="text-gray-400 block font-medium">Leave Dates</span>
                  <span className="font-semibold text-gray-800">
                    {new Date(selectedApp.startDate).toLocaleDateString('en-IN')} &rarr; {new Date(selectedApp.endDate).toLocaleDateString('en-IN')}
                  </span>
                </div>
              </div>

              <div className="pt-2">
                <span className="text-gray-400 block font-medium">Faculty's Reason</span>
                <p className="mt-1 p-2 bg-gray-50 rounded border border-gray-200 text-gray-800">
                  {selectedApp.reason || 'None provided'}
                </p>
              </div>

              <div className="pt-2">
                <span className="text-gray-400 block font-medium">HOD Recommendation Remarks</span>
                <p className="mt-1 p-2 bg-emerald-50/50 rounded border border-emerald-200 text-emerald-800">
                  {selectedApp.hodRemarks || 'Recommended without additional notes.'}
                </p>
              </div>
            </div>

            <form onSubmit={handleDecisionSubmit} className="mt-5 space-y-4 pt-3 border-t border-gray-100">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                  Final Decision <span className="text-red-500">*</span>
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setDecision('APPROVED')}
                    className={`py-2 px-3 rounded-lg border text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
                      decision === 'APPROVED'
                        ? 'bg-emerald-50 border-emerald-500 text-emerald-800 ring-1 ring-emerald-500'
                        : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50'
                    }`}
                  >
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>Approve Request</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDecision('REJECTED')}
                    className={`py-2 px-3 rounded-lg border text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
                      decision === 'REJECTED'
                        ? 'bg-red-50 border-red-500 text-red-800 ring-1 ring-red-500'
                        : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50'
                    }`}
                  >
                    <X className="w-4 h-4 text-red-600" />
                    <span>Reject Request</span>
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Principal Remarks / Notes {decision === 'REJECTED' && <span className="text-red-500">*</span>}
                </label>
                <textarea
                  rows="2"
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder={decision === 'REJECTED' ? 'Please provide the reason for rejection...' : 'Optional approval remarks...'}
                  className="w-full bg-white border border-gray-300 rounded-lg p-2 text-xs text-gray-800 focus:outline-hidden focus:border-[#0d9488]"
                  required={decision === 'REJECTED'}
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedApp(null)}
                  disabled={decisionLoading}
                  className="px-3.5 py-2 border border-gray-300 text-gray-700 hover:bg-gray-50 text-xs font-semibold rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={decisionLoading}
                  className={`px-4 py-2 text-white text-xs font-semibold rounded-lg shadow-xs transition-colors ${
                    decision === 'APPROVED'
                      ? 'bg-[#0d9488] hover:bg-[#0f766e]'
                      : 'bg-[#dc2626] hover:bg-[#b91c1c]'
                  }`}
                >
                  {decisionLoading ? 'Processing...' : decision === 'APPROVED' ? 'Confirm Approval' : 'Confirm Rejection'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
