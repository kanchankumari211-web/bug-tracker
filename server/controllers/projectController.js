/**
 * Project Controller
 * Handles CRUD operations and team member management for projects.
 */
const mongoose = require('mongoose');
const Project = require('../models/Project');
const Ticket = require('../models/Ticket');
const Comment = require('../models/Comment');
const User = require('../models/User');

/**
 * @desc    Create a new project
 * @route   POST /api/projects
 * @access  Private (Logged-in users)
 */
const createProject = async (req, res, next) => {
  try {
    const { title, description } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Project title is required',
      });
    }

    // Create project with current user as owner and automatically include owner in teamMembers
    const project = await Project.create({
      title: title.trim(),
      description: description ? description.trim() : '',
      owner: req.user._id,
      teamMembers: [req.user._id],
    });

    const populatedProject = await Project.findById(project._id)
      .populate('owner', 'name email role avatar')
      .populate('teamMembers', 'name email role avatar');

    res.status(201).json({
      success: true,
      message: 'Project created successfully',
      project: populatedProject,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    List all projects where current user is owner or team member
 * @route   GET /api/projects
 * @access  Private
 */
const getProjects = async (req, res, next) => {
  try {
    const userId = req.user._id;

    // Filter projects where user is either the owner or part of teamMembers
    const projects = await Project.find({
      $or: [{ owner: userId }, { teamMembers: userId }],
    })
      .populate('owner', 'name email role avatar')
      .populate('teamMembers', 'name email role avatar')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: projects.length,
      projects,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single project details by ID
 * @route   GET /api/projects/:id
 * @access  Private (Members/Owner only)
 */
const getProjectById = async (req, res, next) => {
  try {
    // Reject malformed MongoDB ObjectIds early with a clear 400 error
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid project ID format',
      });
    }

    const project = await Project.findById(req.params.id)
      .populate('owner', 'name email role avatar')
      .populate('teamMembers', 'name email role avatar');

    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found',
      });
    }

    // Verify user is either owner or a team member
    const isOwner = project.owner._id.toString() === req.user._id.toString();
    const isMember = project.teamMembers.some(
      (m) => m._id.toString() === req.user._id.toString()
    );

    if (!isOwner && !isMember) {
      return res.status(403).json({
        success: false,
        message: 'Access denied: You are not a member of this project',
      });
    }

    res.status(200).json({
      success: true,
      project,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update project details (title, description)
 * @route   PUT /api/projects/:id
 * @access  Private (Owner only)
 */
const updateProject = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid project ID format',
      });
    }

    const { title, description } = req.body;
    const project = await Project.findById(req.params.id);

    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found',
      });
    }

    // Role check: Only the project owner can update project settings
    if (project.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: Only the project owner can edit project settings',
      });
    }

    // Reject explicitly blank title instead of silently ignoring it
    if (title !== undefined) {
      if (!title || !title.trim()) {
        return res.status(400).json({
          success: false,
          message: 'Project title cannot be empty',
        });
      }
      project.title = title.trim();
    }
    if (description !== undefined) {
      project.description = String(description).trim();
    }

    await project.save();

    const updatedProject = await Project.findById(project._id)
      .populate('owner', 'name email role avatar')
      .populate('teamMembers', 'name email role avatar');

    res.status(200).json({
      success: true,
      message: 'Project updated successfully',
      project: updatedProject,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete project
 * @route   DELETE /api/projects/:id
 * @access  Private (Owner only)
 */
const deleteProject = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid project ID format',
      });
    }

    const project = await Project.findById(req.params.id);

    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found',
      });
    }

    // Role check: Only owner can delete project
    if (project.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: Only the project owner can delete this project',
      });
    }

    // Cascade delete associated tickets and their comments so no orphans remain in Atlas
    const projectTickets = await Ticket.find({ projectId: req.params.id }).select('_id');
    const ticketIds = projectTickets.map((t) => t._id);
    if (ticketIds.length > 0) {
      await Comment.deleteMany({ ticketId: { $in: ticketIds } });
    }
    await Ticket.deleteMany({ projectId: req.params.id });
    await Project.findByIdAndDelete(req.params.id);

    res.status(200).json({
      success: true,
      message: 'Project deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Add a team member by email
 * @route   POST /api/projects/:id/members
 * @access  Private (Owner only)
 */
const addTeamMember = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid project ID format',
      });
    }

    const { email } = req.body;

    if (!email || !email.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Please provide the user email to invite',
      });
    }

    const project = await Project.findById(req.params.id);

    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found',
      });
    }

    // Role check: Only owner can manage members
    if (project.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: Only the project owner can add team members',
      });
    }

    // Look up target user in database
    const targetUser = await User.findOne({ email: email.trim().toLowerCase() });
    if (!targetUser) {
      return res.status(404).json({
        success: false,
        message: `User with email "${email}" is not registered. Please have them create an account first.`,
      });
    }

    // Check if already a member or owner
    const alreadyMember = project.teamMembers.some(
      (mId) => mId.toString() === targetUser._id.toString()
    );

    if (alreadyMember) {
      return res.status(400).json({
        success: false,
        message: `User "${targetUser.name}" (${email}) is already a member of this project`,
      });
    }

    // Add user to team
    project.teamMembers.push(targetUser._id);
    await project.save();

    const updatedProject = await Project.findById(project._id)
      .populate('owner', 'name email role avatar')
      .populate('teamMembers', 'name email role avatar');

    res.status(200).json({
      success: true,
      message: `${targetUser.name} added to the project team successfully`,
      project: updatedProject,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Remove a team member by User ID
 * @route   DELETE /api/projects/:id/members/:memberId
 * @access  Private (Owner only)
 */
const removeTeamMember = async (req, res, next) => {
  try {
    const { id: projectId, memberId } = req.params;

    if (!mongoose.isValidObjectId(projectId) || !mongoose.isValidObjectId(memberId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid project or member ID format',
      });
    }

    const project = await Project.findById(projectId);

    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found',
      });
    }

    // Role check: Only owner can remove members
    if (project.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: Only the project owner can remove team members',
      });
    }

    // Owner cannot be removed from their own project
    if (memberId === project.owner.toString()) {
      return res.status(400).json({
        success: false,
        message: 'The project owner cannot be removed from the project team',
      });
    }

    // Verify member exists in team
    const isMember = project.teamMembers.some(
      (mId) => mId.toString() === memberId
    );
    if (!isMember) {
      return res.status(400).json({
        success: false,
        message: 'This user is not a member of this project',
      });
    }

    // Filter out the member
    project.teamMembers = project.teamMembers.filter(
      (mId) => mId.toString() !== memberId
    );
    await project.save();

    // Unassign any project tickets previously assigned to the removed member
    await Ticket.updateMany(
      { projectId, assignee: memberId },
      { $set: { assignee: null } }
    );

    const updatedProject = await Project.findById(project._id)
      .populate('owner', 'name email role avatar')
      .populate('teamMembers', 'name email role avatar');

    res.status(200).json({
      success: true,
      message: 'Team member removed successfully',
      project: updatedProject,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createProject,
  getProjects,
  getProjectById,
  updateProject,
  deleteProject,
  addTeamMember,
  removeTeamMember,
};
