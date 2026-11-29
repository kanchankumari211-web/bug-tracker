/**
 * Automated Ticket Management API Test Runner
 * Tests Ticket creation, project membership rules, assignee restrictions,
 * priority/status validations, filtering, updates, assignments, and deletion.
 */
require('dotenv').config();
const mongoose = require('mongoose');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const authRoutes = require('./routes/authRoutes');
const projectRoutes = require('./routes/projectRoutes');
const ticketRoutes = require('./routes/ticketRoutes');
const healthRoutes = require('./routes/healthRoutes');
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

const TEST_PORT = 5003;

async function runTicketTests() {
  console.log('='.repeat(72));
  console.log('🚀 STARTING DAY 4 TICKET MODEL & API TERMINAL TESTS (Jira Bug Tracker)');
  console.log('='.repeat(72));

  await mongoose.connect(process.env.MONGO_URI);
  console.log('✓ Connected to MongoDB Atlas successfully.\n');

  const server = app.listen(TEST_PORT);
  const baseUrl = `http://localhost:${TEST_PORT}/api`;

  const timestamp = Date.now();
  const ownerUser = {
    name: 'Dev Lead (Owner)',
    email: `lead.owner.${timestamp}@example.com`,
    password: 'Password123!',
    role: 'manager',
  };

  const memberUser = {
    name: 'Frontend Engineer',
    email: `fe.member.${timestamp}@example.com`,
    password: 'Password123!',
    role: 'developer',
  };

  const outsiderUser = {
    name: 'Unauthorized Stranger',
    email: `stranger.${timestamp}@example.com`,
    password: 'Password123!',
    role: 'developer',
  };

  let ownerToken = '';
  let memberToken = '';
  let outsiderToken = '';
  let memberUserId = '';
  let outsiderUserId = '';
  let createdProjectId = '';
  let testTicketId = '';

  try {
    // 1. Setup test users
    const regOwner = await (await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(ownerUser),
    })).json();
    ownerToken = regOwner.token;

    const regMember = await (await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(memberUser),
    })).json();
    memberToken = regMember.token;
    memberUserId = regMember.user._id;

    const regOutsider = await (await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(outsiderUser),
    })).json();
    outsiderToken = regOutsider.token;
    outsiderUserId = regOutsider.user._id;

    // 2. Setup test project & invite member
    const projRes = await (await fetch(`${baseUrl}/projects`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ownerToken}`,
      },
      body: JSON.stringify({
        title: 'Core Platform v2.0',
        description: 'Next-gen enterprise issue tracker',
      }),
    })).json();
    createdProjectId = projRes.project._id;

    await fetch(`${baseUrl}/projects/${createdProjectId}/members`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ownerToken}`,
      },
      body: JSON.stringify({ email: memberUser.email }),
    });

    console.log(`✓ Project created: "${projRes.project.title}" (ID: ${createdProjectId})`);
    console.log(`✓ Teammate (${memberUser.email}) joined the project team.\n`);

    // -------------------------------------------------------------
    // TEST 1: Create Ticket by Team Member
    // -------------------------------------------------------------
    console.log('▶ [TEST 1] POST /api/tickets (Create Ticket by Project Member)');
    const ticketPayload = {
      title: 'Fix OAuth token refresh race condition',
      description: 'Multiple simultaneous requests trigger 401 token refresh collisions',
      priority: 'High',
      status: 'To Do',
      projectId: createdProjectId,
      assignee: memberUserId,
    };
    const createRes = await fetch(`${baseUrl}/tickets`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${memberToken}`,
      },
      body: JSON.stringify(ticketPayload),
    });
    const createData = await createRes.json();
    console.log(`  Status Code: ${createRes.status} ${createRes.statusText}`);
    console.log(`  Ticket ID: ${createData.ticket?._id}`);
    console.log(`  Assignee: ${createData.ticket?.assignee?.name} (${createData.ticket?.assignee?.email})`);
    console.log(`  Created By: ${createData.ticket?.createdBy?.name}`);

    if (createRes.status === 201 && createData.ticket?._id) {
      testTicketId = createData.ticket._id;
      console.log('  PASS: Ticket created successfully with populated references.\n');
    } else {
      throw new Error(`Create ticket failed: ${JSON.stringify(createData)}`);
    }

    // -------------------------------------------------------------
    // TEST 2: Access Rule: Outsider Cannot Create Ticket
    // -------------------------------------------------------------
    console.log('▶ [TEST 2] POST /api/tickets (Attempt creation by outsider)');
    const outsiderCreateRes = await fetch(`${baseUrl}/tickets`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${outsiderToken}`,
      },
      body: JSON.stringify({
        title: 'Unauthorized Intrusion Ticket',
        projectId: createdProjectId,
      }),
    });
    const outsiderCreateData = await outsiderCreateRes.json();
    console.log(`  Status Code: ${outsiderCreateRes.status} ${outsiderCreateRes.statusText}`);
    console.log(`  Response:`, JSON.stringify(outsiderCreateData, null, 2));

    if (outsiderCreateRes.status === 403) {
      console.log('  PASS: Non-member ticket creation blocked with 403 Forbidden.\n');
    } else {
      throw new Error('Outsider ticket creation was not blocked');
    }

    // -------------------------------------------------------------
    // TEST 3: Validation: Invalid Priority Value
    // -------------------------------------------------------------
    console.log('▶ [TEST 3] POST /api/tickets (Validate Priority enum)');
    const invalidPriorityRes = await fetch(`${baseUrl}/tickets`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ownerToken}`,
      },
      body: JSON.stringify({
        title: 'Invalid Priority Test',
        priority: 'SuperUrgent', // Invalid
        projectId: createdProjectId,
      }),
    });
    const invalidPriorityData = await invalidPriorityRes.json();
    console.log(`  Status Code: ${invalidPriorityRes.status} ${invalidPriorityRes.statusText}`);
    console.log(`  Response:`, JSON.stringify(invalidPriorityData, null, 2));

    if (invalidPriorityRes.status === 400 && invalidPriorityData.message.includes('Invalid priority')) {
      console.log('  PASS: Correctly rejected invalid priority value.\n');
    } else {
      throw new Error('Invalid priority check failed');
    }

    // -------------------------------------------------------------
    // TEST 4: Validation: Invalid Status Value
    // -------------------------------------------------------------
    console.log('▶ [TEST 4] POST /api/tickets (Validate Status enum)');
    const invalidStatusRes = await fetch(`${baseUrl}/tickets`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ownerToken}`,
      },
      body: JSON.stringify({
        title: 'Invalid Status Test',
        status: 'ClosedPermanently', // Invalid
        projectId: createdProjectId,
      }),
    });
    const invalidStatusData = await invalidStatusRes.json();
    console.log(`  Status Code: ${invalidStatusRes.status} ${invalidStatusRes.statusText}`);
    console.log(`  Response:`, JSON.stringify(invalidStatusData, null, 2));

    if (invalidStatusRes.status === 400 && invalidStatusData.message.includes('Invalid status')) {
      console.log('  PASS: Correctly rejected invalid status value.\n');
    } else {
      throw new Error('Invalid status check failed');
    }

    // -------------------------------------------------------------
    // TEST 5: Assignee Rule: Assignee Must Be a Project Member
    // -------------------------------------------------------------
    console.log('▶ [TEST 5] POST /api/tickets (Assignee non-member check)');
    const invalidAssigneeRes = await fetch(`${baseUrl}/tickets`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ownerToken}`,
      },
      body: JSON.stringify({
        title: 'Assign to outsider test',
        projectId: createdProjectId,
        assignee: outsiderUserId, // Outsider is not in the project!
      }),
    });
    const invalidAssigneeData = await invalidAssigneeRes.json();
    console.log(`  Status Code: ${invalidAssigneeRes.status} ${invalidAssigneeRes.statusText}`);
    console.log(`  Response:`, JSON.stringify(invalidAssigneeData, null, 2));

    if (invalidAssigneeRes.status === 400 && invalidAssigneeData.message.includes('team member of this project')) {
      console.log('  PASS: Assignee non-member blocked with clear error message.\n');
    } else {
      throw new Error('Assignee non-member check failed');
    }

    // -------------------------------------------------------------
    // TEST 6: List Tickets by Project (Project Member)
    // -------------------------------------------------------------
    console.log('▶ [TEST 6] GET /api/tickets/project/:projectId (List tickets)');
    const listRes = await fetch(`${baseUrl}/tickets/project/${createdProjectId}`, {
      headers: { Authorization: `Bearer ${memberToken}` },
    });
    const listData = await listRes.json();
    console.log(`  Status Code: ${listRes.status} ${listRes.statusText}`);
    console.log(`  Tickets Count: ${listData.count}`);

    if (listRes.status === 200 && listData.tickets?.length > 0) {
      console.log('  PASS: Successfully listed tickets for project member.\n');
    } else {
      throw new Error('List tickets failed');
    }

    // -------------------------------------------------------------
    // TEST 7: List Tickets by Project (Outsider Blocked)
    // -------------------------------------------------------------
    console.log('▶ [TEST 7] GET /api/tickets/project/:projectId (Outsider blocked)');
    const outsiderListRes = await fetch(`${baseUrl}/tickets/project/${createdProjectId}`, {
      headers: { Authorization: `Bearer ${outsiderToken}` },
    });
    const outsiderListData = await outsiderListRes.json();
    console.log(`  Status Code: ${outsiderListRes.status} ${outsiderListRes.statusText}`);
    console.log(`  Response:`, JSON.stringify(outsiderListData, null, 2));

    if (outsiderListRes.status === 403) {
      console.log('  PASS: Outsider prevented from reading project tickets.\n');
    } else {
      throw new Error('Outsider list tickets was not blocked');
    }

    // -------------------------------------------------------------
    // TEST 8: Query Filter & Keyword Search
    // -------------------------------------------------------------
    console.log('▶ [TEST 8] GET /api/tickets?projectId=...&priority=High&search=OAuth');
    const filterRes = await fetch(
      `${baseUrl}/tickets?projectId=${createdProjectId}&priority=High&search=OAuth`,
      { headers: { Authorization: `Bearer ${ownerToken}` } }
    );
    const filterData = await filterRes.json();
    console.log(`  Status Code: ${filterRes.status} ${filterRes.statusText}`);
    console.log(`  Matched Filter Count: ${filterData.count}`);
    console.log(`  Matched Title: ${filterData.tickets?.[0]?.title}`);

    if (filterRes.status === 200 && filterData.count === 1) {
      console.log('  PASS: Keyword search and priority filters working as expected.\n');
    } else {
      throw new Error('Ticket query filter failed');
    }

    // -------------------------------------------------------------
    // TEST 9: Update Ticket (Status Transition & Priority Escalation)
    // -------------------------------------------------------------
    console.log('▶ [TEST 9] PUT /api/tickets/:id (Update Status to "In Progress" & Priority to "Critical")');
    const updateRes = await fetch(`${baseUrl}/tickets/${testTicketId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${memberToken}`,
      },
      body: JSON.stringify({
        status: 'In Progress',
        priority: 'Critical',
        description: 'Updated with reproducible cURL trace',
      }),
    });
    const updateData = await updateRes.json();
    console.log(`  Status Code: ${updateRes.status} ${updateRes.statusText}`);
    console.log(`  New Status: ${updateData.ticket?.status}`);
    console.log(`  New Priority: ${updateData.ticket?.priority}`);

    if (
      updateRes.status === 200 &&
      updateData.ticket?.status === 'In Progress' &&
      updateData.ticket?.priority === 'Critical'
    ) {
      console.log('  PASS: Ticket updated and persisted successfully.\n');
    } else {
      throw new Error('Update ticket failed');
    }

    // -------------------------------------------------------------
    // TEST 10: Assign Endpoint (PATCH /api/tickets/:id/assign)
    // -------------------------------------------------------------
    console.log('▶ [TEST 10] PATCH /api/tickets/:id/assign (Reassign to Lead Owner)');
    const assignRes = await fetch(`${baseUrl}/tickets/${testTicketId}/assign`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${memberToken}`,
      },
      body: JSON.stringify({ assigneeId: regOwner.user._id }),
    });
    const assignData = await assignRes.json();
    console.log(`  Status Code: ${assignRes.status} ${assignRes.statusText}`);
    console.log(`  Assignee: ${assignData.ticket?.assignee?.name}`);

    if (assignRes.status === 200 && assignData.ticket?.assignee?._id === regOwner.user._id) {
      console.log('  PASS: Direct assignment endpoint working.\n');
    } else {
      throw new Error('Ticket assignment failed');
    }

    // -------------------------------------------------------------
    // TEST 11: Delete Ticket (Outsider Blocked)
    // -------------------------------------------------------------
    console.log('▶ [TEST 11] DELETE /api/tickets/:id (Outsider delete attempt)');
    const outsiderDeleteRes = await fetch(`${baseUrl}/tickets/${testTicketId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${outsiderToken}` },
    });
    const outsiderDeleteData = await outsiderDeleteRes.json();
    console.log(`  Status Code: ${outsiderDeleteRes.status} ${outsiderDeleteRes.statusText}`);
    console.log(`  Response:`, JSON.stringify(outsiderDeleteData, null, 2));

    if (outsiderDeleteRes.status === 403) {
      console.log('  PASS: Unauthorized ticket deletion blocked.\n');
    } else {
      throw new Error('Unauthorized deletion was not blocked');
    }

    // -------------------------------------------------------------
    // TEST 12: Delete Ticket (Project Owner / Author)
    // -------------------------------------------------------------
    console.log('▶ [TEST 12] DELETE /api/tickets/:id (Authorized delete by Owner)');
    const deleteRes = await fetch(`${baseUrl}/tickets/${testTicketId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${ownerToken}` },
    });
    const deleteData = await deleteRes.json();
    console.log(`  Status Code: ${deleteRes.status} ${deleteRes.statusText}`);
    console.log(`  Response:`, JSON.stringify(deleteData, null, 2));

    if (deleteRes.status === 200 && deleteData.success) {
      console.log('  PASS: Ticket deleted successfully.\n');
    } else {
      throw new Error('Authorized delete failed');
    }

    // -------------------------------------------------------------
    // TEST 13: Verify Deleted Ticket Returns 404
    // -------------------------------------------------------------
    console.log('▶ [TEST 13] GET /api/tickets/:id (Confirm deletion)');
    const verifyDeleteRes = await fetch(`${baseUrl}/tickets/${testTicketId}`, {
      headers: { Authorization: `Bearer ${ownerToken}` },
    });
    console.log(`  Status Code: ${verifyDeleteRes.status} ${verifyDeleteRes.statusText}`);

    if (verifyDeleteRes.status === 404) {
      console.log('  PASS: Deleted ticket is verified gone (404 Not Found).\n');
    } else {
      throw new Error('Deleted ticket still accessible');
    }

    console.log('='.repeat(72));
    console.log('🎉 ALL 13 DAY 4 TICKET MODEL & API TESTS PASSED SUCCESSFULLY!');
    console.log('='.repeat(72));

  } catch (err) {
    console.error('\n❌ TICKET TEST RUN FAILED:', err.message);
  } finally {
    // Clean up test data from Atlas
    try {
      if (testTicketId) {
        await Ticket.findByIdAndDelete(testTicketId);
      }
      if (createdProjectId) {
        await Project.findByIdAndDelete(createdProjectId);
      }
      await User.deleteMany({
        email: { $in: [ownerUser.email, memberUser.email, outsiderUser.email] },
      });
      console.log('🧹 Cleaned up temporary test tickets, test project, and test users from Atlas.');
    } catch (cleanErr) {
      console.warn('Cleanup warning:', cleanErr.message);
    }

    await mongoose.connection.close();
    server.close();
    process.exit(0);
  }
}

runTicketTests();
