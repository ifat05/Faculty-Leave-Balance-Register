/**
 * Faculty Leave Balance Register - Realistic Indian Demo Data & Database Reset Script
 * Resets existing test collections and seeds realistic institutional data:
 * - 1 Principal
 * - 7 HODs (1 per department)
 * - 22 Faculty members across all 7 departments
 * - Realistic Leave Applications covering all workflow statuses:
 *   - PENDING_HOD
 *   - PENDING_PRINCIPAL (Faculty via HOD)
 *   - PENDING_PRINCIPAL (HOD direct leave)
 *   - APPROVED (Paid deduction)
 *   - APPROVED (Loss of Pay - LOP)
 *   - APPROVED (Split Paid + LOP)
 *   - REJECTED_BY_HOD (with remarks)
 *   - REJECTED_BY_PRINCIPAL (with remarks)
 * - Faculty Absences (Unapplied Action Required & Cancelled)
 * - Active Absence Reminders
 * - Strict mathematical and ledger balance consistency for 2026
 */

const dotenv = require('dotenv');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const fs = require('fs');
const path = require('path');

dotenv.config({ path: path.join(__dirname, '../../.env') });

const { connectDB } = require('../config/db');
const User = require('../models/User');
const { LeavePolicy } = require('../models/LeavePolicy');
const LeaveBalance = require('../models/LeaveBalance');
const LeaveApplication = require('../models/LeaveApplication');
const FacultyAbsence = require('../models/FacultyAbsence');
const AbsenceReminder = require('../models/AbsenceReminder');
const AbsenceAuditLog = require('../models/AbsenceAuditLog');
const Counter = require('../models/Counter');
const OTPRecord = require('../models/OTPRecord');

const YEAR = 2026;
const ANNUAL_ENTITLEMENT = 15;
const DEFAULT_PASSWORD = 'Password@123';

const DEPARTMENTS = [
  'Computer Science & Engineering',
  'Electronics & Communication Engineering',
  'Mechanical Engineering',
  'Civil Engineering',
  'Electrical & Electronics Engineering',
  'Basic Sciences & Humanities',
  'Business Administration',
];

const seedIndianDemoData = async () => {
  console.log('\n=============================================================');
  console.log('🇮🇳 Starting Database Reset & Indian Demo Data Seeding...');
  console.log('=============================================================\n');

  // 1. Verify that database backup exists
  const backupsDir = path.join(__dirname, '../../backups');
  if (!fs.existsSync(backupsDir)) {
    console.error('❌ Cannot proceed: backups directory not found!');
    process.exit(1);
  }
  const backupFolders = fs.readdirSync(backupsDir).filter((f) => f.startsWith('backup_'));
  if (backupFolders.length === 0) {
    console.error('❌ Cannot proceed: No database backup folder found in backend/backups!');
    process.exit(1);
  }
  console.log(`✅ Database backup verified: Found ${backupFolders.length} existing backup(s).`);

  // 2. Connect to MongoDB
  const connected = await connectDB();
  if (!connected) {
    console.error('❌ Could not connect to MongoDB Atlas.');
    process.exit(1);
  }

  try {
    // 3. Clear data without dropping collections or indexes
    console.log('\n🧹 Clearing old demonstration and test records...');
    await Promise.all([
      User.deleteMany({}),
      LeaveBalance.deleteMany({}),
      LeaveApplication.deleteMany({}),
      FacultyAbsence.deleteMany({}),
      AbsenceReminder.deleteMany({}),
      AbsenceAuditLog.deleteMany({}),
      Counter.deleteMany({}),
      OTPRecord.deleteMany({}),
      LeavePolicy.deleteMany({}),
    ]);
    console.log('✅ Cleared existing documents. Collections and indexes preserved.');

    // 4. Hash password
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(DEFAULT_PASSWORD, salt);

    // 5. Seed Users
    console.log('\n👤 Seeding Principal, HODs, and Department Faculty...');

    // Principal
    const principalUser = await User.create({
      name: 'Dr. Ramesh Kulkarni',
      employeeId: '9045001',
      email: 'principal@college.edu',
      passwordHash,
      role: 'PRINCIPAL',
      department: 'Administrative Office',
      designation: 'Principal & Professor',
      mobileNumber: '+919845011001',
      joiningDate: new Date('2015-08-01'),
      isActive: true,
      mustChangePassword: false,
    });

    // 7 Department HODs
    const hodUsers = {};
    const hodDefs = [
      {
        dept: 'Computer Science & Engineering',
        name: 'Prof. Rajesh Sharma',
        empId: '9045010',
        email: 'hod.cse@college.edu',
        mobile: '+919845011010',
      },
      {
        dept: 'Electronics & Communication Engineering',
        name: 'Dr. Sunita Patil',
        empId: '9045020',
        email: 'hod.ece@college.edu',
        mobile: '+919845011020',
      },
      {
        dept: 'Mechanical Engineering',
        name: 'Dr. Anand Kulkarni',
        empId: '9045030',
        email: 'hod.mech@college.edu',
        mobile: '+919845011030',
      },
      {
        dept: 'Civil Engineering',
        name: 'Dr. Suresh Pujar',
        empId: '9045040',
        email: 'hod.civil@college.edu',
        mobile: '+919845011040',
      },
      {
        dept: 'Electrical & Electronics Engineering',
        name: 'Dr. Priya Deshmukh',
        empId: '9045050',
        email: 'hod.eee@college.edu',
        mobile: '+919845011050',
      },
      {
        dept: 'Basic Sciences & Humanities',
        name: 'Dr. Vinod Hegde',
        empId: '9045060',
        email: 'hod.bsh@college.edu',
        mobile: '+919845011060',
      },
      {
        dept: 'Business Administration',
        name: 'Dr. Meenakshi Joshi',
        empId: '9045070',
        email: 'hod.mba@college.edu',
        mobile: '+919845011070',
      },
    ];

    for (const h of hodDefs) {
      const hod = await User.create({
        name: h.name,
        employeeId: h.empId,
        email: h.email,
        passwordHash,
        role: 'HOD',
        department: h.dept,
        designation: 'Professor & HOD',
        mobileNumber: h.mobile,
        joiningDate: new Date('2017-06-15'),
        isActive: true,
        mustChangePassword: false,
      });
      hodUsers[h.dept] = hod;
    }

    // Faculty members (3-4 per department)
    const facultyDefs = [
      // CSE
      {
        dept: 'Computer Science & Engineering',
        name: 'Dr. Bhushan Dhareppanavar',
        empId: '9045034',
        email: 'bhushan@college.edu',
        desig: 'Associate Professor',
        mobile: '+918495942560',
      },
      {
        dept: 'Computer Science & Engineering',
        name: 'Prof. Ananya Rao',
        empId: '9045011',
        email: 'ananya.rao@college.edu',
        desig: 'Assistant Professor',
        mobile: '+919845011011',
      },
      {
        dept: 'Computer Science & Engineering',
        name: 'Prof. Vikram Naik',
        empId: '9045012',
        email: 'vikram.naik@college.edu',
        desig: 'Assistant Professor',
        mobile: '+919845011012',
      },
      {
        dept: 'Computer Science & Engineering',
        name: 'Prof. Pooja Desai',
        empId: '9045013',
        email: 'pooja.desai@college.edu',
        desig: 'Assistant Professor',
        mobile: '+919845011013',
      },

      // ECE
      {
        dept: 'Electronics & Communication Engineering',
        name: 'Prof. Amit Joshi',
        empId: '9045021',
        email: 'amit.joshi@college.edu',
        desig: 'Assistant Professor',
        mobile: '+919845011021',
      },
      {
        dept: 'Electronics & Communication Engineering',
        name: 'Prof. Deepa Kulkarni',
        empId: '9045022',
        email: 'deepa.kulkarni@college.edu',
        desig: 'Assistant Professor',
        mobile: '+919845011022',
      },
      {
        dept: 'Electronics & Communication Engineering',
        name: 'Prof. Chetan Patil',
        empId: '9045023',
        email: 'chetan.patil@college.edu',
        desig: 'Assistant Professor',
        mobile: '+919845011023',
      },

      // MECH
      {
        dept: 'Mechanical Engineering',
        name: 'Prof. Santosh Hiremath',
        empId: '9045031',
        email: 'santosh.hiremath@college.edu',
        desig: 'Assistant Professor',
        mobile: '+919845011031',
      },
      {
        dept: 'Mechanical Engineering',
        name: 'Prof. Rahul Shinde',
        empId: '9045032',
        email: 'rahul.shinde@college.edu',
        desig: 'Assistant Professor',
        mobile: '+919845011032',
      },
      {
        dept: 'Mechanical Engineering',
        name: 'Prof. Kavita Jadhav',
        empId: '9045033',
        email: 'kavita.jadhav@college.edu',
        desig: 'Assistant Professor',
        mobile: '+919845011033',
      },

      // CIVIL
      {
        dept: 'Civil Engineering',
        name: 'Prof. Mahesh Kamat',
        empId: '9045041',
        email: 'mahesh.kamat@college.edu',
        desig: 'Assistant Professor',
        mobile: '+919845011041',
      },
      {
        dept: 'Civil Engineering',
        name: 'Prof. Sneha Patil',
        empId: '9045042',
        email: 'sneha.patil@college.edu',
        desig: 'Assistant Professor',
        mobile: '+919845011042',
      },
      {
        dept: 'Civil Engineering',
        name: 'Prof. Arun Meti',
        empId: '9045043',
        email: 'arun.meti@college.edu',
        desig: 'Assistant Professor',
        mobile: '+919845011043',
      },

      // EEE
      {
        dept: 'Electrical & Electronics Engineering',
        name: 'Prof. Prakash Badiger',
        empId: '9045051',
        email: 'prakash.badiger@college.edu',
        desig: 'Assistant Professor',
        mobile: '+919845011051',
      },
      {
        dept: 'Electrical & Electronics Engineering',
        name: 'Prof. Shilpa Reddy',
        empId: '9045052',
        email: 'shilpa.reddy@college.edu',
        desig: 'Assistant Professor',
        mobile: '+919845011052',
      },
      {
        dept: 'Electrical & Electronics Engineering',
        name: 'Prof. Vinayak Bhat',
        empId: '9045053',
        email: 'vinayak.bhat@college.edu',
        desig: 'Assistant Professor',
        mobile: '+919845011053',
      },

      // BSH
      {
        dept: 'Basic Sciences & Humanities',
        name: 'Prof. Geeta Angadi',
        empId: '9045061',
        email: 'geeta.angadi@college.edu',
        desig: 'Assistant Professor (Mathematics)',
        mobile: '+919845011061',
      },
      {
        dept: 'Basic Sciences & Humanities',
        name: 'Prof. Raghavendra Rao',
        empId: '9045062',
        email: 'raghavendra.rao@college.edu',
        desig: 'Assistant Professor (Physics)',
        mobile: '+919845011062',
      },
      {
        dept: 'Basic Sciences & Humanities',
        name: 'Prof. Sujata Koti',
        empId: '9045063',
        email: 'sujata.koti@college.edu',
        desig: 'Assistant Professor (Chemistry)',
        mobile: '+919845011063',
      },

      // MBA
      {
        dept: 'Business Administration',
        name: 'Prof. Pradeep Vernekar',
        empId: '9045071',
        email: 'pradeep.vernekar@college.edu',
        desig: 'Associate Professor',
        mobile: '+919845011071',
      },
      {
        dept: 'Business Administration',
        name: 'Prof. Neha Gudi',
        empId: '9045072',
        email: 'neha.gudi@college.edu',
        desig: 'Assistant Professor',
        mobile: '+919845011072',
      },
      {
        dept: 'Business Administration',
        name: 'Prof. Santosh Shenoy',
        empId: '9045073',
        email: 'santosh.shenoy@college.edu',
        desig: 'Assistant Professor',
        mobile: '+919845011073',
      },
    ];

    const facultyUsers = [];
    for (const f of facultyDefs) {
      const u = await User.create({
        name: f.name,
        employeeId: f.empId,
        email: f.email,
        passwordHash,
        role: 'FACULTY',
        department: f.dept,
        designation: f.desig,
        mobileNumber: f.mobile,
        joiningDate: new Date('2019-07-20'),
        isActive: true,
        mustChangePassword: false,
      });
      facultyUsers.push(u);
    }

    const allUsers = [principalUser, ...Object.values(hodUsers), ...facultyUsers];
    console.log(`✅ Seeded ${allUsers.length} institutional users (1 Principal, 7 HODs, 22 Faculty).`);

    // 6. Seed Leave Policy
    console.log('\n📜 Seeding Academic Leave Policy for 2026...');
    await LeavePolicy.create({
      year: YEAR,
      baseAnnualEntitlement: ANNUAL_ENTITLEMENT,
      currentAnnualEntitlement: ANNUAL_ENTITLEMENT,
      policyEstablishedAt: new Date(`${YEAR}-01-01T00:00:00.000Z`),
      calendarYearStart: new Date(`${YEAR}-01-01T00:00:00.000Z`),
      calendarYearEnd: new Date(`${YEAR}-12-31T23:59:59.999Z`),
      carryForwardAllowed: false,
      updatedBy: principalUser._id,
    });

    // 7. Initialize Base Leave Balances for all users
    console.log('\n💳 Initializing Leave Balances with Ledger consistency...');
    const balancesByUser = {};
    for (const u of allUsers) {
      const bal = await LeaveBalance.create({
        user: u._id,
        year: YEAR,
        annualEntitlement: ANNUAL_ENTITLEMENT,
        approvedLeaveUsed: 0,
        remainingBalance: ANNUAL_ENTITLEMENT,
        lopDays: 0,
        status: 'ACTIVE',
        ledger: [
          {
            category: 'COMMON_PAID_POOL',
            days: ANNUAL_ENTITLEMENT,
            action: 'INITIAL_ENTITLEMENT',
            referenceId: `INIT-${YEAR}-${u.employeeId}`,
            approvedBy: principalUser._id,
            remarks: `Annual common leave entitlement allocation for year ${YEAR}`,
            recordedAt: new Date(`${YEAR}-01-01T00:00:00.000Z`),
          },
        ],
      });
      balancesByUser[u._id.toString()] = bal;
    }

    // 8. Seed Leave Applications across all workflow statuses
    console.log('\n📝 Seeding comprehensive Leave Applications across statuses...');

    const cseHOD = hodUsers['Computer Science & Engineering'];
    const eceHOD = hodUsers['Electronics & Communication Engineering'];
    const mechHOD = hodUsers['Mechanical Engineering'];

    const bhushan = facultyUsers.find((f) => f.employeeId === '9045034');
    const ananya = facultyUsers.find((f) => f.employeeId === '9045011');
    const vikram = facultyUsers.find((f) => f.employeeId === '9045012');
    const pooja = facultyUsers.find((f) => f.employeeId === '9045013');
    const amit = facultyUsers.find((f) => f.employeeId === '9045021');
    const chetan = facultyUsers.find((f) => f.employeeId === '9045023');
    const santosh = facultyUsers.find((f) => f.employeeId === '9045031');

    // Case 1: PENDING_HOD (Waiting for HOD review)
    const app1 = await LeaveApplication.create({
      applicationId: `LA-${YEAR}-0001`,
      applicant: bhushan._id,
      applicantName: bhushan.name,
      applicantStaffId: bhushan.employeeId,
      department: bhushan.department,
      year: YEAR,
      category: 'CASUAL',
      startDate: new Date('2026-12-05T00:00:00.000Z'),
      endDate: new Date('2026-12-06T00:00:00.000Z'),
      days: 2,
      paidDays: 2,
      lopDays: 0,
      reason: 'Attending family wedding function at native place',
      classesToAdjust: 1,
      workAdjustments: [
        {
          date: new Date('2026-12-05T00:00:00.000Z'),
          classDetails: 'CS501 Operating Systems (10:00 AM - 11:00 AM, Room 204)',
          adjustedWith: 'Prof. Ananya Rao',
        },
      ],
      status: 'PENDING_HOD',
      balanceImpact: {
        impactType: 'NONE',
        isSettled: false,
        balanceId: balancesByUser[bhushan._id.toString()]._id,
        daysImpacted: 0,
      },
    });

    // Case 2: PENDING_PRINCIPAL (Faculty leave approved by HOD, waiting for Principal)
    const app2 = await LeaveApplication.create({
      applicationId: `LA-${YEAR}-0002`,
      applicant: ananya._id,
      applicantName: ananya.name,
      applicantStaffId: ananya.employeeId,
      department: ananya.department,
      year: YEAR,
      category: 'DUTY',
      startDate: new Date('2026-12-08T00:00:00.000Z'),
      endDate: new Date('2026-12-10T00:00:00.000Z'),
      days: 3,
      paidDays: 3,
      lopDays: 0,
      reason: 'Deputed to VTU Belagavi for central valuation work',
      classesToAdjust: 2,
      workAdjustments: [
        {
          date: new Date('2026-12-08T00:00:00.000Z'),
          classDetails: 'CS402 Database Systems (11:15 AM - 12:15 PM, Room 102)',
          adjustedWith: 'Prof. Vikram Naik',
        },
        {
          date: new Date('2026-12-09T00:00:00.000Z'),
          classDetails: 'CS408 DBMS Lab (02:00 PM - 04:00 PM, Lab 3)',
          adjustedWith: 'Prof. Pooja Desai',
        },
      ],
      status: 'PENDING_PRINCIPAL',
      hodDecision: {
        decision: 'APPROVED',
        decidedBy: cseHOD._id,
        decidedByName: cseHOD.name,
        decidedAt: new Date('2026-11-28T10:30:00.000Z'),
        remarks: 'Approved. Official academic assignment verified with VTU letter.',
      },
      balanceImpact: {
        impactType: 'NONE',
        isSettled: false,
        balanceId: balancesByUser[ananya._id.toString()]._id,
        daysImpacted: 0,
      },
    });

    // Case 3: PENDING_PRINCIPAL (HOD Leave - Direct to Principal!)
    const app3 = await LeaveApplication.create({
      applicationId: `LA-${YEAR}-0003`,
      applicant: cseHOD._id,
      applicantName: cseHOD.name,
      applicantStaffId: cseHOD.employeeId,
      department: cseHOD.department,
      year: YEAR,
      category: 'DUTY',
      startDate: new Date('2026-12-15T00:00:00.000Z'),
      endDate: new Date('2026-12-16T00:00:00.000Z'),
      days: 2,
      paidDays: 2,
      lopDays: 0,
      reason: 'Attending National Academic Council Conference at IIT Bombay',
      classesToAdjust: 0,
      workAdjustments: [],
      status: 'PENDING_PRINCIPAL', // Directly pending Principal review
      hodDecision: null, // HOD does not review own request
      balanceImpact: {
        impactType: 'NONE',
        isSettled: false,
        balanceId: balancesByUser[cseHOD._id.toString()]._id,
        daysImpacted: 0,
      },
    });

    // Case 4: APPROVED (Paid leave deduction)
    const app4 = await LeaveApplication.create({
      applicationId: `LA-${YEAR}-0004`,
      applicant: bhushan._id,
      applicantName: bhushan.name,
      applicantStaffId: bhushan.employeeId,
      department: bhushan.department,
      year: YEAR,
      category: 'CASUAL',
      startDate: new Date('2026-10-16T00:00:00.000Z'),
      endDate: new Date('2026-10-17T00:00:00.000Z'),
      days: 2,
      paidDays: 2,
      lopDays: 0,
      reason: 'Personal work at hometown',
      classesToAdjust: 0,
      workAdjustments: [],
      status: 'APPROVED',
      hodDecision: {
        decision: 'APPROVED',
        decidedBy: cseHOD._id,
        decidedByName: cseHOD.name,
        decidedAt: new Date('2026-10-14T09:00:00.000Z'),
        remarks: 'Approved by HOD and recommended.',
      },
      principalDecision: {
        decision: 'APPROVED',
        decidedBy: principalUser._id,
        decidedByName: principalUser.name,
        decidedAt: new Date('2026-10-15T11:00:00.000Z'),
        remarks: 'Sanctioned Casual Leave.',
      },
      balanceImpact: {
        impactType: 'PAID_DEDUCTION',
        isSettled: true,
        balanceId: balancesByUser[bhushan._id.toString()]._id,
        daysImpacted: 2,
        paidDaysDeducted: 2,
        lopDaysRecorded: 0,
        transactionAction: 'APPROVED_LEAVE_DEDUCTION',
        settledAt: new Date('2026-10-15T11:00:00.000Z'),
      },
    });

    // Deduct on Bhushan's balance:
    const bhushanBal = balancesByUser[bhushan._id.toString()];
    bhushanBal.approvedLeaveUsed += 2;
    bhushanBal.remainingBalance -= 2;
    bhushanBal.ledger.push({
      category: 'CASUAL',
      days: 2,
      action: 'APPROVED_LEAVE_DEDUCTION',
      referenceId: app4.applicationId,
      approvedBy: principalUser._id,
      remarks: 'Leave deduction of 2 day(s) for CASUAL',
      recordedAt: new Date('2026-10-15T11:00:00.000Z'),
    });
    await bhushanBal.save();

    // Another approved leave for Bhushan (to match reference screenshot: 15 Entitled, 9 remaining, so 6 used)
    const app4b = await LeaveApplication.create({
      applicationId: `LA-${YEAR}-0005`,
      applicant: bhushan._id,
      applicantName: bhushan.name,
      applicantStaffId: bhushan.employeeId,
      department: bhushan.department,
      year: YEAR,
      category: 'CASUAL',
      startDate: new Date('2026-09-15T00:00:00.000Z'),
      endDate: new Date('2026-09-18T00:00:00.000Z'),
      days: 4,
      paidDays: 4,
      lopDays: 0,
      reason: 'Medical rest following fever and seasonal illness',
      classesToAdjust: 0,
      workAdjustments: [],
      status: 'APPROVED',
      hodDecision: {
        decision: 'APPROVED',
        decidedBy: cseHOD._id,
        decidedByName: cseHOD.name,
        decidedAt: new Date('2026-09-14T09:00:00.000Z'),
        remarks: 'Approved by HOD.',
      },
      principalDecision: {
        decision: 'APPROVED',
        decidedBy: principalUser._id,
        decidedByName: principalUser.name,
        decidedAt: new Date('2026-09-14T15:00:00.000Z'),
        remarks: 'Approved.',
      },
      balanceImpact: {
        impactType: 'PAID_DEDUCTION',
        isSettled: true,
        balanceId: bhushanBal._id,
        daysImpacted: 4,
        paidDaysDeducted: 4,
        lopDaysRecorded: 0,
        transactionAction: 'APPROVED_LEAVE_DEDUCTION',
        settledAt: new Date('2026-09-14T15:00:00.000Z'),
      },
    });

    bhushanBal.approvedLeaveUsed += 4;
    bhushanBal.remainingBalance -= 4; // Total used: 6, Remaining: 9 (Matches reference screenshot 1!)
    bhushanBal.ledger.push({
      category: 'CASUAL',
      days: 4,
      action: 'APPROVED_LEAVE_DEDUCTION',
      referenceId: app4b.applicationId,
      approvedBy: principalUser._id,
      remarks: 'Leave deduction of 4 day(s) for CASUAL',
      recordedAt: new Date('2026-09-14T15:00:00.000Z'),
    });
    await bhushanBal.save();

    // Case 5: APPROVED (Loss of Pay - LOP)
    const chetanBal = balancesByUser[chetan._id.toString()];

    const app5 = await LeaveApplication.create({
      applicationId: `LA-${YEAR}-0006`,
      applicant: chetan._id,
      applicantName: chetan.name,
      applicantStaffId: chetan.employeeId,
      department: chetan.department,
      year: YEAR,
      category: 'CASUAL',
      startDate: new Date('2026-10-05T00:00:00.000Z'),
      endDate: new Date('2026-10-08T00:00:00.000Z'),
      days: 4,
      paidDays: 0,
      lopDays: 4,
      reason: 'Urgent personal matters at home. Applied under Loss of Pay.',
      classesToAdjust: 0,
      workAdjustments: [],
      status: 'APPROVED',
      hodDecision: {
        decision: 'APPROVED',
        decidedBy: eceHOD._id,
        decidedByName: eceHOD.name,
        decidedAt: new Date('2026-10-03T10:00:00.000Z'),
        remarks: 'Approved and recommended for Loss of Pay approval.',
      },
      principalDecision: {
        decision: 'APPROVED',
        decidedBy: principalUser._id,
        decidedByName: principalUser.name,
        decidedAt: new Date('2026-10-04T12:00:00.000Z'),
        remarks: 'Loss of Pay approved as requested.',
      },
      balanceImpact: {
        impactType: 'LOP_RECORDED',
        isSettled: true,
        balanceId: chetanBal._id,
        daysImpacted: 4,
        paidDaysDeducted: 0,
        lopDaysRecorded: 4,
        transactionAction: 'LOP_RECORDED',
        settledAt: new Date('2026-10-04T12:00:00.000Z'),
      },
    });

    chetanBal.approvedLeaveUsed = 0;
    chetanBal.remainingBalance = 15;
    chetanBal.lopDays = 4;
    chetanBal.ledger.push({
      category: 'LOP',
      days: 4,
      action: 'LOP_RECORDED',
      referenceId: app5.applicationId,
      approvedBy: principalUser._id,
      remarks: 'Loss of Pay recorded for 4 day(s)',
      recordedAt: new Date('2026-10-04T12:00:00.000Z'),
    });
    await chetanBal.save();

    // Case 6: APPROVED (Split Paid + LOP)
    const santoshBal = balancesByUser[santosh._id.toString()];

    const app6 = await LeaveApplication.create({
      applicationId: `LA-${YEAR}-0007`,
      applicant: santosh._id,
      applicantName: santosh.name,
      applicantStaffId: santosh.employeeId,
      department: santosh.department,
      year: YEAR,
      category: 'COMMUTED',
      startDate: new Date('2026-09-01T00:00:00.000Z'),
      endDate: new Date('2026-09-05T00:00:00.000Z'),
      days: 5,
      paidDays: 2,
      lopDays: 3,
      reason: 'Post-operative medical recovery. 2 days paid + 3 days LOP split.',
      classesToAdjust: 0,
      workAdjustments: [],
      status: 'APPROVED',
      hodDecision: {
        decision: 'APPROVED',
        decidedBy: mechHOD._id,
        decidedByName: mechHOD.name,
        decidedAt: new Date('2026-08-30T10:00:00.000Z'),
        remarks: 'Approved. Medical certificate verified.',
      },
      principalDecision: {
        decision: 'APPROVED',
        decidedBy: principalUser._id,
        decidedByName: principalUser.name,
        decidedAt: new Date('2026-08-31T14:00:00.000Z'),
        remarks: 'Approved: 2 days deducted from paid balance, 3 days recorded as Loss of Pay.',
      },
      balanceImpact: {
        impactType: 'SPLIT_DEDUCTION_LOP',
        isSettled: true,
        balanceId: santoshBal._id,
        daysImpacted: 5,
        paidDaysDeducted: 2,
        lopDaysRecorded: 3,
        transactionAction: 'SPLIT_DEDUCTION_LOP',
        settledAt: new Date('2026-08-31T14:00:00.000Z'),
      },
    });

    santoshBal.approvedLeaveUsed = 2; // only 2 paid days used
    santoshBal.remainingBalance = 13; // 15 - 2 = 13 days remaining
    santoshBal.lopDays = 3;
    santoshBal.ledger.push({
      category: 'COMMUTED',
      days: 2,
      action: 'APPROVED_LEAVE_DEDUCTION',
      referenceId: app6.applicationId,
      approvedBy: principalUser._id,
      remarks: 'Leave approved by Principal (2 paid, 3 LOP)',
      recordedAt: new Date('2026-08-31T14:00:00.000Z'),
    });
    santoshBal.ledger.push({
      category: 'LOP',
      days: 3,
      action: 'LOP_RECORDED',
      referenceId: app6.applicationId,
      approvedBy: principalUser._id,
      remarks: 'Loss of Pay recorded on approval (2 paid, 3 LOP)',
      recordedAt: new Date('2026-08-31T14:00:00.000Z'),
    });
    await santoshBal.save();

    // Case 7: REJECTED_BY_HOD (with mandatory remarks)
    await LeaveApplication.create({
      applicationId: `LA-${YEAR}-0008`,
      applicant: pooja._id,
      applicantName: pooja.name,
      applicantStaffId: pooja.employeeId,
      department: pooja.department,
      year: YEAR,
      category: 'CASUAL',
      startDate: new Date('2026-11-15T00:00:00.000Z'),
      endDate: new Date('2026-11-18T00:00:00.000Z'),
      days: 4,
      paidDays: 4,
      lopDays: 0,
      reason: 'Personal vacation trip',
      classesToAdjust: 0,
      workAdjustments: [],
      status: 'REJECTED_BY_HOD',
      hodDecision: {
        decision: 'REJECTED',
        decidedBy: cseHOD._id,
        decidedByName: cseHOD.name,
        decidedAt: new Date('2026-11-10T11:00:00.000Z'),
        remarks: 'Clashes with mid-term university examination schedule. Please reschedule.',
      },
      balanceImpact: {
        impactType: 'NONE',
        isSettled: false,
        balanceId: balancesByUser[pooja._id.toString()]._id,
        daysImpacted: 0,
      },
    });

    // Case 8: REJECTED_BY_PRINCIPAL (with mandatory remarks)
    await LeaveApplication.create({
      applicationId: `LA-${YEAR}-0009`,
      applicant: amit._id,
      applicantName: amit.name,
      applicantStaffId: amit.employeeId,
      department: amit.department,
      year: YEAR,
      category: 'CASUAL',
      startDate: new Date('2026-11-25T00:00:00.000Z'),
      endDate: new Date('2026-11-28T00:00:00.000Z'),
      days: 4,
      paidDays: 4,
      lopDays: 0,
      reason: 'Family tour',
      classesToAdjust: 0,
      workAdjustments: [],
      status: 'REJECTED_BY_PRINCIPAL',
      hodDecision: {
        decision: 'APPROVED',
        decidedBy: eceHOD._id,
        decidedByName: eceHOD.name,
        decidedAt: new Date('2026-11-20T09:30:00.000Z'),
        remarks: 'Approved by HOD.',
      },
      principalDecision: {
        decision: 'REJECTED',
        decidedBy: principalUser._id,
        decidedByName: principalUser.name,
        decidedAt: new Date('2026-11-21T16:00:00.000Z'),
        remarks: 'NBA Accreditation Committee peer team visiting campus during this week. All faculty attendance mandatory.',
      },
      balanceImpact: {
        impactType: 'NONE',
        isSettled: false,
        balanceId: balancesByUser[amit._id.toString()]._id,
        daysImpacted: 0,
      },
    });

    // Sync Counter
    await Counter.create({
      _id: `leave_application_${YEAR}`,
      seq: 9,
    });
    console.log('✅ Seeded comprehensive Leave Applications (Pending HOD, Pending Principal, HOD Direct, Approved Paid, LOP, Split, Rejections).');

    // 9. Seed Faculty Absences (Unapplied Action Required & Cancelled)
    console.log('\n📅 Seeding Faculty Absences & Reminders (Phase 5)...');

    // Absence 1: UNAPPLIED (Action Required for Bhushan)
    const abs1 = await FacultyAbsence.create({
      faculty: bhushan._id,
      facultyName: bhushan.name,
      staffId: bhushan.employeeId,
      department: bhushan.department,
      absenceDate: new Date('2026-11-26T00:00:00.000Z'),
      remarks: 'Unnotified absence during morning lecture hours (reported by class representative)',
      recordedBy: cseHOD._id,
      recordedByName: cseHOD.name,
      recordedByRole: 'HOD',
      recordedAt: new Date('2026-11-26T16:30:00.000Z'),
      status: 'UNAPPLIED',
      currentReminderNumber: 1,
      currentAttemptNumber: 1,
      nextScheduledAt: new Date('2026-11-30T10:00:00.000Z'),
      lastDispatchedAt: new Date('2026-11-27T10:00:00.000Z'),
    });

    await AbsenceReminder.create({
      absence: abs1._id,
      faculty: bhushan._id,
      facultyEmail: bhushan.email,
      reminderNumber: 1,
      attemptNumber: 1,
      idempotencyKey: `${abs1._id.toString()}_r1_a1`,
      scheduledAt: new Date('2026-11-27T10:00:00.000Z'),
      dispatchStartedAt: new Date('2026-11-27T10:00:01.000Z'),
      sentAt: new Date('2026-11-27T10:00:04.000Z'),
      status: 'SENT',
      smtpMessageId: `<remind-20261127-${bhushan.employeeId}@college.edu>`,
      deliveryContext: 'INITIAL_DISPATCH',
    });

    // Absence 2: UNAPPLIED (Action Required for Vikram)
    const abs2 = await FacultyAbsence.create({
      faculty: vikram._id,
      facultyName: vikram.name,
      staffId: vikram.employeeId,
      department: vikram.department,
      absenceDate: new Date('2026-11-28T00:00:00.000Z'),
      remarks: 'Absent from departmental staff meeting without leave application',
      recordedBy: cseHOD._id,
      recordedByName: cseHOD.name,
      recordedByRole: 'HOD',
      recordedAt: new Date('2026-11-28T17:00:00.000Z'),
      status: 'UNAPPLIED',
      currentReminderNumber: 1,
      currentAttemptNumber: 1,
      nextScheduledAt: new Date('2026-11-30T10:00:00.000Z'),
    });

    await AbsenceReminder.create({
      absence: abs2._id,
      faculty: vikram._id,
      facultyEmail: vikram.email,
      reminderNumber: 1,
      attemptNumber: 1,
      idempotencyKey: `${abs2._id.toString()}_r1_a1`,
      scheduledAt: new Date('2026-11-30T10:00:00.000Z'),
      status: 'PENDING',
    });

    // Absence 3: CANCELLED (Leave marked cancelled)
    await FacultyAbsence.create({
      faculty: ananya._id,
      facultyName: ananya.name,
      staffId: ananya.employeeId,
      department: ananya.department,
      absenceDate: new Date('2026-11-12T00:00:00.000Z'),
      remarks: 'Marked absent by mistake; faculty was attending university sports committee meeting',
      recordedBy: cseHOD._id,
      recordedByName: cseHOD.name,
      recordedByRole: 'HOD',
      recordedAt: new Date('2026-11-12T17:00:00.000Z'),
      status: 'CANCELLED',
      closedAt: new Date('2026-11-13T10:00:00.000Z'),
    });

    console.log('✅ Seeded Faculty Absences (Unapplied Action Required & Cancelled).');

    // 10. Mathematical Integrity Verification
    console.log('\n🔍 Verifying Mathematical and Ledger Integrity for All Balances...');
    const verifyBalances = await LeaveBalance.find({ year: YEAR });
    let integrityErrors = 0;

    for (const b of verifyBalances) {
      const expectedRemaining = b.annualEntitlement - b.approvedLeaveUsed;
      if (b.remainingBalance !== expectedRemaining) {
        console.error(
          `❌ Balance mismatch for user ${b.user}: remainingBalance (${b.remainingBalance}) !== expected (${expectedRemaining})`
        );
        integrityErrors++;
      }

      // Check ledger deductions match approvedLeaveUsed
      const deductionSum = b.ledger
        .filter((e) => e.action === 'APPROVED_LEAVE_DEDUCTION')
        .reduce((sum, e) => sum + e.days, 0);

      if (deductionSum !== b.approvedLeaveUsed) {
        console.error(
          `❌ Ledger deduction sum (${deductionSum}) does not match approvedLeaveUsed (${b.approvedLeaveUsed}) for user ${b.user}`
        );
        integrityErrors++;
      }

      // Check LOP sum
      const lopSum = b.ledger
        .filter((e) => e.action === 'LOP_RECORDED')
        .reduce((sum, e) => sum + e.days, 0);

      if (lopSum !== b.lopDays) {
        console.error(
          `❌ Ledger LOP sum (${lopSum}) does not match lopDays (${b.lopDays}) for user ${b.user}`
        );
        integrityErrors++;
      }
    }

    if (integrityErrors === 0) {
      console.log('✨ All 30 balances verified: 100% mathematical and ledger consistency!');
    } else {
      console.error(`❌ Found ${integrityErrors} integrity discrepancies!`);
      process.exit(1);
    }

    console.log('\n=============================================================');
    console.log('🎉 SEEDING COMPLETED SUCCESSFULLY!');
    console.log('=============================================================');
    console.log('Standard Password for All Demo Accounts: Password@123\n');
    console.log('Institutional Logins:');
    console.log('1. Principal:  principal@college.edu       (Dr. Ramesh Kulkarni, 9045001)');
    console.log('2. HOD CSE:    hod.cse@college.edu         (Prof. Rajesh Sharma, 9045010)');
    console.log('3. Faculty:    bhushan@college.edu         (Dr. Bhushan Dhareppanavar, 9045034)');
    console.log('=============================================================\n');

    process.exit(0);
  } catch (error) {
    console.error('❌ Seeding failed with error:', error);
    process.exit(1);
  }
};

seedIndianDemoData();
