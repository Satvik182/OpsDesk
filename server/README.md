# OpsDesk Backend API

OpsDesk is a centralized IT support and incident management platform backend built with Node.js, Express, and MongoDB (Mongoose). Employees can report technical incidents, IT support agents can manage and resolve assigned tickets, and administrators can oversee operations, assign tickets, manage user accounts, and monitor real-time metrics.

---

## 1. Project Overview

The OpsDesk backend exposes a RESTful JSON API designed to be consumed by a separate React frontend. It enforces authentication via JWT, role-based access control (`admin`, `agent`, `employee`), strict object-level authorization (preventing IDOR vulnerabilities), centralized request validation, audit activity logging, and consistent error responses.

---

## 2. Backend Architecture

The codebase follows a layered MVC-style REST architecture with clear separation of concerns:

- **Config (`config/`)**: Database connection lifecycle.
- **Models (`models/`)**: Mongoose schemas, indexes, validation constraints, and password hashing hooks (`User`, `Ticket`, `Comment`, `TicketActivity`).
- **Validators (`validators/`)**: Declarative `express-validator` rules for auth, users, tickets, queries, and comments.
- **Middleware (`middleware/`)**: JWT authentication (`protect`), role checks (`authorizeRoles`), validation error formatting (`validateRequest`), 404 handling (`notFound`), and centralized error mapping (`errorHandler`).
- **Controllers (`controllers/`)**: Focused business logic and MongoDB queries/aggregations.
- **Routes (`routes/`)**: Clean endpoint declarations wiring validators, middleware, and controllers.
- **Utils (`utils/`)**: JWT helper (`generateToken`) and promise error wrapper (`asyncHandler`).
- **Scripts (`scripts/`)**: Safe initial administrator provisioning (`createAdmin.js`).

---

## 3. Technology Stack

- **Runtime**: Node.js (ES Modules)
- **Framework**: Express.js
- **Database**: MongoDB Atlas / MongoDB with Mongoose
- **Authentication**: JSON Web Tokens (`jsonwebtoken`) & `bcryptjs`
- **Validation**: `express-validator`
- **Security & Middleware**: `helmet`, `cors`, `morgan`, `dotenv`
- **Testing**: Node.js built-in test runner (`node:test`, `node:assert/strict`)

---

## 4. Folder Structure

```text
server/
├── config/
│   └── db.js
├── controllers/
│   ├── authController.js
│   ├── commentController.js
│   ├── dashboardController.js
│   ├── ticketController.js
│   └── userController.js
├── middleware/
│   ├── authMiddleware.js
│   ├── errorMiddleware.js
│   ├── notFoundMiddleware.js
│   ├── roleMiddleware.js
│   └── validateMiddleware.js
├── models/
│   ├── Comment.js
│   ├── Ticket.js
│   ├── TicketActivity.js
│   └── User.js
├── routes/
│   ├── authRoutes.js
│   ├── commentRoutes.js
│   ├── dashboardRoutes.js
│   ├── ticketRoutes.js
│   └── userRoutes.js
├── scripts/
│   └── createAdmin.js
├── tests/
│   └── api.test.js
├── utils/
│   ├── asyncHandler.js
│   └── generateToken.js
├── validators/
│   ├── authValidator.js
│   └── ticketValidator.js
├── .env.example
├── .gitignore
├── package.json
├── README.md
└── server.js
```

---

## 5. Installation Instructions

```bash
cd server
npm install
```

---

## 6. Environment Variable Configuration

Copy `.env.example` to `.env` inside `server/` and fill in your values (never commit `.env` to version control):

```bash
cp .env.example .env
```

| Variable | Description | Example |
|---|---|---|
| `PORT` | HTTP server port | `5000` |
| `MONGO_URI` | MongoDB Atlas or local connection string | `mongodb+srv://<user>:<password>@cluster.mongodb.net/opsdesk?retryWrites=true&w=majority` |
| `JWT_SECRET` | Strong random secret used to sign JWTs | Generated 64-byte hex string |
| `JWT_EXPIRES_IN` | JWT expiration window | `1d` |
| `CLIENT_URL` | Allowed CORS origin for the React frontend | `http://localhost:5173` |
| `NODE_ENV` | Runtime environment (`development`, `production`, `test`) | `development` |

---

## 7. MongoDB Atlas Setup

1. Create a free or dedicated cluster in [MongoDB Atlas](https://www.mongodb.com/atlas).
2. Under **Database Access**, create a database user with read/write permissions for the `opsdesk` database.
3. Under **Network Access**, allow your server IP address (or `0.0.0.0/0` only for controlled development environments).
4. Copy the Node.js driver connection string from **Connect -> Drivers**, replace `<username>` and `<password>`, specify the database name (e.g., `/opsdesk`), and set it as `MONGO_URI` in `.env`.

---

## 8. How to Create the Initial Admin

Public registration (`POST /api/auth/register`) always creates an `employee` account and ignores any submitted role. Use `scripts/createAdmin.js` to safely provision the first administrator.

**Option A: Interactive prompt** (recommended — avoids leaving passwords in shell history):

```bash
npm run create-admin
```

**Option B: Environment variables** (useful for CI/container provisioning; clear env vars afterward):

```bash
ADMIN_NAME="OpsDesk Admin" ADMIN_EMAIL="admin@company.com" ADMIN_PASSWORD="StrongPassword1" npm run create-admin
```

Notes:
- The script hashes the password with `bcryptjs`, enforces password strength, and skips duplicate admin creation if the email already belongs to an administrator.
- Credentials are never logged.

---

## 9. How to Start the Development Server

```bash
# Development mode (auto-reloads on file changes)
npm run dev

# Production mode
npm start
```

Verify the server is running:

```bash
curl http://localhost:5000/api/health
```

---

## 10. All API Endpoints

### Health
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/health` | Public | Health check |

### Authentication
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/api/auth/register` | Public | Register a new employee account |
| `POST` | `/api/auth/login` | Public | Authenticate user and receive JWT |
| `GET` | `/api/auth/me` | Authenticated | Fetch current user profile |

### Tickets
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/api/tickets` | Authenticated | Create a new support ticket |
| `GET` | `/api/tickets` | Authenticated (scoped) | List tickets with pagination, search, and filters |
| `GET` | `/api/tickets/:id` | Authorized | Get single ticket details and activity history |
| `GET` | `/api/tickets/:id/activities` | Authorized | Read-only ticket activity audit log |
| `PUT` | `/api/tickets/:id` | Authorized (role-restricted) | Update allowed ticket fields |
| `PATCH` | `/api/tickets/:id/assign` | Admin only | Assign ticket to an active agent |
| `PATCH` | `/api/tickets/:id/status` | Admin / Assigned Agent | Transition ticket status (`open`, `in-progress`, `resolved`) |
| `DELETE` | `/api/tickets/:id` | Admin only | Delete ticket and cascade comments & activities |

### Comments
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/tickets/:id/comments` | Authorized | List comments for an accessible ticket |
| `POST` | `/api/tickets/:id/comments` | Authorized | Add a comment to an accessible ticket |

### Dashboard
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/dashboard/stats` | Authenticated (role-scoped) | Role-specific ticket statistics and recent tickets |

### Users
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/users` | Admin only | List users with role, active status, search, and pagination |
| `PATCH` | `/api/users/:id/status` | Admin only | Activate or deactivate a user account |

---

## 11. Authentication Instructions

Protected endpoints require a Bearer JWT in the `Authorization` header:

```http
Authorization: Bearer <your_jwt_token>
```

Password policy for registration:
- Minimum 8 characters (max 128)
- Must contain at least one letter and one number

Tokens expire according to `JWT_EXPIRES_IN` (default `1d`). Every authenticated request re-verifies that the user exists and `isActive === true`.

---

## 12. Role and Permission Explanation

| Capability | Admin | Agent | Employee |
|---|---|---|---|
| View all tickets | Yes | Assigned only | Own created only |
| Create tickets | Yes | Yes | Yes |
| Update ticket title/description/category/dueDate | Yes | No | Own tickets only |
| Update ticket priority | Yes | No | No |
| Assign tickets to agents | Yes | No | No |
| Update ticket status | Yes | Assigned tickets only | No |
| Delete tickets | Yes | No | No |
| View/post comments | Any ticket | Assigned tickets only | Own tickets only |
| View ticket activity history | Any ticket | Assigned tickets only | Own tickets only |
| Dashboard stats scope | Organization-wide | Assigned workload | Own tickets |
| Manage user accounts (`GET /api/users`, `PATCH /api/users/:id/status`) | Yes | No | No |

---

## 13. API Request and Response Examples

### Standard Response Format

Success:
```json
{
  "success": true,
  "message": "Operation successful",
  "data": {}
}
```

Error:
```json
{
  "success": false,
  "message": "Meaningful error message"
}
```

### Register Employee (`POST /api/auth/register`)

Request:
```json
{
  "name": "Alice Johnson",
  "email": "alice@company.com",
  "password": "Password123"
}
```

Response (`201 Created`):
```json
{
  "success": true,
  "message": "Employee registered successfully",
  "data": {
    "token": "<jwt_token>",
    "user": {
      "_id": "665f1a2b3c4d5e6f7a8b9c0d",
      "name": "Alice Johnson",
      "email": "alice@company.com",
      "role": "employee",
      "isActive": true,
      "createdAt": "2026-01-10T09:00:00.000Z",
      "updatedAt": "2026-01-10T09:00:00.000Z"
    }
  }
}
```

### Create Ticket (`POST /api/tickets`)

Request:
```json
{
  "title": "VPN disconnects every 10 minutes",
  "description": "Corporate VPN client drops connection while on home Wi-Fi.",
  "category": "network",
  "priority": "high",
  "dueDate": "2026-01-15T17:00:00.000Z"
}
```

Response (`201 Created`):
```json
{
  "success": true,
  "message": "Ticket created successfully",
  "data": {
    "ticket": {
      "_id": "665f1b2c3c4d5e6f7a8b9c11",
      "title": "VPN disconnects every 10 minutes",
      "description": "Corporate VPN client drops connection while on home Wi-Fi.",
      "category": "network",
      "priority": "high",
      "status": "open",
      "createdBy": {
        "_id": "665f1a2b3c4d5e6f7a8b9c0d",
        "name": "Alice Johnson",
        "email": "alice@company.com",
        "role": "employee"
      },
      "assignedTo": null,
      "dueDate": "2026-01-15T17:00:00.000Z",
      "resolvedAt": null,
      "createdAt": "2026-01-10T09:05:00.000Z",
      "updatedAt": "2026-01-10T09:05:00.000Z"
    }
  }
}
```

### List Tickets (`GET /api/tickets?page=1&limit=10&status=open&priority=high&search=VPN`)

Response (`200 OK`):
```json
{
  "success": true,
  "message": "Tickets fetched successfully",
  "data": {
    "tickets": [],
    "pagination": {
      "total": 1,
      "page": 1,
      "limit": 10,
      "totalPages": 1,
      "hasNextPage": false,
      "hasPrevPage": false
    }
  }
}
```

### Assign Ticket (`PATCH /api/tickets/:id/assign`) — Admin Only

Request:
```json
{
  "assignedTo": "665f1a993c4d5e6f7a8b9c22"
}
```

### Update Ticket Status (`PATCH /api/tickets/:id/status`) — Admin / Assigned Agent

Request:
```json
{
  "status": "resolved"
}
```

---

## 14. Testing Instructions

The test suite uses Node.js's built-in test runner (`node --test`) and automatically launches an isolated temporary `mongod` instance (or uses `TEST_MONGO_URI` if set), ensuring production databases are never touched.

Run all tests from `server/`:

```bash
npm test
```

To target a specific isolated test database URI instead of spawning local `mongod`:

```bash
TEST_MONGO_URI="mongodb://127.0.0.1:27017/opsdesk_test" npm test
```

---

## 15. Security Considerations

- **Password Security**: Passwords are hashed using `bcryptjs` (salt rounds: 12), marked `select: false`, and stripped via schema `toJSON` transforms.
- **Privilege Escalation Prevention**: Public registration hardcodes `role: "employee"`. Mass assignment on ticket updates is blocked via strict per-role field whitelisting and explicit `403` rejection of privileged fields.
- **IDOR Protection**: Every single-ticket, activity, and comment endpoint verifies ownership (`createdBy`) or assignment (`assignedTo`) on the backend before returning or mutating data.
- **Admin Safety Guards**: Administrators cannot deactivate themselves or the last active administrator account.
- **HTTP Hardening**: `helmet` sets secure HTTP headers, `cors` restricts origins to `CLIENT_URL`, request JSON size is capped at `100kb`, and regex search inputs are escaped against ReDoS.
- **Production Error Hygiene**: Stack traces and internal error details are suppressed when `NODE_ENV=production`.
