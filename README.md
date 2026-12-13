# OpsDesk — Company IT Support & Incident Management Platform

> **Centralized IT service desk and incident management built with the MERN stack (MongoDB, Express, React, TypeScript, Node.js).**

In most growing companies, IT support starts in ad-hoc Slack messages, scattered emails, and spreadsheets. Requests get lost, urgent outages sit behind password resets, and nobody has a clear audit trail of what happened or who fixed it.

**OpsDesk** solves this by giving every person in the organization a single, structured workspace:
- **Employees** can report technical problems in seconds, attach a target due date, follow progress in real time, and collaborate with IT through ticket comments.
- **IT Support Agents** get a focused queue of incidents assigned to them, update resolution statuses (`Open` → `In Progress` → `Resolved`), and communicate directly with requesters.
- **Administrators** oversee the entire operation—monitoring live ticket metrics and priority charts, triaging and assigning incidents to active agents, managing user accounts, and auditing every lifecycle change.

---

## Table of Contents

- [How the System Works](#how-the-system-works)
- [Roles & Permissions](#roles--permissions)
- [Core Features](#core-features)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Getting Started Locally](#getting-started-locally)
- [API Overview](#api-overview)
- [Running Tests & Quality Checks](#running-tests--quality-checks)
- [Security & Design Highlights](#security--design-highlights)
- [Further Documentation](#further-documentation)

---

## How the System Works

OpsDesk is organized as a clean two-part codebase (`client/` and `server/`) communicating over a typed RESTful JSON API:

```text
┌───────────────────────────────┐        HTTPS / JSON         ┌──────────────────────────────────┐
│     React + TypeScript UI     │ ──────────────────────────► │      Express.js REST API         │
│  (client/ · Vite · Tailwind)  │   Authorization: Bearer JWT │   (server/ · Node.js ESM)        │
└───────────────────────────────┘ ◄────────────────────────── └────────────────┬─────────────────┘
   • TanStack Query server cache     Consistent JSON Envelope                  │
   • React Hook Form + Zod           { success, message, data }                ▼
   • Axios auth & 401 interceptor                                 ┌──────────────────────────────┐
   • Recharts analytics                                           │  Middleware Pipeline         │
                                                                  │  helmet → cors → morgan      │
                                                                  │  protect → authorizeRoles    │
                                                                  │  express-validator           │
                                                                  └──────────────┬───────────────┘
                                                                                 │
                                                                                 ▼
                                                                  ┌──────────────────────────────┐
                                                                  │   Mongoose ODM + MongoDB     │
                                                                  │  Users · Tickets · Comments  │
                                                                  │  TicketActivities            │
                                                                  └──────────────────────────────┘
```

Every action in the UI—from registering an employee to assigning an agent or resolving a critical outage—flows through real API calls and persists in MongoDB. Whenever a ticket is created, assigned, prioritized, or resolved, the backend automatically writes an immutable record to `TicketActivity` so teams always have a complete timeline.

---

## Roles & Permissions

Authorization is enforced on the backend first (middleware + object-level ownership checks) and mirrored cleanly in the frontend navigation and controls:

| Capability | Employee | Support Agent | Admin |
| --- | :---: | :---: | :---: |
| Public self-registration | Yes (always `employee`) | — | — |
| View dashboard metrics | Own tickets | Assigned queue | Company-wide |
| Create support tickets | Yes | Yes | Yes |
| View ticket list | Own tickets only | Assigned tickets only | All company tickets |
| Edit title, description, category, due date | Own tickets | No | All tickets |
| Update ticket priority | No | No | Yes |
| Assign ticket to active agent | No | No | Yes |
| Update ticket status (`open` / `in-progress` / `resolved`) | No | Assigned tickets only | Any ticket |
| Delete ticket (+ cascade comments & activities) | No | No | Yes |
| View & post ticket comments | Own tickets | Assigned tickets | Any ticket |
| View read-only activity timeline | Own tickets | Assigned tickets | Any ticket |
| Manage user accounts (`activate` / `deactivate`) | No | No | Yes |

---

## Core Features

### 1. Authentication & Session Handling
- **Employee-Only Public Sign-Up**: Public registration (`POST /api/auth/register`) validates inputs with both Zod and `express-validator`, enforces password strength (8+ characters with at least one letter and one number), and hardcodes `role: "employee"` server-side.
- **JWT Persistence**: Signed JWTs are attached automatically via an Axios request interceptor. On page load, `AuthContext` re-validates the session against `GET /api/auth/me`. Expired or deactivated accounts are logged out cleanly.
- **Safe Admin Provisioning**: Administrators are never created through public APIs; instead, `server/scripts/createAdmin.js` creates the first admin safely via environment variables or interactive prompts.

### 2. Role-Aware Dashboards & Analytics
- **MongoDB Aggregations**: `GET /api/dashboard/stats` computes live counts using `$facet` and `$group` pipelines without loading entire collections into memory.
- **Visualizations**: Interactive Recharts status donut and priority bar charts give Admins instant visibility into bottlenecks and critical incidents, while Agents and Employees see focused workload summaries and recent tickets.

### 3. End-to-End Ticket Lifecycle
- **Rich Filtering & Search**: Filter tickets by `status`, `priority`, and `category`, search across `title` and `description` with debounced queries, paginate results from the server, and sort table columns.
- **Controlled Updates & Mass-Assignment Protection**: Employees cannot sneak privileged fields (`status`, `priority`, `assignedTo`, `createdBy`, `resolvedAt`) into `PUT` requests, and Agents cannot reassign tickets.
- **Automatic Resolution Tracking**: Transitioning a ticket to `resolved` automatically timestamps `resolvedAt`; reopening a resolved ticket clears `resolvedAt` and logs the change.
- **Audit Timeline & Comments**: Every ticket detail page pairs a threaded conversation (`Comment`) with a read-only audit log (`TicketActivity`).

### 4. Enterprise UX & Accessibility
- **Dark-First Workspace with Light Mode**: Deep navy/charcoal dark surfaces and a clean light theme with persistent `localStorage` preference.
- **Responsive Layout**: Collapsible desktop sidebar, mobile navigation drawer, responsive ticket cards on small screens, breadcrumbs, skeleton loading states, empty states, and confirmation dialogs for destructive actions.

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend (`client/`)** | React 18, TypeScript (strict), Vite, Tailwind CSS, Radix UI, shadcn/ui-style primitives, Lucide Icons, Framer Motion, Recharts, Sonner |
| **Client State & Forms** | TanStack Query v5, React Router DOM v7, Axios, React Hook Form, Zod |
| **Backend (`server/`)** | Node.js (ES Modules), Express.js, Mongoose, JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, `express-validator` |
| **Security & Middleware** | `helmet`, `cors`, `morgan`, `dotenv` |
| **Database** | MongoDB / MongoDB Atlas |
| **Testing & Tooling** | Node.js built-in test runner (`node:test`), Vitest, React Testing Library, jsdom, ESLint, Prettier |

---

## Project Structure

```text
OpsDesk/
├── client/                         # React + TypeScript + Vite frontend
│   ├── src/
│   │   ├── app/                    # Providers, router, protected routes
│   │   ├── components/             # UI primitives, badges, charts, feedback states
│   │   ├── constants/              # Routes, storage keys, query keys, enum options
│   │   ├── context/                # AuthContext & ThemeContext
│   │   ├── features/               # Feature modules (auth, dashboard, tickets, comments, users, profile)
│   │   ├── layouts/                # AuthLayout & DashboardLayout
│   │   ├── services/api/           # Axios client & normalized ApiClientError
│   │   ├── styles/                 # Tailwind & CSS design tokens
│   │   ├── tests/                  # Vitest + React Testing Library test suite
│   │   ├── types/                  # Shared TypeScript interfaces
│   │   └── utils/                  # Date, ID, and display formatters
│   ├── .env.example
│   ├── README.md
│   └── package.json
│
├── server/                         # Node.js + Express + Mongoose backend
│   ├── config/db.js                # MongoDB connection setup
│   ├── controllers/                # Auth, ticket, comment, dashboard, and user controllers
│   ├── middleware/                 # JWT auth, role checks, validation, 404, error handler
│   ├── models/                     # User, Ticket, Comment, TicketActivity schemas
│   ├── routes/                     # REST endpoint definitions
│   ├── scripts/createAdmin.js      # Safe initial admin provisioning script
│   ├── tests/api.test.js           # End-to-end backend API integration tests
│   ├── utils/                      # generateToken & asyncHandler
│   ├── validators/                 # express-validator request rules
│   ├── .env.example
│   ├── README.md
│   └── server.js                   # Express app & graceful server lifecycle
│
└── README.md                       # You are here
```

---

## Getting Started Locally

### Prerequisites
- **Node.js** v18+ (developed and verified on Node.js v24)
- **npm**
- **MongoDB Atlas** cluster or local **MongoDB** server (`mongod`)

### 1. Clone & Install Dependencies

```bash
# Install backend dependencies
cd server
npm install

# Install frontend dependencies
cd ../client
npm install
```

### 2. Configure Backend Environment (`server/.env`)

Copy `server/.env.example` to `server/.env`:

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_generated_jwt_secret
JWT_EXPIRES_IN=1d
CLIENT_URL=http://localhost:5173
NODE_ENV=development
```

You can generate a strong 64-byte `JWT_SECRET` using Node's built-in `crypto` module:

```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

### 3. Configure Frontend Environment (`client/.env`)

Copy `client/.env.example` to `client/.env`:

```env
VITE_API_BASE_URL=http://localhost:5000/api
```

### 4. Create the Initial Administrator

From inside `server/`, run the admin setup script (interactive prompt):

```bash
npm run create-admin
```

*(You can also pass `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` as environment variables for automated environments.)*

### 5. Start Both Servers

Open two terminals:

```bash
# Terminal 1 — Backend API (http://localhost:5000)
cd server
npm run dev
```

```bash
# Terminal 2 — Frontend App (http://localhost:5173)
cd client
npm run dev
```

Open **http://localhost:5173** in your browser. You can register a new Employee account directly in the UI, or sign in with your newly created Admin credentials.

---

## API Overview

All responses follow a uniform JSON contract:
- **Success**: `{ "success": true, "message": "...", "data": { ... } }`
- **Error**: `{ "success": false, "message": "...", "errors": [...] }`

| Group | Method & Path | Access | Purpose |
| --- | --- | --- | --- |
| **Health** | `GET /api/health` | Public | Server health check |
| **Auth** | `POST /api/auth/register` | Public | Register new employee account |
| **Auth** | `POST /api/auth/login` | Public | Authenticate & issue JWT |
| **Auth** | `GET /api/auth/me` | Authenticated | Fetch current user profile |
| **Dashboard** | `GET /api/dashboard/stats` | Authenticated | Role-scoped ticket metrics & recent items |
| **Tickets** | `POST /api/tickets` | Authenticated | Create ticket + initial activity entry |
| **Tickets** | `GET /api/tickets` | Authenticated | Paginated, filtered, searchable, role-scoped list |
| **Tickets** | `GET /api/tickets/:id` | Owner / Assignee / Admin | Ticket details + activity timeline |
| **Tickets** | `GET /api/tickets/:id/activities` | Owner / Assignee / Admin | Read-only ticket activity history |
| **Tickets** | `PUT /api/tickets/:id` | Role-restricted | Update permitted fields |
| **Tickets** | `PATCH /api/tickets/:id/assign` | Admin only | Assign ticket to an active agent |
| **Tickets** | `PATCH /api/tickets/:id/status` | Admin / Assigned Agent | Update status & manage `resolvedAt` |
| **Tickets** | `DELETE /api/tickets/:id` | Admin only | Delete ticket, comments, and activities |
| **Comments** | `GET /api/tickets/:id/comments` | Owner / Assignee / Admin | List ticket comments |
| **Comments** | `POST /api/tickets/:id/comments` | Owner / Assignee / Admin | Add comment as authenticated user |
| **Users** | `GET /api/users` | Admin only | Paginated user directory with role/status/search filters |
| **Users** | `PATCH /api/users/:id/status` | Admin only | Activate/deactivate users (blocks self & last-admin lockouts) |

---

## Running Tests & Quality Checks

### Backend Integration Tests (`server/`)
Uses Node.js's built-in test runner against an isolated temporary MongoDB database (never touching production data):

```bash
cd server
npm test
```

Covers employee registration, login & inactive-account rejection, unauthenticated route protection, role authorization, privileged field blocking, agent assignment & status transitions, IDOR prevention, comment access control, dashboard aggregations, cascade deletion, and user safety guards.

### Frontend Tests & Static Checks (`client/`)

```bash
cd client

# TypeScript strict check
npm run typecheck

# ESLint & Prettier checks
npm run lint
npm run format:check

# Vitest + React Testing Library suite
npm test

# Production build
npm run build
```

---

## Security & Design Highlights

- **No Privilege Escalation**: Public sign-up ignores any submitted `role`; password hashes use `bcryptjs` (12 salt rounds), `select: false`, and schema `toJSON` stripping.
- **IDOR Prevention**: Every single-ticket, activity, and comment request passes through a shared `findAccessibleTicket` guard verifying `admin` role, `assignedTo`, or `createdBy`.
- **Admin Safety Guards**: Administrators cannot accidentally deactivate their own account or the last remaining active administrator.
- **Input & HTTP Hardening**: `helmet` security headers, `CLIENT_URL`-scoped `cors`, `100kb` JSON body limits, escaped search regexes, and `express-validator` rules paired with client-side Zod validation.
- **Production Error Hygiene**: Stack traces and internal details are omitted when `NODE_ENV=production`.

---

## Further Documentation

- **Backend API & Setup Guide**: [server/README.md](./server/README.md)
- **Frontend Architecture & Component Guide**: [client/README.md](./client/README.md)
