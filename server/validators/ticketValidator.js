import { body, query } from "express-validator";
import {
  TICKET_CATEGORIES,
  TICKET_PRIORITIES,
  TICKET_STATUSES,
} from "../models/Ticket.js";

export const createTicketValidator = [
  body("title")
    .trim()
    .notEmpty()
    .withMessage("Title is required")
    .isLength({ min: 3, max: 150 })
    .withMessage("Title must be between 3 and 150 characters"),
  body("description")
    .trim()
    .notEmpty()
    .withMessage("Description is required")
    .isLength({ min: 5, max: 5000 })
    .withMessage("Description must be between 5 and 5000 characters"),
  body("category")
    .notEmpty()
    .withMessage("Category is required")
    .isIn(TICKET_CATEGORIES)
    .withMessage(`Category must be one of: ${TICKET_CATEGORIES.join(", ")}`),
  body("priority")
    .optional()
    .isIn(TICKET_PRIORITIES)
    .withMessage(`Priority must be one of: ${TICKET_PRIORITIES.join(", ")}`),
  body("dueDate")
    .optional({ values: "null" })
    .isISO8601()
    .withMessage("dueDate must be a valid ISO 8601 date"),
];

export const updateTicketValidator = [
  body("title")
    .optional()
    .trim()
    .isLength({ min: 3, max: 150 })
    .withMessage("Title must be between 3 and 150 characters"),
  body("description")
    .optional()
    .trim()
    .isLength({ min: 5, max: 5000 })
    .withMessage("Description must be between 5 and 5000 characters"),
  body("category")
    .optional()
    .isIn(TICKET_CATEGORIES)
    .withMessage(`Category must be one of: ${TICKET_CATEGORIES.join(", ")}`),
  body("priority")
    .optional()
    .isIn(TICKET_PRIORITIES)
    .withMessage(`Priority must be one of: ${TICKET_PRIORITIES.join(", ")}`),
  body("status")
    .optional()
    .isIn(TICKET_STATUSES)
    .withMessage(`Status must be one of: ${TICKET_STATUSES.join(", ")}`),
  body("dueDate")
    .optional({ values: "null" })
    .isISO8601()
    .withMessage("dueDate must be a valid ISO 8601 date"),
  body("assignedTo")
    .optional({ values: "null" })
    .isMongoId()
    .withMessage("assignedTo must be a valid user ID"),
];

export const assignTicketValidator = [
  body("assignedTo")
    .notEmpty()
    .withMessage("assignedTo is required")
    .isMongoId()
    .withMessage("assignedTo must be a valid user ID"),
];

export const updateTicketStatusValidator = [
  body("status")
    .notEmpty()
    .withMessage("Status is required")
    .isIn(TICKET_STATUSES)
    .withMessage(`Status must be one of: ${TICKET_STATUSES.join(", ")}`),
];

export const listTicketsValidator = [
  query("page")
    .optional()
    .isInt({ min: 1 })
    .withMessage("Page must be a positive integer"),
  query("limit")
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage("Limit must be between 1 and 100"),
  query("status")
    .optional()
    .isIn(TICKET_STATUSES)
    .withMessage(`Status filter must be one of: ${TICKET_STATUSES.join(", ")}`),
  query("priority")
    .optional()
    .isIn(TICKET_PRIORITIES)
    .withMessage(`Priority filter must be one of: ${TICKET_PRIORITIES.join(", ")}`),
  query("category")
    .optional()
    .isIn(TICKET_CATEGORIES)
    .withMessage(`Category filter must be one of: ${TICKET_CATEGORIES.join(", ")}`),
  query("assignedTo")
    .optional()
    .isMongoId()
    .withMessage("assignedTo filter must be a valid user ID"),
];

export const createCommentValidator = [
  body("message")
    .trim()
    .notEmpty()
    .withMessage("Comment message is required")
    .isLength({ min: 1, max: 2000 })
    .withMessage("Comment message must be between 1 and 2000 characters"),
];
