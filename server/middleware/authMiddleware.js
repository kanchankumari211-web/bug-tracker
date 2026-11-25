/**
 * Authentication Middleware
 * Protects routes by validating JWT bearer tokens and injecting user into req.user
 */
const jwt = require('jsonwebtoken');
const User = require('../models/User');

const protect = async (req, res, next) => {
  let token;

  // Extract Bearer token from the Authorization header
  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    try {
      token = req.headers.authorization.split(' ')[1];

      // Decode and verify the token signature
      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      // Fetch user from DB excluding the password hash
      const user = await User.findById(decoded.id).select('-password');

      if (!user) {
        return res.status(401).json({
          success: false,
          message: 'User belonging to this token no longer exists.',
        });
      }

      req.user = user;
      return next();
    } catch (error) {
      console.error('[Auth Middleware Error]:', error.message);
      return res.status(401).json({
        success: false,
        message: 'Not authorized: token is invalid or has expired.',
      });
    }
  }

  // No token supplied
  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Not authorized: no authentication token provided.',
    });
  }
};

module.exports = { protect };
