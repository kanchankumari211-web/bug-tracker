/**
 * Day 9 Comment API Integration Test Runner
 * Tests Comment creation, threaded replies, chronological listing,
 * project membership access rules, author/owner delete rules, invalid ObjectIds,
 * cascade deletion when ticket is deleted, and cleans up all test data.
 */
require('dotenv').config();
const mongoose = require('mongoose');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');

const authRoutes = require('./routes/authRoutes');
const projectRoutes = require('./routes/projectRoutes');
const ticketRoutes = require('./routes/ticketRoutes');
const commentRoutes = require('./routes/commentRoutes');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');

const User = require('./models/User');
const Project = require('./models/Project');
const Ticket = require('./models/Ticket');
const Comment = require('./models/Comment');

const app = express();
app.use(helmet());
app.use(cors());
app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/tickets', ticketRoutes);
app.use('/api/comments', commentRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

const TEST_PORT = 5009;

async function runCommentTests() {
  console.log('='.repeat(72));
  console.log('💬 STARTING DAY 9 THREADED COMMENTS API TERMINAL TESTS');
  console.log('='.repeat(72));

  await mongoose.connect(process.env.MONGO_URI);
  console.log('✓ Connected to MongoDB Atlas.\n');

  const server = app.listen(TEST_PORT);
  const baseUrl = `http://localhost:${TEST_PORT}/api`;

  const ts = Date.now();
  const ownerCreds = {
    name: 'Project Owner',
    email: `c.owner.${ts}@example.com`,
    password: 'Password123!',
    role: 'manager',
  };
  const memberACreds = {
    name: 'Member Alpha',
    email: `c.memberA.${ts}@example.com`,
    password: 'Password123!',
    role: 'developer',
  };
  const memberBCreds = {
    name: 'Member Beta',
    email: `c.memberB.${ts}@example.com`,
    password: 'Password123!',
    role: 'developer',
  };
  const outsiderCreds = {
    name: 'Outsider User',
    email: `c.outsider.${ts}@example.com`,
    password: 'Password123!',
    role: 'developer',
  };

  let ownerToken = '';
  let memberAToken = '';
  let memberBToken = '';
  let outsiderToken = '';
  let projectId = '';
  let ticketId = '';
  let otherTicketId = '';

  const assert = (cond, label, detail = '') => {
    if (!cond) throw new Error(`FAILED: ${label} (${detail})`);
    console.log(`✅ PASS: ${label}${detail ? ` -> ${detail}` : ''}`);
  };

  try {
    // Setup users
    const regOwner = await (await fetch(`${baseUrl}/auth/register`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(ownerCreds),
    })).json();
    ownerToken = regOwner.token;

    const regA = await (await fetch(`${baseUrl}/auth/register`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(memberACreds),
    })).json();
    memberAToken = regA.token;

    const regB = await (await fetch(`${baseUrl}/auth/register`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(memberBCreds),
    })).json();
    memberBToken = regB.token;

    const regOut = await (await fetch(`${baseUrl}/auth/register`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(outsiderCreds),
    })).json();
    outsiderToken = regOut.token;

    // Setup project + add members
    const projRes = await (await fetch(`${baseUrl}/projects`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` },
      body: JSON.stringify({ title: 'Comments QA Project' }),
    })).json();
    projectId = projRes.project._id;

    for (const email of [memberACreds.email, memberBCreds.email]) {
      await fetch(`${baseUrl}/projects/${projectId}/members`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` },
        body: JSON.stringify({ email }),
      });
    }

    // Create 2 tickets
    const t1 = await (await fetch(`${baseUrl}/tickets`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` },
      body: JSON.stringify({ title: 'Primary Ticket', projectId }),
    })).json();
    ticketId = t1.ticket._id;

    const t2 = await (await fetch(`${baseUrl}/tickets`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` },
      body: JSON.stringify({ title: 'Secondary Ticket', projectId }),
    })).json();
    otherTicketId = t2.ticket._id;

    // 1. Validation: Empty text & Invalid ticketId
    const emptyRes = await fetch(`${baseUrl}/comments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${memberAToken}` },
      body: JSON.stringify({ ticketId, text: '   ' }),
    });
    assert(emptyRes.status === 400, 'Reject empty comment text (400)');

    const badIdRes = await fetch(`${baseUrl}/comments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${memberAToken}` },
      body: JSON.stringify({ ticketId: 'invalid-id-99', text: 'Hello' }),
    });
    assert(badIdRes.status === 400, 'Reject invalid ticketId format (400)');

    const overMaxRes = await fetch(`${baseUrl}/comments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${memberAToken}` },
      body: JSON.stringify({ ticketId, text: 'x'.repeat(1001) }),
    });
    assert(overMaxRes.status === 400, 'Reject comment >1000 chars (400)');

    // 2. Non-member blocked from posting & reading comments
    const outsiderPostRes = await fetch(`${baseUrl}/comments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${outsiderToken}` },
      body: JSON.stringify({ ticketId, text: 'Intrusion comment' }),
    });
    assert(outsiderPostRes.status === 403, 'Outsider blocked from posting comment (403)');

    const outsiderGetRes = await fetch(`${baseUrl}/comments/ticket/${ticketId}`, {
      headers: { Authorization: `Bearer ${outsiderToken}` },
    });
    assert(outsiderGetRes.status === 403, 'Outsider blocked from reading comments (403)');

    // 3. Member A posts top-level comment
    const c1Res = await fetch(`${baseUrl}/comments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${memberAToken}` },
      body: JSON.stringify({ ticketId, text: 'Investigating root cause on iOS Safari.' }),
    });
    const c1Data = await c1Res.json();
    const comment1Id = c1Data.comment?._id;
    assert(
      c1Res.status === 201 && c1Data.comment?.userId?.name === memberACreds.name,
      'Member A posts top-level comment (201)',
      `Author: ${c1Data.comment?.userId?.name}`
    );

    // 4. Member B posts threaded reply to Comment 1
    const c2Res = await fetch(`${baseUrl}/comments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${memberBToken}` },
      body: JSON.stringify({
        ticketId,
        text: 'Confirmed on iPhone 15! Check viewport meta.',
        parentId: comment1Id,
      }),
    });
    const c2Data = await c2Res.json();
    const reply1Id = c2Data.comment?._id;
    assert(
      c2Res.status === 201 && c2Data.comment?.parentId === comment1Id,
      'Member B posts threaded reply (201)',
      `parentId: ${reply1Id ? comment1Id : ''}`
    );

    // 5. Cross-ticket parentId rejected
    const crossTicketRes = await fetch(`${baseUrl}/comments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` },
      body: JSON.stringify({
        ticketId: otherTicketId,
        text: 'Cross-ticket reply attempt',
        parentId: comment1Id,
      }),
    });
    assert(crossTicketRes.status === 400, 'Reject parentId belonging to a different ticket (400)');

    // 6. List comments sorted oldest first
    const listRes = await fetch(`${baseUrl}/comments/ticket/${ticketId}`, {
      headers: { Authorization: `Bearer ${ownerToken}` },
    });
    const listData = await listRes.json();
    assert(
      listRes.status === 200 &&
        listData.count === 2 &&
        listData.comments[0]._id === comment1Id &&
        listData.comments[1]._id === reply1Id,
      'List comments sorted oldest first (200)',
      `Count: ${listData.count}`
    );

    // 7. Invalid comment ID on GET & DELETE
    const badGetRes = await fetch(`${baseUrl}/comments/ticket/not-an-id`, {
      headers: { Authorization: `Bearer ${ownerToken}` },
    });
    assert(badGetRes.status === 400, 'GET comments with invalid ticketId returns 400');

    const badDelRes = await fetch(`${baseUrl}/comments/not-an-id`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${ownerToken}` },
    });
    assert(badDelRes.status === 400, 'DELETE comment with invalid ID returns 400');

    // 8. Delete permission check: Member B cannot delete Member A's comment
    const unauthDelRes = await fetch(`${baseUrl}/comments/${comment1Id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${memberBToken}` },
    });
    assert(unauthDelRes.status === 403, 'Member B blocked from deleting Member A comment (403)');

    // 9. Project Owner deletes Member A's comment -> cascades to Member B's reply
    const ownerDelRes = await fetch(`${baseUrl}/comments/${comment1Id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${ownerToken}` },
    });
    const remainingAfterDel = await Comment.countDocuments({ ticketId });
    assert(
      ownerDelRes.status === 200 && remainingAfterDel === 0,
      'Project Owner deletes parent comment & cascades to replies (200)',
      `Remaining comments: ${remainingAfterDel}`
    );

    // 10. Cascade delete comments when a ticket is deleted
    await fetch(`${baseUrl}/comments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${memberAToken}` },
      body: JSON.stringify({ ticketId, text: 'Comment to be cascaded on ticket delete' }),
    });
    const delTicketRes = await fetch(`${baseUrl}/tickets/${ticketId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${ownerToken}` },
    });
    const orphanComments = await Comment.countDocuments({ ticketId });
    assert(
      delTicketRes.status === 200 && orphanComments === 0,
      'Deleting ticket cascade-deletes all its comments (200)',
      `Orphan comments: ${orphanComments}`
    );

    console.log('\n' + '='.repeat(72));
    console.log('🎉 ALL 13 DAY 9 COMMENT API TESTS PASSED SUCCESSFULLY!');
    console.log('='.repeat(72));
  } catch (err) {
    console.error('\n❌ COMMENT TEST FAILED:', err.message);
    process.exitCode = 1;
  } finally {
    await Comment.deleteMany({ ticketId: { $in: [ticketId, otherTicketId].filter(Boolean) } });
    if (projectId) await Ticket.deleteMany({ projectId });
    if (projectId) await Project.findByIdAndDelete(projectId);
    await User.deleteMany({
      email: { $in: [ownerCreds.email, memberACreds.email, memberBCreds.email, outsiderCreds.email] },
    });
    console.log('🧹 Cleaned up all Day 9 test users, project, tickets, and comments from Atlas.');

    await mongoose.connection.close();
    server.close();
  }
}

runCommentTests();
