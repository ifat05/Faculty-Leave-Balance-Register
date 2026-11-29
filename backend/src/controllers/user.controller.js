const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const User = require('../models/User');
const LeaveBalance = require('../models/LeaveBalance');
const { LeavePolicy } = require('../models/LeavePolicy');
const { isValidDate } = require('../services/leaveBalance.service');

/**
 * Generate a cryptographically secure random temporary password
 */
const generateSecureTemporaryPassword = (length = 12) => {
  const charset = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%&*';
  const bytes = crypto.randomBytes(length);
  let password = 'FLR-';
  for (let i = 0; i < length; i++) {
    password += charset[bytes[i] % charset.length];
  }
  return password;
};

/**
 * @desc    Create a new faculty/staff user account (Principal only)
 * @route   POST /api/users
 * @access  Private (Principal only)
 */
const createUser = async (req, res) => {
  try {
    const { 
      name, 
      employeeId, 
      staffId,
      email, 
      role, 
      department, 
      designation, 
      mobileNumber,
      joiningDate,
      isActive 
    } = req.body;

    const rawId = staffId || employeeId;

    // Validate required fields
    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, message: 'Faculty / Staff full name is required.' });
    }
    if (!rawId || !rawId.trim()) {
      return res.status(400).json({ success: false, message: 'Staff / Employee ID is required.' });
    }
    if (!email || !email.trim()) {
      return res.status(400).json({ success: false, message: 'Institutional email is required.' });
    }
    if (!department || !department.trim()) {
      return res.status(400).json({ success: false, message: 'Department is required.' });
    }
    if (!designation || !designation.trim()) {
      return res.status(400).json({ success: false, message: 'Designation is required.' });
    }

    // Required for new registrations as per Phase 3 specifications
    if (!mobileNumber || !mobileNumber.trim()) {
      return res.status(400).json({ success: false, message: 'Mobile number is required for new account registration.' });
    }
    if (!joiningDate || !isValidDate(joiningDate)) {
      return res.status(400).json({ success: false, message: 'A valid joining date is required for new account registration.' });
    }

    const cleanEmployeeId = rawId.trim().toUpperCase();
    const cleanEmail = email.trim().toLowerCase();
    const selectedRole = role ? role.toUpperCase() : 'FACULTY';

    // Verify role validity (only FACULTY, HOD, PRINCIPAL permitted)
    const allowedRoles = ['FACULTY', 'HOD', 'PRINCIPAL'];
    if (!allowedRoles.includes(selectedRole)) {
      return res.status(400).json({
        success: false,
        message: `Invalid role selected. Allowed roles: ${allowedRoles.join(', ')}`,
      });
    }

    // Check for duplicate employeeId / staffId
    const existingEmpId = await User.findOne({ employeeId: cleanEmployeeId });
    if (existingEmpId) {
      return res.status(400).json({
        success: false,
        message: `Staff ID "${cleanEmployeeId}" is already registered.`,
      });
    }

    // Check for duplicate email
    const existingEmail = await User.findOne({ email: cleanEmail });
    if (existingEmail) {
      return res.status(400).json({
        success: false,
        message: `Email "${cleanEmail}" is already registered to another user.`,
      });
    }

    // Generate cryptographically secure temporary password
    const temporaryPassword = generateSecureTemporaryPassword(10);

    // Hash temporary password
    const salt = await bcrypt.genSalt(12);
    const passwordHash = await bcrypt.hash(temporaryPassword, salt);

    const parsedJoiningDate = new Date(joiningDate);

    // Create user record with mustChangePassword = true
    const user = new User({
      name: name.trim(),
      employeeId: cleanEmployeeId,
      email: cleanEmail,
      passwordHash,
      role: selectedRole,
      department: department.trim(),
      designation: designation.trim(),
      mobileNumber: mobileNumber.trim(),
      joiningDate: parsedJoiningDate,
      isActive: isActive !== false,
      mustChangePassword: true,
      tokenVersion: 0,
    });

    await user.save();

    // Automatically initialize leave balance ONLY for FACULTY role if policy exists
    // (HOD and Principal do NOT receive faculty leave balances)
    if (selectedRole === 'FACULTY') {
      const currentYear = new Date().getFullYear();
      const activePolicy = await LeavePolicy.findOne({ year: currentYear });

      if (activePolicy && activePolicy.policyEstablishedAt && !Number.isNaN(new Date(activePolicy.policyEstablishedAt).getTime())) {
        const cutoffDate = new Date(activePolicy.policyEstablishedAt);
        const isMidYearJoiner = parsedJoiningDate > cutoffDate;

        if (isMidYearJoiner) {
          // Mid-year joiner pending confirmation
          await LeaveBalance.findOneAndUpdate(
            { user: user._id, year: currentYear },
            {
              $setOnInsert: {
                user: user._id,
                year: currentYear,
                annualEntitlement: 0,
                approvedLeaveUsed: 0,
                remainingBalance: 0,
                lopDays: 0,
                status: 'PENDING_POLICY_CONFIRMATION',
                ledger: [],
              },
            },
            { upsert: true, new: true }
          );
        } else {
          // Joined on or before cutoff date: baseline entitlement
          const initialEntry = {
            category: 'COMMON_PAID_POOL',
            days: activePolicy.baseAnnualEntitlement,
            action: 'INITIAL_ENTITLEMENT',
            remarks: `Initial common annual paid entitlement for calendar year ${currentYear}`,
            recordedAt: new Date(),
          };

          await LeaveBalance.findOneAndUpdate(
            { user: user._id, year: currentYear },
            {
              $setOnInsert: {
                user: user._id,
                year: currentYear,
                annualEntitlement: activePolicy.baseAnnualEntitlement,
                approvedLeaveUsed: 0,
                remainingBalance: activePolicy.baseAnnualEntitlement,
                lopDays: 0,
                status: 'ACTIVE',
                ledger: [initialEntry],
              },
            },
            { upsert: true, new: true }
          );
        }
      }
    }

    return res.status(201).json({
      success: true,
      message: `Account for ${user.name} created successfully.`,
      temporaryPassword,
      user: {
        id: user._id,
        name: user.name,
        employeeId: user.employeeId,
        staffId: user.employeeId,
        email: user.email,
        role: user.role,
        department: user.department,
        designation: user.designation,
        mobileNumber: user.mobileNumber,
        joiningDate: user.joiningDate,
        isActive: user.isActive,
        mustChangePassword: user.mustChangePassword,
      },
    });
  } catch (error) {
    console.error('Error creating user account:', error);
    return res.status(500).json({
      success: false,
      message: 'An internal server error occurred while creating the account.',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

/**
 * @desc    Get faculty directory records (Principal: all; HOD: departmental only)
 * @route   GET /api/users
 * @access  Private (Principal, HOD)
 */
const getUsers = async (req, res) => {
  try {
    const { role, department: userDept } = req.user;
    const { search, department, status, page = 1, limit = 50 } = req.query;

    // Strictly restrict directory queries to role FACULTY
    // HOD and Principal accounts must not appear in the Faculty Directory
    const query = { role: 'FACULTY' };

    // RBAC Scoping:
    if (role === 'HOD') {
      // HOD locked strictly to their department
      query.department = userDept;
    } else if (role === 'PRINCIPAL') {
      // Principal sees all, optional department filter
      if (department && department !== 'ALL') {
        query.department = department;
      }
    } else {
      // Faculty are strictly forbidden from accessing the directory
      return res.status(403).json({
        success: false,
        message: 'Access denied. You are not authorized to view the faculty directory.',
      });
    }

    // Status filter
    if (status && status !== 'ALL') {
      query.isActive = status === 'ACTIVE';
    }

    // Search filter (staffId / employeeId or name or email)
    if (search && search.trim()) {
      const term = search.trim();
      query.$and = [
        { role: 'FACULTY' },
        {
          $or: [
            { name: { $regex: term, $options: 'i' } },
            { employeeId: { $regex: term, $options: 'i' } },
            { email: { $regex: term, $options: 'i' } },
          ],
        },
      ];
      delete query.role;
    }

    const pageNum = Math.max(1, parseInt(page, 10));
    const pageSize = Math.min(100, Math.max(1, parseInt(limit, 10)));
    const skip = (pageNum - 1) * pageSize;

    const [users, total] = await Promise.all([
      User.find(query)
        .sort({ department: 1, name: 1 })
        .skip(skip)
        .limit(pageSize),
      User.countDocuments(query),
    ]);

    return res.status(200).json({
      success: true,
      total,
      page: pageNum,
      pages: Math.ceil(total / pageSize),
      users,
    });
  } catch (error) {
    console.error('Error fetching users:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve faculty directory.',
    });
  }
};

/**
 * @desc    Get single user profile
 * @route   GET /api/users/:id
 * @access  Private (Principal, HOD for dept, Faculty for self)
 */
const getUserById = async (req, res) => {
  try {
    const { id } = req.params;
    const { role, department: userDept, _id: currentUserId } = req.user;

    const targetUser = await User.findById(id);
    if (!targetUser) {
      return res.status(404).json({ success: false, message: 'Faculty record not found.' });
    }

    // Authorization checks
    if (role === 'FACULTY') {
      if (targetUser._id.toString() !== currentUserId.toString()) {
        return res.status(403).json({ success: false, message: 'Unauthorized to view other faculty profiles.' });
      }
    } else if (role === 'HOD') {
      if (targetUser.role !== 'FACULTY' || targetUser.department !== userDept) {
        return res.status(403).json({ success: false, message: 'Unauthorized to view faculty outside your department.' });
      }
    }

    return res.status(200).json({
      success: true,
      user: targetUser,
    });
  } catch (error) {
    console.error('Error fetching user profile:', error);
    return res.status(500).json({ success: false, message: 'Failed to retrieve user profile.' });
  }
};

/**
 * @desc    Edit official faculty information (Principal only)
 * @route   PUT /api/users/:id
 * @access  Private (Principal only)
 */
const updateUser = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, mobileNumber, department, designation, joiningDate, isActive } = req.body;

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'Faculty member not found.' });
    }

    if (name) user.name = name.trim();
    if (mobileNumber !== undefined) user.mobileNumber = mobileNumber ? mobileNumber.trim() : null;
    if (department) user.department = department.trim();
    if (designation) user.designation = designation.trim();
    if (joiningDate !== undefined) {
      if (joiningDate === null || joiningDate === '') {
        user.joiningDate = null;
      } else if (isValidDate(joiningDate)) {
        user.joiningDate = new Date(joiningDate);
      } else {
        return res.status(400).json({ success: false, message: 'Invalid joining date format provided.' });
      }
    }
    if (isActive !== undefined) user.isActive = Boolean(isActive);

    await user.save();

    return res.status(200).json({
      success: true,
      message: `Profile details for ${user.name} updated successfully.`,
      user,
    });
  } catch (error) {
    console.error('Error updating user:', error);
    return res.status(500).json({ success: false, message: 'Failed to update faculty information.' });
  }
};

/**
 * @desc    Activate or deactivate faculty account (Principal only)
 * @route   PATCH /api/users/:id/status
 * @access  Private (Principal only)
 */
const toggleUserStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { isActive } = req.body;

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'Faculty member not found.' });
    }

    user.isActive = isActive !== undefined ? Boolean(isActive) : !user.isActive;
    await user.save();

    return res.status(200).json({
      success: true,
      message: `Account status for ${user.name} is now ${user.isActive ? 'ACTIVE' : 'INACTIVE'}.`,
      isActive: user.isActive,
    });
  } catch (error) {
    console.error('Error toggling user status:', error);
    return res.status(500).json({ success: false, message: 'Failed to update account status.' });
  }
};

module.exports = {
  createUser,
  getUsers,
  getUserById,
  updateUser,
  toggleUserStatus,
};
