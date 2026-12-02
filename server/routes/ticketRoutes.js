/**
 * Ticket Routes
 * Exposes protected endpoints for ticket creation, retrieval, filtering, updates,
 * deletion, and assignment with role-based permission middleware.
 */
const express = require('express');
const {
  createTicket,
  getTicketsByProject,
  getTicketById,
  updateTicket,
  deleteTicket,
  assignTicket,
} = require('../controllers/ticketController');
const { protect } = require('../middleware/authMiddleware');
const { requireTicketPermission } = require('../middleware/permissions');

const router = express.Router();

// All ticket routes require JWT authentication
router.use(protect);

// Collection routes
router.route('/')
  .post(createTicket)
  .get(getTicketsByProject); // supports ?projectId=... and filters

// Project-scoped listing route
router.get('/project/:projectId', getTicketsByProject);

// Single ticket operations protected by reusable role-based permission middleware
router.route('/:id')
  .get(requireTicketPermission('view'), getTicketById)
  .put(requireTicketPermission('edit'), updateTicket)
  .delete(requireTicketPermission('delete'), deleteTicket);

// Direct assignment endpoint
router.patch('/:id/assign', requireTicketPermission('edit'), assignTicket);

module.exports = router;
