import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import DashboardShell from '../layouts/DashboardShell';
import { 
  Users, 
  Search, 
  Filter, 
  UserPlus, 
  CheckCircle2, 
  XCircle, 
  Eye, 
  Edit3, 
  Building2, 
  Briefcase, 
  Mail, 
  Phone, 
  Calendar, 
  BadgeCheck,
  AlertCircle,
  RefreshCw,
  X
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getUsersApi, updateUserApi, toggleUserStatusApi } from '../services/api';
import { DEPARTMENTS, DESIGNATIONS } from '../data/demoAccounts';

export default function FacultyDirectory() {
  const { user } = useAuth();
  const isPrincipal = user?.role === 'PRINCIPAL';
  const isHod = user?.role === 'HOD';

  const [facultyList, setFacultyList] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDept, setSelectedDept] = useState(isHod ? user.department : 'ALL');
  const [selectedStatus, setSelectedStatus] = useState('ALL');
  const [serverError, setServerError] = useState('');

  // Modals
  const [viewingUser, setViewingUser] = useState(null);
  const [editingUser, setEditingUser] = useState(null);
  const [editFormData, setEditFormData] = useState({});
  const [isUpdating, setIsUpdating] = useState(false);
  const [modalSuccess, setModalSuccess] = useState('');
  const [profileCompletionFilter, setProfileCompletionFilter] = useState('ALL');

  const fetchFaculty = useCallback(async () => {
    setLoading(true);
    setServerError('');
    try {
      const res = await getUsersApi({
        search: searchTerm,
        department: isHod ? user.department : selectedDept,
        status: selectedStatus,
      });

      if (res.success) {
        setFacultyList(res.users || []);
        setTotalCount(res.total || 0);
      } else {
        setServerError(res.message || 'Failed to load faculty records.');
      }
    } catch {
      setServerError('A network error occurred while communicating with the server.');
    } finally {
      setLoading(false);
    }
  }, [searchTerm, selectedDept, selectedStatus, isHod, user?.department]);

  useEffect(() => {
    fetchFaculty();
  }, [fetchFaculty]);

  const handleEditOpen = (u) => {
    setEditingUser(u);
    setEditFormData({
      name: u.name,
      mobileNumber: u.mobileNumber || '',
      department: u.department,
      designation: u.designation,
      joiningDate: u.joiningDate ? new Date(u.joiningDate).toISOString().split('T')[0] : '',
      isActive: u.isActive,
    });
    setModalSuccess('');
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    setIsUpdating(true);
    try {
      const res = await updateUserApi(editingUser._id, editFormData);
      if (res.success) {
        setModalSuccess('Faculty profile updated successfully.');
        setTimeout(() => {
          setEditingUser(null);
          setModalSuccess('');
          fetchFaculty();
        }, 1200);
      } else {
        alert(res.message || 'Failed to update user.');
      }
    } catch {
      alert('Error updating user.');
    } finally {
      setIsUpdating(false);
    }
  };

  const handleToggleStatus = async (u) => {
    const actionName = u.isActive ? 'deactivate' : 'activate';
    if (!window.confirm(`Are you sure you want to ${actionName} the account for ${u.name}?`)) {
      return;
    }

    try {
      const res = await toggleUserStatusApi(u._id, !u.isActive);
      if (res.success) {
        fetchFaculty();
      } else {
        alert(res.message || 'Failed to toggle account status.');
      }
    } catch {
      alert('Error updating status.');
    }
  };

  const displayedFaculty = facultyList.filter((f) => {
    if (profileCompletionFilter === 'INCOMPLETE') {
      return !f.mobileNumber || !f.joiningDate;
    }
    if (profileCompletionFilter === 'COMPLETE') {
      return !!f.mobileNumber && !!f.joiningDate;
    }
    return true;
  });

  return (
    <DashboardShell
      roleTitle={isPrincipal ? 'Institutional Faculty Directory' : 'Departmental Faculty Directory'}
      roleBadgeColor={isPrincipal ? 'bg-purple-100 text-purple-800 border-purple-300' : 'bg-amber-100 text-amber-800 border-amber-300'}
    >
      <div className="space-y-6">
        {/* Header Controls */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-slate-800 flex items-center gap-2">
              <Users className="w-5 h-5 text-primary" />
              {isPrincipal ? 'College-Wide Faculty & Staff Directory' : `Department Roster: ${user?.department}`}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Total registered records: <strong className="text-slate-700">{totalCount}</strong>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {isPrincipal && (
              <Link
                to="/create-account"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#0d9488] hover:bg-[#0f766e] text-white shadow-xs transition-colors"
              >
                <UserPlus className="w-4 h-4" />
                Register New Faculty
              </Link>
            )}

            <button
              onClick={fetchFaculty}
              className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 transition-colors"
              title="Refresh Directory"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs grid grid-cols-1 sm:grid-cols-4 gap-3">
          {/* Search */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
            <input
              type="text"
              placeholder="Search by Staff ID, Name, Email..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-200 focus:outline-none focus:border-secondary"
            />
          </div>

          {/* Department Filter (Principal Only) */}
          {isPrincipal ? (
            <select
              value={selectedDept}
              onChange={(e) => setSelectedDept(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 focus:outline-none focus:border-secondary bg-white text-slate-700"
            >
              <option value="ALL">All Departments</option>
              {DEPARTMENTS.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>
          ) : (
            <div className="px-3 py-2 text-xs rounded-lg bg-slate-50 border border-slate-200 text-slate-600 flex items-center gap-2">
              <Building2 className="w-3.5 h-3.5 text-secondary" />
              <span>{user?.department}</span>
            </div>
          )}

          {/* Status Filter */}
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 focus:outline-none focus:border-secondary bg-white text-slate-700"
          >
            <option value="ALL">All Account Statuses</option>
            <option value="ACTIVE">Active Accounts</option>
            <option value="INACTIVE">Inactive (Suspended)</option>
          </select>

          {/* Profile Completion Filter */}
          <select
            value={profileCompletionFilter}
            onChange={(e) => setProfileCompletionFilter(e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 focus:outline-none focus:border-secondary bg-white text-slate-700"
          >
            <option value="ALL">All Profiles</option>
            <option value="COMPLETE">Complete Profiles</option>
            <option value="INCOMPLETE">Incomplete Profiles</option>
          </select>
        </div>

        {serverError && (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-center gap-2">
            <AlertCircle className="w-4 h-4" />
            <span>{serverError}</span>
          </div>
        )}

        {/* Faculty Roster Table */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider">
                  <th className="py-3 px-4">Staff ID</th>
                  <th className="py-3 px-4">Faculty Name</th>
                  <th className="py-3 px-4">Department</th>
                  <th className="py-3 px-4">Designation</th>
                  <th className="py-3 px-4">Mobile</th>
                  <th className="py-3 px-4">Joining Date</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {loading ? (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-slate-400">
                      <div className="flex items-center justify-center gap-2">
                        <div className="w-4 h-4 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
                        Loading faculty records from MongoDB...
                      </div>
                    </td>
                  </tr>
                ) : displayedFaculty.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-slate-400">
                      No faculty records match your criteria.
                    </td>
                  </tr>
                ) : (
                  displayedFaculty.map((f) => (
                    <tr key={f._id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-3 px-4 font-mono font-bold text-primary">
                        {f.employeeId || f.staffId}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-slate-800">{f.name}</span>
                          {(!f.mobileNumber || !f.joiningDate) && (
                            <span 
                              className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded"
                              title="Profile Incomplete: Missing official mobile number or joining date"
                            >
                              <AlertCircle className="w-3 h-3 text-amber-500" />
                              Incomplete
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-400">{f.email}</div>
                      </td>
                      <td className="py-3 px-4 text-slate-600">{f.department}</td>
                      <td className="py-3 px-4 text-slate-600">{f.designation}</td>
                      <td className="py-3 px-4 text-slate-600 font-mono text-[11px]">
                        {f.mobileNumber ? (
                          f.mobileNumber
                        ) : (
                          <span className="text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded text-[10px] font-medium border border-amber-200">
                            Not registered
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-slate-500">
                        {f.joiningDate ? (
                          new Date(f.joiningDate).toLocaleDateString('en-IN')
                        ) : (
                          <span className="text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded text-[10px] font-medium border border-amber-200">
                            Not registered
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span
                          className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                            f.isActive
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-rose-50 text-rose-700 border border-rose-200'
                          }`}
                        >
                          {f.isActive ? (
                            <>
                              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                              Active
                            </>
                          ) : (
                            <>
                              <XCircle className="w-3 h-3 text-rose-600" />
                              Inactive
                            </>
                          )}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1">
                          {/* View Profile */}
                          <button
                            onClick={() => setViewingUser(f)}
                            className="p-1.5 rounded-md hover:bg-slate-100 text-slate-500 hover:text-primary transition-colors cursor-pointer"
                            title="View Profile"
                          >
                            <Eye className="w-4 h-4" />
                          </button>

                          {/* Edit (Principal Only) */}
                          {isPrincipal && (
                            <>
                              <button
                                onClick={() => handleEditOpen(f)}
                                className="p-1.5 rounded-md hover:bg-slate-100 text-slate-500 hover:text-amber-600 transition-colors cursor-pointer"
                                title="Edit Information"
                              >
                                <Edit3 className="w-4 h-4" />
                              </button>

                              <button
                                onClick={() => handleToggleStatus(f)}
                                className={`text-[11px] font-medium px-2 py-1 rounded transition-colors ${
                                  f.isActive
                                    ? 'text-rose-600 hover:bg-rose-50'
                                    : 'text-emerald-600 hover:bg-emerald-50'
                                }`}
                              >
                                {f.isActive ? 'Deactivate' : 'Activate'}
                              </button>
                            </>
                          )}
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

      {/* View Profile Modal */}
      {viewingUser && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-4">
              <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
                <BadgeCheck className="w-5 h-5 text-secondary" />
                Official Faculty Profile
              </h3>
              <button
                onClick={() => setViewingUser(null)}
                className="p-1 rounded-md text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs bg-slate-50 p-4 rounded-xl border border-slate-200 text-slate-700">
              <div className="flex justify-between py-1 border-b border-slate-200/60">
                <span className="text-slate-400">Staff ID:</span>
                <span className="font-mono font-bold text-primary">{viewingUser.employeeId || viewingUser.staffId}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-200/60">
                <span className="text-slate-400">Full Name:</span>
                <span className="font-semibold text-slate-800">{viewingUser.name}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-200/60">
                <span className="text-slate-400">Institutional Email:</span>
                <span className="font-semibold text-slate-800">{viewingUser.email}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-200/60">
                <span className="text-slate-400">Mobile Number:</span>
                <span className="font-medium text-slate-800">{viewingUser.mobileNumber || 'Not provided'}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-200/60">
                <span className="text-slate-400">Department:</span>
                <span className="font-medium text-slate-800">{viewingUser.department}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-200/60">
                <span className="text-slate-400">Designation:</span>
                <span className="font-medium text-slate-800">{viewingUser.designation}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-200/60">
                <span className="text-slate-400">Joining Date:</span>
                <span className="font-medium text-slate-800">
                  {viewingUser.joiningDate ? new Date(viewingUser.joiningDate).toLocaleDateString('en-IN') : 'N/A'}
                </span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate-400">Account Status:</span>
                <span className={`font-bold ${viewingUser.isActive ? 'text-emerald-600' : 'text-rose-600'}`}>
                  {viewingUser.isActive ? 'Active (Operational)' : 'Inactive (Suspended)'}
                </span>
              </div>
            </div>

            <div className="mt-5 text-right">
              <button
                onClick={() => setViewingUser(null)}
                className="px-4 py-2 text-xs font-semibold rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Faculty Modal (Principal Only) */}
      {editingUser && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-slate-200 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-4">
              <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
                <Edit3 className="w-5 h-5 text-primary" />
                Edit Faculty Details: {editingUser.name}
              </h3>
              <button
                onClick={() => setEditingUser(null)}
                className="p-1 rounded-md text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {modalSuccess && (
              <div className="mb-4 p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-700 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4" />
                <span>{modalSuccess}</span>
              </div>
            )}

            {(!editingUser.mobileNumber || !editingUser.joiningDate) && (
              <div className="mb-4 p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-800 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" />
                <div>
                  <span className="font-bold">Missing Official Faculty Data:</span>
                  <p className="text-[11px] text-amber-700 mt-0.5">
                    This faculty record is missing {!editingUser.mobileNumber && !editingUser.joiningDate ? 'an official mobile number and joining date' : !editingUser.mobileNumber ? 'an official mobile number' : 'an official joining date'}. Please complete these records to ensure accurate leave balance allocation and communications.
                  </p>
                </div>
              </div>
            )}

            <form onSubmit={handleEditSubmit} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Staff ID (Read-only)</label>
                <input
                  type="text"
                  value={editingUser.employeeId || editingUser.staffId}
                  disabled
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 text-slate-500 font-mono"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Full Name</label>
                <input
                  type="text"
                  value={editFormData.name}
                  onChange={(e) => setEditFormData({ ...editFormData, name: e.target.value })}
                  required
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-none focus:border-secondary"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Mobile Number</label>
                  <input
                    type="text"
                    value={editFormData.mobileNumber}
                    onChange={(e) => setEditFormData({ ...editFormData, mobileNumber: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-none focus:border-secondary"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Joining Date</label>
                  <input
                    type="date"
                    value={editFormData.joiningDate}
                    onChange={(e) => setEditFormData({ ...editFormData, joiningDate: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-none focus:border-secondary"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Department</label>
                  <select
                    value={editFormData.department}
                    onChange={(e) => setEditFormData({ ...editFormData, department: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-none focus:border-secondary bg-white"
                  >
                    {DEPARTMENTS.map((dept) => (
                      <option key={dept} value={dept}>
                        {dept}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Designation</label>
                  <select
                    value={editFormData.designation}
                    onChange={(e) => setEditFormData({ ...editFormData, designation: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-none focus:border-secondary bg-white"
                  >
                    {DESIGNATIONS.map((desig) => (
                      <option key={desig} value={desig}>
                        {desig}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Account Status</label>
                <select
                  value={editFormData.isActive ? 'ACTIVE' : 'INACTIVE'}
                  onChange={(e) => setEditFormData({ ...editFormData, isActive: e.target.value === 'ACTIVE' })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-none focus:border-secondary bg-white"
                >
                  <option value="ACTIVE">Active (Can Sign In)</option>
                  <option value="INACTIVE">Inactive (Suspended)</option>
                </select>
              </div>

              <div className="pt-3 flex gap-3">
                <button
                  type="button"
                  onClick={() => setEditingUser(null)}
                  className="flex-1 py-2 text-xs font-semibold rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isUpdating}
                  className="flex-1 py-2 text-xs font-semibold rounded-lg bg-primary hover:bg-primary-hover text-white transition-colors"
                >
                  {isUpdating ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
