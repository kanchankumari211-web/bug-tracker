/**
 * Ticket Mongoose Model
 * Represents issues, bugs, and tasks within a specific project.
 */
const mongoose = require('mongoose');

const VALID_PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];
const VALID_STATUSES = ['To Do', 'In Progress', 'Done'];

const ticketSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Please provide a ticket title'],
      trim: true,
      maxlength: [120, 'Title cannot exceed 120 characters'],
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    priority: {
      type: String,
      enum: {
        values: VALID_PRIORITIES,
        message: 'Priority must be one of: Low, Medium, High, Critical',
      },
      default: 'Medium',
    },
    status: {
      type: String,
      enum: {
        values: VALID_STATUSES,
        message: 'Status must be one of: To Do, In Progress, Done',
      },
      default: 'To Do',
    },
    assignee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: [true, 'Ticket must be associated with a valid project ID'],
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Ticket must have a creator'],
    },
  },
  {
    timestamps: true, // Automatically manages createdAt and updatedAt
  }
);

// Compound indexes for performant Kanban, filtering, and sorting queries
ticketSchema.index({ projectId: 1, status: 1 });
ticketSchema.index({ projectId: 1, assignee: 1 });
ticketSchema.index({ projectId: 1, priority: 1 });
ticketSchema.index({ projectId: 1, createdAt: -1 });
ticketSchema.index({ title: 'text', description: 'text' });

module.exports = mongoose.model('Ticket', ticketSchema);
module.exports.VALID_PRIORITIES = VALID_PRIORITIES;
module.exports.VALID_STATUSES = VALID_STATUSES;
