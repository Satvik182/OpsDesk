import mongoose from "mongoose";

export const TICKET_CATEGORIES = [
  "hardware",
  "software",
  "network",
  "access",
  "infrastructure",
  "other",
];

export const TICKET_PRIORITIES = ["low", "medium", "high", "critical"];

export const TICKET_STATUSES = ["open", "in-progress", "resolved"];

const ticketSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Ticket title is required"],
      trim: true,
      minlength: [3, "Title must be at least 3 characters"],
      maxlength: [150, "Title cannot exceed 150 characters"],
    },
    description: {
      type: String,
      required: [true, "Ticket description is required"],
      trim: true,
      minlength: [5, "Description must be at least 5 characters"],
      maxlength: [5000, "Description cannot exceed 5000 characters"],
    },
    category: {
      type: String,
      required: [true, "Category is required"],
      enum: {
        values: TICKET_CATEGORIES,
        message: "Invalid ticket category",
      },
    },
    priority: {
      type: String,
      enum: {
        values: TICKET_PRIORITIES,
        message: "Invalid ticket priority",
      },
      default: "medium",
    },
    status: {
      type: String,
      enum: {
        values: TICKET_STATUSES,
        message: "Invalid ticket status",
      },
      default: "open",
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    dueDate: {
      type: Date,
      default: null,
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

ticketSchema.index({ createdBy: 1, createdAt: -1 });
ticketSchema.index({ assignedTo: 1, status: 1, createdAt: -1 });
ticketSchema.index({ status: 1, priority: 1, category: 1 });
ticketSchema.index({ createdAt: -1 });

const Ticket = mongoose.model("Ticket", ticketSchema);

export default Ticket;
