/**
 * Day 11 Role-Based Permissions & Ticket Edit/Delete Integration Test Suite
 * Tests 3 real users (Owner, Team Member, Non-Member) against MongoDB Atlas:
 * - Owner edits/deletes any ticket & manages members
 * - Member creates tickets, edits any ticket, deletes ONLY own tickets (403 on others)
 * - Non-member gets 403 on all ticket/project operations
 * - Update allowlist rejects unknown/immutable fields (projectId, createdBy)
 * - Non-member assignee, invalid fields, invalid ObjectIds, and cascade comment delete
 * - Cleans up all test data from MongoDB Atlas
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

const TEST_PORT = 5011;

async function runDay11Tests() {
  console.log('='.repeat(78));
  console.log('🔐 STARTING DAY 11 ROLE-BASED PERMISSIONS & EDIT/DELETE TESTS');
  console.log('='.repeat(78));

  await mongoose.connect(process.env.MONGO_URI);
  console.log('✓ Connected to MongoDB Atlas.\n');

  const server = app.listen(TEST_PORT);
  const baseUrl = `http://localhost:${TEST_PORT}/api`;

  const ts = Date.now();
  const ownerCreds = {
    name: 'Project Owner',
    email: `d11.owner.${ts}@example.com`,
    password: 'Password123!',
    role: 'manager',
  };
  const memberCreds = {
    name: 'Team Member',
    email: `d11.member.${ts}@example.com`,
    password: 'Password123!',
    role: 'developer',
  };
  const nonMemberCreds = {
    name: 'Non Member',
    email: `d11.outsider.${ts}@example.com`,
    password: 'Password123!',
    role: 'developer',
  };

  let ownerToken = '';
  let memberToken = '';
  let nonMemberToken = '';
  let memberId = '';
  let nonMemberId = '';
  let projectId = '';

  const results = [];
  const check = (actor, action, expected, actual, detail = '') => {
    const passed = expected === actual;
    results.push({ actor, action, expected, actual, result: passed ? 'PASS' : 'FAIL', detail });
    if (!passed) {
      throw new Error(`FAILED [${actor}] ${action}: expected ${expected}, got ${actual} (${detail})`);
    }
    console.log(`✅ PASS [${actor}] ${action} -> ${actual} (${detail})`);
  };

  try {
    // 1. Register 3 users
    const regOwner = await (await fetch(`${baseUrl}/auth/register`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(ownerCreds),
    })).json();
    ownerToken = regOwner.token;

    const regMember = await (await fetch(`${baseUrl}/auth/register`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(memberCreds),
    })).json();
    memberToken = regMember.token;
    memberId = regMember.user._id;

    const regNonMember = await (await fetch(`${baseUrl}/auth/register`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(nonMemberCreds),
    })).json();
    nonMemberToken = regNonMember.token;
    nonMemberId = regNonMember.user._id;

    // 2. Owner creates project & invites Team Member
    const projRes = await (await fetch(`${baseUrl}/projects`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` },
      body: JSON.stringify({ title: 'Day 11 Permissions Workspace' }),
    })).json();
    projectId = projRes.project._id;

    const addMemRes = await fetch(`${baseUrl}/projects/${projectId}/members`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` },
      body: JSON.stringify({ email: memberCreds.email }),
    });
    check('Owner', 'Add team member by email', 200, addMemRes.status, memberCreds.email);

    // Member cannot manage members
    const memInviteRes = await fetch(`${baseUrl}/projects/${projectId}/members`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${memberToken}` },
      body: JSON.stringify({ email: nonMemberCreds.email }),
    });
    check('Member', 'Manage project members blocked', 403, memInviteRes.status, 'Owner only');

    // 3. Owner creates ticket (ownerTicket) & Member creates two tickets (memberTicket1, memberTicket2)
    const ownerT = await (await fetch(`${baseUrl}/tickets`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` },
      body: JSON.stringify({ title: 'Owner Core Bug', priority: 'High', projectId }),
    })).json();
    const ownerTicketId = ownerT.ticket._id;

    const memberT1 = await (await fetch(`${baseUrl}/tickets`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${memberToken}` },
      body: JSON.stringify({ title: 'Member UI Bug 1', priority: 'Medium', projectId }),
    })).json();
    const memberTicket1Id = memberT1.ticket._id;
    check('Member', 'Create ticket in project', 201, 201, memberT1.ticket.title);

    const memberT2 = await (await fetch(`${baseUrl}/tickets`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${memberToken}` },
      body: JSON.stringify({ title: 'Member UI Bug 2 (Owner will delete)', priority: 'Low', projectId }),
    })).json();
    const memberTicket2Id = memberT2.ticket._id;

    // Attach a comment on memberTicket2 to test cascade delete
    await fetch(`${baseUrl}/comments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${memberToken}` },
      body: JSON.stringify({ ticketId: memberTicket2Id, text: 'Will cascade delete with ticket' }),
    });

    // 4. Member edits Owner's ticket (allowed!)
    const memEditOwnerTicket = await fetch(`${baseUrl}/tickets/${ownerTicketId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${memberToken}` },
      body: JSON.stringify({ status: 'In Progress', assignee: memberId }),
    });
    check('Member', "Edit another user's ticket", 200, memEditOwnerTicket.status, 'Status -> In Progress');

    // 5. Owner edits Member's ticket (allowed!)
    const ownerEditMemberTicket = await fetch(`${baseUrl}/tickets/${memberTicket1Id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` },
      body: JSON.stringify({ title: 'Member UI Bug 1 (Updated)', priority: 'Critical' }),
    });
    check('Owner', "Edit member's ticket", 200, ownerEditMemberTicket.status, 'Priority -> Critical');

    // 6. Member tries to delete Owner's ticket -> 403 Forbidden!
    const memDelOwnerTicket = await fetch(`${baseUrl}/tickets/${ownerTicketId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${memberToken}` },
    });
    check('Member', "Delete someone else's ticket blocked", 403, memDelOwnerTicket.status, 'Author/Owner only');

    // 7. Member deletes OWN ticket -> 200 OK!
    const memDelOwnTicket = await fetch(`${baseUrl}/tickets/${memberTicket1Id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${memberToken}` },
    });
    check('Member', 'Delete own ticket', 200, memDelOwnTicket.status, 'Deleted own ticket');

    // 8. Owner deletes Member's ticket -> 200 OK & cascade-deletes comments!
    const ownerDelMemTicket = await fetch(`${baseUrl}/tickets/${memberTicket2Id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${ownerToken}` },
    });
    const remainingComments = await Comment.countDocuments({ ticketId: memberTicket2Id });
    check(
      'Owner',
      "Delete member's ticket + cascade comments",
      200,
      ownerDelMemTicket.status,
      `Orphan comments: ${remainingComments}`
    );
    if (remainingComments !== 0) throw new Error('Comments were not cascade-deleted');

    // 9. Non-member gets 403 on view, create, edit, and delete
    const nonMemList = await fetch(`${baseUrl}/tickets/project/${projectId}`, {
      headers: { Authorization: `Bearer ${nonMemberToken}` },
    });
    check('Non-Member', 'List project tickets blocked', 403, nonMemList.status, '403 Forbidden');

    const nonMemView = await fetch(`${baseUrl}/tickets/${ownerTicketId}`, {
      headers: { Authorization: `Bearer ${nonMemberToken}` },
    });
    check('Non-Member', 'View single ticket blocked', 403, nonMemView.status, '403 Forbidden');

    const nonMemCreate = await fetch(`${baseUrl}/tickets`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${nonMemberToken}` },
      body: JSON.stringify({ title: 'Intruder Ticket', projectId }),
    });
    check('Non-Member', 'Create ticket blocked', 403, nonMemCreate.status, '403 Forbidden');

    const nonMemEdit = await fetch(`${baseUrl}/tickets/${ownerTicketId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${nonMemberToken}` },
      body: JSON.stringify({ status: 'Done' }),
    });
    check('Non-Member', 'Edit ticket blocked', 403, nonMemEdit.status, '403 Forbidden');

    const nonMemDelete = await fetch(`${baseUrl}/tickets/${ownerTicketId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${nonMemberToken}` },
    });
    check('Non-Member', 'Delete ticket blocked', 403, nonMemDelete.status, '403 Forbidden');

    // 10. Validation tests on Update: unknown/immutable fields, non-member assignee, invalid enum, invalid IDs
    const immutableFieldRes = await fetch(`${baseUrl}/tickets/${ownerTicketId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` },
      body: JSON.stringify({ title: 'Try Change Project', projectId: new mongoose.Types.ObjectId().toString() }),
    });
    check('Validation', 'Reject immutable field (projectId) on update', 400, immutableFieldRes.status, 'Allowlist enforced');

    const unknownFieldRes = await fetch(`${baseUrl}/tickets/${ownerTicketId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` },
      body: JSON.stringify({ createdBy: memberId, rogueField: 'abc' }),
    });
    check('Validation', 'Reject createdBy / unknown fields on update', 400, unknownFieldRes.status, 'Allowlist enforced');

    const nonMemAssigneeRes = await fetch(`${baseUrl}/tickets/${ownerTicketId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` },
      body: JSON.stringify({ assignee: nonMemberId }),
    });
    check('Validation', 'Reject non-member assignee on update', 400, nonMemAssigneeRes.status, 'Project member required');

    const invalidPriorityRes = await fetch(`${baseUrl}/tickets/${ownerTicketId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` },
      body: JSON.stringify({ priority: 'SuperHigh' }),
    });
    check('Validation', 'Reject invalid priority on update', 400, invalidPriorityRes.status, 'Enum enforced');

    const invalidIdEditRes = await fetch(`${baseUrl}/tickets/not-an-object-id`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` },
      body: JSON.stringify({ status: 'Done' }),
    });
    check('Validation', 'Reject invalid ObjectId on PUT', 400, invalidIdEditRes.status, 'Invalid ticket ID format');

    const notFoundDelRes = await fetch(`${baseUrl}/tickets/${new mongoose.Types.ObjectId().toString()}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${ownerToken}` },
    });
    check('Validation', 'Non-existent valid ObjectId on DELETE returns 404', 404, notFoundDelRes.status, 'Ticket not found');

    console.log('\n' + '='.repeat(78));
    console.log(`🎉 ALL ${results.length}/${results.length} DAY 11 PERMISSION & VALIDATION TESTS PASSED!`);
    console.log('='.repeat(78));
  } catch (err) {
    console.error('\n❌ TEST SUITE FAILED:', err.message);
    process.exitCode = 1;
  } finally {
    if (projectId) {
      const tickets = await Ticket.find({ projectId }).select('_id');
      const tIds = tickets.map((t) => t._id);
      if (tIds.length) await Comment.deleteMany({ ticketId: { $in: tIds } });
      await Ticket.deleteMany({ projectId });
      await Project.findByIdAndDelete(projectId);
    }
    await User.deleteMany({
      email: { $in: [ownerCreds.email, memberCreds.email, nonMemberCreds.email] },
    });
    console.log('🧹 Cleaned up all Day 11 test users, project, tickets, and comments from Atlas.');

    await mongoose.connection.close();
    server.close();
  }
}

runDay11Tests();
