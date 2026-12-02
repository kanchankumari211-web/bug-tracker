/**
 * Ticket Controller
 * Handles ticket CRUD operations, project membership authorization,
 * assignee validation, status transitions, and assignment.
 */
const mongoose = require('mongoose');
const Ticket = require('../models/Ticket');
const Project = require('../models/Project');
const Comment = require('../models/Comment');
const { VALID_PRIORITIES, VALID_STATUSES } = require('../models/Ticket');

const VALID_SORT_OPTIONS = ['newest', 'oldest', 'priority'];
const PRIORITY_WEIGHT = { Critical: 4, High: 3, Medium: 2, Low: 1 };

/**
 * Helper: Escape special regex characters to prevent regex syntax errors / ReDoS
 */
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Helper: Verify that a user is either the owner or an active team member of the project
 */
const checkProjectMembership = (project, userId) => {
  if (!project || !userId) return false;
  const uId = userId.toString();
  const isOwner = project.owner.toString() === uId;
  const isMember = project.teamMembers.some((m) => m.toString() === uId);
  return isOwner || isMember;
};

/**
 * @desc    Create a new ticket in a project
 * @route   POST /api/tickets
 * @access  Private (Project members & owner only)
 */
const createTicket = async (req, res, next) => {
  try {
    const { title, description, priority, status, assignee, projectId } = req.body;

    // 1. Validate required fields
    if (!title || !title.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Ticket title is required',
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

    if (!checkProjectMembership(project, req.user._id)) {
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
      const isAssigneeMember = checkProjectMembership(project, assignee);
      if (!isAssigneeMember) {
        return res.status(400).json({
          success: false,
          message: 'Assignee must be an existing team member of this project',
        });
      }
      validatedAssignee = assignee;
    }

    // 5. Create ticket
    const ticket = await Ticket.create({
      title: title.trim(),
      description: description ? description.trim() : '',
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
 * @desc    Get all tickets for a project (with optional status/priority/assignee/search filters)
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
    if (!checkProjectMembership(project, req.user._id)) {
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
      // Escape special regex characters so user input like "(" or "C++" cannot crash or abuse the query
      const safePattern = escapeRegex(req.query.search.trim().slice(0, 200));
      const regex = new RegExp(safePattern, 'i');
      filter.$or = [{ title: regex }, { description: regex }];
    }

    // Validate optional sort option (default: newest)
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

    // Priority sort orders Critical -> High -> Medium -> Low (with newest first tie-breaker)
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
 * @access  Private (Project members & owner only)
 */
const getTicketById = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid ticket ID format',
      });
    }

    const ticket = await Ticket.findById(req.params.id)
      .populate('assignee', 'name email role avatar')
      .populate('createdBy', 'name email role avatar')
      .populate('projectId', 'title owner teamMembers');

    if (!ticket) {
      return res.status(404).json({
        success: false,
        message: 'Ticket not found',
      });
    }

    // Verify user is a member of the ticket's project
    if (!checkProjectMembership(ticket.projectId, req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: You do not have access to this ticket',
      });
    }

    res.status(200).json({
      success: true,
      ticket,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update ticket details (title, description, priority, status, assignee)
 * @route   PUT /api/tickets/:id
 * @access  Private (Project members & owner)
 */
const updateTicket = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid ticket ID format',
      });
    }

    const { title, description, priority, status, assignee } = req.body;

    const ticket = await Ticket.findById(req.params.id);
    if (!ticket) {
      return res.status(404).json({
        success: false,
        message: 'Ticket not found',
      });
    }

    const project = await Project.findById(ticket.projectId);
    if (!project || !checkProjectMembership(project, req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: You must be a project member to update this ticket',
      });
    }

    // Validate priority
    if (priority) {
      if (!VALID_PRIORITIES.includes(priority)) {
        return res.status(400).json({
          success: false,
          message: `Invalid priority "${priority}". Allowed values: ${VALID_PRIORITIES.join(', ')}`,
        });
      }
      ticket.priority = priority;
    }

    // Validate status
    if (status) {
      if (!VALID_STATUSES.includes(status)) {
        return res.status(400).json({
          success: false,
          message: `Invalid status "${status}". Allowed values: ${VALID_STATUSES.join(', ')}`,
        });
      }
      ticket.status = status;
    }

    // Validate assignee if provided or explicitly unassigning
    if (assignee !== undefined) {
      if (assignee && assignee !== 'unassigned') {
        if (!mongoose.isValidObjectId(assignee)) {
          return res.status(400).json({
            success: false,
            message: 'Invalid assignee user ID format',
          });
        }
        const isMember = checkProjectMembership(project, assignee);
        if (!isMember) {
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

    // Reject empty title when explicitly supplied in update payload
    if (title !== undefined) {
      if (!title || !title.trim()) {
        return res.status(400).json({
          success: false,
          message: 'Ticket title cannot be empty',
        });
      }
      ticket.title = title.trim();
    }
    if (description !== undefined) {
      ticket.description = String(description).trim();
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
 * @desc    Delete a ticket
 * @route   DELETE /api/tickets/:id
 * @access  Private (Project owner or ticket creator)
 */
const deleteTicket = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid ticket ID format',
      });
    }

    const ticket = await Ticket.findById(req.params.id);
    if (!ticket) {
      return res.status(404).json({
        success: false,
        message: 'Ticket not found',
      });
    }

    const project = await Project.findById(ticket.projectId);
    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found',
      });
    }

    const isProjectOwner = project.owner.toString() === req.user._id.toString();
    const isTicketCreator = ticket.createdBy.toString() === req.user._id.toString();

    // Permission check: only project owner or ticket creator can delete
    if (!isProjectOwner && !isTicketCreator) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: Only the project owner or ticket author can delete this ticket',
      });
    }

    // Cascade delete all comments attached to this ticket
    await Comment.deleteMany({ ticketId: req.params.id });
    await Ticket.findByIdAndDelete(req.params.id);

    res.status(200).json({
      success: true,
      message: 'Ticket deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Assign or unassign a ticket to a project member
 * @route   PATCH /api/tickets/:id/assign
 * @access  Private (Project members & owner)
 */
const assignTicket = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid ticket ID format',
      });
    }

    const { assigneeId } = req.body;

    const ticket = await Ticket.findById(req.params.id);
    if (!ticket) {
      return res.status(404).json({
        success: false,
        message: 'Ticket not found',
      });
    }

    const project = await Project.findById(ticket.projectId);
    if (!project || !checkProjectMembership(project, req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: You must be a project member to assign tickets',
      });
    }

    // If assigneeId is null or empty, unassign
    if (!assigneeId || assigneeId === 'unassigned') {
      ticket.assignee = null;
    } else {
      if (!mongoose.isValidObjectId(assigneeId)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid assigneeId format',
        });
      }
      // Validate that assignee is in the project
      const isMember = checkProjectMembership(project, assigneeId);
      if (!isMember) {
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
