import { describe, expect, it, vi } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { STORAGE_KEYS } from "@/constants";
import { AuthProvider } from "@/context/AuthContext";
import { ThemeProvider } from "@/context/ThemeContext";
import { authService } from "@/features/auth/services/authService";
import { commentService } from "@/features/comments/services/commentService";
import { TicketForm } from "@/features/tickets/components/TicketForm";
import { TicketDetailPage } from "@/features/tickets/pages/TicketDetailPage";
import { ticketService } from "@/features/tickets/services/ticketService";
import type { Ticket } from "@/types/ticket";

const sampleTicket: Ticket = {
  _id: "665f1b2c3c4d5e6f7a8b9c11",
  title: "VPN drops every 10 minutes",
  description: "Corporate VPN client drops intermittently.",
  category: "network",
  priority: "high",
  status: "open",
  createdBy: { _id: "emp-1", name: "Alice Emp", email: "alice@company.com", role: "employee" },
  assignedTo: { _id: "agent-1", name: "Bob Agent", email: "bob@company.com", role: "agent" },
  dueDate: null,
  resolvedAt: null,
  createdAt: "2026-01-10T09:00:00.000Z",
  updatedAt: "2026-01-10T09:00:00.000Z",
};

describe("Ticket Form & Ticket Status Interactions", () => {
  it("validates TicketForm required fields and submits valid payload", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();

    render(<TicketForm showPriority submitLabel="Submit Ticket" onSubmit={onSubmit} />);

    await user.click(screen.getByRole("button", { name: /submit ticket/i }));
    expect(await screen.findByText(/title must be at least 3 characters/i)).toBeInTheDocument();
    expect(screen.getByText(/description must be at least 5 characters/i)).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();

    await user.type(screen.getByLabelText(/title/i), "Laptop battery swollen");
    await user.type(
      screen.getByLabelText(/description/i),
      "MacBook Pro trackpad is lifted due to battery swelling."
    );
    await user.click(screen.getByRole("button", { name: /submit ticket/i }));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({
          title: "Laptop battery swollen",
          category: "software",
          priority: "medium",
        })
      );
    });
  });

  it("allows assigned agent to update ticket status while hiding admin-only controls", async () => {
    const user = userEvent.setup();
    localStorage.setItem(STORAGE_KEYS.AUTH_TOKEN, "valid-token");

    vi.spyOn(authService, "getMe").mockResolvedValue({
      user: {
        _id: "agent-1",
        name: "Bob Agent",
        email: "bob@company.com",
        role: "agent",
        isActive: true,
        createdAt: "2026-01-01T00:00:00.000Z",
        updatedAt: "2026-01-01T00:00:00.000Z",
      },
    });
    vi.spyOn(ticketService, "getTicketById").mockResolvedValue({
      ticket: sampleTicket,
      activities: [],
    });
    vi.spyOn(commentService, "getComments").mockResolvedValue([]);
    const statusSpy = vi
      .spyOn(ticketService, "updateTicketStatus")
      .mockResolvedValue({ ...sampleTicket, status: "in-progress" });

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
    });

    render(
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          <AuthProvider>
            <MemoryRouter initialEntries={[`/tickets/${sampleTicket._id}`]}>
              <Routes>
                <Route path="/tickets/:id" element={<TicketDetailPage />} />
              </Routes>
            </MemoryRouter>
          </AuthProvider>
        </ThemeProvider>
      </QueryClientProvider>
    );

    expect(await screen.findByText("VPN drops every 10 minutes")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /assign agent/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /delete/i })).not.toBeInTheDocument();

    const statusTrigger = screen.getByRole("combobox", { name: /update ticket status/i });
    await user.click(statusTrigger);
    await user.click(await screen.findByRole("option", { name: "In Progress" }));

    await waitFor(() => {
      expect(statusSpy).toHaveBeenCalledWith(sampleTicket._id, { status: "in-progress" });
    });
  });
});
