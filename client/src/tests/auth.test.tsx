import { describe, expect, it, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { LoginPage } from "@/features/auth/pages/LoginPage";
import { RegisterPage } from "@/features/auth/pages/RegisterPage";
import { authService } from "@/features/auth/services/authService";
import { ApiClientError } from "@/services/api/apiError";
import { renderWithProviders } from "./testUtils";

describe("Authentication Pages", () => {
  it("validates login form fields and surfaces backend invalid credentials error", async () => {
    const user = userEvent.setup();
    vi.spyOn(authService, "login").mockRejectedValueOnce(
      new ApiClientError({ status: 401, message: "Invalid email or password" })
    );

    renderWithProviders(<LoginPage />, { initialEntries: ["/login"] });

    await user.click(screen.getByRole("button", { name: /sign in/i }));
    expect(await screen.findByText(/email is required/i)).toBeInTheDocument();
    expect(screen.getByText(/password is required/i)).toBeInTheDocument();

    await user.type(screen.getByLabelText(/work email/i), "not-an-email");
    await user.type(screen.getByLabelText(/^password/i), "Password123");
    await user.click(screen.getByRole("button", { name: /sign in/i }));
    expect(await screen.findByText(/valid email address/i)).toBeInTheDocument();

    await user.clear(screen.getByLabelText(/work email/i));
    await user.type(screen.getByLabelText(/work email/i), "alice@company.com");
    await user.click(screen.getByRole("button", { name: /sign in/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Invalid email or password");
  });

  it("validates registration form (password rules, confirm password) without any role selector", async () => {
    const user = userEvent.setup();
    const registerSpy = vi.spyOn(authService, "register").mockResolvedValueOnce({
      token: "jwt-token",
      user: {
        _id: "u1",
        name: "Alice Employee",
        email: "alice@company.com",
        role: "employee",
        isActive: true,
        createdAt: "2026-01-01T00:00:00.000Z",
        updatedAt: "2026-01-01T00:00:00.000Z",
      },
    });

    renderWithProviders(<RegisterPage />, { initialEntries: ["/register"] });

    expect(screen.queryByLabelText(/role/i)).not.toBeInTheDocument();

    await user.type(screen.getByLabelText(/full name/i), "Alice Employee");
    await user.type(screen.getByLabelText(/work email/i), "alice@company.com");
    await user.type(screen.getByLabelText(/^password/i), "weak");
    await user.type(screen.getByLabelText(/^confirm password/i), "different");
    await user.click(screen.getByRole("button", { name: /create employee account/i }));

    expect(await screen.findByText(/password must be at least 8 characters/i)).toBeInTheDocument();
    expect(screen.getByText(/passwords do not match/i)).toBeInTheDocument();

    await user.clear(screen.getByLabelText(/^password/i));
    await user.clear(screen.getByLabelText(/^confirm password/i));
    await user.type(screen.getByLabelText(/^password/i), "Password123");
    await user.type(screen.getByLabelText(/^confirm password/i), "Password123");
    await user.click(screen.getByRole("button", { name: /create employee account/i }));

    await waitFor(() => {
      expect(registerSpy).toHaveBeenCalledWith({
        name: "Alice Employee",
        email: "alice@company.com",
        password: "Password123",
      });
    });
  });
});
