const http = require('http');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });

const User = require('../models/User');
const OTPRecord = require('../models/OTPRecord');

// Helper to make HTTP requests to the backend server
const request = (endpoint, method = 'GET', body = null, cookie = null) => {
  return new Promise((resolve, reject) => {
    const postData = body ? JSON.stringify(body) : null;
    const headers = { 'Content-Type': 'application/json' };
    if (postData) headers['Content-Length'] = Buffer.byteLength(postData);
    if (cookie) headers['Cookie'] = cookie;

    const req = http.request(
      {
        hostname: 'localhost',
        port: 5000,
        path: endpoint,
        method,
        headers,
      },
      (res) => {
        let resData = '';
        res.on('data', (c) => (resData += c));
        res.on('end', () => {
          let parsed;
          try {
            parsed = JSON.parse(resData);
          } catch {
            parsed = resData;
          }
          resolve({
            status: res.statusCode,
            data: parsed,
            cookies: res.headers['set-cookie'] || [],
          });
        });
      }
    );
    req.on('error', reject);
    if (postData) req.write(postData);
    req.end();
  });
};

const extractCookie = (setCookieArray) => {
  if (!setCookieArray || setCookieArray.length === 0) return null;
  const match = setCookieArray[0].match(/^([^;]+)/);
  return match ? match[1] : null;
};

async function runFinalVerification() {
  console.log('================================================================');
  console.log('🎯 FINAL AUTHENTICATION VERIFICATION SUITE');
  console.log('================================================================\n');

  let passed = 0;
  let failed = 0;
  const passedTests = [];
  const failedTests = [];

  const assert = (section, title, condition, details = '') => {
    if (condition) {
      console.log(`  ✅ [PASS] ${title}`);
      passed++;
      passedTests.push(`[${section}] ${title}`);
    } else {
      console.error(`  ❌ [FAIL] ${title} - ${details}`);
      failed++;
      failedTests.push(`[${section}] ${title} - ${details}`);
    }
  };

  await mongoose.connect(process.env.MONGODB_URI);

  // -------------------------------------------------------------
  // AREA 1: All Three Roles Login & Assignment
  // -------------------------------------------------------------
  console.log('🔹 AREA 1: All Three Roles Login & Role Assignment');
  const roles = [
    { email: 'faculty@college.edu', role: 'FACULTY' },
    { email: 'hod.cse@college.edu', role: 'HOD' },
    { email: 'principal@college.edu', role: 'PRINCIPAL' },
  ];

  for (const r of roles) {
    const res = await request('/api/auth/login', 'POST', {
      email: r.email,
      password: 'Password@123',
    });
    assert('Roles', `${r.role} login succeeds with HTTP 200`, res.status === 200, `Got ${res.status}`);
    assert('Roles', `${r.role} payload has correct role '${r.role}'`, res.data?.user?.role === r.role, JSON.stringify(res.data));
  }

  // Also check admin@college.edu resolves to PRINCIPAL (migrated account)
  const legacyAdminRes = await request('/api/auth/login', 'POST', {
    email: 'admin@college.edu',
    password: 'Password@123',
  });
  assert('Roles', "admin@college.edu logs in with role 'PRINCIPAL'", legacyAdminRes.status === 200 && legacyAdminRes.data?.user?.role === 'PRINCIPAL', JSON.stringify(legacyAdminRes.data));

  // -------------------------------------------------------------
  // AREA 2: Account Security
  // -------------------------------------------------------------
  console.log('\n🔹 AREA 2: Account Security');
  // 2.1 Incorrect password
  const badPass = await request('/api/auth/login', 'POST', {
    email: 'faculty@college.edu',
    password: 'WrongPassword#999',
  });
  assert('Security', 'Incorrect password rejected with 401', badPass.status === 401, `Got ${badPass.status}`);
  assert('Security', 'Safe error message does not leak user details', badPass.data?.message?.includes('Invalid'), badPass.data?.message);

  // Reset faculty failed attempts counter so it stays 0
  await request('/api/auth/login', 'POST', { email: 'faculty@college.edu', password: 'Password@123' });

  // 2.2 Non-existent email
  const nonUser = await request('/api/auth/login', 'POST', {
    email: 'nobody.exists@college.edu',
    password: 'Password@123',
  });
  assert('Security', 'Non-existent user rejected with 401', nonUser.status === 401, `Got ${nonUser.status}`);

  // 2.3 Inactive accounts cannot log in
  await User.updateOne({ email: 'faculty@college.edu' }, { $set: { isActive: false } });
  const inactiveLogin = await request('/api/auth/login', 'POST', {
    email: 'faculty@college.edu',
    password: 'Password@123',
  });
  assert('Security', 'Inactive account rejected with 403', inactiveLogin.status === 403, `Got ${inactiveLogin.status}`);
  await User.updateOne({ email: 'faculty@college.edu' }, { $set: { isActive: true } });

  // 2.4 Passwords stored as secure bcrypt hashes
  const facultyDoc = await User.findOne({ email: 'faculty@college.edu' }).select('+passwordHash');
  const isBcrypt = facultyDoc.passwordHash && /^\$2[abxy]\$\d{2}\$/.test(facultyDoc.passwordHash);
  assert('Security', 'Passwords stored as secure bcrypt hashes', isBcrypt, facultyDoc.passwordHash?.substring(0, 10));
  assert('Security', 'passwordHash is excluded from JSON serialization', facultyDoc.toJSON().passwordHash === undefined);

  // -------------------------------------------------------------
  // AREA 3: Principal Provisions Faculty Account & Lifecycle
  // -------------------------------------------------------------
  console.log('\n🔹 AREA 3: Principal Provisions Faculty Account & Lifecycle');
  // Log in as Principal
  const principalLogin = await request('/api/auth/login', 'POST', {
    email: 'principal@college.edu',
    password: 'Password@123',
  });
  const principalCookie = extractCookie(principalLogin.cookies);

  const testEmpId = `EMP-TEST-${Date.now().toString().slice(-4)}`;
  const testEmail = `testfaculty.${Date.now().toString().slice(-4)}@college.edu`;

  // 3.1 Principal creates faculty account
  const createRes = await request('/api/users', 'POST', {
    name: 'Dr. Automated Verification',
    employeeId: testEmpId,
    email: testEmail,
    department: 'Computer Science & Engineering',
    designation: 'Assistant Professor',
    role: 'FACULTY',
  }, principalCookie);

  assert('Registration', 'Principal creates faculty account successfully (201)', createRes.status === 201, `Got ${createRes.status}`);
  const tempPassword = createRes.data?.temporaryPassword;
  assert('Registration', 'Temporary password generated securely', Boolean(tempPassword) && tempPassword.length >= 8);

  // 3.2 ADMIN role creation strictly rejected with 400
  const adminRoleCreate = await request('/api/users', 'POST', {
    name: 'Disallowed Admin',
    employeeId: `EMP-ADMIN-${Date.now().toString().slice(-4)}`,
    email: `disallowed.${Date.now()}@college.edu`,
    department: 'Administration',
    designation: 'Officer',
    role: 'ADMIN',
  }, principalCookie);
  assert('Registration', 'Creating user with removed ADMIN role rejected with 400', adminRoleCreate.status === 400, `Got ${adminRoleCreate.status}`);

  // 3.3 Duplicate Employee ID rejected
  const dupEmp = await request('/api/users', 'POST', {
    name: 'Duplicate Emp User',
    employeeId: testEmpId,
    email: `other.${Date.now()}@college.edu`,
    department: 'CSE',
    designation: 'Professor',
  }, principalCookie);
  assert('Registration', 'Duplicate employee ID rejected with 400', dupEmp.status === 400, `Got ${dupEmp.status}`);

  // 3.4 Duplicate Email rejected
  const dupEmail = await request('/api/users', 'POST', {
    name: 'Duplicate Email User',
    employeeId: `EMP-DIFF-${Date.now().toString().slice(-4)}`,
    email: testEmail,
    department: 'CSE',
    designation: 'Professor',
  }, principalCookie);
  assert('Registration', 'Duplicate email rejected with 400', dupEmail.status === 400, `Got ${dupEmail.status}`);

  // 3.5 Faculty blocked from creating accounts (403)
  const facLogin = await request('/api/auth/login', 'POST', { email: 'faculty@college.edu', password: 'Password@123' });
  const facCookie = extractCookie(facLogin.cookies);
  const unauthCreate = await request('/api/users', 'POST', {
    name: 'Rogue Faculty',
    employeeId: 'EMP-ROGUE',
    email: 'rogue@college.edu',
    department: 'CSE',
    designation: 'Professor',
  }, facCookie);
  assert('Registration', 'Faculty blocked with 403', unauthCreate.status === 403, `Got ${unauthCreate.status}`);

  // 3.6 HOD blocked from creating accounts (403)
  const hodLogin = await request('/api/auth/login', 'POST', { email: 'hod.cse@college.edu', password: 'Password@123' });
  const hodCookie = extractCookie(hodLogin.cookies);
  const hodUnauthCreate = await request('/api/users', 'POST', {
    name: 'Rogue Faculty HOD',
    employeeId: 'EMP-ROGUE-HOD',
    email: 'roguehod@college.edu',
    department: 'CSE',
    designation: 'Professor',
  }, hodCookie);
  assert('Registration', 'HOD blocked with 403', hodUnauthCreate.status === 403, `Got ${hodUnauthCreate.status}`);

  // 3.5 First login forces password change
  const firstLoginRes = await request('/api/auth/login', 'POST', {
    email: testEmail,
    password: tempPassword,
  });
  assert('Registration', 'First login succeeds with 200', firstLoginRes.status === 200, `Got ${firstLoginRes.status}`);
  assert('Registration', 'mustChangePassword flag is true on first login', firstLoginRes.data?.mustChangePassword === true);
  const firstLoginCookie = extractCookie(firstLoginRes.cookies);

  // 3.6 Password change
  const permPassword = 'Permanent#Secret2026';
  const changeRes = await request('/api/auth/change-password', 'POST', {
    currentPassword: tempPassword,
    newPassword: permPassword,
    confirmPassword: permPassword,
  }, firstLoginCookie);
  assert('Registration', 'Password change succeeds with 200', changeRes.status === 200, `Got ${changeRes.status}`);
  assert('Registration', 'mustChangePassword becomes false after change', changeRes.data?.user?.mustChangePassword === false);

  // 3.7 Subsequent login with new password
  const newLoginRes = await request('/api/auth/login', 'POST', {
    email: testEmail,
    password: permPassword,
  });
  assert('Registration', 'Login with new permanent password succeeds', newLoginRes.status === 200, `Got ${newLoginRes.status}`);

  // -------------------------------------------------------------
  // AREA 4: Forgot Password, Real OTP & Password Reset
  // -------------------------------------------------------------
  console.log('\n🔹 AREA 4: Forgot Password, OTP Lifecycle & Reset');
  // Use real faculty Gmail account ifatenginkeri029@gmail.com
  const resetTargetEmail = 'ifatenginkeri029@gmail.com';

  // Check cooldown if needed
  const recentOtp = await OTPRecord.findOne({ email: resetTargetEmail }).sort({ lastSentAt: -1 });
  if (recentOtp && recentOtp.lastSentAt) {
    const elapsed = Date.now() - new Date(recentOtp.lastSentAt).getTime();
    if (elapsed < 60000) {
      const wait = 61000 - elapsed;
      console.log(`  ⏱️ Waiting ${Math.ceil(wait / 1000)}s for OTP cooldown...`);
      await new Promise((r) => setTimeout(r, wait));
    }
  }

  // 4.1 Dispatch OTP
  const forgotRes = await request('/api/auth/forgot-password', 'POST', { email: resetTargetEmail });
  assert('Forgot Password', 'Forgot-password API returns 200', forgotRes.status === 200, `Got ${forgotRes.status}`);

  // 4.2 Verify OTP in DB
  const otpDoc = await OTPRecord.findOne({ email: resetTargetEmail }).sort({ createdAt: -1 });
  assert('Forgot Password', 'OTPRecord created in MongoDB', Boolean(otpDoc && otpDoc.otpHash));
  assert('Forgot Password', 'OTP expires in 5 minutes', otpDoc && Math.abs(otpDoc.expiresAt - otpDoc.lastSentAt - 300000) < 5000);

  // 4.3 Invalid OTP rejected
  const badOtpRes = await request('/api/auth/verify-otp', 'POST', {
    email: resetTargetEmail,
    otp: '000000',
  });
  assert('Forgot Password', 'Invalid OTP rejected with 400', badOtpRes.status === 400, `Got ${badOtpRes.status}`);
  const postBadOtpDoc = await OTPRecord.findById(otpDoc._id);
  assert('Forgot Password', 'Attempts counter incremented on failure', postBadOtpDoc.attempts === 1);

  // 4.4 Set a known OTP in DB to test the full verify and reset flow without external race conditions
  const knownPlainOtp = '789456';
  const knownSalt = await bcrypt.genSalt(10);
  otpDoc.otpHash = await bcrypt.hash(knownPlainOtp, knownSalt);
  otpDoc.attempts = 0;
  await otpDoc.save();

  // 4.5 Verify valid OTP
  const verifyRes = await request('/api/auth/verify-otp', 'POST', {
    email: resetTargetEmail,
    otp: knownPlainOtp,
  });
  assert('Forgot Password', 'Valid OTP verified with 200', verifyRes.status === 200, `Got ${verifyRes.status}`);
  const resetToken = verifyRes.data?.resetToken;
  assert('Forgot Password', 'Reset authorization token issued', Boolean(resetToken));

  // 4.6 OTP cannot be reused
  const reuseOtp = await request('/api/auth/verify-otp', 'POST', {
    email: resetTargetEmail,
    otp: knownPlainOtp,
  });
  assert('Forgot Password', 'Reused OTP rejected with 400', reuseOtp.status === 400, `Got ${reuseOtp.status}`);

  // 4.7 Password Reset
  const freshlyResetPassword = 'BrandNew#Password2026';
  const resetRes = await request('/api/auth/reset-password', 'POST', {
    email: resetTargetEmail,
    resetToken,
    newPassword: freshlyResetPassword,
    confirmPassword: freshlyResetPassword,
  });
  assert('Forgot Password', 'Password reset succeeds with 200', resetRes.status === 200, `Got ${resetRes.status}`);

  // 4.8 Reset token cannot be reused
  const reuseResetToken = await request('/api/auth/reset-password', 'POST', {
    email: resetTargetEmail,
    resetToken,
    newPassword: 'AnotherPassword@123',
    confirmPassword: 'AnotherPassword@123',
  });
  assert('Forgot Password', 'Reset token cannot be reused (400)', reuseResetToken.status === 400, `Got ${reuseResetToken.status}`);

  // 4.9 Old password no longer works
  const oldLogin = await request('/api/auth/login', 'POST', {
    email: resetTargetEmail,
    password: 'Password@123',
  });
  assert('Forgot Password', 'Old password rejected after reset (401)', oldLogin.status === 401, `Got ${oldLogin.status}`);

  // 4.10 New reset password works
  const resetLogin = await request('/api/auth/login', 'POST', {
    email: resetTargetEmail,
    password: freshlyResetPassword,
  });
  assert('Forgot Password', 'New reset password succeeds with 200', resetLogin.status === 200, `Got ${resetLogin.status}`);

  // -------------------------------------------------------------
  // AREA 5: Session Security
  // -------------------------------------------------------------
  console.log('\n🔹 AREA 5: Session Security');
  const sessLogin = await request('/api/auth/login', 'POST', {
    email: 'admin@college.edu',
    password: 'Password@123',
  });
  const rawCookieHeader = sessLogin.cookies[0] || '';
  assert('Session', 'Cookie has HttpOnly flag', rawCookieHeader.includes('HttpOnly'));
  assert('Session', 'Cookie has SameSite flag', rawCookieHeader.includes('SameSite'));
  const sessCookie = extractCookie(sessLogin.cookies);

  // 5.1 Refresh session via /api/auth/me
  const meRes = await request('/api/auth/me', 'GET', null, sessCookie);
  assert('Session', '/api/auth/me returns 200 with valid session', meRes.status === 200, `Got ${meRes.status}`);
  assert('Session', '/api/auth/me contains authenticated user details', meRes.data?.user?.email === 'admin@college.edu');

  // 5.2 Protected API rejects requests without cookie
  const unauthMe = await request('/api/auth/me', 'GET', null, null);
  assert('Session', 'Protected API rejects unauthorized request with 401', unauthMe.status === 401, `Got ${unauthMe.status}`);

  // 5.3 Logout invalidates cookie
  const logoutRes = await request('/api/auth/logout', 'POST', {}, sessCookie);
  assert('Session', 'Logout returns 200', logoutRes.status === 200, `Got ${logoutRes.status}`);
  const postLogoutCookie = extractCookie(logoutRes.cookies);
  const postLogoutMe = await request('/api/auth/me', 'GET', null, postLogoutCookie);
  assert('Session', 'Session is dead after logout (401)', postLogoutMe.status === 401, `Got ${postLogoutMe.status}`);

  // -------------------------------------------------------------
  // AREA 6: Login Rate Limiter (No 15-Minute IP Lock)
  // -------------------------------------------------------------
  console.log('\n🔹 AREA 6: Login Rate Limiter Verification');
  // 6.1 12 repeated successful logins from same IP without lockout
  let multipleSuccess = 0;
  for (let i = 0; i < 12; i++) {
    const l = await request('/api/auth/login', 'POST', {
      email: 'principal@college.edu',
      password: 'Password@123',
    });
    if (l.status === 200) multipleSuccess++;
  }
  assert('Rate Limiter', '12 consecutive successful logins succeed without IP lockout', multipleSuccess === 12, `Got ${multipleSuccess}/12`);

  // 6.2 Per-account brute-force protection
  const bfEmail = 'bruteforce.test@college.edu';
  for (let i = 0; i < 5; i++) {
    await request('/api/auth/login', 'POST', { email: bfEmail, password: 'WrongPassword' });
  }
  const lockedAttempt = await request('/api/auth/login', 'POST', { email: bfEmail, password: 'WrongPassword' });
  assert('Rate Limiter', '5 consecutive failed attempts trigger account lockout (429)', lockedAttempt.status === 429, `Got ${lockedAttempt.status}`);

  // 6.3 Other accounts on same IP not blocked
  const otherAcc = await request('/api/auth/login', 'POST', {
    email: 'admin@college.edu',
    password: 'Password@123',
  });
  assert('Rate Limiter', 'Other accounts on same IP remain functional (200)', otherAcc.status === 200, `Got ${otherAcc.status}`);

  // -------------------------------------------------------------
  // AREA 7: Security Configuration Audit
  // -------------------------------------------------------------
  console.log('\n🔹 AREA 7: Security Configuration Audit');
  const emailServiceCode = fs.readFileSync(path.join(__dirname, '../services/email.service.js'), 'utf8');
  const dbConfigCode = fs.readFileSync(path.join(__dirname, '../config/db.js'), 'utf8');

  const hasInsecureSmtpTls = emailServiceCode.includes('rejectUnauthorized: false');
  const hasStrictSmtpTls = emailServiceCode.includes('rejectUnauthorized: true');
  assert('Security Config', 'SMTP strict TLS verification enabled (rejectUnauthorized: true)', hasStrictSmtpTls);
  assert('Security Config', 'No insecure TLS bypass in email service (no rejectUnauthorized: false)', !hasInsecureSmtpTls);

  const hasInsecureDbTls = dbConfigCode.includes('tlsAllowInvalidCertificates: true');
  assert('Security Config', 'No insecure TLS bypass in MongoDB config (no tlsAllowInvalidCertificates: true)', !hasInsecureDbTls);

  // Clean up temporary test accounts created during this run
  await User.deleteMany({ email: { $in: [testEmail, 'rogue@college.edu'] } });
  await User.updateOne({ email: resetTargetEmail }, { $set: { passwordHash: await bcrypt.hash('Password@123', 10) } });

  console.log('\n================================================================');
  console.log(`📊 FINAL RESULT: ${passed} passed, ${failed} failed (Total: ${passed + failed})`);
  console.log('================================================================\n');

  await mongoose.disconnect();

  if (failed === 0) {
    process.exit(0);
  } else {
    process.exit(1);
  }
}

runFinalVerification().catch(async (err) => {
  console.error('\n❌ Final verification error:', err);
  await mongoose.disconnect();
  process.exit(1);
});
