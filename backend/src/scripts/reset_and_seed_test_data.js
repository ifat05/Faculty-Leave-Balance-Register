const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const path = require('path');
const fs = require('fs');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });

const User = require('../models/User');
const { LeavePolicy } = require('../models/LeavePolicy');
const LeaveBalance = require('../models/LeaveBalance');

async function resetAndSeed() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error('ERROR: MONGODB_URI not found.');
    process.exit(1);
  }

  try {
    await mongoose.connect(uri);
    const db = mongoose.connection.db;
    const dbName = db.databaseName;

    if (dbName !== 'faculty_leave_db') {
      console.error(`ABORT: Unexpected database name '${dbName}'. Expected 'faculty_leave_db'.`);
      process.exit(1);
    }

    console.log(`\n======================================================`);
    console.log(`  RESETTING TEST DATA IN: ${dbName}`);
    console.log(`======================================================`);

    // 1. Delete Phase 3 Collections
    const delBalances = await LeaveBalance.deleteMany({});
    const delPolicies = await LeavePolicy.deleteMany({});
    const delUsers = await User.deleteMany({});

    console.log(`Deleted:`);
    console.log(` - Leave balances: ${delBalances.deletedCount} records`);
    console.log(` - Leave policies: ${delPolicies.deletedCount} records`);
    console.log(` - Users:          ${delUsers.deletedCount} records`);

    // 2. Hash default passwords
    const principalHash = await bcrypt.hash('Principal@123', 10);
    const hodHash = await bcrypt.hash('Hod@123', 10);
    const facultyHash = await bcrypt.hash('Faculty@123', 10);

    // 3. Define Clean Test Accounts
    const usersToInsert = [
      // PRINCIPAL
      {
        name: 'Dr. Robert Vance (Principal)',
        employeeId: 'EMP-1002',
        email: 'principal@college.edu',
        passwordHash: principalHash,
        role: 'PRINCIPAL',
        department: 'Administrative Office',
        designation: 'Principal & Chief Administrator',
        isActive: true,
        mustChangePassword: false,
        createdAt: new Date('2025-01-01T00:00:00.000Z'),
        updatedAt: new Date('2025-01-01T00:00:00.000Z')
      },
      // HOD 1 (CSE)
      {
        name: 'Prof. Michael Chang (HOD CSE)',
        employeeId: 'EMP-1003',
        email: 'hod.cse@college.edu',
        passwordHash: hodHash,
        role: 'HOD',
        department: 'Computer Science & Engineering',
        designation: 'Head of Department',
        isActive: true,
        mustChangePassword: false,
        createdAt: new Date('2025-01-10T00:00:00.000Z'),
        updatedAt: new Date('2025-01-10T00:00:00.000Z'),
        joiningDate: new Date('2024-06-01T00:00:00.000Z'),
        mobileNumber: '+91 98765 43212'
      },
      // HOD 2 (ECE)
      {
        name: 'Prof. David Miller (HOD ECE)',
        employeeId: 'EMP-1004',
        email: 'hod.ece@college.edu',
        passwordHash: hodHash,
        role: 'HOD',
        department: 'Electronics & Communication Engineering',
        designation: 'Head of Department',
        isActive: true,
        mustChangePassword: false,
        createdAt: new Date('2025-01-15T00:00:00.000Z'),
        updatedAt: new Date('2025-01-15T00:00:00.000Z'),
        joiningDate: new Date('2024-07-01T00:00:00.000Z'),
        mobileNumber: '+91 98765 43213'
      },
      // FACULTY 1: Complete profile, Joined before cutoff (CSE)
      {
        name: 'Dr. Sarah Jenkins',
        employeeId: 'EMP-1001',
        email: 'faculty@college.edu',
        passwordHash: facultyHash,
        role: 'FACULTY',
        department: 'Computer Science & Engineering',
        designation: 'Associate Professor',
        isActive: true,
        mustChangePassword: false,
        joiningDate: new Date('2025-05-15T00:00:00.000Z'),
        mobileNumber: '+91 98765 43210',
        createdAt: new Date('2025-05-15T00:00:00.000Z'),
        updatedAt: new Date('2025-05-15T00:00:00.000Z')
      },
      // FACULTY 2: Missing Mobile Number, Pre-cutoff (CSE)
      {
        name: 'Prof. Alan Turing (Missing Mobile)',
        employeeId: 'EMP-1011',
        email: 'test.faculty.nomobile@college.edu',
        passwordHash: facultyHash,
        role: 'FACULTY',
        department: 'Computer Science & Engineering',
        designation: 'Assistant Professor',
        isActive: true,
        mustChangePassword: false,
        joiningDate: new Date('2025-06-20T00:00:00.000Z'),
        mobileNumber: null,
        createdAt: new Date('2025-06-20T00:00:00.000Z'),
        updatedAt: new Date('2025-06-20T00:00:00.000Z')
      },
      // FACULTY 3: Missing Joining Date, Created Pre-cutoff (Legacy Baseline - ECE)
      {
        name: 'Dr. Ada Lovelace (Missing Joining Date Legacy)',
        employeeId: 'EMP-1012',
        email: 'test.faculty.legacy@college.edu',
        passwordHash: facultyHash,
        role: 'FACULTY',
        department: 'Electronics & Communication Engineering',
        designation: 'Associate Professor',
        isActive: true,
        mustChangePassword: false,
        joiningDate: null,
        mobileNumber: '+91 98765 43214',
        createdAt: new Date('2025-07-10T00:00:00.000Z'),
        updatedAt: new Date('2025-07-10T00:00:00.000Z')
      },
      // FACULTY 4: Inactive Account (CSE)
      {
        name: 'Dr. Grace Hopper (Inactive Account)',
        employeeId: 'EMP-1013',
        email: 'test.faculty.inactive@college.edu',
        passwordHash: facultyHash,
        role: 'FACULTY',
        department: 'Computer Science & Engineering',
        designation: 'Assistant Professor',
        isActive: false,
        mustChangePassword: false,
        joiningDate: new Date('2025-08-01T00:00:00.000Z'),
        mobileNumber: '+91 98765 43215',
        createdAt: new Date('2025-08-01T00:00:00.000Z'),
        updatedAt: new Date('2025-08-01T00:00:00.000Z')
      },
      // FACULTY 5: Mid-Year Post-Cutoff Joiner (ECE)
      {
        name: 'Dr. Claude Shannon (Post-Cutoff Joiner)',
        employeeId: 'EMP-1014',
        email: 'test.faculty.midyear@college.edu',
        passwordHash: facultyHash,
        role: 'FACULTY',
        department: 'Electronics & Communication Engineering',
        designation: 'Assistant Professor',
        isActive: true,
        mustChangePassword: false,
        joiningDate: new Date('2026-02-10T00:00:00.000Z'), // After Jan 25, 2026 cutoff
        mobileNumber: '+91 98765 43216',
        createdAt: new Date('2026-02-10T00:00:00.000Z'),
        updatedAt: new Date('2026-02-10T00:00:00.000Z')
      },
      // FACULTY 6: Missing Joining Date AND Created Post-Cutoff (Pending Verification - CSE)
      {
        name: 'Prof. John von Neumann (Missing Date Post-Cutoff)',
        employeeId: 'EMP-1015',
        email: 'test.faculty.postcutoff.nodate@college.edu',
        passwordHash: facultyHash,
        role: 'FACULTY',
        department: 'Computer Science & Engineering',
        designation: 'Assistant Professor',
        isActive: true,
        mustChangePassword: false,
        joiningDate: null,
        mobileNumber: '+91 98765 43217',
        createdAt: new Date('2026-02-25T00:00:00.000Z'), // After cutoff
        updatedAt: new Date('2026-02-25T00:00:00.000Z')
      },
      // FACULTY 7: Invalid Joining Date Format (ECE)
      {
        name: 'Dr. Katherine Johnson (Invalid Date Info)',
        employeeId: 'EMP-1016',
        email: 'test.faculty.invaliddate@college.edu',
        passwordHash: facultyHash,
        role: 'FACULTY',
        department: 'Electronics & Communication Engineering',
        designation: 'Assistant Professor',
        isActive: true,
        mustChangePassword: false,
        joiningDate: 'NOT_A_VALID_DATE_STRING',
        mobileNumber: '+91 98765 43218',
        createdAt: new Date('2025-09-01T00:00:00.000Z'),
        updatedAt: new Date('2025-09-01T00:00:00.000Z')
      }
    ];

    // Insert directly via collection to preserve exact timestamps
    const result = await User.collection.insertMany(usersToInsert);
    console.log(`\nSuccessfully seeded ${Object.keys(result.insertedIds).length} test accounts!`);

    console.log(`\nSeed Accounts Created:`);
    usersToInsert.forEach((u, i) => {
      console.log(` [${i+1}] ${u.role.padEnd(9)} | ${u.employeeId} | ${u.email.padEnd(45)} | ${u.department}`);
    });

    // Save seeding log
    const seedLogPath = path.join(__dirname, '../../backups', 'seed_manifest.json');
    fs.writeFileSync(seedLogPath, JSON.stringify({
      seededAt: new Date().toISOString(),
      userCount: usersToInsert.length,
      users: usersToInsert.map(u => ({
        employeeId: u.employeeId,
        name: u.name,
        email: u.email,
        role: u.role,
        department: u.department,
        joiningDate: u.joiningDate,
        mobileNumber: u.mobileNumber,
        isActive: u.isActive,
        createdAt: u.createdAt
      }))
    }, null, 2));

    console.log(`\nSeed manifest written to: ${seedLogPath}`);
    await mongoose.disconnect();
    process.exit(0);
  } catch (err) {
    console.error('Reset and seed failed:', err);
    process.exit(1);
  }
}

resetAndSeed();
