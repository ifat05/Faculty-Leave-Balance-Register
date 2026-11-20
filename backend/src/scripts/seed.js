const dotenv = require('dotenv');
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');

// Load environment variables
dotenv.config();

const { connectDB } = require('../config/db');
const User = require('../models/User');

const SEED_USERS = [
  {
    name: 'Dr. Sarah Jenkins',
    employeeId: 'EMP-1001',
    email: 'faculty@college.edu',
    password: process.env.SEED_FACULTY_PASSWORD || 'Password@123',
    role: 'FACULTY',
    department: 'Computer Science & Engineering',
    designation: 'Associate Professor',
    isActive: true,
    mustChangePassword: false,
    description: 'Standard faculty account for submitting leaves',
  },
  {
    name: 'Robert Vance',
    employeeId: 'EMP-1002',
    email: 'admin@college.edu',
    password: process.env.SEED_ADMIN_PASSWORD || 'Password@123',
    role: 'ADMIN',
    department: 'Administrative Office',
    designation: 'System Administrator',
    isActive: true,
    mustChangePassword: false,
    description: 'Administrator account for provisioning users and configuring system',
  },
  {
    name: 'Prof. Michael Chang',
    employeeId: 'EMP-1003',
    email: 'hod.cse@college.edu',
    password: process.env.SEED_HOD_PASSWORD || 'Password@123',
    role: 'HOD',
    department: 'Computer Science & Engineering',
    designation: 'Head of Department',
    isActive: true,
    mustChangePassword: false,
    description: 'First-level supervisor for departmental leave reviews',
  },
  {
    name: 'Dr. Eleanor Davies',
    employeeId: 'EMP-1004',
    email: 'principal@college.edu',
    password: process.env.SEED_PRINCIPAL_PASSWORD || 'Password@123',
    role: 'PRINCIPAL',
    department: 'Executive Administration',
    designation: 'Principal',
    isActive: true,
    mustChangePassword: false,
    description: 'Institutional head providing final executive approvals',
  },
  {
    name: 'Dr. James Wilson (New Faculty)',
    employeeId: 'EMP-1005',
    email: 'newfaculty@college.edu',
    password: process.env.SEED_NEW_FACULTY_PASSWORD || 'Temp#Password123',
    role: 'FACULTY',
    department: 'Electronics & Communication Engineering',
    designation: 'Assistant Professor',
    isActive: true,
    mustChangePassword: true, // Specifically prepared for testing first-login password change!
    description: 'Freshly provisioned account for testing first-login password change flow',
  },
];

const seedDatabase = async () => {
  console.log('\n=================================================');
  console.log('🌱 Seeding Demonstration Accounts into MongoDB...');
  console.log('=================================================\n');

  const connected = await connectDB();
  if (!connected) {
    console.error('❌ Database connection failed. Please ensure MONGODB_URI is configured in backend/.env.');
    process.exit(1);
  }

  try {
    for (const item of SEED_USERS) {
      const salt = await bcrypt.genSalt(12);
      const passwordHash = await bcrypt.hash(item.password, salt);

      const existingUser = await User.findOne({ email: item.email.toLowerCase() });

      if (existingUser) {
        // Update credentials and role if already present
        existingUser.name = item.name;
        existingUser.employeeId = item.employeeId;
        existingUser.passwordHash = passwordHash;
        existingUser.role = item.role;
        existingUser.department = item.department;
        existingUser.designation = item.designation;
        existingUser.isActive = item.isActive;
        existingUser.mustChangePassword = item.mustChangePassword;
        existingUser.tokenVersion = 0;
        await existingUser.save();
        console.log(`🔄 Updated demo user: ${item.name} (${item.email}) [Role: ${item.role}]`);
      } else {
        // Create new user
        const newUser = new User({
          name: item.name,
          employeeId: item.employeeId,
          email: item.email.toLowerCase(),
          passwordHash,
          role: item.role,
          department: item.department,
          designation: item.designation,
          isActive: item.isActive,
          mustChangePassword: item.mustChangePassword,
          tokenVersion: 0,
        });
        await newUser.save();
        console.log(`✅ Created demo user: ${item.name} (${item.email}) [Role: ${item.role}]`);
      }
    }

    console.log('\n🎉 Demonstration accounts successfully seeded!\n');
    console.log('📋 Summary of Demonstration Accounts:');
    SEED_USERS.forEach((u) => {
      console.log(`- ${u.role.padEnd(10)}: ${u.email.padEnd(25)} | Password: ${u.password} | mustChangePassword: ${u.mustChangePassword}`);
    });
    console.log('=================================================\n');

    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error('❌ Error seeding database:', error.message);
    if (mongoose.connection.readyState !== 0) {
      await mongoose.connection.close();
    }
    process.exit(1);
  }
};

seedDatabase();
