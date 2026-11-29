import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import DashboardShell from '../../layouts/DashboardShell';
import { useAuth } from '../../context/AuthContext';
import { getMyLeaveBalanceApi, createLeaveApplicationApi } from '../../services/api';
import { 
  Calendar, 
  Clock, 
  AlertCircle, 
  CheckCircle2, 
  ArrowLeft, 
  RotateCcw,
  Send,
  Info
} from 'lucide-react';

const LEAVE_TYPES = [
  { value: 'CASUAL', label: 'Casual Leave' },
  { value: 'DUTY', label: 'Duty Leave' },
  { value: 'COMMUTED', label: 'Commuted / Medical Leave' },
  { value: 'EARNED', label: 'Earned Leave' },
  { value: 'COMPENSATORY', label: 'Compensatory Leave' },
];

export default function ApplyLeave() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user } = useAuth();

  // Balance status
  const [balance, setBalance] = useState(null);
  const [balanceLoading, setBalanceLoading] = useState(true);

  // Form State matching Screenshot 3
  const [category, setCategory] = useState('CASUAL');
  const [days, setDays] = useState(1);
  const [classesToAdjust, setClassesToAdjust] = useState(0);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [reason, setReason] = useState('');
  const [workAdjustments, setWorkAdjustments] = useState([]);

  // UI state
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);

  useEffect(() => {
    const s = searchParams.get('startDate');
    const e = searchParams.get('endDate');
    if (s) {
      setStartDate(s);
      setEndDate(e || s);
    }
  }, [searchParams]);

  useEffect(() => {
    fetchBalance();
  }, []);

  const fetchBalance = async () => {
    setBalanceLoading(true);
    try {
      const res = await getMyLeaveBalanceApi();
      if (res.success && res.balance) {
        setBalance(res.balance);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setBalanceLoading(false);
    }
  };

  // Sync work adjustment rows with classesToAdjust count
  const handleClassesCountChange = (val) => {
    const count = Math.max(0, parseInt(val, 10) || 0);
    setClassesToAdjust(count);

    if (count === 0) {
      setWorkAdjustments([]);
    } else {
      setWorkAdjustments((prev) => {
        const next = [...prev];
        while (next.length < count) {
          next.push({ date: startDate || '', classDetails: '', adjustedWith: '' });
        }
        return next.slice(0, count);
      });
    }
  };

  const handleAdjustmentRowChange = (index, field, value) => {
    setWorkAdjustments((prev) => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      return updated;
    });
  };

  // Reset form
  const handleReset = () => {
    setCategory('CASUAL');
    setDays(1);
    setClassesToAdjust(0);
    setStartDate('');
    setEndDate('');
    setReason('');
    setWorkAdjustments([]);
    setError(null);
    setSuccessMsg(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    if (!startDate || !endDate) {
      setError('Please select both From Date and To Date.');
      return;
    }

    if (new Date(startDate) > new Date(endDate)) {
      setError('Start date cannot be after end date.');
      return;
    }

    const requestedDays = parseInt(days, 10);
    if (!requestedDays || requestedDays <= 0) {
      setError('Please enter a valid number of leave days (1 or more).');
      return;
    }

    // Work adjustments check
    if (classesToAdjust > 0) {
      for (let i = 0; i < workAdjustments.length; i++) {
        const row = workAdjustments[i];
        if (!row.classDetails || !row.adjustedWith) {
          setError(`Please enter the class details and substitute teacher name for adjustment #${i + 1}.`);
          return;
        }
      }
    }

    setLoading(true);

    try {
      const payload = {
        category,
        startDate,
        endDate,
        days: requestedDays,
        reason: reason.trim(),
        classesToAdjust: parseInt(classesToAdjust, 10) || 0,
        workAdjustments: (parseInt(classesToAdjust, 10) || 0) > 0 ? workAdjustments : [],
      };

      const res = await createLeaveApplicationApi(payload);

      if (res.success) {
        const app = res.application;
        const paidCount = app?.paidDays ?? (app?.category !== 'LOP' ? app?.days : 0);
        const lopCount = app?.lopDays ?? 0;
        let breakdownNote = '';
        if (lopCount > 0 && paidCount > 0) {
          breakdownNote = ` Breakdown: ${paidCount} Paid Day(s) + ${lopCount} Loss of Pay (LOP) Day(s).`;
        } else if (lopCount > 0) {
          breakdownNote = ` All ${lopCount} Day(s) will be treated as Loss of Pay (LOP).`;
        } else {
          breakdownNote = ` ${paidCount} Paid Day(s).`;
        }

        const isHod = user?.role === 'HOD';
        const targetDashboard = isHod ? '/dashboard/hod' : '/dashboard/faculty';
        const forwardTarget = isHod ? 'Principal for review' : 'HOD for review';

        setSuccessMsg(
          `Leave request submitted successfully (Request ID: ${app?.applicationId || 'Submitted'}).${breakdownNote} Forwarded to ${forwardTarget}.`
        );
        fetchBalance();
        setTimeout(() => {
          navigate(targetDashboard);
        }, 2200);
      } else {
        setError(res.message || 'Could not submit your leave request. Please check the fields and try again.');
      }
    } catch (err) {
      setError(err.message || 'Error connecting to the server. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const requestedDaysInt = Math.max(0, parseInt(days, 10) || 0);
  const remainingPaidBalance = balance ? Math.max(0, balance.remainingBalance) : 0;
  let previewPaidDays = 0;
  let previewLopDays = 0;
  if (remainingPaidBalance >= requestedDaysInt) {
    previewPaidDays = requestedDaysInt;
    previewLopDays = 0;
  } else if (remainingPaidBalance === 0) {
    previewPaidDays = 0;
    previewLopDays = requestedDaysInt;
  } else {
    previewPaidDays = remainingPaidBalance;
    previewLopDays = requestedDaysInt - remainingPaidBalance;
  }

  const dashboardPath = user?.role === 'HOD' ? '/dashboard/hod' : '/dashboard/faculty';

  return (
    <DashboardShell>
      <div className="max-w-3xl mx-auto space-y-6">
        {/* Navigation Breadcrumb */}
        <div className="flex items-center justify-between">
          <Link
            to={dashboardPath}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-600 hover:text-[#0f2b48]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Dashboard</span>
          </Link>

          <Link
            to="/leave/my-applications"
            className="text-xs font-semibold text-[#0d9488] hover:underline"
          >
            View My Leave Requests →
          </Link>
        </div>

        {/* Balance Status Helper Banner */}
        <div className="bg-white rounded-xl shadow-xs border border-gray-200 p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-[#0d9488]" />
            <span className="font-semibold text-gray-800">Your Current Leave Status:</span>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-gray-600">
              Remaining Leave: <strong className="text-[#0d9488] text-sm">{balance ? balance.remainingBalance : '...'}</strong> days
            </span>
            <span className="text-gray-400">|</span>
            <span className="text-gray-600">
              Total Leave: <strong className="text-gray-800 text-sm">{balance ? balance.annualEntitlement : '...'}</strong> days
            </span>
            <span className="text-gray-400">|</span>
            <span className="text-gray-600">
              Loss of Pay (LOP): <strong className="text-[#ea580c] text-sm">{balance ? balance.lopDays : 0}</strong> days
            </span>
          </div>
        </div>

        {/* Alerts */}
        {error && (
          <div className="p-3.5 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
            <div>
              <strong className="block font-bold">Please check the form:</strong>
              <span>{error}</span>
            </div>
          </div>
        )}

        {successMsg && (
          <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs flex items-start gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <strong className="block font-bold">Request Submitted!</strong>
              <span>{successMsg}</span>
            </div>
          </div>
        )}

        {/* MAIN APPLICATION FORM (Follows Screenshot 3 layout) */}
        <div className="bg-white rounded-xl shadow-xs border border-gray-200 p-6 sm:p-8">
          <h2 className="text-base sm:text-lg font-bold text-[#0f2b48] border-b border-gray-100 pb-3 mb-6">
            Leave Application Form
          </h2>

          <form onSubmit={handleSubmit} className="space-y-5 text-xs">
            {/* ROW 1: Type of Leave | Number of Days | Number of Classes to be Adjusted */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block font-semibold text-gray-700 mb-1.5">
                  Type of Leave <span className="text-red-500">*</span>
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-xs text-gray-800 focus:outline-hidden focus:border-[#0d9488]"
                >
                  {LEAVE_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-gray-700 mb-1.5">
                  Number of Days <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  min="1"
                  max="90"
                  value={days}
                  onChange={(e) => setDays(e.target.value)}
                  className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-xs text-gray-800 focus:outline-hidden focus:border-[#0d9488]"
                  required
                />
              </div>

              <div>
                <label className="block font-semibold text-gray-700 mb-1.5">
                  Number of Classes/Labs/Work to be Adjusted
                </label>
                <input
                  type="number"
                  min="0"
                  max="10"
                  value={classesToAdjust}
                  onChange={(e) => handleClassesCountChange(e.target.value)}
                  placeholder="0"
                  className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-xs text-gray-800 focus:outline-hidden focus:border-[#0d9488]"
                />
              </div>
            </div>

            {/* ROW 2: Dates (From Date to To Date) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
              <div>
                <label className="block font-semibold text-gray-700 mb-1.5">
                  From Date <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => {
                      setStartDate(e.target.value);
                      if (!endDate) setEndDate(e.target.value);
                    }}
                    className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-xs text-gray-800 focus:outline-hidden focus:border-[#0d9488]"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-gray-700 mb-1.5">
                  To Date <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-xs text-gray-800 focus:outline-hidden focus:border-[#0d9488]"
                    required
                  />
                </div>
              </div>
            </div>

            {/* DYNAMIC LEAVE BREAKDOWN PREVIEW */}
            <div className="bg-[#f0fdfa] border border-[#ccfbf1] rounded-lg p-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-[#0f2b48] text-xs flex items-center gap-1.5">
                  <Info className="w-4 h-4 text-[#0d9488]" />
                  Leave Breakdown Preview
                </span>
                <span className="text-[11px] text-gray-500">
                  Available Paid Leave: <strong className="text-[#0d9488]">{remainingPaidBalance}</strong> days
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 text-center pt-1 border-t border-[#ccfbf1]">
                <div className="bg-white p-2 rounded border border-teal-100">
                  <span className="text-[11px] text-gray-500 block">Total Requested</span>
                  <strong className="text-gray-800 text-sm">{requestedDaysInt}</strong> days
                </div>
                <div className="bg-white p-2 rounded border border-teal-100">
                  <span className="text-[11px] text-gray-500 block">Paid Leave Portion</span>
                  <strong className="text-[#0d9488] text-sm">{previewPaidDays}</strong> days
                </div>
                <div className="bg-white p-2 rounded border border-teal-100">
                  <span className="text-[11px] text-gray-500 block">Loss of Pay (LOP)</span>
                  <strong className={`text-sm ${previewLopDays > 0 ? 'text-[#ea580c]' : 'text-gray-400'}`}>
                    {previewLopDays}
                  </strong> days
                </div>
              </div>
              {previewLopDays > 0 && (
                <div className="p-2 bg-amber-50 border border-amber-200 rounded text-[11px] text-amber-800 leading-relaxed font-medium">
                  {remainingPaidBalance === 0
                    ? `Notice: Your paid leave balance is 0. All ${requestedDaysInt} day(s) will be recorded as Loss of Pay (LOP) upon Principal approval.`
                    : `Notice: You have ${remainingPaidBalance} paid day(s) remaining. The remaining ${previewLopDays} day(s) will be recorded as Loss of Pay (LOP) upon Principal approval.`}
                </div>
              )}
            </div>

            {/* ROW 3: Reason */}
            <div>
              <label className="block font-semibold text-gray-700 mb-1.5">
                Reason for Leave
              </label>
              <textarea
                rows="3"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Brief reason for your leave..."
                className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-xs text-gray-800 focus:outline-hidden focus:border-[#0d9488]"
              />
            </div>

            {/* WORK ADJUSTMENTS SECTION (Visible if classesToAdjust > 0) */}
            {classesToAdjust > 0 && (
              <div className="mt-4 pt-4 border-t border-gray-100 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-gray-800 text-xs">
                    Work Adjustment Details ({classesToAdjust} required)
                  </h3>
                  <span className="text-[11px] text-gray-400">
                    Enter substitute faculty for each scheduled class/lab
                  </span>
                </div>

                <div className="space-y-2.5">
                  {workAdjustments.map((adj, idx) => (
                    <div key={idx} className="p-3 bg-gray-50 rounded-lg border border-gray-200 grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-[11px] font-medium text-gray-500 mb-1">
                          Date
                        </label>
                        <input
                          type="date"
                          value={adj.date}
                          onChange={(e) => handleAdjustmentRowChange(idx, 'date', e.target.value)}
                          className="w-full bg-white border border-gray-300 rounded px-2.5 py-1.5 text-xs text-gray-800"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-gray-500 mb-1">
                          Class / Lab Details <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          value={adj.classDetails}
                          onChange={(e) => handleAdjustmentRowChange(idx, 'classDetails', e.target.value)}
                          placeholder="e.g. CS201 - Section A"
                          className="w-full bg-white border border-gray-300 rounded px-2.5 py-1.5 text-xs text-gray-800"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-gray-500 mb-1">
                          Substitute Teacher Name <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          value={adj.adjustedWith}
                          onChange={(e) => handleAdjustmentRowChange(idx, 'adjustedWith', e.target.value)}
                          placeholder="e.g. Prof. Michael Chang"
                          className="w-full bg-white border border-gray-300 rounded px-2.5 py-1.5 text-xs text-gray-800"
                          required
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ACTION BUTTONS (Follows Screenshot 3 bottom right layout) */}
            <div className="pt-4 border-t border-gray-100 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={handleReset}
                disabled={loading}
                className="px-4 py-2 border border-gray-300 hover:bg-gray-50 text-gray-700 text-xs font-semibold rounded-lg transition-colors cursor-pointer flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>

              <button
                type="submit"
                disabled={loading}
                className="px-5 py-2 bg-[#0d9488] hover:bg-[#0f766e] text-white text-xs font-semibold rounded-lg shadow-xs transition-colors cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{loading ? 'Submitting...' : 'Submit'}</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </DashboardShell>
  );
}
