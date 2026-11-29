const User = require('../models/User');
const { authorize } = require('../middleware/auth');
const userController = require('../controllers/user.controller');

function runVerification() {
  console.log('\n======================================================');
  console.log('🧪 Focused Role Architecture & Authorization Tests');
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

  // 1. User Schema Role Enum Tests
  console.log('--- 1. User Schema Role Validation ---');
  const allowedRoles = ['FACULTY', 'HOD', 'PRINCIPAL'];
  for (const role of allowedRoles) {
    const user = new User({
      name: 'Test User',
      employeeId: `TEST-${role}`,
      email: `${role.toLowerCase()}@test.edu`,
      passwordHash: 'hash',
      role,
      department: 'CSE',
      designation: 'Staff',
    });
    const err = user.validateSync();
    assert(`Schema accepts role '${role}'`, !err?.errors?.role, err?.errors?.role?.message);
  }

  // Schema MUST reject role 'ADMIN'
  const adminUser = new User({
    name: 'Admin User',
    employeeId: 'TEST-ADMIN',
    email: 'admin@test.edu',
    passwordHash: 'hash',
    role: 'ADMIN',
    department: 'Admin',
    designation: 'Admin',
  });
  const adminErr = adminUser.validateSync();
  assert("Schema strictly rejects role 'ADMIN'", Boolean(adminErr?.errors?.role), `Got: ${adminErr?.errors?.role?.message}`);

  // 2. Authorization Middleware Tests
  console.log('\n--- 2. Route Authorization Middleware (Principal-Only) ---');
  const principalAuth = authorize('PRINCIPAL');

  // Principal allowed
  let principalNextCalled = false;
  const mockReqPrincipal = { user: { role: 'PRINCIPAL' } };
  const mockRes = {
    status: function (code) {
      this.statusCode = code;
      return this;
    },
    json: function (payload) {
      this.body = payload;
      return this;
    },
  };
  principalAuth(mockReqPrincipal, mockRes, () => {
    principalNextCalled = true;
  });
  assert('Principal passes authorize("PRINCIPAL") guard', principalNextCalled === true);

  // Faculty blocked (403)
  let facultyNextCalled = false;
  const resFaculty = { ...mockRes };
  const mockReqFaculty = { user: { role: 'FACULTY' } };
  principalAuth(mockReqFaculty, resFaculty, () => {
    facultyNextCalled = true;
  });
  assert('Faculty blocked with 403 Forbidden', resFaculty.statusCode === 403 && !facultyNextCalled);

  // HOD blocked (403)
  let hodNextCalled = false;
  const resHod = { ...mockRes };
  const mockReqHod = { user: { role: 'HOD' } };
  principalAuth(mockReqHod, resHod, () => {
    hodNextCalled = true;
  });
  assert('HOD blocked with 403 Forbidden', resHod.statusCode === 403 && !hodNextCalled);

  // Deprecated ADMIN blocked (403)
  let adminNextCalled = false;
  const resAdmin = { ...mockRes };
  const mockReqAdmin = { user: { role: 'ADMIN' } };
  principalAuth(mockReqAdmin, resAdmin, () => {
    adminNextCalled = true;
  });
  assert('Legacy ADMIN role blocked with 403 Forbidden', resAdmin.statusCode === 403 && !adminNextCalled);

  // 3. User Controller Allowed Roles Validation
  console.log('\n--- 3. User Controller Account Provisioning Validation ---');
  let createAdminResStatus = null;
  let createAdminResBody = null;
  const reqCreateAdmin = {
    body: {
      name: 'Rogue Admin',
      employeeId: 'EMP-ROGUE',
      email: 'rogue@college.edu',
      department: 'Admin',
      designation: 'Officer',
      role: 'ADMIN',
    },
  };
  const resCreateAdmin = {
    status: function (c) {
      createAdminResStatus = c;
      return this;
    },
    json: function (b) {
      createAdminResBody = b;
      return this;
    },
  };

  userController.createUser(reqCreateAdmin, resCreateAdmin);
  assert(
    'User controller rejects creation with role "ADMIN" with 400',
    createAdminResStatus === 400 && createAdminResBody?.message?.includes('Invalid role'),
    JSON.stringify(createAdminResBody)
  );

  console.log(`\n======================================================`);
  console.log(`Summary: ${passed}/${total} checks passed successfully.`);
  console.log(`======================================================\n`);
  process.exit(passed === total ? 0 : 1);
}

runVerification();
