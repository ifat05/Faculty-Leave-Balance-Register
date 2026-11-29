import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FileQuestion, ArrowLeft, Home, Compass } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function NotFound() {
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const getDestination = () => {
    if (!isAuthenticated || !user) {
      return { path: '/login', label: 'Go to Login' };
    }
    if (user.role === 'PRINCIPAL') {
      return { path: '/dashboard/principal', label: 'Go to Dashboard' };
    }
    if (user.role === 'HOD') {
      return { path: '/dashboard/hod', label: 'Go to Dashboard' };
    }
    if (user.role === 'FACULTY') {
      return { path: '/dashboard/faculty', label: 'Go to Dashboard' };
    }
    return { path: '/login', label: 'Go to Login' };
  };

  const dest = getDestination();

  return (
    <div className="min-h-screen bg-[#f3f4f6] flex flex-col justify-center items-center px-4 font-sans text-[#374151]">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-sm border border-gray-200 p-8 text-center space-y-6">
        <div className="w-20 h-20 bg-teal-50 text-[#0d9488] rounded-2xl flex items-center justify-center mx-auto border border-teal-100 shadow-2xs">
          <Compass className="w-10 h-10 animate-spin-slow" />
        </div>

        <div className="space-y-2">
          <span className="text-4xl font-black text-[#0f2b48] tracking-tight block">
            404
          </span>
          <h1 className="text-xl font-bold text-gray-900">
            Page Not Found
          </h1>
          <p className="text-sm text-gray-600 leading-relaxed">
            The page you are looking for does not exist or may have been moved.
          </p>
        </div>

        <div className="pt-2 flex flex-col sm:flex-row gap-3 justify-center">
          <Link
            to={dest.path}
            className="py-2.5 px-5 rounded-lg bg-[#0f2b48] hover:bg-[#163b61] text-white text-xs font-semibold tracking-wide flex items-center justify-center gap-2 shadow-xs transition-colors"
          >
            <Home className="w-4 h-4" />
            <span>{dest.label}</span>
          </Link>
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="py-2.5 px-4 rounded-lg border border-gray-300 hover:bg-gray-50 text-gray-700 text-xs font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 text-gray-400" />
            <span>Go Back</span>
          </button>
        </div>

        <div className="pt-4 border-t border-gray-100 text-[11px] text-gray-400">
          Faculty Leave Balance Register • Academic Administration Portal
        </div>
      </div>
    </div>
  );
}
