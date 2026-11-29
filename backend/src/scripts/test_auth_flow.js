const http = require('http');

const request = (path, method = 'GET', body = null, cookie = null) => {
  return new Promise((resolve, reject) => {
    const postData = body ? JSON.stringify(body) : null;
    const headers = {
      'Content-Type': 'application/json',
    };
    if (postData) {
      headers['Content-Length'] = Buffer.byteLength(postData);
    }
    if (cookie) {
      headers['Cookie'] = cookie;
    }

    const options = {
      hostname: 'localhost',
      port: 5000,
      path,
      method,
      headers,
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        let parsed = null;
        try {
          parsed = JSON.parse(data);
        } catch (e) {
          parsed = data;
        }
        resolve({
          statusCode: res.statusCode,
          headers: res.headers,
          data: parsed,
          cookies: res.headers['set-cookie'] || [],
        });
      });
    });

    req.on('error', (err) => reject(err));
    if (postData) req.write(postData);
    req.end();
  });
};

const extractCookie = (setCookieArray) => {
  if (!setCookieArray || setCookieArray.length === 0) return null;
  // Extract name=value from the first Set-Cookie
  const match = setCookieArray[0].match(/^([^;]+)/);
  return match ? match[1] : null;
};

async function runTests() {
  console.log('\n=============================================');
  console.log('🧪 Starting Full Phase 2 Authentication Tests');
  console.log('=============================================\n');

  let passed = 0;
  let total = 0;

  const assert = (name, condition, details = '') => {
    total++;
    if (condition) {
      console.log(`✅ [PASS] ${name}`);
      passed++;
    } else {
      console.error(`❌ [FAIL] ${name} - ${details}`);
    }
  };

  // 1. Faculty Login
  console.log('--- Test 1: Faculty Login ---');
  const facLogin = await request('/api/auth/login', 'POST', {
    email: 'faculty@college.edu',
    password: 'Password@123',
  });
  assert('Faculty login returns status 200', facLogin.statusCode === 200, `Got ${facLogin.statusCode}`);
  assert('Faculty user returned with FACULTY role', facLogin.data?.user?.role === 'FACULTY', JSON.stringify(facLogin.data));
  const facultyCookie = extractCookie(facLogin.cookies);
  assert('HTTP-only cookie was issued', Boolean(facultyCookie) && facultyCookie.startsWith('flr_token='), `Cookie: ${facultyCookie}`);

  // 2. Session Persistence (/api/auth/me)
  console.log('\n--- Test 2: Session Persistence (/api/auth/me) ---');
  const sessionCheck = await request('/api/auth/me', 'GET', null, facultyCookie);
  assert('/api/auth/me returns status 200 with cookie', sessionCheck.statusCode === 200, `Got ${sessionCheck.statusCode}`);
  assert('/api/auth/me returns correct user data', sessionCheck.data?.user?.email === 'faculty@college.edu', JSON.stringify(sessionCheck.data));

  // 3. Logout Flow
  console.log('\n--- Test 3: Logout Flow ---');
  const logoutRes = await request('/api/auth/logout', 'POST', {}, facultyCookie);
  assert('Logout returns status 200', logoutRes.statusCode === 200, `Got ${logoutRes.statusCode}`);
  const clearedCookie = extractCookie(logoutRes.cookies);
  // Verify /api/auth/me fails after logout
  const postLogoutMe = await request('/api/auth/me', 'GET', null, clearedCookie);
  assert('/api/auth/me rejects after cookie is cleared', postLogoutMe.statusCode === 401, `Got ${postLogoutMe.statusCode}`);

  // 4. Principal Login
  console.log('\n--- Test 4: Principal Login ---');
  const princLogin = await request('/api/auth/login', 'POST', {
    email: 'principal@college.edu',
    password: 'Password@123',
  });
  assert('Principal login returns status 200', princLogin.statusCode === 200, `Got ${princLogin.statusCode}`);
  assert('Principal user returned with PRINCIPAL role', princLogin.data?.user?.role === 'PRINCIPAL', JSON.stringify(princLogin.data));

  // 5. HOD Login
  console.log('\n--- Test 5: HOD Login ---');
  const hodLogin = await request('/api/auth/login', 'POST', {
    email: 'hod.cse@college.edu',
    password: 'Password@123',
  });
  assert('HOD login returns status 200', hodLogin.statusCode === 200, `Got ${hodLogin.statusCode}`);
  assert('HOD user returned with HOD role', hodLogin.data?.user?.role === 'HOD', JSON.stringify(hodLogin.data));

  // 6. Migrated Admin Account (admin@college.edu now has PRINCIPAL role)
  console.log('\n--- Test 6: Migrated Admin Account (Role is PRINCIPAL) ---');
  const adminLogin = await request('/api/auth/login', 'POST', {
    email: 'admin@college.edu',
    password: 'Password@123',
  });
  assert('Legacy admin account returns status 200', adminLogin.statusCode === 200, `Got ${adminLogin.statusCode}`);
  assert('Legacy admin user has PRINCIPAL role', adminLogin.data?.user?.role === 'PRINCIPAL', JSON.stringify(adminLogin.data));

  // 7. Incorrect Password Rejection
  console.log('\n--- Test 7: Incorrect Password Rejection ---');
  const wrongPassLogin = await request('/api/auth/login', 'POST', {
    email: 'faculty@college.edu',
    password: 'IncorrectPassword#999',
  });
  assert('Wrong password returns 401', wrongPassLogin.statusCode === 401, `Got ${wrongPassLogin.statusCode}`);
  assert('Error message is safe and informative', wrongPassLogin.data?.message === 'Invalid institutional email or password.', JSON.stringify(wrongPassLogin.data));

  // 8. Non-existent User Rejection
  console.log('\n--- Test 8: Non-existent User Rejection ---');
  const nonExistentLogin = await request('/api/auth/login', 'POST', {
    email: 'nonexistent@college.edu',
    password: 'Password@123',
  });
  assert('Non-existent user returns 401', nonExistentLogin.statusCode === 401, `Got ${nonExistentLogin.statusCode}`);
  assert('Error message does not leak user existence', nonExistentLogin.data?.message === 'Invalid institutional email or password.', JSON.stringify(nonExistentLogin.data));

  // 9. First-Login Password Change Flow
  console.log('\n--- Test 9: First-Login Password Change Flow ---');
  const newFacLogin = await request('/api/auth/login', 'POST', {
    email: 'newfaculty@college.edu',
    password: 'Temp#Password123',
  });
  assert('First-login returns status 200', newFacLogin.statusCode === 200, `Got ${newFacLogin.statusCode}`);
  assert('mustChangePassword is true', newFacLogin.data?.mustChangePassword === true, JSON.stringify(newFacLogin.data));
  const newFacCookie = extractCookie(newFacLogin.cookies);

  // Attempt password change
  const changePassRes = await request('/api/auth/change-password', 'POST', {
    currentPassword: 'Temp#Password123',
    newPassword: 'Permanent#Pass2026',
    confirmPassword: 'Permanent#Pass2026',
  }, newFacCookie);
  assert('Password change returns status 200', changePassRes.statusCode === 200, `Got ${changePassRes.statusCode}`);
  assert('mustChangePassword becomes false', changePassRes.data?.user?.mustChangePassword === false, JSON.stringify(changePassRes.data));

  // Verify login with new password works
  const reloginRes = await request('/api/auth/login', 'POST', {
    email: 'newfaculty@college.edu',
    password: 'Permanent#Pass2026',
  });
  assert('Login with new permanent password succeeds', reloginRes.statusCode === 200, `Got ${reloginRes.statusCode}`);

  // Re-seed database to restore pristine demo state
  console.log('\n--- Restoring pristine seed state ---');
  const { execSync } = require('child_process');
  execSync('node src/scripts/seed.js', { cwd: __dirname + '/../..' });
  console.log('✅ Re-seeded demo accounts to pristine state');

  console.log('\n=============================================');
  console.log(`📊 Test Summary: ${passed} / ${total} tests passed!`);
  console.log('=============================================\n');

  if (passed === total) {
    process.exit(0);
  } else {
    process.exit(1);
  }
}

runTests().catch((err) => {
  console.error('Test execution error:', err);
  process.exit(1);
});
