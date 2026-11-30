# 🐛 Jira-like Bug Tracker / Issue Tracker (MERN Stack)

A modern, production-ready Issue and Bug Tracking web application modeled after Jira and Linear, built on the **MERN** stack (MongoDB, Express, React, Node.js) with Tailwind CSS and Drag-and-Drop Kanban boards.

---

## 🚀 Tech Stack

### Frontend (`/client`)
- **React 18 / 19 (Vite)**: Ultra-fast builds and hot-module replacement (HMR).
- **Tailwind CSS**: Modern utility-first styling for agile SaaS dashboards.
- **React Router (v6/v7)**: Client-side routing and protected route guards.
- **@dnd-kit**: Flexible, accessible, and performant drag-and-drop toolkit for the Kanban board.
- **React Context API**: Lightweight, centralized state management for authentication, active project selection, and toasts.
- **Lucide React**: Clean, modern iconography for status, priority, and navigation.

### Backend (`/server`)
- **Node.js + Express**: RESTful API organized with clean **MVC architecture** (Models, Controllers, Routes, Middleware).
- **MongoDB Atlas + Mongoose**: Cloud NoSQL database with schema validation and population.
- **JWT (JSON Web Tokens) & bcryptjs**: Stateless token authentication and salted password hashing.
- **Helmet & CORS**: Comprehensive HTTP security headers and cross-origin resource sharing policy.
- **dotenv**: Environment variable configuration management.

---

## 📁 Project Structure

```text
bug-tracker/
├── package.json               # Root scripts to orchestrate client and server
├── .env.example               # Root configuration references
├── README.md                  # Complete documentation and setup guide
├── client/                    # Frontend React application (Vite + Tailwind)
│   ├── public/
│   ├── src/
│   │   ├── api/               # Fetch API wrapper & endpoints
│   │   ├── assets/            # Static assets & icons
│   │   ├── components/        # Reusable UI components (Modals, Badges, Toasts)
│   │   ├── context/           # Centralized Context providers (Auth, Project)
│   │   ├── hooks/             # Custom React hooks
│   │   ├── layouts/           # Dashboard shell, Sidebar, Navbar, Breadcrumbs
│   │   ├── pages/             # Route views (Login, Register, Board, Projects)
│   │   ├── App.jsx            # Core routing & provider tree
│   │   ├── index.css          # Tailwind directives & global utility classes
│   │   └── main.jsx           # DOM mounting entrypoint
│   ├── index.html
│   ├── tailwind.config.js     # Tailwind design system configuration
│   ├── postcss.config.js      # PostCSS processor config
│   ├── vite.config.js         # Vite configuration
│   ├── .env.example           # Frontend environment variable template
│   └── package.json           # Client dependencies & scripts
│
└── server/                    # Backend Node.js / Express API
    ├── config/
    │   └── db.js              # MongoDB Atlas connection handler
    ├── controllers/           # Request/response handlers (Auth, Projects, Tickets, etc.)
    │   └── healthController.js# Server diagnostics & health checks
    ├── middleware/            # Auth guards, validators, global error handling
    │   └── errorHandler.js    # Standardized 404 & 500 error responses
    ├── models/                # Mongoose schemas (User, Project, Ticket, Comment)
    ├── routes/                # Express API endpoint definitions
    │   └── healthRoutes.js    # Health check routes
    ├── server.js              # Express app initialization & middleware pipeline
    ├── .env.example           # Backend environment variable template
    ├── .env                   # Local backend environment variables (gitignored)
    └── package.json           # Server dependencies & scripts
```

---

## 📅 2-Week Development Roadmap

- [x] **Day 1: Project Setup**
  - Scaffold `/client` (Vite + React + Tailwind CSS) and `/server` (Node + Express + MongoDB Atlas).
  - Configure Helmet, CORS, JSON parsing, error handling middlewares.
  - Setup environment variable templates (`.env.example`) and connection configurations.
- [x] **Day 2: Authentication**
  - User model (name, email, password hashing via bcryptjs).
  - Register & Login REST APIs returning signed JWT tokens.
  - AuthContext and protected route wrapper on frontend.
- [x] **Day 3: Project Management**
  - Project schema (title, description, owner, team members).
  - CRUD endpoints for projects + add/remove team members by email.
  - Project listing & creation UI, ProjectContext, and modals.
- [x] **Day 4: Ticket Model & Backend APIs**
  - Ticket schema (title, description, priority, status, assignee, projectId, createdBy, createdAt).
  - Ticket CRUD endpoints with filtering, assignment, and access control.
  - Project membership authorization and assignee validation.
- [x] **Day 5: Frontend – Create & Display Tickets**
  - Ticket form/modal with fields (title, description, priority, status, assignee scoped to project).
  - Ticket list UI per project with priority/status badges, metadata, and search filters.
  - Skeletons, empty states, and toast notifications.
- [x] **Day 6: UI Enhancements & Dashboard Layout**
  - Collapsible sidebar navigation layout with Tailwind (desktop icon collapse + mobile slide-in drawer).
  - Project selector dropdown in navbar and active workspace indicators.
  - Dynamic breadcrumbs navigation and fully responsive mobile drawer.
  - Dedicated pages for Dashboard, Projects, and Tickets.
- [ ] **Day 7: Buffer & Integration Testing**
  - Verify API endpoints, handle edge cases, and commit milestones.
- [ ] **Day 8: Kanban Drag-and-Drop**
  - 3-column Kanban board (To Do, In Progress, Done) powered by `@dnd-kit`.
  - Optimistic drag reordering with backend status persistence.
- [ ] **Day 9: Threaded Comments**
  - Comment schema, ticket discussion thread UI with real-time updates.
- [ ] **Day 10: Filtering & Keyword Search**
  - Search bar and dropdown filters (status, priority, assignee) handled via query params on API.
- [ ] **Day 11: Edit & Delete Tickets**
  - Edit modal, confirmation dialogs, role-based permission checks.
- [ ] **Day 12: Deployment Readiness**
  - Production builds, Atlas IP whitelisting, deployment configurations.
- [ ] **Day 13: Polish & UX**
  - Responsive mobile drawer, skeleton loaders, toast notifications.
- [ ] **Day 14: Final E2E Verification & Walkthrough**

---

## 🛠️ Getting Started (Local Development)

### 1. Prerequisites
- **Node.js** (v18 or higher)
- **MongoDB Atlas** account (or local MongoDB)

### 2. Configure Environment Variables
Copy `.env.example` in both root or subdirectories:
```bash
# In /server
cp .env.example .env
```
Edit `/server/.env` with your MongoDB Atlas connection string:
```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb+srv://<username>:<password>@cluster0.mongodb.net/bugtracker?retryWrites=true&w=majority
JWT_SECRET=your_super_secret_jwt_key_here
CLIENT_URL=http://localhost:5173
```

### 3. Run the Backend Server
```bash
cd server
npm run dev
```
The server will start at `http://localhost:5000`. You can verify health via:
`http://localhost:5000/api/health`

### 4. Run the Frontend Client
```bash
cd client
npm run dev
```
The frontend will start at `http://localhost:5173`.
