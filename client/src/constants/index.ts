import type { TicketCategory, TicketPriority, TicketStatus } from "@/types/ticket";
import type { UserRole } from "@/types/user";

export const STORAGE_KEYS = {
  AUTH_TOKEN: "opsdesk_auth_token",
  THEME: "opsdesk_theme",
  SIDEBAR_COLLAPSED: "opsdesk_sidebar_collapsed",
} as const;

export const ROUTES = {
  HOME: "/",
  LOGIN: "/login",
  REGISTER: "/register",
  DASHBOARD: "/dashboard",
  TICKETS: "/tickets",
  CREATE_TICKET: "/tickets/new",
  TICKET_DETAIL: "/tickets/:id",
  USERS: "/users",
  PROFILE: "/profile",
} as const;

export const TICKET_STATUS_OPTIONS: Array<{ value: TicketStatus; label: string }> = [
  { value: "open", label: "Open" },
  { value: "in-progress", label: "In Progress" },
  { value: "resolved", label: "Resolved" },
];

export const TICKET_PRIORITY_OPTIONS: Array<{ value: TicketPriority; label: string }> = [
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
  { value: "critical", label: "Critical" },
];

export const TICKET_CATEGORY_OPTIONS: Array<{ value: TicketCategory; label: string }> = [
  { value: "hardware", label: "Hardware" },
  { value: "software", label: "Software" },
  { value: "network", label: "Network" },
  { value: "access", label: "Access" },
  { value: "infrastructure", label: "Infrastructure" },
  { value: "other", label: "Other" },
];

export const USER_ROLE_OPTIONS: Array<{ value: UserRole; label: string }> = [
  { value: "admin", label: "Admin" },
  { value: "agent", label: "Agent" },
  { value: "employee", label: "Employee" },
];
