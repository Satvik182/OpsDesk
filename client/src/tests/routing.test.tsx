import { describe, expect, it, vi } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { ProtectedRoute } from "@/app/router/ProtectedRoute";
import { STORAGE_KEYS } from "@/constants";
import { AuthProvider } from "@/context/AuthContext";
import { ThemeProvider } from "@/context/ThemeContext";
import { authService } from "@/features/auth/services/authService";
import { DashboardLayout } from "@/layouts/DashboardLayout";
import type { User, UserRole } from "@/types/user";

function buildUser(role: UserRole): User {
  return {
    _id: `${role}-1`,
    name: `${role} User`,
    email: `${role}@company.com`,
    role,
    isActive: true,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  };
}

function renderRoutes(initialPath: string) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <AuthProvider>
          <MemoryRouter initialEntries={[initialPath]}>
            <Routes>
              <Route path="/login" element={<div>Login Screen</div>} />
              <Route element={<ProtectedRoute />}>
                <Route element={<DashboardLayout />}>
                  <Route path="/dashboard" element={<div>Dashboard Content</div>} />
                  <Route path="/tickets" element={<div>Tickets Content</div>} />
                  <Route path="/tickets/new" element={<div>Create Ticket Content</div>} />
                  <Route path="/profile" element={<div>Profile Content</div>} />
                  <Route element={<ProtectedRoute allowedRoles={["admin"]} />}>
                    <Route path="/users" element={<div>Admin Users Content</div>} />
                  </Route>
                </Route>
              </Route>
            </Routes>
          </MemoryRouter>
        </AuthProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

describe("ProtectedRoute & Role-Based Navigation", () => {
  it("redirects unauthenticated visitors to /login", async () => {
    renderRoutes("/dashboard");
    expect(await screen.findByText("Login Screen")).toBeInTheDocument();
  });

  it("blocks employees from accessing admin-only /users route and hides admin nav items", async () => {
    localStorage.setItem(STORAGE_KEYS.AUTH_TOKEN, "valid-token");
    vi.spyOn(authService, "getMe").mockResolvedValue({ user: buildUser("employee") });

    renderRoutes("/users");

    expect(await screen.findByText("Dashboard Content")).toBeInTheDocument();
    expect(screen.queryByText("Admin Users Content")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: /my tickets/i })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /user management/i })).not.toBeInTheDocument();
  });

  it("renders Admin navigation including User Management and All Tickets", async () => {
    localStorage.setItem(STORAGE_KEYS.AUTH_TOKEN, "valid-token");
    vi.spyOn(authService, "getMe").mockResolvedValue({ user: buildUser("admin") });

    renderRoutes("/users");

    expect(await screen.findByText("Admin Users Content")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /all tickets/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /user management/i })).toBeInTheDocument();
  });

  it("renders Agent navigation with Assigned Tickets and without User Management", async () => {
    localStorage.setItem(STORAGE_KEYS.AUTH_TOKEN, "valid-token");
    vi.spyOn(authService, "getMe").mockResolvedValue({ user: buildUser("agent") });

    renderRoutes("/dashboard");

    expect(await screen.findByText("Dashboard Content")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /assigned tickets/i })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /user management/i })).not.toBeInTheDocument();
  });
});
