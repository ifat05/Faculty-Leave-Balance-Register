const LeaveBalance = require('../models/LeaveBalance');
const { LeavePolicy } = require('../models/LeavePolicy');
const User = require('../models/User');

const VALID_PAID_CATEGORIES = ['CASUAL', 'DUTY', 'COMMUTED', 'EARNED', 'COMPENSATORY'];

/**
 * Validates whether a value is a valid Date instance or parsable date string.
 */
const isValidDate = (d) => {
  if (!d) return false;
  const time = new Date(d).getTime();
  return typeof time === 'number' && !Number.isNaN(time);
};

/**
 * Deterministic remaining balance calculation (unmasked).
 * Never clamps with Math.max(0, ...).
 */
const calculateRemaining = (annualEntitlement, approvedLeaveUsed) => {
  return annualEntitlement - approvedLeaveUsed;
};

/**
 * Deduct paid leave atomically with integrity verification, race-condition prevention,
 * category validation, mandatory referenceId, and action-scoped duplicate protection.
 */
const deductPaidLeave = async (balanceId, { category, days, referenceId, approvedBy, remarks }, session = null) => {
  const queryOptions = session ? { session } : {};
  const updateOptions = session ? { new: true, session } : { new: true };

  // 1. Strict category whitelist validation (rejects LOP and COMMON_PAID_POOL)
  if (!VALID_PAID_CATEGORIES.includes(category)) {
    throw new Error(
      `Invalid paid leave category: '${category}'. Must be one of: ${VALID_PAID_CATEGORIES.join(', ')}.`
    );
  }

  // 2. Validate mandatory positive days
  if (typeof days !== 'number' || days <= 0) {
    throw new Error('Deduction days must be a strictly positive number');
  }

  // 3. Validate mandatory non-empty referenceId
  if (!referenceId || typeof referenceId !== 'string' || !referenceId.trim()) {
    throw new Error('A valid referenceId is mandatory for every approved paid-leave deduction');
  }
  const cleanReferenceId = referenceId.trim();

  // 4. Pre-deduction Data Integrity & Status Verification
  const existingDoc = await LeaveBalance.findById(balanceId, null, queryOptions);
  if (!existingDoc) {
    throw new Error('Leave balance record not found');
  }

  // Reject deduction if balance is pending policy confirmation
  if (existingDoc.status === 'PENDING_POLICY_CONFIRMATION') {
    throw new Error('Cannot deduct leave: faculty balance is pending institutional policy confirmation');
  }

  // Verify stored remainingBalance matches mathematical formula
  const expectedRemaining = calculateRemaining(existingDoc.annualEntitlement, existingDoc.approvedLeaveUsed);
  if (existingDoc.remainingBalance !== expectedRemaining) {
    throw new Error(
      `Data integrity error: Corrupted balance detected for balance ID ${balanceId}. ` +
      `Stored remainingBalance (${existingDoc.remainingBalance}) does not match ` +
      `annualEntitlement (${existingDoc.annualEntitlement}) - approvedLeaveUsed (${existingDoc.approvedLeaveUsed}) = ${expectedRemaining}. ` +
      `Deduction rejected.`
    );
  }

  // 5. Action-scoped duplicate check before query execution
  const alreadyProcessed = existingDoc.ledger.some(
    (entry) => entry.action === 'APPROVED_LEAVE_DEDUCTION' && entry.referenceId === cleanReferenceId
  );
  if (alreadyProcessed) {
    throw new Error(`Duplicate deduction rejected: Application ${cleanReferenceId} has already been deducted from this balance.`);
  }

  if (existingDoc.remainingBalance < days) {
    throw new Error(
      `Insufficient paid leave balance. Available: ${existingDoc.remainingBalance}, Requested: ${days}`
    );
  }

  // 6. Atomic MongoDB update query
  const query = {
    _id: balanceId,
    status: 'ACTIVE',
    remainingBalance: { $gte: days },
    ledger: {
      $not: {
        $elemMatch: {
          action: 'APPROVED_LEAVE_DEDUCTION',
          referenceId: cleanReferenceId,
        },
      },
    },
  };

  const newEntry = {
    category,
    days,
    action: 'APPROVED_LEAVE_DEDUCTION',
    referenceId: cleanReferenceId,
    approvedBy: approvedBy || null,
    remarks: remarks || `Leave deduction of ${days} day(s) for ${category}`,
    recordedAt: new Date(),
  };

  const updated = await LeaveBalance.findOneAndUpdate(
    query,
    {
      $inc: { approvedLeaveUsed: days, remainingBalance: -days },
      $push: { ledger: newEntry },
    },
    updateOptions
  );

  if (!updated) {
    const freshDoc = await LeaveBalance.findById(balanceId, null, queryOptions);
    if (!freshDoc) throw new Error('Leave balance record not found');
    if (freshDoc.status !== 'ACTIVE') {
      throw new Error(`Cannot deduct leave: balance status is ${freshDoc.status}`);
    }
    if (freshDoc.ledger.some((e) => e.action === 'APPROVED_LEAVE_DEDUCTION' && e.referenceId === cleanReferenceId)) {
      throw new Error(`Application ${cleanReferenceId} was processed concurrently by another request.`);
    }
    if (freshDoc.remainingBalance < days) {
      throw new Error(`Insufficient paid leave balance during concurrent execution. Available: ${freshDoc.remainingBalance}, Requested: ${days}`);
    }
    throw new Error('Atomic leave deduction failed due to a concurrency conflict.');
  }

  return updated;
};

/**
 * Record Loss of Pay (LOP) atomically with status checks, action-scoped duplicate protection,
 * and explicit error responses.
 */
const recordLop = async (balanceId, { days, referenceId, approvedBy, remarks }, session = null) => {
  const queryOptions = session ? { session } : {};
  const updateOptions = session ? { new: true, session } : { new: true };

  if (typeof days !== 'number' || days <= 0) {
    throw new Error('LOP days must be a strictly positive number');
  }

  // Mandatory non-empty referenceId validation (consistent with deductPaidLeave)
  if (!referenceId || typeof referenceId !== 'string' || !referenceId.trim()) {
    throw new Error('A valid referenceId is mandatory for every Loss of Pay record');
  }
  const cleanReferenceId = referenceId.trim();

  const existingDoc = await LeaveBalance.findById(balanceId, null, queryOptions);
  if (!existingDoc) {
    throw new Error('Leave balance record not found');
  }

  if (existingDoc.status === 'PENDING_POLICY_CONFIRMATION') {
    throw new Error('Cannot record Loss of Pay: faculty balance is pending institutional policy confirmation');
  }

  const isDuplicate = existingDoc.ledger.some(
    (entry) => entry.action === 'LOP_RECORDED' && entry.referenceId === cleanReferenceId
  );
  if (isDuplicate) {
    throw new Error(`Loss of Pay for application ${cleanReferenceId} has already been recorded.`);
  }

  const query = {
    _id: balanceId,
    status: 'ACTIVE',
    ledger: {
      $not: {
        $elemMatch: {
          action: 'LOP_RECORDED',
          referenceId: cleanReferenceId,
        },
      },
    },
  };

  const newEntry = {
    category: 'LOP',
    days,
    action: 'LOP_RECORDED',
    referenceId: cleanReferenceId,
    approvedBy: approvedBy || null,
    remarks: remarks || `Loss of Pay recorded for ${days} day(s)`,
    recordedAt: new Date(),
  };

  const updated = await LeaveBalance.findOneAndUpdate(
    query,
    {
      $inc: { lopDays: days },
      $push: { ledger: newEntry },
    },
    updateOptions
  );

  if (!updated) {
    const freshDoc = await LeaveBalance.findById(balanceId, null, queryOptions);
    if (!freshDoc) throw new Error('Leave balance record not found');
    if (freshDoc.status !== 'ACTIVE') {
      throw new Error(`Cannot record Loss of Pay: balance status is ${freshDoc.status}`);
    }
    if (freshDoc.ledger.some((e) => e.action === 'LOP_RECORDED' && e.referenceId === cleanReferenceId)) {
      throw new Error(`Loss of Pay for application ${cleanReferenceId} has already been recorded.`);
    }
    throw new Error('Atomic LOP recording failed due to a database update conflict.');
  }

  return updated;
};

/**
 * Initialize yearly leave balances for all active FACULTY accounts.
 * Validates policy configuration and explicit cutoff date before processing,
 * classifies faculty safely without inventing dates,
 * and recovers from concurrent duplicate-key errors (E11000).
 */
const initializeYearlyBalances = async (year) => {
  const policy = await LeavePolicy.findOne({ year });

  // A. Validate the policy before initialization
  if (
    !policy ||
    typeof policy.baseAnnualEntitlement !== 'number' ||
    !Number.isFinite(policy.baseAnnualEntitlement) ||
    policy.baseAnnualEntitlement <= 0
  ) {
    throw new Error(
      `Annual leave policy for year ${year} is not configured. Principal must configure a valid annual entitlement first.`
    );
  }

  if (
    !policy.policyEstablishedAt ||
    Number.isNaN(new Date(policy.policyEstablishedAt).getTime())
  ) {
    throw new Error(
      `Policy establishment date is missing or invalid for year ${year}. Principal must verify and configure policyEstablishedAt before annual balance initialization.`
    );
  }

  const cutoffDate = new Date(policy.policyEstablishedAt);
  // Query raw collection to preserve unparsable date values for strict validity inspection
  const facultyList = await User.collection.find({ role: 'FACULTY', isActive: true }).toArray();

  let createdCount = 0;
  let pendingCount = 0;
  let existingCount = 0;

  for (const faculty of facultyList) {
    // B. Classify faculty safely with strict date validity checks
    let allocationPending = true;

    if (isValidDate(faculty.joiningDate)) {
      allocationPending = new Date(faculty.joiningDate) > cutoffDate;
    } else if (faculty.joiningDate) {
      allocationPending = true; // Invalid date -> pending
    } else if (isValidDate(faculty.createdAt)) {
      allocationPending = new Date(faculty.createdAt) > cutoffDate;
    } else {
      allocationPending = true;
    }

    try {
      if (allocationPending) {
        // Pending allocation: zero entitlement and empty ledger
        const pendingRes = await LeaveBalance.findOneAndUpdate(
          { user: faculty._id, year },
          {
            $setOnInsert: {
              user: faculty._id,
              year,
              annualEntitlement: 0,
              approvedLeaveUsed: 0,
              remainingBalance: 0,
              lopDays: 0,
              status: 'PENDING_POLICY_CONFIRMATION',
              ledger: [],
            },
          },
          { upsert: true, new: false }
        );

        if (!pendingRes) pendingCount++;
        else existingCount++;
      } else {
        // Existing baseline faculty: assign baseAnnualEntitlement under COMMON_PAID_POOL
        const initialEntry = {
          category: 'COMMON_PAID_POOL',
          days: policy.baseAnnualEntitlement,
          action: 'INITIAL_ENTITLEMENT',
          remarks: `Initial common annual paid entitlement for calendar year ${year}`,
          recordedAt: new Date(),
        };

        const res = await LeaveBalance.findOneAndUpdate(
          { user: faculty._id, year },
          {
            $setOnInsert: {
              user: faculty._id,
              year,
              annualEntitlement: policy.baseAnnualEntitlement,
              approvedLeaveUsed: 0,
              remainingBalance: policy.baseAnnualEntitlement,
              lopDays: 0,
              status: 'ACTIVE',
              ledger: [initialEntry],
            },
          },
          { upsert: true, new: false }
        );

        if (!res) createdCount++;
        else existingCount++;
      }
    } catch (err) {
      // Recover from MongoDB E11000 duplicate key error caused by concurrent initializations
      if (err.code === 11000 || (err.name === 'MongoServerError' && err.code === 11000)) {
        const existingBalance = await LeaveBalance.findOne({ user: faculty._id, year });
        if (existingBalance) {
          existingCount++;
          continue;
        }
      }
      throw err;
    }
  }

  return {
    year,
    cutoffDate,
    baseEntitlement: policy.baseAnnualEntitlement,
    created: createdCount,
    pendingConfirmation: pendingCount,
    existing: existingCount,
    totalFaculty: facultyList.length,
  };
};

/**
 * Explicit, Principal-authorized resolution of a pending leave balance.
 * Transitions status from PENDING_POLICY_CONFIRMATION to ACTIVE,
 * assigns verified entitlement, and appends the initial ledger entry while preserving ledger history.
 */
const resolvePendingBalance = async (balanceId, { authorizedBy, remarks, customEntitlement } = {}) => {
  const balanceDoc = await LeaveBalance.findById(balanceId);
  if (!balanceDoc) {
    throw new Error('Leave balance record not found');
  }

  if (balanceDoc.status !== 'PENDING_POLICY_CONFIRMATION') {
    throw new Error(`Cannot resolve balance: record is already in '${balanceDoc.status}' status`);
  }

  const faculty = await User.findById(balanceDoc.user);
  if (!faculty) {
    throw new Error('Associated faculty account not found');
  }

  const policy = await LeavePolicy.findOne({ year: balanceDoc.year });
  if (!policy) {
    throw new Error(`Leave policy for year ${balanceDoc.year} not found`);
  }

  if (customEntitlement !== undefined) {
    if (typeof customEntitlement !== 'number' || !Number.isFinite(customEntitlement) || customEntitlement <= 0) {
      throw new Error('Invalid entitlement: customEntitlement must be a positive number');
    }
  }

  let allocatedDays = 0;
  if (typeof customEntitlement === 'number') {
    allocatedDays = customEntitlement;
  } else if (isValidDate(faculty.joiningDate) && new Date(faculty.joiningDate) <= new Date(policy.policyEstablishedAt)) {
    allocatedDays = policy.baseAnnualEntitlement;
  } else {
    allocatedDays = policy.currentAnnualEntitlement;
  }

  const initialEntry = {
    category: 'COMMON_PAID_POOL',
    days: allocatedDays,
    action: 'INITIAL_ENTITLEMENT',
    referenceId: null,
    approvedBy: authorizedBy || null,
    remarks: remarks || `Pending allocation resolved upon Principal verification of profile/joining date`,
    recordedAt: new Date(),
  };

  const updated = await LeaveBalance.findOneAndUpdate(
    { _id: balanceId, status: 'PENDING_POLICY_CONFIRMATION' },
    {
      $set: {
        annualEntitlement: allocatedDays,
        remainingBalance: allocatedDays,
        status: 'ACTIVE',
      },
      $push: { ledger: initialEntry },
    },
    { new: true }
  );

  if (!updated) {
    throw new Error('Failed to resolve pending balance: record may have already been resolved concurrently');
  }

  return updated;
};

module.exports = {
  VALID_PAID_CATEGORIES,
  isValidDate,
  calculateRemaining,
  deductPaidLeave,
  recordLop,
  initializeYearlyBalances,
  resolvePendingBalance,
};
