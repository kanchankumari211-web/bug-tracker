/**
 * Project Routes
 * Defines protected endpoints for project creation, listing, updating, deletion,
 * and team member invitations.
 */
const express = require('express');
const {
  createProject,
  getProjects,
  getProjectById,
  updateProject,
  deleteProject,
  addTeamMember,
  removeTeamMember,
} = require('../controllers/projectController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

// All project routes require authentication
router.use(protect);

router.route('/')
  .post(createProject)
  .get(getProjects);

router.route('/:id')
  .get(getProjectById)
  .put(updateProject)
  .delete(deleteProject);

// Team member management routes
router.post('/:id/members', addTeamMember);
router.delete('/:id/members/:memberId', removeTeamMember);

module.exports = router;
