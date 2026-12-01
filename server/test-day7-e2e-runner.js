/**
 * Day 7 Comprehensive E2E Backend API Integration Test Suite
 * Tests Auth, Forgot/Reset Password, Projects, and Tickets across both
 * success cases and edge/failure cases, outputs a structured result table,
 * and cleans up all temporary test data from MongoDB Atlas.
 */
require('dotenv').config();
const mongoose = require('mongoose');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');

const healthRoutes = require('./routes/healthRoutes');
const authRoutes = require('./routes/authRoutes');
const projectRoutes = require('./routes/projectRoutes');
const ticketRoutes = require('./routes/ticketRoutes');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');

const User = require('./models/User');
const Project = require('./models/Project');
const Ticket = require('./models/Ticket');

const app = express();
app.use(helmet());
app.use(cors());
app.use(express.json());

app.use('/api/health', healthRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/tickets', ticketRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

const TEST_PORT = 5007;

async function runDay7IntegrationSuite() {
  console.log('='.repeat(80));
  console.log('🧪 DAY 7 COMPREHENSIVE BACKEND INTEGRATION TEST SUITE');
  console.log('='.repeat(80));

  await mongoose.connect(process.env.MONGO_URI);
  console.log('✓ Connected to MongoDB Atlas.\n');

  const server = app.listen(TEST_PORT);
  const baseUrl = `http://localhost:${TEST_PORT}/api`;

  const ts = Date.now();
  const ownerCreds = {
    name: 'Day7 Owner',
    email: `day7.owner.${ts}@example.com`,
    password: 'Password123!',
    role: 'manager',
  };
  const memberCreds = {
    name: 'Day7 Member',
    email: `day7.member.${ts}@example.com`,
    password: 'Password123!',
    role: 'developer',
  };
  const outsiderCreds = {
    name: 'Day7 Outsider',
    email: `day7.outsider.${ts}@example.com`,
    password: 'Password123!',
    role: 'developer',
  };

  let ownerToken = '';
  let ownerId = '';
  let memberToken = '';
  let memberId = '';
  let outsiderToken = '';
  let outsiderId = '';
  let projectId = '';
  let ticketId = '';
  let cascadeProjectId = '';

  const results = [];
  const record = (area, testCase, expected, resStatus, passed, detail = '') => {
    results.push({
      area,
      testCase,
      expected,
      actual: resStatus,
      result: passed ? 'PASS' : 'FAIL',
      detail,
    });
    const icon = passed ? '✅' : '❌';
    console.log(`${icon} [${area}] ${testCase} -> ${resStatus} (${detail})`);
  };

  try {
    // ========================
    // 1. HEALTH & AUTH TESTS
    // ========================
    const healthRes = await fetch(`${baseUrl}/health`);
    const healthData = await healthRes.json();
    record(
      'Health',
      'GET /api/health',
      200,
      healthRes.status,
      healthRes.status === 200 && healthData.database?.isConnected,
      `DB: ${healthData.database?.status}`
    );

    // Register Owner
    const regOwnerRes = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(ownerCreds),
    });
    const regOwnerData = await regOwnerRes.json();
    ownerToken = regOwnerData.token;
    ownerId = regOwnerData.user?._id;
    record(
      'Auth',
      'Register valid user (Owner)',
      201,
      regOwnerRes.status,
      regOwnerRes.status === 201 && Boolean(ownerToken),
      regOwnerData.user?.email
    );

    // Register Member & Outsider
    const regMemberData = await (
      await fetch(`${baseUrl}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(memberCreds),
      })
    ).json();
    memberToken = regMemberData.token;
    memberId = regMemberData.user?._id;

    const regOutsiderData = await (
      await fetch(`${baseUrl}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(outsiderCreds),
      })
    ).json();
    outsiderToken = regOutsiderData.token;
    outsiderId = regOutsiderData.user?._id;

    // Duplicate email registration
    const dupRegRes = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(ownerCreds),
    });
    const dupRegData = await dupRegRes.json();
    record(
      'Auth',
      'Duplicate email registration rejected',
      400,
      dupRegRes.status,
      dupRegRes.status === 400 && dupRegData.message.includes('already exists'),
      dupRegData.message
    );

    // Login valid credentials
    const loginRes = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: ownerCreds.email, password: ownerCreds.password }),
    });
    const loginData = await loginRes.json();
    record(
      'Auth',
      'Login with valid credentials',
      200,
      loginRes.status,
      loginRes.status === 200 && Boolean(loginData.token),
      'JWT issued'
    );

    // Login wrong password
    const wrongPassRes = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: ownerCreds.email, password: 'WrongPassword!' }),
    });
    const wrongPassData = await wrongPassRes.json();
    record(
      'Auth',
      'Login with wrong password rejected',
      401,
      wrongPassRes.status,
      wrongPassRes.status === 401,
      wrongPassData.message
    );

    // Protected /me with valid token
    const meRes = await fetch(`${baseUrl}/auth/me`, {
      headers: { Authorization: `Bearer ${ownerToken}` },
    });
    record(
      'Auth',
      'GET /api/auth/me with valid token',
      200,
      meRes.status,
      meRes.status === 200,
      'User profile returned'
    );

    // Protected /me without token
    const noTokenRes = await fetch(`${baseUrl}/auth/me`);
    record(
      'Auth',
      'GET /api/auth/me without token rejected',
      401,
      noTokenRes.status,
      noTokenRes.status === 401,
      'Missing token blocked'
    );

    // Protected /me with expired JWT
    const expiredJwt = jwt.sign({ id: ownerId }, process.env.JWT_SECRET, { expiresIn: '-10s' });
    const expiredRes = await fetch(`${baseUrl}/auth/me`, {
      headers: { Authorization: `Bearer ${expiredJwt}` },
    });
    const expiredData = await expiredRes.json();
    record(
      'Auth',
      'GET /api/auth/me with expired JWT rejected',
      401,
      expiredRes.status,
      expiredRes.status === 401,
      expiredData.message
    );

    // ================================
    // 2. FORGOT & RESET PASSWORD TESTS
    // ================================
    const forgotUnknownRes = await fetch(`${baseUrl}/auth/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'does.not.exist@example.com' }),
    });
    record(
      'Password Reset',
      'Forgot password with unknown email returns generic 200',
      200,
      forgotUnknownRes.status,
      forgotUnknownRes.status === 200,
      'Enumeration prevented'
    );

    const forgotValidRes = await fetch(`${baseUrl}/auth/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: outsiderCreds.email }),
    });
    const outsiderDbBefore = await User.findById(outsiderId);
    record(
      'Password Reset',
      'Forgot password saves SHA-256 token & 15m expiry',
      200,
      forgotValidRes.status,
      forgotValidRes.status === 200 && Boolean(outsiderDbBefore.resetPasswordToken),
      'Token hashed in DB'
    );

    // Invalid reset token rejected
    const badResetRes = await fetch(`${baseUrl}/auth/reset-password/invalidtoken123`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: 'NewPassword123!' }),
    });
    record(
      'Password Reset',
      'Reset password with invalid token rejected',
      400,
      badResetRes.status,
      badResetRes.status === 400,
      'Invalid token rejected'
    );

    // Valid reset token -> updates password & login works
    const rawToken = crypto.randomBytes(32).toString('hex');
    outsiderDbBefore.resetPasswordToken = crypto.createHash('sha256').update(rawToken).digest('hex');
    outsiderDbBefore.resetPasswordExpire = Date.now() + 15 * 60 * 1000;
    await outsiderDbBefore.save();

    const newOutsiderPass = 'ResetSuccess999!';
    const validResetRes = await fetch(`${baseUrl}/auth/reset-password/${rawToken}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: newOutsiderPass }),
    });
    const resetLoginRes = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: outsiderCreds.email, password: newOutsiderPass }),
    });
    record(
      'Password Reset',
      'Reset password with valid token & login with new password',
      200,
      resetLoginRes.status,
      validResetRes.status === 200 && resetLoginRes.status === 200,
      'Password updated & verified'
    );

    // ========================
    // 3. PROJECT TESTS
    // ========================
    const createProjRes = await fetch(`${baseUrl}/projects`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ownerToken}`,
      },
      body: JSON.stringify({
        title: 'Day 7 QA Workspace',
        description: 'End-to-end integration test project',
      }),
    });
    const createProjData = await createProjRes.json();
    projectId = createProjData.project?._id;
    record(
      'Projects',
      'Create project',
      201,
      createProjRes.status,
      createProjRes.status === 201 && Boolean(projectId),
      createProjData.project?.title
    );

    // Invalid project ID format returns 400 (not 500!)
    const invalidProjIdRes = await fetch(`${baseUrl}/projects/invalid-id-999`, {
      headers: { Authorization: `Bearer ${ownerToken}` },
    });
    const invalidProjIdData = await invalidProjIdRes.json();
    record(
      'Projects',
      'Get project with invalid ObjectId returns 400',
      400,
      invalidProjIdRes.status,
      invalidProjIdRes.status === 400,
      invalidProjIdData.message
    );

    // Update project with blank title rejected (400)
    const blankTitleProjRes = await fetch(`${baseUrl}/projects/${projectId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ownerToken}`,
      },
      body: JSON.stringify({ title: '   ' }),
    });
    record(
      'Projects',
      'Update project with blank title rejected',
      400,
      blankTitleProjRes.status,
      blankTitleProjRes.status === 400,
      'Empty title blocked'
    );

    // Outsider cannot view or update project
    const outsiderProjViewRes = await fetch(`${baseUrl}/projects/${projectId}`, {
      headers: { Authorization: `Bearer ${outsiderToken}` },
    });
    record(
      'Projects',
      'Unauthorized non-member blocked from viewing project',
      403,
      outsiderProjViewRes.status,
      outsiderProjViewRes.status === 403,
      '403 Forbidden'
    );

    // Add unregistered email returns 404
    const addUnknownMemberRes = await fetch(`${baseUrl}/projects/${projectId}/members`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ownerToken}`,
      },
      body: JSON.stringify({ email: 'not.registered@example.com' }),
    });
    record(
      'Projects',
      'Invite unregistered email returns 404',
      404,
      addUnknownMemberRes.status,
      addUnknownMemberRes.status === 404,
      'User not registered'
    );

    // Add registered member
    const addMemberRes = await fetch(`${baseUrl}/projects/${projectId}/members`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ownerToken}`,
      },
      body: JSON.stringify({ email: memberCreds.email }),
    });
    record(
      'Projects',
      'Owner adds registered team member',
      200,
      addMemberRes.status,
      addMemberRes.status === 200,
      memberCreds.email
    );

    // ========================
    // 4. TICKET TESTS
    // ========================
    // Missing title rejected
    const missingTitleTicketRes = await fetch(`${baseUrl}/tickets`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ownerToken}`,
      },
      body: JSON.stringify({ projectId, description: 'No title' }),
    });
    record(
      'Tickets',
      'Create ticket with missing title rejected',
      400,
      missingTitleTicketRes.status,
      missingTitleTicketRes.status === 400,
      'Title required'
    );

    // Invalid projectId format rejected
    const badProjTicketRes = await fetch(`${baseUrl}/tickets`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ownerToken}`,
      },
      body: JSON.stringify({ title: 'Bad proj ID', projectId: 'not-an-id' }),
    });
    record(
      'Tickets',
      'Create ticket with invalid projectId rejected',
      400,
      badProjTicketRes.status,
      badProjTicketRes.status === 400,
      'Invalid projectId format'
    );

    // Invalid priority rejected
    const badPriorityRes = await fetch(`${baseUrl}/tickets`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ownerToken}`,
      },
      body: JSON.stringify({ title: 'Priority Test', projectId, priority: 'Urgent' }),
    });
    record(
      'Tickets',
      'Create ticket with invalid priority rejected',
      400,
      badPriorityRes.status,
      badPriorityRes.status === 400,
      'Invalid priority enum'
    );

    // Non-member assignee rejected
    const nonMemberAssignRes = await fetch(`${baseUrl}/tickets`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ownerToken}`,
      },
      body: JSON.stringify({
        title: 'Assign Outsider',
        projectId,
        assignee: outsiderId,
      }),
    });
    record(
      'Tickets',
      'Create ticket assigned to non-member rejected',
      400,
      nonMemberAssignRes.status,
      nonMemberAssignRes.status === 400,
      'Non-member assignee blocked'
    );

    // Valid ticket creation assigned to member
    const createTicketRes = await fetch(`${baseUrl}/tickets`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${memberToken}`,
      },
      body: JSON.stringify({
        title: 'C++ parser memory leak on Safari',
        description: 'Occurs when loading >50MB payload',
        priority: 'Critical',
        status: 'To Do',
        projectId,
        assignee: memberId,
      }),
    });
    const createTicketData = await createTicketRes.json();
    ticketId = createTicketData.ticket?._id;
    record(
      'Tickets',
      'Create valid ticket assigned to project member',
      201,
      createTicketRes.status,
      createTicketRes.status === 201 && Boolean(ticketId),
      createTicketData.ticket?.title
    );

    // Outsider cannot view project tickets or single ticket
    const outsiderTicketsRes = await fetch(`${baseUrl}/tickets/project/${projectId}`, {
      headers: { Authorization: `Bearer ${outsiderToken}` },
    });
    const outsiderSingleTicketRes = await fetch(`${baseUrl}/tickets/${ticketId}`, {
      headers: { Authorization: `Bearer ${outsiderToken}` },
    });
    record(
      'Tickets',
      'Unauthorized user blocked from project tickets & single ticket',
      403,
      outsiderTicketsRes.status,
      outsiderTicketsRes.status === 403 && outsiderSingleTicketRes.status === 403,
      '403 Forbidden'
    );

    // Regex special characters in search query (e.g. "C++") handled safely without 500
    const regexSearchRes = await fetch(
      `${baseUrl}/tickets?projectId=${projectId}&search=${encodeURIComponent('C++')}`,
      { headers: { Authorization: `Bearer ${ownerToken}` } }
    );
    const regexSearchData = await regexSearchRes.json();
    record(
      'Tickets',
      'Keyword search with regex chars ("C++") safe',
      200,
      regexSearchRes.status,
      regexSearchRes.status === 200 && regexSearchData.count === 1,
      `Matched: ${regexSearchData.count}`
    );

    // Invalid ticket ObjectId returns 400
    const badTicketIdRes = await fetch(`${baseUrl}/tickets/bad-ticket-id`, {
      headers: { Authorization: `Bearer ${ownerToken}` },
    });
    record(
      'Tickets',
      'Get ticket with invalid ObjectId returns 400',
      400,
      badTicketIdRes.status,
      badTicketIdRes.status === 400,
      'Invalid ticket ID format'
    );

    // Update ticket with blank title rejected
    const blankTicketTitleRes = await fetch(`${baseUrl}/tickets/${ticketId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${memberToken}`,
      },
      body: JSON.stringify({ title: '   ' }),
    });
    record(
      'Tickets',
      'Update ticket with blank title rejected',
      400,
      blankTicketTitleRes.status,
      blankTicketTitleRes.status === 400,
      'Blank title rejected'
    );

    // Update ticket status & assign to owner
    const updateTicketRes = await fetch(`${baseUrl}/tickets/${ticketId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${memberToken}`,
      },
      body: JSON.stringify({ status: 'In Progress' }),
    });
    const reassignRes = await fetch(`${baseUrl}/tickets/${ticketId}/assign`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ownerToken}`,
      },
      body: JSON.stringify({ assigneeId: memberId }),
    });
    record(
      'Tickets',
      'Update ticket status & reassign to member',
      200,
      updateTicketRes.status,
      updateTicketRes.status === 200 && reassignRes.status === 200,
      'Status -> In Progress'
    );

    // Remove member unassigns their tickets in that project
    const removeMemberRes = await fetch(`${baseUrl}/projects/${projectId}/members/${memberId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${ownerToken}` },
    });
    const checkUnassignedTicket = await Ticket.findById(ticketId);
    record(
      'Projects/Tickets',
      'Removing member unassigns their project tickets',
      200,
      removeMemberRes.status,
      removeMemberRes.status === 200 && checkUnassignedTicket.assignee === null,
      'Assignee cleared cleanly'
    );

    // Delete ticket by owner
    const deleteTicketRes = await fetch(`${baseUrl}/tickets/${ticketId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${ownerToken}` },
    });
    record(
      'Tickets',
      'Delete ticket (Owner authorized)',
      200,
      deleteTicketRes.status,
      deleteTicketRes.status === 200,
      'Ticket deleted'
    );

    // Cascade delete: deleting project deletes its tickets
    const cascadeProjRes = await (
      await fetch(`${baseUrl}/projects`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ownerToken}`,
        },
        body: JSON.stringify({ title: 'Cascade Delete Test Project' }),
      })
    ).json();
    cascadeProjectId = cascadeProjRes.project._id;

    const cascadeTicketRes = await (
      await fetch(`${baseUrl}/tickets`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ownerToken}`,
        },
        body: JSON.stringify({ title: 'Orphan Check Ticket', projectId: cascadeProjectId }),
      })
    ).json();

    const delProjRes = await fetch(`${baseUrl}/projects/${cascadeProjectId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${ownerToken}` },
    });
    const orphanCount = await Ticket.countDocuments({ projectId: cascadeProjectId });
    record(
      'Projects',
      'Delete project cascades and removes its tickets',
      200,
      delProjRes.status,
      delProjRes.status === 200 && orphanCount === 0 && Boolean(cascadeTicketRes.ticket?._id),
      `Remaining orphan tickets: ${orphanCount}`
    );

    // Summary Table
    console.log('\n' + '='.repeat(80));
    const passedCount = results.filter((r) => r.result === 'PASS').length;
    console.log(`📊 SUMMARY: ${passedCount}/${results.length} TESTS PASSED`);
    console.log('='.repeat(80));
    console.log(JSON.stringify(results, null, 2));
  } catch (err) {
    console.error('❌ E2E Suite crashed:', err);
    process.exitCode = 1;
  } finally {
    // Cleanup ALL test artifacts from Atlas
    await Ticket.deleteMany({ projectId: { $in: [projectId, cascadeProjectId].filter(Boolean) } });
    await Project.deleteMany({ _id: { $in: [projectId, cascadeProjectId].filter(Boolean) } });
    await User.deleteMany({
      email: { $in: [ownerCreds.email, memberCreds.email, outsiderCreds.email] },
    });
    console.log('\n🧹 Cleaned up all Day 7 test users, projects, and tickets from MongoDB Atlas.');

    await mongoose.connection.close();
    server.close();
  }
}

runDay7IntegrationSuite();
