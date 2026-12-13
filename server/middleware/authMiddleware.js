import jwt from "jsonwebtoken";
import User from "../models/User.js";
import asyncHandler from "../utils/asyncHandler.js";
import { ApiError } from "./errorMiddleware.js";

const protect = asyncHandler(async (req, _res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    throw new ApiError(401, "Authentication required. Please provide a valid Bearer token.");
  }

  const token = authHeader.split(" ")[1];
  if (!token) {
    throw new ApiError(401, "Authentication token is missing.");
  }

  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET environment variable is not defined");
  }

  const decoded = jwt.verify(token, secret);
  const user = await User.findById(decoded.id).select("-password");

  if (!user) {
    throw new ApiError(401, "User associated with this token no longer exists.");
  }

  if (!user.isActive) {
    throw new ApiError(403, "Your account is deactivated. Please contact an administrator.");
  }

  req.user = user;
  next();
});

export default protect;
