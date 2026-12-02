/**
 * Day 10 Filtering, Search & Sorting API Test Runner
 * Tests individual and combined filters (status, priority, assignee, unassigned, search),
 * special regex characters like "(", sorting (newest, oldest, priority),
 * invalid parameter validations, non-member access control, and Atlas cleanup.
 */
require('dotenv').config();
const mongoose = require('mongoose');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');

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

app.use('/api/auth', authRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/tickets', ticketRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

const TEST_PORT = 5010;

async function runFilterTests() {
  console.log('='.repeat(72));
  console.log('🔍 STARTING DAY 10 FILTERING, SEARCH & SORT API TESTS');
  console.log('='.repeat(72));

  await mongoose.connect(process.env.MONGO_URI);
  console.log('✓ Connected to MongoDB Atlas.\n');

  const server = app.listen(TEST_PORT);
  const baseUrl = `http://localhost:${TEST_PORT}/api`;

  const ts = Date.now();
  const ownerCreds = {
    name: 'Filter Owner',
    email: `f.owner.${ts}@example.com`,
    password: 'Password123!',
    role: 'manager',
  };
  const memberCreds = {
    name: 'Filter Member',
    email: `f.member.${ts}@example.com`,
    password: 'Password123!',
    role: 'developer',
  };
  const outsiderCreds = {
    name: 'Filter Outsider',
    email: `f.outsider.${ts}@example.com`,
    password: 'Password123!',
    role: 'developer',
  };

  let ownerToken = '';
  let memberId = '';
  let outsiderToken = '';
  let projectId = '';

  const assert = (cond, label, detail = '') => {
    if (!cond) throw new Error(`FAILED: ${label} (${detail})`);
    console.log(`✅ PASS: ${label}${detail ? ` -> ${detail}` : ''}`);
  };

  try {
    // 1. Setup users & project
    const regOwner = await (await fetch(`${baseUrl}/auth/register`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(ownerCreds),
    })).json();
    ownerToken = regOwner.token;

    const regMember = await (await fetch(`${baseUrl}/auth/register`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(memberCreds),
    })).json();
    memberId = regMember.user._id;

    const regOutsider = await (await fetch(`${baseUrl}/auth/register`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(outsiderCreds),
    })).json();
    outsiderToken = regOutsider.token;

    const proj = await (await fetch(`${baseUrl}/projects`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` },
      body: JSON.stringify({ title: 'Filter QA Project' }),
    })).json();
    projectId = proj.project._id;

    await fetch(`${baseUrl}/projects/${projectId}/members`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` },
      body: JSON.stringify({ email: memberCreds.email }),
    });

    // 2. Seed 4 diverse tickets sequentially so timestamps are distinct
    const seedPayloads = [
      {
        title: 'Low UI spacing fix',
        description: 'Padding issue in sidebar footer',
        priority: 'Low',
        status: 'Done',
        assignee: null,
        projectId,
      },
      {
        title: 'Auth crash when parsing (nested) token',
        description: 'Occurs on Safari mobile login',
        priority: 'Critical',
        status: 'To Do',
        assignee: memberId,
        projectId,
      },
      {
        title: 'Checkout spinner missing',
        description: 'Payment button lacks loader while calling Stripe API',
        priority: 'Medium',
        status: 'To Do',
        assignee: null,
        projectId,
      },
      {
        title: 'Cart discount overflow',
        description: 'Coupon code applies twice on refresh',
        priority: 'High',
        status: 'In Progress',
        assignee: memberId,
        projectId,
      },
    ];

    const createdIds = [];
    for (const p of seedPayloads) {
      const r = await (await fetch(`${baseUrl}/tickets`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` },
        body: JSON.stringify(p),
      })).json();
      createdIds.push(r.ticket._id);
    }

    const headers = { Authorization: `Bearer ${ownerToken}` };

    // Test A: Status filter alone
    const statusRes = await (await fetch(`${baseUrl}/tickets/project/${projectId}?status=To%20Do`, { headers })).json();
    assert(statusRes.count === 2, 'Filter by status="To Do"', `count=${statusRes.count}`);

    // Test B: Priority filter alone
    const prioRes = await (await fetch(`${baseUrl}/tickets/project/${projectId}?priority=Critical`, { headers })).json();
    assert(
      prioRes.count === 1 && prioRes.tickets[0].priority === 'Critical',
      'Filter by priority="Critical"',
      `title="${prioRes.tickets[0]?.title}"`
    );

    // Test C: Assignee filter by member ID
    const memberFilterRes = await (await fetch(`${baseUrl}/tickets/project/${projectId}?assignee=${memberId}`, { headers })).json();
    assert(memberFilterRes.count === 2, 'Filter by assignee=<memberId>', `count=${memberFilterRes.count}`);

    // Test D: Assignee filter = "unassigned"
    const unassignedRes = await (await fetch(`${baseUrl}/tickets/project/${projectId}?assignee=unassigned`, { headers })).json();
    assert(
      unassignedRes.count === 2 && unassignedRes.tickets.every((t) => t.assignee === null),
      'Filter by assignee="unassigned"',
      `count=${unassignedRes.count}`
    );

    // Test E: Keyword search matching description (case-insensitive)
    const descSearchRes = await (await fetch(`${baseUrl}/tickets/project/${projectId}?search=STRIPE`, { headers })).json();
    assert(
      descSearchRes.count === 1 && descSearchRes.tickets[0].title === 'Checkout spinner missing',
      'Case-insensitive search matches description ("STRIPE")',
      `title="${descSearchRes.tickets[0]?.title}"`
    );

    // Test F: Keyword search with special regex character "("
    const parenSearchRes = await fetch(
      `${baseUrl}/tickets/project/${projectId}?search=${encodeURIComponent('(nested)')}`,
      { headers }
    );
    const parenData = await parenSearchRes.json();
    assert(
      parenSearchRes.status === 200 && parenData.count === 1,
      'Search with special regex characters "(nested)" works safely',
      `count=${parenData.count}`
    );

    // Test F2: Single unmatched "(" character does not crash regex engine
    const singleParenRes = await fetch(
      `${baseUrl}/tickets/project/${projectId}?search=${encodeURIComponent('(')}`,
      { headers }
    );
    const singleParenData = await singleParenRes.json();
    assert(
      singleParenRes.status === 200 && singleParenData.count === 1,
      'Single "(" search character escaped safely (200)',
      `count=${singleParenData.count}`
    );

    // Test G: Combined filters (status + priority + search)
    const comboRes = await (
      await fetch(
        `${baseUrl}/tickets/project/${projectId}?status=To%20Do&priority=Medium&search=loader`,
        { headers }
      )
    ).json();
    assert(
      comboRes.count === 1 && comboRes.tickets[0].title === 'Checkout spinner missing',
      'Combined filters (status + priority + search)',
      `title="${comboRes.tickets[0]?.title}"`
    );

    // Test H: Sorting - oldest, newest, priority
    const oldestRes = await (await fetch(`${baseUrl}/tickets/project/${projectId}?sort=oldest`, { headers })).json();
    assert(
      oldestRes.tickets[0]._id === createdIds[0] && oldestRes.tickets[3]._id === createdIds[3],
      'Sort=oldest returns earliest ticket first',
      `first="${oldestRes.tickets[0].title}"`
    );

    const newestRes = await (await fetch(`${baseUrl}/tickets/project/${projectId}?sort=newest`, { headers })).json();
    assert(
      newestRes.tickets[0]._id === createdIds[3] && newestRes.tickets[3]._id === createdIds[0],
      'Sort=newest returns latest ticket first',
      `first="${newestRes.tickets[0].title}"`
    );

    const sortPrioRes = await (await fetch(`${baseUrl}/tickets/project/${projectId}?sort=priority`, { headers })).json();
    const prioOrder = sortPrioRes.tickets.map((t) => t.priority);
    assert(
      JSON.stringify(prioOrder) === JSON.stringify(['Critical', 'High', 'Medium', 'Low']),
      'Sort=priority orders Critical -> High -> Medium -> Low',
      prioOrder.join(' > ')
    );

    // Test I: Invalid filter / sort values & invalid assignee ObjectId
    const badStatusRes = await fetch(`${baseUrl}/tickets/project/${projectId}?status=Archived`, { headers });
    assert(badStatusRes.status === 400, 'Reject invalid status query (400)');

    const badPriorityRes = await fetch(`${baseUrl}/tickets/project/${projectId}?priority=Extreme`, { headers });
    assert(badPriorityRes.status === 400, 'Reject invalid priority query (400)');

    const badAssigneeRes = await fetch(`${baseUrl}/tickets/project/${projectId}?assignee=bad-id-123`, { headers });
    assert(badAssigneeRes.status === 400, 'Reject invalid assignee ObjectId (400)');

    const badSortRes = await fetch(`${baseUrl}/tickets/project/${projectId}?sort=alphabetical`, { headers });
    assert(badSortRes.status === 400, 'Reject invalid sort query (400)');

    // Test J: Outsider blocked (403)
    const outsiderRes = await fetch(`${baseUrl}/tickets/project/${projectId}?status=To%20Do`, {
      headers: { Authorization: `Bearer ${outsiderToken}` },
    });
    assert(outsiderRes.status === 403, 'Non-member blocked from filtered tickets (403)');

    console.log('\n' + '='.repeat(72));
    console.log('🎉 ALL 16 DAY 10 FILTERING & SEARCH API TESTS PASSED!');
    console.log('='.repeat(72));
  } catch (err) {
    console.error('\n❌ FILTER TEST FAILED:', err.message);
    process.exitCode = 1;
  } finally {
    if (projectId) await Ticket.deleteMany({ projectId });
    if (projectId) await Project.findByIdAndDelete(projectId);
    await User.deleteMany({
      email: { $in: [ownerCreds.email, memberCreds.email, outsiderCreds.email] },
    });
    console.log('🧹 Cleaned up all Day 10 test users, project, and tickets from Atlas.');

    await mongoose.connection.close();
    server.close();
  }
}

runFilterTests();
