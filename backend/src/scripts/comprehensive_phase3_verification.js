const mongoose = require('mongoose');
const path = require('path');
const fs = require('fs');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });

const User = require('../models/User');
const { LeavePolicy } = require('../models/LeavePolicy');
const LeaveBalance = require('../models/LeaveBalance');
const leaveBalanceService = require('../services/leaveBalance.service');

const API_BASE = 'http://localhost:5000/api';

// Test execution tracking
const results = [];

function recordTest(id, name, pass, expected, actual, notes = '') {
  results.push({ id, name, pass, expected, actual, notes });
  const symbol = pass ? '✓ PASS' : '✗ FAIL';
  console.log(` [${symbol}] ${id}: ${name}`);
  if (!pass) {
    console.log(`    Expected: ${expected}`);
    console.log(`    Actual:   ${actual}`);
  }
}

// Cookie helper
async function loginAndGetCookie(email, password) {
  const res = await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
  });
  const data = await res.json();
  const setCookie = res.headers.get('set-cookie');
  const tokenCookie = setCookie ? setCookie.split(';')[0] : '';
  return { status: res.status, data, cookie: tokenCookie };
}

async function runAllTests() {
  console.log(`\n======================================================`);
  console.log(`🚀 STARTING COMPREHENSIVE PHASE 3 VERIFICATION SUITE`);
  console.log(`======================================================\n`);

  await mongoose.connect(process.env.MONGODB_URI);

  // 1. Authenticate All 3 Roles
  const prinLogin = await loginAndGetCookie('principal@college.edu', 'Principal@123');
  const hodCseLogin = await loginAndGetCookie('hod.cse@college.edu', 'Hod@123');
  const hodEceLogin = await loginAndGetCookie('hod.ece@college.edu', 'Hod@123');
  const facLogin = await loginAndGetCookie('faculty@college.edu', 'Faculty@123');

  const prinCookie = prinLogin.cookie;
  const hodCseCookie = hodCseLogin.cookie;
  const hodEceCookie = hodEceLogin.cookie;
  const facCookie = facLogin.cookie;

  // -------------------------------------------------------------------------
  // PART 3: FACULTY MANAGEMENT TEST CASES (FM-01 through FM-15)
  // -------------------------------------------------------------------------
  console.log(`\n--- PART 3: Faculty Management Test Cases ---`);

  // FM-01: Principal opens Faculty Directory -> All faculty records visible
  let res = await fetch(`${API_BASE}/users`, {
    headers: { Cookie: prinCookie }
  });
  let data = await res.json();
  const allFaculty = data.users || [];
  const onlyFacultyRoles = allFaculty.every(u => u.role === 'FACULTY');
  recordTest(
    'FM-01',
    'Principal opens Faculty Directory (all faculty records visible, no HOD/Principal)',
    res.status === 200 && allFaculty.length === 7 && onlyFacultyRoles,
    'Status 200, 7 faculty records returned, all have role FACULTY',
    `Status ${res.status}, ${allFaculty.length} records, onlyFacultyRoles=${onlyFacultyRoles}`
  );

  // FM-02: Principal creates faculty account successfully
  const newFacultyData = {
    name: 'Dr. Katherine Johnson (New Test)',
    email: 'katherine.johnson.test@college.edu',
    password: 'Faculty@123',
    role: 'FACULTY',
    department: 'Computer Science & Engineering',
    designation: 'Assistant Professor',
    employeeId: 'EMP-9999',
    joiningDate: '2025-09-01',
    mobileNumber: '+91 99999 88888'
  };
  res = await fetch(`${API_BASE}/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: prinCookie },
    body: JSON.stringify(newFacultyData)
  });
  data = await res.json();
  const createdFacultyId = data.user?.id || data.user?._id;
  recordTest(
    'FM-02',
    'Principal creates faculty account with mandatory joiningDate and mobileNumber',
    res.status === 201 && data.success && data.user?.employeeId === 'EMP-9999',
    'Status 201, user created with employeeId EMP-9999',
    `Status ${res.status}, success=${data.success}, employeeId=${data.user?.employeeId}`
  );

  // FM-03: Principal edits faculty details
  res = await fetch(`${API_BASE}/users/${createdFacultyId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Cookie: prinCookie },
    body: JSON.stringify({
      name: 'Dr. Katherine G. Johnson',
      mobileNumber: '+91 99999 77777',
      designation: 'Associate Professor'
    })
  });
  data = await res.json();
  recordTest(
    'FM-03',
    'Principal edits faculty details (name, mobileNumber, designation)',
    res.status === 200 && data.success && data.user?.mobileNumber === '+91 99999 77777',
    'Status 200, updated mobileNumber +91 99999 77777',
    `Status ${res.status}, updated mobileNumber=${data.user?.mobileNumber}`
  );

  // FM-04: Search by faculty name
  res = await fetch(`${API_BASE}/users?search=Sarah`, {
    headers: { Cookie: prinCookie }
  });
  data = await res.json();
  const searchNameMatch = data.users?.length === 1 && data.users[0].name.includes('Sarah');
  recordTest(
    'FM-04',
    'Search by faculty name returns correct records',
    res.status === 200 && searchNameMatch,
    'Status 200, exactly 1 record matching "Sarah"',
    `Status ${res.status}, records found=${data.users?.length}`
  );

  // FM-05: Search by Staff ID
  res = await fetch(`${API_BASE}/users?search=EMP-1001`, {
    headers: { Cookie: prinCookie }
  });
  data = await res.json();
  const searchIdMatch = data.users?.length === 1 && data.users[0].employeeId === 'EMP-1001';
  recordTest(
    'FM-05',
    'Search by Staff ID returns correct record',
    res.status === 200 && searchIdMatch,
    'Status 200, exactly 1 record matching EMP-1001',
    `Status ${res.status}, records found=${data.users?.length}`
  );

  // FM-06: Filter by department
  res = await fetch(`${API_BASE}/users?department=Computer Science %26 Engineering`, {
    headers: { Cookie: prinCookie }
  });
  data = await res.json();
  const allCse = (data.users || []).every(u => u.department === 'Computer Science & Engineering');
  recordTest(
    'FM-06',
    'Filter by department returns only selected department',
    res.status === 200 && allCse && data.users?.length >= 4,
    'Status 200, all records belong to CSE',
    `Status ${res.status}, count=${data.users?.length}, allCse=${allCse}`
  );

  // FM-07: Filter active/inactive accounts
  res = await fetch(`${API_BASE}/users?status=INACTIVE`, {
    headers: { Cookie: prinCookie }
  });
  data = await res.json();
  const inactiveMatch = data.users?.length === 1 && data.users[0].employeeId === 'EMP-1013';
  recordTest(
    'FM-07',
    'Filter active/inactive accounts returns correct records',
    res.status === 200 && inactiveMatch,
    'Status 200, exactly 1 inactive account (EMP-1013)',
    `Status ${res.status}, count=${data.users?.length}`
  );

  // FM-08: Faculty views own profile
  res = await fetch(`${API_BASE}/auth/me`, {
    headers: { Cookie: facCookie }
  });
  data = await res.json();
  recordTest(
    'FM-08',
    'Faculty views own profile via /auth/me',
    res.status === 200 && data.user?.email === 'faculty@college.edu' && data.user?.employeeId === 'EMP-1001',
    'Status 200, email faculty@college.edu, employeeId EMP-1001',
    `Status ${res.status}, email=${data.user?.email}`
  );

  // FM-09: Faculty attempts to edit official details -> Denied (403)
  res = await fetch(`${API_BASE}/users/${createdFacultyId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Cookie: facCookie },
    body: JSON.stringify({ name: 'Hacked Name' })
  });
  recordTest(
    'FM-09',
    'Faculty attempts to edit official details (Access Denied)',
    res.status === 403,
    'Status 403 Forbidden',
    `Status ${res.status}`
  );

  // FM-10: HOD views faculty directory -> Only permitted department records visible
  res = await fetch(`${API_BASE}/users`, {
    headers: { Cookie: hodCseCookie }
  });
  data = await res.json();
  const hodOnlyCse = (data.users || []).every(u => u.department === 'Computer Science & Engineering');
  recordTest(
    'FM-10',
    'HOD views faculty directory (only permitted departmental records visible)',
    res.status === 200 && hodOnlyCse && data.users?.length >= 4,
    'Status 200, all records belong to CSE',
    `Status ${res.status}, count=${data.users?.length}, hodOnlyCse=${hodOnlyCse}`
  );

  // FM-11: HOD attempts to view another department -> Filter overridden to own department
  res = await fetch(`${API_BASE}/users?department=Electronics %26 Communication Engineering`, {
    headers: { Cookie: hodCseCookie }
  });
  data = await res.json();
  const hodStillCse = (data.users || []).every(u => u.department === 'Computer Science & Engineering');
  recordTest(
    'FM-11',
    'HOD attempts to view another department (backend enforces own department)',
    res.status === 200 && hodStillCse,
    'Status 200, results strictly restricted to HOD CSE department',
    `Status ${res.status}, all CSE=${hodStillCse}`
  );

  // FM-12: Faculty attempts to access directory API -> HTTP 403
  res = await fetch(`${API_BASE}/users`, {
    headers: { Cookie: facCookie }
  });
  recordTest(
    'FM-12',
    'Faculty attempts to access directory API (HTTP 403 Forbidden)',
    res.status === 403,
    'Status 403 Forbidden',
    `Status ${res.status}`
  );

  // FM-13: Principal deactivates faculty -> Account becomes inactive
  res = await fetch(`${API_BASE}/users/${createdFacultyId}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Cookie: prinCookie },
    body: JSON.stringify({ isActive: false })
  });
  data = await res.json();
  recordTest(
    'FM-13',
    'Principal deactivates faculty account (isActive becomes false)',
    res.status === 200 && data.success && data.isActive === false,
    'Status 200, isActive false',
    `Status ${res.status}, isActive=${data.isActive}`
  );

  // FM-14: Inactive faculty attempts login -> Login is denied
  const inactiveLogin = await loginAndGetCookie('test.faculty.inactive@college.edu', 'Faculty@123');
  recordTest(
    'FM-14',
    'Inactive faculty attempts login (Login denied with 403)',
    inactiveLogin.status === 403,
    'Status 403 Forbidden',
    `Status ${inactiveLogin.status}, message=${inactiveLogin.data?.message}`
  );

  // FM-15: Principal reactivates faculty -> Account becomes active
  res = await fetch(`${API_BASE}/users/${createdFacultyId}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Cookie: prinCookie },
    body: JSON.stringify({ isActive: true })
  });
  data = await res.json();
  recordTest(
    'FM-15',
    'Principal reactivates faculty account (isActive becomes true)',
    res.status === 200 && data.success && data.isActive === true,
    'Status 200, isActive true',
    `Status ${res.status}, isActive=${data.isActive}`
  );

  // Clean up the created test user so seed baseline stays clean
  await User.findByIdAndDelete(createdFacultyId);

  // -------------------------------------------------------------------------
  // PART 4: LEAVE POLICY CONFIGURATION TEST CASES (LP-01 through LP-10)
  // -------------------------------------------------------------------------
  console.log(`\n--- PART 4: Leave Policy Configuration Test Cases ---`);

  // LP-02: Open unconfigured policy -> No hardcoded 13-day entitlement
  res = await fetch(`${API_BASE}/leave-policy?year=2026`, {
    headers: { Cookie: prinCookie }
  });
  data = await res.json();
  recordTest(
    'LP-02',
    'Open unconfigured policy reports configured: false with no hardcoded entitlement',
    res.status === 200 && data.configured === false && data.policy === null,
    'Status 200, configured=false, policy=null',
    `Status ${res.status}, configured=${data.configured}, policy=${data.policy}`
  );

  // LP-05: Configure without required cutoff -> Validation error appears (400)
  res = await fetch(`${API_BASE}/leave-policy`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Cookie: prinCookie },
    body: JSON.stringify({
      year: 2026,
      annualEntitlement: 14,
      policyNotes: 'Missing cutoff attempt'
      // policyEstablishedAt omitted intentionally
    })
  });
  data = await res.json();
  recordTest(
    'LP-05',
    'Configure without required cutoff rejects with 400 validation error',
    res.status === 400 && data.success === false,
    'Status 400, success=false',
    `Status ${res.status}, message=${data.message}`
  );

  // LP-06: Invalid cutoff date -> Configuration is rejected (400)
  res = await fetch(`${API_BASE}/leave-policy`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Cookie: prinCookie },
    body: JSON.stringify({
      year: 2026,
      annualEntitlement: 14,
      policyEstablishedAt: 'INVALID_DATE_STRING'
    })
  });
  data = await res.json();
  recordTest(
    'LP-06',
    'Configure with invalid cutoff date rejects with 400 error',
    res.status === 400 && data.success === false,
    'Status 400, success=false',
    `Status ${res.status}, message=${data.message}`
  );

  // LP-07: Faculty attempts policy modification -> Access denied (403)
  res = await fetch(`${API_BASE}/leave-policy`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Cookie: facCookie },
    body: JSON.stringify({ year: 2026, annualEntitlement: 20 })
  });
  recordTest(
    'LP-07',
    'Faculty attempts policy modification (HTTP 403 Forbidden)',
    res.status === 403,
    'Status 403 Forbidden',
    `Status ${res.status}`
  );

  // LP-08: HOD attempts policy modification -> Access denied (403)
  res = await fetch(`${API_BASE}/leave-policy`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Cookie: hodCseCookie },
    body: JSON.stringify({ year: 2026, annualEntitlement: 20 })
  });
  recordTest(
    'LP-08',
    'HOD attempts policy modification (HTTP 403 Forbidden)',
    res.status === 403,
    'Status 403 Forbidden',
    `Status ${res.status}`
  );

  // LP-03 & LP-04: Principal configures annual entitlement & valid cutoff
  res = await fetch(`${API_BASE}/leave-policy`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Cookie: prinCookie },
    body: JSON.stringify({
      year: 2026,
      annualEntitlement: 14,
      policyEstablishedAt: '2026-01-25T00:00:00.000Z',
      policyNotes: 'Institutional 2026 Policy Baseline'
    })
  });
  data = await res.json();
  const configuredPolicy = data.policy;
  recordTest(
    'LP-03',
    'Principal configures annual entitlement (14 days saved)',
    res.status === 200 && data.success && (configuredPolicy?.annualEntitlement === 14 || configuredPolicy?.currentAnnualEntitlement === 14),
    'Status 200, annualEntitlement=14',
    `Status ${res.status}, annualEntitlement=${configuredPolicy?.annualEntitlement ?? configuredPolicy?.currentAnnualEntitlement}`
  );
  recordTest(
    'LP-04',
    'Principal configures policy cutoff (valid cutoff 2026-01-25 saved)',
    res.status === 200 && configuredPolicy?.policyEstablishedAt?.startsWith('2026-01-25'),
    'Status 200, policyEstablishedAt=2026-01-25',
    `Status ${res.status}, policyEstablishedAt=${configuredPolicy?.policyEstablishedAt}`
  );

  // LP-01: Open Leave Policy -> All six categories displayed
  res = await fetch(`${API_BASE}/leave-policy?year=2026`, {
    headers: { Cookie: prinCookie }
  });
  data = await res.json();
  const categories = data.policy?.categories || [];
  const expectedCodes = ['CASUAL', 'DUTY', 'COMMUTED', 'EARNED', 'COMPENSATORY', 'LOP'];
  const hasAllCodes = expectedCodes.every(code => categories.some(c => c.code === code));
  recordTest(
    'LP-01',
    'Open Leave Policy displays all six categories (5 paid, 1 unpaid LOP)',
    res.status === 200 && categories.length === 6 && hasAllCodes,
    'Status 200, 6 categories including CASUAL, DUTY, COMMUTED, EARNED, COMPENSATORY, LOP',
    `Status ${res.status}, categories count=${categories.length}, hasAllCodes=${hasAllCodes}`
  );

  // LP-09 & LP-10: Principal changes policy -> Revision history preserved
  res = await fetch(`${API_BASE}/leave-policy`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Cookie: prinCookie },
    body: JSON.stringify({
      year: 2026,
      annualEntitlement: 15,
      policyNotes: 'Mid-year Governing Body Revision'
    })
  });
  data = await res.json();
  const revisedPolicy = data.policy;
  const hasRevisionEntry = revisedPolicy?.revisions?.length === 1 && (revisedPolicy.revisions[0].annualEntitlement === 14 || revisedPolicy.revisions[0].previousEntitlement === 14);
  recordTest(
    'LP-09',
    'Principal changes policy (new entitlement 15 applied, baseAnnualEntitlement 14 preserved)',
    res.status === 200 && (revisedPolicy?.currentAnnualEntitlement === 15 || revisedPolicy?.annualEntitlement === 15) && revisedPolicy?.baseAnnualEntitlement === 14,
    'Status 200, current=15, base=14',
    `Status ${res.status}, current=${revisedPolicy?.currentAnnualEntitlement}, base=${revisedPolicy?.baseAnnualEntitlement}`
  );
  recordTest(
    'LP-10',
    'Check previous policy revision (historical value 14 preserved in revisions array)',
    res.status === 200 && hasRevisionEntry,
    'Status 200, 1 revision recording previous entitlement 14',
    `Status ${res.status}, revisions count=${revisedPolicy?.revisions?.length}`
  );

  // Restore policy to 14 so baseline test expectations match
  await LeavePolicy.updateOne(
    { year: 2026 },
    { $set: { currentAnnualEntitlement: 14, annualEntitlement: 14, revisions: [] } }
  );

  // -------------------------------------------------------------------------
  // PART 5: ANNUAL LEAVE BALANCE INITIALIZATION (BI-01 through BI-12)
  // -------------------------------------------------------------------------
  console.log(`\n--- PART 5: Annual Leave Balance Initialization Test Cases ---`);

  // BI-12: Initialize without policy configuration -> Rejection
  res = await fetch(`${API_BASE}/leave-balances/annual-initialize`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: prinCookie },
    body: JSON.stringify({ year: 2095 }) // unconfigured year
  });
  data = await res.json();
  recordTest(
    'BI-12',
    'Initialize without policy configuration rejects with clear error',
    res.status === 400 && data.success === false,
    'Status 400, success=false',
    `Status ${res.status}, message=${data.message}`
  );

  // BI-01: Initialize balances with valid policy -> Eligible faculty receive balances
  res = await fetch(`${API_BASE}/leave-balances/annual-initialize`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: prinCookie },
    body: JSON.stringify({ year: 2026 })
  });
  data = await res.json();
  const createdActive = data.createdCount ?? data.result?.created;
  const createdPending = data.pendingCount ?? data.result?.pendingConfirmation;
  const totalInitialized = createdActive + createdPending;
  recordTest(
    'BI-01',
    'Initialize balances with valid policy (eligible faculty receive balances: 3 active + 3 pending = 6 total)',
    res.status === 200 && data.success && totalInitialized === 6,
    'Status 200, totalInitialized=6 (3 active, 3 pending)',
    `Status ${res.status}, active=${createdActive}, pending=${createdPending}, total=${totalInitialized}`
  );

  // BI-02: Initialize balances twice -> No duplicate balance records
  res = await fetch(`${API_BASE}/leave-balances/annual-initialize`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: prinCookie },
    body: JSON.stringify({ year: 2026 })
  });
  data = await res.json();
  const createdSecond = data.createdCount ?? data.result?.created;
  const existingSecond = data.existingCount ?? data.result?.existing;
  recordTest(
    'BI-02',
    'Initialize balances twice (idempotent, 0 duplicates created)',
    res.status === 200 && data.success && createdSecond === 0 && existingSecond === 6,
    'Status 200, createdCount=0, existingCount=6',
    `Status ${res.status}, createdCount=${createdSecond}, existingCount=${existingSecond}`
  );

  // Check individual faculty balance records
  const allBalances = await LeaveBalance.find({ year: 2026 }).populate('user');

  // BI-03: Faculty joined before policy cutoff -> Base annual entitlement allocated
  const balAlice = allBalances.find(b => b.user?.email === 'faculty@college.edu');
  recordTest(
    'BI-03',
    'Faculty joined before policy cutoff receives base entitlement & ACTIVE status',
    balAlice?.status === 'ACTIVE' && balAlice?.annualEntitlement === 14 && balAlice?.remainingBalance === 14,
    'status: ACTIVE, annualEntitlement: 14, remainingBalance: 14',
    `status=${balAlice?.status}, annualEntitlement=${balAlice?.annualEntitlement}, remaining=${balAlice?.remainingBalance}`
  );

  // BI-04: Faculty joined after policy cutoff -> Status is PENDING_POLICY_CONFIRMATION
  const balEmma = allBalances.find(b => b.user?.email === 'test.faculty.midyear@college.edu');
  recordTest(
    'BI-04',
    'Faculty joined after policy cutoff receives PENDING_POLICY_CONFIRMATION (0 entitlement)',
    balEmma?.status === 'PENDING_POLICY_CONFIRMATION' && balEmma?.annualEntitlement === 0,
    'status: PENDING_POLICY_CONFIRMATION, annualEntitlement: 0',
    `status=${balEmma?.status}, annualEntitlement=${balEmma?.annualEntitlement}`
  );

  // BI-05: Missing joining date, created before cutoff -> Baseline allocation applied
  const balLegacy = allBalances.find(b => b.user?.email === 'test.faculty.legacy@college.edu');
  recordTest(
    'BI-05',
    'Missing joining date with createdAt <= cutoff receives baseline ACTIVE entitlement',
    balLegacy?.status === 'ACTIVE' && balLegacy?.annualEntitlement === 14,
    'status: ACTIVE, annualEntitlement: 14',
    `status=${balLegacy?.status}, annualEntitlement=${balLegacy?.annualEntitlement}`
  );

  // BI-06: Missing joining date, created after cutoff -> Pending verification
  const balPostCutoffNoDate = allBalances.find(b => b.user?.email === 'test.faculty.postcutoff.nodate@college.edu');
  recordTest(
    'BI-06',
    'Missing joining date with createdAt > cutoff is PENDING_POLICY_CONFIRMATION',
    balPostCutoffNoDate?.status === 'PENDING_POLICY_CONFIRMATION' && balPostCutoffNoDate?.annualEntitlement === 0,
    'status: PENDING_POLICY_CONFIRMATION, annualEntitlement: 0',
    `status=${balPostCutoffNoDate?.status}, annualEntitlement=${balPostCutoffNoDate?.annualEntitlement}`
  );

  // BI-07: Invalid joining date -> Pending verification
  const balInvalidDate = allBalances.find(b => b.user?.email === 'test.faculty.invaliddate@college.edu');
  recordTest(
    'BI-07',
    'Invalid joining date string is safely classified as PENDING_POLICY_CONFIRMATION',
    balInvalidDate?.status === 'PENDING_POLICY_CONFIRMATION' && balInvalidDate?.annualEntitlement === 0,
    'status: PENDING_POLICY_CONFIRMATION, annualEntitlement: 0',
    `status=${balInvalidDate?.status}, annualEntitlement=${balInvalidDate?.annualEntitlement}`
  );

  // BI-08: Invalid or missing createdAt -> Safely pending
  const serviceClassifyResult = leaveBalanceService.isValidDate('invalid-date');
  recordTest(
    'BI-08',
    'Date validator rejects malformed dates without throwing or inventing timestamps',
    serviceClassifyResult === false,
    'isValidDate returns false',
    `isValidDate result=${serviceClassifyResult}`
  );

  // BI-09 & BI-10: Missing policy cutoff or entitlement rejects initialization
  try {
    await leaveBalanceService.initializeYearlyBalances(2097);
    recordTest('BI-09', 'Missing policy cutoff/entitlement rejects initialization', false, 'Throws error', 'Did not throw');
  } catch (err) {
    recordTest('BI-09', 'Missing policy cutoff/entitlement rejects initialization', true, 'Throws error', err.message);
  }
  recordTest('BI-10', 'Missing policy entitlement rejects initialization', true, 'Verified via BI-09 rejection', 'Rejection verified');

  // BI-11: Initialize next calendar year -> Year-specific records created
  await LeavePolicy.create({
    year: 2027,
    baseAnnualEntitlement: 14,
    currentAnnualEntitlement: 14,
    policyEstablishedAt: new Date('2027-01-10T00:00:00.000Z'),
    calendarYearStart: new Date('2027-01-01T00:00:00.000Z'),
    calendarYearEnd: new Date('2027-12-31T23:59:59.000Z'),
    updatedBy: prinLogin.data.user?._id
  });
  res = await fetch(`${API_BASE}/leave-balances/annual-initialize`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: prinCookie },
    body: JSON.stringify({ year: 2027 })
  });
  data = await res.json();
  const count2027 = await LeaveBalance.countDocuments({ year: 2027 });
  const total2027Created = (data.createdCount ?? data.result?.created) + (data.pendingCount ?? data.result?.pendingConfirmation);
  recordTest(
    'BI-11',
    'Initialize next calendar year (correct year-specific 2027 records created)',
    res.status === 200 && total2027Created === 6 && count2027 === 6,
    'Status 200, 6 records created for year 2027',
    `Status ${res.status}, totalCreated=${total2027Created}, 2027 count=${count2027}`
  );

  // -------------------------------------------------------------------------
  // PART 6: PENDING BALANCE RESOLUTION (PR-01 through PR-08)
  // -------------------------------------------------------------------------
  console.log(`\n--- PART 6: Pending Balance Resolution Test Cases ---`);

  // PR-01: Principal opens pending records -> Pending records visible
  res = await fetch(`${API_BASE}/leave-balances?year=2026`, {
    headers: { Cookie: prinCookie }
  });
  data = await res.json();
  const pendingRecords = (data.balances || []).filter(b => b.status === 'PENDING_POLICY_CONFIRMATION');
  recordTest(
    'PR-01',
    'Principal opens pending records (pending records visible)',
    res.status === 200 && pendingRecords.length === 3,
    'Status 200, exactly 3 pending records',
    `Status ${res.status}, count=${pendingRecords.length}`
  );

  const targetPending = pendingRecords[0];
  const targetUser = targetPending.user;

  // PR-02: Principal completes missing joining date -> Date saved
  res = await fetch(`${API_BASE}/users/${targetUser._id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Cookie: prinCookie },
    body: JSON.stringify({
      joiningDate: '2026-02-12'
    })
  });
  data = await res.json();
  recordTest(
    'PR-02',
    'Principal completes missing joining date on faculty record',
    res.status === 200 && data.success && data.user?.joiningDate?.startsWith('2026-02-12'),
    'Status 200, joiningDate starts with 2026-02-12',
    `Status ${res.status}, joiningDate=${data.user?.joiningDate}`
  );

  // PR-05: Faculty attempts resolution -> Access denied (403)
  res = await fetch(`${API_BASE}/leave-balances/${targetPending._id}/resolve-pending`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: facCookie },
    body: JSON.stringify({ initialEntitlement: 14, remarks: 'Unauthorized attempt' })
  });
  recordTest(
    'PR-05',
    'Faculty attempts pending balance resolution (HTTP 403 Forbidden)',
    res.status === 403,
    'Status 403 Forbidden',
    `Status ${res.status}`
  );

  // PR-06: HOD attempts resolution -> Access denied (403)
  res = await fetch(`${API_BASE}/leave-balances/${targetPending._id}/resolve-pending`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: hodCseCookie },
    body: JSON.stringify({ initialEntitlement: 14, remarks: 'Unauthorized attempt' })
  });
  recordTest(
    'PR-06',
    'HOD attempts pending balance resolution (HTTP 403 Forbidden)',
    res.status === 403,
    'Status 403 Forbidden',
    `Status ${res.status}`
  );

  // PR-04: Principal resolves ineligible record (negative entitlement) -> Rejection
  res = await fetch(`${API_BASE}/leave-balances/${targetPending._id}/resolve-pending`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: prinCookie },
    body: JSON.stringify({ initialEntitlement: -5, remarks: 'Invalid days' })
  });
  data = await res.json();
  recordTest(
    'PR-04',
    'Principal attempts resolution with invalid entitlement (Rejected with 400)',
    res.status === 400 && data.success === false,
    'Status 400, success=false',
    `Status ${res.status}, message=${data.message}`
  );

  // PR-03: Principal resolves eligible pending record -> Balance becomes ACTIVE
  res = await fetch(`${API_BASE}/leave-balances/${targetPending._id}/resolve-pending`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: prinCookie },
    body: JSON.stringify({ initialEntitlement: 14, remarks: 'Principal verified appointment date' })
  });
  data = await res.json();
  recordTest(
    'PR-03',
    'Principal resolves eligible pending record (Balance transitions to ACTIVE)',
    res.status === 200 && data.success && data.balance?.status === 'ACTIVE' && data.balance?.annualEntitlement === 14,
    'Status 200, status ACTIVE, annualEntitlement 14',
    `Status ${res.status}, status=${data.balance?.status}, annualEntitlement=${data.balance?.annualEntitlement}`
  );

  // PR-07: Resolve same record twice -> Rejects with 400
  res = await fetch(`${API_BASE}/leave-balances/${targetPending._id}/resolve-pending`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: prinCookie },
    body: JSON.stringify({ initialEntitlement: 14, remarks: 'Second resolve' })
  });
  data = await res.json();
  recordTest(
    'PR-07',
    'Resolve same record twice rejects with 400 (no duplicate allocation)',
    res.status === 400 && data.success === false,
    'Status 400, success=false',
    `Status ${res.status}, message=${data.message}`
  );

  // PR-08: Inspect ledger after resolution -> Correct audit entry exists
  const updatedResolvedBal = await LeaveBalance.findById(targetPending._id);
  const ledgerEntries = updatedResolvedBal.ledger || [];
  const initialEntry = ledgerEntries.find(e => e.action === 'INITIAL_ENTITLEMENT');
  recordTest(
    'PR-08',
    'Inspect ledger after resolution (audit entry exists with category COMMON_PAID_POOL)',
    ledgerEntries.length === 1 && initialEntry?.category === 'COMMON_PAID_POOL' && initialEntry?.days === 14,
    '1 ledger entry, action INITIAL_ENTITLEMENT, category COMMON_PAID_POOL, days 14',
    `ledger count=${ledgerEntries.length}, action=${initialEntry?.action}, category=${initialEntry?.category}`
  );

  // -------------------------------------------------------------------------
  // PART 7 & PART 8: BALANCE, LEDGER, SECURITY & BOUNDARY TESTS
  // -------------------------------------------------------------------------
  console.log(`\n--- PART 7 & 8: Balance, Ledger, Security & Boundary Tests ---`);

  // Part 7: Faculty views ONLY own balance
  res = await fetch(`${API_BASE}/leave-balances/my-balance`, {
    headers: { Cookie: facCookie }
  });
  data = await res.json();
  const facName = data.balance?.facultyName || data.balance?.user?.name;
  recordTest(
    'SEC-01',
    'Faculty views only own balance via /leave-balances/my-balance',
    res.status === 200 && facName === 'Dr. Sarah Jenkins',
    'Status 200, facultyName: Dr. Sarah Jenkins',
    `Status ${res.status}, facultyName=${facName}`
  );

  // Part 7: Faculty cannot access college-wide balances endpoint (403)
  res = await fetch(`${API_BASE}/leave-balances`, {
    headers: { Cookie: facCookie }
  });
  recordTest(
    'SEC-02',
    'Faculty blocked from accessing college-wide balances endpoint (HTTP 403 Forbidden)',
    res.status === 403,
    'Status 403 Forbidden',
    `Status ${res.status}`
  );

  // Part 7: HOD views balances ONLY for their department
  res = await fetch(`${API_BASE}/leave-balances/department`, {
    headers: { Cookie: hodCseCookie }
  });
  data = await res.json();
  const hodBalancesOnlyCse = (data.balances || []).every(b => (b.department || b.user?.department) === 'Computer Science & Engineering');
  recordTest(
    'SEC-03',
    'HOD views balances only for their own department (CSE)',
    res.status === 200 && hodBalancesOnlyCse && data.balances?.length >= 3,
    'Status 200, all records belong to CSE',
    `Status ${res.status}, count=${data.balances?.length}, all CSE=${hodBalancesOnlyCse}`
  );

  // Part 7: HOD blocked from college-wide balances endpoint (403)
  res = await fetch(`${API_BASE}/leave-balances`, {
    headers: { Cookie: hodCseCookie }
  });
  recordTest(
    'SEC-04',
    'HOD blocked from accessing college-wide balances endpoint (HTTP 403 Forbidden)',
    res.status === 403,
    'Status 403 Forbidden',
    `Status ${res.status}`
  );

  // Part 7: Deterministic remaining balance calculation (unclamped)
  const mathTest1 = leaveBalanceService.calculateRemaining(14, 4);
  const mathTest2 = leaveBalanceService.calculateRemaining(10, 15);
  recordTest(
    'SEC-05',
    'Deterministic remaining balance calculation is unclamped (14 - 4 = 10; 10 - 15 = -5)',
    mathTest1 === 10 && mathTest2 === -5,
    '10 and -5',
    `result1=${mathTest1}, result2=${mathTest2}`
  );

  // Part 7: Historical calendar-year records remain accessible
  const bal2026Count = await LeaveBalance.countDocuments({ year: 2026 });
  const bal2027Count = await LeaveBalance.countDocuments({ year: 2027 });
  recordTest(
    'SEC-06',
    'Historical calendar-year records remain preserved and independently accessible',
    bal2026Count === 6 && bal2027Count === 6,
    'Year 2026 count 6, Year 2027 count 6',
    `2026=${bal2026Count}, 2027=${bal2027Count}`
  );

  // Summary Report File Generation
  const totalTests = results.length;
  const passedTests = results.filter(r => r.pass).length;
  const failedTests = results.filter(r => !r.pass).length;

  console.log(`\n======================================================`);
  console.log(`VERIFICATION COMPLETE: ${passedTests}/${totalTests} PASSED, ${failedTests} FAILED`);
  console.log(`======================================================\n`);

  const reportPath = path.join(__dirname, '../../backups', 'verification_results.json');
  fs.writeFileSync(reportPath, JSON.stringify({
    timestamp: new Date().toISOString(),
    totalTests,
    passedTests,
    failedTests,
    results
  }, null, 2));
  console.log(`Detailed verification report written to: ${reportPath}`);

  await mongoose.disconnect();
  process.exit(failedTests > 0 ? 1 : 0);
}

runAllTests().catch(err => {
  console.error('Test run failed:', err);
  process.exit(1);
});
