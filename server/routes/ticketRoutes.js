/**
 * Ticket Routes
 * Exposes protected endpoints for ticket creation, retrieval, filtering, updates,
 * deletion, and assignment.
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

const router = express.Router();

// All ticket routes require authentication
router.use(protect);

// Standard collection routes
router.route('/')
  .post(createTicket)
  .get(getTicketsByProject); // supports ?projectId=... and filters

// Project-specific direct route
router.get('/project/:projectId', getTicketsByProject);

// Single ticket operations
router.route('/:id')
  .get(getTicketById)
  .put(updateTicket)
  .delete(deleteTicket);

// Direct assignment endpoint
router.patch('/:id/assign', assignTicket);

module.exports = router;
