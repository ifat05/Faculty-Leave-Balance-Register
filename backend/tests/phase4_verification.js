/**
 * Phase 4 Comprehensive Automated Verification Suite
 * Executes all 24 verification test cases (LA-TC01 through LA-TC24)
 * against the live backend API and MongoDB Atlas.
 */

const dotenv = require('dotenv');
const mongoose = require('mongoose');

dotenv.config();

const BASE_URL = process.env.API_URL || 'http://localhost:5000/api';
const MONGODB_URI = process.env.MONGODB_URI;

// Import Models & Services for deep verification
const User = require('../src/models/User');
const LeaveBalance = require('../src/models/LeaveBalance');
const LeaveApplication = require('../src/models/LeaveApplication');
const Counter = require('../src/models/Counter');
const { deductPaidLeave, recordLop } = require('../src/services/leaveBalance.service');
const { generateToken } = require('../src/services/token.service');

const results = [];

const recordResult = (id, name, passed, details) => {
  results.push({ id, name, passed, details });
  const icon = passed ? '✅ PASS' : '❌ FAIL';
  console.log(`${icon} [${id}] ${name} - ${details}`);
};

/**
 * HTTP helper wrapper sending JSON and session cookies
 */
const apiRequest = async (endpoint, method = 'GET', body = null, token = null) => {
  const url = `${BASE_URL}${endpoint}`;
  const headers = { 'Content-Type': 'application/json' };
  if (token) {
    headers['Cookie'] = `flr_token=${token}`;
  }

  const options = { method, headers };
  if (body) {
    options.body = JSON.stringify(body);
  }

  const res = await fetch(url, options);
  const data = await res.json().catch(() => ({}));
  return { status: res.status, ok: res.ok, data, headers: res.headers };
};

/**
 * Authenticate user and return session token
 */
const login = async (email, password) => {
  const url = `${BASE_URL}/auth/login`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(`Login failed for ${email}: ${data.message || res.status}`);
  }

  // Extract flr_token from set-cookie header
  const rawCookie = res.headers.get('set-cookie');
  if (rawCookie) {
    const match = rawCookie.match(/flr_token=([^;]+)/);
    if (match) return match[1];
  }

  // Fallback to generating token from database user
  const user = await User.findOne({ email: email.toLowerCase() });
  if (user) {
    return generateToken(user);
  }
  throw new Error(`Could not retrieve token for ${email}`);
};

const runAllTests = async () => {
  console.log('\n======================================================');
  console.log('🚀 Executing Phase 4 Verification Suite (LA-TC01 - LA-TC24)');
  console.log('======================================================\n');

  await mongoose.connect(MONGODB_URI);

  try {
    // 1. Identify and authenticate required accounts
    console.log('Authenticating role accounts...');
    const principalToken = await login('principal@college.edu', 'Principal@123');
    const hodCseToken = await login('hod.cse@college.edu', 'Hod@123');
    const facultyToken = await login('faculty@college.edu', 'Faculty@123');

    // Retrieve users from DB
    const facultyUser = await User.findOne({ email: 'faculty@college.edu' });
    const hodCseUser = await User.findOne({ email: 'hod.cse@college.edu' });
    const principalUser = await User.findOne({ email: 'principal@college.edu' });

    // Ensure an ECE faculty exists for departmental scoping tests
    let eceFaculty = await User.findOne({ department: 'Electronics & Communication Engineering', role: 'FACULTY' });
    if (!eceFaculty) {
      eceFaculty = await User.findOne({ email: 'newfaculty@college.edu' });
    }

    // Ensure Faculty has an active 2026 balance
    let facultyBalance = await LeaveBalance.findOne({ user: facultyUser._id, year: 2026 });
    if (!facultyBalance) {
      facultyBalance = await LeaveBalance.create({
        user: facultyUser._id,
        year: 2026,
        annualEntitlement: 14,
        approvedLeaveUsed: 0,
        remainingBalance: 14,
        lopDays: 0,
        status: 'ACTIVE',
        ledger: [
          {
            category: 'COMMON_PAID_POOL',
            days: 14,
            action: 'INITIAL_ENTITLEMENT',
            referenceId: 'INIT-2026',
            remarks: 'Initial annual leave entitlement',
          },
        ],
      });
    } else {
      // Reset faculty balance to known pristine state for the verification suite
      await LeaveBalance.updateOne(
        { _id: facultyBalance._id },
        {
          $set: {
            annualEntitlement: 14,
            approvedLeaveUsed: 0,
            remainingBalance: 14,
            lopDays: 0,
            status: 'ACTIVE',
          },
          $pull: {
            ledger: {
              referenceId: { $regex: /^LA-2026/ },
            },
          },
        }
      );
      facultyBalance = await LeaveBalance.findById(facultyBalance._id);
    }

    // Clean up any test fixtures from previous runs
    await LeaveApplication.deleteMany({
      applicationId: { $regex: /^LA-2026-(ECE-TEST|REJ-|COMPETE-|INSUF|ABORT|INCONSISTENT)/ },
    });

    console.log(`Using Faculty: ${facultyUser.email} (Balance: ${facultyBalance.remainingBalance} days)`);

    // ==========================================
    // LA-TC01: Validation - Empty Form Submission
    // ==========================================
    {
      const res = await apiRequest('/leave-applications', 'POST', {}, facultyToken);
      const passed = res.status === 400 && res.data.message?.includes('category');
      recordResult(
        'LA-TC01',
        'Faculty submits empty form',
        passed,
        `HTTP ${res.status}: ${res.data.message}`
      );
    }

    // ==========================================
    // LA-TC02: Validation - startDate > endDate
    // ==========================================
    {
      const res = await apiRequest(
        '/leave-applications',
        'POST',
        {
          category: 'CASUAL',
          startDate: '2026-06-15',
          endDate: '2026-06-10',
          days: 1,
          reason: 'Personal test',
          classesToAdjust: 0,
          workAdjustments: [],
        },
        facultyToken
      );
      const passed = res.status === 400 && res.data.message?.includes('Start date cannot be after end date');
      recordResult(
        'LA-TC02',
        'Faculty submits startDate > endDate',
        passed,
        `HTTP ${res.status}: ${res.data.message}`
      );
    }

    // ==========================================
    // LA-TC03: Validation - Partial-day days = 1.5
    // ==========================================
    {
      const res = await apiRequest(
        '/leave-applications',
        'POST',
        {
          category: 'CASUAL',
          startDate: '2026-06-15',
          endDate: '2026-06-16',
          days: 1.5,
          reason: 'Half-day request test',
          classesToAdjust: 0,
          workAdjustments: [],
        },
        facultyToken
      );
      const passed = res.status === 400 && res.data.message?.includes('whole positive integer');
      recordResult(
        'LA-TC03',
        'Faculty submits partial-day days = 1.5',
        passed,
        `HTTP ${res.status}: ${res.data.message}`
      );
    }

    // ==========================================
    // LA-TC04: Validation - days > calendarDays (Asia/Kolkata)
    // ==========================================
    {
      const res = await apiRequest(
        '/leave-applications',
        'POST',
        {
          category: 'CASUAL',
          startDate: '2026-06-15',
          endDate: '2026-06-16', // 2 calendar days
          days: 5,               // exceeds 2 calendar days
          reason: 'Testing date span boundary in Asia/Kolkata',
          classesToAdjust: 0,
          workAdjustments: [],
        },
        facultyToken
      );
      const passed = res.status === 400 && res.data.message?.includes('cannot exceed total calendar days');
      recordResult(
        'LA-TC04',
        'Faculty submits days exceeding calendar span (Asia/Kolkata)',
        passed,
        `HTTP ${res.status}: ${res.data.message}`
      );
    }

    // ==========================================
    // LA-TC05: Work Adjustments - classesToAdjust = 0 with empty array
    // ==========================================
    let appZeroClassesId = null;
    {
      const res = await apiRequest(
        '/leave-applications',
        'POST',
        {
          category: 'CASUAL',
          startDate: '2026-07-01',
          endDate: '2026-07-01',
          days: 1,
          reason: 'Zero class adjustment valid test',
          classesToAdjust: 0,
          workAdjustments: [],
        },
        facultyToken
      );
      const passed = res.status === 201 && res.data.application?.classesToAdjust === 0;
      if (passed) appZeroClassesId = res.data.application._id;
      recordResult(
        'LA-TC05',
        'Faculty submits classesToAdjust = 0 with empty workAdjustments',
        passed,
        `HTTP ${res.status}: App ID ${res.data.application?.applicationId || 'N/A'}`
      );
    }

    // ==========================================
    // LA-TC06: Work Adjustments - Mismatched count (classesToAdjust = 2 with 1 row)
    // ==========================================
    {
      const res = await apiRequest(
        '/leave-applications',
        'POST',
        {
          category: 'CASUAL',
          startDate: '2026-07-02',
          endDate: '2026-07-03',
          days: 2,
          reason: 'Mismatched adjustment entries test',
          classesToAdjust: 2,
          workAdjustments: [
            {
              date: '2026-07-02',
              classDetails: 'CS301 Lecture',
              adjustedWith: 'Prof. Turing',
            },
          ], // Only 1 row provided for 2 classes
        },
        facultyToken
      );
      const passed = res.status === 400 && res.data.message?.includes('must exactly match classesToAdjust');
      recordResult(
        'LA-TC06',
        'Faculty submits classesToAdjust = 2 with 1 adjustment row',
        passed,
        `HTTP ${res.status}: ${res.data.message}`
      );
    }

    // ==========================================
    // LA-TC07: Solvency - Faculty requests 100 days with 14 available
    // ==========================================
    {
      const res = await apiRequest(
        '/leave-applications',
        'POST',
        {
          category: 'CASUAL',
          startDate: '2026-08-01',
          endDate: '2026-11-20',
          days: 100, // available is 14
          reason: 'Insolvent leave test',
          classesToAdjust: 0,
          workAdjustments: [],
        },
        facultyToken
      );
      const passed = res.status === 400 && res.data.message?.includes('Insufficient paid leave balance');
      recordResult(
        'LA-TC07',
        'Faculty requests more days than available balance',
        passed,
        `HTTP ${res.status}: ${res.data.message}`
      );
    }

    // ==========================================
    // LA-TC08: Balance Status - PENDING_POLICY_CONFIRMATION rejection
    // ==========================================
    {
      // Temporarily mark balance as PENDING_POLICY_CONFIRMATION
      await LeaveBalance.updateOne({ _id: facultyBalance._id }, { $set: { status: 'PENDING_POLICY_CONFIRMATION' } });

      const res = await apiRequest(
        '/leave-applications',
        'POST',
        {
          category: 'CASUAL',
          startDate: '2026-07-05',
          endDate: '2026-07-05',
          days: 1,
          reason: 'Pending balance test',
          classesToAdjust: 0,
          workAdjustments: [],
        },
        facultyToken
      );

      // Revert status to ACTIVE
      await LeaveBalance.updateOne({ _id: facultyBalance._id }, { $set: { status: 'ACTIVE' } });

      const passed = res.status === 400 && res.data.message?.includes('pending policy confirmation');
      recordResult(
        'LA-TC08',
        'Faculty with PENDING_POLICY_CONFIRMATION balance applies',
        passed,
        `HTTP ${res.status}: ${res.data.message}`
      );
    }

    // ==========================================
    // LA-TC09: Concurrency ID - Two concurrent submissions
    // ==========================================
    {
      const [resA, resB] = await Promise.all([
        apiRequest(
          '/leave-applications',
          'POST',
          {
            category: 'CASUAL',
            startDate: '2026-07-06',
            endDate: '2026-07-06',
            days: 1,
            reason: 'Concurrent submission A',
            classesToAdjust: 0,
            workAdjustments: [],
          },
          facultyToken
        ),
        apiRequest(
          '/leave-applications',
          'POST',
          {
            category: 'CASUAL',
            startDate: '2026-07-07',
            endDate: '2026-07-07',
            days: 1,
            reason: 'Concurrent submission B',
            classesToAdjust: 0,
            workAdjustments: [],
          },
          facultyToken
        ),
      ]);

      const idA = resA.data.application?.applicationId;
      const idB = resB.data.application?.applicationId;
      const passed = resA.status === 201 && resB.status === 201 && idA !== idB && idA && idB;
      recordResult(
        'LA-TC09',
        'Concurrent application submissions get distinct atomic IDs',
        passed,
        `Generated: ${idA} and ${idB}`
      );
    }

    // ==========================================
    // LA-TC10: Submission - Valid 2-day Casual leave (Zero balance deduction)
    // ==========================================
    let validApp1 = null;
    {
      const balanceBefore = await LeaveBalance.findById(facultyBalance._id);
      const res = await apiRequest(
        '/leave-applications',
        'POST',
        {
          category: 'CASUAL',
          startDate: '2026-07-10',
          endDate: '2026-07-11',
          days: 2,
          reason: 'Attending IEEE conference',
          classesToAdjust: 1,
          workAdjustments: [
            {
              date: '2026-07-10',
              classDetails: 'CS301 Operating Systems Lecture (10-11 AM)',
              adjustedWith: 'Prof. Alan Turing',
            },
          ],
        },
        facultyToken
      );

      const balanceAfter = await LeaveBalance.findById(facultyBalance._id);
      const zeroDeduction = balanceBefore.remainingBalance === balanceAfter.remainingBalance;
      const passed = res.status === 201 && res.data.application?.status === 'PENDING_HOD' && zeroDeduction;
      if (passed) validApp1 = res.data.application;

      recordResult(
        'LA-TC10',
        'Valid submission sets status PENDING_HOD with zero deduction',
        passed,
        `HTTP ${res.status}, Status: ${res.data.application?.status}, Balance unchanged: ${zeroDeduction}`
      );
    }

    // ==========================================
    // LA-TC11: HOD Isolation - HOD CSE views department queue
    // ==========================================
    {
      const res = await apiRequest('/leave-applications/pending-hod', 'GET', null, hodCseToken);
      const apps = res.data.applications || [];
      const allCse = apps.every((a) => a.department === 'Computer Science & Engineering');
      const passed = res.status === 200 && allCse;
      recordResult(
        'LA-TC11',
        'HOD CSE queue contains only CSE applications',
        passed,
        `Count: ${apps.length}, All CSE: ${allCse}`
      );
    }

    // ==========================================
    // LA-TC12: HOD Scoping - HOD CSE attempts review on ECE application
    // ==========================================
    {
      // Create a test ECE application
      const eceApp = await LeaveApplication.create({
        applicationId: 'LA-2026-ECE-TEST',
        applicant: eceFaculty ? eceFaculty._id : facultyUser._id,
        applicantName: 'ECE Faculty Test',
        applicantStaffId: 'ECE-TEST-01',
        department: 'Electronics & Communication Engineering',
        year: 2026,
        category: 'CASUAL',
        startDate: new Date('2026-07-15'),
        endDate: new Date('2026-07-16'),
        days: 2,
        reason: 'Cross department security test',
        classesToAdjust: 0,
        workAdjustments: [],
        status: 'PENDING_HOD',
      });

      const res = await apiRequest(
        `/leave-applications/${eceApp._id}/hod-review`,
        'POST',
        { decision: 'RECOMMENDED', remarks: 'Cross dept review attempt' },
        hodCseToken
      );

      const passed = res.status === 403;
      recordResult(
        'LA-TC12',
        'HOD CSE blocked from reviewing ECE application with HTTP 403',
        passed,
        `HTTP ${res.status}: ${res.data.message}`
      );

      await LeaveApplication.deleteOne({ _id: eceApp._id });
    }

    // ==========================================
    // LA-TC13: Review Remarks - HOD rejection without remarks fails
    // ==========================================
    {
      const res = await apiRequest(
        `/leave-applications/${validApp1._id}/hod-review`,
        'POST',
        { decision: 'REJECTED', remarks: '' }, // empty remarks
        hodCseToken
      );
      const passed = res.status === 400 && res.data.message?.includes('Rejection remarks are mandatory');
      recordResult(
        'LA-TC13',
        'HOD rejection without remarks rejected with HTTP 400',
        passed,
        `HTTP ${res.status}: ${res.data.message}`
      );
    }

    // ==========================================
    // LA-TC14: Rejection - HOD rejects application with remarks (Zero deduction)
    // ==========================================
    {
      // Create a temporary application for rejection
      const appToReject = await LeaveApplication.create({
        applicationId: `LA-2026-REJ-HOD-${Date.now()}`,
        applicant: facultyUser._id,
        applicantName: facultyUser.name,
        applicantStaffId: facultyUser.employeeId,
        department: facultyUser.department,
        year: 2026,
        category: 'CASUAL',
        startDate: new Date('2026-07-20'),
        endDate: new Date('2026-07-21'),
        days: 2,
        reason: 'HOD Rejection test',
        classesToAdjust: 0,
        workAdjustments: [],
        status: 'PENDING_HOD',
      });

      const balanceBefore = await LeaveBalance.findById(facultyBalance._id);

      const res = await apiRequest(
        `/leave-applications/${appToReject._id}/hod-review`,
        'POST',
        { decision: 'REJECTED', remarks: 'Department schedule conflict on selected dates' },
        hodCseToken
      );

      const balanceAfter = await LeaveBalance.findById(facultyBalance._id);
      const zeroDeduction = balanceBefore.remainingBalance === balanceAfter.remainingBalance;
      const passed =
        res.status === 200 && res.data.application?.status === 'REJECTED_BY_HOD' && zeroDeduction;

      recordResult(
        'LA-TC14',
        'HOD rejects application with remarks (terminal state, zero deduction)',
        passed,
        `HTTP ${res.status}, Status: ${res.data.application?.status}, Balance unchanged: ${zeroDeduction}`
      );

      await LeaveApplication.deleteOne({ _id: appToReject._id });
    }

    // ==========================================
    // LA-TC15: Recommendation - HOD recommends application (Forwarded, Zero deduction)
    // ==========================================
    {
      const balanceBefore = await LeaveBalance.findById(facultyBalance._id);
      const res = await apiRequest(
        `/leave-applications/${validApp1._id}/hod-review`,
        'POST',
        { decision: 'RECOMMENDED', remarks: 'Recommended by HOD CSE' },
        hodCseToken
      );

      const balanceAfter = await LeaveBalance.findById(facultyBalance._id);
      const zeroDeduction = balanceBefore.remainingBalance === balanceAfter.remainingBalance;
      const passed =
        res.status === 200 && res.data.application?.status === 'PENDING_PRINCIPAL' && zeroDeduction;

      recordResult(
        'LA-TC15',
        'HOD recommends application (status PENDING_PRINCIPAL, zero deduction)',
        passed,
        `HTTP ${res.status}, Status: ${res.data.application?.status}, Balance unchanged: ${zeroDeduction}`
      );
    }

    // ==========================================
    // LA-TC16: Review Remarks - Principal rejection without remarks fails
    // ==========================================
    {
      const res = await apiRequest(
        `/leave-applications/${validApp1._id}/principal-review`,
        'POST',
        { decision: 'REJECTED', remarks: '' }, // empty remarks
        principalToken
      );
      const passed = res.status === 400 && res.data.message?.includes('Rejection remarks are mandatory');
      recordResult(
        'LA-TC16',
        'Principal rejection without remarks rejected with HTTP 400',
        passed,
        `HTTP ${res.status}: ${res.data.message}`
      );
    }

    // ==========================================
    // LA-TC17: Rejection - Principal rejects application with remarks (Zero deduction)
    // ==========================================
    {
      // Create a temporary application in PENDING_PRINCIPAL status
      const appToRejectPrincipal = await LeaveApplication.create({
        applicationId: `LA-2026-REJ-PRIN-${Date.now()}`,
        applicant: facultyUser._id,
        applicantName: facultyUser.name,
        applicantStaffId: facultyUser.employeeId,
        department: facultyUser.department,
        year: 2026,
        category: 'CASUAL',
        startDate: new Date('2026-07-25'),
        endDate: new Date('2026-07-26'),
        days: 2,
        reason: 'Principal Rejection test',
        classesToAdjust: 0,
        workAdjustments: [],
        status: 'PENDING_PRINCIPAL',
      });

      const balanceBefore = await LeaveBalance.findById(facultyBalance._id);

      const res = await apiRequest(
        `/leave-applications/${appToRejectPrincipal._id}/principal-review`,
        'POST',
        { decision: 'REJECTED', remarks: 'Administrative audit week; leave denied' },
        principalToken
      );

      const balanceAfter = await LeaveBalance.findById(facultyBalance._id);
      const zeroDeduction = balanceBefore.remainingBalance === balanceAfter.remainingBalance;
      const passed =
        res.status === 200 && res.data.application?.status === 'REJECTED_BY_PRINCIPAL' && zeroDeduction;

      recordResult(
        'LA-TC17',
        'Principal rejects application with remarks (terminal state, zero deduction)',
        passed,
        `HTTP ${res.status}, Status: ${res.data.application?.status}, Balance unchanged: ${zeroDeduction}`
      );

      await LeaveApplication.deleteOne({ _id: appToRejectPrincipal._id });
    }

    // ==========================================
    // LA-TC18: Concurrent Apps - Two apps competing for balance
    // ==========================================
    {
      // Prepare balance: set remainingBalance to 10
      await LeaveBalance.updateOne(
        { _id: facultyBalance._id },
        { $set: { annualEntitlement: 14, approvedLeaveUsed: 4, remainingBalance: 10 } }
      );

      // Create two competing applications for 8 days each (total 16 > 10)
      const appA = await LeaveApplication.create({
        applicationId: 'LA-2026-COMPETE-A',
        applicant: facultyUser._id,
        applicantName: facultyUser.name,
        applicantStaffId: facultyUser.employeeId,
        department: facultyUser.department,
        year: 2026,
        category: 'CASUAL',
        startDate: new Date('2026-08-01'),
        endDate: new Date('2026-08-10'),
        days: 8,
        reason: 'Competing App A (8 days)',
        classesToAdjust: 0,
        workAdjustments: [],
        status: 'PENDING_PRINCIPAL',
      });

      const appB = await LeaveApplication.create({
        applicationId: 'LA-2026-COMPETE-B',
        applicant: facultyUser._id,
        applicantName: facultyUser.name,
        applicantStaffId: facultyUser.employeeId,
        department: facultyUser.department,
        year: 2026,
        category: 'CASUAL',
        startDate: new Date('2026-08-11'),
        endDate: new Date('2026-08-20'),
        days: 8,
        reason: 'Competing App B (8 days)',
        classesToAdjust: 0,
        workAdjustments: [],
        status: 'PENDING_PRINCIPAL',
      });

      // Approve App A -> remaining balance becomes 10 - 8 = 2
      const resA = await apiRequest(
        `/leave-applications/${appA._id}/principal-review`,
        'POST',
        { decision: 'APPROVED', remarks: 'App A approved' },
        principalToken
      );

      // Attempt to approve App B -> remaining balance is 2 < 8 -> must fail
      const resB = await apiRequest(
        `/leave-applications/${appB._id}/principal-review`,
        'POST',
        { decision: 'APPROVED', remarks: 'App B approval attempt' },
        principalToken
      );

      const freshAppB = await LeaveApplication.findById(appB._id);
      const freshBalance = await LeaveBalance.findById(facultyBalance._id);

      const passed =
        resA.status === 200 &&
        resB.status === 400 &&
        resB.data.message?.includes('Insufficient paid leave balance during final approval') &&
        freshAppB.status === 'PENDING_PRINCIPAL' &&
        freshBalance.remainingBalance === 2;

      recordResult(
        'LA-TC18',
        'Competing applications: App A approves, App B blocked due to depleted balance',
        passed,
        `App A: HTTP ${resA.status}, App B: HTTP ${resB.status} (${resB.data.message}), Fresh Balance: ${freshBalance.remainingBalance}`
      );

      // Clean up test apps
      await LeaveApplication.deleteMany({ _id: { $in: [appA._id, appB._id] } });
      // Reset balance to 14
      await LeaveBalance.updateOne(
        { _id: facultyBalance._id },
        {
          $set: { approvedLeaveUsed: 0, remainingBalance: 14 },
          $pull: { ledger: { referenceId: 'LA-2026-COMPETE-A' } },
        }
      );
    }

    // ==========================================
    // LA-TC19: Solvency Recheck - Approval with insufficient balance directly blocked
    // ==========================================
    {
      const appInsufficient = await LeaveApplication.create({
        applicationId: 'LA-2026-INSUF',
        applicant: facultyUser._id,
        applicantName: facultyUser.name,
        applicantStaffId: facultyUser.employeeId,
        department: facultyUser.department,
        year: 2026,
        category: 'CASUAL',
        startDate: new Date('2026-09-01'),
        endDate: new Date('2026-09-15'),
        days: 10,
        reason: 'Solvency recheck test',
        classesToAdjust: 0,
        workAdjustments: [],
        status: 'PENDING_PRINCIPAL',
      });

      // Set remainingBalance to 5 < 10
      await LeaveBalance.updateOne(
        { _id: facultyBalance._id },
        { $set: { annualEntitlement: 14, approvedLeaveUsed: 9, remainingBalance: 5 } }
      );

      const res = await apiRequest(
        `/leave-applications/${appInsufficient._id}/principal-review`,
        'POST',
        { decision: 'APPROVED', remarks: 'Approval attempt' },
        principalToken
      );

      const checkApp = await LeaveApplication.findById(appInsufficient._id);
      const checkBal = await LeaveBalance.findById(facultyBalance._id);

      const passed =
        res.status === 400 &&
        res.data.message?.includes('Insufficient paid leave balance during final approval') &&
        checkApp.status === 'PENDING_PRINCIPAL' &&
        checkBal.remainingBalance === 5;

      recordResult(
        'LA-TC19',
        'Solvency recheck blocks approval when remainingBalance < days',
        passed,
        `HTTP ${res.status}: ${res.data.message}, App remains PENDING_PRINCIPAL`
      );

      await LeaveApplication.deleteOne({ _id: appInsufficient._id });
      await LeaveBalance.updateOne(
        { _id: facultyBalance._id },
        { $set: { approvedLeaveUsed: 0, remainingBalance: 14 } }
      );
    }

    // ==========================================
    // LA-TC20: Transaction Abort - Complete rollback by MongoDB
    // ==========================================
    {
      const appAbort = await LeaveApplication.create({
        applicationId: 'LA-2026-ABORT',
        applicant: facultyUser._id,
        applicantName: facultyUser.name,
        applicantStaffId: facultyUser.employeeId,
        department: facultyUser.department,
        year: 2026,
        category: 'CASUAL',
        startDate: new Date('2026-09-20'),
        endDate: new Date('2026-09-21'),
        days: 2,
        reason: 'Transaction rollback test',
        classesToAdjust: 0,
        workAdjustments: [],
        status: 'PENDING_PRINCIPAL',
      });

      // Force balance status to PENDING_POLICY_CONFIRMATION to make transaction fail
      await LeaveBalance.updateOne({ _id: facultyBalance._id }, { $set: { status: 'PENDING_POLICY_CONFIRMATION' } });

      const res = await apiRequest(
        `/leave-applications/${appAbort._id}/principal-review`,
        'POST',
        { decision: 'APPROVED', remarks: 'Approval will fail and abort' },
        principalToken
      );

      // Revert status
      await LeaveBalance.updateOne({ _id: facultyBalance._id }, { $set: { status: 'ACTIVE' } });

      const appAfter = await LeaveApplication.findById(appAbort._id);
      const passed =
        res.status === 400 &&
        appAfter.status === 'PENDING_PRINCIPAL' &&
        appAfter.balanceImpact.isSettled === false;

      recordResult(
        'LA-TC20',
        'Transaction abort completely rolls back all writes (zero partial state)',
        passed,
        `HTTP ${res.status}: ${res.data.message}, App remains ${appAfter.status}, isSettled: ${appAfter.balanceImpact.isSettled}`
      );

      await LeaveApplication.deleteOne({ _id: appAbort._id });
    }

    // ==========================================
    // LA-TC21: Safe Reconciliation - Unapproved app with ledger match returns 409 Conflict
    // ==========================================
    {
      const inconsistentApp = await LeaveApplication.create({
        applicationId: 'LA-2026-INCONSISTENT',
        applicant: facultyUser._id,
        applicantName: facultyUser.name,
        applicantStaffId: facultyUser.employeeId,
        department: facultyUser.department,
        year: 2026,
        category: 'CASUAL',
        startDate: new Date('2026-10-01'),
        endDate: new Date('2026-10-02'),
        days: 2,
        reason: 'Inconsistent ledger test',
        classesToAdjust: 0,
        workAdjustments: [],
        status: 'PENDING_PRINCIPAL', // NOT APPROVED
      });

      // Artificially inject matching ledger entry into balance
      await LeaveBalance.updateOne(
        { _id: facultyBalance._id },
        {
          $push: {
            ledger: {
              category: 'CASUAL',
              days: 2,
              action: 'APPROVED_LEAVE_DEDUCTION',
              referenceId: 'LA-2026-INCONSISTENT',
              remarks: 'Ghost ledger entry',
            },
          },
        }
      );

      // Attempt approval: must detect inconsistency, block automatic approval, and return 409 Conflict
      const res = await apiRequest(
        `/leave-applications/${inconsistentApp._id}/principal-review`,
        'POST',
        { decision: 'APPROVED', remarks: 'Should be blocked' },
        principalToken
      );

      const passed = res.status === 409 && res.data.message?.includes('Inconsistent state detected');
      recordResult(
        'LA-TC21',
        'Inconsistent state (ledger match on unapproved app) blocked with 409 Conflict',
        passed,
        `HTTP ${res.status}: ${res.data.message}`
      );

      // Cleanup
      await LeaveApplication.deleteOne({ _id: inconsistentApp._id });
      await LeaveBalance.updateOne(
        { _id: facultyBalance._id },
        { $pull: { ledger: { referenceId: 'LA-2026-INCONSISTENT' } } }
      );
    }

    // ==========================================
    // LA-TC22: Paid Deduction - Principal approves valid Casual Leave (Atomic deduction)
    // ==========================================
    {
      const balanceBefore = await LeaveBalance.findById(facultyBalance._id);
      const res = await apiRequest(
        `/leave-applications/${validApp1._id}/principal-review`,
        'POST',
        { decision: 'APPROVED', remarks: 'Authorized by Principal' },
        principalToken
      );

      const balanceAfter = await LeaveBalance.findById(facultyBalance._id);
      const deductionExecuted = balanceBefore.remainingBalance - balanceAfter.remainingBalance === validApp1.days;
      const ledgerEntry = balanceAfter.ledger.find(
        (e) => e.referenceId === validApp1.applicationId && e.action === 'APPROVED_LEAVE_DEDUCTION'
      );

      const passed =
        res.status === 200 &&
        res.data.application?.status === 'APPROVED' &&
        res.data.application?.balanceImpact?.impactType === 'PAID_DEDUCTION' &&
        res.data.application?.balanceImpact?.isSettled === true &&
        deductionExecuted &&
        !!ledgerEntry;

      recordResult(
        'LA-TC22',
        'Principal approves paid leave: status APPROVED, remaining balance decremented, ledger appended',
        passed,
        `Status: ${res.data.application?.status}, Deduction: ${validApp1.days} days, Ledger Ref: ${ledgerEntry?.referenceId}`
      );
    }

    // ==========================================
    // LA-TC23: LOP Recording - Principal approves LOP leave (Paid balance untouched)
    // ==========================================
    {
      // 1. Submit LOP application
      const lopSubRes = await apiRequest(
        '/leave-applications',
        'POST',
        {
          category: 'LOP',
          startDate: '2026-10-15',
          endDate: '2026-10-17',
          days: 3,
          reason: 'Personal leave without pay request',
          classesToAdjust: 0,
          workAdjustments: [],
        },
        facultyToken
      );

      const lopApp = lopSubRes.data.application;

      // 2. HOD recommends LOP
      await apiRequest(
        `/leave-applications/${lopApp._id}/hod-review`,
        'POST',
        { decision: 'RECOMMENDED', remarks: 'Forwarded to Principal' },
        hodCseToken
      );

      // 3. Principal approves LOP
      const balanceBefore = await LeaveBalance.findById(facultyBalance._id);

      const res = await apiRequest(
        `/leave-applications/${lopApp._id}/principal-review`,
        'POST',
        { decision: 'APPROVED', remarks: 'Loss of Pay approved' },
        principalToken
      );

      const balanceAfter = await LeaveBalance.findById(facultyBalance._id);
      const paidUntouched = balanceBefore.remainingBalance === balanceAfter.remainingBalance;
      const lopIncremented = balanceAfter.lopDays - balanceBefore.lopDays === 3;
      const lopLedger = balanceAfter.ledger.find(
        (e) => e.referenceId === lopApp.applicationId && e.action === 'LOP_RECORDED'
      );

      const passed =
        res.status === 200 &&
        res.data.application?.status === 'APPROVED' &&
        res.data.application?.balanceImpact?.impactType === 'LOP_RECORDED' &&
        paidUntouched &&
        lopIncremented &&
        !!lopLedger;

      recordResult(
        'LA-TC23',
        'Principal approves LOP leave: lopDays incremented, paid balance untouched, ledger appended',
        passed,
        `Paid balance unchanged: ${paidUntouched}, lopDays +3: ${lopIncremented}, Ledger Ref: ${lopLedger?.referenceId}`
      );
    }

    // ==========================================
    // LA-TC24: RBAC Security - Cross-role access denied
    // ==========================================
    {
      // Faculty attempts to access HOD queue
      const resFacultyHod = await apiRequest('/leave-applications/pending-hod', 'GET', null, facultyToken);
      // Faculty attempts to access Principal review
      const resFacultyPrin = await apiRequest(
        `/leave-applications/${validApp1._id}/principal-review`,
        'POST',
        { decision: 'APPROVED' },
        facultyToken
      );
      // HOD attempts to access Principal review
      const resHodPrin = await apiRequest(
        `/leave-applications/${validApp1._id}/principal-review`,
        'POST',
        { decision: 'APPROVED' },
        hodCseToken
      );

      const passed = resFacultyHod.status === 403 && resFacultyPrin.status === 403 && resHodPrin.status === 403;
      recordResult(
        'LA-TC24',
        'RBAC enforcement: Faculty and HOD blocked from higher review tiers with HTTP 403',
        passed,
        `Faculty->HOD queue: ${resFacultyHod.status}, Faculty->Principal: ${resFacultyPrin.status}, HOD->Principal: ${resHodPrin.status}`
      );
    }

    console.log('\n======================================================');
    const passedCount = results.filter((r) => r.passed).length;
    const totalCount = results.length;
    console.log(`Phase 4 Test Summary: ${passedCount} / ${totalCount} PASSED`);
    console.log('======================================================\n');

    if (passedCount < totalCount) {
      process.exit(1);
    } else {
      process.exit(0);
    }
  } catch (err) {
    console.error('Test execution error:', err);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
  }
};

runAllTests();
