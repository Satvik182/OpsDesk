# OpsDesk Frontend

The frontend web application for **OpsDesk – Company IT Support & Incident Management Platform**, built with React, TypeScript (strict mode), Vite, Tailwind CSS, TanStack Query, and Radix UI / shadcn/ui primitives.

---

## 1. OpsDesk Overview

OpsDesk provides an enterprise IT Service Management (ITSM) interface for employees, IT support agents, and administrators:

- **Employees** submit technical support tickets, monitor progress, update their own ticket details, and collaborate via comments.
- **IT Support Agents** manage their assigned ticket queue, transition ticket statuses (`open` -> `in-progress` -> `resolved`), and communicate with requesters.
- **Administrators** monitor company-wide ticket metrics and charts, assign tickets to active agents, manage ticket priorities and deletions, and activate/deactivate user accounts.

---

## 2. Frontend Technology Stack

- **Core**: React 18, TypeScript (strict mode), Vite
- **Styling & Design System**: Tailwind CSS, Radix UI, shadcn/ui-style primitives, Lucide React icons, Framer Motion
- **Data Visualization**: Recharts
- **Routing & Server State**: React Router DOM, TanStack Query, React Context (Auth & Theme)
- **Forms & Validation**: React Hook Form, Zod (`@hookform/resolvers`)
- **HTTP & Notifications**: Axios, Sonner
- **Quality & Testing**: ESLint, Prettier, Vitest, React Testing Library, jsdom

---

## 3. Folder Architecture

```text
client/
├── src/
│   ├── app/
│   │   ├── providers/
│   │   │   └── AppProviders.tsx
│   │   ├── router/
│   │   │   ├── AppRouter.tsx
│   │   │   └── ProtectedRoute.tsx
│   │   └── App.tsx
│   ├── components/
│   │   ├── charts/
│   │   ├── common/
│   │   ├── feedback/
│   │   └── ui/
│   ├── constants/
│   ├── context/
│   ├── features/
│   │   ├── auth/
│   │   ├── comments/
│   │   ├── dashboard/
│   │   ├── profile/
│   │   ├── tickets/
│   │   └── users/
│   ├── layouts/
│   ├── lib/
│   ├── services/
│   │   └── api/
│   ├── styles/
│   ├── tests/
│   ├── types/
│   ├── utils/
│   └── main.tsx
├── .env.example
├── .gitignore
├── .prettierrc
├── eslint.config.js
├── index.html
├── package.json
├── postcss.config.js
├── tailwind.config.js
├── tsconfig.json
├── vite.config.ts
└── vitest.config.ts
```

---

## 4. Installation Instructions

```bash
cd client
npm install
```

---

## 5. Environment Configuration

Copy `.env.example` to `.env` inside `client/`:

```bash
cp .env.example .env
```

| Variable | Description | Default |
|---|---|---|
| `VITE_API_BASE_URL` | Base URL for the OpsDesk Express REST API | `http://localhost:5000/api` |

> Never place database credentials, JWT secrets, or private API keys inside Vite `VITE_*` variables, as they are bundled into client-side browser code.

---

## 6. Development Commands

```bash
# Start Vite development server (http://localhost:5173)
npm run dev

# TypeScript strict check
npm run typecheck

# Lint source files
npm run lint

# Format and check formatting with Prettier
npm run format
npm run format:check
```

---

## 7. Production Build Commands

```bash
npm run build
npm run preview
```

---

## 8. Backend Connection Instructions

1. Configure `server/.env` with `MONGO_URI`, `JWT_SECRET`, and `CLIENT_URL=http://localhost:5173`.
2. Optionally create the initial administrator inside `server/` with `npm run create-admin`.
3. Start the backend API from `server/`:
   ```bash
   npm run dev
   ```
4. Start the frontend from `client/`:
   ```bash
   npm run dev
   ```
5. Ensure `VITE_API_BASE_URL` matches the running backend port (`http://localhost:5000/api`).

---

## 9. Authentication Flow

1. **Login (`POST /api/auth/login`)** & **Employee Registration (`POST /api/auth/register`)**: Public registration creates `employee` accounts only and never exposes a role selector.
2. **Token Storage & Interceptor**: The returned JWT is stored in `localStorage` (`opsdesk_auth_token`) and automatically attached as `Authorization: Bearer <token>` on every Axios request.
3. **Session Hydration (`GET /api/auth/me`)**: On initial app load, if a token is present, `AuthContext` fetches the active user profile before rendering protected routes.
4. **Expired / Unauthorized Handling**: Any `401` response outside `/auth/login` and `/auth/register` clears the stored session, resets the TanStack Query cache, and redirects to `/login`.

---

## 10. Role-Based Functionality

| Feature | Admin | Agent | Employee |
|---|---|---|---|
| Overview Dashboard | Company-wide metrics & status/priority charts | Assigned queue metrics & open queue | Personal ticket metrics & recent updates |
| Ticket Listing (`/tickets`) | All company tickets | Assigned tickets | Own created tickets |
| Create Ticket (`/tickets/new`) | Yes | Yes | Yes |
| Edit Ticket Details | All editable fields + priority | Status only | Own ticket title, description, category, dueDate |
| Assign Ticket (`PATCH /api/tickets/:id/assign`) | Active agents only | No | No |
| Update Ticket Status (`PATCH /api/tickets/:id/status`) | Any ticket | Assigned tickets only | No |
| Delete Ticket (`DELETE /api/tickets/:id`) | Yes (with confirmation) | No | No |
| Comments & Activity Log | Any ticket | Assigned tickets | Own tickets |
| User Management (`/users`) | List, filter, activate/deactivate | Hidden & blocked | Hidden & blocked |

---

## 11. Testing Instructions

```bash
# Run automated Vitest + React Testing Library suite
npm test

# Watch mode
npm run test:watch
```

Covered test suites (`src/tests/`):
- Login and registration Zod + React Hook Form validation and backend error rendering (`auth.test.tsx`)
- Protected routes and role-based sidebar navigation (`routing.test.tsx`)
- Ticket form validation and role-restricted ticket status transitions (`tickets.test.tsx`)
- Centralized API error extraction and reusable UI/feedback components (`uiAndErrors.test.tsx`)

---

## 12. Implemented Features

- Dark-first enterprise ITSM interface with persistent Light/Dark theme toggle
- Collapsible desktop sidebar and responsive mobile navigation drawer
- Breadcrumbs, quick ticket search bar, and user profile menu
- Role-specific dashboards backed by `GET /api/dashboard/stats` and Recharts visualizations
- Ticket listing with debounced search, status/priority/category filters, pagination, and column sorting
- Ticket creation, role-gated editing, deletion confirmation, agent assignment dialog, status transitions, read-only activity timeline, and ticket comments
- Admin User Management with search, role/status filters, pagination, and activation/deactivation confirmation
- Profile & local UI preferences page

---

## 13. Known Limitations

- **Profile Editing**: The backend does not expose a self-service profile update or password-change endpoint, so `/profile` displays read-only account details alongside local UI preferences.
- **Table Sorting & Date Filtering**: `GET /api/tickets` supports pagination (`page`, `limit`), `search`, `status`, `priority`, `category`, and `assignedTo`, without server-side `sort` or date-range query parameters. Column sorting applies to the currently fetched page.
- **Per-Agent Workload Breakdown**: `GET /api/dashboard/stats` returns status/priority aggregations and recent tickets rather than per-agent ticket counts, so no fabricated agent workload numbers are displayed.
