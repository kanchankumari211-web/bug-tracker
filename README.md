# BugTracker — Full-Stack Issue & Bug Tracking App

A modern Jira-style issue tracking and agile Kanban web application built with the MERN stack, featuring JWT authentication, role-based project permissions, drag-and-drop workflows, and threaded ticket discussions.

---

## Live Demo

- **Frontend (Vercel):** https://bug-tracker-nu-henna.vercel.app
- **Backend API (Render):** https://bug-tracker-fa1p.onrender.com
- **API Health Check:** https://bug-tracker-fa1p.onrender.com/api/health

> **Note:** The backend runs on Render's free tier, so the very first request after inactivity may take 30–60 seconds to wake up. The UI automatically displays a non-blocking wake-up notice whenever a request exceeds 4 seconds.

---

## Features

- **Authentication & Password Recovery:** Secure user registration, login, persistent JWT session verification, automatic logout on expired tokens, and email/console-assisted forgot & reset password flows (with SHA-256 hashed 15-minute reset tokens and rate limiting).
- **Project Workspaces & Team Management:** Create, edit, and delete project workspaces; invite registered teammates by email; remove members (automatically unassigning their open tickets); and switch active projects from the navbar with refresh persistence.
- **Ticket Backlog & CRUD:** Create, view, edit, assign, and delete tickets with title, description, priority (`Low`, `Medium`, `High`, `Critical`), status (`To Do`, `In Progress`, `Done`), and project-scoped assignees.
- **Role-Based Permissions:** Enforced on both backend and UI — project owners can edit/delete any ticket and manage members, project members can create/edit tickets and delete tickets they authored, and non-members are denied access (`403`).
- **Interactive Kanban Board:** 3-column `@dnd-kit` board supporting mouse, mobile touch, and keyboard drag-and-drop with optimistic UI updates and automatic rollback + error toast on failure.
- **Server-Side Filtering, Search & Sorting:** Filter tickets by status, priority, assignee (including `Unassigned`), and debounced case-insensitive keyword search (title + description), sorted by newest, oldest, or priority with URL query persistence.
- **Threaded Comments:** Post top-level comments and nested replies inside the ticket detail modal, with relative timestamps and author/project-owner delete permissions.
- **Responsive UX & Polish:** Collapsible desktop sidebar, slide-in mobile drawer, reusable loading skeletons, unified auto-dismissing toast notifications, retryable network error screens, custom 404 page, and accessible keyboard focus rings + ARIA labels.

---

## Tech Stack

### Frontend (`/client`)
| Technology | Purpose |
|---|---|
| **React 19** | Component-based UI architecture and interactive state management |
| **Vite** | Fast development server (HMR) and optimized production bundling |
| **Tailwind CSS** | Utility-first responsive layout, typography, and design tokens |
| **React Router v7** | Client-side routing, protected route guards, URL filter persistence, and custom 404 handling |
| **@dnd-kit (`core`, `sortable`, `utilities`)** | Accessible mouse, touch, and keyboard Kanban drag-and-drop |
| **React Context API** | Shared global state for authentication (`AuthContext`), active workspace (`ProjectContext`), and notifications (`ToastContext`) |
| **Lucide React** | Crisp vector icons across navigation, badges, modals, and status states |

### Backend (`/server`)
| Technology | Purpose |
|---|---|
| **Node.js & Express** | RESTful API server structured with MVC separation (models, controllers, routes, middleware) |
| **MongoDB Atlas & Mongoose** | Managed cloud NoSQL database with schemas, indexes, validation, and relational population |
| **JSON Web Tokens (`jsonwebtoken`)** | Stateless Bearer token signing and verification for protected endpoints |
| **bcryptjs** | Salted password hashing before database persistence |
| **Nodemailer** | Transactional SMTP password-reset email dispatch (with development console fallback) |
| **Helmet & CORS** | Secure HTTP headers and origin-restricted Cross-Origin Resource Sharing |
| **express-rate-limit** | Brute-force and spam protection on sensitive authentication routes |
| **dotenv** | Environment-based configuration management |

---

## Project Structure

```text
bug-tracker/
├── screenshots/                   # Application screenshots for documentation
│   └── .gitkeep
├── .env.example                   # Monorepo environment variable template
├── package.json                   # Root helper scripts for client & server
├── README.md                      # Project documentation
├── client/                        # React + Vite frontend
│   ├── public/
│   │   └── favicon.svg
│   ├── src/
│   │   ├── api/
│   │   │   └── apiClient.js       # Fetch wrapper, auth 401 listener & slow-wake detector
│   │   ├── components/            # Modals, Kanban cards/columns, filter bar, skeletons, toasts
│   │   ├── context/               # AuthContext, ProjectContext, ToastContext
│   │   ├── hooks/                 # useTicketFilters (URL sync & debounced search)
│   │   ├── layouts/               # DashboardLayout shell
│   │   ├── pages/                 # Dashboard, Board, Tickets, Projects, Auth & 404 pages
│   │   ├── utils/                 # Relative timestamps & client permission helpers
│   │   ├── App.jsx                # Router, ErrorBoundary, ToastProvider & route guards
│   │   └── index.css              # Tailwind directives & global focus-visible styles
│   ├── .env.example               # Frontend environment variable template
│   ├── index.html
│   ├── package.json
│   └── vercel.json                # Vercel SPA rewrite rules for React Router
└── server/                        # Node.js + Express backend API
    ├── config/
    │   └── db.js                  # MongoDB Atlas connection setup
    ├── controllers/               # Route business logic (Auth, Projects, Tickets, Comments, Health)
    ├── middleware/                # JWT guard, ticket permissions, rate limiter & error handler
    ├── models/                    # Mongoose schemas (User, Project, Ticket, Comment)
    ├── routes/                    # Express REST route definitions
    ├── scripts/
    │   └── seedTickets.js         # Manual development seed script (blocked in production)
    ├── .env.example               # Backend environment variable template
    ├── package.json
    └── server.js                  # Express entry point & CORS/Helmet setup
```

---

## Screenshots

> Add your screenshots to the `screenshots/` directory using the filenames below.

| View | Preview |
|---|---|
| **Dashboard & Workspace Overview** | ![<img width="1347" height="691" alt="dashboard png" src="https://github.com/user-attachments/assets/829ab78f-6fab-4819-a1d4-00201b5dbd9b" /> |
| **Kanban Drag-and-Drop Board** | ![Kanban Board](./screen<img width="1348" height="699" alt="kanban-board png" src="https://github.com/user-attachments/assets/45bbeaa4-7526-4ba9-8332-f4b0cc8bf4d4" />
shots/kanban-board.png) |
| **Ticket Details & Threaded Comments** | !<img width="1352" height="694" alt="filters" src="https://github.com/user-attachments/assets/6e687221-ff47-44b4-b768-57dd37950fea" /> <img width="1335" height="690" alt="thread comments png " src="https://github.com/user-attachments/assets/f051b8e5-2f45-4587-ab86-f3c7d121e97f" />

| **Projects Directory** | ![Projects]![Uploading project<img width="1357" height="690" alt="projects" src="https://github.com/user-attachments/assets/9624a716-d21b-4b72-beb5-a06a684ac72f" />
s.png…]()
(./screenshots/projects.png) |
| **Search & Filters** | ![Filters](.<img width="1352" height="694" alt="filters" src="https://github.com/user-attachments/assets/140a168b-678f-4115-8616-ea8a2d0ebcf5" />
/screenshots/filters.png) |
| **Mobile View** | ![Mobile](./scre<img width="768" height="694" alt="mobile" src="https://github.com/user-attachments/assets/31838c19-e74f-4c10-9ce5-aae2613c82c8" />
enshots/mobile.png) |


---

## Local Setup Instructions

### Prerequisites
- **Node.js** v18 or higher

- **npm** v9 or higher
- **MongoDB Atlas** cluster (or a local MongoDB instance)

### 1. Clone the Repository
```bash
git clone https://github.com/kanchankumari211-web/bug-tracker.git
cd bug-tracker
```

### 2. Install Dependencies
Install dependencies for both the server and client:
```bash
npm run install:all
```
*(Or manually run `npm install` inside both `server/` and `client/`.)*

### 3. Configure Environment Variables
Create `.env` files from the provided `.env.example` templates:

```bash
# Backend
cp server/.env.example server/.env

# Frontend
cp client/.env.example client/.env
```

Fill in `server/.env` with your MongoDB Atlas URI, a strong `JWT_SECRET`, and `CLIENT_URL` (e.g., `http://localhost:5173`), and verify `client/.env` sets `VITE_API_URL` to your local backend API URL. Never commit `.env` files to version control.

### 4. Run the Development Servers
Open two terminals (or use the root scripts):

```bash
# Terminal 1: Start Express API server (defaults to port 5000)
cd server
npm run dev

# Terminal 2: Start Vite React dev server (defaults to port 5173)
cd client
npm run dev
```

Verify the backend health endpoint in your browser at `/api/health`.

---

## Environment Variables

Names and purpose only (refer to `server/.env.example` and `client/.env.example` for template format):

### Server (`/server`)
| Variable | Purpose |
|---|---|
| `PORT` | Port the Express server listens on (automatically injected by Render) |
| `NODE_ENV` | Runtime environment (`development` or `production`) |
| `MONGO_URI` | MongoDB Atlas connection string |
| `JWT_SECRET` | Secret key used to sign and verify JWT tokens |
| `JWT_EXPIRE` | JWT expiration duration |
| `CLIENT_URL` | Allowed frontend origin(s) for CORS (supports comma-separated list) and reset email links |
| `SMTP_HOST` | SMTP hostname for Nodemailer password-reset emails |
| `SMTP_PORT` | SMTP server port |
| `SMTP_USER` | SMTP authentication username |
| `SMTP_PASS` | SMTP authentication password |
| `EMAIL_FROM` | Sender address displayed on outgoing emails |

### Client (`/client`)
| Variable | Purpose |
|---|---|
| `VITE_API_URL` | Base URL of the backend REST API (ending in `/api`) |

---

## API Endpoints

All protected endpoints require an `Authorization: Bearer <token>` header.

### Health
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/health` | Public | Server status, uptime, and MongoDB connection state |

### Authentication (`/api/auth`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/api/auth/register` | Public | Register a new user and return JWT |
| `POST` | `/api/auth/login` | Public | Authenticate user and return JWT |
| `GET` | `/api/auth/me` | Protected | Fetch currently authenticated user profile |
| `POST` | `/api/auth/forgot-password` | Public (Rate-limited) | Generate 15-minute reset token and send reset email |
| `POST` | `/api/auth/reset-password/:token` | Public | Validate reset token and save new password |

### Projects (`/api/projects`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/projects` | Protected | List projects where user is owner or member |
| `POST` | `/api/projects` | Protected | Create a new project workspace |
| `GET` | `/api/projects/:id` | Project Members | Get details for a single project |
| `PUT` | `/api/projects/:id` | Owner Only | Update project title or description |
| `DELETE` | `/api/projects/:id` | Owner Only | Delete project and associated tickets |
| `POST` | `/api/projects/:id/members` | Owner Only | Add a registered user to the project by email |
| `DELETE` | `/api/projects/:id/members/:memberId` | Owner Only | Remove a member and unassign their tickets |

### Tickets (`/api/tickets`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/api/tickets` | Project Members | Create a new ticket in a project |
| `GET` | `/api/tickets?projectId=...` | Project Members | List, filter (`status`, `priority`, `assignee`, `search`), and sort tickets |
| `GET` | `/api/tickets/project/:projectId` | Project Members | List, filter, and sort tickets for a specific project |
| `GET` | `/api/tickets/:id` | Project Members | Get single ticket details |
| `PUT` | `/api/tickets/:id` | Project Members | Update ticket fields (`title`, `description`, `priority`, `status`, `assignee`) |
| `PATCH` | `/api/tickets/:id/assign` | Project Members | Assign or unassign a ticket |
| `DELETE` | `/api/tickets/:id` | Owner or Author | Delete ticket and cascade-delete its comments |

### Comments (`/api/comments`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/api/comments` | Project Members | Post a top-level comment or threaded reply (`parentId`) |
| `GET` | `/api/comments/ticket/:ticketId` | Project Members | List ticket comments chronologically with author info |
| `DELETE` | `/api/comments/:id` | Author or Project Owner | Delete a comment and its nested replies |

---

## Deployment Notes (Atlas + Render + Vercel)

Follow this deployment order:

1. **MongoDB Atlas**
   - Create a database user under **Database Access**.
   - Under **Network Access**, allow Render's outbound connections (e.g., `0.0.0.0/0` or Render IP ranges) and copy your `MONGO_URI`.
2. **Render (Backend Web Service)**
   - **Root Directory:** `server`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - Set `NODE_ENV=production`, `MONGO_URI`, `JWT_SECRET`, `JWT_EXPIRE`, `CLIENT_URL`, and optional `SMTP_*` variables.
   - Verify health via `/api/health`.
3. **Vercel (Frontend Static App)**
   - **Root Directory:** `client`
   - **Framework Preset:** `Vite`
   - **Build Command:** `npm run build` / **Output Directory:** `dist`
   - Set `VITE_API_URL` to your Render backend URL ending in `/api`.
   - `client/vercel.json` handles SPA rewrites so React Router routes (`/dashboard`, `/board`, `/reset-password/:token`, etc.) work on refresh.
4. **Sync CORS on Render**
   - Ensure Render's `CLIENT_URL` includes your live Vercel origin (supports comma-separated origins, trims spaces and trailing slashes).

---

## Future Improvements

- **Real-Time Collaboration with Socket.io:** Broadcast instant Kanban card moves, ticket edits, and live comments across connected teammates without refreshing.
- **File & Screenshot Attachments with Multer:** Allow users to attach logs, bug reproduction videos, and screenshots directly to tickets using Multer and cloud object storage.
- **Granular Role-Based Access Control (Admin / Manager / Viewer):** Enforce per-role workspace capabilities such as read-only viewer access, triage-only managers, and full organization admins.
- **Automated Email Notifications:** Send transactional email alerts when a ticket is assigned, mentioned in a comment, or changes status.
