/**
 * Comment Controller
 * Handles creating comments/replies, listing chronological comment threads for a ticket,
 * and deleting comments with project membership and author/owner permission checks.
 */
const mongoose = require('mongoose');
const Comment = require('../models/Comment');
const Ticket = require('../models/Ticket');
const Project = require('../models/Project');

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
 * Helper: Collect a comment and all of its nested reply IDs for clean cascade deletion
 */
const collectDescendantIds = async (rootCommentId) => {
  const idsToDelete = [rootCommentId];
  let frontier = [rootCommentId];

  while (frontier.length > 0) {
    const children = await Comment.find({ parentId: { $in: frontier } }).select('_id');
    if (children.length === 0) break;
    const childIds = children.map((c) => c._id);
    idsToDelete.push(...childIds);
    frontier = childIds;
  }

  return idsToDelete;
};

/**
 * @desc    Create a new comment or threaded reply on a ticket
 * @route   POST /api/comments
 * @access  Private (Project owner & team members only)
 */
const createComment = async (req, res, next) => {
  try {
    const { ticketId, text, parentId } = req.body;

    // 1. Validate required fields and ObjectIds
    if (!ticketId) {
      return res.status(400).json({
        success: false,
        message: 'ticketId is required to post a comment',
      });
    }

    if (!mongoose.isValidObjectId(ticketId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid ticketId format',
      });
    }

    if (!text || !String(text).trim()) {
      return res.status(400).json({
        success: false,
        message: 'Comment text cannot be empty',
      });
    }

    const trimmedText = String(text).trim();
    if (trimmedText.length > 1000) {
      return res.status(400).json({
        success: false,
        message: 'Comment cannot exceed 1000 characters',
      });
    }

    // 2. Verify ticket and project membership
    const ticket = await Ticket.findById(ticketId);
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
        message: 'Forbidden: Only project members can comment on this ticket',
      });
    }

    // 3. Validate parentId if this is a reply
    let validatedParentId = null;
    if (parentId) {
      if (!mongoose.isValidObjectId(parentId)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid parentId format',
        });
      }

      const parentComment = await Comment.findById(parentId);
      if (!parentComment) {
        return res.status(404).json({
          success: false,
          message: 'Parent comment not found',
        });
      }

      if (parentComment.ticketId.toString() !== ticketId.toString()) {
        return res.status(400).json({
          success: false,
          message: 'Parent comment does not belong to this ticket',
        });
      }

      validatedParentId = parentComment._id;
    }

    // 4. Create and populate comment
    const comment = await Comment.create({
      ticketId,
      userId: req.user._id,
      text: trimmedText,
      parentId: validatedParentId,
    });

    const populatedComment = await Comment.findById(comment._id).populate(
      'userId',
      'name email role avatar'
    );

    res.status(201).json({
      success: true,
      message: 'Comment posted successfully',
      comment: populatedComment,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    List all comments for a ticket (sorted oldest first)
 * @route   GET /api/comments/ticket/:ticketId
 * @access  Private (Project owner & team members only)
 */
const getCommentsByTicket = async (req, res, next) => {
  try {
    const ticketId = req.params.ticketId || req.query.ticketId;

    if (!ticketId) {
      return res.status(400).json({
        success: false,
        message: 'ticketId is required',
      });
    }

    if (!mongoose.isValidObjectId(ticketId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid ticketId format',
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
    if (!project || !checkProjectMembership(project, req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: Only project members can view comments on this ticket',
      });
    }

    // Return comments chronologically (oldest first) for natural threaded reading
    const comments = await Comment.find({ ticketId })
      .populate('userId', 'name email role avatar')
      .sort({ createdAt: 1 });

    res.status(200).json({
      success: true,
      count: comments.length,
      comments,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete a comment (and its nested replies)
 * @route   DELETE /api/comments/:id
 * @access  Private (Comment author or project owner only)
 */
const deleteComment = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid comment ID format',
      });
    }

    const comment = await Comment.findById(id);
    if (!comment) {
      return res.status(404).json({
        success: false,
        message: 'Comment not found',
      });
    }

    const ticket = await Ticket.findById(comment.ticketId);
    if (!ticket) {
      return res.status(404).json({
        success: false,
        message: 'Associated ticket not found',
      });
    }

    const project = await Project.findById(ticket.projectId);
    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Associated project not found',
      });
    }

    // Permission check: only the comment author or the project owner may delete
    const isCommentAuthor = comment.userId.toString() === req.user._id.toString();
    const isProjectOwner = project.owner.toString() === req.user._id.toString();

    if (!isCommentAuthor && !isProjectOwner) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: Only the comment author or project owner can delete this comment',
      });
    }

    // Cascade delete any replies attached to this comment
    const idsToDelete = await collectDescendantIds(comment._id);
    await Comment.deleteMany({ _id: { $in: idsToDelete } });

    res.status(200).json({
      success: true,
      message: 'Comment deleted successfully',
      deletedIds: idsToDelete,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createComment,
  getCommentsByTicket,
  deleteComment,
};
