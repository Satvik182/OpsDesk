import { Link } from "react-router-dom";
import { ArrowRight, Ticket as TicketIcon } from "lucide-react";
import { CategoryBadge } from "@/components/common/CategoryBadge";
import { PriorityBadge } from "@/components/common/PriorityBadge";
import { StatusBadge } from "@/components/common/StatusBadge";
import { EmptyState } from "@/components/feedback/EmptyState";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ROUTES } from "@/constants";
import type { Ticket } from "@/types/ticket";
import { formatRelativeTime, formatShortId, getUserDisplayName } from "@/utils/formatters";

export function RecentTicketsCard({
  title,
  description,
  tickets,
  emptyTitle = "No tickets found",
  emptyDescription = "Tickets matching this view will appear here.",
  viewAllTo = ROUTES.TICKETS,
}: {
  title: string;
  description: string;
  tickets: Ticket[];
  emptyTitle?: string;
  emptyDescription?: string;
  viewAllTo?: string;
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-4 space-y-0">
        <div>
          <CardTitle>{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </div>
        <Button asChild variant="ghost" size="sm">
          <Link to={viewAllTo}>
            View all
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </Button>
      </CardHeader>
      <CardContent>
        {tickets.length === 0 ? (
          <EmptyState
            icon={TicketIcon}
            title={emptyTitle}
            description={emptyDescription}
            className="py-8"
          />
        ) : (
          <div className="divide-y divide-border rounded-lg border border-border">
            {tickets.map((ticket) => (
              <Link
                key={ticket._id}
                to={`/tickets/${ticket._id}`}
                className="flex flex-col gap-2 px-4 py-3 transition-colors hover:bg-muted/40 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs text-muted-foreground">
                      {formatShortId(ticket._id)}
                    </span>
                    <span className="truncate text-sm font-medium text-foreground">
                      {ticket.title}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    <span>By {getUserDisplayName(ticket.createdBy)}</span>
                    <span aria-hidden="true">•</span>
                    <span>Assignee: {getUserDisplayName(ticket.assignedTo)}</span>
                    <span aria-hidden="true">•</span>
                    <span>{formatRelativeTime(ticket.createdAt)}</span>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <CategoryBadge category={ticket.category} />
                  <PriorityBadge priority={ticket.priority} />
                  <StatusBadge status={ticket.status} />
                </div>
              </Link>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
