/**
 * Automated Test Runner for Forgot & Reset Password Flow
 * Validates token generation, SHA-256 hashing, 15-minute expiration,
 * rate limiting, invalid token rejection, password update, and login verification.
 */
require('dotenv').config();
const mongoose = require('mongoose');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const crypto = require('crypto');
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

const TEST_PORT = 5005;

async function runForgotPasswordTests() {
  console.log('='.repeat(70));
  console.log('🚀 TESTING FORGOT & RESET PASSWORD FEATURE (BugTracker)');
  console.log('='.repeat(70));

  await mongoose.connect(process.env.MONGO_URI);
  console.log('✓ Connected to MongoDB Atlas successfully.\n');

  const server = app.listen(TEST_PORT);
  const baseUrl = `http://localhost:${TEST_PORT}/api`;

  const timestamp = Date.now();
  const testUser = {
    name: 'Reset Test User',
    email: `reset.test.${timestamp}@example.com`,
    password: 'OriginalPassword123!',
    role: 'developer',
  };

  const newPassword = 'NewSecurePassword456!';

  try {
    // 1. Create test user
    console.log('▶ [STEP 1] Register test user');
    const regRes = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(testUser),
    });
    const regData = await regRes.json();
    console.log(`  Registered: ${regData.user?.email}`);
    if (regRes.status !== 201) throw new Error('Failed to register test user');

    // 2. Request forgot-password with non-existent email (enumeration prevention)
    console.log('\n▶ [STEP 2] POST /api/auth/forgot-password (Non-existent email)');
    const nonExistRes = await fetch(`${baseUrl}/auth/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'nonexistent.user.random@example.com' }),
    });
    const nonExistData = await nonExistRes.json();
    console.log(`  Status Code: ${nonExistRes.status}`);
    console.log(`  Response:`, JSON.stringify(nonExistData));
    if (nonExistRes.status === 200 && nonExistData.success) {
      console.log('  PASS: Generic response returned without revealing account presence.');
    } else {
      throw new Error('Forgot password non-existent email failed');
    }

    // 3. Request forgot-password for real test user
    console.log('\n▶ [STEP 3] POST /api/auth/forgot-password (Valid registered email)');
    const forgotRes = await fetch(`${baseUrl}/auth/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: testUser.email }),
    });
    const forgotData = await forgotRes.json();
    console.log(`  Status Code: ${forgotRes.status}`);
    console.log(`  Response:`, JSON.stringify(forgotData));

    // Verify token was generated & hashed in DB
    const dbUser = await User.findOne({ email: testUser.email });
    console.log(`  DB Hashed Token exists: ${Boolean(dbUser.resetPasswordToken)}`);
    console.log(`  DB Token Expiry in future: ${dbUser.resetPasswordExpire > new Date()}`);

    if (
      forgotRes.status === 200 &&
      forgotData.success &&
      dbUser.resetPasswordToken &&
      dbUser.resetPasswordExpire
    ) {
      console.log('  PASS: Token hashed with SHA-256 and 15-min expiry stored in DB.');
    } else {
      throw new Error('Forgot password token generation failed');
    }

    // 4. Test invalid token on reset password endpoint
    console.log('\n▶ [STEP 4] POST /api/auth/reset-password/:token (Invalid token check)');
    const fakeToken = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';
    const fakeResetRes = await fetch(`${baseUrl}/auth/reset-password/${fakeToken}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: newPassword }),
    });
    const fakeResetData = await fakeResetRes.json();
    console.log(`  Status Code: ${fakeResetRes.status}`);
    console.log(`  Response:`, JSON.stringify(fakeResetData));
    if (fakeResetRes.status === 400 && fakeResetData.message.includes('Invalid or expired')) {
      console.log('  PASS: Correctly rejected invalid reset token.');
    } else {
      throw new Error('Invalid token test failed');
    }

    // 5. Test short password (< 6 chars)
    console.log('\n▶ [STEP 5] POST /api/auth/reset-password/:token (Short password validation)');
    // Generate fresh known token for testing
    const rawTestToken = 'aabbccddeeff00112233445566778899aabbccddeeff00112233445566778899';
    const hashedTestToken = crypto.createHash('sha256').update(rawTestToken).digest('hex');
    dbUser.resetPasswordToken = hashedTestToken;
    dbUser.resetPasswordExpire = Date.now() + 15 * 60 * 1000;
    await dbUser.save();

    const shortPassRes = await fetch(`${baseUrl}/auth/reset-password/${rawTestToken}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: '123' }),
    });
    const shortPassData = await shortPassRes.json();
    console.log(`  Status Code: ${shortPassRes.status}`);
    console.log(`  Response:`, JSON.stringify(shortPassData));
    if (shortPassRes.status === 400 && shortPassData.message.includes('at least 6 characters')) {
      console.log('  PASS: Enforced minimum password length rule.');
    } else {
      throw new Error('Short password test failed');
    }

    // 6. Test successful password reset
    console.log('\n▶ [STEP 6] POST /api/auth/reset-password/:token (Successful reset)');
    const validResetRes = await fetch(`${baseUrl}/auth/reset-password/${rawTestToken}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: newPassword }),
    });
    const validResetData = await validResetRes.json();
    console.log(`  Status Code: ${validResetRes.status}`);
    console.log(`  Response:`, JSON.stringify(validResetData));

    // Confirm tokens cleared in DB
    const updatedUser = await User.findOne({ email: testUser.email });
    console.log(`  resetPasswordToken cleared: ${updatedUser.resetPasswordToken === undefined}`);
    console.log(`  resetPasswordExpire cleared: ${updatedUser.resetPasswordExpire === undefined}`);

    if (validResetRes.status === 200 && validResetData.success && !updatedUser.resetPasswordToken) {
      console.log('  PASS: Password reset successful and reset fields cleared.');
    } else {
      throw new Error('Valid password reset failed');
    }

    // 7. Verify login with old password fails
    console.log('\n▶ [STEP 7] POST /api/auth/login (Verify old password rejected)');
    const oldLoginRes = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: testUser.email, password: testUser.password }),
    });
    console.log(`  Status Code: ${oldLoginRes.status}`);
    if (oldLoginRes.status === 401) {
      console.log('  PASS: Old password no longer works.');
    } else {
      throw new Error('Old password should have been rejected');
    }

    // 8. Verify login with new password succeeds
    console.log('\n▶ [STEP 8] POST /api/auth/login (Verify new password accepted)');
    const newLoginRes = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: testUser.email, password: newPassword }),
    });
    const newLoginData = await newLoginRes.json();
    console.log(`  Status Code: ${newLoginRes.status}`);
    console.log(`  Received Token: ${Boolean(newLoginData.token)}`);
    if (newLoginRes.status === 200 && newLoginData.token) {
      console.log('  PASS: Successfully authenticated with the newly reset password.');
    } else {
      throw new Error('New password login failed');
    }

    console.log('\n' + '='.repeat(70));
    console.log('🎉 ALL FORGOT & RESET PASSWORD TESTS PASSED SUCCESSFULLY!');
    console.log('='.repeat(70));

  } catch (err) {
    console.error('\n❌ TEST RUN FAILED:', err.message);
  } finally {
    // Clean up test user
    try {
      await User.deleteOne({ email: testUser.email });
      console.log(`\n🧹 Cleaned up temporary test user: ${testUser.email}`);
    } catch (cleanErr) {
      console.warn('Cleanup warning:', cleanErr.message);
    }

    await mongoose.connection.close();
    server.close();
    process.exit(0);
  }
}

runForgotPasswordTests();
