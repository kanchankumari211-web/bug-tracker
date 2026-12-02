/**
 * Comment Routes
 * Exposes protected endpoints for creating, listing, and deleting threaded comments.
 */
const express = require('express');
const {
  createComment,
  getCommentsByTicket,
  deleteComment,
} = require('../controllers/commentController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

// All comment routes require authentication
router.use(protect);

router.route('/')
  .post(createComment)
  .get(getCommentsByTicket); // supports ?ticketId=...

router.get('/ticket/:ticketId', getCommentsByTicket);
router.delete('/:id', deleteComment);

module.exports = router;
