import React, { useState, useEffect } from 'react';
import { 
  CheckCircle2, 
  AlertCircle, 
  Server, 
  Database, 
  Layers, 
  RefreshCw, 
  GraduationCap, 
  ExternalLink 
} from 'lucide-react';
import { checkHealth } from '../services/api';

export default function Welcome() {
  const [healthData, setHealthData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchStatus = async () => {
    setLoading(true);
    setError(null);
    const result = await checkHealth();
    if (result.success) {
      setHealthData(result.data);
    } else {
      setError(result.error);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchStatus();
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center items-center px-4 py-12">
      <div className="max-w-2xl w-full bg-white rounded-2xl shadow-sm border border-slate-200 p-8">
        {/* Header */}
        <div className="flex items-center gap-3 border-b border-slate-100 pb-6 mb-6">
          <div className="p-3 bg-blue-50 text-blue-600 rounded-xl">
            <GraduationCap className="w-8 h-8" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-800">
              Faculty Leave Balance Register
            </h1>
            <p className="text-sm text-slate-500 font-medium">
              Phase 0: Project Initialization & Foundation
            </p>
          </div>
        </div>

        {/* Status Callout */}
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 mb-6 flex items-start gap-3">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
          <div>
            <h2 className="text-sm font-semibold text-emerald-900">
              Foundation Ready
            </h2>
            <p className="text-xs text-emerald-700 mt-1">
              React + Vite + Tailwind CSS v4 + React Router + Lucide Icons are properly configured.
              No Phase 1 features, dashboards, or database schemas have been created yet.
            </p>
          </div>
        </div>

        {/* Backend & Database Health Check Card */}
        <div className="bg-slate-50 rounded-xl border border-slate-200 p-5 mb-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Server className="w-4 h-4 text-slate-600" />
              <h3 className="text-sm font-semibold text-slate-700">
                Backend API & Database Connection Status
              </h3>
            </div>
            <button
              onClick={fetchStatus}
              disabled={loading}
              className="flex items-center gap-1.5 text-xs font-medium text-blue-600 hover:text-blue-700 bg-white border border-slate-200 px-3 py-1.5 rounded-lg shadow-2xs hover:bg-slate-50 transition-colors disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>

          <div className="space-y-3">
            {/* Express API Status */}
            <div className="flex items-center justify-between bg-white px-3 py-2.5 rounded-lg border border-slate-200 text-xs">
              <span className="font-medium text-slate-600">Express API (/api/health)</span>
              {loading ? (
                <span className="text-slate-400">Checking...</span>
              ) : error ? (
                <span className="inline-flex items-center gap-1 text-amber-600 font-medium">
                  <AlertCircle className="w-3.5 h-3.5" /> Backend Offline (start server.js)
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-emerald-600 font-medium">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Online ({healthData?.message})
                </span>
              )}
            </div>

            {/* MongoDB Status */}
            <div className="flex items-center justify-between bg-white px-3 py-2.5 rounded-lg border border-slate-200 text-xs">
              <span className="font-medium text-slate-600 flex items-center gap-1.5">
                <Database className="w-3.5 h-3.5 text-slate-500" /> MongoDB Atlas
              </span>
              {loading ? (
                <span className="text-slate-400">Checking...</span>
              ) : error ? (
                <span className="text-slate-400">Unknown (Backend offline)</span>
              ) : healthData?.database?.status === 'connected' ? (
                <span className="inline-flex items-center gap-1 text-emerald-600 font-medium">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Connected
                </span>
              ) : healthData?.database?.status === 'not configured' ? (
                <span className="inline-flex items-center gap-1 text-amber-600 font-medium">
                  <AlertCircle className="w-3.5 h-3.5" /> Not Configured (Awaiting MONGODB_URI)
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-rose-600 font-medium">
                  <AlertCircle className="w-3.5 h-3.5" /> {healthData?.database?.status}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Stack Specs */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs mb-6">
          <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
            <span className="text-slate-400 block mb-1">Frontend</span>
            <span className="font-medium text-slate-700">React 19 + Vite</span>
          </div>
          <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
            <span className="text-slate-400 block mb-1">Styling</span>
            <span className="font-medium text-slate-700">Tailwind CSS v4</span>
          </div>
          <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
            <span className="text-slate-400 block mb-1">Routing</span>
            <span className="font-medium text-slate-700">React Router v7</span>
          </div>
          <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
            <span className="text-slate-400 block mb-1">Icons</span>
            <span className="font-medium text-slate-700">Lucide React</span>
          </div>
          <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
            <span className="text-slate-400 block mb-1">Backend</span>
            <span className="font-medium text-slate-700">Node.js + Express</span>
          </div>
          <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
            <span className="text-slate-400 block mb-1">Database</span>
            <span className="font-medium text-slate-700">Mongoose / Atlas</span>
          </div>
        </div>

        {/* Footer info & Navigation */}
        <div className="text-center text-xs text-slate-500 pt-4 border-t border-slate-100 flex items-center justify-between">
          <span>Phase 0 & 1A Foundation Ready</span>
          <a
            href="/login"
            className="text-xs font-semibold text-blue-600 hover:text-blue-700 bg-blue-50 px-3 py-1.5 rounded-lg border border-blue-200 transition-colors"
          >
            Go to Authentication Portal (/login) →
          </a>
        </div>
      </div>
    </div>
  );
}
