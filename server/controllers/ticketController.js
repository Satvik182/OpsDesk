import mongoose from "mongoose";
import Ticket from "../models/Ticket.js";
import User from "../models/User.js";
import Comment from "../models/Comment.js";
import TicketActivity from "../models/TicketActivity.js";
import asyncHandler from "../utils/asyncHandler.js";
import { ApiError } from "../middleware/errorMiddleware.js";

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const EMPLOYEE_PRIVILEGED_FIELDS = [
  "status",
  "priority",
  "assignedTo",
  "createdBy",
  "resolvedAt",
];

const AGENT_PRIVILEGED_FIELDS = [
  "title",
  "description",
  "category",
  "priority",
  "assignedTo",
  "createdBy",
  "dueDate",
  "resolvedAt",
];

export const ensureValidObjectId = (id, label = "resource") => {
  if (!mongoose.isValidObjectId(id)) {
    throw new ApiError(400, `Invalid ${label} ID`);
  }
};

const extractId = (field) => {
  if (!field) return null;
  return field._id ? field._id.toString() : field.toString();
};

export const canAccessTicket = (ticket, user) => {
  if (user.role === "admin") return true;
  const userId = user._id.toString();
  if (user.role === "agent") {
    return extractId(ticket.assignedTo) === userId;
  }
  if (user.role === "employee") {
    return extractId(ticket.createdBy) === userId;
  }
  return false;
};

export const findAccessibleTicket = async (ticketId, user, { populate = false } = {}) => {
  ensureValidObjectId(ticketId, "ticket");

  let query = Ticket.findById(ticketId);
  if (populate) {
    query = query
      .populate("createdBy", "name email role")
      .populate("assignedTo", "name email role");
  }

  const ticket = await query;
  if (!ticket) {
    throw new ApiError(404, "Ticket not found");
  }

  if (!canAccessTicket(ticket, user)) {
    throw new ApiError(403, "You are not authorized to access this ticket");
  }

  return ticket;
};

const validateAssignableAgent = async (agentId) => {
  ensureValidObjectId(agentId, "agent");
  const agent = await User.findById(agentId).select("name email role isActive");

  if (!agent) {
    throw new ApiError(404, "Target agent user not found");
  }
  if (agent.role !== "agent") {
    throw new ApiError(400, "Tickets can only be assigned to users with the agent role");
  }
  if (!agent.isActive) {
    throw new ApiError(400, "Cannot assign ticket to an inactive agent");
  }

  return agent;
};

const applyStatusTransition = (ticket, newStatus, performedBy, activities) => {
  if (!newStatus || newStatus === ticket.status) {
    return;
  }

  const oldStatus = ticket.status;
  ticket.status = newStatus;

  if (newStatus === "resolved") {
    ticket.resolvedAt = new Date();
  } else if (oldStatus === "resolved") {
    ticket.resolvedAt = null;
  }

  activities.push({
    ticket: ticket._id,
    performedBy,
    action: "Status changed",
    oldValue: oldStatus,
    newValue: newStatus,
  });

  if (newStatus === "resolved") {
    activities.push({
      ticket: ticket._id,
      performedBy,
      action: "Ticket resolved",
      oldValue: oldStatus,
      newValue: "resolved",
    });
  }
};

export const createTicket = asyncHandler(async (req, res) => {
  const { title, description, category, priority, dueDate } = req.body;

  const ticket = await Ticket.create({
    title,
    description,
    category,
    priority: priority || "medium",
    status: "open",
    createdBy: req.user._id,
    dueDate: dueDate || null,
  });

  await TicketActivity.create({
    ticket: ticket._id,
    performedBy: req.user._id,
    action: "Ticket created",
    oldValue: null,
    newValue: ticket.status,
  });

  await ticket.populate("createdBy", "name email role");

  res.status(201).json({
    success: true,
    message: "Ticket created successfully",
    data: { ticket },
  });
});

export const getTickets = asyncHandler(async (req, res) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 100);
  const { search, status, priority, category, assignedTo } = req.query;

  const filter = {};

  if (req.user.role === "agent") {
    filter.assignedTo = req.user._id;
  } else if (req.user.role === "employee") {
    filter.createdBy = req.user._id;
  }

  if (assignedTo) {
    if (req.user.role !== "admin" && assignedTo !== req.user._id.toString()) {
      throw new ApiError(403, "You are not authorized to filter tickets by another assignee");
    }
    if (req.user.role === "admin") {
      filter.assignedTo = assignedTo;
    }
  }

  if (status) filter.status = status;
  if (priority) filter.priority = priority;
  if (category) filter.category = category;

  if (search && search.trim()) {
    const regex = new RegExp(escapeRegex(search.trim()), "i");
    filter.$or = [{ title: regex }, { description: regex }];
  }

  const skip = (page - 1) * limit;

  const [tickets, total] = await Promise.all([
    Ticket.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate("createdBy", "name email role")
      .populate("assignedTo", "name email role")
      .lean(),
    Ticket.countDocuments(filter),
  ]);

  const totalPages = Math.ceil(total / limit) || 1;

  res.status(200).json({
    success: true,
    message: "Tickets fetched successfully",
    data: {
      tickets,
      pagination: {
        total,
        page,
        limit,
        totalPages,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1,
      },
    },
  });
});

export const getTicketById = asyncHandler(async (req, res) => {
  const ticket = await findAccessibleTicket(req.params.id, req.user, { populate: true });

  const activities = await TicketActivity.find({ ticket: ticket._id })
    .sort({ createdAt: -1 })
    .populate("performedBy", "name email role")
    .lean();

  res.status(200).json({
    success: true,
    message: "Ticket fetched successfully",
    data: { ticket, activities },
  });
});

export const getTicketActivities = asyncHandler(async (req, res) => {
  const ticket = await findAccessibleTicket(req.params.id, req.user);

  const activities = await TicketActivity.find({ ticket: ticket._id })
    .sort({ createdAt: -1 })
    .populate("performedBy", "name email role")
    .lean();

  res.status(200).json({
    success: true,
    message: "Ticket activities fetched successfully",
    data: { activities },
  });
});

export const updateTicket = asyncHandler(async (req, res) => {
  const ticket = await findAccessibleTicket(req.params.id, req.user);
  const payloadKeys = Object.keys(req.body);

  if (req.user.role === "employee") {
    const attemptedPrivileged = payloadKeys.filter((key) =>
      EMPLOYEE_PRIVILEGED_FIELDS.includes(key)
    );
    if (attemptedPrivileged.length > 0) {
      throw new ApiError(
        403,
        `Employees are not authorized to modify privileged fields: ${attemptedPrivileged.join(", ")}`
      );
    }
  } else if (req.user.role === "agent") {
    const attemptedPrivileged = payloadKeys.filter((key) =>
      AGENT_PRIVILEGED_FIELDS.includes(key)
    );
    if (attemptedPrivileged.length > 0) {
      throw new ApiError(
        403,
        `Agents are not authorized to modify fields: ${attemptedPrivileged.join(", ")}`
      );
    }
  }

  const activities = [];

  if (req.user.role === "admin" || req.user.role === "employee") {
    if (req.body.title !== undefined) ticket.title = req.body.title;
    if (req.body.description !== undefined) ticket.description = req.body.description;
    if (req.body.category !== undefined) ticket.category = req.body.category;
    if (req.body.dueDate !== undefined) ticket.dueDate = req.body.dueDate;
  }

  if (req.user.role === "admin") {
    if (req.body.priority !== undefined && req.body.priority !== ticket.priority) {
      activities.push({
        ticket: ticket._id,
        performedBy: req.user._id,
        action: "Priority changed",
        oldValue: ticket.priority,
        newValue: req.body.priority,
      });
      ticket.priority = req.body.priority;
    }

    if (req.body.assignedTo !== undefined) {
      const currentAssigneeId = extractId(ticket.assignedTo);
      const nextAssigneeId = req.body.assignedTo;

      if (nextAssigneeId === null && currentAssigneeId !== null) {
        const previousAgent = await User.findById(currentAssigneeId).select("name email");
        ticket.assignedTo = null;
        activities.push({
          ticket: ticket._id,
          performedBy: req.user._id,
          action: "Ticket assigned",
          oldValue: previousAgent ? `${previousAgent.name} (${previousAgent.email})` : currentAssigneeId,
          newValue: "Unassigned",
        });
      } else if (nextAssigneeId && nextAssigneeId !== currentAssigneeId) {
        const [targetAgent, previousAgent] = await Promise.all([
          validateAssignableAgent(nextAssigneeId),
          currentAssigneeId ? User.findById(currentAssigneeId).select("name email") : null,
        ]);

        ticket.assignedTo = targetAgent._id;
        activities.push({
          ticket: ticket._id,
          performedBy: req.user._id,
          action: "Ticket assigned",
          oldValue: previousAgent ? `${previousAgent.name} (${previousAgent.email})` : "Unassigned",
          newValue: `${targetAgent.name} (${targetAgent.email})`,
        });
      }
    }
  }

  if (req.user.role === "admin" || req.user.role === "agent") {
    applyStatusTransition(ticket, req.body.status, req.user._id, activities);
  }

  await ticket.save();

  if (activities.length > 0) {
    await TicketActivity.insertMany(activities);
  }

  await ticket.populate([
    { path: "createdBy", select: "name email role" },
    { path: "assignedTo", select: "name email role" },
  ]);

  res.status(200).json({
    success: true,
    message: "Ticket updated successfully",
    data: { ticket },
  });
});

export const assignTicket = asyncHandler(async (req, res) => {
  ensureValidObjectId(req.params.id, "ticket");

  const ticket = await Ticket.findById(req.params.id);
  if (!ticket) {
    throw new ApiError(404, "Ticket not found");
  }

  const targetAgent = await validateAssignableAgent(req.body.assignedTo);
  const previousAgentId = extractId(ticket.assignedTo);
  const previousAgent = previousAgentId
    ? await User.findById(previousAgentId).select("name email")
    : null;

  ticket.assignedTo = targetAgent._id;
  await ticket.save();

  await TicketActivity.create({
    ticket: ticket._id,
    performedBy: req.user._id,
    action: "Ticket assigned",
    oldValue: previousAgent ? `${previousAgent.name} (${previousAgent.email})` : "Unassigned",
    newValue: `${targetAgent.name} (${targetAgent.email})`,
  });

  await ticket.populate([
    { path: "createdBy", select: "name email role" },
    { path: "assignedTo", select: "name email role" },
  ]);

  res.status(200).json({
    success: true,
    message: "Ticket assigned successfully",
    data: { ticket },
  });
});

export const updateTicketStatus = asyncHandler(async (req, res) => {
  const ticket = await findAccessibleTicket(req.params.id, req.user);
  const activities = [];

  applyStatusTransition(ticket, req.body.status, req.user._id, activities);
  await ticket.save();

  if (activities.length > 0) {
    await TicketActivity.insertMany(activities);
  }

  await ticket.populate([
    { path: "createdBy", select: "name email role" },
    { path: "assignedTo", select: "name email role" },
  ]);

  res.status(200).json({
    success: true,
    message: "Ticket status updated successfully",
    data: { ticket },
  });
});

export const deleteTicket = asyncHandler(async (req, res) => {
  ensureValidObjectId(req.params.id, "ticket");

  const ticket = await Ticket.findById(req.params.id);
  if (!ticket) {
    throw new ApiError(404, "Ticket not found");
  }

  await Comment.deleteMany({ ticket: ticket._id });
  await TicketActivity.deleteMany({ ticket: ticket._id });
  await ticket.deleteOne();

  res.status(200).json({
    success: true,
    message: "Ticket and associated records deleted successfully",
    data: { deletedTicketId: ticket._id },
  });
});
