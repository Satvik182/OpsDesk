import Comment from "../models/Comment.js";
import asyncHandler from "../utils/asyncHandler.js";
import { findAccessibleTicket } from "./ticketController.js";

export const getTicketComments = asyncHandler(async (req, res) => {
  const ticket = await findAccessibleTicket(req.params.id, req.user);

  const comments = await Comment.find({ ticket: ticket._id })
    .sort({ createdAt: 1 })
    .populate("author", "name role")
    .lean();

  res.status(200).json({
    success: true,
    message: "Comments fetched successfully",
    data: { comments },
  });
});

export const createComment = asyncHandler(async (req, res) => {
  const ticket = await findAccessibleTicket(req.params.id, req.user);

  const comment = await Comment.create({
    ticket: ticket._id,
    author: req.user._id,
    message: req.body.message,
  });

  await comment.populate("author", "name role");

  res.status(201).json({
    success: true,
    message: "Comment added successfully",
    data: { comment },
  });
});
