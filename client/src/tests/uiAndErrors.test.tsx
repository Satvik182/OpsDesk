import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { PriorityBadge } from "@/components/common/PriorityBadge";
import { StatusBadge } from "@/components/common/StatusBadge";
import { ConfirmDialog } from "@/components/feedback/ConfirmDialog";
import { EmptyState } from "@/components/feedback/EmptyState";
import { ErrorState } from "@/components/feedback/ErrorState";
import { ApiClientError, getErrorMessage } from "@/services/api/apiError";

describe("API Error Handling & Reusable UI Components", () => {
  it("extracts readable messages from ApiClientError and unknown errors", () => {
    const apiErr = new ApiClientError({
      status: 422,
      message: "Validation failed",
      errors: [{ field: "email", message: "Please provide a valid email address" }],
    });
    expect(getErrorMessage(apiErr)).toBe("Validation failed");
    expect(getErrorMessage(new Error("Network timeout"))).toBe("Network timeout");
    expect(getErrorMessage("unexpected", "Fallback message")).toBe("Fallback message");
  });

  it("renders StatusBadge and PriorityBadge labels cleanly", () => {
    render(
      <div>
        <StatusBadge status="in-progress" />
        <PriorityBadge priority="critical" />
      </div>
    );
    expect(screen.getByText("In Progress")).toBeInTheDocument();
    expect(screen.getByText("Critical")).toBeInTheDocument();
  });

  it("renders EmptyState and ErrorState retry action", async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();

    render(
      <div>
        <EmptyState title="No tickets" description="Create one to get started." />
        <ErrorState message="Backend offline" onRetry={onRetry} />
      </div>
    );

    expect(screen.getByText("No tickets")).toBeInTheDocument();
    expect(screen.getByText("Backend offline")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /try again/i }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("renders ConfirmDialog and triggers confirmation", async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();
    const onOpenChange = vi.fn();

    render(
      <ConfirmDialog
        open
        onOpenChange={onOpenChange}
        title="Delete Ticket"
        description="Are you sure?"
        confirmLabel="Confirm Delete"
        onConfirm={onConfirm}
      />
    );

    await user.click(screen.getByRole("button", { name: /confirm delete/i }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });
});
