import type { Ticket, TicketPriority, TicketStatus } from "./ticket";

export interface AdminDashboardStats {
  totalTickets: number;
  openTickets: number;
  inProgressTickets: number;
  resolvedTickets: number;
  criticalTickets: number;
  ticketsByStatus: Record<TicketStatus, number>;
  ticketsByPriority: Record<TicketPriority, number>;
  recentTickets: Ticket[];
}

export interface AgentDashboardStats {
  assignedTickets: number;
  openTickets: number;
  inProgressTickets: number;
  resolvedTickets: number;
  recentTickets: Ticket[];
}

export interface EmployeeDashboardStats {
  totalTickets: number;
  openTickets: number;
  inProgressTickets: number;
  resolvedTickets: number;
  recentTickets: Ticket[];
}

export type DashboardStats = AdminDashboardStats | AgentDashboardStats | EmployeeDashboardStats;
