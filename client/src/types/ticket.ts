import type { UserSummary } from "./user";

export type TicketStatus = "open" | "in-progress" | "resolved";
export type TicketPriority = "low" | "medium" | "high" | "critical";
export type TicketCategory =
  "hardware" | "software" | "network" | "access" | "infrastructure" | "other";

export interface Ticket {
  _id: string;
  title: string;
  description: string;
  category: TicketCategory;
  priority: TicketPriority;
  status: TicketStatus;
  createdBy: UserSummary | string;
  assignedTo: UserSummary | string | null;
  dueDate: string | null;
  resolvedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface TicketActivity {
  _id: string;
  ticket: string;
  performedBy: UserSummary;
  action: string;
  oldValue: string | null;
  newValue: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Comment {
  _id: string;
  ticket: string;
  author: Pick<UserSummary, "_id" | "name" | "role">;
  message: string;
  createdAt: string;
  updatedAt: string;
}
