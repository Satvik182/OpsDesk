import express from "express";
import { getTicketComments, createComment } from "../controllers/commentController.js";
import protect from "../middleware/authMiddleware.js";
import validateRequest from "../middleware/validateMiddleware.js";
import { createCommentValidator } from "../validators/ticketValidator.js";

const router = express.Router({ mergeParams: true });

router.use(protect);

router
  .route("/")
  .get(getTicketComments)
  .post(createCommentValidator, validateRequest, createComment);

export default router;
