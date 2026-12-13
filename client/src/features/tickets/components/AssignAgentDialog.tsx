import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Check, Search, UserCheck, Users } from "lucide-react";
import { toast } from "sonner";
import { EmptyState } from "@/components/feedback/EmptyState";
import { ErrorState } from "@/components/feedback/ErrorState";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { queryKeys } from "@/constants/queryKeys";
import { userService } from "@/features/users/services/userService";
import { cn } from "@/lib/utils";
import { getErrorMessage } from "@/services/api/apiError";
import { getInitials } from "@/utils/formatters";
import { useAssignTicketMutation } from "../hooks/useTickets";

export function AssignAgentDialog({
  open,
  onOpenChange,
  ticketId,
  currentAssigneeId,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  ticketId: string;
  currentAssigneeId?: string | null;
}) {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedAgentId, setSelectedAgentId] = useState<string>(currentAssigneeId ?? "");

  useEffect(() => {
    if (open) {
      setSelectedAgentId(currentAssigneeId ?? "");
      setSearchTerm("");
    }
  }, [open, currentAssigneeId]);

  const agentsQuery = useQuery({
    queryKey: queryKeys.users.activeAgents,
    queryFn: ({ signal }) =>
      userService.getUsers({ role: "agent", isActive: "true", limit: 100 }, signal),
    enabled: open,
  });

  const assignMutation = useAssignTicketMutation(ticketId);

  const filteredAgents = useMemo(() => {
    const agents = agentsQuery.data?.users ?? [];
    const term = searchTerm.trim().toLowerCase();
    if (!term) return agents;
    return agents.filter(
      (agent) => agent.name.toLowerCase().includes(term) || agent.email.toLowerCase().includes(term)
    );
  }, [agentsQuery.data?.users, searchTerm]);

  const handleAssign = async () => {
    if (!selectedAgentId) return;
    try {
      await assignMutation.mutateAsync({ assignedTo: selectedAgentId });
      toast.success("Ticket assigned successfully");
      onOpenChange(false);
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to assign ticket"));
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Assign Support Agent</DialogTitle>
          <DialogDescription>
            Select an active IT support agent to take ownership of this ticket.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search active agents by name or email..."
              aria-label="Search agents"
              className="pl-9"
            />
          </div>

          {agentsQuery.isLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 3 }).map((_, idx) => (
                <Skeleton key={idx} className="h-14 rounded-lg" />
              ))}
            </div>
          ) : agentsQuery.isError ? (
            <ErrorState
              message={getErrorMessage(agentsQuery.error)}
              onRetry={() => agentsQuery.refetch()}
              className="py-6"
            />
          ) : filteredAgents.length === 0 ? (
            <EmptyState
              icon={Users}
              title="No active agents available"
              description={
                searchTerm
                  ? "No active agents match your search query."
                  : "Activate or create an agent account in User Management before assigning tickets."
              }
              className="py-8"
            />
          ) : (
            <div
              role="radiogroup"
              aria-label="Active support agents"
              className="max-h-64 space-y-1.5 overflow-y-auto pr-1"
            >
              {filteredAgents.map((agent) => {
                const isSelected = selectedAgentId === agent._id;
                const isCurrent = currentAssigneeId === agent._id;

                return (
                  <button
                    key={agent._id}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => setSelectedAgentId(agent._id)}
                    className={cn(
                      "flex w-full items-center justify-between gap-3 rounded-lg border px-3 py-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      isSelected
                        ? "border-primary bg-primary/10"
                        : "border-border bg-surface hover:bg-accent"
                    )}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/15 text-xs font-semibold text-primary">
                        {getInitials(agent.name)}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-foreground">
                          {agent.name}
                          {isCurrent ? (
                            <span className="ml-2 text-xs text-muted-foreground">(Current)</span>
                          ) : null}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">{agent.email}</p>
                      </div>
                    </div>
                    {isSelected ? (
                      <Check className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                    ) : null}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={assignMutation.isPending}
          >
            Cancel
          </Button>
          <Button
            type="button"
            disabled={!selectedAgentId || selectedAgentId === currentAssigneeId}
            isLoading={assignMutation.isPending}
            onClick={handleAssign}
          >
            <UserCheck className="h-4 w-4" />
            Confirm Assignment
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
