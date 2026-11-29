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

async function testPhase3Api() {
  console.log('\n======================================================');
  console.log('🧪 Testing Phase 3 Backend Endpoints & Role Boundaries');
  console.log('======================================================\n');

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

  // 1. Log in as Principal
  const princLogin = await request('/api/auth/login', 'POST', {
    email: 'principal@college.edu',
    password: 'Password@123',
  });
  const princCookie = extractCookie(princLogin.cookies);
  assert('Principal login successful', princLogin.status === 200);

  // 2. Log in as HOD
  const hodLogin = await request('/api/auth/login', 'POST', {
    email: 'hod.cse@college.edu',
    password: 'Password@123',
  });
  const hodCookie = extractCookie(hodLogin.cookies);
  assert('HOD login successful', hodLogin.status === 200);

  // 3. Log in as Faculty
  const facLogin = await request('/api/auth/login', 'POST', {
    email: 'faculty@college.edu',
    password: 'Password@123',
  });
  const facCookie = extractCookie(facLogin.cookies);
  assert('Faculty login successful', facLogin.status === 200);

  // --- PART A: Faculty Directory & Profile APIs ---
  console.log('\n--- Part A: Faculty Management & Directory Boundaries ---');

  // Principal views faculty directory
  const princUsers = await request('/api/users', 'GET', null, princCookie);
  assert('Principal can view faculty directory', princUsers.status === 200);
  const princOnlyFaculty = princUsers.data?.users?.every((u) => u.role === 'FACULTY');
  assert('Principal directory strictly returns role: FACULTY only (no HOD or Principal)', princOnlyFaculty);

  // HOD views faculty directory (restricted to departmental faculty)
  const hodUsers = await request('/api/users', 'GET', null, hodCookie);
  assert('HOD can view departmental directory', hodUsers.status === 200);
  const hodOnlyFaculty = hodUsers.data?.users?.every((u) => u.role === 'FACULTY');
  assert('HOD directory strictly returns role: FACULTY only', hodOnlyFaculty);
  const allDeptMatch = hodUsers.data?.users?.every((u) => u.department === 'Computer Science & Engineering');
  assert('HOD only sees faculty in their department (CSE)', allDeptMatch);

  // Faculty blocked from directory
  const facDirBlocked = await request('/api/users', 'GET', null, facCookie);
  assert('Faculty blocked from viewing directory (403)', facDirBlocked.status === 403);

  // Principal edits faculty details
  const targetFaculty = princUsers.data?.users?.find((u) => u.email === 'faculty@college.edu');
  assert('Target faculty exists in directory', !!targetFaculty);

  if (targetFaculty) {
    const editRes = await request(`/api/users/${targetFaculty._id}`, 'PUT', {
      mobileNumber: '+91 99887 76655',
    }, princCookie);
    assert('Principal can edit faculty mobileNumber', editRes.status === 200 && editRes.data?.user?.mobileNumber === '+91 99887 76655');

    // HOD blocked from editing faculty details
    const hodEditBlocked = await request(`/api/users/${targetFaculty._id}`, 'PUT', {
      name: 'Unauthorized Change',
    }, hodCookie);
    assert('HOD blocked from editing faculty details (403)', hodEditBlocked.status === 403);

    // Principal toggles active/inactive
    const toggleRes = await request(`/api/users/${targetFaculty._id}/status`, 'PATCH', {
      isActive: true,
    }, princCookie);
    assert('Principal can toggle account status', toggleRes.status === 200 && toggleRes.data?.isActive === true);
  }

  // --- PART B: Leave Policy APIs ---
  console.log('\n--- Part B: Leave Policy APIs & Cutoff Enforcement ---');

  // Authenticated user can view policy
  const policyRes = await request('/api/leave-policy', 'GET', null, facCookie);
  assert('Faculty can view leave policy endpoint', policyRes.status === 200);

  // Test policy creation validation: Reject missing policyEstablishedAt for dynamic unconfigured year
  const unconfiguredYear = 2100 + Math.floor(Math.random() * 500);
  const missingCutoff = await request('/api/leave-policy', 'PUT', {
    year: unconfiguredYear,
    annualEntitlement: 14,
  }, princCookie);
  assert('Reject initial policy configuration if policyEstablishedAt is missing (400)', missingCutoff.status === 400);

  // Valid policy configuration with policyEstablishedAt
  const validCutoff = await request('/api/leave-policy', 'PUT', {
    year: unconfiguredYear,
    annualEntitlement: 14,
    policyEstablishedAt: `${unconfiguredYear}-01-20`,
    policyNotes: `Test ${unconfiguredYear} Policy`,
  }, princCookie);
  assert('Principal can configure policy with valid policyEstablishedAt', validCutoff.status === 200);

  // Ensure current year (2026) has policy configured with cutoff
  const currentYear = new Date().getFullYear();
  await request('/api/leave-policy', 'PUT', {
    year: currentYear,
    annualEntitlement: 13,
    policyEstablishedAt: `${currentYear}-01-25`,
    policyNotes: 'Common annual paid leave policy',
  }, princCookie);

  // Non-principal blocked from updating policy
  const unauthPolicy = await request('/api/leave-policy', 'PUT', { annualEntitlement: 20 }, facCookie);
  assert('Faculty blocked from updating policy (403)', unauthPolicy.status === 403);

  // --- PART C: Annual Balance Initialization & Balances Grid ---
  console.log('\n--- Part C: Annual Balance Initialization & Grid Scoping ---');

  // Principal triggers annual initialization
  const initRes = await request('/api/leave-balances/annual-initialize', 'POST', { year: currentYear }, princCookie);
  assert('Principal can run annual balance initialization', initRes.status === 200 && initRes.data?.success === true);

  // Principal views all faculty balances
  const allBalances = await request('/api/leave-balances', 'GET', null, princCookie);
  assert('Principal can view all faculty balances', allBalances.status === 200 && allBalances.data?.balances?.length > 0);
  const allBalancesFacultyOnly = allBalances.data?.balances?.every((b) => b.user?.role === 'FACULTY');
  assert('Leave balances grid strictly returns role: FACULTY only', allBalancesFacultyOnly);

  // HOD views departmental faculty balances
  const hodBalances = await request('/api/leave-balances/department', 'GET', null, hodCookie);
  assert('HOD can view departmental balances', hodBalances.status === 200);
  const allHodBalancesDept = hodBalances.data?.balances?.every((b) => b.user?.department === 'Computer Science & Engineering');
  assert('HOD only sees balances for their department', allHodBalancesDept);

  // HOD blocked from college-wide balances endpoint
  const hodBlockedFromAll = await request('/api/leave-balances', 'GET', null, hodCookie);
  assert('HOD blocked from college-wide balances endpoint (403)', hodBlockedFromAll.status === 403);

  // Faculty views own balance
  const myBalance = await request('/api/leave-balances/my-balance', 'GET', null, facCookie);
  assert('Faculty can view their own leave balance', myBalance.status === 200 && myBalance.data?.configured === true);

  console.log(`\n======================================================`);
  console.log(`Summary: ${passed}/${total} Phase 3 API tests passed!`);
  console.log(`======================================================\n`);
  process.exit(passed === total ? 0 : 1);
}

testPhase3Api();
