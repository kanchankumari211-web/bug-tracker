/**
 * Automated Auth API Test Runner
 * Tests Register, Login, Duplicate Check, Wrong Password, and Protected Route verification.
 */
require('dotenv').config();
const mongoose = require('mongoose');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const authRoutes = require('./routes/authRoutes');
const healthRoutes = require('./routes/healthRoutes');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');
const User = require('./models/User');

const app = express();
app.use(helmet());
app.use(cors());
app.use(express.json());

app.use('/api/health', healthRoutes);
app.use('/api/auth', authRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

const TEST_PORT = 5001; // Isolated test port

async function runTests() {
  console.log('='.repeat(65));
  console.log('🚀 STARTING AUTH API TERMINAL TESTS (Jira Bug Tracker)');
  console.log('='.repeat(65));

  // 1. Connect DB
  await mongoose.connect(process.env.MONGO_URI);
  console.log('✓ Connected to MongoDB Atlas successfully.\n');

  // 2. Start server
  const server = app.listen(TEST_PORT);
  const baseUrl = `http://localhost:${TEST_PORT}/api`;

  const timestamp = Date.now();
  const testUser = {
    name: 'Alex Developer',
    email: `alex.dev.${timestamp}@example.com`,
    password: 'Password123!',
    role: 'developer',
  };

  let authToken = '';

  try {
    // -------------------------------------------------------------
    // TEST 1: Health Check Endpoint
    // -------------------------------------------------------------
    console.log('▶ [TEST 1] GET /api/health');
    const healthRes = await fetch(`${baseUrl}/health`);
    const healthData = await healthRes.json();
    console.log(`  Status Code: ${healthRes.status} ${healthRes.statusText}`);
    console.log(`  Response:`, JSON.stringify(healthData, null, 2));
    if (healthRes.status === 200 && healthData.database.isConnected) {
      console.log('  PASS: Health endpoint active and DB connected.\n');
    } else {
      throw new Error('Health check failed');
    }

    // -------------------------------------------------------------
    // TEST 2: Register New User
    // -------------------------------------------------------------
    console.log('▶ [TEST 2] POST /api/auth/register (New User)');
    console.log('  Payload:', JSON.stringify(testUser, null, 2));
    const registerRes = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(testUser),
    });
    const registerData = await registerRes.json();
    console.log(`  Status Code: ${registerRes.status} ${registerRes.statusText}`);
    console.log(`  Response:`, JSON.stringify(registerData, null, 2));

    if (registerRes.status === 201 && registerData.token && registerData.user) {
      authToken = registerData.token;
      console.log('  PASS: User registered successfully & received JWT token.\n');
    } else {
      throw new Error(`Register failed: ${JSON.stringify(registerData)}`);
    }

    // -------------------------------------------------------------
    // TEST 3: Duplicate Registration Validation
    // -------------------------------------------------------------
    console.log('▶ [TEST 3] POST /api/auth/register (Duplicate Email Check)');
    const dupRes = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(testUser),
    });
    const dupData = await dupRes.json();
    console.log(`  Status Code: ${dupRes.status} ${dupRes.statusText}`);
    console.log(`  Response:`, JSON.stringify(dupData, null, 2));

    if (dupRes.status === 400 && dupData.message.includes('already exists')) {
      console.log('  PASS: Correctly rejected duplicate user registration.\n');
    } else {
      throw new Error('Duplicate check failed');
    }

    // -------------------------------------------------------------
    // TEST 4: Login With Valid Credentials
    // -------------------------------------------------------------
    console.log('▶ [TEST 4] POST /api/auth/login (Valid Credentials)');
    const loginPayload = { email: testUser.email, password: testUser.password };
    console.log('  Payload:', JSON.stringify(loginPayload, null, 2));
    const loginRes = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(loginPayload),
    });
    const loginData = await loginRes.json();
    console.log(`  Status Code: ${loginRes.status} ${loginRes.statusText}`);
    console.log(`  Response:`, JSON.stringify(loginData, null, 2));

    if (loginRes.status === 200 && loginData.token) {
      authToken = loginData.token; // Update token
      console.log('  PASS: Login authenticated successfully & returned fresh JWT.\n');
    } else {
      throw new Error('Valid login failed');
    }

    // -------------------------------------------------------------
    // TEST 5: Login With Invalid Password
    // -------------------------------------------------------------
    console.log('▶ [TEST 5] POST /api/auth/login (Invalid Password Check)');
    const wrongLoginRes = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: testUser.email, password: 'WrongPassword999' }),
    });
    const wrongLoginData = await wrongLoginRes.json();
    console.log(`  Status Code: ${wrongLoginRes.status} ${wrongLoginRes.statusText}`);
    console.log(`  Response:`, JSON.stringify(wrongLoginData, null, 2));

    if (wrongLoginRes.status === 401 && wrongLoginData.message === 'Invalid email or password') {
      console.log('  PASS: Rejected incorrect password with 401 Unauthorized.\n');
    } else {
      throw new Error('Invalid password check failed');
    }

    // -------------------------------------------------------------
    // TEST 6: Protected Route GET /api/auth/me WITH Token
    // -------------------------------------------------------------
    console.log('▶ [TEST 6] GET /api/auth/me (Protected Route with Bearer Token)');
    console.log(`  Authorization: Bearer ${authToken.substring(0, 25)}...`);
    const meRes = await fetch(`${baseUrl}/auth/me`, {
      headers: {
        Authorization: `Bearer ${authToken}`,
      },
    });
    const meData = await meRes.json();
    console.log(`  Status Code: ${meRes.status} ${meRes.statusText}`);
    console.log(`  Response:`, JSON.stringify(meData, null, 2));

    if (meRes.status === 200 && meData.user && meData.user.email === testUser.email) {
      console.log('  PASS: Protected route verified token and returned user payload.\n');
    } else {
      throw new Error('Protected route with token failed');
    }

    // -------------------------------------------------------------
    // TEST 7: Protected Route GET /api/auth/me WITHOUT Token
    // -------------------------------------------------------------
    console.log('▶ [TEST 7] GET /api/auth/me (Protected Route without Token)');
    const noTokenRes = await fetch(`${baseUrl}/auth/me`);
    const noTokenData = await noTokenRes.json();
    console.log(`  Status Code: ${noTokenRes.status} ${noTokenRes.statusText}`);
    console.log(`  Response:`, JSON.stringify(noTokenData, null, 2));

    if (noTokenRes.status === 401) {
      console.log('  PASS: Unauthorized request blocked as expected.\n');
    } else {
      throw new Error('Protected route without token was not blocked');
    }

    console.log('='.repeat(65));
    console.log('🎉 ALL 7 AUTH API TESTS PASSED SUCCESSFULLY!');
    console.log('='.repeat(65));

  } catch (err) {
    console.error('\n❌ TEST RUN FAILED:', err.message);
  } finally {
    // Clean up test user created in Atlas
    try {
      await User.deleteOne({ email: testUser.email });
      console.log(`🧹 Cleaned up temporary test user: ${testUser.email}`);
    } catch (cleanErr) {
      console.warn('Cleanup warning:', cleanErr.message);
    }

    await mongoose.connection.close();
    server.close();
    process.exit(0);
  }
}

runTests();
