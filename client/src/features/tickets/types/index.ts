import type { PaginationMeta } from "@/types/api";
import type {
  Ticket,
  TicketActivity,
  TicketCategory,
  TicketPriority,
  TicketStatus,
} from "@/types/ticket";

export interface TicketQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: TicketStatus | "";
  priority?: TicketPriority | "";
  category?: TicketCategory | "";
  assignedTo?: string;
}

export interface TicketListData {
  tickets: Ticket[];
  pagination: PaginationMeta;
}

export interface TicketDetailData {
  ticket: Ticket;
  activities: TicketActivity[];
}

export interface CreateTicketPayload {
  title: string;
  description: string;
  category: TicketCategory;
  priority?: TicketPriority;
  dueDate?: string | null;
}

export interface UpdateTicketPayload {
  title?: string;
  description?: string;
  category?: TicketCategory;
  priority?: TicketPriority;
  status?: TicketStatus;
  dueDate?: string | null;
  assignedTo?: string | null;
}

export interface AssignTicketPayload {
  assignedTo: string;
}

export interface UpdateTicketStatusPayload {
  status: TicketStatus;
}
