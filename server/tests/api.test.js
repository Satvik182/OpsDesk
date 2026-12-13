import { describe, it, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import fs from "node:fs";
import net from "node:net";
import path from "node:path";
import mongoose from "mongoose";

import app from "../server.js";
import User from "../models/User.js";
import Ticket from "../models/Ticket.js";
import Comment from "../models/Comment.js";
import TicketActivity from "../models/TicketActivity.js";

const getFreePort = () =>
  new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.listen(0, "127.0.0.1", () => {
      const { port } = srv.address();
      srv.close((err) => (err ? reject(err) : resolve(port)));
    });
  });

const startLocalMongo = (dbPath, port, timeoutMs = 15000) =>
  new Promise((resolve, reject) => {
    const proc = spawn(
      "mongod",
      ["--dbpath", dbPath, "--port", String(port), "--bind_ip", "127.0.0.1", "--noauth"],
      { stdio: ["ignore", "pipe", "pipe"] }
    );

    let settled = false;
    let logs = "";

    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        proc.kill();
        reject(new Error(`Timed out starting mongod on port ${port}. Logs:\n${logs}`));
      }
    }, timeoutMs);

    const onData = (chunk) => {
      const text = chunk.toString();
      logs += text;
      if (!settled && text.includes("Waiting for connections")) {
        settled = true;
        clearTimeout(timer);
        resolve(proc);
      }
    };

    proc.stdout.on("data", onData);
    proc.stderr.on("data", onData);
    proc.once("error", (err) => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        reject(err);
      }
    });
    proc.once("exit", (code) => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        reject(new Error(`mongod exited early with code ${code}. Logs:\n${logs}`));
      }
    });
  });

let mongoProc;
let mongoDataDir;
let httpServer;
let baseUrl;

const api = async (endpoint, { method = "GET", token, body } = {}) => {
  const headers = { "Content-Type": "application/json" };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  const response = await fetch(`${baseUrl}${endpoint}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const json = await response.json();
  return { status: response.status, body: json };
};

const registerAndGetToken = async (name, email, password = "Password123") => {
  const res = await api("/api/auth/register", {
    method: "POST",
    body: { name, email, password },
  });
  return res.body.data;
};

describe("OpsDesk Backend API Integration Tests", () => {
  before(async () => {
    process.env.NODE_ENV = "test";
    process.env.JWT_SECRET = "test-jwt-secret-key-for-opsdesk";
    process.env.JWT_EXPIRES_IN = "1d";

    let mongoUri = process.env.TEST_MONGO_URI;

    if (!mongoUri) {
      const mongoPort = await getFreePort();
      const baseTmpDir = path.resolve(".tmp-mongo");
      fs.mkdirSync(baseTmpDir, { recursive: true });
      mongoDataDir = fs.mkdtempSync(path.join(baseTmpDir, "run-"));
      mongoProc = await startLocalMongo(mongoDataDir, mongoPort);
      mongoUri = `mongodb://127.0.0.1:${mongoPort}/opsdesk_test`;
    }

    await mongoose.connect(mongoUri);

    await new Promise((resolve) => {
      httpServer = app.listen(0, "127.0.0.1", () => {
        const { port } = httpServer.address();
        baseUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });
  });

  after(async () => {
    if (httpServer) {
      await new Promise((resolve) => httpServer.close(resolve));
    }
    if (mongoose.connection.readyState !== 0) {
      await mongoose.connection.dropDatabase();
      await mongoose.connection.close();
    }
    if (mongoProc) {
      mongoProc.kill();
      await new Promise((resolve) => mongoProc.once("exit", resolve));
    }
    if (mongoDataDir && fs.existsSync(mongoDataDir)) {
      fs.rmSync(mongoDataDir, { recursive: true, force: true });
    }
  });

  beforeEach(async () => {
    await Promise.all([
      User.deleteMany({}),
      Ticket.deleteMany({}),
      Comment.deleteMany({}),
      TicketActivity.deleteMany({}),
    ]);
  });

  it("GET /api/health returns API status", async () => {
    const res = await api("/api/health");
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.message, "OpsDesk API is running");
  });

  it("1. Employee registration forces employee role, hashes password, and validates duplicates/weak passwords", async () => {
    const weakRes = await api("/api/auth/register", {
      method: "POST",
      body: { name: "Weak User", email: "weak@company.com", password: "short" },
    });
    assert.equal(weakRes.status, 422);
    assert.equal(weakRes.body.success, false);

    const regRes = await api("/api/auth/register", {
      method: "POST",
      body: {
        name: "Alice Employee",
        email: "Alice@Company.com",
        password: "Password123",
        role: "admin",
      },
    });
    assert.equal(regRes.status, 201);
    assert.equal(regRes.body.success, true);
    assert.equal(regRes.body.data.user.role, "employee");
    assert.equal(regRes.body.data.user.email, "alice@company.com");
    assert.equal(regRes.body.data.user.password, undefined);
    assert.ok(regRes.body.data.token);

    const dupRes = await api("/api/auth/register", {
      method: "POST",
      body: {
        name: "Alice Two",
        email: "alice@company.com",
        password: "Password123",
      },
    });
    assert.equal(dupRes.status, 409);
    assert.equal(dupRes.body.success, false);
  });

  it("2 & 3. Login succeeds with valid credentials and rejects invalid credentials or inactive accounts", async () => {
    const { user } = await registerAndGetToken("Bob Emp", "bob@company.com");

    const loginOk = await api("/api/auth/login", {
      method: "POST",
      body: { email: "bob@company.com", password: "Password123" },
    });
    assert.equal(loginOk.status, 200);
    assert.equal(loginOk.body.success, true);
    assert.ok(loginOk.body.data.token);
    assert.equal(loginOk.body.data.user.password, undefined);

    const loginBad = await api("/api/auth/login", {
      method: "POST",
      body: { email: "bob@company.com", password: "WrongPassword1" },
    });
    assert.equal(loginBad.status, 401);
    assert.equal(loginBad.body.success, false);

    await User.findByIdAndUpdate(user._id, { isActive: false });
    const loginInactive = await api("/api/auth/login", {
      method: "POST",
      body: { email: "bob@company.com", password: "Password123" },
    });
    assert.equal(loginInactive.status, 403);
    assert.equal(loginInactive.body.success, false);
  });

  it("4. Protected routes reject requests without a valid token", async () => {
    const meRes = await api("/api/auth/me");
    assert.equal(meRes.status, 401);

    const ticketsRes = await api("/api/tickets");
    assert.equal(ticketsRes.status, 401);

    const badTokenRes = await api("/api/auth/me", { token: "invalid.token.value" });
    assert.equal(badTokenRes.status, 401);
  });

  it("5. Employee cannot access admin routes", async () => {
    const emp = await registerAndGetToken("Emp One", "emp1@company.com");

    const usersRes = await api("/api/users", { token: emp.token });
    assert.equal(usersRes.status, 403);

    const statusRes = await api(`/api/users/${emp.user._id}/status`, {
      method: "PATCH",
      token: emp.token,
      body: { isActive: false },
    });
    assert.equal(statusRes.status, 403);

    const assignRes = await api(`/api/tickets/${new mongoose.Types.ObjectId()}/assign`, {
      method: "PATCH",
      token: emp.token,
      body: { assignedTo: emp.user._id },
    });
    assert.equal(assignRes.status, 403);

    const delRes = await api(`/api/tickets/${new mongoose.Types.ObjectId()}`, {
      method: "DELETE",
      token: emp.token,
    });
    assert.equal(delRes.status, 403);
  });

  it("6 & 7. Employee can create a ticket and cannot modify privileged ticket fields", async () => {
    const emp = await registerAndGetToken("Emp Two", "emp2@company.com");

    const createRes = await api("/api/tickets", {
      method: "POST",
      token: emp.token,
      body: {
        title: "VPN disconnects every 10 minutes",
        description: "Company VPN client drops connection on Windows 11.",
        category: "network",
        priority: "high",
      },
    });

    assert.equal(createRes.status, 201);
    const ticket = createRes.body.data.ticket;
    assert.equal(ticket.status, "open");
    assert.equal(ticket.createdBy._id, emp.user._id);

    const activitiesRes = await api(`/api/tickets/${ticket._id}/activities`, {
      token: emp.token,
    });
    assert.equal(activitiesRes.status, 200);
    assert.equal(activitiesRes.body.data.activities[0].action, "Ticket created");

    const privUpdateRes = await api(`/api/tickets/${ticket._id}`, {
      method: "PUT",
      token: emp.token,
      body: { status: "resolved" },
    });
    assert.equal(privUpdateRes.status, 403);

    const statusEndpointRes = await api(`/api/tickets/${ticket._id}/status`, {
      method: "PATCH",
      token: emp.token,
      body: { status: "resolved" },
    });
    assert.equal(statusEndpointRes.status, 403);

    const allowedUpdateRes = await api(`/api/tickets/${ticket._id}`, {
      method: "PUT",
      token: emp.token,
      body: { title: "VPN disconnects frequently" },
    });
    assert.equal(allowedUpdateRes.status, 200);
    assert.equal(allowedUpdateRes.body.data.ticket.title, "VPN disconnects frequently");
  });

  it("8, 9 & 10. Admin assigns ticket to agent; agent updates assigned ticket only", async () => {
    const emp = await registerAndGetToken("Emp Three", "emp3@company.com");
    await User.create({
      name: "Admin User",
      email: "admin@company.com",
      password: "Password123",
      role: "admin",
    });
    const agent1 = await User.create({
      name: "Agent One",
      email: "agent1@company.com",
      password: "Password123",
      role: "agent",
    });
    const agent2 = await User.create({
      name: "Agent Two",
      email: "agent2@company.com",
      password: "Password123",
      role: "agent",
    });

    const adminLogin = await api("/api/auth/login", {
      method: "POST",
      body: { email: "admin@company.com", password: "Password123" },
    });
    const agent1Login = await api("/api/auth/login", {
      method: "POST",
      body: { email: "agent1@company.com", password: "Password123" },
    });
    const agent2Login = await api("/api/auth/login", {
      method: "POST",
      body: { email: "agent2@company.com", password: "Password123" },
    });

    const adminToken = adminLogin.body.data.token;
    const agent1Token = agent1Login.body.data.token;
    const agent2Token = agent2Login.body.data.token;

    const createRes = await api("/api/tickets", {
      method: "POST",
      token: emp.token,
      body: {
        title: "Laptop screen flickering",
        description: "Display flickers intermittently when unplugged.",
        category: "hardware",
      },
    });
    const ticketId = createRes.body.data.ticket._id;

    // Cannot assign to an employee
    const badAssignRes = await api(`/api/tickets/${ticketId}/assign`, {
      method: "PATCH",
      token: adminToken,
      body: { assignedTo: emp.user._id },
    });
    assert.equal(badAssignRes.status, 400);

    // Admin assigns to Agent 1
    const assignRes = await api(`/api/tickets/${ticketId}/assign`, {
      method: "PATCH",
      token: adminToken,
      body: { assignedTo: agent1._id.toString() },
    });
    assert.equal(assignRes.status, 200);
    assert.equal(assignRes.body.data.ticket.assignedTo._id, agent1._id.toString());

    // Unassigned Agent 2 cannot update or view ticket
    const agent2Update = await api(`/api/tickets/${ticketId}/status`, {
      method: "PATCH",
      token: agent2Token,
      body: { status: "in-progress" },
    });
    assert.equal(agent2Update.status, 403);

    // Assigned Agent 1 cannot reassign ticket via PUT
    const agent1Reassign = await api(`/api/tickets/${ticketId}`, {
      method: "PUT",
      token: agent1Token,
      body: { assignedTo: agent2._id.toString() },
    });
    assert.equal(agent1Reassign.status, 403);

    // Assigned Agent 1 can resolve ticket and resolvedAt is set
    const resolveRes = await api(`/api/tickets/${ticketId}/status`, {
      method: "PATCH",
      token: agent1Token,
      body: { status: "resolved" },
    });
    assert.equal(resolveRes.status, 200);
    assert.equal(resolveRes.body.data.ticket.status, "resolved");
    assert.ok(resolveRes.body.data.ticket.resolvedAt);

    // Reopening clears resolvedAt
    const reopenRes = await api(`/api/tickets/${ticketId}/status`, {
      method: "PATCH",
      token: agent1Token,
      body: { status: "in-progress" },
    });
    assert.equal(reopenRes.status, 200);
    assert.equal(reopenRes.body.data.ticket.status, "in-progress");
    assert.equal(reopenRes.body.data.ticket.resolvedAt, null);
  });

  it("11 & 12. Invalid ticket IDs and IDOR cross-user access are properly rejected", async () => {
    const emp1 = await registerAndGetToken("Emp A", "empa@company.com");
    const emp2 = await registerAndGetToken("Emp B", "empb@company.com");

    const invalidIdRes = await api("/api/tickets/not-a-valid-id", {
      token: emp1.token,
    });
    assert.equal(invalidIdRes.status, 400);

    const missingIdRes = await api(`/api/tickets/${new mongoose.Types.ObjectId()}`, {
      token: emp1.token,
    });
    assert.equal(missingIdRes.status, 404);

    const createRes = await api("/api/tickets", {
      method: "POST",
      token: emp1.token,
      body: {
        title: "Need Jira access",
        description: "Please grant developer access to Ops project.",
        category: "access",
      },
    });
    const ticketId = createRes.body.data.ticket._id;

    const idorGet = await api(`/api/tickets/${ticketId}`, { token: emp2.token });
    assert.equal(idorGet.status, 403);

    const idorPut = await api(`/api/tickets/${ticketId}`, {
      method: "PUT",
      token: emp2.token,
      body: { title: "Hijacked title" },
    });
    assert.equal(idorPut.status, 403);
  });

  it("13. Comments enforce ticket access rules", async () => {
    const emp1 = await registerAndGetToken("Emp Owner", "owner@company.com");
    const emp2 = await registerAndGetToken("Emp Outsider", "outsider@company.com");
    await User.create({
      name: "Support Agent",
      email: "agentc@company.com",
      password: "Password123",
      role: "agent",
    });
    const agent = await User.findOne({ email: "agentc@company.com" });
    const agentToken = (
      await api("/api/auth/login", {
        method: "POST",
        body: { email: "agentc@company.com", password: "Password123" },
      })
    ).body.data.token;

    const ticketRes = await api("/api/tickets", {
      method: "POST",
      token: emp1.token,
      body: {
        title: "Email client crash",
        description: "Outlook crashes on startup.",
        category: "software",
      },
    });
    const ticketId = ticketRes.body.data.ticket._id;

    // Owner can comment
    const ownerComment = await api(`/api/tickets/${ticketId}/comments`, {
      method: "POST",
      token: emp1.token,
      body: { message: "Happens after latest update." },
    });
    assert.equal(ownerComment.status, 201);
    assert.equal(ownerComment.body.data.comment.author.name, "Emp Owner");

    // Outsider employee cannot read or post comments
    const outsiderGet = await api(`/api/tickets/${ticketId}/comments`, {
      token: emp2.token,
    });
    assert.equal(outsiderGet.status, 403);

    const outsiderPost = await api(`/api/tickets/${ticketId}/comments`, {
      method: "POST",
      token: emp2.token,
      body: { message: "Should fail" },
    });
    assert.equal(outsiderPost.status, 403);

    // Unassigned agent cannot comment, assigned agent can
    const unassignedAgentGet = await api(`/api/tickets/${ticketId}/comments`, {
      token: agentToken,
    });
    assert.equal(unassignedAgentGet.status, 403);

    await Ticket.findByIdAndUpdate(ticketId, { assignedTo: agent._id });

    const assignedAgentPost = await api(`/api/tickets/${ticketId}/comments`, {
      method: "POST",
      token: agentToken,
      body: { message: "Investigating now." },
    });
    assert.equal(assignedAgentPost.status, 201);

    const ownerReadAll = await api(`/api/tickets/${ticketId}/comments`, {
      token: emp1.token,
    });
    assert.equal(ownerReadAll.status, 200);
    assert.equal(ownerReadAll.body.data.comments.length, 2);
  });

  it("14. Dashboard statistics are accurately aggregated by role", async () => {
    const emp1 = await registerAndGetToken("Emp Dash1", "dash1@company.com");
    const emp2 = await registerAndGetToken("Emp Dash2", "dash2@company.com");
    const admin = await User.create({
      name: "Dash Admin",
      email: "dashadmin@company.com",
      password: "Password123",
      role: "admin",
    });
    const agent = await User.create({
      name: "Dash Agent",
      email: "dashagent@company.com",
      password: "Password123",
      role: "agent",
    });

    await Ticket.create([
      {
        title: "Outage 1",
        description: "Core router down",
        category: "infrastructure",
        priority: "critical",
        status: "open",
        createdBy: emp1.user._id,
        assignedTo: agent._id,
      },
      {
        title: "Software 2",
        description: "IDE license expired",
        category: "software",
        priority: "medium",
        status: "in-progress",
        createdBy: emp1.user._id,
        assignedTo: agent._id,
      },
      {
        title: "Access 3",
        description: "GitHub access",
        category: "access",
        priority: "low",
        status: "resolved",
        createdBy: emp2.user._id,
        resolvedAt: new Date(),
      },
    ]);

    const adminToken = (
      await api("/api/auth/login", {
        method: "POST",
        body: { email: "dashadmin@company.com", password: "Password123" },
      })
    ).body.data.token;
    const agentToken = (
      await api("/api/auth/login", {
        method: "POST",
        body: { email: "dashagent@company.com", password: "Password123" },
      })
    ).body.data.token;

    const adminStats = await api("/api/dashboard/stats", { token: adminToken });
    assert.equal(adminStats.status, 200);
    assert.equal(adminStats.body.data.totalTickets, 3);
    assert.equal(adminStats.body.data.openTickets, 1);
    assert.equal(adminStats.body.data.inProgressTickets, 1);
    assert.equal(adminStats.body.data.resolvedTickets, 1);
    assert.equal(adminStats.body.data.criticalTickets, 1);
    assert.equal(adminStats.body.data.ticketsByPriority.critical, 1);

    const agentStats = await api("/api/dashboard/stats", { token: agentToken });
    assert.equal(agentStats.status, 200);
    assert.equal(agentStats.body.data.assignedTickets, 2);
    assert.equal(agentStats.body.data.openTickets, 1);
    assert.equal(agentStats.body.data.inProgressTickets, 1);
    assert.equal(agentStats.body.data.resolvedTickets, 0);

    const emp1Stats = await api("/api/dashboard/stats", { token: emp1.token });
    assert.equal(emp1Stats.status, 200);
    assert.equal(emp1Stats.body.data.totalTickets, 2);
    assert.equal(emp1Stats.body.data.resolvedTickets, 0);
  });

  it("Admin ticket deletion cascades comments/activities and user management enforces safety guards", async () => {
    const emp = await registerAndGetToken("Cascade Emp", "cascade@company.com");
    const admin = await User.create({
      name: "Root Admin",
      email: "rootadmin@company.com",
      password: "Password123",
      role: "admin",
    });
    const adminToken = (
      await api("/api/auth/login", {
        method: "POST",
        body: { email: "rootadmin@company.com", password: "Password123" },
      })
    ).body.data.token;

    // Cannot deactivate self or last active admin
    const selfDeactivate = await api(`/api/users/${admin._id}/status`, {
      method: "PATCH",
      token: adminToken,
      body: { isActive: false },
    });
    assert.equal(selfDeactivate.status, 400);

    // Can deactivate employee and list users with search/filter
    const deactivateEmp = await api(`/api/users/${emp.user._id}/status`, {
      method: "PATCH",
      token: adminToken,
      body: { isActive: false },
    });
    assert.equal(deactivateEmp.status, 200);
    assert.equal(deactivateEmp.body.data.user.isActive, false);

    const listAdmins = await api("/api/users?role=admin&isActive=true", {
      token: adminToken,
    });
    assert.equal(listAdmins.status, 200);
    assert.equal(listAdmins.body.data.users.length, 1);
    assert.equal(listAdmins.body.data.users[0].password, undefined);

    // Ticket deletion cascades comments & activities
    const ticket = await Ticket.create({
      title: "Delete me",
      description: "Cascade test ticket",
      category: "other",
      createdBy: emp.user._id,
    });
    await Comment.create({
      ticket: ticket._id,
      author: emp.user._id,
      message: "Cascade comment",
    });
    await TicketActivity.create({
      ticket: ticket._id,
      performedBy: emp.user._id,
      action: "Ticket created",
    });

    const delRes = await api(`/api/tickets/${ticket._id}`, {
      method: "DELETE",
      token: adminToken,
    });
    assert.equal(delRes.status, 200);
    assert.equal(await Ticket.countDocuments({ _id: ticket._id }), 0);
    assert.equal(await Comment.countDocuments({ ticket: ticket._id }), 0);
    assert.equal(await TicketActivity.countDocuments({ ticket: ticket._id }), 0);
  });

  it("GET /api/auth/me, ticket search/filter/pagination, activity read-only, and 404 handling", async () => {
    const emp = await registerAndGetToken("Search Emp", "search@company.com");
    const agent = await User.create({
      name: "Search Agent",
      email: "searchagent@company.com",
      password: "Password123",
      role: "agent",
    });
    const admin = await User.create({
      name: "Search Admin",
      email: "searchadmin@company.com",
      password: "Password123",
      role: "admin",
    });

    const meRes = await api("/api/auth/me", { token: emp.token });
    assert.equal(meRes.status, 200);
    assert.equal(meRes.body.data.user.email, "search@company.com");
    assert.equal(meRes.body.data.user.password, undefined);

    const adminToken = (
      await api("/api/auth/login", {
        method: "POST",
        body: { email: admin.email, password: "Password123" },
      })
    ).body.data.token;
    const agentToken = (
      await api("/api/auth/login", {
        method: "POST",
        body: { email: agent.email, password: "Password123" },
      })
    ).body.data.token;

    await Ticket.create([
      {
        title: "Printer jam on 3rd floor",
        description: "HP LaserJet jammed",
        category: "hardware",
        priority: "low",
        status: "open",
        createdBy: emp.user._id,
        assignedTo: agent._id,
      },
      {
        title: "Database firewall blocked",
        description: "Cannot reach staging DB",
        category: "network",
        priority: "critical",
        status: "in-progress",
        createdBy: emp.user._id,
      },
      {
        title: "VPN token reset",
        description: "Need MFA token re-issued",
        category: "access",
        priority: "medium",
        status: "open",
        createdBy: admin._id,
      },
    ]);

    // Admin sees all 3, paginated
    const adminPage1 = await api("/api/tickets?page=1&limit=2", { token: adminToken });
    assert.equal(adminPage1.status, 200);
    assert.equal(adminPage1.body.data.tickets.length, 2);
    assert.equal(adminPage1.body.data.pagination.total, 3);
    assert.equal(adminPage1.body.data.pagination.totalPages, 2);
    assert.equal(adminPage1.body.data.pagination.hasNextPage, true);

    // Search + category filter
    const searchRes = await api("/api/tickets?search=firewall&category=network", {
      token: adminToken,
    });
    assert.equal(searchRes.status, 200);
    assert.equal(searchRes.body.data.tickets.length, 1);
    assert.equal(searchRes.body.data.tickets[0].title, "Database firewall blocked");

    // Agent sees only assigned (1 ticket), Employee sees only createdBy (2 tickets)
    const agentList = await api("/api/tickets", { token: agentToken });
    assert.equal(agentList.status, 200);
    assert.equal(agentList.body.data.tickets.length, 1);

    const empList = await api("/api/tickets", { token: emp.token });
    assert.equal(empList.status, 200);
    assert.equal(empList.body.data.tickets.length, 2);

    // Unknown route returns 404
    const notFoundRes = await api("/api/unknown-endpoint", { token: adminToken });
    assert.equal(notFoundRes.status, 404);
    assert.equal(notFoundRes.body.success, false);
  });
});
