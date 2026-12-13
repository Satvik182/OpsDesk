import type { TicketQueryParams } from "@/features/tickets/types";
import type { UserQueryParams } from "@/features/users/types";

export const queryKeys = {
  auth: {
    me: ["auth", "me"] as const,
  },
  dashboard: {
    stats: (role?: string) => ["dashboard", "stats", role ?? "default"] as const,
  },
  tickets: {
    all: ["tickets"] as const,
    list: (params: TicketQueryParams) => ["tickets", "list", params] as const,
    detail: (id: string) => ["tickets", "detail", id] as const,
    activities: (id: string) => ["tickets", "activities", id] as const,
  },
  comments: {
    list: (ticketId: string) => ["comments", ticketId] as const,
  },
  users: {
    all: ["users"] as const,
    list: (params: UserQueryParams) => ["users", "list", params] as const,
    activeAgents: ["users", "active-agents"] as const,
  },
};
