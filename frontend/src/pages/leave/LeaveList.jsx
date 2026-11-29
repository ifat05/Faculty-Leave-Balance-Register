import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import DashboardShell from '../../layouts/DashboardShell';
import { getMyLeaveApplicationsApi } from '../../services/api';
import { 
  Plus, 
  Eye, 
  X, 
  CheckCircle2, 
  AlertCircle, 
  ArrowLeft,
  RefreshCw,
  FileText,
  Calendar
} from 'lucide-react';

const STATUS_TABS = [
  { key: 'ALL', label: 'All Requests' },
  { key: 'PENDING_HOD', label: 'Waiting for HOD' },
  { key: 'PENDING_PRINCIPAL', label: 'Waiting for Principal' },
  { key: 'APPROVED', label: 'Approved' },
  { key: 'REJECTED_BY_HOD', label: 'Rejected by HOD' },
  { key: 'REJECTED_BY_PRINCIPAL', label: 'Rejected by Principal' },
];

export default function LeaveList() {
  const [applications, setApplications] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Modal detail state
  const [selectedApp, setSelectedApp] = useState(null);

  useEffect(() => {
    fetchApplications();
  }, [statusFilter, page]);

  const fetchApplications = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await getMyLeaveApplicationsApi({
        status: statusFilter,
        page,
        limit: 10,
      });

      if (res.success) {
        setApplications(res.applications || []);
        setTotal(res.total || 0);
        setTotalPages(res.totalPages || 1);
      } else {
        setError(res.message || 'Could not load your leave requests.');
      }
    } catch (err) {
      setError(err.message || 'Error connecting to server.');
    } finally {
      setLoading(false);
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
        {/* Top Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <Link
              to="/dashboard/faculty"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-500 hover:text-[#0f2b48] mb-1.5"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Dashboard
            </Link>
            <h1 className="text-xl sm:text-2xl font-bold text-[#0f2b48]">
              My Leave Requests
            </h1>
            <p className="text-xs text-gray-500 mt-0.5">
              Review all your submitted leave requests and track their status.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={fetchApplications}
              disabled={loading}
              className="p-2 rounded-lg border border-gray-300 text-gray-600 hover:bg-gray-100 transition-colors cursor-pointer"
              title="Refresh requests"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>

            <Link
              to="/leave/apply"
              className="inline-flex items-center gap-1.5 text-xs font-semibold px-4 py-2 rounded-lg bg-[#0d9488] hover:bg-[#0f766e] text-white shadow-xs transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Apply for Leave</span>
            </Link>
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs font-medium">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab.key}
              onClick={() => {
                setStatusFilter(tab.key);
                setPage(1);
              }}
              className={`px-3.5 py-1.5 rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                statusFilter === tab.key
                  ? 'bg-[#0f2b48] text-white font-semibold'
                  : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Error Alert */}
        {error && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Table Card */}
        <div className="bg-white rounded-xl shadow-xs border border-gray-200 overflow-hidden">
          <div className="p-4 border-b border-gray-100 flex items-center justify-between text-xs text-gray-500">
            <span className="font-semibold text-gray-800">
              Total Records: {total}
            </span>
            <span>Page {page} of {totalPages}</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200 text-gray-600 font-semibold">
                  <th className="py-3 px-4">Request #</th>
                  <th className="py-3 px-4">Leave Type</th>
                  <th className="py-3 px-4">Dates</th>
                  <th className="py-3 px-4 text-center">Days</th>
                  <th className="py-3 px-4 text-center">Classes Adjusted</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4">Submitted On</th>
                  <th className="py-3 px-4 text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {loading ? (
                  <tr>
                    <td colSpan="8" className="py-12 text-center text-gray-400">
                      Loading your leave requests...
                    </td>
                  </tr>
                ) : applications.length === 0 ? (
                  <tr>
                    <td colSpan="8" className="py-12 text-center text-gray-400">
                      No leave requests found for this filter.
                    </td>
                  </tr>
                ) : (
                  applications.map((app) => (
                    <tr key={app._id} className="hover:bg-gray-50/70 transition-colors">
                      <td className="py-3 px-4 font-mono font-bold text-gray-800">
                        {app.applicationId}
                      </td>
                      <td className="py-3 px-4 font-medium text-gray-800">
                        {formatCategory(app.category)}
                      </td>
                      <td className="py-3 px-4 text-gray-600 whitespace-nowrap">
                        {new Date(app.startDate).toLocaleDateString('en-IN')} &rarr; {new Date(app.endDate).toLocaleDateString('en-IN')}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span className="font-bold text-gray-800">{app.days}</span>
                        {app.lopDays > 0 && (
                          <span className="block text-[10px] text-amber-700 font-medium">
                            ({app.paidDays || 0} Paid + {app.lopDays} LOP)
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-center text-gray-600">
                        {app.classesToAdjust || 0}
                      </td>
                      <td className="py-3 px-4 text-center">
                        {getStatusBadge(app.status)}
                      </td>
                      <td className="py-3 px-4 text-gray-500 whitespace-nowrap">
                        {app.createdAt ? new Date(app.createdAt).toLocaleDateString('en-IN') : '—'}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <button
                          type="button"
                          onClick={() => setSelectedApp(app)}
                          className="inline-flex items-center justify-center w-7 h-7 rounded-full text-[#0d9488] hover:bg-teal-50 border border-teal-200 transition-colors cursor-pointer"
                          title="View Details"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="p-4 border-t border-gray-100 flex items-center justify-between text-xs">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="px-3 py-1.5 border border-gray-300 rounded text-gray-700 hover:bg-gray-50 disabled:opacity-40"
              >
                Previous
              </button>
              <span className="text-gray-500">
                Page {page} of {totalPages}
              </span>
              <button
                type="button"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="px-3 py-1.5 border border-gray-300 rounded text-gray-700 hover:bg-gray-50 disabled:opacity-40"
              >
                Next
              </button>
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
                Leave Request: {selectedApp.applicationId}
              </h3>
            </div>

            <div className="space-y-3 text-xs text-gray-700 divide-y divide-gray-100 max-h-[70vh] overflow-y-auto pr-1">
              <div className="grid grid-cols-2 gap-2 pt-2">
                <div>
                  <span className="text-gray-400 block font-medium">Leave Type</span>
                  <span className="font-semibold text-gray-800">{formatCategory(selectedApp.category)}</span>
                </div>
                <div>
                  <span className="text-gray-400 block font-medium">Days Requested</span>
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
                    {new Date(selectedApp.startDate).toLocaleDateString('en-IN')}
                  </span>
                </div>
                <div>
                  <span className="text-gray-400 block font-medium">To Date</span>
                  <span className="font-semibold text-gray-800">
                    {new Date(selectedApp.endDate).toLocaleDateString('en-IN')}
                  </span>
                </div>
              </div>

              <div className="pt-2">
                <span className="text-gray-400 block font-medium">Reason</span>
                <p className="mt-1 p-2 bg-gray-50 rounded border border-gray-200 text-gray-800">
                  {selectedApp.reason || 'None provided'}
                </p>
              </div>

              <div className="pt-2">
                <span className="text-gray-400 block font-medium mb-1">
                  Adjusted Work / Classes ({selectedApp.classesToAdjust || 0})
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

              <div className="pt-2">
                <span className="text-gray-400 block font-medium mb-1">Status</span>
                <div>{getStatusBadge(selectedApp.status)}</div>
                {selectedApp.hodRemarks && (
                  <p className="mt-1.5 text-gray-600"><strong>HOD Note:</strong> {selectedApp.hodRemarks}</p>
                )}
                {selectedApp.principalRemarks && (
                  <p className="mt-1 text-gray-600"><strong>Principal Note:</strong> {selectedApp.principalRemarks}</p>
                )}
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
