import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import DashboardShell from '../../layouts/DashboardShell';
import { 
  getPendingPrincipalApplicationsApi, 
  getAllApplicationsApi, 
  principalReviewApplicationApi 
} from '../../services/api';
import { 
  CheckCircle2, 
  AlertCircle, 
  X, 
  ArrowLeft, 
  RefreshCw,
  XCircle,
  FileText
} from 'lucide-react';

const DEPARTMENTS = ['ALL', 'CSE', 'ECE', 'MECH', 'CIVIL', 'EEE'];
const STATUSES = ['ALL', 'PENDING_PRINCIPAL', 'PENDING_HOD', 'APPROVED', 'REJECTED_BY_PRINCIPAL', 'REJECTED_BY_HOD'];

export default function PrincipalApprovals() {
  const [activeTab, setActiveTab] = useState('PENDING'); // PENDING or ARCHIVES
  const [applications, setApplications] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);

  // Filters for Archive
  const [selectedDept, setSelectedDept] = useState('ALL');
  const [selectedStatus, setSelectedStatus] = useState('ALL');
  const [staffIdSearch, setStaffIdSearch] = useState('');

  // Decision Modal State
  const [selectedApp, setSelectedApp] = useState(null);
  const [decision, setDecision] = useState('APPROVED');
  const [remarks, setRemarks] = useState('');
  const [decisionLoading, setDecisionLoading] = useState(false);
  const [decisionError, setDecisionError] = useState(null);

  useEffect(() => {
    fetchApplications();
  }, [activeTab, page, selectedDept, selectedStatus]);

  const fetchApplications = async () => {
    setLoading(true);
    setError(null);
    try {
      let res;
      if (activeTab === 'PENDING') {
        res = await getPendingPrincipalApplicationsApi({ page, limit: 10 });
      } else {
        res = await getAllApplicationsApi({
          department: selectedDept,
          status: selectedStatus,
          staffId: staffIdSearch,
          page,
          limit: 10,
        });
      }

      if (res.success) {
        setApplications(res.applications || []);
        setTotal(res.total || 0);
        setTotalPages(res.totalPages || 1);
      } else {
        setError(res.message || 'Could not load applications.');
      }
    } catch (err) {
      setError(err.message || 'Error communicating with server.');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenDecisionModal = (app, initialDecision = 'APPROVED') => {
    setSelectedApp(app);
    setDecision(initialDecision);
    setRemarks('');
    setDecisionError(null);
  };

  const handleDecisionSubmit = async (e) => {
    e.preventDefault();
    setDecisionError(null);

    if (decision === 'REJECTED' && (!remarks || !remarks.trim())) {
      setDecisionError('Please provide remarks explaining why this request is rejected.');
      return;
    }

    setDecisionLoading(true);
    try {
      const res = await principalReviewApplicationApi(selectedApp._id, {
        decision,
        remarks: remarks.trim(),
      });

      if (res.success) {
        setSuccessMsg(
          `Leave request ${selectedApp.applicationId} ${decision === 'APPROVED' ? 'approved and leave balance updated' : 'rejected'}.`
        );
        setSelectedApp(null);
        fetchApplications();
        setTimeout(() => setSuccessMsg(null), 4000);
      } else {
        setDecisionError(res.message || 'Could not record decision.');
      }
    } catch (err) {
      setDecisionError(err.message || 'Error communicating with server.');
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

  const getStatusBadge = (status) => {
    switch (status) {
      case 'PENDING_HOD':
        return (
          <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-orange-100 text-[#ea580c] border border-orange-200">
            Waiting for HOD
          </span>
        );
      case 'PENDING_PRINCIPAL':
        return (
          <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-blue-100 text-[#0f2b48] border border-blue-200">
            Waiting for Principal
          </span>
        );
      case 'APPROVED':
        return (
          <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 text-[#16a34a] border border-emerald-200">
            Approved
          </span>
        );
      case 'REJECTED_BY_HOD':
        return (
          <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-red-100 text-[#dc2626] border border-red-200">
            Rejected by HOD
          </span>
        );
      case 'REJECTED_BY_PRINCIPAL':
        return (
          <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-red-100 text-[#dc2626] border border-red-200">
            Rejected by Principal
          </span>
        );
      default:
        return (
          <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-gray-100 text-gray-700">
            {status}
          </span>
        );
    }
  };

  return (
    <DashboardShell>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <Link
              to="/dashboard/principal"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-500 hover:text-[#0f2b48] mb-1.5"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Dashboard
            </Link>
            <h1 className="text-xl sm:text-2xl font-bold text-[#0f2b48]">
              Principal Leave Approvals
            </h1>
            <p className="text-xs text-gray-500 mt-0.5">
              Review leave requests recommended by HODs across all departments and give final approval.
            </p>
          </div>

          <button
            onClick={fetchApplications}
            disabled={loading}
            className="p-2 rounded-lg border border-gray-300 text-gray-600 hover:bg-gray-100 transition-colors w-fit cursor-pointer"
            title="Refresh"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>

        {/* Tab Selection */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              setActiveTab('PENDING');
              setPage(1);
            }}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              activeTab === 'PENDING'
                ? 'bg-[#0f2b48] text-white shadow-xs'
                : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'
            }`}
          >
            Waiting for Principal Decision ({activeTab === 'PENDING' ? total : '...'})
          </button>
          <button
            onClick={() => {
              setActiveTab('ARCHIVES');
              setPage(1);
            }}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              activeTab === 'ARCHIVES'
                ? 'bg-[#0f2b48] text-white shadow-xs'
                : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'
            }`}
          >
            All College Requests
          </button>
        </div>

        {/* Archive Filters */}
        {activeTab === 'ARCHIVES' && (
          <div className="bg-white border border-gray-200 rounded-xl p-4 shadow-xs grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
            <div>
              <label className="block text-gray-600 font-semibold mb-1">Department</label>
              <select
                value={selectedDept}
                onChange={(e) => setSelectedDept(e.target.value)}
                className="w-full bg-white border border-gray-300 rounded-lg px-2.5 py-1.5"
              >
                {DEPARTMENTS.map((dept) => (
                  <option key={dept} value={dept}>{dept}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-gray-600 font-semibold mb-1">Status</label>
              <select
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
                className="w-full bg-white border border-gray-300 rounded-lg px-2.5 py-1.5"
              >
                {STATUSES.map((st) => (
                  <option key={st} value={st}>{st}</option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-gray-600 font-semibold mb-1">Search Staff ID</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="e.g. EMP-1001"
                  value={staffIdSearch}
                  onChange={(e) => setStaffIdSearch(e.target.value)}
                  className="flex-1 bg-white border border-gray-300 rounded-lg px-2.5 py-1.5 text-xs"
                />
                <button
                  onClick={() => {
                    setPage(1);
                    fetchApplications();
                  }}
                  className="px-3 py-1.5 bg-[#0f2b48] text-white rounded-lg font-semibold cursor-pointer"
                >
                  Search
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Alerts */}
        {successMsg && (
          <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs flex items-center justify-between">
            <span className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              {successMsg}
            </span>
            <button onClick={() => setSuccessMsg(null)} className="text-emerald-700 hover:text-emerald-900 cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {error && (
          <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Table Card */}
        <div className="bg-white rounded-xl shadow-xs border border-gray-200 overflow-hidden">
          <div className="p-4 border-b border-gray-100 flex items-center justify-between text-xs text-gray-500">
            <span className="font-semibold text-gray-800">
              {activeTab === 'PENDING' ? 'Requests Waiting for Final Decision' : 'College Records'} ({total})
            </span>
            <span>Page {page} of {totalPages}</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200 text-gray-600 font-semibold">
                  <th className="py-3 px-4">Faculty Member</th>
                  <th className="py-3 px-4">Department</th>
                  <th className="py-3 px-4">Request #</th>
                  <th className="py-3 px-4">Leave Type</th>
                  <th className="py-3 px-4">Dates</th>
                  <th className="py-3 px-4 text-center">Days</th>
                  <th className="py-3 px-4">HOD Note</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {loading ? (
                  <tr>
                    <td colSpan="9" className="py-12 text-center text-gray-400">
                      Loading leave requests...
                    </td>
                  </tr>
                ) : applications.length === 0 ? (
                  <tr>
                    <td colSpan="9" className="py-12 text-center text-gray-400">
                      {activeTab === 'PENDING'
                        ? 'No leave requests are currently waiting for Principal approval.'
                        : 'No records found.'}
                    </td>
                  </tr>
                ) : (
                  applications.map((app) => (
                    <tr key={app._id} className="hover:bg-gray-50/70 transition-colors">
                      <td className="py-3 px-4">
                        <strong className="text-gray-800 block">{app.applicantName || app.userName}</strong>
                        <span className="text-[11px] text-gray-400">{app.applicantStaffId || app.employeeId}</span>
                      </td>
                      <td className="py-3 px-4 text-gray-700">
                        {app.department || '—'}
                      </td>
                      <td className="py-3 px-4 font-mono font-bold text-gray-800">
                        {app.applicationId}
                      </td>
                      <td className="py-3 px-4 text-gray-800">
                        {formatCategory(app.category)}
                      </td>
                      <td className="py-3 px-4 text-gray-600 whitespace-nowrap">
                        {new Date(app.startDate).toLocaleDateString('en-IN')} &rarr; {new Date(app.endDate).toLocaleDateString('en-IN')}
                      </td>
                      <td className="py-3 px-4 text-center font-bold text-gray-800">
                        {app.days}
                      </td>
                      <td className="py-3 px-4 text-gray-600 max-w-xs truncate">
                        {app.hodRemarks || <span className="text-gray-400 italic">Recommended</span>}
                      </td>
                      <td className="py-3 px-4 text-center">
                        {getStatusBadge(app.status)}
                      </td>
                      <td className="py-3 px-4 text-center">
                        {app.status === 'PENDING_PRINCIPAL' ? (
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              onClick={() => handleOpenDecisionModal(app, 'APPROVED')}
                              className="px-2.5 py-1 bg-[#0d9488] hover:bg-[#0f766e] text-white font-semibold text-xs rounded transition-colors cursor-pointer"
                            >
                              Approve
                            </button>
                            <button
                              onClick={() => handleOpenDecisionModal(app, 'REJECTED')}
                              className="px-2.5 py-1 bg-[#dc2626] hover:bg-[#b91c1c] text-white font-semibold text-xs rounded transition-colors cursor-pointer"
                            >
                              Reject
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => handleOpenDecisionModal(app, 'VIEW')}
                            className="px-3 py-1 bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-semibold rounded cursor-pointer"
                          >
                            View
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="p-4 border-t border-gray-100 flex items-center justify-between text-xs">
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="px-3 py-1.5 border border-gray-300 rounded text-gray-700 hover:bg-gray-50 disabled:opacity-40"
              >
                Previous
              </button>
              <span className="text-gray-500">
                Page {page} of {totalPages}
              </span>
              <button
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="px-3 py-1.5 border border-gray-300 rounded text-gray-700 hover:bg-gray-50 disabled:opacity-40"
              >
                Next
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Decision Modal */}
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
              Final Decision: {selectedApp.applicationId} — {selectedApp.applicantName || selectedApp.userName}
            </h3>

            {decisionError && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-lg">
                {decisionError}
              </div>
            )}

            <div className="space-y-3 text-xs text-gray-700 divide-y divide-gray-100 max-h-[60vh] overflow-y-auto pr-1">
              <div className="grid grid-cols-2 gap-2 pt-2">
                <div>
                  <span className="text-gray-400 block font-medium">Faculty Member</span>
                  <strong className="text-gray-800">{selectedApp.applicantName || selectedApp.userName}</strong>
                </div>
                <div>
                  <span className="text-gray-400 block font-medium">Department</span>
                  <strong className="text-gray-800">{selectedApp.department || '—'}</strong>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-2">
                <div>
                  <span className="text-gray-400 block font-medium">Leave Type & Days</span>
                  <strong className="text-gray-800">{formatCategory(selectedApp.category)} ({selectedApp.days} Days)</strong>
                </div>
                <div>
                  <span className="text-gray-400 block font-medium">Dates</span>
                  <strong className="text-gray-800">
                    {new Date(selectedApp.startDate).toLocaleDateString('en-IN')} &rarr; {new Date(selectedApp.endDate).toLocaleDateString('en-IN')}
                  </strong>
                </div>
              </div>

              <div className="pt-2">
                <span className="text-gray-400 block font-medium">Reason for Leave</span>
                <p className="mt-1 p-2 bg-gray-50 rounded border border-gray-200 text-gray-800">
                  {selectedApp.reason || 'None provided'}
                </p>
              </div>

              <div className="pt-2">
                <span className="text-gray-400 block font-medium">HOD Recommendation</span>
                <p className="mt-1 p-2 bg-emerald-50 rounded border border-emerald-200 text-emerald-800">
                  {selectedApp.hodRemarks || 'Recommended without notes.'}
                </p>
              </div>
            </div>

            {selectedApp.status === 'PENDING_PRINCIPAL' ? (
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
                      <span>Approve</span>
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
                      <XCircle className="w-4 h-4 text-red-600" />
                      <span>Reject</span>
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Principal Remarks {decision === 'REJECTED' && <span className="text-red-500">* (Reason is required)</span>}
                  </label>
                  <textarea
                    rows="2"
                    value={remarks}
                    onChange={(e) => setRemarks(e.target.value)}
                    placeholder={decision === 'REJECTED' ? 'Reason for rejection...' : 'Optional approval remarks...'}
                    className="w-full bg-white border border-gray-300 rounded-lg p-2 text-xs text-gray-800 focus:outline-hidden focus:border-[#0d9488]"
                    required={decision === 'REJECTED'}
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2">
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
            ) : (
              <div className="pt-3 border-t border-gray-100 flex justify-end">
                <button
                  type="button"
                  onClick={() => setSelectedApp(null)}
                  className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-semibold rounded-lg cursor-pointer"
                >
                  Close
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
