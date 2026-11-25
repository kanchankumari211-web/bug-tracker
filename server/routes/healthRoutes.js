/**
 * Health and Diagnostics Routes
 */
const express = require('express');
const { checkHealth } = require('../controllers/healthController');

const router = express.Router();

// GET /api/health - Diagnostic endpoint to verify API and DB health
router.get('/', checkHealth);

module.exports = router;
