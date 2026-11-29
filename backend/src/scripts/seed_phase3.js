const dotenv = require('dotenv');
const mongoose = require('mongoose');

dotenv.config();

const { connectDB } = require('../config/db');
const User = require('../models/User');
const { LeavePolicy, DEFAULT_LEAVE_CATEGORIES } = require('../models/LeavePolicy');
const LeaveBalance = require('../models/LeaveBalance');

async function seedPhase3() {
  console.log('\n======================================================');
  console.log('🌱 PHASE 3 SEED: Leave Policy & Common Balances');
  console.log('======================================================\n');

  const connected = await connectDB();
  if (!connected) {
    console.error('❌ Could not connect to MongoDB.');
    process.exit(1);
  }

  try {
    const currentYear = new Date().getFullYear();

    // 1. Ensure 2026 Leave Policy exists
    let policy = await LeavePolicy.findOne({ year: currentYear });
    if (!policy) {
      policy = await LeavePolicy.create({
        year: currentYear,
        annualEntitlement: 13,
        carryForwardAllowed: false,
        categories: DEFAULT_LEAVE_CATEGORIES,
        policyNotes: 'Common annual paid leave balance shared equally across all five paid categories. Loss of Pay (LOP) tracked separately.',
      });
      console.log(`✅ Created Leave Policy for year ${currentYear} (Entitlement: 13 days).`);
    } else {
      console.log(`ℹ️  Leave Policy for year ${currentYear} already exists (Entitlement: ${policy.annualEntitlement} days).`);
    }

    // 2. Update existing Faculty with demo mobile numbers and joining dates if blank
    const sampleMobiles = [
      '+91 98765 43211',
      '+91 98765 43212',
      '+91 98765 43213',
      '+91 98765 43214',
      '+91 98765 43215',
      '+91 98765 43216',
      '+91 98765 43217',
    ];
    const sampleDates = [
      new Date('2021-08-16'),
      new Date('2022-01-10'),
      new Date('2022-07-01'),
      new Date('2023-03-15'),
      new Date('2023-08-01'),
      new Date('2024-01-08'),
      new Date('2024-06-15'),
    ];

    const facultyUsers = await User.find({ role: { $in: ['FACULTY', 'HOD'] } });
    console.log(`\nFound ${facultyUsers.length} academic user(s) to verify.`);

    let index = 0;
    for (const u of facultyUsers) {
      let needsSave = false;
      if (!u.mobileNumber) {
        u.mobileNumber = sampleMobiles[index % sampleMobiles.length];
        needsSave = true;
      }
      if (!u.joiningDate) {
        u.joiningDate = sampleDates[index % sampleDates.length];
        needsSave = true;
      }
      if (needsSave) {
        await u.save();
        console.log(`  - Updated profile info for ${u.name} (${u.employeeId})`);
      }
      index++;

      // 3. Ensure LeaveBalance record exists for currentYear
      const existingBalance = await LeaveBalance.findOne({ user: u._id, year: currentYear });
      if (!existingBalance) {
        await LeaveBalance.create({
          user: u._id,
          staffId: u.employeeId,
          facultyName: u.name,
          department: u.department,
          year: currentYear,
          annualEntitlement: policy.annualEntitlement,
          approvedLeaveUsed: 0,
          remainingBalance: policy.annualEntitlement,
          lopDays: 0,
          ledger: [
            {
              category: 'CASUAL',
              days: policy.annualEntitlement,
              action: 'INITIAL_ENTITLEMENT',
              remarks: `Initial common annual paid entitlement for calendar year ${currentYear}`,
            },
          ],
        });
        console.log(`  ✅ Initialized common leave balance for ${u.name}: ${policy.annualEntitlement} days remaining`);
      } else {
        console.log(`  ℹ️  Leave balance already exists for ${u.name}: ${existingBalance.remainingBalance}/${existingBalance.annualEntitlement} days`);
      }
    }

    console.log('\n✨ Phase 3 seed & initialization completed successfully!\n');
    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error('❌ Phase 3 seed error:', error);
    if (mongoose.connection.readyState !== 0) {
      await mongoose.connection.close();
    }
    process.exit(1);
  }
}

seedPhase3();
