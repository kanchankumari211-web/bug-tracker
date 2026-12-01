/**
 * Rate Limiting Middleware
 * Protects sensitive endpoints (e.g. forgot-password) against spam and brute-force attacks.
 */
const rateLimit = require('express-rate-limit');

// Limit forgot-password requests to 5 attempts per 15 minutes per IP
const forgotPasswordLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // Limit each IP to 5 requests per windowMs
  standardHeaders: true, // Return rate limit info in `RateLimit-*` headers
  legacyHeaders: false, // Disable `X-RateLimit-*` headers
  message: {
    success: false,
    message: 'Too many password reset requests from this IP. Please try again after 15 minutes.',
  },
});

module.exports = {
  forgotPasswordLimiter,
};
