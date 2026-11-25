/**
 * Automated Project Management API Test Runner
 * Tests Project creation, listing, updating, member addition/removal, role permissions, and deletion.
 */
require('dotenv').config();
const mongoose = require('mongoose');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const authRoutes = require('./routes/authRoutes');
const projectRoutes = require('./routes/projectRoutes');
const healthRoutes = require('./routes/healthRoutes');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');
const User = require('./models/User');
const Project = require('./models/Project');

const app = express();
app.use(helmet());
app.use(cors());
app.use(express.json());

app.use('/api/health', healthRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/projects', projectRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

const TEST_PORT = 5002;

async function runProjectTests() {
  console.log('='.repeat(70));
  console.log('🚀 STARTING DAY 3 PROJECT MANAGEMENT API TERMINAL TESTS');
  console.log('='.repeat(70));

  await mongoose.connect(process.env.MONGO_URI);
  console.log('✓ Connected to MongoDB Atlas successfully.\n');

  const server = app.listen(TEST_PORT);
  const baseUrl = `http://localhost:${TEST_PORT}/api`;

  const timestamp = Date.now();
  const ownerUser = {
    name: 'Alice Owner',
    email: `alice.owner.${timestamp}@example.com`,
    password: 'Password123!',
    role: 'manager',
  };

  const memberUser = {
    name: 'Bob Teammate',
    email: `bob.teammate.${timestamp}@example.com`,
    password: 'Password123!',
    role: 'developer',
  };

  const outsiderUser = {
    name: 'Charlie Outsider',
    email: `charlie.outsider.${timestamp}@example.com`,
    password: 'Password123!',
    role: 'developer',
  };

  let ownerToken = '';
  let memberToken = '';
  let outsiderToken = '';
  let memberUserId = '';
  let createdProjectId = '';

  try {
    // Setup test users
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

    console.log('✓ Initialized test users (Owner, Teammate, Outsider).\n');

    // -------------------------------------------------------------
    // TEST 1: Create Project
    // -------------------------------------------------------------
    console.log('▶ [TEST 1] POST /api/projects (Create New Project)');
    const createProjectPayload = {
      title: 'E-Commerce Checkout Revamp',
      description: 'Migrating legacy checkout flow to React and Stripe',
    };
    const createRes = await fetch(`${baseUrl}/projects`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ownerToken}`,
      },
      body: JSON.stringify(createProjectPayload),
    });
    const createData = await createRes.json();
    console.log(`  Status Code: ${createRes.status} ${createRes.statusText}`);
    console.log(`  Project ID: ${createData.project?._id}`);
    console.log(`  Owner: ${createData.project?.owner?.name} (${createData.project?.owner?.email})`);

    if (createRes.status === 201 && createData.project?._id) {
      createdProjectId = createData.project._id;
      console.log('  PASS: Project created successfully.\n');
    } else {
      throw new Error(`Create project failed: ${JSON.stringify(createData)}`);
    }

    // -------------------------------------------------------------
    // TEST 2: List Projects for Owner
    // -------------------------------------------------------------
    console.log('▶ [TEST 2] GET /api/projects (List projects for Owner)');
    const listRes = await fetch(`${baseUrl}/projects`, {
      headers: { Authorization: `Bearer ${ownerToken}` },
    });
    const listData = await listRes.json();
    console.log(`  Status Code: ${listRes.status} ${listRes.statusText}`);
    console.log(`  Found Projects Count: ${listData.count}`);

    if (listRes.status === 200 && listData.projects?.some((p) => p._id === createdProjectId)) {
      console.log('  PASS: Project listed under owner workspace.\n');
    } else {
      throw new Error('List projects failed');
    }

    // -------------------------------------------------------------
    // TEST 3: Update Project (Owner Allowed)
    // -------------------------------------------------------------
    console.log('▶ [TEST 3] PUT /api/projects/:id (Update Project Details by Owner)');
    const updateRes = await fetch(`${baseUrl}/projects/${createdProjectId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ownerToken}`,
      },
      body: JSON.stringify({
        title: 'E-Commerce Checkout Revamp (Phase 1)',
        description: 'Updated scope with multi-currency support',
      }),
    });
    const updateData = await updateRes.json();
    console.log(`  Status Code: ${updateRes.status} ${updateRes.statusText}`);
    console.log(`  Updated Title: ${updateData.project?.title}`);

    if (updateRes.status === 200 && updateData.project?.title.includes('Phase 1')) {
      console.log('  PASS: Project updated successfully.\n');
    } else {
      throw new Error('Update project failed');
    }

    // -------------------------------------------------------------
    // TEST 4: Update Project (Non-owner Blocked)
    // -------------------------------------------------------------
    console.log('▶ [TEST 4] PUT /api/projects/:id (Attempt Update by Non-owner)');
    const unauthorizedUpdateRes = await fetch(`${baseUrl}/projects/${createdProjectId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${outsiderToken}`,
      },
      body: JSON.stringify({ title: 'Hacked Title' }),
    });
    const unauthorizedData = await unauthorizedUpdateRes.json();
    console.log(`  Status Code: ${unauthorizedUpdateRes.status} ${unauthorizedUpdateRes.statusText}`);
    console.log(`  Response:`, JSON.stringify(unauthorizedData, null, 2));

    if (unauthorizedUpdateRes.status === 403) {
      console.log('  PASS: Unauthorized update prevented with 403 Forbidden.\n');
    } else {
      throw new Error('Non-owner update was not blocked');
    }

    // -------------------------------------------------------------
    // TEST 5: Add Team Member - Unregistered Email Check
    // -------------------------------------------------------------
    console.log('▶ [TEST 5] POST /api/projects/:id/members (Invite Non-registered Email)');
    const nonExistRes = await fetch(`${baseUrl}/projects/${createdProjectId}/members`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ownerToken}`,
      },
      body: JSON.stringify({ email: 'nonexistent.user.999@example.com' }),
    });
    const nonExistData = await nonExistRes.json();
    console.log(`  Status Code: ${nonExistRes.status} ${nonExistRes.statusText}`);
    console.log(`  Response:`, JSON.stringify(nonExistData, null, 2));

    if (nonExistRes.status === 404 && nonExistData.message.includes('not registered')) {
      console.log('  PASS: Proper 404 returned for unregistered email.\n');
    } else {
      throw new Error('Unregistered user check failed');
    }

    // -------------------------------------------------------------
    // TEST 6: Add Team Member - Valid Registered User
    // -------------------------------------------------------------
    console.log('▶ [TEST 6] POST /api/projects/:id/members (Add Registered Teammate)');
    const addMemberRes = await fetch(`${baseUrl}/projects/${createdProjectId}/members`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ownerToken}`,
      },
      body: JSON.stringify({ email: memberUser.email }),
    });
    const addMemberData = await addMemberRes.json();
    console.log(`  Status Code: ${addMemberRes.status} ${addMemberRes.statusText}`);
    console.log(`  Team Members: ${addMemberData.project?.teamMembers?.map((m) => m.name).join(', ')}`);

    if (
      addMemberRes.status === 200 &&
      addMemberData.project?.teamMembers?.some((m) => m.email === memberUser.email)
    ) {
      console.log('  PASS: Teammate added and populated successfully.\n');
    } else {
      throw new Error('Add team member failed');
    }

    // -------------------------------------------------------------
    // TEST 7: Add Team Member - Duplicate Check
    // -------------------------------------------------------------
    console.log('▶ [TEST 7] POST /api/projects/:id/members (Duplicate Member Check)');
    const dupMemberRes = await fetch(`${baseUrl}/projects/${createdProjectId}/members`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ownerToken}`,
      },
      body: JSON.stringify({ email: memberUser.email }),
    });
    const dupMemberData = await dupMemberRes.json();
    console.log(`  Status Code: ${dupMemberRes.status} ${dupMemberRes.statusText}`);
    console.log(`  Response:`, JSON.stringify(dupMemberData, null, 2));

    if (dupMemberRes.status === 400 && dupMemberData.message.includes('already a member')) {
      console.log('  PASS: Duplicate team member rejected.\n');
    } else {
      throw new Error('Duplicate team member was not rejected');
    }

    // -------------------------------------------------------------
    // TEST 8: Verify Project List for Invited Member
    // -------------------------------------------------------------
    console.log('▶ [TEST 8] GET /api/projects (Verify invited Teammate can see project)');
    const memberProjectsRes = await fetch(`${baseUrl}/projects`, {
      headers: { Authorization: `Bearer ${memberToken}` },
    });
    const memberProjectsData = await memberProjectsRes.json();
    console.log(`  Status Code: ${memberProjectsRes.status} ${memberProjectsRes.statusText}`);
    console.log(`  Member Projects Count: ${memberProjectsData.count}`);

    if (
      memberProjectsRes.status === 200 &&
      memberProjectsData.projects?.some((p) => p._id === createdProjectId)
    ) {
      console.log('  PASS: Teammate can see project they were invited to.\n');
    } else {
      throw new Error('Teammate cannot see invited project');
    }

    // -------------------------------------------------------------
    // TEST 9: Remove Member From Team
    // -------------------------------------------------------------
    console.log('▶ [TEST 9] DELETE /api/projects/:id/members/:memberId (Remove Teammate)');
    const removeMemberRes = await fetch(
      `${baseUrl}/projects/${createdProjectId}/members/${memberUserId}`,
      {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${ownerToken}` },
      }
    );
    const removeMemberData = await removeMemberRes.json();
    console.log(`  Status Code: ${removeMemberRes.status} ${removeMemberRes.statusText}`);
    console.log(`  Response Message: ${removeMemberData.message}`);

    const hasMemberStill = removeMemberData.project?.teamMembers?.some(
      (m) => m._id === memberUserId
    );
    if (removeMemberRes.status === 200 && !hasMemberStill) {
      console.log('  PASS: Teammate removed successfully.\n');
    } else {
      throw new Error('Remove team member failed');
    }

    // -------------------------------------------------------------
    // TEST 10: Attempt to Remove Project Owner (Blocked)
    // -------------------------------------------------------------
    console.log('▶ [TEST 10] DELETE /api/projects/:id/members/:ownerId (Attempt Removing Owner)');
    const removeOwnerRes = await fetch(
      `${baseUrl}/projects/${createdProjectId}/members/${regOwner.user._id}`,
      {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${ownerToken}` },
      }
    );
    const removeOwnerData = await removeOwnerRes.json();
    console.log(`  Status Code: ${removeOwnerRes.status} ${removeOwnerRes.statusText}`);
    console.log(`  Response:`, JSON.stringify(removeOwnerData, null, 2));

    if (removeOwnerRes.status === 400 && removeOwnerData.message.includes('owner cannot be removed')) {
      console.log('  PASS: Prevented removing project owner.\n');
    } else {
      throw new Error('Owner removal was not prevented');
    }

    // -------------------------------------------------------------
    // TEST 11: Delete Project
    // -------------------------------------------------------------
    console.log('▶ [TEST 11] DELETE /api/projects/:id (Delete Project by Owner)');
    const deleteRes = await fetch(`${baseUrl}/projects/${createdProjectId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${ownerToken}` },
    });
    const deleteData = await deleteRes.json();
    console.log(`  Status Code: ${deleteRes.status} ${deleteRes.statusText}`);
    console.log(`  Response:`, JSON.stringify(deleteData, null, 2));

    if (deleteRes.status === 200 && deleteData.success) {
      console.log('  PASS: Project deleted successfully.\n');
    } else {
      throw new Error('Delete project failed');
    }

    console.log('='.repeat(70));
    console.log('🎉 ALL 11 PROJECT MANAGEMENT API TESTS PASSED SUCCESSFULLY!');
    console.log('='.repeat(70));

  } catch (err) {
    console.error('\n❌ PROJECT TEST RUN FAILED:', err.message);
  } finally {
    // Cleanup test users & test projects
    try {
      await User.deleteMany({
        email: { $in: [ownerUser.email, memberUser.email, outsiderUser.email] },
      });
      if (createdProjectId) {
        await Project.findByIdAndDelete(createdProjectId);
      }
      console.log('🧹 Cleaned up temporary test users and test projects.');
    } catch (cleanErr) {
      console.warn('Cleanup warning:', cleanErr.message);
    }

    await mongoose.connection.close();
    server.close();
    process.exit(0);
  }
}

runProjectTests();
