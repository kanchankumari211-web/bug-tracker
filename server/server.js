/**
 * Express Server Entry Point
 * Configures security middleware, parsing, database connection, and API routes.
 */
const express = require('express');
const dotenv = require('dotenv');
const cors = require('cors');
const helmet = require('helmet');
const connectDB = require('./config/db');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');

// Route imports
const healthRoutes = require('./routes/healthRoutes');
const authRoutes = require('./routes/authRoutes');
const projectRoutes = require('./routes/projectRoutes');
const ticketRoutes = require('./routes/ticketRoutes');
const commentRoutes = require('./routes/commentRoutes');

// Load environment variables from .env file
dotenv.config();

// Initialize express app
const app = express();

// Connect to MongoDB Atlas (if MONGO_URI is set)
if (process.env.MONGO_URI) {
  connectDB();
} else {
  console.warn('[Warning] MONGO_URI not found in environment. Database connection skipped.');
}

const isProduction = process.env.NODE_ENV === 'production';

// Trust reverse proxy headers (e.g. Render) so rate limiting uses the real client IP
if (isProduction) {
  app.set('trust proxy', 1);
}

// Parse comma-separated CLIENT_URL values, trimming whitespace and trailing slashes
const allowedOrigins = (process.env.CLIENT_URL || '')
  .split(',')
  .map((origin) => origin.trim().replace(/\/+$/, ''))
  .filter((origin) => Boolean(origin) && origin !== '*');

const isLocalDevOrigin = (origin) =>
  /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);

const corsOptions = {
  origin: (origin, callback) => {
    // Allow requests without an Origin header (health checks, server-to-server, curl)
    if (!origin) return callback(null, true);

    const normalizedOrigin = origin.trim().replace(/\/+$/, '');
    if (
      allowedOrigins.includes(normalizedOrigin) ||
      (!isProduction && isLocalDevOrigin(normalizedOrigin))
    ) {
      return callback(null, true);
    }

    return callback(new Error(`CORS error: origin ${origin} is not allowed`));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Authorization', 'Content-Type'],
  optionsSuccessStatus: 204,
};

// 1. Security & CORS Middlewares (CORS + preflight before security headers and routes)
app.use(cors(corsOptions));
app.options('*', cors(corsOptions));
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
); // Sets secure HTTP headers without blocking cross-origin API reads

// 2. Request Body Parsers
app.use(express.json()); // Parses application/json
app.use(express.urlencoded({ extended: true })); // Parses application/x-www-form-urlencoded

// 3. API Routes
app.use('/api/health', healthRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/tickets', ticketRoutes);
app.use('/api/comments', commentRoutes);

// Root informational endpoint
app.get('/', (req, res) => {
  res.json({
    name: 'Bug Tracker / Issue Tracker API',
    status: 'online',
    version: '1.0.0',
    endpoints: {
      health: '/api/health',
      auth: {
        register: 'POST /api/auth/register',
        login: 'POST /api/auth/login',
        me: 'GET /api/auth/me (Protected)',
        forgotPassword: 'POST /api/auth/forgot-password',
        resetPassword: 'POST /api/auth/reset-password/:token',
      },
      projects: {
        list: 'GET /api/projects (Protected)',
        create: 'POST /api/projects (Protected)',
        getById: 'GET /api/projects/:id (Protected)',
        update: 'PUT /api/projects/:id (Protected, Owner only)',
        delete: 'DELETE /api/projects/:id (Protected, Owner only)',
        addMember: 'POST /api/projects/:id/members (Protected, Owner only)',
        removeMember: 'DELETE /api/projects/:id/members/:memberId (Protected, Owner only)',
      },
      tickets: {
        create: 'POST /api/tickets (Protected, Project members)',
        listByProject: 'GET /api/tickets/project/:projectId or GET /api/tickets?projectId=...',
        getById: 'GET /api/tickets/:id (Protected)',
        update: 'PUT /api/tickets/:id (Protected)',
        delete: 'DELETE /api/tickets/:id (Protected, Owner or Author)',
        assign: 'PATCH /api/tickets/:id/assign (Protected, Project members)',
      },
      comments: {
        create: 'POST /api/comments (Protected, Project members)',
        listByTicket: 'GET /api/comments/ticket/:ticketId or GET /api/comments?ticketId=...',
        delete: 'DELETE /api/comments/:id (Protected, Author or Project Owner)',
      },
    },
  });
});

// 4. Error Handling Middlewares
app.use(notFoundHandler);
app.use(errorHandler);

// 5. Server Listener
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`[Server] Running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
});
