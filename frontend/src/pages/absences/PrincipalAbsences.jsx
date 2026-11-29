import React, { useState, useEffect } from 'react';
import DashboardShell from '../../layouts/DashboardShell';
import {
  getAllAbsencesApi,
  recordAbsenceApi,
  correctAbsenceApi,
  getAbsenceAuditHistoryApi,
  getAbsenceRemindersApi,
  reconcileAbsencesApi,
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
  History,
  Edit3,
  Layers,
  ArrowRight,
} from 'lucide-react';

export default function PrincipalAbsences() {
  const [absences, setAbsences] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterDepartment, setFilterDepartment] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterIssue, setFilterIssue] = useState(false);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const limit = 15;

  // Reconcile status
  const [reconciling, setReconciling] = useState(false);
  const [reconcileFeedback, setReconcileFeedback] = useState('');

  // All Faculty for Selection Modals
  const [allFaculty, setAllFaculty] = useState([]);

  // Record Absence Modal
  const [isRecordModalOpen, setIsRecordModalOpen] = useState(false);
  const [recordingData, setRecordingData] = useState({
    facultyId: '',
    absenceDate: new Date().toISOString().slice(0, 10),
    remarks: '',
  });
  const [recordError, setRecordError] = useState('');
  const [submittingRecord, setSubmittingRecord] = useState(false);

  // Correct Absence Modal
  const [correctingAbsence, setCorrectingAbsence] = useState(null);
  const [correctionData, setCorrectionData] = useState({
    facultyId: '',
    absenceDate: '',
    remarks: '',
    correctionReason: '',
  });
  const [correctError, setCorrectError] = useState('');
  const [submittingCorrection, setSubmittingCorrection] = useState(false);

  // Audit History Modal
  const [auditAbsence, setAuditAbsence] = useState(null);
  const [auditLogs, setAuditLogs] = useState([]);
  const [loadingAudit, setLoadingAudit] = useState(false);

  // Reminders Modal
  const [selectedAbsence, setSelectedAbsence] = useState(null);
  const [reminders, setReminders] = useState([]);
  const [loadingReminders, setLoadingReminders] = useState(false);

  useEffect(() => {
    fetchAbsences();
  }, [filterDepartment, filterStatus, filterIssue, page]);

  useEffect(() => {
    fetchAllFaculty();
  }, []);

  const fetchAllFaculty = async () => {
    const res = await getUsersApi({ limit: 200 });
    if (res.success && res.users) {
      const fac = res.users.filter((u) => u.role === 'FACULTY');
      setAllFaculty(fac);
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
    if (filterDepartment) params.department = filterDepartment;
    if (filterStatus) params.status = filterStatus;
    if (filterIssue) params.deliveryIssue = true;

    const res = await getAllAbsencesApi(params);
    if (res.success) {
      setAbsences(res.absences || []);
      setTotal(res.total || 0);
    }
    setLoading(false);
  };

  const handleRunReconcile = async () => {
    setReconciling(true);
    setReconcileFeedback('');
    const res = await reconcileAbsencesApi();
    if (res.success) {
      setReconcileFeedback(res.message || 'Reconciliation sweep completed');
      fetchAbsences();
    } else {
      setReconcileFeedback(res.message || 'Reconciliation sweep failed');
    }
    setReconciling(false);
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
        facultyId: allFaculty[0]?._id || '',
        absenceDate: new Date().toISOString().slice(0, 10),
        remarks: '',
      });
      fetchAbsences();
    } else {
      setRecordError(res.message || 'Failed to record absence');
    }
    setSubmittingRecord(false);
  };

  const openCorrectModal = (absence) => {
    setCorrectingAbsence(absence);
    setCorrectionData({
      facultyId: absence.faculty?._id || absence.faculty,
      absenceDate: new Date(absence.absenceDate).toISOString().slice(0, 10),
      remarks: absence.remarks || '',
      correctionReason: '',
    });
    setCorrectError('');
  };

  const handleCorrectionSubmit = async (e) => {
    e.preventDefault();
    setCorrectError('');

    if (!correctionData.correctionReason || correctionData.correctionReason.trim().length < 5) {
      setCorrectError('Correction reason is mandatory and must be at least 5 characters');
      return;
    }

    setSubmittingCorrection(true);
    const res = await correctAbsenceApi(correctingAbsence._id, {
      facultyId: correctionData.facultyId,
      absenceDate: correctionData.absenceDate,
      remarks: correctionData.remarks,
      correctionReason: correctionData.correctionReason,
    });

    if (res.success) {
      setCorrectingAbsence(null);
      fetchAbsences();
    } else {
      setCorrectError(res.message || 'Failed to update absence');
    }
    setSubmittingCorrection(false);
  };

  const openAuditModal = async (absence) => {
    setAuditAbsence(absence);
    setLoadingAudit(true);
    const res = await getAbsenceAuditHistoryApi(absence._id);
    if (res.success) {
      setAuditLogs(res.auditLogs || []);
    } else {
      setAuditLogs([]);
    }
    setLoadingAudit(false);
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
      roleTitle="Executive Portal"
      roleBadgeColor="bg-purple-100 text-purple-800 border border-purple-300"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Header Section */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 bg-white p-6 rounded-2xl shadow-xs border border-slate-200">
          <div>
            <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2.5">
              <CalendarX2 className="w-6 h-6 text-primary" />
              Institution Faculty Absence Register
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              College-wide unapplied leave tracking, automated reminders monitoring, reconciliation sweeps, and administrative corrections.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={handleRunReconcile}
              disabled={reconciling}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-100 text-slate-700 hover:bg-slate-200 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${reconciling ? 'animate-spin' : ''}`} />
              Run Reconciliation
            </button>
            <button
              onClick={() => setIsRecordModalOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-dark transition-colors cursor-pointer shadow-xs"
            >
              <Plus className="w-4 h-4" />
              Record Absence
            </button>
          </div>
        </div>

        {/* Reconciliation Feedback Alert */}
        {reconcileFeedback && (
          <div className="p-3.5 bg-sky-50 border border-sky-200 text-sky-800 text-xs rounded-xl flex items-center justify-between">
            <span>{reconcileFeedback}</span>
            <button
              onClick={() => setReconcileFeedback('')}
              className="text-sky-600 hover:text-sky-800"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Filter Bar */}
        <div className="flex flex-wrap items-center gap-3 bg-white p-4 rounded-xl border border-slate-200 text-xs">
          <div>
            <select
              value={filterDepartment}
              onChange={(e) => {
                setFilterDepartment(e.target.value);
                setPage(1);
              }}
              className="bg-slate-50 border border-slate-300 rounded-lg px-3 py-1.5 text-slate-700 font-medium focus:ring-2 focus:ring-primary focus:outline-hidden"
            >
              <option value="">All Departments</option>
              <option value="Computer Science">Computer Science</option>
              <option value="Electronics">Electronics</option>
              <option value="Mechanical">Mechanical</option>
              <option value="Civil">Civil</option>
              <option value="Mathematics">Mathematics</option>
            </select>
          </div>

          <div>
            <select
              value={filterStatus}
              onChange={(e) => {
                setFilterStatus(e.target.value);
                setPage(1);
              }}
              className="bg-slate-50 border border-slate-300 rounded-lg px-3 py-1.5 text-slate-700 font-medium focus:ring-2 focus:ring-primary focus:outline-hidden"
            >
              <option value="">All Statuses</option>
              <option value="UNAPPLIED">Unapplied</option>
              <option value="RESOLVED_BY_APPLICATION">Leave Applied</option>
              <option value="CANCELLED">Cancelled</option>
            </select>
          </div>

          <label className="flex items-center gap-2 cursor-pointer font-medium text-slate-700 ml-auto">
            <input
              type="checkbox"
              checked={filterIssue}
              onChange={(e) => {
                setFilterIssue(e.target.checked);
                setPage(1);
              }}
              className="rounded text-primary focus:ring-primary"
            />
            Show Delivery Issues Only
          </label>
        </div>

        {/* Absences Table */}
        <div className="bg-white rounded-2xl shadow-xs border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 text-xs font-semibold uppercase tracking-wider">
                  <th className="py-3.5 px-4">Faculty Member</th>
                  <th className="py-3.5 px-4">Department</th>
                  <th className="py-3.5 px-4">Absence Date</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Cadence</th>
                  <th className="py-3.5 px-4">Linked Application</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
                {loading ? (
                  <tr>
                    <td colSpan="7" className="py-12 text-center text-slate-400">
                      Loading absence register...
                    </td>
                  </tr>
                ) : absences.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="py-12 text-center text-slate-400">
                      No matching absence records found.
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
                      <td className="py-3.5 px-4 font-medium text-slate-600">{absence.department}</td>
                      <td className="py-3.5 px-4 whitespace-nowrap font-semibold text-slate-800">
                        {formatDate(absence.absenceDate)}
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
                          <span className="text-slate-400 italic">Unapplied</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap space-x-1.5">
                        <button
                          onClick={() => openCorrectModal(absence)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-50 text-amber-800 border border-amber-200 text-xs font-semibold hover:bg-amber-100 transition-colors cursor-pointer"
                        >
                          <Edit3 className="w-3 h-3" />
                          Correct
                        </button>
                        <button
                          onClick={() => openAuditModal(absence)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 text-slate-700 text-xs font-medium hover:bg-slate-200 transition-colors cursor-pointer"
                        >
                          <History className="w-3 h-3" />
                          Audit
                        </button>
                        <button
                          onClick={() => openRemindersModal(absence)}
                          className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg bg-slate-100 text-slate-700 text-xs font-medium hover:bg-slate-200 transition-colors cursor-pointer"
                        >
                          Timeline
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
                  Faculty Member *
                </label>
                <select
                  value={recordingData.facultyId}
                  onChange={(e) =>
                    setRecordingData({ ...recordingData, facultyId: e.target.value })
                  }
                  required
                  className="w-full text-xs bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-800 font-medium focus:ring-2 focus:ring-primary focus:outline-hidden"
                >
                  <option value="">Select Faculty Member</option>
                  {allFaculty.map((f) => (
                    <option key={f._id} value={f._id}>
                      {f.name} ({f.employeeId || f.staffId}) • {f.department}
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
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Remarks (Optional)
                </label>
                <textarea
                  rows="3"
                  maxLength="500"
                  value={recordingData.remarks}
                  onChange={(e) =>
                    setRecordingData({ ...recordingData, remarks: e.target.value })
                  }
                  placeholder="e.g. Uninformed absence noted by Dean."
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

      {/* Correct Absence Modal */}
      {correctingAbsence && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-lg overflow-hidden flex flex-col">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-amber-50">
              <h3 className="text-base font-bold text-amber-900 flex items-center gap-2">
                <Edit3 className="w-5 h-5 text-amber-700" />
                Principal Absence Correction
              </h3>
              <button
                onClick={() => setCorrectingAbsence(null)}
                className="p-1.5 rounded-lg text-amber-700 hover:text-amber-900 hover:bg-amber-200/50 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCorrectionSubmit} className="p-6 space-y-4">
              {correctError && (
                <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  {correctError}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Faculty Member
                </label>
                <select
                  value={correctionData.facultyId}
                  onChange={(e) =>
                    setCorrectionData({ ...correctionData, facultyId: e.target.value })
                  }
                  required
                  className="w-full text-xs bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-800 font-medium focus:ring-2 focus:ring-primary focus:outline-hidden"
                >
                  {allFaculty.map((f) => (
                    <option key={f._id} value={f._id}>
                      {f.name} ({f.employeeId || f.staffId}) • {f.department}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Absence Date
                </label>
                <input
                  type="date"
                  max={new Date().toISOString().slice(0, 10)}
                  value={correctionData.absenceDate}
                  onChange={(e) =>
                    setCorrectionData({ ...correctionData, absenceDate: e.target.value })
                  }
                  required
                  className="w-full text-xs bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-800 font-medium focus:ring-2 focus:ring-primary focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Remarks
                </label>
                <textarea
                  rows="2"
                  maxLength="500"
                  value={correctionData.remarks}
                  onChange={(e) =>
                    setCorrectionData({ ...correctionData, remarks: e.target.value })
                  }
                  className="w-full text-xs bg-slate-50 border border-slate-300 rounded-xl p-3 text-slate-800 focus:ring-2 focus:ring-primary focus:outline-hidden resize-none"
                />
              </div>

              <div className="bg-amber-50 p-3.5 rounded-xl border border-amber-200">
                <label className="block text-xs font-bold text-amber-900 mb-1">
                  Mandatory Correction Reason *
                </label>
                <p className="text-[11px] text-amber-700 mb-2">
                  Explain why this absence record is being altered. This justification is permanently recorded in the immutable audit ledger.
                </p>
                <textarea
                  rows="3"
                  minLength="5"
                  maxLength="500"
                  required
                  placeholder="e.g. Corrected mistaken identity; record updated after departmental review."
                  value={correctionData.correctionReason}
                  onChange={(e) =>
                    setCorrectionData({ ...correctionData, correctionReason: e.target.value })
                  }
                  className="w-full text-xs bg-white border border-amber-300 rounded-xl p-3 text-slate-800 focus:ring-2 focus:ring-amber-500 focus:outline-hidden resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setCorrectingAbsence(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 text-xs font-semibold hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingCorrection}
                  className="px-4 py-2 rounded-xl bg-amber-600 text-white text-xs font-bold hover:bg-amber-700 transition-colors cursor-pointer shadow-xs disabled:opacity-50"
                >
                  {submittingCorrection ? 'Committing...' : 'Commit Correction'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Audit History Modal */}
      {auditAbsence && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-2xl overflow-hidden flex flex-col max-h-[85vh]">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50">
              <div>
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <History className="w-5 h-5 text-primary" />
                  Immutable Audit History
                </h3>
                <p className="text-xs text-slate-500">
                  Absence Record ID: {auditAbsence._id}
                </p>
              </div>
              <button
                onClick={() => setAuditAbsence(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4">
              {loadingAudit ? (
                <p className="text-center text-xs text-slate-400 py-6">Loading audit entries...</p>
              ) : auditLogs.length === 0 ? (
                <p className="text-center text-xs text-slate-400 py-6">No corrections recorded for this absence.</p>
              ) : (
                <div className="space-y-4">
                  {auditLogs.map((log, index) => (
                    <div
                      key={log._id || index}
                      className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 flex flex-col gap-2.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-xs text-slate-900">
                          Corrected by {log.correctedByName}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          {formatDateTime(log.correctedAt)}
                        </span>
                      </div>

                      <div className="text-xs text-slate-700 bg-amber-50 p-2.5 rounded-lg border border-amber-200">
                        <span className="font-bold text-amber-900 block mb-0.5">Correction Reason:</span>
                        {log.correctionReason}
                      </div>

                      <div className="grid grid-cols-2 gap-3 text-[11px] mt-1">
                        <div className="bg-white p-2.5 rounded-lg border border-slate-200">
                          <span className="font-bold text-slate-500 block mb-1">Previous Values:</span>
                          <div>Faculty: {log.previousValues?.facultyName}</div>
                          <div>Date: {formatDate(log.previousValues?.absenceDate)}</div>
                          <div>Remarks: {log.previousValues?.remarks || '—'}</div>
                        </div>
                        <div className="bg-white p-2.5 rounded-lg border border-slate-200">
                          <span className="font-bold text-primary block mb-1">Updated Values:</span>
                          <div>Faculty: {log.updatedValues?.facultyName}</div>
                          <div>Date: {formatDate(log.updatedValues?.absenceDate)}</div>
                          <div>Remarks: {log.updatedValues?.remarks || '—'}</div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="px-6 py-3 border-t border-slate-200 bg-slate-50 text-right">
              <button
                onClick={() => setAuditAbsence(null)}
                className="px-4 py-2 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-semibold transition-colors cursor-pointer"
              >
                Close
              </button>
            </div>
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
