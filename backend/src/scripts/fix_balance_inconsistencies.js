/**
 * Safely corrects inconsistent demonstration data in MongoDB Atlas
 * - Aligns faculty balances with actual approved leave applications
 * - Removes artificial synthetic entries from ledger
 * - Recomputes approvedLeaveUsed, remainingBalance, and lopDays
 * - Never resets or drops collections or indexes
 */

const dotenv = require('dotenv');
const path = require('path');
dotenv.config({ path: path.join(__dirname, '../../.env') });

const { connectDB } = require('../config/db');
const User = require('../models/User');
const LeaveBalance = require('../models/LeaveBalance');
const LeaveApplication = require('../models/LeaveApplication');
const { LeavePolicy } = require('../models/LeavePolicy');

const YEAR = 2026;

const fixInconsistencies = async () => {
  console.log('\n=============================================================');
  console.log('🔧 Correcting Leave Balance Data Inconsistencies Safely...');
  console.log('=============================================================\n');

  const connected = await connectDB();
  if (!connected) {
    console.error('❌ Could not connect to MongoDB Atlas.');
    process.exit(1);
  }

  try {
    // 1. Fetch active policy
    const policy = await LeavePolicy.findOne({ year: YEAR });
    console.log(`Active Leave Policy for ${YEAR}: Entitlement = ${policy?.currentAnnualEntitlement} Days`);

    // 2. Fetch Chetan Patil & Santosh Hiremath
    const chetan = await User.findOne({ employeeId: '9045023' });
    const santosh = await User.findOne({ employeeId: '9045031' });

    if (chetan) {
      const chetanBal = await LeaveBalance.findOne({ user: chetan._id, year: YEAR });
      if (chetanBal) {
        console.log(`Chetan Patil initial state: approvedLeaveUsed=${chetanBal.approvedLeaveUsed}, remaining=${chetanBal.remainingBalance}, lop=${chetanBal.lopDays}`);
        // Filter out artificial synthetic entries
        chetanBal.ledger = chetanBal.ledger.filter((entry) => !entry.referenceId?.startsWith('HIST-'));
        // Recalculate based on real ledger entries
        const approvedPaid = chetanBal.ledger
          .filter((e) => e.action === 'APPROVED_LEAVE_DEDUCTION')
          .reduce((sum, e) => sum + e.days, 0);
        const recordedLop = chetanBal.ledger
          .filter((e) => e.action === 'LOP_RECORDED')
          .reduce((sum, e) => sum + e.days, 0);

        chetanBal.approvedLeaveUsed = approvedPaid;
        chetanBal.remainingBalance = chetanBal.annualEntitlement - approvedPaid;
        chetanBal.lopDays = recordedLop;
        await chetanBal.save();
        console.log(`✅ Chetan Patil corrected: approvedLeaveUsed=${chetanBal.approvedLeaveUsed}, remaining=${chetanBal.remainingBalance}, lop=${chetanBal.lopDays}`);
      }
    }

    if (santosh) {
      const santoshBal = await LeaveBalance.findOne({ user: santosh._id, year: YEAR });
      if (santoshBal) {
        console.log(`Santosh Hiremath initial state: approvedLeaveUsed=${santoshBal.approvedLeaveUsed}, remaining=${santoshBal.remainingBalance}, lop=${santoshBal.lopDays}`);
        // Filter out artificial synthetic entries
        santoshBal.ledger = santoshBal.ledger.filter((entry) => !entry.referenceId?.startsWith('HIST-'));
        const approvedPaid = santoshBal.ledger
          .filter((e) => e.action === 'APPROVED_LEAVE_DEDUCTION')
          .reduce((sum, e) => sum + e.days, 0);
        const recordedLop = santoshBal.ledger
          .filter((e) => e.action === 'LOP_RECORDED')
          .reduce((sum, e) => sum + e.days, 0);

        santoshBal.approvedLeaveUsed = approvedPaid;
        santoshBal.remainingBalance = santoshBal.annualEntitlement - approvedPaid;
        santoshBal.lopDays = recordedLop;
        await santoshBal.save();
        console.log(`✅ Santosh Hiremath corrected: approvedLeaveUsed=${santoshBal.approvedLeaveUsed}, remaining=${santoshBal.remainingBalance}, lop=${santoshBal.lopDays}`);
      }
    }

    // 3. Re-verify all faculty balances in the database against approved applications
    console.log('\n📊 Re-verifying all faculty balances and application reconciliation...');
    const allBalances = await LeaveBalance.find({ year: YEAR }).populate('user', 'name role department');
    const facultyBalances = allBalances.filter((b) => b.user?.role === 'FACULTY');

    const totalApprovedPaid = facultyBalances.reduce((sum, b) => sum + b.approvedLeaveUsed, 0);
    const totalLop = facultyBalances.reduce((sum, b) => sum + b.lopDays, 0);

    // Sum from actual approved applications
    const approvedApps = await LeaveApplication.find({ year: YEAR, status: 'APPROVED' });
    const appPaidSum = approvedApps.reduce((sum, a) => sum + (a.paidDays || 0), 0);
    const appLopSum = approvedApps.reduce((sum, a) => sum + (a.lopDays || 0), 0);

    console.log(`\nResults:`);
    console.log(`Total Faculty Records: ${facultyBalances.length}`);
    console.log(`Total Annual Entitlement from Policy: ${policy?.currentAnnualEntitlement} Days`);
    console.log(`Total Approved Paid Leave Used (Sum of Balances): ${totalApprovedPaid} Days`);
    console.log(`Total Approved Paid Leave Days (Sum of Approved Applications): ${appPaidSum} Days`);
    console.log(`Total Loss of Pay (LOP) Days (Sum of Balances): ${totalLop} Days`);
    console.log(`Total Loss of Pay (LOP) Days (Sum of Approved Applications): ${appLopSum} Days`);

    if (totalApprovedPaid === appPaidSum && totalLop === appLopSum) {
      console.log('\n🎉 PERFECT RECONCILIATION: Balance sums match approved applications exactly!');
    } else {
      console.error('\n❌ Discrepancy detected between balances and applications!');
      process.exit(1);
    }

    process.exit(0);
  } catch (err) {
    console.error('Error fixing inconsistencies:', err);
    process.exit(1);
  }
};

fixInconsistencies();
