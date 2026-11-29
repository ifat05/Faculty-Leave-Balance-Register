const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.join(__dirname, '../../.env') });

const User = require('../models/User');
const { LeavePolicy, DEFAULT_LEAVE_CATEGORIES } = require('../models/LeavePolicy');
const LeaveBalance = require('../models/LeaveBalance');
const {
  isValidDate,
  calculateRemaining,
  deductPaidLeave,
  recordLop,
  initializeYearlyBalances,
  resolvePendingBalance,
  VALID_PAID_CATEGORIES,
} = require('../services/leaveBalance.service');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/faculty_leave_register';

let passed = 0;
let failed = 0;

function assert(condition, message) {
  if (condition) {
    passed++;
    console.log(`  ✓ PASS: ${message}`);
  } else {
    failed++;
    console.error(`  ✗ FAIL: ${message}`);
  }
}

async function runTests() {
  console.log('\n======================================================');
  console.log('   RUNNING COMPREHENSIVE PHASE 3 VERIFICATION SUITE   ');
  console.log('======================================================\n');

  try {
    await mongoose.connect(MONGODB_URI);
    console.log('Connected to MongoDB.\n');

    // Test 1: Date validity helper
    console.log('Test Group 1: isValidDate helper');
    assert(isValidDate(new Date()) === true, 'Valid Date instance returns true');
    assert(isValidDate('2026-01-15') === true, 'Valid date string returns true');
    assert(isValidDate('invalid-date') === false, 'Malformed date string returns false');
    assert(isValidDate(null) === false, 'null returns false');
    assert(isValidDate(undefined) === false, 'undefined returns false');

    // Test 2: Unmasked calculateRemaining
    console.log('\nTest Group 2: calculateRemaining deterministic math');
    assert(calculateRemaining(12, 3) === 9, '12 - 3 === 9');
    assert(calculateRemaining(10, 12) === -2, '10 - 12 === -2 (strictly unmasked, no Math.max clamping)');

    // Test 3: LeavePolicy Cutoff Validation in initializeYearlyBalances
    console.log('\nTest Group 3: Policy cutoff validation (No silent fallback)');
    const testYear = 2099;
    await LeavePolicy.deleteOne({ year: testYear });
    await LeaveBalance.deleteMany({ year: testYear });

    let policyMissingErr = null;
    try {
      await initializeYearlyBalances(testYear);
    } catch (e) {
      policyMissingErr = e.message;
    }
    assert(
      policyMissingErr && policyMissingErr.includes('is not configured'),
      'Rejects unconfigured policy with explicit error'
    );

    // Bypass mongoose validation to simulate legacy record without policyEstablishedAt
    await LeavePolicy.collection.insertOne({
      year: testYear,
      baseAnnualEntitlement: 14,
      currentAnnualEntitlement: 14,
      calendarYearStart: new Date(Date.UTC(testYear, 0, 1)),
      calendarYearEnd: new Date(Date.UTC(testYear, 11, 31)),
      categories: DEFAULT_LEAVE_CATEGORIES,
    });

    let cutoffMissingErr = null;
    try {
      await initializeYearlyBalances(testYear);
    } catch (e) {
      cutoffMissingErr = e.message;
    }
    assert(
      cutoffMissingErr && cutoffMissingErr.includes('policyEstablishedAt before annual balance initialization'),
      'Strictly rejects legacy policy missing policyEstablishedAt without silent January 1 fallback'
    );

    // Update with valid policyEstablishedAt: January 25, 2099
    const cutoffDate = new Date(Date.UTC(testYear, 0, 25));
    await LeavePolicy.updateOne(
      { year: testYear },
      { $set: { policyEstablishedAt: cutoffDate } }
    );

    // Test 4: Four-Case Faculty Classification during initialization
    console.log('\nTest Group 4: Safe Four-Case Faculty Classification');
    const facultyPrefix = `TEST_FAC_${Date.now()}`;
    
    // Case A: joiningDate on or before cutoff (e.g. Jan 15)
    const userA = await User.create({
      name: `${facultyPrefix} Case A`,
      employeeId: `${facultyPrefix}_A`,
      email: `${facultyPrefix}_a@college.edu`,
      passwordHash: 'dummyhash',
      role: 'FACULTY',
      department: 'CSE',
      designation: 'Assistant Professor',
      mobileNumber: '9876543210',
      joiningDate: new Date(Date.UTC(testYear, 0, 15)),
      isActive: true,
      tokenVersion: 0,
    });

    // Case B: joiningDate after cutoff (e.g. Feb 10)
    const userB = await User.create({
      name: `${facultyPrefix} Case B`,
      employeeId: `${facultyPrefix}_B`,
      email: `${facultyPrefix}_b@college.edu`,
      passwordHash: 'dummyhash',
      role: 'FACULTY',
      department: 'CSE',
      designation: 'Assistant Professor',
      mobileNumber: '9876543211',
      joiningDate: new Date(Date.UTC(testYear, 1, 10)),
      isActive: true,
      tokenVersion: 0,
    });

    // Case C: joiningDate missing, createdAt on or before cutoff (Jan 10)
    const userC = await User.create({
      name: `${facultyPrefix} Case C`,
      employeeId: `${facultyPrefix}_C`,
      email: `${facultyPrefix}_c@college.edu`,
      passwordHash: 'dummyhash',
      role: 'FACULTY',
      department: 'CSE',
      designation: 'Assistant Professor',
      mobileNumber: '9876543212',
      joiningDate: null,
      isActive: true,
      tokenVersion: 0,
    });
    // Use collection.updateOne to bypass Mongoose timestamp immutability
    await User.collection.updateOne(
      { _id: userC._id },
      { $set: { createdAt: new Date(Date.UTC(testYear, 0, 10)) } }
    );

    // Case D: joiningDate missing, createdAt after cutoff (Feb 5)
    const userD = await User.create({
      name: `${facultyPrefix} Case D`,
      employeeId: `${facultyPrefix}_D`,
      email: `${facultyPrefix}_d@college.edu`,
      passwordHash: 'dummyhash',
      role: 'FACULTY',
      department: 'CSE',
      designation: 'Assistant Professor',
      mobileNumber: '9876543213',
      joiningDate: null,
      isActive: true,
      tokenVersion: 0,
    });
    // Use collection.updateOne to set createdAt after cutoff (Feb 5, 2099)
    await User.collection.updateOne(
      { _id: userD._id },
      { $set: { createdAt: new Date(Date.UTC(testYear, 1, 5)) } }
    );

    // Case E: Invalid joiningDate string with post-cutoff createdAt
    const userE = await User.create({
      name: `${facultyPrefix} Case E`,
      employeeId: `${facultyPrefix}_E`,
      email: `${facultyPrefix}_e@college.edu`,
      passwordHash: 'dummyhash',
      role: 'FACULTY',
      department: 'CSE',
      designation: 'Assistant Professor',
      mobileNumber: '9876543214',
      joiningDate: null,
      isActive: true,
      tokenVersion: 0,
    });
    // Set invalid date in collection directly and set createdAt after cutoff
    await User.collection.updateOne(
      { _id: userE._id },
      { $set: { joiningDate: 'invalid-date', createdAt: new Date(Date.UTC(testYear, 1, 5)) } }
    );

    // Run initialization for testYear
    const initResult = await initializeYearlyBalances(testYear);
    console.log('Initialization Result:', initResult);

    // Verify User A: ACTIVE with baseAnnualEntitlement (14) and COMMON_PAID_POOL
    const balA = await LeaveBalance.findOne({ user: userA._id, year: testYear });
    assert(balA && balA.status === 'ACTIVE', 'User A (joined before cutoff) is ACTIVE');
    assert(balA.annualEntitlement === 14, 'User A received baseAnnualEntitlement 14');
    assert(balA.remainingBalance === 14, 'User A remainingBalance is 14');
    assert(balA.ledger.length === 1, 'User A has 1 initial ledger entry');
    assert(balA.ledger[0].category === 'COMMON_PAID_POOL', 'Initial ledger category is COMMON_PAID_POOL (not CASUAL)');
    assert(balA.ledger[0].action === 'INITIAL_ENTITLEMENT', 'Initial ledger action is INITIAL_ENTITLEMENT');

    // Verify User B: PENDING_POLICY_CONFIRMATION with 0 entitlement and empty ledger
    const balB = await LeaveBalance.findOne({ user: userB._id, year: testYear });
    assert(balB && balB.status === 'PENDING_POLICY_CONFIRMATION', 'User B (joined after cutoff) is PENDING_POLICY_CONFIRMATION');
    assert(balB.annualEntitlement === 0, 'User B entitlement is 0');
    assert(balB.ledger.length === 0, 'User B ledger is empty');

    // Verify User C: Historical legacy (no joiningDate, createdAt before cutoff) -> ACTIVE
    const balC = await LeaveBalance.findOne({ user: userC._id, year: testYear });
    assert(balC && balC.status === 'ACTIVE', 'User C (legacy, createdAt <= cutoff) is ACTIVE');
    assert(balC.annualEntitlement === 14, 'User C received baseAnnualEntitlement 14');

    // Verify User D: Post-cutoff createdAt with missing joiningDate -> PENDING_POLICY_CONFIRMATION
    const balD = await LeaveBalance.findOne({ user: userD._id, year: testYear });
    assert(balD && balD.status === 'PENDING_POLICY_CONFIRMATION', 'User D (missing joiningDate, post-cutoff createdAt) is PENDING_POLICY_CONFIRMATION');
    assert(balD.annualEntitlement === 0, 'User D entitlement is 0');

    // Verify User E: Invalid joiningDate -> PENDING_POLICY_CONFIRMATION
    const balE = await LeaveBalance.findOne({ user: userE._id, year: testYear });
    assert(balE && balE.status === 'PENDING_POLICY_CONFIRMATION', 'User E (invalid joiningDate) is safely PENDING_POLICY_CONFIRMATION');

    // Test 5: Idempotency of initialization
    console.log('\nTest Group 5: Idempotency & Duplicate Initial Entitlement Prevention');
    const initResult2 = await initializeYearlyBalances(testYear);
    assert(initResult2.created === 0, 'Repeated initialization creates 0 new balances');
    const balA2 = await LeaveBalance.findOne({ user: userA._id, year: testYear });
    assert(balA2.ledger.length === 1, 'Repeated initialization does NOT append duplicate initial entries');

    // Test 6: Deduction Service & Whitelisting & Safeguards
    console.log('\nTest Group 6: Deduction Service Safeguards & Whitelisting');
    
    // Attempt deduction on pending balance (User B) -> must fail
    let pendingDeductErr = null;
    try {
      await deductPaidLeave(balB._id, {
        category: 'CASUAL',
        days: 2,
        referenceId: 'APP-001',
      });
    } catch (e) {
      pendingDeductErr = e.message;
    }
    assert(
      pendingDeductErr && pendingDeductErr.includes('pending institutional policy confirmation'),
      'Rejects paid leave deduction on PENDING balance'
    );

    // Attempt LOP on pending balance (User B) -> must fail
    let pendingLopErr = null;
    try {
      await recordLop(balB._id, {
        days: 1,
        referenceId: 'APP-002',
      });
    } catch (e) {
      pendingLopErr = e.message;
    }
    assert(
      pendingLopErr && pendingLopErr.includes('pending institutional policy confirmation'),
      'Rejects LOP recording on PENDING balance'
    );

    // Category Whitelist on User A:
    // Reject LOP as paid category
    let lopAsPaidErr = null;
    try {
      await deductPaidLeave(balA._id, {
        category: 'LOP',
        days: 1,
        referenceId: 'APP-003',
      });
    } catch (e) {
      lopAsPaidErr = e.message;
    }
    assert(lopAsPaidErr && lopAsPaidErr.includes('Invalid paid leave category'), 'Rejects LOP as a paid deduction category');

    // Reject COMMON_PAID_POOL as paid category
    let poolAsPaidErr = null;
    try {
      await deductPaidLeave(balA._id, {
        category: 'COMMON_PAID_POOL',
        days: 1,
        referenceId: 'APP-004',
      });
    } catch (e) {
      poolAsPaidErr = e.message;
    }
    assert(poolAsPaidErr && poolAsPaidErr.includes('Invalid paid leave category'), 'Rejects COMMON_PAID_POOL as a paid deduction category');

    // Missing referenceId -> reject
    let missingRefErr = null;
    try {
      await deductPaidLeave(balA._id, {
        category: 'CASUAL',
        days: 2,
      });
    } catch (e) {
      missingRefErr = e.message;
    }
    assert(missingRefErr && missingRefErr.includes('valid referenceId is mandatory'), 'Rejects deduction with missing referenceId');

    // Valid deduction on User A (3 days CASUAL with APP-101)
    const deductedA = await deductPaidLeave(balA._id, {
      category: 'CASUAL',
      days: 3,
      referenceId: 'APP-101',
      remarks: 'Personal urgent work',
    });
    assert(deductedA.approvedLeaveUsed === 3, 'approvedLeaveUsed incremented to 3');
    assert(deductedA.remainingBalance === 11, 'remainingBalance decremented to 11');
    assert(deductedA.ledger.length === 2, 'Ledger has 2 entries (initial + deduction)');
    assert(deductedA.ledger[1].referenceId === 'APP-101', 'Deduction ledger has correct referenceId');

    // Duplicate referenceId check -> reject
    let dupRefErr = null;
    try {
      await deductPaidLeave(balA._id, {
        category: 'DUTY',
        days: 1,
        referenceId: 'APP-101',
      });
    } catch (e) {
      dupRefErr = e.message;
    }
    assert(dupRefErr && dupRefErr.includes('already been deducted'), 'Rejects duplicate deduction with same referenceId');

    // Pre-deduction integrity verification:
    // Artificially corrupt remainingBalance
    await LeaveBalance.updateOne({ _id: balA._id }, { $set: { remainingBalance: 99 } });
    let corruptErr = null;
    try {
      await deductPaidLeave(balA._id, {
        category: 'COMMUTED',
        days: 1,
        referenceId: 'APP-102',
      });
    } catch (e) {
      corruptErr = e.message;
    }
    assert(corruptErr && corruptErr.includes('Data integrity error'), 'Pre-deduction check detects and rejects corrupted balance');
    // Restore correct balance (11)
    await LeaveBalance.updateOne({ _id: balA._id }, { $set: { remainingBalance: 11 } });

    // Insufficient balance check (requested 20 > remaining 11)
    let insuffErr = null;
    try {
      await deductPaidLeave(balA._id, {
        category: 'EARNED',
        days: 20,
        referenceId: 'APP-103',
      });
    } catch (e) {
      insuffErr = e.message;
    }
    assert(insuffErr && insuffErr.includes('Insufficient paid leave balance'), 'Rejects deduction when days exceed remainingBalance');

    // Test 7: LOP Recording on User A
    console.log('\nTest Group 7: LOP Recording & Duplicate Reference Guard');
    const lopA = await recordLop(balA._id, {
      days: 2,
      referenceId: 'LOP-201',
      remarks: 'Leave without pay for exam preparation',
    });
    assert(lopA.lopDays === 2, 'lopDays incremented to 2');
    assert(lopA.approvedLeaveUsed === 3, 'paid leave approvedLeaveUsed unchanged');
    assert(lopA.remainingBalance === 11, 'paid leave remainingBalance unchanged');

    // Duplicate LOP reference check
    let dupLopErr = null;
    try {
      await recordLop(balA._id, {
        days: 1,
        referenceId: 'LOP-201',
      });
    } catch (e) {
      dupLopErr = e.message;
    }
    assert(dupLopErr && dupLopErr.includes('already been recorded'), 'Rejects duplicate LOP with same referenceId');

    // Test 8: Resolution of Pending Balance (User B)
    console.log('\nTest Group 8: Principal-Authorized Resolution of Pending Balance');
    // Update User B profile with confirmed joining date before cutoff (Principal correction)
    await User.updateOne({ _id: userB._id }, { $set: { joiningDate: new Date(Date.UTC(testYear, 0, 10)) } });

    const resolvedB = await resolvePendingBalance(balB._id, {
      remarks: 'Principal verified actual employment date',
    });
    assert(resolvedB.status === 'ACTIVE', 'Pending balance transitioned to ACTIVE');
    assert(resolvedB.annualEntitlement === 14, 'Allocated baseAnnualEntitlement (14)');
    assert(resolvedB.remainingBalance === 14, 'remainingBalance set to 14');
    assert(resolvedB.ledger.length === 1, 'Initial ledger entry added upon resolution');
    assert(resolvedB.ledger[0].category === 'COMMON_PAID_POOL', 'Resolution ledger category is COMMON_PAID_POOL');

    // Attempting to resolve an already ACTIVE balance -> reject
    let alreadyActiveErr = null;
    try {
      await resolvePendingBalance(balB._id);
    } catch (e) {
      alreadyActiveErr = e.message;
    }
    assert(alreadyActiveErr && alreadyActiveErr.includes('already in \'ACTIVE\' status'), 'Rejects resolution on already ACTIVE balance');

    // Cleanup test records
    await LeavePolicy.deleteOne({ year: testYear });
    await LeaveBalance.deleteMany({ year: testYear });
    await User.deleteMany({ email: { $regex: facultyPrefix, $options: 'i' } });

    console.log('\n======================================================');
    console.log(`TEST SUMMARY: ${passed} PASSED, ${failed} FAILED`);
    console.log('======================================================\n');

    process.exit(failed === 0 ? 0 : 1);
  } catch (error) {
    console.error('Test execution error:', error);
    process.exit(1);
  }
}

runTests();
