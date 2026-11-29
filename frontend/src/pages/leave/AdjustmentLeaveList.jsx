import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import DashboardShell from '../../layouts/DashboardShell';
import { getMyWorkAdjustmentsApi } from '../../services/api';
import { 
  ArrowLeft, 
  Calendar, 
  RefreshCw,
  AlertCircle,
  FileText
} from 'lucide-react';

export default function AdjustmentLeaveList() {
  const [adjustments, setAdjustments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchAdjustments();
  }, []);

  const fetchAdjustments = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await getMyWorkAdjustmentsApi();
      if (res.success) {
        const flattened = [];
        (res.adjustments || []).forEach((app) => {
          (app.workAdjustments || []).forEach((adj) => {
            flattened.push({
              ...adj,
              applicationId: app.applicationId,
              category: app.category,
              status: app.status,
              startDate: app.startDate,
              endDate: app.endDate,
            });
          });
        });
        setAdjustments(flattened);
      } else {
        setError(res.message || 'Could not load work adjustments.');
      }
    } catch (err) {
      setError(err.message || 'Error connecting to server.');
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'PENDING_HOD':
        return (
          <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-orange-100 text-[#ea580c] border border-orange-200">
            Waiting for HOD
          </span>
        );
      case 'PENDING_PRINCIPAL':
        return (
          <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-blue-100 text-[#0f2b48] border border-blue-200">
            Waiting for Principal
          </span>
        );
      case 'APPROVED':
        return (
          <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-100 text-[#16a34a] border border-emerald-200">
            Approved
          </span>
        );
      case 'REJECTED_BY_HOD':
      case 'REJECTED_BY_PRINCIPAL':
        return (
          <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-red-100 text-[#dc2626] border border-red-200">
            Rejected
          </span>
        );
      default:
        return (
          <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-medium bg-gray-100 text-gray-700">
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
              to="/dashboard/faculty"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-500 hover:text-[#0f2b48] mb-1.5"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Dashboard
            </Link>
            <h1 className="text-xl sm:text-2xl font-bold text-[#0f2b48]">
              Work Adjustments
            </h1>
            <p className="text-xs text-gray-500 mt-0.5">
              Review all classes, labs, and work assigned to substitute teachers during your leave.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={fetchAdjustments}
              disabled={loading}
              className="p-2 rounded-lg border border-gray-300 text-gray-600 hover:bg-gray-100 transition-colors cursor-pointer"
              title="Refresh adjustments"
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

        {/* Error Alert */}
        {error && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Adjustments Table */}
        <div className="bg-white rounded-xl shadow-xs border border-gray-200 overflow-hidden">
          <div className="p-4 border-b border-gray-100 flex items-center justify-between text-xs text-gray-500">
            <span className="font-semibold text-gray-800">
              Total Adjustment Records: {adjustments.length}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200 text-gray-600 font-semibold">
                  <th className="py-3 px-4">Request #</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Class / Lab Details</th>
                  <th className="py-3 px-4">Substitute Teacher</th>
                  <th className="py-3 px-4 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {loading ? (
                  <tr>
                    <td colSpan="5" className="py-12 text-center text-gray-400">
                      Loading adjustments...
                    </td>
                  </tr>
                ) : adjustments.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="py-12 text-center text-gray-400">
                      No work adjustments found.
                    </td>
                  </tr>
                ) : (
                  adjustments.map((adj, idx) => (
                    <tr key={idx} className="hover:bg-gray-50/70 transition-colors">
                      <td className="py-3 px-4 font-mono font-bold text-gray-800">
                        {adj.applicationId}
                      </td>
                      <td className="py-3 px-4 text-gray-700 whitespace-nowrap">
                        {adj.date ? new Date(adj.date).toLocaleDateString('en-IN') : '—'}
                      </td>
                      <td className="py-3 px-4 text-gray-800 font-medium">
                        {adj.classDetails || '—'}
                      </td>
                      <td className="py-3 px-4 text-gray-800">
                        {adj.adjustedWith || '—'}
                      </td>
                      <td className="py-3 px-4 text-center">
                        {getStatusBadge(adj.status)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}
