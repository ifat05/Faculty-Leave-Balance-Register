const http = require('http');

const request = (path, method = 'GET', body = null, cookie = null) => {
  return new Promise((resolve, reject) => {
    const postData = body ? JSON.stringify(body) : null;
    const headers = { 'Content-Type': 'application/json' };
    if (postData) headers['Content-Length'] = Buffer.byteLength(postData);
    if (cookie) headers['Cookie'] = cookie;

    const req = http.request(
      {
        hostname: 'localhost',
        port: 5000,
        path,
        method,
        headers,
      },
      (res) => {
        let data = '';
        res.on('data', (c) => (data += c));
        res.on('end', () => {
          let parsed;
          try {
            parsed = JSON.parse(data);
          } catch {
            parsed = data;
          }
          resolve({ status: res.statusCode, data: parsed });
        });
      }
    );
    req.on('error', reject);
    if (postData) req.write(postData);
    req.end();
  });
};

async function runRateLimiterTests() {
  console.log('\n==========================================================');
  console.log('🧪 Testing Removal of 15-Minute IP Lockout & Account Limiter');
  console.log('==========================================================\n');

  let passed = 0;
  let total = 0;

  const assert = (title, condition, details = '') => {
    total++;
    if (condition) {
      console.log(`✅ [PASS] ${title}`);
      passed++;
    } else {
      console.error(`❌ [FAIL] ${title} - ${details}`);
    }
  };

  // Test 1: Verify all 4 roles can log in normally multiple times without IP lockout
  console.log('--- Test 1: Normal Logins for All 4 Roles (16+ attempts from same IP) ---');
  const accounts = [
    { email: 'faculty@college.edu', role: 'FACULTY' },
    { email: 'admin@college.edu', role: 'PRINCIPAL' },
    { email: 'hod.cse@college.edu', role: 'HOD' },
    { email: 'principal@college.edu', role: 'PRINCIPAL' },
  ];

  // Perform 4 rounds of logins (16 logins total from the same IP)
  let successfulLogins = 0;
  for (let round = 1; round <= 4; round++) {
    for (const acc of accounts) {
      const res = await request('/api/auth/login', 'POST', {
        email: acc.email,
        password: 'Password@123',
      });
      if (res.status === 200 && res.data?.user?.role === acc.role) {
        successfulLogins++;
      } else {
        console.error(`Failed at round ${round} for ${acc.email}:`, res.status, res.data);
      }
    }
  }

  assert(
    '16 consecutive successful logins across 4 roles succeeded without IP lockout',
    successfulLogins === 16,
    `Only ${successfulLogins}/16 passed`
  );

  // Test 2: Successful logins do NOT increase failed login counter
  console.log('\n--- Test 2: Successful Logins Do Not Accumulate Failed Counter ---');
  const facCheck = await request('/api/auth/login', 'POST', {
    email: 'faculty@college.edu',
    password: 'Password@123',
  });
  assert(
    '17th login for faculty succeeded with 200 (counter is 0)',
    facCheck.status === 200,
    `Got ${facCheck.status}`
  );

  // Test 3: Account-based failed attempts and lockout
  console.log('\n--- Test 3: Per-Account Failed Attempts & Lockout ---');
  const testAccount = 'lockout.test@college.edu';

  // 4 failed attempts should return 401
  let failed401Count = 0;
  for (let i = 1; i <= 4; i++) {
    const res = await request('/api/auth/login', 'POST', {
      email: testAccount,
      password: 'WrongPassword#999',
    });
    if (res.status === 401) failed401Count++;
  }
  assert('First 4 failed attempts return HTTP 401', failed401Count === 4, `Got ${failed401Count}`);

  // 5th failed attempt triggers account lockout
  const fifthAttempt = await request('/api/auth/login', 'POST', {
    email: testAccount,
    password: 'WrongPassword#999',
  });
  assert('5th failed attempt is recorded', fifthAttempt.status === 401, `Got ${fifthAttempt.status}`);

  // 6th attempt should be blocked by accountLoginLimiter with HTTP 429
  const lockedAttempt = await request('/api/auth/login', 'POST', {
    email: testAccount,
    password: 'WrongPassword#999',
  });
  assert(
    'Account is temporarily locked out with HTTP 429',
    lockedAttempt.status === 429,
    `Got status ${lockedAttempt.status}`
  );
  assert(
    'Lockout message mentions account and cooldown time',
    lockedAttempt.data?.message?.includes('failed login attempts for this account'),
    lockedAttempt.data?.message
  );

  // Test 4: Other accounts on the same IP are NOT blocked!
  console.log('\n--- Test 4: Other Accounts on Same IP Are NOT Blocked ---');
  const otherLogin = await request('/api/auth/login', 'POST', {
    email: 'admin@college.edu',
    password: 'Password@123',
  });
  assert(
    'Admin login on same IP succeeds with 200 while lockout.test is in cooldown',
    otherLogin.status === 200,
    `Got status ${otherLogin.status}: ${JSON.stringify(otherLogin.data)}`
  );

  const hodLogin = await request('/api/auth/login', 'POST', {
    email: 'hod.cse@college.edu',
    password: 'Password@123',
  });
  assert(
    'HOD login on same IP succeeds with 200 while lockout.test is in cooldown',
    hodLogin.status === 200,
    `Got status ${hodLogin.status}`
  );

  // Test 5: Counter resets upon successful login (tested via HTTP on live server)
  console.log('\n--- Test 5: Counter Resets Upon Successful Login ---');
  const resetTestAccount = 'principal@college.edu';

  // 1. Submit 2 failed logins
  await request('/api/auth/login', 'POST', { email: resetTestAccount, password: 'WrongPassword' });
  await request('/api/auth/login', 'POST', { email: resetTestAccount, password: 'WrongPassword' });

  // 2. Submit correct password -> succeeds and resets counter to 0
  const successLogin = await request('/api/auth/login', 'POST', {
    email: resetTestAccount,
    password: 'Password@123',
  });
  assert('Login with correct password succeeds', successLogin.status === 200, `Got ${successLogin.status}`);

  // 3. Submit 4 more failed logins: if counter was not reset, 2 + 3 = 5 would have locked out on attempt 3.
  // Because counter was reset to 0, all 4 return 401 (not 429).
  let postReset401Count = 0;
  for (let i = 1; i <= 4; i++) {
    const res = await request('/api/auth/login', 'POST', {
      email: resetTestAccount,
      password: 'WrongPassword',
    });
    if (res.status === 401) postReset401Count++;
  }
  assert(
    'Counter was successfully reset to 0 (4 new failures returned 401 without premature lockout)',
    postReset401Count === 4,
    `Only ${postReset401Count}/4 returned 401`
  );

  // 4. Final successful login to leave principal counter at 0
  await request('/api/auth/login', 'POST', {
    email: resetTestAccount,
    password: 'Password@123',
  });

  // Test 6: Forgot-password OTP rate limiter is unaffected
  console.log('\n--- Test 6: Forgot-Password & OTP Protection Unaffected ---');
  const { forgotPasswordLimiter, otpVerifyLimiter } = require('../middleware/rateLimiter');
  assert('forgotPasswordLimiter is preserved', typeof forgotPasswordLimiter === 'function');
  assert('otpVerifyLimiter is preserved', typeof otpVerifyLimiter === 'function');

  console.log('\n==========================================================');
  console.log(`📊 Test Summary: ${passed} / ${total} tests passed!`);
  console.log('==========================================================\n');

  if (passed === total) {
    process.exit(0);
  } else {
    process.exit(1);
  }
}

runRateLimiterTests().catch((err) => {
  console.error('Test execution error:', err);
  process.exit(1);
});
