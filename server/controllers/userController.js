import User from "../models/User.js";
import asyncHandler from "../utils/asyncHandler.js";
import { ApiError } from "../middleware/errorMiddleware.js";
import { ensureValidObjectId } from "./ticketController.js";

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const getUsers = asyncHandler(async (req, res) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 100);
  const { role, search, isActive } = req.query;

  const filter = {};

  if (role) {
    filter.role = role;
  }

  if (isActive !== undefined) {
    filter.isActive = isActive === "true";
  }

  if (search && search.trim()) {
    const regex = new RegExp(escapeRegex(search.trim()), "i");
    filter.$or = [{ name: regex }, { email: regex }];
  }

  const skip = (page - 1) * limit;

  const [users, total] = await Promise.all([
    User.find(filter)
      .select("-password")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    User.countDocuments(filter),
  ]);

  const totalPages = Math.ceil(total / limit) || 1;

  res.status(200).json({
    success: true,
    message: "Users fetched successfully",
    data: {
      users,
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

export const updateUserStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { isActive } = req.body;

  ensureValidObjectId(id, "user");

  if (id === req.user._id.toString() && isActive === false) {
    throw new ApiError(400, "Administrators cannot deactivate their own account");
  }

  const targetUser = await User.findById(id).select("-password");
  if (!targetUser) {
    throw new ApiError(404, "User not found");
  }

  if (targetUser.role === "admin" && targetUser.isActive && isActive === false) {
    const activeAdminCount = await User.countDocuments({
      role: "admin",
      isActive: true,
    });
    if (activeAdminCount <= 1) {
      throw new ApiError(400, "Cannot deactivate the last active administrator");
    }
  }

  targetUser.isActive = isActive;
  await targetUser.save();

  res.status(200).json({
    success: true,
    message: `User ${isActive ? "activated" : "deactivated"} successfully`,
    data: { user: targetUser },
  });
});
