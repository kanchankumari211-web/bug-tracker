/**
 * Authentication Routes
 * Exposes registration, login, session verification, and password reset endpoints.
 */
const express = require('express');
const {
  registerUser,
  loginUser,
  getMe,
  forgotPassword,
  resetPassword,
} = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');
const { forgotPasswordLimiter } = require('../middleware/rateLimiter');

const router = express.Router();

// Public credentials routes
router.post('/register', registerUser);
router.post('/login', loginUser);

// Password reset routes
router.post('/forgot-password', forgotPasswordLimiter, forgotPassword);
router.post('/reset-password/:token', resetPassword);

// Protected session route
router.get('/me', protect, getMe);

module.exports = router;
