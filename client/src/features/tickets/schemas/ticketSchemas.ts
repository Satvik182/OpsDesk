import { z } from "zod";

export const ticketCategoryEnum = z.enum([
  "hardware",
  "software",
  "network",
  "access",
  "infrastructure",
  "other",
]);

export const ticketPriorityEnum = z.enum(["low", "medium", "high", "critical"]);

export const ticketStatusEnum = z.enum(["open", "in-progress", "resolved"]);

export const createTicketSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Title must be at least 3 characters")
    .max(150, "Title cannot exceed 150 characters"),
  description: z
    .string()
    .trim()
    .min(5, "Description must be at least 5 characters")
    .max(5000, "Description cannot exceed 5000 characters"),
  category: ticketCategoryEnum,
  priority: ticketPriorityEnum,
  dueDate: z.string().optional(),
});

export type CreateTicketFormValues = z.infer<typeof createTicketSchema>;

export const commentSchema = z.object({
  message: z
    .string()
    .trim()
    .min(1, "Comment message is required")
    .max(2000, "Comment cannot exceed 2000 characters"),
});

export type CommentFormValues = z.infer<typeof commentSchema>;
