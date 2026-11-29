const LeaveBalance = require('../models/LeaveBalance');
const { LeavePolicy, DEFAULT_LEAVE_CATEGORIES } = require('../models/LeavePolicy');
const User = require('../models/User');
const {
  initializeYearlyBalances,
  resolvePendingBalance,
  deductPaidLeave,
  recordLop,
} = require('../services/leaveBalance.service');

/**
 * @desc    Get all faculty leave balances (Principal only)
 * @route   GET /api/leave-balances
 * @access  Private (Principal only)
 */
const getAllBalances = async (req, res) => {
  try {
    const { year, department, search, page = 1, limit = 50 } = req.query;
    const targetYear = year ? parseInt(year, 10) : new Date().getFullYear();

    // 1. Build user query strictly for role FACULTY
    // HOD and Principal accounts must NEVER appear in leave balance grids
    const userQuery = { role: 'FACULTY' };

    if (department && department !== 'ALL') {
      userQuery.department = department;
    }

    if (search && search.trim()) {
      const term = search.trim();
      userQuery.$or = [
        { name: { $regex: term, $options: 'i' } },
        { employeeId: { $regex: term, $options: 'i' } },
        { email: { $regex: term, $options: 'i' } },
      ];
    }

    const facultyUsers = await User.find(userQuery).select(
      'name employeeId email department designation mobileNumber joiningDate isActive role'
    );
    const facultyUserIds = facultyUsers.map((u) => u._id);

    // 2. Fetch balances for these faculty members
    const balanceQuery = {
      user: { $in: facultyUserIds },
      year: targetYear,
    };

    const pageNum = Math.max(1, parseInt(page, 10));
    const pageSize = Math.min(100, Math.max(1, parseInt(limit, 10)));
    const skip = (pageNum - 1) * pageSize;

    const [balances, total, policy] = await Promise.all([
      LeaveBalance.find(balanceQuery)
        .populate('user', 'name employeeId email department designation mobileNumber joiningDate isActive role')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(pageSize),
      LeaveBalance.countDocuments(balanceQuery),
      LeavePolicy.findOne({ year: targetYear }),
    ]);

    return res.status(200).json({
      success: true,
      total,
      year: targetYear,
      annualEntitlement: policy ? policy.currentAnnualEntitlement : null,
      policy: policy
        ? {
            configured: true,
            baseAnnualEntitlement: policy.baseAnnualEntitlement,
            currentAnnualEntitlement: policy.currentAnnualEntitlement,
            policyEstablishedAt: policy.policyEstablishedAt,
            categories: policy.categories,
          }
        : { configured: false },
      balances,
    });
  } catch (error) {
    console.error('Error fetching all leave balances:', error);
    return res.status(500).json({ success: false, message: 'Failed to retrieve faculty leave balances.' });
  }
};

/**
 * @desc    Get departmental faculty leave balances (HOD only)
 * @route   GET /api/leave-balances/department
 * @access  Private (HOD only)
 */
const getDepartmentBalances = async (req, res) => {
  try {
    const { department: userDept } = req.user;
    const { year, search } = req.query;
    const targetYear = year ? parseInt(year, 10) : new Date().getFullYear();

    // STRICT SERVER-SIDE LOCK: HOD can only see FACULTY in their own department
    const userQuery = {
      role: 'FACULTY',
      department: userDept,
    };

    if (search && search.trim()) {
      const term = search.trim();
      userQuery.$or = [
        { name: { $regex: term, $options: 'i' } },
        { employeeId: { $regex: term, $options: 'i' } },
        { email: { $regex: term, $options: 'i' } },
      ];
    }

    const facultyUsers = await User.find(userQuery).select(
      'name employeeId email department designation mobileNumber joiningDate isActive role'
    );
    const facultyUserIds = facultyUsers.map((u) => u._id);

    const balanceQuery = {
      user: { $in: facultyUserIds },
      year: targetYear,
    };

    const [balances, policy] = await Promise.all([
      LeaveBalance.find(balanceQuery)
        .populate('user', 'name employeeId email department designation mobileNumber joiningDate isActive role')
        .sort({ createdAt: -1 }),
      LeavePolicy.findOne({ year: targetYear }),
    ]);

    return res.status(200).json({
      success: true,
      department: userDept,
      year: targetYear,
      total: balances.length,
      annualEntitlement: policy ? policy.currentAnnualEntitlement : null,
      policy: policy
        ? {
            configured: true,
            baseAnnualEntitlement: policy.baseAnnualEntitlement,
            currentAnnualEntitlement: policy.currentAnnualEntitlement,
            policyEstablishedAt: policy.policyEstablishedAt,
            categories: policy.categories,
          }
        : { configured: false },
      balances,
    });
  } catch (error) {
    console.error('Error fetching department leave balances:', error);
    return res.status(500).json({ success: false, message: 'Failed to retrieve departmental leave balances.' });
  }
};

/**
 * @desc    Get personal leave balance & ledger (Faculty & Authenticated Users)
 * @route   GET /api/leave-balances/my-balance
 * @access  Private
 */
const getMyBalance = async (req, res) => {
  try {
    const userId = req.user._id;
    const targetYear = req.query.year ? parseInt(req.query.year, 10) : new Date().getFullYear();

    const [balance, policy] = await Promise.all([
      LeaveBalance.findOne({ user: userId, year: targetYear }).populate(
        'user',
        'name employeeId email department designation mobileNumber joiningDate role'
      ),
      LeavePolicy.findOne({ year: targetYear }),
    ]);

    // Do NOT initialize balances automatically on page visit!
    if (!balance) {
      return res.status(200).json({
        success: true,
        configured: false,
        balance: null,
        policy: policy
          ? {
              configured: true,
              baseAnnualEntitlement: policy.baseAnnualEntitlement,
              currentAnnualEntitlement: policy.currentAnnualEntitlement,
              categories: policy.categories,
            }
          : { configured: false },
        message: `No leave balance record found for calendar year ${targetYear}. Please contact the Principal.`,
      });
    }

    return res.status(200).json({
      success: true,
      configured: true,
      balance,
      policy: policy
        ? {
            configured: true,
            baseAnnualEntitlement: policy.baseAnnualEntitlement,
            currentAnnualEntitlement: policy.currentAnnualEntitlement,
            categories: policy.categories,
          }
        : { configured: false },
    });
  } catch (error) {
    console.error('Error fetching personal leave balance:', error);
    return res.status(500).json({ success: false, message: 'Failed to retrieve your leave balance.' });
  }
};

/**
 * @desc    Explicit annual balance initialization for active faculty (Principal only)
 * @route   POST /api/leave-balances/annual-initialize
 * @access  Private (Principal only)
 */
const annualInitialize = async (req, res) => {
  try {
    const targetYear = req.body.year ? parseInt(req.body.year, 10) : new Date().getFullYear();

    const result = await initializeYearlyBalances(targetYear);

    return res.status(200).json({
      success: true,
      message: `Annual leave balance initialization completed for calendar year ${targetYear}.`,
      createdCount: result.created,
      existingCount: result.existing,
      pendingCount: result.pendingConfirmation,
      result,
    });
  } catch (error) {
    console.error('Error in annual balance initialization:', error);
    return res.status(400).json({
      success: false,
      message: error.message || 'Failed to initialize annual leave balances.',
    });
  }
};

/**
 * @desc    Explicit Principal-authorized resolution of a pending balance
 * @route   POST /api/leave-balances/:id/resolve-pending
 * @access  Private (Principal only)
 */
const resolvePending = async (req, res) => {
  try {
    const { id } = req.params;
    const { remarks, customEntitlement, initialEntitlement } = req.body;

    const entitlementToUse = customEntitlement !== undefined ? customEntitlement : initialEntitlement;

    const updated = await resolvePendingBalance(id, {
      authorizedBy: req.user._id,
      remarks,
      customEntitlement: entitlementToUse !== undefined ? Number(entitlementToUse) : undefined,
    });

    return res.status(200).json({
      success: true,
      message: 'Pending balance successfully resolved and activated.',
      balance: updated,
    });
  } catch (error) {
    console.error('Error resolving pending balance:', error);
    return res.status(400).json({
      success: false,
      message: error.message || 'Failed to resolve pending balance.',
    });
  }
};

/**
 * @desc    Deduct paid leave atomically (Principal only / Application Approval)
 * @route   POST /api/leave-balances/:id/deduct
 * @access  Private (Principal only)
 */
const deductLeave = async (req, res) => {
  try {
    const { id } = req.params;
    const { category, days, referenceId, remarks } = req.body;

    const updated = await deductPaidLeave(id, {
      category,
      days: Number(days),
      referenceId,
      approvedBy: req.user._id,
      remarks,
    });

    return res.status(200).json({
      success: true,
      message: `Deducted ${days} day(s) for ${category} successfully.`,
      balance: updated,
    });
  } catch (error) {
    console.error('Error deducting leave:', error);
    return res.status(400).json({
      success: false,
      message: error.message || 'Failed to process leave deduction.',
    });
  }
};

/**
 * @desc    Record Loss of Pay (LOP) atomically (Principal only)
 * @route   POST /api/leave-balances/:id/lop
 * @access  Private (Principal only)
 */
const recordLossOfPay = async (req, res) => {
  try {
    const { id } = req.params;
    const { days, referenceId, remarks } = req.body;

    const updated = await recordLop(id, {
      days: Number(days),
      referenceId,
      approvedBy: req.user._id,
      remarks,
    });

    return res.status(200).json({
      success: true,
      message: `Recorded ${days} Loss of Pay day(s) successfully.`,
      balance: updated,
    });
  } catch (error) {
    console.error('Error recording LOP:', error);
    return res.status(400).json({
      success: false,
      message: error.message || 'Failed to record Loss of Pay.',
    });
  }
};

module.exports = {
  getAllBalances,
  getDepartmentBalances,
  getMyBalance,
  annualInitialize,
  resolvePending,
  deductLeave,
  recordLossOfPay,
};
