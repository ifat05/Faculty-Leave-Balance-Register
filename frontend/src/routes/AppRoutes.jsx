import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import Login from '../pages/Login';
import CreateAccount from '../pages/CreateAccount';
import ForgotPassword from '../pages/ForgotPassword';
import VerifyOtp from '../pages/VerifyOtp';
import ResetPassword from '../pages/ResetPassword';
import ChangePassword from '../pages/ChangePassword';
import Welcome from '../pages/Welcome';
import NotFound from '../pages/NotFound';
import ProtectedRoute from '../components/ProtectedRoute';

// Role Dashboards
import FacultyDashboard from '../pages/dashboards/FacultyDashboard';
import AdminDashboard from '../pages/dashboards/AdminDashboard';
import HodDashboard from '../pages/dashboards/HodDashboard';
import PrincipalDashboard from '../pages/dashboards/PrincipalDashboard';

export default function AppRoutes() {
  return (
    <Routes>
      {/* Default route redirects to /login */}
      <Route path="/" element={<Navigate to="/login" replace />} />

      {/* Public Authentication Pages */}
      <Route path="/login" element={<Login />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/verify-otp" element={<VerifyOtp />} />
      <Route path="/reset-password" element={<ResetPassword />} />

      {/* First-login or authenticated password change */}
      <Route
        path="/change-password"
        element={
          <ProtectedRoute>
            <ChangePassword />
          </ProtectedRoute>
        }
      />

      {/* Admin-only Account Creation */}
      <Route
        path="/create-account"
        element={
          <ProtectedRoute allowedRoles={['ADMIN']}>
            <CreateAccount />
          </ProtectedRoute>
        }
      />

      {/* Protected Role-Based Dashboards */}
      <Route
        path="/dashboard/faculty"
        element={
          <ProtectedRoute allowedRoles={['FACULTY']}>
            <FacultyDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/dashboard/admin"
        element={
          <ProtectedRoute allowedRoles={['ADMIN']}>
            <AdminDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/dashboard/hod"
        element={
          <ProtectedRoute allowedRoles={['HOD']}>
            <HodDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/dashboard/principal"
        element={
          <ProtectedRoute allowedRoles={['PRINCIPAL']}>
            <PrincipalDashboard />
          </ProtectedRoute>
        }
      />

      {/* Phase 0 Foundation Status Viewer */}
      <Route path="/foundation-status" element={<Welcome />} />

      {/* Catch-all 404 */}
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
