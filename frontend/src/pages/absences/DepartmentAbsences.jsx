import React, { useState, useEffect } from 'react';
import DashboardShell from '../../layouts/DashboardShell';
import { useAuth } from '../../context/AuthContext';
import {
  getDepartmentAbsencesApi,
  recordAbsenceApi,
  checkAbsenceApplicationApi,
  getAbsenceRemindersApi,
  getUsersApi,
} from '../../services/api';
import {
  CalendarX2,
  Clock,
  CheckCircle2,
  AlertCircle,
  FileText,
  Mail,
  Send,
  Calendar,
  X,
  Plus,
  RefreshCw,
  Search,
  User,
  AlertTriangle,
} from 'lucide-react';

export default function DepartmentAbsences() {
  const { user } = useAuth();
  const [absences, setAbsences] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterTab, setFilterTab] = useState('ALL'); // ALL, UNAPPLIED, RESOLVED, ISSUES
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const limit = 15;

  // Department Faculty for Recording Modal
  const [departmentFaculty, setDepartmentFaculty] = useState([]);
  const [isRecordModalOpen, setIsRecordModalOpen] = useState(false);
  const [recordingData, setRecordingData] = useState({
    facultyId: '',
    absenceDate: new Date().toISOString().slice(0, 10),
    remarks: '',
  });
  const [recordError, setRecordError] = useState('');
  const [submittingRecord, setSubmittingRecord] = useState(false);

  // Reminders Modal
  const [selectedAbsence, setSelectedAbsence] = useState(null);
  const [reminders, setReminders] = useState([]);
  const [loadingReminders, setLoadingReminders] = useState(false);

  // Re-check loading status per row
  const [checkingId, setCheckingId] = useState(null);

  useEffect(() => {
    fetchAbsences();
  }, [filterTab, page]);

  useEffect(() => {
    fetchDepartmentFaculty();
  }, [user?.department]);

  const fetchDepartmentFaculty = async () => {
    if (!user?.department) return;
    const res = await getUsersApi({
      department: user.department,
      limit: 100,
    });
    if (res.success && res.users) {
      // Filter strictly faculty members
      const fac = res.users.filter((u) => u.role === 'FACULTY');
      setDepartmentFaculty(fac);
      if (fac.length > 0 && !recordingData.facultyId) {
        setRecordingData((prev) => ({ ...prev, facultyId: fac[0]._id }));
      }
    }
  };

  const fetchAbsences = async () => {
    setLoading(true);
    const params = {
      page,
      limit,
    };
    if (filterTab === 'UNAPPLIED') params.status = 'UNAPPLIED';
    if (filterTab === 'RESOLVED') params.status = 'RESOLVED_BY_APPLICATION';
    if (filterTab === 'ISSUES') params.deliveryIssue = true;

    const res = await getDepartmentAbsencesApi(params);
    if (res.success) {
      setAbsences(res.absences || []);
      setTotal(res.total || 0);
    }
    setLoading(false);
  };

  const handleRecordSubmit = async (e) => {
    e.preventDefault();
    setRecordError('');
    if (!recordingData.facultyId) {
      setRecordError('Please select a faculty member');
      return;
    }
    if (!recordingData.absenceDate) {
      setRecordError('Please select an absence date');
      return;
    }

    setSubmittingRecord(true);
    const res = await recordAbsenceApi({
      facultyId: recordingData.facultyId,
      absenceDate: recordingData.absenceDate,
      remarks: recordingData.remarks,
    });

    if (res.success) {
      setIsRecordModalOpen(false);
      setRecordingData({
        facultyId: departmentFaculty[0]?._id || '',
        absenceDate: new Date().toISOString().slice(0, 10),
        remarks: '',
      });
      fetchAbsences();
    } else {
      setRecordError(res.message || 'Failed to record absence');
    }
    setSubmittingRecord(false);
  };

  const handleCheckApplication = async (absenceId) => {
    setCheckingId(absenceId);
    const res = await checkAbsenceApplicationApi(absenceId);
    if (res.success) {
      fetchAbsences();
    }
    setCheckingId(null);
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

  const getStatusBadge = (status) => {
    switch (status) {
      case 'UNAPPLIED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 border border-amber-200">
            <AlertCircle className="w-3 h-3" />
            Unapplied
          </span>
        );
      case 'RESOLVED_BY_APPLICATION':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200">
            <CheckCircle2 className="w-3 h-3" />
            Leave Applied
          </span>
        );
      case 'CANCELLED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200">
            Cancelled
          </span>
        );
      default:
        return <span>{status}</span>;
    }
  };

  return (
    <DashboardShell
      roleTitle="Department Portal"
      roleBadgeColor="bg-amber-100 text-amber-800 border border-amber-300"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Header Section */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 bg-white p-6 rounded-2xl shadow-xs border border-slate-200">
          <div>
            <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2.5">
              <CalendarX2 className="w-6 h-6 text-primary" />
              Department Faculty Absences
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Department of {user?.department} • Record faculty absences, track automated reminders, and monitor unapplied leave.
            </p>
          </div>
          <button
            onClick={() => setIsRecordModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0d9488] hover:bg-[#0f766e] text-white text-xs font-bold transition-colors cursor-pointer shadow-xs"
          >
            <Plus className="w-4 h-4" />
            Record Faculty Absence
          </button>
        </div>

        {/* Filter Tabs */}
        <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
          {[
            { id: 'ALL', label: 'All Absences' },
            { id: 'UNAPPLIED', label: 'Unapplied' },
            { id: 'RESOLVED', label: 'Leave Applied' },
            { id: 'ISSUES', label: 'Delivery Issues' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => {
                setFilterTab(tab.id);
                setPage(1);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                filterTab === tab.id
                  ? 'bg-primary text-white'
                  : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Absences Table */}
        <div className="bg-white rounded-2xl shadow-xs border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 text-xs font-semibold uppercase tracking-wider">
                  <th className="py-3.5 px-4">Faculty Member</th>
                  <th className="py-3.5 px-4">Absence Date</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Reminders</th>
                  <th className="py-3.5 px-4">Linked Application</th>
                  <th className="py-3.5 px-4">Remarks</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
                {loading ? (
                  <tr>
                    <td colSpan="7" className="py-12 text-center text-slate-400">
                      Loading department absences...
                    </td>
                  </tr>
                ) : absences.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="py-12 text-center text-slate-400">
                      No absence records found for this view.
                    </td>
                  </tr>
                ) : (
                  absences.map((absence) => (
                    <tr key={absence._id} className="hover:bg-slate-50/75 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2">
                          <User className="w-3.5 h-3.5 text-slate-400" />
                          <div>
                            <span className="font-bold text-slate-900 block">{absence.facultyName}</span>
                            <span className="text-[11px] font-mono text-slate-400">{absence.staffId}</span>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-1.5 font-semibold text-slate-800">
                          <Calendar className="w-3.5 h-3.5 text-slate-400" />
                          {formatDate(absence.absenceDate)}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {getStatusBadge(absence.status)}
                        {absence.deliveryIssueFlag && (
                          <span
                            title={absence.deliveryIssueReason || 'Delivery issue flagged'}
                            className="ml-2 inline-flex items-center gap-0.5 px-2 py-0.5 rounded text-[10px] font-bold bg-rose-100 text-rose-700"
                          >
                            <AlertTriangle className="w-3 h-3" />
                            Issue
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <button
                          onClick={() => openRemindersModal(absence)}
                          className="inline-flex items-center gap-1 text-primary hover:text-primary-dark font-medium underline underline-offset-2 cursor-pointer"
                        >
                          <Mail className="w-3.5 h-3.5" />
                          #{absence.currentReminderNumber} (att {absence.currentAttemptNumber || 1})
                        </button>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {absence.leaveApplicationId ? (
                          <span className="inline-flex items-center gap-1 font-mono text-primary font-bold">
                            <FileText className="w-3.5 h-3.5" />
                            {absence.leaveApplicationId}
                          </span>
                        ) : (
                          <span className="text-slate-400 italic">Unlinked</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 max-w-xs truncate text-slate-500">
                        {absence.remarks || '—'}
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap space-x-2">
                        {absence.status === 'UNAPPLIED' && (
                          <button
                            disabled={checkingId === absence._id}
                            onClick={() => handleCheckApplication(absence._id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-sky-50 text-sky-700 border border-sky-200 text-xs font-semibold hover:bg-sky-100 transition-colors cursor-pointer disabled:opacity-50"
                            title="Re-check for recently submitted applications"
                          >
                            <RefreshCw
                              className={`w-3 h-3 ${checkingId === absence._id ? 'animate-spin' : ''}`}
                            />
                            Re-check
                          </button>
                        )}
                        <button
                          onClick={() => openRemindersModal(absence)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 text-slate-700 text-xs font-medium hover:bg-slate-200 transition-colors cursor-pointer"
                        >
                          Delivery History
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {total > limit && (
            <div className="flex items-center justify-between px-6 py-4 border-t border-slate-100 bg-slate-50 text-xs text-slate-600">
              <span>
                Showing {(page - 1) * limit + 1} to {Math.min(page * limit, total)} of {total} records
              </span>
              <div className="flex gap-2">
                <button
                  disabled={page === 1}
                  onClick={() => setPage((p) => p - 1)}
                  className="px-3 py-1 border border-slate-200 rounded bg-white disabled:opacity-50 hover:bg-slate-50"
                >
                  Previous
                </button>
                <button
                  disabled={page * limit >= total}
                  onClick={() => setPage((p) => p + 1)}
                  className="px-3 py-1 border border-slate-200 rounded bg-white disabled:opacity-50 hover:bg-slate-50"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Record Absence Modal */}
      {isRecordModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-lg overflow-hidden flex flex-col">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <CalendarX2 className="w-5 h-5 text-primary" />
                Record Faculty Absence
              </h3>
              <button
                onClick={() => setIsRecordModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleRecordSubmit} className="p-6 space-y-4">
              {recordError && (
                <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  {recordError}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Faculty Member ({user?.department}) *
                </label>
                <select
                  value={recordingData.facultyId}
                  onChange={(e) =>
                    setRecordingData({ ...recordingData, facultyId: e.target.value })
                  }
                  required
                  className="w-full text-xs bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-800 font-medium focus:ring-2 focus:ring-primary focus:outline-hidden"
                >
                  <option value="">Select Department Faculty</option>
                  {departmentFaculty.map((f) => (
                    <option key={f._id} value={f._id}>
                      {f.name} ({f.employeeId || f.staffId})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Absence Date *
                </label>
                <input
                  type="date"
                  max={new Date().toISOString().slice(0, 10)}
                  value={recordingData.absenceDate}
                  onChange={(e) =>
                    setRecordingData({ ...recordingData, absenceDate: e.target.value })
                  }
                  required
                  className="w-full text-xs bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-800 font-medium focus:ring-2 focus:ring-primary focus:outline-hidden"
                />
                <span className="text-[11px] text-slate-400 mt-1 block">
                  Future dates are not permitted.
                </span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Administrative Remarks (Optional)
                </label>
                <textarea
                  rows="3"
                  maxLength="500"
                  value={recordingData.remarks}
                  onChange={(e) =>
                    setRecordingData({ ...recordingData, remarks: e.target.value })
                  }
                  placeholder="e.g. Uninformed leave during scheduled lecture sessions."
                  className="w-full text-xs bg-slate-50 border border-slate-300 rounded-xl p-3 text-slate-800 focus:ring-2 focus:ring-primary focus:outline-hidden resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsRecordModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 text-xs font-semibold hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingRecord}
                  className="px-4 py-2 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-dark transition-colors cursor-pointer shadow-xs disabled:opacity-50"
                >
                  {submittingRecord ? 'Recording...' : 'Record Absence'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reminders Modal */}
      {selectedAbsence && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-2xl overflow-hidden flex flex-col max-h-[85vh]">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50">
              <div>
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <Mail className="w-5 h-5 text-primary" />
                  Reminder Delivery Timeline
                </h3>
                <p className="text-xs text-slate-500">
                  {selectedAbsence.facultyName} ({selectedAbsence.staffId}) • {formatDate(selectedAbsence.absenceDate)}
                </p>
              </div>
              <button
                onClick={() => setSelectedAbsence(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4">
              {loadingReminders ? (
                <p className="text-center text-xs text-slate-400 py-6">Loading delivery records...</p>
              ) : reminders.length === 0 ? (
                <p className="text-center text-xs text-slate-400 py-6">No reminder dispatches recorded yet.</p>
              ) : (
                <div className="space-y-3">
                  {reminders.map((rem, index) => (
                    <div
                      key={rem._id || index}
                      className="p-3.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 transition-colors flex flex-col gap-2"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-800 text-xs flex items-center gap-1.5">
                          <Send className="w-3.5 h-3.5 text-primary" />
                          Reminder #{rem.reminderNumber} (Attempt #{rem.attemptNumber})
                        </span>
                        <span className="text-[11px] font-semibold text-slate-600">{rem.status}</span>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-500 bg-slate-50 p-2.5 rounded-lg">
                        <div>
                          <span className="font-medium text-slate-700">Scheduled:</span>{' '}
                          {formatDateTime(rem.scheduledAt)}
                        </div>
                        <div>
                          <span className="font-medium text-slate-700">Sent At:</span>{' '}
                          {formatDateTime(rem.sentAt)}
                        </div>
                        {rem.smtpMessageId && (
                          <div className="col-span-2 truncate">
                            <span className="font-medium text-slate-700">SMTP Msg ID:</span>{' '}
                            <span className="font-mono text-slate-600">{rem.smtpMessageId}</span>
                          </div>
                        )}
                        {rem.failureReason && (
                          <div className="col-span-2 text-rose-600 font-medium">
                            <span>Failure Reason:</span> {rem.failureReason}
                          </div>
                        )}
                        {rem.deliveryContext && (
                          <div className="col-span-2 text-slate-500">
                            <span className="font-medium text-slate-700">Context:</span>{' '}
                            <span className="font-mono text-slate-600">{rem.deliveryContext}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="px-6 py-3 border-t border-slate-200 bg-slate-50 text-right">
              <button
                onClick={() => setSelectedAbsence(null)}
                className="px-4 py-2 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-semibold transition-colors cursor-pointer"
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
