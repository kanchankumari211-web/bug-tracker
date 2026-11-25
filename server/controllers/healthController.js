/**
 * Health Controller
 * Provides an endpoint to verify server status, uptime, and database connectivity.
 */
const mongoose = require('mongoose');

const checkHealth = (req, res) => {
  const stateMap = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };

  const dbState = stateMap[mongoose.connection.readyState] || 'unknown';

  res.status(200).json({
    success: true,
    message: 'Bug Tracker API is running smoothly',
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.floor(process.uptime()),
    database: {
      status: dbState,
      isConnected: mongoose.connection.readyState === 1,
    },
    environment: process.env.NODE_ENV || 'development',
  });
};

module.exports = {
  checkHealth,
};
