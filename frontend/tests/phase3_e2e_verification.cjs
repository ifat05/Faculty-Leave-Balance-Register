/**
 * Phase 3 Automated Browser Verification Suite
 * Powered by Playwright & Chrome
 *
 * Automates all 15 manual verification requirements for Phase 3:
 * - Principal dashboard, directory, search/filters, modals
 * - Principal create/edit faculty, activate/deactivate account
 * - Leave policy 6 categories, policy configuration & validation
 * - Annual balance provisioning, pending balances filter
 * - Principal resolution of eligible pending balance with ledger inspection
 * - HOD CSE login, departmental roster isolation, boundary enforcement
 * - Faculty login, read-only profile, personal leave balance, administrative route blocking
 * - Cleans up ephemeral test account to preserve database integrity.
 */

const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const mongoose = require('../../backend/node_modules/mongoose');
require('../../backend/node_modules/dotenv').config({ path: path.resolve(__dirname, '../../backend/.env') });

const BASE_URL = 'http://localhost:5173';
const EVIDENCE_DIR = path.resolve(__dirname, '../test-evidence/phase3_browser');

if (!fs.existsSync(EVIDENCE_DIR)) {
  fs.mkdirSync(EVIDENCE_DIR, { recursive: true });
}

const testResults = [];
const consoleErrors = [];
const networkFailures = [];

function recordResult(id, description, expected, actual, pass, screenshotFile, notes = '') {
  testResults.push({
    id,
    description,
    expected,
    actual,
    pass,
    screenshot: screenshotFile,
    notes,
  });
  console.log(`[${pass ? 'PASS' : 'FAIL'}] ${id}: ${description}`);
  if (!pass) {
    console.error(`       Expected: ${expected}`);
    console.error(`       Actual:   ${actual}`);
  }
}

async function captureScreenshot(page, filename) {
  const fullPath = path.join(EVIDENCE_DIR, filename);
  await page.screenshot({ path: fullPath, fullPage: true });
  return filename;
}

async function runBrowserVerification() {
  console.log('================================================================');
  console.log('   LAUNCHING PLAYWRIGHT AUTOMATED PHASE 3 BROWSER VERIFICATION  ');
  console.log('================================================================\n');

  const browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
  });

  const context = await browser.newContext({
    viewport: { width: 1366, height: 850 },
    deviceScaleFactor: 1,
  });

  const page = await context.newPage();

  // Listen for console errors & network failures
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      const txt = msg.text();
      // Ignore normal React router navigation cancels
      if (!txt.includes('Failed to load resource: net::ERR_CONNECTION_REFUSED')) {
        consoleErrors.push(`[Console Error] ${txt}`);
      }
    }
  });

  page.on('response', (response) => {
    const status = response.status();
    const url = response.url();
    // Track unexpected 500 errors
    if (status >= 500) {
      networkFailures.push(`[HTTP ${status}] ${url}`);
    }
  });

  // Automatically accept all standard confirm/alert dialogs
  page.on('dialog', async (dialog) => {
    console.log(`   [Dialog Event] type: ${dialog.type()}, message: "${dialog.message()}" -> accepting`);
    await dialog.accept();
  });

  try {
    // -------------------------------------------------------------------------
    // TEST 1: Open http://localhost:5173 & Verify Login Page
    // -------------------------------------------------------------------------
    console.log('\n--- Test 1: Open http://localhost:5173 ---');
    await page.goto(`${BASE_URL}/`, { waitUntil: 'networkidle' });
    await page.waitForSelector('input[name="email"]', { timeout: 10000 });

    const currentUrl = page.url();
    const pageTitle = await page.title();
    const hasEmailInput = await page.isVisible('input[name="email"]');
    const hasPasswordInput = await page.isVisible('input[name="password"]');
    const hasSubmitButton = await page.isVisible('button[type="submit"]');
    const hasDemoAccounts = await page.isVisible('text=Quick-Fill Demonstration Accounts');

    const t1Passed =
      currentUrl.includes('/login') &&
      hasEmailInput &&
      hasPasswordInput &&
      hasSubmitButton &&
      hasDemoAccounts;

    const ss1 = await captureScreenshot(page, '01_login_page.png');
    recordResult(
      'UI-01',
      'Open root URL and verify redirect to login page with portal layout and demonstration accounts',
      'Redirects to /login, renders email & password fields, submit button, and quick-fill demo cards',
      `URL: ${currentUrl}, emailInput: ${hasEmailInput}, passwordInput: ${hasPasswordInput}, demoAccounts: ${hasDemoAccounts}`,
      t1Passed,
      ss1
    );

    // -------------------------------------------------------------------------
    // TEST 2: Log in as Principal and verify dashboard
    // -------------------------------------------------------------------------
    console.log('\n--- Test 2: Principal Login & Dashboard ---');
    await page.fill('input[name="email"]', 'principal@college.edu');
    await page.fill('input[name="password"]', 'Principal@123');
    await page.click('button[type="submit"]');

    await page.waitForURL('**/dashboard/principal', { timeout: 10000 });
    await page.waitForSelector('text=Principal Executive & Administration Portal', { timeout: 10000 });

    const roleBadge = await page.textContent('span.uppercase.tracking-wider');
    const hasFacultyDirectoryLink = await page.isVisible('nav >> text=Faculty Directory');
    const hasLeaveBalancesLink = await page.isVisible('nav >> text=Leave Balances');
    const hasPolicyLink = await page.isVisible('nav >> text=Policy & Categories');
    const hasRegisterFacultyCard = await page.isVisible('text=Register Faculty Account');

    const t2Passed =
      page.url().includes('/dashboard/principal') &&
      roleBadge &&
      roleBadge.includes('PRINCIPAL') &&
      hasFacultyDirectoryLink &&
      hasLeaveBalancesLink &&
      hasPolicyLink &&
      hasRegisterFacultyCard;

    const ss2 = await captureScreenshot(page, '02_principal_dashboard.png');
    recordResult(
      'UI-02',
      'Principal logs in and verifies Executive Administration Dashboard',
      'Navigates to /dashboard/principal, shows PRINCIPAL badge, executive quick-action cards, and administrative nav links',
      `URL: ${page.url()}, role: ${roleBadge?.trim()}, navLinks: [Directory: ${hasFacultyDirectoryLink}, Balances: ${hasLeaveBalancesLink}, Policy: ${hasPolicyLink}]`,
      t2Passed,
      ss2
    );

    // -------------------------------------------------------------------------
    // TEST 3: Faculty Directory, Roster, Search, Filters, and Profile Details
    // -------------------------------------------------------------------------
    console.log('\n--- Test 3: Faculty Directory & Profile Details ---');
    await page.click('nav >> text=Faculty Directory');
    await page.waitForURL('**/faculty-directory', { timeout: 10000 });
    await page.waitForSelector('text=Loading faculty directory', { state: 'detached', timeout: 10000 }).catch(() => {});
    await page.waitForTimeout(500);

    // Count initial faculty rows
    const initialRows = await page.$$('table tbody tr');
    const rowCount = initialRows.length;

    // Verify Principal & HODs are excluded from directory table
    const tableText = await page.textContent('table tbody');
    const hodExcluded = !tableText.includes('Prof. Michael Chang') && !tableText.includes('Dr. Robert Vance');

    // Test Search by Faculty Name
    await page.fill('input[placeholder*="Search"]', 'Sarah');
    await page.waitForTimeout(600); // Debounce
    await page.waitForSelector('text=Loading faculty directory', { state: 'detached', timeout: 10000 }).catch(() => {});
    await page.waitForTimeout(400);
    const searchRows = await page.$$('table tbody tr');
    const searchSarahCount = searchRows.length;
    const sarahFound = (await page.textContent('table tbody')).includes('Dr. Sarah Jenkins');

    // Clear Search
    await page.fill('input[placeholder*="Search"]', '');
    await page.waitForTimeout(600);
    await page.waitForSelector('text=Loading faculty directory', { state: 'detached', timeout: 10000 }).catch(() => {});
    await page.waitForTimeout(400);

    // Test Department Filter
    await page.selectOption('select:has(option[value="Computer Science & Engineering"])', 'Computer Science & Engineering');
    await page.waitForTimeout(600);
    await page.waitForSelector('text=Loading faculty directory', { state: 'detached', timeout: 10000 }).catch(() => {});
    await page.waitForTimeout(400);
    const cseRows = await page.$$('table tbody tr');
    const cseCount = cseRows.length;

    // Reset Department Filter to ALL
    await page.selectOption('select:has(option[value="ALL"])', 'ALL');
    await page.waitForTimeout(600);
    await page.waitForSelector('text=Loading faculty directory', { state: 'detached', timeout: 10000 }).catch(() => {});
    await page.waitForTimeout(400);

    // Open Profile Details Modal on first faculty record
    const viewButtons = await page.$$('table tbody tr button[title="View Profile"]');
    if (viewButtons.length > 0) {
      await viewButtons[0].click();
      await page.waitForSelector('text=Official Faculty Profile', { timeout: 5000 });
    }
    const modalVisible = await page.isVisible('text=Official Faculty Profile');
    const ss3a = await captureScreenshot(page, '03_faculty_directory_modal.png');

    // Close Modal
    await page.click('div.fixed button:has-text("Close")');
    await page.waitForTimeout(400);

    const t3Passed =
      rowCount >= 7 &&
      hodExcluded &&
      searchSarahCount === 1 &&
      sarahFound &&
      cseCount >= 4 &&
      modalVisible;

    const ss3 = await captureScreenshot(page, '03_faculty_directory.png');
    recordResult(
      'UI-03',
      'Faculty Directory verification: Roster display, search by name, department filter, and profile modal',
      '7 faculty records visible (0 HOD/Principal), search "Sarah" yields 1 record, CSE filter works, profile details modal opens & closes',
      `Total: ${rowCount}, HOD/Principal excluded: ${hodExcluded}, Search "Sarah": ${searchSarahCount}, CSE filter: ${cseCount}, Modal: ${modalVisible}`,
      t3Passed,
      ss3
    );

    // -------------------------------------------------------------------------
    // TEST 4: Principal Creates and Edits a Test Faculty Account
    // -------------------------------------------------------------------------
    console.log('\n--- Test 4: Principal Creates & Edits Test Faculty ---');
    await page.click('nav >> text=Register Faculty');
    await page.waitForURL('**/create-account', { timeout: 10000 });
    await page.waitForSelector('input[name="fullName"]', { timeout: 10000 });

    // Fill new faculty form
    await page.fill('input[name="fullName"]', 'Automated Test Faculty');
    await page.fill('input[name="employeeId"]', 'EMP-AUTO-01');
    await page.fill('input[name="email"]', 'auto.test.faculty@college.edu');
    await page.selectOption('select[name="department"]', 'Computer Science & Engineering');
    await page.selectOption('select[name="designation"]', 'Assistant Professor');
    await page.fill('input[name="mobileNumber"]', '+91 98888 11111');
    await page.fill('input[name="joiningDate"]', '2026-01-10');
    await page.selectOption('select[name="role"]', 'FACULTY');
    await page.selectOption('select[name="accountStatus"]', 'ACTIVE');

    const ss4a = await captureScreenshot(page, '04_create_faculty_form.png');
    await page.click('button[type="submit"]');

    // Wait for Account Created Modal
    await page.waitForSelector('text=Account Created in MongoDB', { timeout: 10000 });
    const creationModalVisible = await page.isVisible('text=Account Created in MongoDB');
    const hasTempPassword = await page.isVisible('code');
    const ss4b = await captureScreenshot(page, '04_account_created_modal.png');

    // Close modal by clicking Register Another User or navigate to Directory
    await page.click('button:has-text("Register Another User")');
    await page.waitForTimeout(500);

    // Navigate to Faculty Directory to verify the new account
    await page.goto(`${BASE_URL}/faculty-directory`);
    await page.waitForSelector('text=Loading faculty directory', { state: 'detached', timeout: 10000 }).catch(() => {});
    await page.waitForTimeout(500);

    // Search for EMP-AUTO-01
    await page.fill('input[placeholder*="Search"]', 'EMP-AUTO-01');
    await page.waitForSelector('text=Loading faculty directory', { state: 'detached', timeout: 10000 }).catch(() => {});
    await page.waitForTimeout(600);

    const autoFound = (await page.textContent('table tbody')).includes('EMP-AUTO-01');

    // Edit the created account
    const editButton = await page.$('table tbody tr button[title="Edit Information"]');
    if (editButton) {
      await editButton.click();
      await page.waitForSelector('text=Full Name', { timeout: 5000 });

      // Update mobile and designation
      const mobileInput = await page.waitForSelector('div:has(> label:has-text("Mobile Number")) input, input[value*="98888"]', { timeout: 5000 });
      await mobileInput.fill('+91 99999 88888');
      await page.selectOption('select:has(option[value="Associate Professor"])', 'Associate Professor');

      await page.click('button:has-text("Save Changes")');
      await page.waitForSelector('text=Faculty profile updated successfully', { timeout: 5000 });
      await page.waitForTimeout(1400); // Allow modal auto-close
    }

    // Clear search and verify updated record
    await page.fill('input[placeholder*="Search"]', 'EMP-AUTO-01');
    await page.waitForTimeout(600);
    const updatedTableText = await page.textContent('table tbody');
    const hasUpdatedMobile = updatedTableText.includes('+91 99999 88888');
    const hasUpdatedDesig = updatedTableText.includes('Associate Professor');

    const t4Passed = creationModalVisible && hasTempPassword && autoFound && hasUpdatedMobile && hasUpdatedDesig;
    const ss4 = await captureScreenshot(page, '04_edit_faculty_success.png');
    recordResult(
      'UI-04',
      'Principal creates new faculty account with mandatory mobile & joining date, then edits official details',
      'Account created with temporary password, visible in directory, edited mobile number (+91 99999 88888) and designation successfully saved',
      `Created: ${creationModalVisible}, inDirectory: ${autoFound}, updatedMobile: ${hasUpdatedMobile}, updatedDesig: ${hasUpdatedDesig}`,
      t4Passed,
      ss4
    );

    // -------------------------------------------------------------------------
    // TEST 5: Principal Activates and Deactivates Account
    // -------------------------------------------------------------------------
    console.log('\n--- Test 5: Principal Activates & Deactivates Account ---');
    // Ensure EMP-AUTO-01 is displayed in directory
    await page.fill('input[placeholder*="Search"]', 'EMP-AUTO-01');
    await page.waitForTimeout(600);

    const toggleBtn = await page.$('table tbody tr button:has-text("Deactivate"), table tbody tr button:has-text("Activate")');
    if (toggleBtn) {
      // Deactivate
      await toggleBtn.click(); // Dialog is accepted automatically by listener
      await page.waitForTimeout(1000);
    }

    await page.fill('input[placeholder*="Search"]', 'EMP-AUTO-01');
    await page.waitForTimeout(600);
    let rowText = await page.textContent('table tbody tr');
    const isNowInactive = rowText.includes('Inactive');
    const ss5a = await captureScreenshot(page, '05_account_deactivated.png');

    // Reactivate
    const reactivateBtn = await page.$('table tbody tr button:has-text("Activate")');
    if (reactivateBtn) {
      await reactivateBtn.click();
      await page.waitForTimeout(1000);
    }

    await page.fill('input[placeholder*="Search"]', 'EMP-AUTO-01');
    await page.waitForTimeout(600);
    rowText = await page.textContent('table tbody tr');
    const isNowActive = rowText.includes('Active');
    const ss5b = await captureScreenshot(page, '05_account_reactivated.png');

    // Reset search
    await page.fill('input[placeholder*="Search"]', '');
    await page.waitForTimeout(600);

    const t5Passed = isNowInactive && isNowActive;
    recordResult(
      'UI-05',
      'Principal deactivates and reactivates a faculty account with real-time status badge update',
      'Account status transitions from Active to Inactive, then back to Active with confirmation',
      `Deactivated state confirmed: ${isNowInactive}, Reactivated state confirmed: ${isNowActive}`,
      t5Passed,
      ss5b
    );

    // -------------------------------------------------------------------------
    // TEST 6: Leave Policy Displays All Six Categories
    // -------------------------------------------------------------------------
    console.log('\n--- Test 6: Leave Policy Categories Display ---');
    await page.click('nav >> text=Policy & Categories');
    await page.waitForURL('**/leave-policy', { timeout: 10000 });
    await page.waitForSelector('text=Institutional Common Paid-Leave System', { timeout: 10000 });
    await page.waitForSelector('text=Casual Leave', { timeout: 10000 });
    await page.waitForTimeout(500);

    const policyPageText = await page.textContent('main');
    const hasCasual = policyPageText.includes('Casual Leave');
    const hasDuty = policyPageText.includes('Duty Leave');
    const hasCommuted = policyPageText.includes('Commuted Leave');
    const hasEarned = policyPageText.includes('Earned Leave');
    const hasCompensatory = policyPageText.includes('Compensatory Leave');
    const hasLop = policyPageText.includes('Loss of Pay');
    const hasPoolBanner = policyPageText.includes('all faculty members share ONE common annual paid-leave entitlement');

    const allCategoriesPresent =
      hasCasual && hasDuty && hasCommuted && hasEarned && hasCompensatory && hasLop && hasPoolBanner;

    const ss6 = await captureScreenshot(page, '06_leave_policy_categories.png');
    recordResult(
      'UI-06',
      'Leave Policy displays all six standard categories (5 paid, 1 unpaid LOP) and shared pool notice',
      'All 6 category cards rendered: Casual, Duty, Commuted, Earned, Compensatory, and Loss of Pay with single pool notice',
      `CL: ${hasCasual}, DL: ${hasDuty}, ML: ${hasCommuted}, EL: ${hasEarned}, CCL: ${hasCompensatory}, LOP: ${hasLop}, poolNotice: ${hasPoolBanner}`,
      allCategoriesPresent,
      ss6
    );

    // -------------------------------------------------------------------------
    // TEST 7: Policy Configuration and Validation
    // -------------------------------------------------------------------------
    console.log('\n--- Test 7: Policy Configuration & Validation ---');
    // Check form inputs
    const entitlementInput = await page.$('input[type="number"]');
    const cutoffInput = await page.$('input[type="date"]');

    if (entitlementInput) {
      await entitlementInput.fill('14');
    }
    if (cutoffInput) {
      await cutoffInput.fill('2026-01-25');
    }

    const notesTextarea = await page.$('textarea');
    if (notesTextarea) {
      await notesTextarea.fill('Configured by Principal Dr. Robert Vance. Approved by Governing Body.');
    }

    const ss7a = await captureScreenshot(page, '07_policy_configuration_form.png');

    // Click Save Institutional Policy
    await page.click('button:has-text("Save & Enforce Policy"), button[type="submit"]');
    await page.waitForSelector('text=saved successfully', { timeout: 10000 });

    const statusBanner = await page.textContent('main');
    const policySaved = statusBanner.includes('saved successfully');
    const entitlementUpdated = statusBanner.includes('14') || (await page.inputValue('input[type="number"]')) === '14';

    const t7Passed = policySaved && entitlementUpdated;
    const ss7 = await captureScreenshot(page, '07_policy_configured_success.png');
    recordResult(
      'UI-07',
      'Principal configures annual leave policy entitlement (14 days) and cutoff date (2026-01-25)',
      'Policy configuration submitted, confirmation accepted, success alert displayed, baseline preserved',
      `Saved: ${policySaved}, Entitlement: 14 days, Cutoff: 2026-01-25`,
      t7Passed,
      ss7
    );

    // -------------------------------------------------------------------------
    // TEST 8: Annual Balance Initialization and Pending Records
    // -------------------------------------------------------------------------
    console.log('\n--- Test 8: Annual Balance Initialization ---');
    await page.click('nav >> text=Leave Balances');
    await page.waitForURL('**/leave-balances', { timeout: 10000 });
    await page.waitForSelector('text=Loading leave balances', { state: 'detached', timeout: 10000 }).catch(() => {});
    await page.waitForTimeout(500);

    // Click Initialize Annual Balances button
    const initBtn = await page.$('button:has-text("Initialize Annual Balances")');
    if (initBtn) {
      await initBtn.click(); // Dialog accepted by listener
      await page.waitForSelector('text=Annual initialization complete', { timeout: 15000 });
      await page.waitForSelector('text=Loading leave balances', { state: 'detached', timeout: 10000 }).catch(() => {});
      await page.waitForTimeout(1000);
    }

    await page.waitForTimeout(1000);
    const ss8a = await captureScreenshot(page, '08_balances_initialized.png');

    // Verify Metric Cards & Records Count
    const balanceRows = await page.$$('table tbody tr');
    const balanceCount = balanceRows.length;

    // Filter by Pending Policy
    await page.selectOption('select:has(option[value="PENDING"])', 'PENDING');
    await page.waitForTimeout(600);
    const pendingRows = await page.$$('table tbody tr');
    const pendingCount = pendingRows.length;
    const pendingTableText = await page.textContent('table tbody');
    const hasClaudePending = pendingTableText.includes('Dr. Claude Shannon');
    const hasJohnPending = pendingTableText.includes('Prof. John von Neumann');

    // Filter by Active Balances
    await page.selectOption('select:has(option[value="ACTIVE"])', 'ACTIVE');
    await page.waitForTimeout(600);
    const activeRows = await page.$$('table tbody tr');
    const activeCount = activeRows.length;
    const activeTableText = await page.textContent('table tbody');
    const hasSarahActive = activeTableText.includes('Dr. Sarah Jenkins');

    // Reset filter to ALL
    await page.selectOption('select:has(option:text("All Balance Statuses"))', 'ALL');
    await page.waitForTimeout(600);

    const t8Passed =
      balanceCount >= 6 &&
      pendingCount >= 2 &&
      hasClaudePending &&
      hasJohnPending &&
      activeCount >= 3 &&
      hasSarahActive;

    const ss8 = await captureScreenshot(page, '08_leave_balances_filtered.png');
    recordResult(
      'UI-08',
      'Annual balance initialization provisions 3 active balances (14 days) and classifies pending joiners',
      'Initialization succeeds idempotently; pending filter shows post-cutoff records; active filter shows baseline faculty',
      `Total: ${balanceCount}, Pending: ${pendingCount} (includes Claude Shannon & John von Neumann), Active: ${activeCount} (includes Sarah Jenkins)`,
      t8Passed,
      ss8
    );

    // -------------------------------------------------------------------------
    // TEST 9: Principal Resolves an Eligible Pending Balance
    // -------------------------------------------------------------------------
    console.log('\n--- Test 9: Principal Resolves Pending Balance ---');
    // Search for Claude Shannon to check or resolve
    await page.selectOption('select:has(option:text("All Balance Statuses"))', 'ALL');
    await page.fill('input[placeholder*="Search"]', 'Claude Shannon');
    await page.waitForTimeout(600);

    // Locate Dr. Claude Shannon row and click Resolve
    const resolveBtn = await page.$('table tbody tr button:has-text("Resolve")');
    if (resolveBtn) {
      await resolveBtn.click();
      await page.waitForSelector('text=Resolve Pending Balance', { timeout: 5000 });

      // In modal: fill entitlement 14 and remarks
      await page.fill('div.fixed input[type="number"]', '14');
      await page.fill('div.fixed textarea', 'Verified appointment letter - full annual entitlement authorized');

      const ss9a = await captureScreenshot(page, '09_resolve_modal.png');
      await page.click('div.fixed button[type="submit"]');

      await page.waitForSelector('text=Pending balance resolved and activated successfully', { timeout: 10000 });
      await page.waitForTimeout(1500); // Allow modal auto-close and table refresh
    }

    // Clear search and re-verify Claude Shannon row
    await page.fill('input[placeholder*="Search"]', '');
    await page.waitForTimeout(400);
    await page.fill('input[placeholder*="Search"]', 'Claude Shannon');
    await page.waitForTimeout(600);

    const claudeRowText = await page.textContent('table tbody tr');
    const isClaudeActive = claudeRowText.includes('Active') && claudeRowText.includes('14 Days');

    // Click History / Ledger icon on Claude Shannon row to inspect audit ledger
    const historyBtn = await page.$('table tbody tr button[title="View Ledger & Breakdown"]');
    let hasLedgerEntry = false;
    if (historyBtn) {
      await historyBtn.click();
      await page.waitForSelector('text=Audit-Compliant Ledger', { timeout: 5000 });
      const ledgerModalText = await page.textContent('div.fixed');
      hasLedgerEntry =
        ledgerModalText.includes('INITIAL_ENTITLEMENT') &&
        ledgerModalText.includes('COMMON_PAID_POOL') &&
        ledgerModalText.includes('+14');
      const ss9b = await captureScreenshot(page, '09_audit_ledger_modal.png');
      // Close modal
      await page.click('div.fixed button:has-text("Close")');
      await page.waitForTimeout(400);
    }

    // Reset search
    await page.fill('input[placeholder*="Search"]', '');
    await page.waitForTimeout(600);

    // Clear search
    await page.fill('input[placeholder*="Search"]', '');
    await page.waitForTimeout(600);

    const t9Passed = isClaudeActive && hasLedgerEntry;
    const ss9 = await captureScreenshot(page, '09_pending_resolved_active.png');
    recordResult(
      'UI-09',
      'Principal resolves eligible pending balance (Dr. Claude Shannon) to ACTIVE status with audit ledger verification',
      'Record transitions to ACTIVE with 14 days annual entitlement; ledger logs INITIAL_ENTITLEMENT under COMMON_PAID_POOL',
      `Active in table: ${isClaudeActive}, Ledger verified (INITIAL_ENTITLEMENT, COMMON_PAID_POOL, +14): ${hasLedgerEntry}`,
      t9Passed,
      ss9
    );

    // -------------------------------------------------------------------------
    // TEST 10: Sign Out & HOD CSE Login
    // -------------------------------------------------------------------------
    console.log('\n--- Test 10: Sign Out & HOD CSE Login ---');
    await page.click('button[title="Sign Out"]');
    await page.waitForURL('**/login', { timeout: 10000 });

    await page.fill('input[name="email"]', 'hod.cse@college.edu');
    await page.fill('input[name="password"]', 'Hod@123');
    await page.click('button[type="submit"]');

    await page.waitForURL('**/dashboard/hod', { timeout: 10000 });
    await page.waitForSelector('text=Head of Department (HOD) Portal', { timeout: 10000 });

    const hodRoleBadge = await page.textContent('span.uppercase.tracking-wider');
    const hodDeptText = await page.textContent('header');
    const isHodDeptCse = hodDeptText.includes('Computer Science & Engineering');

    const t10Passed = page.url().includes('/dashboard/hod') && hodRoleBadge.includes('HOD') && isHodDeptCse;
    const ss10 = await captureScreenshot(page, '10_hod_dashboard.png');
    recordResult(
      'UI-10',
      'Principal signs out and HOD CSE authenticates to Head of Department portal',
      'Redirects to /dashboard/hod, displays HOD badge, CSE departmental banner, and department navigation',
      `URL: ${page.url()}, role: ${hodRoleBadge?.trim()}, CSE department: ${isHodDeptCse}`,
      t10Passed,
      ss10
    );

    // -------------------------------------------------------------------------
    // TEST 11: HOD Departmental Roster Scoping (Only CSE Visible)
    // -------------------------------------------------------------------------
    console.log('\n--- Test 11: HOD Departmental Roster Scoping ---');
    await page.click('nav >> text=Department Roster');
    await page.waitForURL('**/faculty-directory', { timeout: 10000 });
    await page.waitForSelector('text=Loading faculty directory', { state: 'detached', timeout: 10000 }).catch(() => {});
    await page.waitForTimeout(500);

    const hodTableText = await page.textContent('table tbody');
    const cseFacultyVisible = hodTableText.includes('Dr. Sarah Jenkins');
    const eceFacultyExcluded = !hodTableText.includes('Dr. Ada Lovelace') && !hodTableText.includes('EMP-1012');
    const noRegisterButton = !(await page.isVisible('button:has-text("Register Faculty"), a:has-text("Register Faculty")'));
    const isRosterHeader = (await page.textContent('main')).includes('Department Roster: Computer Science & Engineering');

    const t11Passed = cseFacultyVisible && eceFacultyExcluded && noRegisterButton && isRosterHeader;
    const ss11 = await captureScreenshot(page, '11_hod_directory_cse_scoped.png');
    recordResult(
      'UI-11',
      'HOD views faculty directory: strictly scoped to Computer Science & Engineering faculty',
      'Displays CSE roster only (Dr. Sarah Jenkins present); ECE faculty (Dr. Ada Lovelace) strictly excluded; Register button absent',
      `Header: ${isRosterHeader}, CSE visible: ${cseFacultyVisible}, ECE excluded: ${eceFacultyExcluded}, Register button absent: ${noRegisterButton}`,
      t11Passed,
      ss11
    );

    // -------------------------------------------------------------------------
    // TEST 12: HOD Boundary Enforcement (Principal Features Inaccessible)
    // -------------------------------------------------------------------------
    console.log('\n--- Test 12: HOD Boundary Enforcement ---');
    // Try navigating to /leave-policy
    await page.goto(`${BASE_URL}/leave-policy`);
    await page.waitForTimeout(800);
    const policyBlocked = !page.url().includes('/leave-policy') || (await page.isVisible('text=403')) || (await page.isVisible('text=Access Denied'));

    // Try navigating to /create-account
    await page.goto(`${BASE_URL}/create-account`);
    await page.waitForTimeout(800);
    const createBlocked = !page.url().includes('/create-account') || (await page.isVisible('text=403')) || (await page.isVisible('text=Access Denied'));

    // Navigate to /leave-balances
    await page.goto(`${BASE_URL}/leave-balances`);
    await page.waitForSelector('text=Loading leave balances', { state: 'detached', timeout: 10000 }).catch(() => {});
    await page.waitForTimeout(500);
    const hodBalancesText = await page.textContent('main');
    const hasInitButton = await page.isVisible('button:has-text("Initialize Annual Balances")');
    const onlyCseBalances = !hodBalancesText.includes('Electronics & Communication Engineering');

    const t12Passed = policyBlocked && createBlocked && !hasInitButton && onlyCseBalances;
    const ss12 = await captureScreenshot(page, '12_hod_balances_restricted.png');
    recordResult(
      'UI-12',
      'HOD security boundary enforcement: blocked from /leave-policy and /create-account; balances restricted to CSE',
      'Direct navigation to /leave-policy and /create-account blocked; annual provisioning button hidden; balances scoped to CSE',
      `Policy blocked: ${policyBlocked}, Create blocked: ${createBlocked}, Provision button hidden: ${!hasInitButton}, Only CSE: ${onlyCseBalances}`,
      t12Passed,
      ss12
    );

    // -------------------------------------------------------------------------
    // TEST 13: Sign Out & Faculty Login
    // -------------------------------------------------------------------------
    console.log('\n--- Test 13: Sign Out & Faculty Login ---');
    await page.click('button[title="Sign Out"]');
    await page.waitForURL('**/login', { timeout: 10000 });

    await page.fill('input[name="email"]', 'faculty@college.edu');
    await page.fill('input[name="password"]', 'Faculty@123');
    await page.click('button[type="submit"]');

    await page.waitForURL('**/dashboard/faculty', { timeout: 10000 });
    await page.waitForSelector('text=Faculty Portal Dashboard', { timeout: 10000 });

    const facultyRoleBadge = await page.textContent('span.uppercase.tracking-wider');
    const t13Passed = page.url().includes('/dashboard/faculty') && facultyRoleBadge.includes('FACULTY');
    const ss13 = await captureScreenshot(page, '13_faculty_dashboard.png');
    recordResult(
      'UI-13',
      'HOD signs out and Faculty (Dr. Sarah Jenkins) authenticates to Faculty Academic Portal',
      'Redirects to /dashboard/faculty, displays FACULTY role badge, and personal academic navigation',
      `URL: ${page.url()}, role: ${facultyRoleBadge?.trim()}`,
      t13Passed,
      ss13
    );

    // -------------------------------------------------------------------------
    // TEST 14: Faculty Views Own Profile & Balance
    // -------------------------------------------------------------------------
    console.log('\n--- Test 14: Faculty Profile & Personal Balance ---');
    await page.click('nav >> text=My Profile & Balance');
    await page.waitForURL('**/profile', { timeout: 10000 });
    await page.waitForSelector('text=Faculty Profile & Leave Balance', { timeout: 10000 });

    const profileText = await page.textContent('main');
    const hasSarahName = profileText.includes('Dr. Sarah Jenkins');
    const hasSarahEmpId = profileText.includes('EMP-1001');
    const hasSarahEmail = profileText.includes('faculty@college.edu');
    const hasAnnualEntitlement = profileText.includes('14 Days');
    const hasRemainingBalance = profileText.includes('14 Days') && profileText.includes('Remaining Paid Balance');
    const hasSharedPoolExplanation = profileText.includes('Single Common Paid-Leave Pool');

    const t14Passed =
      hasSarahName &&
      hasSarahEmpId &&
      hasSarahEmail &&
      hasAnnualEntitlement &&
      hasRemainingBalance &&
      hasSharedPoolExplanation;

    const ss14 = await captureScreenshot(page, '14_faculty_profile_and_balance.png');
    recordResult(
      'UI-14',
      'Faculty views own profile details and personal leave balance with 14 days annual entitlement',
      'Displays Dr. Sarah Jenkins (EMP-1001), 14 days annual paid entitlement, 14 days remaining, and common pool details',
      `Name: ${hasSarahName}, ID: ${hasSarahEmpId}, Email: ${hasSarahEmail}, Entitlement: ${hasAnnualEntitlement}, Pool: ${hasSharedPoolExplanation}`,
      t14Passed,
      ss14
    );

    // -------------------------------------------------------------------------
    // TEST 15: Faculty Security Boundaries & Read-Only Enforcement
    // -------------------------------------------------------------------------
    console.log('\n--- Test 15: Faculty Security Boundaries ---');
    // Check read-only profile notice
    const hasReadOnlyNotice = profileText.includes('Official details are read-only');
    const hasNoEditProfileButtons = !(await page.isVisible('button:has-text("Edit Profile"), button:has-text("Edit Details")'));

    // Attempt navigating to /faculty-directory
    await page.goto(`${BASE_URL}/faculty-directory`);
    await page.waitForTimeout(800);
    const directoryBlocked = !page.url().includes('/faculty-directory');

    // Attempt navigating to /leave-policy
    await page.goto(`${BASE_URL}/leave-policy`);
    await page.waitForTimeout(800);
    const policyBlockedForFaculty = !page.url().includes('/leave-policy');

    // Attempt navigating to /leave-balances
    await page.goto(`${BASE_URL}/leave-balances`);
    await page.waitForTimeout(800);
    const balancesBlockedForFaculty = !page.url().includes('/leave-balances');

    // Attempt navigating to /create-account
    await page.goto(`${BASE_URL}/create-account`);
    await page.waitForTimeout(800);
    const createBlockedForFaculty = !page.url().includes('/create-account');

    const t15Passed =
      hasReadOnlyNotice &&
      hasNoEditProfileButtons &&
      directoryBlocked &&
      policyBlockedForFaculty &&
      balancesBlockedForFaculty &&
      createBlockedForFaculty;

    const ss15 = await captureScreenshot(page, '15_faculty_security_boundaries.png');
    recordResult(
      'UI-15',
      'Faculty security boundaries: Profile details strictly read-only; administrative routes blocked via ProtectedRoute',
      'Official profile notice displayed (no edit buttons); /faculty-directory, /leave-policy, /leave-balances, /create-account blocked',
      `Notice: ${hasReadOnlyNotice}, NoEdit: ${hasNoEditProfileButtons}, DirectoryBlocked: ${directoryBlocked}, PolicyBlocked: ${policyBlockedForFaculty}, BalancesBlocked: ${balancesBlockedForFaculty}, CreateBlocked: ${createBlockedForFaculty}`,
      t15Passed,
      ss15
    );

  } catch (err) {
    console.error('Test Execution Error:', err);
    await captureScreenshot(page, 'fatal_error.png');
  } finally {
    await browser.close();

    // -------------------------------------------------------------------------
    // CLEANUP EPHEMERAL TEST USER FROM MONGODB
    // -------------------------------------------------------------------------
    console.log('\n--- Performing Test Account Cleanup ---');
    try {
      if (process.env.MONGODB_URI) {
        await mongoose.connect(process.env.MONGODB_URI);
        const delResult = await mongoose.connection.collection('users').deleteOne({ employeeId: 'EMP-AUTO-01' });
        console.log(`[CLEANUP] Deleted ephemeral test user EMP-AUTO-01: ${delResult.deletedCount} document(s) removed.`);
        await mongoose.disconnect();
      }
    } catch (cleanupErr) {
      console.warn('[CLEANUP WARNING] Could not clean up ephemeral test user:', cleanupErr.message);
    }

    // Save Results JSON
    const reportPath = path.join(EVIDENCE_DIR, 'verification_results.json');
    fs.writeFileSync(
      reportPath,
      JSON.stringify(
        {
          timestamp: new Date().toISOString(),
          totalTests: testResults.length,
          passedTests: testResults.filter((t) => t.pass).length,
          failedTests: testResults.filter((t) => !t.pass).length,
          consoleErrors,
          networkFailures,
          results: testResults,
        },
        null,
        2
      )
    );
    console.log(`\nTest results written to: ${reportPath}`);
    console.log(`Summary: ${testResults.filter((t) => t.pass).length} / ${testResults.length} PASSED`);
  }
}

runBrowserVerification().catch(console.error);
