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
│   ├── vercel.json            # Vercel SPA rewrite rules for React Router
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
- [x] **Day 7: Buffer & Integration Testing**
  - Audited client & server for edge cases (expired JWT redirect, invalid ObjectId handling, regex escaping, page refresh state).
  - Verified all Auth, Forgot/Reset Password, Project, and Ticket APIs against MongoDB Atlas.
  - Updated documentation and verified zero lint/build errors.
- [x] **Day 8: Kanban Drag-and-Drop**
  - 3-column Kanban board (To Do, In Progress, Done) powered by `@dnd-kit`.
  - Mouse, mobile touch, and keyboard drag-and-drop with horizontal mobile scrolling.
  - Optimistic drag status updates with backend persistence and rollback on error.
- [x] **Day 9: Threaded Comments**
  - Comment schema (`ticketId`, `userId`, `text`, `parentId`, timestamps) with cascade delete.
  - Protected comment APIs (post, reply, chronological list, author/owner delete).
  - Ticket detail modal with threaded discussion UI, reply boxes, and relative timestamps.
- [x] **Day 10: Filtering & Keyword Search**
  - Server-side filters (`status`, `priority`, `assignee`, escaped `search`) and sorting (`newest`, `oldest`, `priority`).
  - Debounced search (`400ms`), URL query string persistence, and shared responsive filter bar across Tickets and Kanban Board.
- [x] **Day 11: Edit & Delete Tickets**
  - Reusable role-based permission middleware (`requireTicketPermission`, `canEditTicket`, `canDeleteTicket`).
  - Strict update field allowlist (`title`, `description`, `priority`, `status`, `assignee`) and cascade comment deletion.
  - Edit Ticket modal and Delete confirmation popup across List, Kanban Board, and Ticket Detail views.
- [x] **Day 12: Deployment Readiness**
  - Production CORS allowlist, `VITE_API_URL` config, Vercel SPA rewrites, and Render/Atlas/Vercel deployment docs.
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

---

## 🔌 API Endpoints

All protected endpoints require an `Authorization: Bearer <token>` header.

### Health
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/health` | Public | Server & MongoDB connection diagnostics |

### Authentication (`/api/auth`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/api/auth/register` | Public | Register a new user and return JWT |
| `POST` | `/api/auth/login` | Public | Authenticate user and return JWT |
| `GET` | `/api/auth/me` | Protected | Get currently authenticated user profile |
| `POST` | `/api/auth/forgot-password` | Public (Rate-limited) | Request password reset link (15-min expiry) |
| `POST` | `/api/auth/reset-password/:token` | Public | Reset password using raw reset token |

### Projects (`/api/projects`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/projects` | Protected | List projects where user is owner or member |
| `POST` | `/api/projects` | Protected | Create a new project |
| `GET` | `/api/projects/:id` | Project Members | Get single project details |
| `PUT` | `/api/projects/:id` | Owner Only | Update project title/description |
| `DELETE` | `/api/projects/:id` | Owner Only | Delete project and its associated tickets |
| `POST` | `/api/projects/:id/members` | Owner Only | Add registered team member by email |
| `DELETE` | `/api/projects/:id/members/:memberId` | Owner Only | Remove team member and unassign their tickets |

### Tickets (`/api/tickets`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/api/tickets` | Project Members | Create ticket (assignee must be a project member) |
| `GET` | `/api/tickets?projectId=...` | Project Members | List, filter (`status`, `priority`, `assignee`, `search`), and sort (`newest`, `oldest`, `priority`) tickets |
| `GET` | `/api/tickets/project/:projectId` | Project Members | List, filter, and sort tickets for a specific project |
| `GET` | `/api/tickets/:id` | Project Members | Get single ticket details |
| `PUT` | `/api/tickets/:id` | Project Members | Update ticket fields, status, priority, or assignee |
| `PATCH` | `/api/tickets/:id/assign` | Project Members | Assign or unassign a ticket |
| `DELETE` | `/api/tickets/:id` | Owner or Author | Delete a ticket and its comments |

### Comments (`/api/comments`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/api/comments` | Project Members | Post a comment or threaded reply (`parentId`) on a ticket |
| `GET` | `/api/comments/ticket/:ticketId` | Project Members | List comments for a ticket (oldest first, populated user) |
| `DELETE` | `/api/comments/:id` | Author or Project Owner | Delete a comment and its nested replies |

---

## 🔐 Environment Variables

### Server (`/server`)
| Name | Purpose |
|---|---|
| `PORT` | Port the Express server listens on (automatically supplied by Render in production) |
| `NODE_ENV` | Runtime mode (`development` or `production`) controlling security & error behavior |
| `MONGO_URI` | MongoDB Atlas connection string |
| `JWT_SECRET` | Secret key used to sign and verify JWT authentication tokens |
| `JWT_EXPIRE` | Token expiration lifetime |
| `CLIENT_URL` | Allowed frontend origin(s) for CORS (supports comma-separated URLs) and password reset links |
| `SMTP_HOST` | SMTP server hostname for sending password reset emails |
| `SMTP_PORT` | SMTP server port |
| `SMTP_USER` | SMTP authentication username |
| `SMTP_PASS` | SMTP authentication password |
| `EMAIL_FROM` | Sender name and address shown on outgoing emails |

### Client (`/client`)
| Name | Purpose |
|---|---|
| `VITE_API_URL` | Base URL of the backend REST API (including `/api`) used by the React frontend |

---

## 🚀 Deployment

Follow these steps **in order** to deploy the full-stack application using **MongoDB Atlas** (database), **Render** (backend), and **Vercel** (frontend).

### Order of Deployment
1. **MongoDB Atlas** (Database & Network Access)
2. **Render** (Backend API)
3. **Vercel** (Frontend Client)
4. **Update Render `CLIENT_URL`** with the live Vercel domain

### Step 1: MongoDB Atlas (Network Access & Connection String)
1. Log in to [MongoDB Atlas](https://www.cloud.mongodb.com/) and select your cluster.
2. Go to **Security → Network Access** and click **Add IP Address**.
3. Select **Allow Access from Anywhere** (`0.0.0.0/0`) — or whitelist your Render service's outbound IPs — so Render can connect to the database.
4. Ensure a database user exists under **Security → Database Access** with read/write permissions.
5. Under **Database → Connect → Drivers**, copy your `MONGO_URI` connection string.

### Step 2: Render (Backend API)
1. Log in to [Render](https://render.com/), click **New + → Web Service**, and connect your GitHub repository.
2. Configure the service settings:
   - **Root Directory**: `server`
   - **Runtime**: `Node`
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
3. Add the required **Environment Variables** in Render's dashboard:
   - `NODE_ENV` (`production`)
   - `MONGO_URI` (from Step 1)
   - `JWT_SECRET` (strong random secret)
   - `JWT_EXPIRE`
   - `CLIENT_URL` (temporarily set to a placeholder; you will update this with your Vercel URL in Step 4)
   - `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM` (if using email delivery for password resets)
4. Deploy the service and copy its live URL (e.g., `https://your-service.onrender.com`).
5. Verify the server is healthy by visiting `https://your-service.onrender.com/api/health`.

### Step 3: Vercel (Frontend Client)
1. Log in to [Vercel](https://vercel.com/), click **Add New → Project**, and import the same repository.
2. Configure the project settings:
   - **Root Directory**: `client`
   - **Framework Preset**: `Vite`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
3. Add the **Environment Variable**:
   - `VITE_API_URL` → your Render backend API URL ending in `/api` (e.g., `https://your-service.onrender.com/api`)
4. Deploy. `client/vercel.json` is already configured with rewrite rules so React Router paths (such as `/dashboard` and `/reset-password/:token`) work properly on page refresh.
5. Copy your live Vercel frontend URL (e.g., `https://your-app.vercel.app`).

### Step 4: Final CORS Sync on Render
1. Return to your Render Web Service → **Environment**.
2. Set `CLIENT_URL` to your live Vercel URL (comma-separated if you want to allow multiple origins, such as a custom domain and preview domain).
3. Save changes and allow Render to redeploy so CORS headers and password-reset email links point to your live frontend.
