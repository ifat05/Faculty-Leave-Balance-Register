import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import DashboardShell from '../../layouts/DashboardShell';
import {
  getMyAbsencesApi,
  getAbsenceRemindersApi,
} from '../../services/api';
import {
  CalendarX2,
  Clock,
  AlertCircle,
  FileText,
  Mail,
  Send,
  Calendar,
  X,
  ExternalLink,
  CheckCircle2,
  ArrowLeft,
  RefreshCw,
  Ban
} from 'lucide-react';

export default function FacultyAbsences() {
  const navigate = useNavigate();

  // Active section tab: 'UNAPPLIED' or 'CANCELLED'
  const [activeTab, setActiveTab] = useState('UNAPPLIED');

  const [absences, setAbsences] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const limit = 15;

  // Reminders Modal
  const [selectedAbsence, setSelectedAbsence] = useState(null);
  const [reminders, setReminders] = useState([]);
  const [loadingReminders, setLoadingReminders] = useState(false);

  useEffect(() => {
    fetchAbsences();
  }, [activeTab, page]);

  const fetchAbsences = async () => {
    setLoading(true);
    // Fetch only the active tab status: UNAPPLIED or CANCELLED
    const res = await getMyAbsencesApi({
      status: activeTab,
      page,
      limit,
    });
    if (res.success) {
      setAbsences(res.absences || []);
      setTotal(res.total || 0);
    } else {
      setAbsences([]);
      setTotal(0);
    }
    setLoading(false);
  };

  const openRemindersModal = async (absence) => {
    setSelectedAbsence(absence);
    setLoadingReminders(true);
    const res = await getAbsenceRemindersApi(absence._id);
    if (res.success) {
      setReminders(res.reminders || []);
    } else {
      setReminders([]);
    }
    setLoadingReminders(false);
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '—';
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-IN', {
      timeZone: 'Asia/Kolkata',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  };

  const formatDateTime = (dateStr) => {
    if (!dateStr) return '—';
    const d = new Date(dateStr);
    return d.toLocaleString('en-IN', {
      timeZone: 'Asia/Kolkata',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getReminderStatusBadge = (status) => {
    switch (status) {
      case 'SENT':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-[#16a34a] border border-emerald-200">
            <CheckCircle2 className="w-3 h-3" />
            Sent
          </span>
        );
      case 'PENDING':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-orange-100 text-[#ea580c] border border-orange-200">
            <Clock className="w-3 h-3" />
            Scheduled
          </span>
        );
      case 'DISPATCHING':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-blue-100 text-[#0f2b48] border border-blue-200">
            Dispatching
          </span>
        );
      case 'FAILED':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-red-100 text-[#dc2626] border border-red-200">
            <AlertCircle className="w-3 h-3" />
            Failed
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-700">
            {status}
          </span>
        );
    }
  };

  const handleApplyClick = (absence) => {
    const dateFormatted = new Date(absence.absenceDate).toISOString().slice(0, 10);
    navigate(`/leave/apply?startDate=${dateFormatted}&endDate=${dateFormatted}`);
  };

  return (
    <DashboardShell>
      <div className="space-y-6">
        {/* Header Breadcrumb & Controls */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <Link
              to="/dashboard/faculty"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-500 hover:text-[#0f2b48] mb-1.5"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Dashboard
            </Link>
            <h1 className="text-xl sm:text-2xl font-bold text-[#0f2b48] flex items-center gap-2">
              <CalendarX2 className="w-6 h-6 text-[#0d9488]" />
              My Absences
            </h1>
            <p className="text-xs text-gray-500 mt-0.5">
              Review unapplied absence dates requiring your action and view cancelled leave records.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={fetchAbsences}
              disabled={loading}
              className="p-2 rounded-lg border border-gray-300 text-gray-600 hover:bg-gray-100 transition-colors cursor-pointer"
              title="Refresh list"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>

            <Link
              to="/leave/apply"
              className="inline-flex items-center gap-1.5 text-xs font-semibold px-4 py-2 rounded-lg bg-[#0d9488] hover:bg-[#0f766e] text-white shadow-xs transition-colors"
            >
              Apply for Leave
            </Link>
          </div>
        </div>

        {/* ONLY TWO SECTION TABS (Follows requirements exactly) */}
        <div className="flex items-center gap-2 border-b border-gray-200 pb-2">
          <button
            onClick={() => {
              setActiveTab('UNAPPLIED');
              setPage(1);
            }}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer flex items-center gap-2 ${
              activeTab === 'UNAPPLIED'
                ? 'bg-[#0f2b48] text-white shadow-xs'
                : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'
            }`}
          >
            <AlertCircle className="w-4 h-4 text-[#ea580c]" />
            <span>Unapplied Leave (Action Required)</span>
            <span className={`px-2 py-0.2 rounded-full text-[11px] font-bold ${
              activeTab === 'UNAPPLIED' ? 'bg-[#ea580c] text-white' : 'bg-gray-100 text-gray-700'
            }`}>
              {activeTab === 'UNAPPLIED' ? total : '...'}
            </span>
          </button>

          <button
            onClick={() => {
              setActiveTab('CANCELLED');
              setPage(1);
            }}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer flex items-center gap-2 ${
              activeTab === 'CANCELLED'
                ? 'bg-[#0f2b48] text-white shadow-xs'
                : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'
            }`}
          >
            <Ban className="w-4 h-4 text-gray-400" />
            <span>Cancelled Leave</span>
            <span className={`px-2 py-0.2 rounded-full text-[11px] font-bold ${
              activeTab === 'CANCELLED' ? 'bg-gray-700 text-white' : 'bg-gray-100 text-gray-700'
            }`}>
              {activeTab === 'CANCELLED' ? total : '...'}
            </span>
          </button>
        </div>

        {/* SECTION A: UNAPPLIED LEAVE (ACTION REQUIRED) */}
        {activeTab === 'UNAPPLIED' && (
          <div className="bg-white rounded-xl shadow-xs border border-gray-200 overflow-hidden">
            <div className="p-4 border-b border-gray-100 bg-orange-50/40 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-gray-800 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-[#ea580c]" />
                  Dates Marked Absent Without Leave Request ({total})
                </h2>
                <p className="text-xs text-gray-500 mt-0.5">
                  Please submit a leave request for each date listed below to clear your pending absence reminders.
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-200 text-gray-600 font-semibold">
                    <th className="py-3 px-4">Absence Date</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Notice</th>
                    <th className="py-3 px-4">Marked By</th>
                    <th className="py-3 px-4">Remarks</th>
                    <th className="py-3 px-4">Reminders Sent</th>
                    <th className="py-3 px-4 text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {loading ? (
                    <tr>
                      <td colSpan="7" className="py-12 text-center text-gray-400">
                        Loading unapplied absences...
                      </td>
                    </tr>
                  ) : absences.length === 0 ? (
                    <tr>
                      <td colSpan="7" className="py-12 text-center text-gray-500">
                        <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
                        <p className="font-semibold text-gray-700 mb-1">
                          No unapplied leave dates found.
                        </p>
                        <p className="text-gray-400">
                          You have submitted leave requests for all recorded dates.
                        </p>
                      </td>
                    </tr>
                  ) : (
                    absences.map((absence) => (
                      <tr key={absence._id} className="hover:bg-orange-50/20 transition-colors">
                        <td className="py-3.5 px-4 font-semibold text-gray-900 whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <Calendar className="w-4 h-4 text-gray-400" />
                            <span className="text-sm font-bold text-[#0f2b48]">
                              {formatDate(absence.absenceDate)}
                            </span>
                          </div>
                        </td>

                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-orange-100 text-[#ea580c] border border-orange-200">
                            <AlertCircle className="w-3 h-3" />
                            Action Required
                          </span>
                        </td>

                        <td className="py-3.5 px-4 text-gray-700">
                          <span className="font-medium text-orange-900 block">
                            You have not submitted a leave request for this date.
                          </span>
                        </td>

                        <td className="py-3.5 px-4 text-gray-700">
                          <span className="font-semibold text-gray-800 block">
                            {absence.recordedByName}
                          </span>
                          <span className="text-[11px] text-gray-400">
                            ({absence.recordedByRole})
                          </span>
                        </td>

                        <td className="py-3.5 px-4 text-gray-600 max-w-xs truncate">
                          {absence.remarks || '—'}
                        </td>

                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => openRemindersModal(absence)}
                            className="inline-flex items-center gap-1 text-[#0d9488] hover:text-[#0f766e] font-semibold hover:underline cursor-pointer"
                          >
                            <Mail className="w-3.5 h-3.5" />
                            Reminder #{absence.currentReminderNumber} ({absence.currentAttemptNumber || 1} att)
                          </button>
                        </td>

                        <td className="py-3.5 px-4 text-center whitespace-nowrap">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleApplyClick(absence)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0d9488] hover:bg-[#0f766e] text-white text-xs font-semibold transition-colors cursor-pointer shadow-xs"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                              Apply for Leave
                            </button>
                            <button
                              type="button"
                              onClick={() => openRemindersModal(absence)}
                              className="px-2 py-1.5 rounded-lg border border-gray-200 bg-gray-50 hover:bg-gray-100 text-gray-600 text-xs font-medium cursor-pointer"
                              title="View Reminder History"
                            >
                              History
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {total > limit && (
              <div className="p-4 border-t border-gray-100 flex items-center justify-between text-xs text-gray-600">
                <span>
                  Showing {(page - 1) * limit + 1} to {Math.min(page * limit, total)} of {total} records
                </span>
                <div className="flex gap-2">
                  <button
                    disabled={page <= 1}
                    onClick={() => setPage((p) => p - 1)}
                    className="px-3 py-1 border border-gray-300 rounded text-gray-700 hover:bg-gray-50 disabled:opacity-40"
                  >
                    Previous
                  </button>
                  <button
                    disabled={page * limit >= total}
                    onClick={() => setPage((p) => p + 1)}
                    className="px-3 py-1 border border-gray-300 rounded text-gray-700 hover:bg-gray-50 disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* SECTION B: CANCELLED LEAVE */}
        {activeTab === 'CANCELLED' && (
          <div className="bg-white rounded-xl shadow-xs border border-gray-200 overflow-hidden">
            <div className="p-4 border-b border-gray-100 bg-gray-50/50 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-gray-800 flex items-center gap-1.5">
                  <Ban className="w-4 h-4 text-gray-500" />
                  Cancelled Leave Records ({total})
                </h2>
                <p className="text-xs text-gray-500 mt-0.5">
                  Leave requests and absence records that were officially cancelled.
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-200 text-gray-600 font-semibold">
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Recorded By / Cancelled By</th>
                    <th className="py-3 px-4">Cancellation Remarks</th>
                    <th className="py-3 px-4">Linked Request</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {loading ? (
                    <tr>
                      <td colSpan="5" className="py-12 text-center text-gray-400">
                        Loading cancelled records...
                      </td>
                    </tr>
                  ) : absences.length === 0 ? (
                    <tr>
                      <td colSpan="5" className="py-12 text-center text-gray-500">
                        <CheckCircle2 className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                        <p className="font-semibold text-gray-700 mb-1">
                          No cancelled leave records found.
                        </p>
                        <p className="text-gray-400">
                          There are currently no cancelled leave requests on file.
                        </p>
                      </td>
                    </tr>
                  ) : (
                    absences.map((absence) => (
                      <tr key={absence._id} className="hover:bg-gray-50/70 transition-colors">
                        <td className="py-3.5 px-4 font-semibold text-gray-900 whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <Calendar className="w-4 h-4 text-gray-400" />
                            <span className="text-sm font-bold text-gray-800">
                              {formatDate(absence.absenceDate)}
                            </span>
                          </div>
                        </td>

                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-gray-100 text-gray-700 border border-gray-200">
                            Cancelled
                          </span>
                        </td>

                        <td className="py-3.5 px-4 text-gray-700">
                          <span className="font-semibold text-gray-800 block">
                            {absence.recordedByName}
                          </span>
                          <span className="text-[11px] text-gray-400">
                            ({absence.recordedByRole})
                          </span>
                        </td>

                        <td className="py-3.5 px-4 text-gray-600">
                          {absence.remarks || 'Cancelled by administration'}
                        </td>

                        <td className="py-3.5 px-4 whitespace-nowrap">
                          {absence.leaveApplicationId ? (
                            <span className="font-mono text-[#0f2b48] font-bold">
                              {absence.leaveApplicationId}
                            </span>
                          ) : (
                            <span className="text-gray-400 italic">None</span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {total > limit && (
              <div className="p-4 border-t border-gray-100 flex items-center justify-between text-xs text-gray-600">
                <span>
                  Showing {(page - 1) * limit + 1} to {Math.min(page * limit, total)} of {total} records
                </span>
                <div className="flex gap-2">
                  <button
                    disabled={page <= 1}
                    onClick={() => setPage((p) => p - 1)}
                    className="px-3 py-1 border border-gray-300 rounded text-gray-700 hover:bg-gray-50 disabled:opacity-40"
                  >
                    Previous
                  </button>
                  <button
                    disabled={page * limit >= total}
                    onClick={() => setPage((p) => p + 1)}
                    className="px-3 py-1 border border-gray-300 rounded text-gray-700 hover:bg-gray-50 disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* REMINDERS MODAL */}
      {selectedAbsence && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="bg-white rounded-xl shadow-xl border border-gray-200 w-full max-w-2xl overflow-hidden flex flex-col max-h-[85vh]">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 bg-gray-50">
              <div>
                <h3 className="text-base font-bold text-[#0f2b48] flex items-center gap-2">
                  <Mail className="w-5 h-5 text-[#0d9488]" />
                  Reminder Delivery Timeline
                </h3>
                <p className="text-xs text-gray-500">
                  Absence Date: {formatDate(selectedAbsence.absenceDate)}
                </p>
              </div>
              <button
                onClick={() => setSelectedAbsence(null)}
                className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-200 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4">
              {loadingReminders ? (
                <p className="text-center text-xs text-gray-400 py-6">Loading delivery records...</p>
              ) : reminders.length === 0 ? (
                <p className="text-center text-xs text-gray-400 py-6">No reminder dispatches recorded yet.</p>
              ) : (
                <div className="space-y-3">
                  {reminders.map((rem, index) => (
                    <div
                      key={rem._id || index}
                      className="p-3.5 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 transition-colors flex flex-col gap-2 text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-gray-800 flex items-center gap-1.5">
                          <Send className="w-3.5 h-3.5 text-[#0d9488]" />
                          Reminder #{rem.reminderNumber} (Attempt #{rem.attemptNumber})
                        </span>
                        {getReminderStatusBadge(rem.status)}
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-[11px] text-gray-500 bg-gray-50 p-2.5 rounded-lg">
                        <div>
                          <span className="font-medium text-gray-700">Scheduled:</span>{' '}
                          {formatDateTime(rem.scheduledAt)}
                        </div>
                        <div>
                          <span className="font-medium text-gray-700">Sent At:</span>{' '}
                          {formatDateTime(rem.sentAt)}
                        </div>
                        {rem.smtpMessageId && (
                          <div className="col-span-2 truncate">
                            <span className="font-medium text-gray-700">SMTP Msg ID:</span>{' '}
                            <span className="font-mono text-gray-600">{rem.smtpMessageId}</span>
                          </div>
                        )}
                        {rem.failureReason && (
                          <div className="col-span-2 text-red-600 font-medium">
                            <span>Failure Reason:</span> {rem.failureReason}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="px-6 py-3 border-t border-gray-200 bg-gray-50 text-right">
              <button
                onClick={() => setSelectedAbsence(null)}
                className="px-4 py-2 rounded-lg bg-gray-200 hover:bg-gray-300 text-gray-800 text-xs font-semibold transition-colors cursor-pointer"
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
