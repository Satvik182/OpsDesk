import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  Pencil,
  Trash2,
  UserCheck,
  User as UserIcon,
} from "lucide-react";
import { toast } from "sonner";
import { CategoryBadge } from "@/components/common/CategoryBadge";
import { PageHeader } from "@/components/common/PageHeader";
import { PriorityBadge } from "@/components/common/PriorityBadge";
import { StatusBadge } from "@/components/common/StatusBadge";
import { ConfirmDialog } from "@/components/feedback/ConfirmDialog";
import { ErrorState } from "@/components/feedback/ErrorState";
import { PageLoader } from "@/components/feedback/PageLoader";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { ROUTES, TICKET_PRIORITY_OPTIONS, TICKET_STATUS_OPTIONS } from "@/constants";
import { useAuthContext } from "@/context/AuthContext";
import { TicketComments } from "@/features/comments/components/TicketComments";
import { getErrorMessage } from "@/services/api/apiError";
import type { TicketPriority, TicketStatus } from "@/types/ticket";
import {
  formatDate,
  formatDateTime,
  formatShortId,
  getUserDisplayName,
  toDateInputValue,
} from "@/utils/formatters";
import { AssignAgentDialog } from "../components/AssignAgentDialog";
import { TicketActivityTimeline } from "../components/TicketActivityTimeline";
import { TicketForm } from "../components/TicketForm";
import {
  useDeleteTicketMutation,
  useTicketDetail,
  useUpdateTicketMutation,
  useUpdateTicketStatusMutation,
} from "../hooks/useTickets";
import type { CreateTicketFormValues } from "../schemas/ticketSchemas";

export function TicketDetailPage() {
  const { id = "" } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuthContext();

  const [assignOpen, setAssignOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const detailQuery = useTicketDetail(id);
  const statusMutation = useUpdateTicketStatusMutation(id);
  const updateMutation = useUpdateTicketMutation(id);
  const deleteMutation = useDeleteTicketMutation();

  if (detailQuery.isLoading) {
    return <PageLoader />;
  }

  if (detailQuery.isError || !detailQuery.data) {
    return (
      <div className="space-y-4">
        <Button asChild variant="outline" size="sm">
          <Link to={ROUTES.TICKETS}>
            <ArrowLeft className="h-4 w-4" />
            Back to Tickets
          </Link>
        </Button>
        <ErrorState
          title="Unable to load ticket"
          message={getErrorMessage(detailQuery.error)}
          onRetry={() => detailQuery.refetch()}
        />
      </div>
    );
  }

  const { ticket, activities } = detailQuery.data;
  const isAdmin = user?.role === "admin";
  const isAgent = user?.role === "agent";
  const isEmployee = user?.role === "employee";

  const currentAssigneeId =
    ticket.assignedTo && typeof ticket.assignedTo === "object"
      ? ticket.assignedTo._id
      : (ticket.assignedTo as string | null);

  const canUpdateStatus = isAdmin || (isAgent && currentAssigneeId === user?._id);
  const canEditDetails = isAdmin || isEmployee;

  const handleStatusChange = async (nextStatus: TicketStatus) => {
    if (nextStatus === ticket.status) return;
    try {
      await statusMutation.mutateAsync({ status: nextStatus });
      toast.success(`Ticket status updated to ${nextStatus}`);
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to update ticket status"));
    }
  };

  const handlePriorityChange = async (nextPriority: TicketPriority) => {
    if (!isAdmin || nextPriority === ticket.priority) return;
    try {
      await updateMutation.mutateAsync({ priority: nextPriority });
      toast.success(`Ticket priority updated to ${nextPriority}`);
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to update ticket priority"));
    }
  };

  const handleEditSubmit = async (values: CreateTicketFormValues) => {
    try {
      await updateMutation.mutateAsync({
        title: values.title.trim(),
        description: values.description.trim(),
        category: values.category,
        dueDate: values.dueDate ? new Date(values.dueDate).toISOString() : null,
        ...(isAdmin ? { priority: values.priority } : {}),
      });
      toast.success("Ticket updated");
      setEditOpen(false);
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to update ticket"));
    }
  };

  const handleDelete = async () => {
    try {
      await deleteMutation.mutateAsync(ticket._id);
      toast.success("Ticket deleted");
      navigate(ROUTES.TICKETS, { replace: true });
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to delete ticket"));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <Button asChild variant="ghost" size="sm" className="-ml-2 text-muted-foreground">
          <Link to={ROUTES.TICKETS}>
            <ArrowLeft className="h-4 w-4" />
            Back to Tickets
          </Link>
        </Button>
        <span className="font-mono text-xs text-muted-foreground">{formatShortId(ticket._id)}</span>
      </div>

      <PageHeader
        title={ticket.title}
        actions={
          <>
            {isAdmin ? (
              <Button type="button" variant="outline" onClick={() => setAssignOpen(true)}>
                <UserCheck className="h-4 w-4" />
                {ticket.assignedTo ? "Reassign Agent" : "Assign Agent"}
              </Button>
            ) : null}

            {canEditDetails ? (
              <Button type="button" variant="outline" onClick={() => setEditOpen(true)}>
                <Pencil className="h-4 w-4" />
                Edit Ticket
              </Button>
            ) : null}

            {isAdmin ? (
              <Button type="button" variant="destructive" onClick={() => setDeleteOpen(true)}>
                <Trash2 className="h-4 w-4" />
                Delete
              </Button>
            ) : null}
          </>
        }
      />

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={ticket.status} />
                <PriorityBadge priority={ticket.priority} />
                <CategoryBadge category={ticket.category} />
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <Separator />
              <div className="space-y-2">
                <h2 className="text-sm font-semibold text-foreground">Description</h2>
                <p className="whitespace-pre-wrap text-sm text-foreground/90 leading-relaxed max-w-[75ch]">
                  {ticket.description}
                </p>
              </div>
            </CardContent>
          </Card>

          <TicketComments ticketId={ticket._id} />
        </div>

        <aside className="space-y-6 lg:col-span-4">
          <Card>
            <CardHeader>
              <CardTitle>Ticket Controls & Metadata</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {canUpdateStatus ? (
                <div className="space-y-1.5">
                  <Label htmlFor="detail-status-select">Status</Label>
                  <Select
                    value={ticket.status}
                    onValueChange={(value) => handleStatusChange(value as TicketStatus)}
                    disabled={statusMutation.isPending}
                  >
                    <SelectTrigger id="detail-status-select" aria-label="Update ticket status">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {TICKET_STATUS_OPTIONS.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              ) : null}

              {isAdmin ? (
                <div className="space-y-1.5">
                  <Label htmlFor="detail-priority-select">Priority</Label>
                  <Select
                    value={ticket.priority}
                    onValueChange={(value) => handlePriorityChange(value as TicketPriority)}
                    disabled={updateMutation.isPending}
                  >
                    <SelectTrigger id="detail-priority-select" aria-label="Update ticket priority">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {TICKET_PRIORITY_OPTIONS.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              ) : null}

              {canUpdateStatus || isAdmin ? <Separator /> : null}

              <dl className="space-y-3 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <dt className="flex items-center gap-2 text-muted-foreground">
                    <UserIcon className="h-4 w-4" aria-hidden="true" />
                    Reporter
                  </dt>
                  <dd className="font-medium text-foreground">
                    {getUserDisplayName(ticket.createdBy)}
                  </dd>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <dt className="flex items-center gap-2 text-muted-foreground">
                    <UserCheck className="h-4 w-4" aria-hidden="true" />
                    Assigned Agent
                  </dt>
                  <dd className="font-medium text-foreground">
                    {getUserDisplayName(ticket.assignedTo)}
                  </dd>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <dt className="flex items-center gap-2 text-muted-foreground">
                    <Clock className="h-4 w-4" aria-hidden="true" />
                    Created
                  </dt>
                  <dd className="text-foreground tabular-nums">
                    {formatDateTime(ticket.createdAt)}
                  </dd>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <dt className="flex items-center gap-2 text-muted-foreground">
                    <Calendar className="h-4 w-4" aria-hidden="true" />
                    Due Date
                  </dt>
                  <dd className="text-foreground tabular-nums">{formatDate(ticket.dueDate)}</dd>
                </div>

                {ticket.resolvedAt ? (
                  <div className="flex items-center justify-between gap-2">
                    <dt className="flex items-center gap-2 text-emerald-500">
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      Resolved
                    </dt>
                    <dd className="text-foreground tabular-nums">
                      {formatDateTime(ticket.resolvedAt)}
                    </dd>
                  </div>
                ) : null}
              </dl>
            </CardContent>
          </Card>

          <TicketActivityTimeline activities={activities} />
        </aside>
      </div>

      {isAdmin ? (
        <AssignAgentDialog
          open={assignOpen}
          onOpenChange={setAssignOpen}
          ticketId={ticket._id}
          currentAssigneeId={currentAssigneeId}
        />
      ) : null}

      {canEditDetails ? (
        <Dialog open={editOpen} onOpenChange={setEditOpen}>
          <DialogContent className="sm:max-w-2xl">
            <DialogHeader>
              <DialogTitle>Edit Ticket</DialogTitle>
              <DialogDescription>
                {isAdmin
                  ? "Update ticket details, category, priority, or target due date."
                  : "Update your ticket title, description, category, or target due date."}
              </DialogDescription>
            </DialogHeader>
            <TicketForm
              defaultValues={{
                title: ticket.title,
                description: ticket.description,
                category: ticket.category,
                priority: ticket.priority,
                dueDate: toDateInputValue(ticket.dueDate),
              }}
              showPriority={isAdmin}
              submitLabel="Save Changes"
              isSubmitting={updateMutation.isPending}
              serverError={updateMutation.isError ? updateMutation.error : undefined}
              onSubmit={handleEditSubmit}
              onCancel={() => setEditOpen(false)}
            />
          </DialogContent>
        </Dialog>
      ) : null}

      {isAdmin ? (
        <ConfirmDialog
          open={deleteOpen}
          onOpenChange={setDeleteOpen}
          title="Delete Ticket"
          description="This permanently deletes the ticket along with all its comments and activity history. This action cannot be undone."
          confirmLabel="Delete Ticket"
          isLoading={deleteMutation.isPending}
          onConfirm={handleDelete}
        />
      ) : null}
    </div>
  );
}
