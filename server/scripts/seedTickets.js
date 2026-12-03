/**
 * One-time Seed Script: Development Tickets
 * Inserts 8 realistic sample tickets into the "E-Commerce Website" project
 * owned by user kanchan311@gmail.com.
 *
 * Safe to re-run: Skips tickets whose titles already exist in the project.
 * Adheres strictly to security rules: Never prints secrets or URIs.
 */
const path = require('path');
const dotenv = require('dotenv');
const mongoose = require('mongoose');

// Load environment variables without printing secrets
dotenv.config({ path: path.join(__dirname, '../.env') });

const User = require('../models/User');
const Project = require('../models/Project');
const Ticket = require('../models/Ticket');

const TARGET_EMAIL = 'kanchan311@gmail.com';
const TARGET_PROJECT_TITLE = 'E-Commerce Website';
const RAHUL_EMAIL = 'rahul@example.com';

// 8 Sample Development Tickets Specification
const SAMPLE_TICKETS = [
  {
    title: 'Login button mobile pe kaam nahi kar raha',
    priority: 'High',
    status: 'To Do',
    assigneeRole: 'Rahul',
    description:
      'Mobile viewports (<768px) mein touch event capture nahi ho raha hai jiski wajah se login button click unresponsive rehta hai.',
  },
  {
    title: 'Cart total galat calculate ho raha hai',
    priority: 'Critical',
    status: 'In Progress',
    assigneeRole: 'owner',
    description:
      'Cart page par tax aur coupon discount apply karne par floating point precision error aa raha hai aur grand total galat dikhta hai.',
  },
  {
    title: 'Product search mein typo tolerance add karo',
    priority: 'Medium',
    status: 'To Do',
    assigneeRole: 'Rahul',
    description:
      'Fuzzy search implementation ki zaroorat hai taaki minor spelling errors ke bawajood relevant product search results display ho sakein.',
  },
  {
    title: 'Checkout page ka loading spinner missing',
    priority: 'Low',
    status: 'To Do',
    assigneeRole: 'none',
    description:
      'Stripe payment process ke dauran visual loading indicator missing hai jisse users duplicate payment button press kar sakte hain.',
  },
  {
    title: 'Order confirmation email nahi ja rahi',
    priority: 'High',
    status: 'In Progress',
    assigneeRole: 'Rahul',
    description:
      'Payment successful hone ke baad webhook event trigger ho raha hai lekin SendGrid SMTP service se confirmation email dispatch fail ho rahi hai.',
  },
  {
    title: 'Footer links broken hain',
    priority: 'Low',
    status: 'Done',
    assigneeRole: 'owner',
    description:
      'Footer mein Privacy Policy, Terms of Service aur About Us ke dead links fix kiye gaye aur correct routes se connect kar diya gaya.',
  },
  {
    title: 'Dark mode feature add karo',
    priority: 'Medium',
    status: 'To Do',
    assigneeRole: 'owner',
    description:
      'Tailwind dark mode classes integrate karke header mein toggle button provide karna hai jisse user theme preference persist ho sake.',
  },
  {
    title: 'Profile photo upload fail ho raha hai',
    priority: 'High',
    status: 'Done',
    assigneeRole: 'Rahul',
    description:
      'Payload size limit aur image MIME type validation issue resolve kiya gaya, ab JPEG/PNG format smoothly upload aur display ho rahe hain.',
  },
];

async function seedTickets() {
  if (process.env.NODE_ENV === 'production') {
    console.error('❌ Refusing to run seed script in production mode.');
    process.exit(1);
  }

  console.log('='.repeat(65));
  console.log('🌱 RUNNING TICKET SEED SCRIPT (DEVELOPMENT SAMPLE DATA)');
  console.log('='.repeat(65));

  if (!process.env.MONGO_URI) {
    console.error('❌ Error: MONGO_URI is missing from environment configuration.');
    process.exit(1);
  }

  try {
    // 1. Connect to MongoDB Atlas (credentials never exposed)
    await mongoose.connect(process.env.MONGO_URI);
    console.log('✓ Successfully connected to MongoDB Atlas database.');

    // 2. Find target user (owner)
    const owner = await User.findOne({ email: TARGET_EMAIL.toLowerCase() });
    if (!owner) {
      console.log(`\n❌ User with email "${TARGET_EMAIL}" was not found in the database.`);
      console.log('   Please make sure this user is registered before running the seed script.\n');
      await mongoose.connection.close();
      process.exit(0);
    }
    console.log(`✓ Located Project Owner: ${owner.name} (${owner.email})`);

    // 3. Find project titled "E-Commerce Website" owned by this user
    const project = await Project.findOne({
      owner: owner._id,
      title: { $regex: new RegExp(`^${TARGET_PROJECT_TITLE}$`, 'i') },
    }).populate('teamMembers', 'name email');

    if (!project) {
      console.log('\n-----------------------------------------------------------------');
      console.log(`⚠️  PROJECT NOT FOUND`);
      console.log(`   Project titled "${TARGET_PROJECT_TITLE}" owned by "${TARGET_EMAIL}" does not exist.`);
      console.log('   Please create the "E-Commerce Website" project in the app or dashboard first.');
      console.log('-----------------------------------------------------------------\n');
      await mongoose.connection.close();
      process.exit(0);
    }

    console.log(`✓ Located Target Project: "${project.title}" (ID: ${project._id})`);

    // 4. Check for Rahul as a project member
    const rahulUser = await User.findOne({ email: RAHUL_EMAIL.toLowerCase() });
    const isRahulMember =
      rahulUser &&
      project.teamMembers.some(
        (m) => m._id.toString() === rahulUser._id.toString() || m.toString() === rahulUser._id.toString()
      );

    if (isRahulMember) {
      console.log(`✓ Teammate Rahul (${RAHUL_EMAIL}) is an active project member.`);
    } else {
      console.log(
        `ℹ  Note: "${RAHUL_EMAIL}" is not currently a member of this project. ` +
        `Tickets assigned to Rahul will remain unassigned to preserve project membership rules.`
      );
    }

    console.log('\n--- Processing Tickets ---');

    let createdCount = 0;
    let skippedCount = 0;

    for (const item of SAMPLE_TICKETS) {
      // Check if ticket already exists in this project (safe re-run)
      const existingTicket = await Ticket.findOne({
        projectId: project._id,
        title: item.title,
      });

      if (existingTicket) {
        console.log(`⏩ [SKIPPED - Already Exists] "${item.title}"`);
        skippedCount++;
        continue;
      }

      // Resolve assignee (only project members allowed)
      let resolvedAssignee = null;
      let assigneeLabel = 'Unassigned';

      if (item.assigneeRole === 'owner') {
        resolvedAssignee = owner._id;
        assigneeLabel = `${owner.name} (Owner)`;
      } else if (item.assigneeRole === 'Rahul') {
        if (isRahulMember) {
          resolvedAssignee = rahulUser._id;
          assigneeLabel = `${rahulUser.name} (${RAHUL_EMAIL})`;
        } else {
          resolvedAssignee = null;
          assigneeLabel = 'Unassigned (Rahul not a member)';
        }
      }

      // Insert ticket
      const newTicket = await Ticket.create({
        title: item.title,
        description: item.description,
        priority: item.priority,
        status: item.status,
        assignee: resolvedAssignee,
        projectId: project._id,
        createdBy: owner._id,
      });

      console.log(
        `✅ [CREATED] "${newTicket.title}" | Priority: ${newTicket.priority} | Status: ${newTicket.status} | Assignee: ${assigneeLabel}`
      );
      createdCount++;
    }

    console.log('\n' + '='.repeat(65));
    console.log(`🎉 SEEDING COMPLETE: ${createdCount} created, ${skippedCount} skipped.`);
    console.log('='.repeat(65) + '\n');
  } catch (error) {
    console.error('\n❌ Seeding error occurred:', error.message);
  } finally {
    await mongoose.connection.close();
    process.exit(0);
  }
}

seedTickets();
