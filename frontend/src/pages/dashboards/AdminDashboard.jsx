import React from 'react';
import { Navigate } from 'react-router-dom';

/**
 * Legacy AdminDashboard redirect stub.
 * The Administrator role has been consolidated into the Principal Executive Portal.
 */
export default function AdminDashboard() {
  return <Navigate to="/dashboard/principal" replace />;
}
