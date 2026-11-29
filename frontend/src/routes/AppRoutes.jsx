import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import Login from '../pages/Login';
import CreateAccount from '../pages/CreateAccount';
import ForgotPassword from '../pages/ForgotPassword';
import VerifyOtp from '../pages/VerifyOtp';
import ResetPassword from '../pages/ResetPassword';
import ChangePassword from '../pages/ChangePassword';
import NotFound from '../pages/NotFound';
import ProtectedRoute from '../components/ProtectedRoute';

// Role Dashboards
import FacultyDashboard from '../pages/dashboards/FacultyDashboard';
import HodDashboard from '../pages/dashboards/HodDashboard';
import PrincipalDashboard from '../pages/dashboards/PrincipalDashboard';

// Faculty Management & Leave Configuration
import FacultyDirectory from '../pages/FacultyDirectory';
import LeavePolicyConfig from '../pages/LeavePolicyConfig';
import LeaveBalances from '../pages/LeaveBalances';
import FacultyProfile from '../pages/FacultyProfile';

// Leave Application & Workflow Management
import ApplyLeave from '../pages/leave/ApplyLeave';
import LeaveList from '../pages/leave/LeaveList';
import AdjustmentLeaveList from '../pages/leave/AdjustmentLeaveList';
import HodPendingApprovals from '../pages/leave/HodPendingApprovals';
import PrincipalApprovals from '../pages/leave/PrincipalApprovals';

// Absence Tracking & Unapplied Leave
import FacultyAbsences from '../pages/absences/FacultyAbsences';
import DepartmentAbsences from '../pages/absences/DepartmentAbsences';
import PrincipalAbsences from '../pages/absences/PrincipalAbsences';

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

      {/* Principal-only Account Creation */}
      <Route
        path="/create-account"
        element={
          <ProtectedRoute allowedRoles={['PRINCIPAL']}>
            <CreateAccount />
          </ProtectedRoute>
        }
      />

      {/* Faculty Management & Leave Configuration */}
      <Route
        path="/faculty-directory"
        element={
          <ProtectedRoute allowedRoles={['PRINCIPAL', 'HOD']}>
            <FacultyDirectory />
          </ProtectedRoute>
        }
      />
      <Route
        path="/leave-policy"
        element={
          <ProtectedRoute allowedRoles={['PRINCIPAL']}>
            <LeavePolicyConfig />
          </ProtectedRoute>
        }
      />
      <Route
        path="/leave-balances"
        element={
          <ProtectedRoute allowedRoles={['PRINCIPAL', 'HOD']}>
            <LeaveBalances />
          </ProtectedRoute>
        }
      />
      <Route
        path="/profile"
        element={
          <ProtectedRoute>
            <FacultyProfile />
          </ProtectedRoute>
        }
      />

      {/* Leave Application & Workflow Routes */}
      <Route
        path="/leave/apply"
        element={
          <ProtectedRoute allowedRoles={['FACULTY', 'HOD']}>
            <ApplyLeave />
          </ProtectedRoute>
        }
      />
      <Route
        path="/leave/my-applications"
        element={
          <ProtectedRoute allowedRoles={['FACULTY', 'HOD']}>
            <LeaveList />
          </ProtectedRoute>
        }
      />
      <Route
        path="/leave/adjustments"
        element={
          <ProtectedRoute allowedRoles={['FACULTY', 'HOD']}>
            <AdjustmentLeaveList />
          </ProtectedRoute>
        }
      />
      <Route
        path="/leave/hod-approvals"
        element={
          <ProtectedRoute allowedRoles={['HOD']}>
            <HodPendingApprovals />
          </ProtectedRoute>
        }
      />
      <Route
        path="/leave/principal-approvals"
        element={
          <ProtectedRoute allowedRoles={['PRINCIPAL']}>
            <PrincipalApprovals />
          </ProtectedRoute>
        }
      />

      {/* Absence & Unapplied Leave Routes */}
      <Route
        path="/absences/my"
        element={
          <ProtectedRoute allowedRoles={['FACULTY', 'HOD']}>
            <FacultyAbsences />
          </ProtectedRoute>
        }
      />
      <Route
        path="/absences/department"
        element={
          <ProtectedRoute allowedRoles={['HOD']}>
            <DepartmentAbsences />
          </ProtectedRoute>
        }
      />
      <Route
        path="/absences/all"
        element={
          <ProtectedRoute allowedRoles={['PRINCIPAL']}>
            <PrincipalAbsences />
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
        element={<Navigate to="/dashboard/principal" replace />}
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

      {/* Catch-all 404 */}
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
