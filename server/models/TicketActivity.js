import mongoose from "mongoose";

const ticketActivitySchema = new mongoose.Schema(
  {
    ticket: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Ticket",
      required: true,
      index: true,
    },
    performedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    action: {
      type: String,
      required: [true, "Activity action is required"],
      trim: true,
      maxlength: [150, "Action cannot exceed 150 characters"],
    },
    oldValue: {
      type: String,
      default: null,
    },
    newValue: {
      type: String,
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

ticketActivitySchema.index({ ticket: 1, createdAt: -1 });

const TicketActivity = mongoose.model("TicketActivity", ticketActivitySchema);

export default TicketActivity;
