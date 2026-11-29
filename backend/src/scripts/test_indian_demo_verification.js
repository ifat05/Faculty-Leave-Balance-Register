/**
 * End-to-End Verification Suite for Indian Demo Data & Business Rules
 */

const dotenv = require('dotenv');
const path = require('path');
dotenv.config({ path: path.join(__dirname, '../../.env') });

const BASE_URL = process.env.API_URL || 'http://localhost:5000/api';

const results = [];
const recordResult = (name, passed, details) => {
  results.push({ name, passed, details });
  const icon = passed ? '✅ PASS' : '❌ FAIL';
  console.log(`${icon}: ${name} - ${details}`);
};

const login = async (email, password) => {
  const res = await fetch(`${BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  const data = await res.json().catch(() => ({}));
  let token = null;
  const setCookie = res.headers.get('set-cookie');
  if (setCookie) {
    const match = setCookie.match(/flr_token=([^;]+)/);
    if (match) token = match[1];
  }
  return { status: res.status, ok: res.ok, data, token };
};

const apiRequest = async (endpoint, method = 'GET', body = null, token = null) => {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers['Cookie'] = `flr_token=${token}`;
  const options = { method, headers };
  if (body) options.body = JSON.stringify(body);
  const res = await fetch(`${BASE_URL}${endpoint}`, options);
  const data = await res.json().catch(() => ({}));
  return { status: res.status, ok: res.ok, data };
};

const runSuite = async () => {
  console.log('\n=============================================================');
  console.log('🧪 Executing Indian Demo Data & Business Rule Verification');
  console.log('=============================================================\n');

  try {
    // 1. Authenticate Principal
    const princRes = await login('principal@college.edu', 'Password@123');
    recordResult(
      'Principal Authentication',
      princRes.ok && princRes.data.user?.role === 'PRINCIPAL',
      `HTTP ${princRes.status}, Name: ${princRes.data.user?.name}`
    );

    // 2. Authenticate HOD CSE
    const hodRes = await login('hod.cse@college.edu', 'Password@123');
    recordResult(
      'HOD CSE Authentication',
      hodRes.ok && hodRes.data.user?.role === 'HOD',
      `HTTP ${hodRes.status}, Name: ${hodRes.data.user?.name}`
    );

    // 3. Authenticate Faculty (Dr. Bhushan)
    const facRes = await login('bhushan@college.edu', 'Password@123');
    recordResult(
      'Faculty Authentication',
      facRes.ok && facRes.data.user?.role === 'FACULTY',
      `HTTP ${facRes.status}, Name: ${facRes.data.user?.name}`
    );

    const facultyToken = facRes.token;
    const hodToken = hodRes.token;
    const principalToken = princRes.token;

    // 4. Check Bhushan's balance: Expect 15 entitled, 6 used, 9 remaining
    const balRes = await apiRequest('/leave-balances/my-balance', 'GET', null, facultyToken);
    recordResult(
      'Faculty Leave Balance Check',
      balRes.ok && balRes.data.balance?.remainingBalance === 9 && balRes.data.balance?.annualEntitlement === 15,
      `Entitled: ${balRes.data.balance?.annualEntitlement}, Remaining: ${balRes.data.balance?.remainingBalance}`
    );

    // 5. Test LOP Auto-Split: Request 12 days when only 9 days remaining
    // Should NOT throw 400! It should auto-split into 9 paid + 3 LOP
    const applyRes = await apiRequest(
      '/leave-applications',
      'POST',
      {
        category: 'CASUAL',
        startDate: '2026-12-18',
        endDate: '2026-12-30',
        days: 12,
        reason: 'Long family commitment requiring split leave',
        classesToAdjust: 0,
        workAdjustments: [],
      },
      facultyToken
    );

    const splitApp = applyRes.data.application;
    const splitSuccess =
      applyRes.ok &&
      splitApp &&
      splitApp.paidDays === 9 &&
      splitApp.lopDays === 3 &&
      splitApp.status === 'PENDING_HOD';

    recordResult(
      'Loss of Pay (LOP) Auto-Split Submission',
      splitSuccess,
      `HTTP ${applyRes.status}, Paid: ${splitApp?.paidDays}, LOP: ${splitApp?.lopDays}, Status: ${splitApp?.status}`
    );

    // Verify zero balance deduction prior to Principal approval
    const balMid = await apiRequest('/leave-balances/my-balance', 'GET', null, facultyToken);
    recordResult(
      'Zero Deduction at Application Stage',
      balMid.ok && balMid.data.balance?.remainingBalance === 9,
      `Remaining: ${balMid.data.balance?.remainingBalance}`
    );

    // 6. Test HOD Approval: "Approve" (forwards to Principal)
    const hodReviewRes = await apiRequest(
      `/leave-applications/${splitApp._id}/hod-review`,
      'POST',
      {
        decision: 'APPROVED',
        remarks: 'Approved by HOD and recommended to Principal',
      },
      hodToken
    );

    const afterHodApp = hodReviewRes.data.application;
    recordResult(
      'HOD Approval (Forward to Principal)',
      hodReviewRes.ok && afterHodApp?.status === 'PENDING_PRINCIPAL' && afterHodApp?.hodDecision?.decision === 'APPROVED',
      `HTTP ${hodReviewRes.status}, Status: ${afterHodApp?.status}, HOD Decision: ${afterHodApp?.hodDecision?.decision}`
    );

    // 7. Test Principal Approval: Approves Split Leave
    const princReviewRes = await apiRequest(
      `/leave-applications/${splitApp._id}/principal-review`,
      'POST',
      {
        decision: 'APPROVED',
        remarks: 'Sanctioned by Principal: 9 days paid deduction and 3 days Loss of Pay',
      },
      principalToken
    );

    const approvedApp = princReviewRes.data.application;
    recordResult(
      'Principal Final Approval of Split Leave',
      princReviewRes.ok &&
        approvedApp?.status === 'APPROVED' &&
        approvedApp?.balanceImpact?.impactType === 'SPLIT_DEDUCTION_LOP' &&
        approvedApp?.balanceImpact?.paidDaysDeducted === 9 &&
        approvedApp?.balanceImpact?.lopDaysRecorded === 3,
      `HTTP ${princReviewRes.status}, Status: ${approvedApp?.status}, Impact: ${approvedApp?.balanceImpact?.impactType}`
    );

    // 8. Verify Balance and Ledger Integrity after Principal Approval
    const balFinal = await apiRequest('/leave-balances/my-balance', 'GET', null, facultyToken);
    const bf = balFinal.data.balance;
    const balIntegrity =
      bf?.approvedLeaveUsed === 15 &&
      bf?.remainingBalance === 0 &&
      bf?.lopDays === 3 &&
      bf?.remainingBalance === bf?.annualEntitlement - bf?.approvedLeaveUsed;

    recordResult(
      'Balance & Ledger Consistency After Split Approval',
      balIntegrity,
      `ApprovedUsed: ${bf?.approvedLeaveUsed}, Remaining: ${bf?.remainingBalance}, LOP: ${bf?.lopDays}`
    );

    // 9. Test HOD Leave Application (Direct to Principal)
    const hodApplyRes = await apiRequest(
      '/leave-applications',
      'POST',
      {
        category: 'DUTY',
        startDate: '2026-12-22',
        endDate: '2026-12-23',
        days: 2,
        reason: 'VTU Academic Council meeting',
        classesToAdjust: 0,
        workAdjustments: [],
      },
      hodToken
    );

    const hodApp = hodApplyRes.data.application;
    recordResult(
      'HOD Leave Application Direct to Principal',
      hodApplyRes.ok && hodApp && hodApp.status === 'PENDING_PRINCIPAL',
      `HTTP ${hodApplyRes.status}, Status: ${hodApp?.status} (Directly Pending Principal)`
    );

    // 10. Test Self-Approval Prevention: HOD must NOT approve own leave!
    const selfApproveRes = await apiRequest(
      `/leave-applications/${hodApp._id}/hod-review`,
      'POST',
      { decision: 'APPROVED', remarks: 'Trying to self-approve' },
      hodToken
    );

    recordResult(
      'HOD Self-Approval Prevention',
      selfApproveRes.status === 403,
      `HTTP ${selfApproveRes.status}: ${selfApproveRes.data.message || 'Forbidden'}`
    );

    // 11. Principal approves HOD leave
    const princApproveHodRes = await apiRequest(
      `/leave-applications/${hodApp._id}/principal-review`,
      'POST',
      { decision: 'APPROVED', remarks: 'Sanctioned duty leave for HOD' },
      principalToken
    );

    recordResult(
      'Principal Approves HOD Leave',
      princApproveHodRes.ok && princApproveHodRes.data.application?.status === 'APPROVED',
      `HTTP ${princApproveHodRes.status}, Status: ${princApproveHodRes.data.application?.status}`
    );

    // 12. Automated Teardown: Clean up test applications & restore pristine demo balances
    try {
      const mongoose = require('mongoose');
      if (mongoose.connection.readyState === 0) {
        await mongoose.connect(process.env.MONGODB_URI);
      }
      const LeaveApplication = require('../models/LeaveApplication');
      const LeaveBalance = require('../models/LeaveBalance');
      const User = require('../models/User');

      await LeaveApplication.deleteMany({
        $or: [
          { applicationId: { $regex: '^LA-2026-TC' } },
          { reason: { $in: ['Long family commitment requiring split leave', 'VTU Academic Council meeting'] } }
        ]
      });

      const bhushanUser = await User.findOne({ email: 'bhushan@college.edu' });
      if (bhushanUser) {
        await LeaveBalance.updateOne(
          { user: bhushanUser._id, year: 2026 },
          {
            $set: { approvedLeaveUsed: 6, remainingBalance: 9, lopDays: 0 },
            $pull: { ledger: { referenceId: { $regex: '^LA-2026-(0010|0011|0012|0013|TC)' } } }
          }
        );
      }

      const rajeshUser = await User.findOne({ email: 'hod.cse@college.edu' });
      if (rajeshUser) {
        await LeaveBalance.updateOne(
          { user: rajeshUser._id, year: 2026 },
          {
            $set: { approvedLeaveUsed: 0, remainingBalance: 15, lopDays: 0 },
            $pull: { ledger: { referenceId: { $regex: '^LA-2026-(0010|0011|0012|0013|TC)' } } }
          }
        );
      }
    } catch (cleanupErr) {
      console.warn('⚠️ Teardown notice:', cleanupErr.message);
    }
    const passedAll = results.every((r) => r.passed);
    if (passedAll) {
      console.log('🎉 ALL END-TO-END VERIFICATION CHECKS PASSED SUCCESSFULLY!');
    } else {
      console.log('⚠️ SOME CHECKS FAILED. See above for details.');
    }
    console.log('=============================================================\n');

    process.exit(passedAll ? 0 : 1);
  } catch (err) {
    console.error('❌ Verification suite crashed:', err);
    process.exit(1);
  }
};

runSuite();
