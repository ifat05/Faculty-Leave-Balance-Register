import React, { useState, useEffect } from 'react';
import DashboardShell from '../layouts/DashboardShell';
import { 
  Settings, 
  Calendar, 
  Layers, 
  CheckCircle2, 
  AlertCircle, 
  Save, 
  ShieldCheck, 
  Info,
  Clock,
  Sparkles,
  RefreshCw,
  History,
  Lock
} from 'lucide-react';
import { 
  getLeavePolicyApi, 
  updateLeavePolicyApi, 
  annualInitializeBalancesApi 
} from '../services/api';

export default function LeavePolicyConfig() {
  const [policy, setPolicy] = useState(null);
  const [categories, setCategories] = useState([]);
  const [entitlement, setEntitlement] = useState('');
  const [policyEstablishedAt, setPolicyEstablishedAt] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState(null);

  // Annual balance initialization state
  const [initializing, setInitializing] = useState(false);
  const [initMsg, setInitMsg] = useState(null);

  useEffect(() => {
    async function loadPolicy() {
      setLoading(true);
      try {
        const res = await getLeavePolicyApi(2026);
        if (res.success) {
          if (res.policy) {
            setPolicy(res.policy);
            setCategories(res.policy.categories || res.categories || []);
            setEntitlement(res.policy.currentAnnualEntitlement ?? res.policy.annualEntitlement ?? '');
            setNotes(res.policy.policyNotes || '');
            if (res.policy.policyEstablishedAt) {
              setPolicyEstablishedAt(new Date(res.policy.policyEstablishedAt).toISOString().split('T')[0]);
            } else {
              setPolicyEstablishedAt(new Date().toISOString().split('T')[0]);
            }
          } else {
            // Unconfigured policy - preserve institutional default categories
            setPolicy(null);
            setCategories(res.categories || []);
            setEntitlement('');
            setPolicyEstablishedAt(new Date().toISOString().split('T')[0]);
          }
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    loadPolicy();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!entitlement || entitlement <= 0) {
      alert('Please enter a valid positive annual entitlement in days.');
      return;
    }

    if (!policy?.policyEstablishedAt && !policyEstablishedAt) {
      alert('Policy establishment cutoff date is required for initial configuration.');
      return;
    }

    const actionText = policy?.configured
      ? `Confirm update: Set current annual paid entitlement to ${entitlement} days for calendar year ${policy?.year || 2026}? (Existing balances remain unchanged under Option B).`
      : `Confirm initial setup: Establish annual paid entitlement of ${entitlement} days with cutoff ${policyEstablishedAt}?`;

    if (!window.confirm(actionText)) {
      return;
    }

    setSaving(true);
    setStatusMsg(null);
    try {
      const payload = {
        year: policy?.year || 2026,
        annualEntitlement: parseInt(entitlement, 10),
        policyNotes: notes,
      };

      if (!policy?.policyEstablishedAt) {
        payload.policyEstablishedAt = new Date(policyEstablishedAt).toISOString();
      }

      const res = await updateLeavePolicyApi(payload);

      if (res.success) {
        setPolicy(res.policy);
        setStatusMsg({ type: 'success', text: res.message || 'Policy saved successfully.' });
      } else {
        setStatusMsg({ type: 'error', text: res.message || 'Failed to update policy.' });
      }
    } catch {
      setStatusMsg({ type: 'error', text: 'Network error updating policy.' });
    } finally {
      setSaving(false);
    }
  };

  const handleAnnualInitialize = async () => {
    if (!window.confirm('Initialize or update leave balances for all active faculty members based on the configured policy?')) {
      return;
    }
    setInitializing(true);
    setInitMsg(null);
    try {
      const res = await annualInitializeBalancesApi(policy?.year || 2026);
      if (res.success) {
        setInitMsg({
          type: 'success',
          text: `Annual balance provisioning complete. Created ${res.createdCount} new balance record(s), preserved ${res.existingCount} existing record(s).`
        });
      } else {
        setInitMsg({
          type: 'error',
          text: res.message || 'Failed to initialize balances.'
        });
      }
    } catch {
      setInitMsg({
        type: 'error',
        text: 'Network error during balance initialization.'
      });
    } finally {
      setInitializing(false);
    }
  };

  return (
    <DashboardShell
      roleTitle="Leave Policy & Category Configuration"
      roleBadgeColor="bg-purple-100 text-purple-800 border-purple-300"
    >
      <div className="space-y-8">
        {/* Policy Notice Banner */}
        <div className="bg-white p-5 rounded-2xl border border-secondary/30 shadow-xs flex items-start gap-3">
          <div className="p-2.5 bg-blue-50 text-secondary rounded-xl">
            <Info className="w-5 h-5" />
          </div>
          <div className="text-xs text-slate-600 space-y-1">
            <h2 className="text-sm font-bold text-slate-800">
              Institutional Common Paid-Leave System
            </h2>
            <p>
              In accordance with institutional guidelines, all faculty members share <strong>ONE common annual paid-leave entitlement</strong>. 
              The 5 paid categories (Casual, Duty, Commuted, Earned, Compensatory) draw from this single pool. 
              <strong>Loss of Pay (LOP)</strong> is tracked as an independent unpaid category and does not deduct from the paid balance.
            </p>
          </div>
        </div>

        {statusMsg && (
          <div
            className={`p-4 rounded-xl text-xs flex items-center gap-2 border ${
              statusMsg.type === 'success'
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                : 'bg-rose-50 text-rose-800 border-rose-200'
            }`}
          >
            {statusMsg.type === 'success' ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
            <span>{statusMsg.text}</span>
          </div>
        )}

        {initMsg && (
          <div
            className={`p-4 rounded-xl text-xs flex items-center gap-2 border ${
              initMsg.type === 'success'
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                : 'bg-rose-50 text-rose-800 border-rose-200'
            }`}
          >
            {initMsg.type === 'success' ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
            <span>{initMsg.text}</span>
          </div>
        )}

        {/* Provisioning Callout */}
        {policy?.configured && (
          <div className="bg-slate-50 border border-slate-200 p-4 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Sparkles className="w-5 h-5 text-secondary" />
              <div>
                <h3 className="text-xs font-bold text-slate-800">Provision Faculty Leave Balances</h3>
                <p className="text-[11px] text-slate-500">
                  Provision current-year balances for active faculty members using this configured policy.
                </p>
              </div>
            </div>
            <button
              onClick={handleAnnualInitialize}
              disabled={initializing}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0d9488] hover:bg-[#0f766e] text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer shrink-0"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${initializing ? 'animate-spin' : ''}`} />
              {initializing ? 'Provisioning...' : 'Run Annual Initialization'}
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Configuration Card */}
          <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div>
                <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
                  <Settings className="w-5 h-5 text-primary" />
                  Annual Entitlement Configuration
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Principal-controlled baseline and entitlement for calendar year {policy?.year || 2026}.
                </p>
              </div>
              <span className="text-xs font-mono font-bold bg-slate-100 text-slate-700 px-3 py-1 rounded-lg">
                Cycle: Jan 1 – Dec 31 ({policy?.year || 2026})
              </span>
            </div>

            <form onSubmit={handleSave} className="space-y-5 text-xs">
              {/* Preserved Baseline Display if set */}
              {policy?.baseAnnualEntitlement !== undefined && (
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between">
                  <div>
                    <span className="text-[11px] font-semibold text-slate-500 uppercase">Original Base Baseline:</span>
                    <p className="text-xs text-slate-700 font-bold mt-0.5">
                      {policy.baseAnnualEntitlement} Days (Preserved for existing faculty)
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="text-[11px] font-semibold text-slate-500 uppercase">Current Entitlement:</span>
                    <p className="text-xs text-primary font-bold mt-0.5">
                      {policy.currentAnnualEntitlement ?? policy.annualEntitlement} Days
                    </p>
                  </div>
                </div>
              )}

              {/* Establishment Cutoff Field */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Policy Establishment Cutoff Date <span className="text-rose-500">*</span>
                </label>
                {policy?.policyEstablishedAt ? (
                  <div className="flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 text-slate-700">
                    <Lock className="w-3.5 h-3.5 text-slate-400" />
                    <span className="font-mono font-semibold">
                      {new Date(policy.policyEstablishedAt).toLocaleDateString('en-IN', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric'
                      })}
                    </span>
                    <span className="text-[11px] text-slate-400 ml-auto">
                      (Established baseline cutoff — immutable)
                    </span>
                  </div>
                ) : (
                  <div>
                    <input
                      type="date"
                      value={policyEstablishedAt}
                      onChange={(e) => setPolicyEstablishedAt(e.target.value)}
                      required
                      className="w-full sm:w-64 px-3 py-2 rounded-lg border border-slate-300 font-medium text-slate-800 focus:outline-none focus:border-secondary"
                    />
                    <p className="text-[11px] text-slate-400 mt-1">
                      Defines the cutoff between existing faculty (receiving baseline) and post-establishment joiners.
                    </p>
                  </div>
                )}
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Common Annual Paid-Leave Entitlement (Days) <span className="text-rose-500">*</span>
                </label>
                <div className="flex items-center gap-3">
                  <input
                    type="number"
                    min="1"
                    max="60"
                    placeholder="e.g. 15"
                    value={entitlement}
                    onChange={(e) => setEntitlement(e.target.value)}
                    required
                    className="w-32 px-3 py-2 rounded-lg border border-slate-300 font-bold text-sm text-slate-800 focus:outline-none focus:border-secondary"
                  />
                  <span className="text-slate-500">days per calendar year per faculty member</span>
                </div>
                <p className="text-[11px] text-slate-400 mt-1.5">
                  Configured by Principal. Under Option B, mid-year revisions do not retroactively alter existing balances.
                </p>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Institutional Policy Notes & Statutory References
                </label>
                <textarea
                  rows="3"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Record justification, Governing Body approval reference, or revision notes..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-none focus:border-secondary text-slate-700"
                />
              </div>

              {/* Revision History Table if any */}
              {policy?.revisions && policy.revisions.length > 0 && (
                <div className="pt-2">
                  <div className="flex items-center gap-2 mb-2">
                    <History className="w-4 h-4 text-secondary" />
                    <h4 className="font-bold text-slate-700">Entitlement Revision History</h4>
                  </div>
                  <div className="border border-slate-200 rounded-xl overflow-hidden">
                    <table className="w-full text-left border-collapse text-[11px]">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold">
                          <th className="py-2 px-3">Date</th>
                          <th className="py-2 px-3">Adjustment</th>
                          <th className="py-2 px-3">Notes</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-slate-600">
                        {policy.revisions.map((rev, idx) => (
                          <tr key={idx} className="hover:bg-slate-50/50">
                            <td className="py-2 px-3 font-mono text-slate-500">
                              {new Date(rev.revisedAt).toLocaleDateString('en-IN')}
                            </td>
                            <td className="py-2 px-3 font-semibold text-slate-800">
                              {rev.previousEntitlement} → {rev.newEntitlement} Days
                            </td>
                            <td className="py-2 px-3 text-slate-500">
                              {rev.remarks || 'Entitlement revision'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 text-slate-600 space-y-2">
                <div className="flex items-center gap-2 text-slate-800 font-semibold">
                  <ShieldCheck className="w-4 h-4 text-secondary" />
                  Mandatory Policy Rules & Institutional Invariants
                </div>
                <ul className="list-disc pl-5 space-y-1 text-[11px]">
                  <li><strong>Calendar Year:</strong> Runs strictly January 1 to December 31.</li>
                  <li><strong>No Carry-Forward:</strong> Unused paid days reset at year end without rolling over.</li>
                  <li><strong>Shared Balance:</strong> Casual, Duty, Commuted, Earned, Compensatory all draw from this common balance.</li>
                  <li><strong>Historical Preservation:</strong> Previous years remain locked and accessible for statutory audits.</li>
                </ul>
              </div>

              <div className="pt-2 text-right">
                <button
                  type="submit"
                  disabled={saving || loading}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg bg-[#0d9488] hover:bg-[#0f766e] text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  {saving ? 'Saving...' : 'Save Leave Policy'}
                </button>
              </div>
            </form>
          </div>

          {/* Supported Categories Card */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
            <h3 className="text-base font-bold text-slate-800 flex items-center gap-2 pb-3 border-b border-slate-100">
              <Layers className="w-5 h-5 text-secondary" />
              Supported Leave Categories (6)
            </h3>

            <div className="space-y-3">
              {(policy?.categories || categories)?.map((c) => (
                <div
                  key={c.code}
                  className={`p-3 rounded-xl border text-xs ${
                    c.isPaid
                      ? 'bg-blue-50/50 border-blue-200/70 text-slate-700'
                      : 'bg-amber-50/50 border-amber-200/70 text-amber-900'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-bold text-slate-800">{c.name}</span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        c.isPaid
                          ? 'bg-blue-100 text-blue-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {c.isPaid ? 'Shared Paid Balance' : 'Unpaid (Loss of Pay)'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    {c.description}
                  </p>
                </div>
              ))}
            </div>

            {/* Pending Decisions Documentation */}
            <div className="pt-2">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-slate-600 text-xs space-y-1">
                <div className="flex items-center gap-1.5 font-bold text-slate-700">
                  <Clock className="w-3.5 h-3.5 text-amber-600" />
                  Pending Institutional Policy Decisions
                </div>
                <p className="text-[11px] text-slate-500">
                  Category-specific eligibility sub-quotas, partial-year prorated joining allocations, 
                  and multi-year rollover caps require formal Governing Body approval before implementation.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}
