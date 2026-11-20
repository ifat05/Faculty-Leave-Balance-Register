import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { GraduationCap } from 'lucide-react';

export const getRoleDashboard = (role) => {
  switch (role) {
    case 'ADMIN':
      return '/dashboard/admin';
    case 'HOD':
      return '/dashboard/hod';
    case 'PRINCIPAL':
      return '/dashboard/principal';
    case 'FACULTY':
    default:
      return '/dashboard/faculty';
  }
};

export default function ProtectedRoute({ children, allowedRoles }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen bg-portal-bg flex flex-col items-center justify-center p-4">
        <div className="w-12 h-12 rounded-xl bg-primary text-white flex items-center justify-center shadow-md animate-pulse mb-4">
          <GraduationCap className="w-7 h-7" />
        </div>
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
          <div className="w-3.5 h-3.5 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
          Verifying Portal Session...
        </div>
      </div>
    );
  }

  // If not authenticated, redirect to login
  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // If user must change temporary password, force redirect to /change-password
  if (user.mustChangePassword && location.pathname !== '/change-password') {
    return <Navigate to="/change-password" replace />;
  }

  // If user role is not permitted for this route, redirect to their designated dashboard
  if (allowedRoles && allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    return <Navigate to={getRoleDashboard(user.role)} replace />;
  }

  return children;
}
