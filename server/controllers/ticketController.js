/**
 * Ticket Controller
 * Handles ticket CRUD operations, filtering/sorting, field allowlisting,
 * and assignee validation. Role-based permissions are enforced via middleware/permissions.js.
 */
const mongoose = require('mongoose');
const Ticket = require('../models/Ticket');
const Project = require('../models/Project');
const Comment = require('../models/Comment');
const { VALID_PRIORITIES, VALID_STATUSES } = require('../models/Ticket');
const { isProjectMember } = require('../middleware/permissions');

const VALID_SORT_OPTIONS = ['newest', 'oldest', 'priority'];
const PRIORITY_WEIGHT = { Critical: 4, High: 3, Medium: 2, Low: 1 };
const ALLOWED_UPDATE_FIELDS = ['title', 'description', 'priority', 'status', 'assignee'];

/**
 * Helper: Escape special regex characters to prevent regex syntax errors / ReDoS
 */
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * @desc    Create a new ticket in a project
 * @route   POST /api/tickets
 * @access  Private (Project members & owner only)
 */
const createTicket = async (req, res, next) => {
  try {
    const { title, description, priority, status, assignee, projectId } = req.body;

    // 1. Validate required fields
    if (!title || !String(title).trim()) {
      return res.status(400).json({
        success: false,
        message: 'Ticket title is required',
      });
    }

    if (String(title).trim().length > 120) {
      return res.status(400).json({
        success: false,
        message: 'Ticket title cannot exceed 120 characters',
      });
    }

    if (!projectId) {
      return res.status(400).json({
        success: false,
        message: 'projectId is required to create a ticket',
      });
    }

    if (!mongoose.isValidObjectId(projectId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid projectId format',
      });
    }

    // 2. Fetch project and verify caller membership
    const project = await Project.findById(projectId);
    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Associated project not found',
      });
    }

    if (!isProjectMember(project, req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: You must be a member of this project to create tickets',
      });
    }

    // 3. Validate priority and status if provided
    if (priority && !VALID_PRIORITIES.includes(priority)) {
      return res.status(400).json({
        success: false,
        message: `Invalid priority "${priority}". Allowed values: ${VALID_PRIORITIES.join(', ')}`,
      });
    }

    if (status && !VALID_STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status "${status}". Allowed values: ${VALID_STATUSES.join(', ')}`,
      });
    }

    // 4. Validate assignee: assignee must be a valid ID and a member or owner of the project
    let validatedAssignee = null;
    if (assignee && assignee !== 'unassigned') {
      if (!mongoose.isValidObjectId(assignee)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid assignee user ID format',
        });
      }
      if (!isProjectMember(project, assignee)) {
        return res.status(400).json({
          success: false,
          message: 'Assignee must be an existing team member of this project',
        });
      }
      validatedAssignee = assignee;
    }

    // 5. Create ticket
    const ticket = await Ticket.create({
      title: String(title).trim(),
      description: description ? String(description).trim() : '',
      priority: priority || 'Medium',
      status: status || 'To Do',
      assignee: validatedAssignee,
      projectId,
      createdBy: req.user._id,
    });

    const populatedTicket = await Ticket.findById(ticket._id)
      .populate('assignee', 'name email role avatar')
      .populate('createdBy', 'name email role avatar')
      .populate('projectId', 'title');

    res.status(201).json({
      success: true,
      message: 'Ticket created successfully',
      ticket: populatedTicket,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all tickets for a project (with optional status/priority/assignee/search/sort)
 * @route   GET /api/tickets/project/:projectId or GET /api/tickets?projectId=...
 * @access  Private (Project members & owner only)
 */
const getTicketsByProject = async (req, res, next) => {
  try {
    const projectId = req.params.projectId || req.query.projectId;

    if (!projectId) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a projectId in the path or query parameter',
      });
    }

    if (!mongoose.isValidObjectId(projectId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid projectId format',
      });
    }

    const project = await Project.findById(projectId);
    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found',
      });
    }

    // Membership check: only owner or team members can list its tickets
    if (!isProjectMember(project, req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: You must be a member of this project to view its tickets',
      });
    }

    // Build filter query
    const filter = { projectId };

    if (req.query.status) {
      if (!VALID_STATUSES.includes(req.query.status)) {
        return res.status(400).json({
          success: false,
          message: `Invalid status filter "${req.query.status}". Allowed values: ${VALID_STATUSES.join(', ')}`,
        });
      }
      filter.status = req.query.status;
    }
    if (req.query.priority) {
      if (!VALID_PRIORITIES.includes(req.query.priority)) {
        return res.status(400).json({
          success: false,
          message: `Invalid priority filter "${req.query.priority}". Allowed values: ${VALID_PRIORITIES.join(', ')}`,
        });
      }
      filter.priority = req.query.priority;
    }
    if (req.query.assignee) {
      if (req.query.assignee === 'unassigned') {
        filter.assignee = null;
      } else if (!mongoose.isValidObjectId(req.query.assignee)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid assignee ID format in filter',
        });
      } else {
        filter.assignee = req.query.assignee;
      }
    }
    if (req.query.search && req.query.search.trim()) {
      const safePattern = escapeRegex(req.query.search.trim().slice(0, 200));
      const regex = new RegExp(safePattern, 'i');
      filter.$or = [{ title: regex }, { description: regex }];
    }

    const sortOption = req.query.sort || 'newest';
    if (!VALID_SORT_OPTIONS.includes(sortOption)) {
      return res.status(400).json({
        success: false,
        message: `Invalid sort option "${sortOption}". Allowed values: ${VALID_SORT_OPTIONS.join(', ')}`,
      });
    }

    const dbSort = sortOption === 'oldest' ? { createdAt: 1 } : { createdAt: -1 };

    let tickets = await Ticket.find(filter)
      .populate('assignee', 'name email role avatar')
      .populate('createdBy', 'name email role avatar')
      .sort(dbSort);

    if (sortOption === 'priority') {
      tickets = tickets.sort(
        (a, b) =>
          (PRIORITY_WEIGHT[b.priority] || 0) - (PRIORITY_WEIGHT[a.priority] || 0) ||
          new Date(b.createdAt) - new Date(a.createdAt)
      );
    }

    res.status(200).json({
      success: true,
      count: tickets.length,
      tickets,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single ticket details by ID
 * @route   GET /api/tickets/:id
 * @access  Private (Enforced by requireTicketPermission('view'))
 */
const getTicketById = async (req, res, next) => {
  try {
    const ticket = await Ticket.findById(req.ticket._id)
      .populate('assignee', 'name email role avatar')
      .populate('createdBy', 'name email role avatar')
      .populate('projectId', 'title owner teamMembers');

    res.status(200).json({
      success: true,
      ticket,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update ticket details (only allowed fields: title, description, priority, status, assignee)
 * @route   PUT /api/tickets/:id
 * @access  Private (Enforced by requireTicketPermission('edit'))
 */
const updateTicket = async (req, res, next) => {
  try {
    const { ticket, project } = req;
    const body = req.body;

    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid request body',
      });
    }

    const incomingFields = Object.keys(body);
    if (incomingFields.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Please provide at least one valid field to update',
      });
    }

    // Strict allowlist check: reject unknown or immutable fields (e.g. projectId, createdBy)
    const unknownFields = incomingFields.filter(
      (field) => !ALLOWED_UPDATE_FIELDS.includes(field)
    );
    if (unknownFields.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Field(s) not allowed for update: ${unknownFields.join(', ')}. Allowed fields: ${ALLOWED_UPDATE_FIELDS.join(', ')}`,
      });
    }

    const { title, description, priority, status, assignee } = body;

    // Validate title
    if (title !== undefined) {
      if (typeof title !== 'string' || !title.trim()) {
        return res.status(400).json({
          success: false,
          message: 'Ticket title cannot be empty',
        });
      }
      if (title.trim().length > 120) {
        return res.status(400).json({
          success: false,
          message: 'Ticket title cannot exceed 120 characters',
        });
      }
      ticket.title = title.trim();
    }

    // Validate description
    if (description !== undefined) {
      if (typeof description !== 'string') {
        return res.status(400).json({
          success: false,
          message: 'Ticket description must be a string',
        });
      }
      ticket.description = description.trim();
    }

    // Validate priority
    if (priority !== undefined) {
      if (!VALID_PRIORITIES.includes(priority)) {
        return res.status(400).json({
          success: false,
          message: `Invalid priority "${priority}". Allowed values: ${VALID_PRIORITIES.join(', ')}`,
        });
      }
      ticket.priority = priority;
    }

    // Validate status
    if (status !== undefined) {
      if (!VALID_STATUSES.includes(status)) {
        return res.status(400).json({
          success: false,
          message: `Invalid status "${status}". Allowed values: ${VALID_STATUSES.join(', ')}`,
        });
      }
      ticket.status = status;
    }

    // Validate assignee (must be null/unassigned or an active member of the project)
    if (assignee !== undefined) {
      if (assignee && assignee !== 'unassigned') {
        if (!mongoose.isValidObjectId(assignee)) {
          return res.status(400).json({
            success: false,
            message: 'Invalid assignee user ID format',
          });
        }
        if (!isProjectMember(project, assignee)) {
          return res.status(400).json({
            success: false,
            message: 'Assignee must be a registered member of this project',
          });
        }
        ticket.assignee = assignee;
      } else {
        ticket.assignee = null;
      }
    }

    await ticket.save();

    const updatedTicket = await Ticket.findById(ticket._id)
      .populate('assignee', 'name email role avatar')
      .populate('createdBy', 'name email role avatar')
      .populate('projectId', 'title');

    res.status(200).json({
      success: true,
      message: 'Ticket updated successfully',
      ticket: updatedTicket,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete a ticket and cascade-delete all its comments
 * @route   DELETE /api/tickets/:id
 * @access  Private (Enforced by requireTicketPermission('delete'))
 */
const deleteTicket = async (req, res, next) => {
  try {
    const { ticket } = req;

    // Cascade delete all comments attached to this ticket
    await Comment.deleteMany({ ticketId: ticket._id });
    await Ticket.findByIdAndDelete(ticket._id);

    res.status(200).json({
      success: true,
      message: 'Ticket deleted successfully',
      deletedTicketId: ticket._id,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Assign or unassign a ticket to a project member
 * @route   PATCH /api/tickets/:id/assign
 * @access  Private (Enforced by requireTicketPermission('edit'))
 */
const assignTicket = async (req, res, next) => {
  try {
    const { ticket, project } = req;
    const { assigneeId } = req.body;

    if (!assigneeId || assigneeId === 'unassigned') {
      ticket.assignee = null;
    } else {
      if (!mongoose.isValidObjectId(assigneeId)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid assigneeId format',
        });
      }
      if (!isProjectMember(project, assigneeId)) {
        return res.status(400).json({
          success: false,
          message: 'Assignee must be a member of this project team',
        });
      }
      ticket.assignee = assigneeId;
    }

    await ticket.save();

    const updatedTicket = await Ticket.findById(ticket._id)
      .populate('assignee', 'name email role avatar')
      .populate('createdBy', 'name email role avatar');

    res.status(200).json({
      success: true,
      message: ticket.assignee
        ? `Ticket assigned to ${updatedTicket.assignee?.name}`
        : 'Ticket unassigned',
      ticket: updatedTicket,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createTicket,
  getTicketsByProject,
  getTicketById,
  updateTicket,
  deleteTicket,
  assignTicket,
};
