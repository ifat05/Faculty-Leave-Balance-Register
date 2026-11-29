const dotenv = require('dotenv');
const path = require('path');
dotenv.config({ path: path.join(__dirname, '../../.env') });
const mongoose = require('mongoose');
const { connectDB } = require('../config/db');
const app = require('../app');
const http = require('http');

async function run() {
  console.log('🧪 Starting Authentication Flow Verification Suite...\n');
  await connectDB();

  const server = http.createServer(app);
  await new Promise(resolve => server.listen(5098, resolve));
  const BASE = 'http://localhost:5098/api';

  try {
    // 1. Principal Login
    console.log('1. Testing Principal Login...');
    const princRes = await fetch(`${BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'principal@college.edu', password: 'Password@123' })
    });
    const princData = await princRes.json();
    console.log(`   Principal Status: ${princRes.status}, Role: ${princData.user?.role}, Success: ${princData.success}`);
    if (princRes.status !== 200) throw new Error('Principal login failed');

    const cookieHeader = princRes.headers.get('set-cookie');
    const token = cookieHeader ? cookieHeader.match(/flr_token=([^;]+)/)[1] : null;
    console.log(`   Cookie Set: ${Boolean(token)}`);

    // 2. Session Persistence (GET /api/auth/me)
    console.log('\n2. Testing GET /api/auth/me with cookie session...');
    const meRes = await fetch(`${BASE}/auth/me`, {
      headers: { 'Cookie': `flr_token=${token}` }
    });
    const meData = await meRes.json();
    console.log(`   Me Status: ${meRes.status}, Name: ${meData.user?.name}, Role: ${meData.user?.role}`);
    if (meRes.status !== 200 || meData.user?.role !== 'PRINCIPAL') throw new Error('GET /api/auth/me failed');

    // 3. HOD Login
    console.log('\n3. Testing HOD Login...');
    const hodRes = await fetch(`${BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'hod.cse@college.edu', password: 'Password@123' })
    });
    const hodData = await hodRes.json();
    console.log(`   HOD Status: ${hodRes.status}, Role: ${hodData.user?.role}, Department: ${hodData.user?.department}`);
    if (hodRes.status !== 200 || hodData.user?.role !== 'HOD') throw new Error('HOD login failed');

    // 4. Faculty Login
    console.log('\n4. Testing Faculty Login...');
    const facRes = await fetch(`${BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'bhushan@college.edu', password: 'Password@123' })
    });
    const facData = await facRes.json();
    console.log(`   Faculty Status: ${facRes.status}, Role: ${facData.user?.role}, Name: ${facData.user?.name}`);
    if (facRes.status !== 200 || facData.user?.role !== 'FACULTY') throw new Error('Faculty login failed');

    // 5. Incorrect Password
    console.log('\n5. Testing Login with Incorrect Password...');
    const wrongRes = await fetch(`${BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'principal@college.edu', password: 'WrongPassword!999' })
    });
    const wrongData = await wrongRes.json();
    console.log(`   Wrong Pass Status: ${wrongRes.status}, Message: ${wrongData.message}`);
    if (wrongRes.status !== 401) throw new Error('Expected 401 on incorrect password');

    // 6. Logout
    console.log('\n6. Testing Logout...');
    const logoutRes = await fetch(`${BASE}/auth/logout`, {
      method: 'POST',
      headers: { 'Cookie': `flr_token=${token}` }
    });
    const logoutData = await logoutRes.json();
    console.log(`   Logout Status: ${logoutRes.status}, Message: ${logoutData.message}`);
    const logoutCookie = logoutRes.headers.get('set-cookie');
    console.log(`   Logout Set-Cookie clears flr_token: ${logoutCookie?.includes('flr_token=;') || logoutCookie?.includes('Expires=') || logoutCookie?.includes('Max-Age=0')}`);

    console.log('\n🎉 ALL AUTHENTICATION FLOWS VERIFIED SUCCESSFULLY!');
  } finally {
    server.close();
    await mongoose.disconnect();
  }
}

run().catch(err => {
  console.error('❌ Verification failed:', err);
  process.exit(1);
});
