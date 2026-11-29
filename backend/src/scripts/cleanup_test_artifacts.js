const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');
dotenv.config({ path: path.join(__dirname, '../../.env') });

const LeaveApplication = require('../models/LeaveApplication');
const LeaveBalance = require('../models/LeaveBalance');
const User = require('../models/User');

async function cleanup() {
  await mongoose.connect(process.env.MONGODB_URI);
  
  // 1. Delete all test applications generated during test runs
  const delApps = await LeaveApplication.deleteMany({
    $or: [
      { applicationId: { $regex: '^LA-2026-TC' } },
      { reason: { $in: ['Long family commitment requiring split leave', 'VTU Academic Council meeting'] } }
    ]
  });
  console.log('Deleted test apps:', delApps.deletedCount);

  // 2. Restore Bhushan's balance
  const bhushan = await User.findOne({ email: 'bhushan@college.edu' });
  if (bhushan) {
    await LeaveBalance.updateOne(
      { user: bhushan._id, year: 2026 },
      {
        $set: { approvedLeaveUsed: 6, remainingBalance: 9, lopDays: 0 },
        $pull: { ledger: { referenceId: { $regex: '^LA-2026-(0010|0011|0012|0013|TC)' } } }
      }
    );
    console.log('Restored Bhushan balance: 6 used, 9 remaining, 0 LOP');
  }

  // 3. Restore Rajesh's balance
  const rajesh = await User.findOne({ email: 'hod.cse@college.edu' });
  if (rajesh) {
    await LeaveBalance.updateOne(
      { user: rajesh._id, year: 2026 },
      {
        $set: { approvedLeaveUsed: 0, remainingBalance: 15, lopDays: 0 },
        $pull: { ledger: { referenceId: { $regex: '^LA-2026-(0010|0011|0012|0013|TC)' } } }
      }
    );
    console.log('Restored Rajesh balance: 0 used, 15 remaining, 0 LOP');
  }

  // 4. Verify totals across all balances
  const balances = await LeaveBalance.find({ year: 2026 }).populate('user', 'name');
  let totalApproved = 0, totalLop = 0;
  for (const b of balances) {
    totalApproved += b.approvedLeaveUsed;
    totalLop += b.lopDays;
    if (b.approvedLeaveUsed > 0 || b.lopDays > 0) {
      console.log(b.user?.name, 'Entitled:', b.annualEntitlement, 'Used:', b.approvedLeaveUsed, 'Remaining:', b.remainingBalance, 'LOP:', b.lopDays);
    }
  }
  console.log('FINAL TOTAL_APPROVED_USED:', totalApproved);
  console.log('FINAL TOTAL_LOP_DAYS:', totalLop);

  await mongoose.disconnect();
}

cleanup().catch(console.error);
