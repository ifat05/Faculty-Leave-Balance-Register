import React, { useState, useEffect, useCallback } from 'react';
import DashboardShell from '../layouts/DashboardShell';
import { 
  Calendar, 
  Search, 
  Building2, 
  BarChart3, 
  RefreshCw, 
  AlertCircle, 
  Layers, 
  FileText,
  User,
  History,
  X,
  CheckCircle2,
  Clock,
  Sparkles,
  ShieldCheck,
  Check
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { 
  getAllLeaveBalancesApi, 
  getDepartmentLeaveBalancesApi,
  annualInitializeBalancesApi,
  resolvePendingBalanceApi
} from '../services/api';
import { DEPARTMENTS } from '../data/demoAccounts';

export default function LeaveBalances() {
  const { user } = useAuth();
  const isPrincipal = user?.role === 'PRINCIPAL';
  const isHod = user?.role === 'HOD';

  const [balances, setBalances] = useState([]);
  const [loading, setLoading] = useState(true);
  const [totalCount, setTotalCount] = useState(0);
  const [selectedDept, setSelectedDept] = useState(isHod ? user.department : 'ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [currentEntitlement, setCurrentEntitlement] = useState(null);
  const [serverError, setServerError] = useState('');
  const [selectedRecord, setSelectedRecord] = useState(null);

  // Annual initialization state
  const [initializing, setInitializing] = useState(false);
  const [initResult, setInitResult] = useState(null);

  // Resolve pending balance modal
  const [resolvingRecord, setResolvingRecord] = useState(null);
  const [resolveEntitlement, setResolveEntitlement] = useState(null);
  const [resolveRemarks, setResolveRemarks] = useState('');
  const [isResolving, setIsResolving] = useState(false);
  const [resolveError, setResolveError] = useState('');
  const [resolveSuccess, setResolveSuccess] = useState('');

  const fetchBalances = useCallback(async () => {
    setLoading(true);
    setServerError('');
    try {
      let res;
      if (isPrincipal) {
        res = await getAllLeaveBalancesApi({
          department: selectedDept,
          search: searchTerm,
          year: 2026,
        });
      } else {
        res = await getDepartmentLeaveBalancesApi({
          search: searchTerm,
          year: 2026,
        });
      }

      if (res.success) {
        setBalances(res.balances || []);
        setTotalCount(res.total || 0);
        if (res.annualEntitlement !== undefined && res.annualEntitlement !== null) {
          setCurrentEntitlement(res.annualEntitlement);
        } else if (res.policy?.currentAnnualEntitlement !== undefined && res.policy?.currentAnnualEntitlement !== null) {
          setCurrentEntitlement(res.policy.currentAnnualEntitlement);
        } else if (res.balances?.length > 0 && res.balances[0].annualEntitlement) {
          setCurrentEntitlement(res.balances[0].annualEntitlement);
        }
      } else {
        setServerError(res.message || 'Failed to load leave balance records.');
      }
    } catch {
      setServerError('A network error occurred while communicating with the server.');
    } finally {
      setLoading(false);
    }
  }, [isPrincipal, selectedDept, searchTerm]);

  useEffect(() => {
    fetchBalances();
  }, [fetchBalances]);

  const handleAnnualInitialize = async () => {
    if (!window.confirm("Initialize current-year leave balances for all active faculty members using the configured policy? This action is idempotent and will never overwrite existing records or usage.")) {
      return;
    }
    setInitializing(true);
    setInitResult(null);
    try {
      const res = await annualInitializeBalancesApi(2026);
      if (res.success) {
        setInitResult({
          type: 'success',
          text: `Annual initialization complete. Created ${res.createdCount} new balance record(s), preserved ${res.existingCount} existing record(s).`
        });
        fetchBalances();
      } else {
        setInitResult({
          type: 'error',
          text: res.message || 'Failed to initialize balances.'
        });
      }
    } catch {
      setInitResult({
        type: 'error',
        text: 'A network error occurred during annual balance initialization.'
      });
    } finally {
      setInitializing(false);
    }
  };

  const handleOpenResolve = (b) => {
    setResolvingRecord(b);
    setResolveEntitlement(b.annualEntitlement || currentEntitlement || (balances[0]?.annualEntitlement || 15));
    setResolveRemarks('');
    setResolveError('');
    setResolveSuccess('');
  };

  const handleResolveSubmit = async (e) => {
    e.preventDefault();
    setIsResolving(true);
    setResolveError('');
    setResolveSuccess('');
    try {
      const res = await resolvePendingBalanceApi(resolvingRecord._id, {
        initialEntitlement: Number(resolveEntitlement),
        remarks: resolveRemarks || 'Principal authorized allocation after joining date verification'
      });
      if (res.success) {
        setResolveSuccess('Pending balance resolved and activated successfully.');
        setTimeout(() => {
          setResolvingRecord(null);
          setResolveSuccess('');
          fetchBalances();
        }, 1200);
      } else {
        setResolveError(res.message || 'Failed to resolve pending balance.');
      }
    } catch {
      setResolveError('A network error occurred while resolving pending balance.');
    } finally {
      setIsResolving(false);
    }
  };

  // Aggregate stats
  const totalApprovedUsed = balances.reduce((acc, b) => acc + (b.approvedLeaveUsed || 0), 0);
  const totalLopRecorded = balances.reduce((acc, b) => acc + (b.lopDays || 0), 0);

  const filteredBalances = balances.filter((b) => {
    if (statusFilter === 'ACTIVE') return b.status === 'ACTIVE';
    if (statusFilter === 'PENDING') return b.status === 'PENDING_POLICY_CONFIRMATION';
    return true;
  });

  return (
    <DashboardShell
      roleTitle={isPrincipal ? 'College-Wide Faculty Leave Balances' : `Department Leave Balances: ${user?.department}`}
      roleBadgeColor={isPrincipal ? 'bg-purple-100 text-purple-800 border-purple-300' : 'bg-amber-100 text-amber-800 border-amber-300'}
    >
      <div className="space-y-6">
        {/* Metric Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
            <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
              Faculty Records
            </div>
            <div className="text-2xl font-bold text-slate-800 mt-1">{totalCount}</div>
            <div className="text-[11px] text-slate-400 mt-0.5">Enrolled for Year 2026</div>
          </div>

          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
            <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
              Total Annual Leave
            </div>
            <div className="text-2xl font-bold text-primary mt-1">
              {currentEntitlement !== null && currentEntitlement !== undefined
                ? `${currentEntitlement} Days`
                : balances.length > 0 && balances[0]?.annualEntitlement
                ? `${balances[0].annualEntitlement} Days`
                : 'Not Configured'}
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">Annual Paid Pool</div>
          </div>

          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
            <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
              Total Leave Used
            </div>
            <div className="text-2xl font-bold text-emerald-600 mt-1">{totalApprovedUsed} Days</div>
            <div className="text-[11px] text-slate-400 mt-0.5">Authorized by Principal</div>
          </div>

          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
            <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
              Loss of Pay (LOP)
            </div>
            <div className="text-2xl font-bold text-amber-600 mt-1">{totalLopRecorded} Days</div>
            <div className="text-[11px] text-slate-400 mt-0.5">Tracked Separately</div>
          </div>
        </div>

        {/* Principal Action: Annual Initialization Trigger */}
        {isPrincipal && (
          <div className="bg-slate-50 border border-slate-200 p-4 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Sparkles className="w-5 h-5 text-secondary" />
              <div>
                <h3 className="text-xs font-bold text-slate-800">Annual Leave Balance Provisioning</h3>
                <p className="text-[11px] text-slate-500">
                  Enforces current policy across all active faculty members. Idempotent and safe to run multiple times.
                </p>
              </div>
            </div>
            <button
              onClick={handleAnnualInitialize}
              disabled={initializing}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary hover:bg-primary-hover text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer shrink-0"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${initializing ? 'animate-spin' : ''}`} />
              {initializing ? 'Provisioning Balances...' : 'Initialize Annual Balances'}
            </button>
          </div>
        )}

        {initResult && (
          <div
            className={`p-3 rounded-xl text-xs flex items-center gap-2 border ${
              initResult.type === 'success'
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                : 'bg-rose-50 text-rose-800 border-rose-200'
            }`}
          >
            {initResult.type === 'success' ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
            <span>{initResult.text}</span>
          </div>
        )}

        {/* Filter Bar */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col sm:flex-row items-center gap-3">
          <div className="relative flex-1 w-full">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
            <input
              type="text"
              placeholder="Search by Staff ID or Faculty Name..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-200 focus:outline-none focus:border-secondary"
            />
          </div>

          {isPrincipal && (
            <select
              value={selectedDept}
              onChange={(e) => setSelectedDept(e.target.value)}
              className="w-full sm:w-56 px-3 py-2 text-xs rounded-lg border border-slate-200 focus:outline-none focus:border-secondary bg-white text-slate-700"
            >
              <option value="ALL">All Departments</option>
              {DEPARTMENTS.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>
          )}

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full sm:w-48 px-3 py-2 text-xs rounded-lg border border-slate-200 focus:outline-none focus:border-secondary bg-white text-slate-700"
          >
            <option value="ALL">All Balance Statuses</option>
            <option value="ACTIVE">Active Balances</option>
            <option value="PENDING">Pending Policy</option>
          </select>

          <button
            onClick={fetchBalances}
            className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 transition-colors"
            title="Refresh Balances"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>

        {serverError && (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-center gap-2">
            <AlertCircle className="w-4 h-4" />
            <span>{serverError}</span>
          </div>
        )}

        {/* Balances Table */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider">
                  <th className="py-3 px-4">Staff ID</th>
                  <th className="py-3 px-4">Faculty Name</th>
                  <th className="py-3 px-4">Department</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-center">Total Leave</th>
                  <th className="py-3 px-4 text-center">Leave Used</th>
                  <th className="py-3 px-4 text-center">Remaining Leave</th>
                  <th className="py-3 px-4 text-center">Loss of Pay (LOP)</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {loading ? (
                  <tr>
                    <td colSpan={9} className="py-8 text-center text-slate-400">
                      <div className="flex items-center justify-center gap-2">
                        <div className="w-4 h-4 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
                        Loading leave balances from MongoDB...
                      </div>
                    </td>
                  </tr>
                ) : filteredBalances.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-8 text-center text-slate-400">
                      No leave balance records match your search.
                    </td>
                  </tr>
                ) : (
                  filteredBalances.map((b) => (
                    <tr key={b._id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-3 px-4 font-mono font-bold text-primary">
                        {b.user?.employeeId || b.staffId}
                      </td>
                      <td className="py-3 px-4 font-semibold text-slate-800">
                        {b.user?.name || b.facultyName}
                      </td>
                      <td className="py-3 px-4 text-slate-600">
                        {b.user?.department || b.department}
                      </td>
                      <td className="py-3 px-4 text-center">
                        {b.status === 'PENDING_POLICY_CONFIRMATION' ? (
                          <span 
                            className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full"
                            title="Awaiting institutional confirmation of joining policy"
                          >
                            <Clock className="w-3 h-3 text-amber-500" />
                            Pending Policy
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                            Active
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-center font-bold text-slate-700">
                        {b.status === 'PENDING_POLICY_CONFIRMATION' ? (
                          <span className="text-amber-600 font-medium">0 Days (Pending)</span>
                        ) : (
                          `${b.annualEntitlement} Days`
                        )}
                      </td>
                      <td className="py-3 px-4 text-center font-semibold text-slate-600">
                        {b.approvedLeaveUsed} Days
                      </td>
                      <td className="py-3 px-4 text-center">
                        {b.status === 'PENDING_POLICY_CONFIRMATION' ? (
                          <span className="text-amber-600 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full font-medium">
                            Pending
                          </span>
                        ) : (
                          <span className="font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                            {b.remainingBalance} Days
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span className="font-medium text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">
                          {b.lopDays} Days
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {isPrincipal && b.status === 'PENDING_POLICY_CONFIRMATION' && (
                            <button
                              onClick={() => handleOpenResolve(b)}
                              className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-1 rounded bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 transition-colors cursor-pointer"
                              title="Resolve Pending Allocation"
                            >
                              <Sparkles className="w-3 h-3 text-amber-600" />
                              Resolve
                            </button>
                          )}
                          <button
                            onClick={() => setSelectedRecord(b)}
                            className="p-1.5 rounded-md hover:bg-slate-100 text-slate-500 hover:text-primary transition-colors cursor-pointer"
                            title="View Ledger & Breakdown"
                          >
                            <History className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Resolve Pending Modal (Principal Only) */}
      {resolvingRecord && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <div>
                <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-amber-500" />
                  Resolve Pending Balance
                </h3>
                <p className="text-xs text-slate-500">
                  {resolvingRecord.user?.name || resolvingRecord.facultyName} ({resolvingRecord.user?.employeeId || resolvingRecord.staffId})
                </p>
              </div>
              <button
                onClick={() => setResolvingRecord(null)}
                className="p-1 rounded-md text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {resolveSuccess && (
              <div className="mb-4 p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-700 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4" />
                <span>{resolveSuccess}</span>
              </div>
            )}

            {resolveError && (
              <div className="mb-4 p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-700 flex items-center gap-2">
                <AlertCircle className="w-4 h-4" />
                <span>{resolveError}</span>
              </div>
            )}

            <form onSubmit={handleResolveSubmit} className="space-y-4 text-xs">
              <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl text-slate-700 space-y-1">
                <span className="font-semibold text-secondary">Institutional Authorization:</span>
                <p className="text-[11px] text-slate-600">
                  Authorizing an initial entitlement transitions this record from PENDING to ACTIVE and logs an INITIAL_ENTITLEMENT entry to the append-only ledger.
                </p>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Assigned Annual Paid Entitlement (Days) <span className="text-rose-500">*</span>
                </label>
                <input
                  type="number"
                  min="1"
                  max="60"
                  value={resolveEntitlement}
                  onChange={(e) => setResolveEntitlement(e.target.value)}
                  required
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 font-bold text-slate-800 focus:outline-none focus:border-secondary"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Authorization Remarks / Justification
                </label>
                <textarea
                  rows="2"
                  value={resolveRemarks}
                  onChange={(e) => setResolveRemarks(e.target.value)}
                  placeholder="e.g. Verified appointment date; approved full/custom baseline entitlement"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-none focus:border-secondary text-slate-700"
                />
              </div>

              <div className="pt-2 flex gap-3">
                <button
                  type="button"
                  onClick={() => setResolvingRecord(null)}
                  className="flex-1 py-2 text-xs font-semibold rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isResolving}
                  className="flex-1 py-2 text-xs font-semibold rounded-lg bg-primary hover:bg-primary-hover text-white transition-colors"
                >
                  {isResolving ? 'Resolving...' : 'Authorize & Activate'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Ledger Modal */}
      {selectedRecord && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-slate-200 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <div>
                <h3 className="text-base font-bold text-slate-800">
                  {selectedRecord.user?.name || selectedRecord.facultyName} ({selectedRecord.user?.employeeId || selectedRecord.staffId})
                </h3>
                <span className="text-xs text-slate-500">
                  {selectedRecord.user?.department || selectedRecord.department} • Calendar Year {selectedRecord.year} • Status: {selectedRecord.status}
                </span>
              </div>
              <button
                onClick={() => setSelectedRecord(null)}
                className="p-1 rounded-md text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2 mb-4 text-center">
              <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                <div className="text-[10px] text-slate-400 uppercase font-semibold">Total Pool</div>
                <div className="text-base font-bold text-slate-800">{selectedRecord.annualEntitlement} Days</div>
              </div>
              <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                <div className="text-[10px] text-slate-400 uppercase font-semibold">Used</div>
                <div className="text-base font-bold text-slate-700">{selectedRecord.approvedLeaveUsed} Days</div>
              </div>
              <div className="bg-emerald-50 p-2.5 rounded-xl border border-emerald-200">
                <div className="text-[10px] text-emerald-600 uppercase font-semibold">Remaining</div>
                <div className="text-base font-bold text-emerald-800">{selectedRecord.remainingBalance} Days</div>
              </div>
            </div>

            <div className="text-xs space-y-2">
              <h4 className="font-bold text-slate-700">Audit-Compliant Ledger</h4>
              {selectedRecord.ledger && selectedRecord.ledger.length > 0 ? (
                <div className="max-h-52 overflow-y-auto space-y-1.5 pr-1">
                  {selectedRecord.ledger.map((entry, idx) => (
                    <div
                      key={idx}
                      className="p-2.5 rounded-lg bg-slate-50 border border-slate-100 flex items-center justify-between text-[11px]"
                    >
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-slate-800">{entry.action}</span>
                          <span className="text-[10px] text-slate-500 font-mono">
                            [{entry.category || 'COMMON_PAID_POOL'}]
                          </span>
                        </div>
                        <p className="text-slate-400 mt-0.5">{entry.remarks || 'Recorded transaction'}</p>
                        {entry.timestamp && (
                          <span className="text-[10px] text-slate-400">
                            {new Date(entry.timestamp).toLocaleString('en-IN')}
                          </span>
                        )}
                      </div>
                      <span className={`font-bold font-mono ${entry.action === 'DEDUCT' ? 'text-rose-600' : 'text-primary'}`}>
                        {entry.action === 'DEDUCT' ? `-${entry.days}` : `+${entry.days}`} Days
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-slate-400 italic">No ledger entries recorded yet.</p>
              )}
            </div>

            <div className="mt-5 text-right">
              <button
                onClick={() => setSelectedRecord(null)}
                className="px-4 py-2 text-xs font-semibold rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors"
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
