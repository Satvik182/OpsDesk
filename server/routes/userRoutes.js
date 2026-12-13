import express from "express";
import { getUsers, updateUserStatus } from "../controllers/userController.js";
import protect from "../middleware/authMiddleware.js";
import authorizeRoles from "../middleware/roleMiddleware.js";
import validateRequest from "../middleware/validateMiddleware.js";
import {
  listUsersValidator,
  updateUserStatusValidator,
} from "../validators/authValidator.js";

const router = express.Router();

router.use(protect, authorizeRoles("admin"));

router.get("/", listUsersValidator, validateRequest, getUsers);
router.patch("/:id/status", updateUserStatusValidator, validateRequest, updateUserStatus);

export default router;
