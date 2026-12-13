import express from "express";
import {
  createTicket,
  getTickets,
  getTicketById,
  getTicketActivities,
  updateTicket,
  assignTicket,
  updateTicketStatus,
  deleteTicket,
} from "../controllers/ticketController.js";
import protect from "../middleware/authMiddleware.js";
import authorizeRoles from "../middleware/roleMiddleware.js";
import validateRequest from "../middleware/validateMiddleware.js";
import {
  createTicketValidator,
  updateTicketValidator,
  assignTicketValidator,
  updateTicketStatusValidator,
  listTicketsValidator,
} from "../validators/ticketValidator.js";

const router = express.Router();

router.use(protect);

router
  .route("/")
  .post(createTicketValidator, validateRequest, createTicket)
  .get(listTicketsValidator, validateRequest, getTickets);

router
  .route("/:id")
  .get(getTicketById)
  .put(updateTicketValidator, validateRequest, updateTicket)
  .delete(authorizeRoles("admin"), deleteTicket);

router.get("/:id/activities", getTicketActivities);

router.patch(
  "/:id/assign",
  authorizeRoles("admin"),
  assignTicketValidator,
  validateRequest,
  assignTicket
);

router.patch(
  "/:id/status",
  authorizeRoles("admin", "agent"),
  updateTicketStatusValidator,
  validateRequest,
  updateTicketStatus
);

export default router;
