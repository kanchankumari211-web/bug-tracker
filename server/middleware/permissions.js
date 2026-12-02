/**
 * Role-Based Permission Helpers & Middleware
 * Centralizes authorization checks across projects, tickets, and comments:
 * - Project owner: edit/delete any ticket, manage members
 * - Team member: create/view/edit any ticket, delete only tickets they created
 * - Non-member: no access (403 Forbidden)
 */
const mongoose = require('mongoose');
const Project = require('../models/Project');
const Ticket = require('../models/Ticket');

/**
 * Normalize an ID or populated document reference to a string ID
 */
const toIdString = (ref) => {
  if (!ref) return '';
  if (typeof ref === 'object' && ref._id) return ref._id.toString();
  return ref.toString();
};

/**
 * Check whether userId is the owner of the project
 */
const isProjectOwner = (project, userId) => {
  if (!project || !userId) return false;
  return toIdString(project.owner) === toIdString(userId);
};

/**
 * Check whether userId is either the owner or an active team member of the project
 */
const isProjectMember = (project, userId) => {
  if (!project || !userId) return false;
  if (isProjectOwner(project, userId)) return true;
  const uId = toIdString(userId);
  return Array.isArray(project.teamMembers)
    ? project.teamMembers.some((m) => toIdString(m) === uId)
    : false;
};

/**
 * Check whether userId can edit a ticket (owner or active team member)
 */
const canEditTicket = (project, _ticket, userId) => {
  return isProjectMember(project, userId);
};

/**
 * Check whether userId can delete a ticket:
 * - Must be an active project member/owner (non-members get 403)
 * - Must be the project owner OR the user who created the ticket
 */
const canDeleteTicket = (project, ticket, userId) => {
  if (!isProjectMember(project, userId)) return false;
  if (isProjectOwner(project, userId)) return true;
  return toIdString(ticket?.createdBy) === toIdString(userId);
};

/**
 * Express Middleware: Validates ticket ObjectId, loads ticket & parent project,
 * and enforces 'view', 'edit', or 'delete' permissions before reaching controller.
 */
const requireTicketPermission = (action = 'view') => async (req, res, next) => {
  try {
    const ticketId = req.params.id;

    if (!mongoose.isValidObjectId(ticketId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid ticket ID format',
      });
    }

    const ticket = await Ticket.findById(ticketId);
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
        message: 'Associated project not found',
      });
    }

    const userId = req.user._id;

    if (action === 'delete') {
      if (!canDeleteTicket(project, ticket, userId)) {
        return res.status(403).json({
          success: false,
          message: 'Forbidden: Only the project owner or ticket creator can delete this ticket',
        });
      }
    } else if (action === 'edit') {
      if (!canEditTicket(project, ticket, userId)) {
        return res.status(403).json({
          success: false,
          message: 'Forbidden: Only project members can edit this ticket',
        });
      }
    } else {
      if (!isProjectMember(project, userId)) {
        return res.status(403).json({
          success: false,
          message: 'Forbidden: You do not have access to this ticket',
        });
      }
    }

    // Attach verified documents for downstream controller reuse
    req.ticket = ticket;
    req.project = project;
    return next();
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  isProjectOwner,
  isProjectMember,
  canEditTicket,
  canDeleteTicket,
  requireTicketPermission,
};
