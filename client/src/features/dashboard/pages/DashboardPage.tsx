import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  AlertOctagon,
  CheckCircle2,
  Clock,
  FolderOpen,
  Layers,
  PlusCircle,
  Users,
} from "lucide-react";
import { TicketDistributionCharts } from "@/components/charts/TicketDistributionCharts";
import { PageHeader } from "@/components/common/PageHeader";
import { ErrorState } from "@/components/feedback/ErrorState";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ROUTES } from "@/constants";
import { queryKeys } from "@/constants/queryKeys";
import { useAuthContext } from "@/context/AuthContext";
import { ticketService } from "@/features/tickets/services/ticketService";
import { getErrorMessage } from "@/services/api/apiError";
import type {
  AdminDashboardStats,
  AgentDashboardStats,
  EmployeeDashboardStats,
} from "@/types/dashboard";
import { RecentTicketsCard } from "../components/RecentTicketsCard";
import { StatCard } from "../components/StatCard";
import { useDashboardStats } from "../hooks/useDashboardStats";

export function DashboardPage() {
  const { user } = useAuthContext();
  const { data: stats, isLoading, isError, error, refetch } = useDashboardStats();

  const isAdmin = user?.role === "admin";
  const isAgent = user?.role === "agent";

  const criticalQuery = useQuery({
    queryKey: queryKeys.tickets.list({ priority: "critical", limit: 5, page: 1 }),
    queryFn: ({ signal }) => ticketService.getTickets({ priority: "critical", limit: 5 }, signal),
    enabled: isAdmin,
  });

  const agentOpenQuery = useQuery({
    queryKey: queryKeys.tickets.list({ status: "open", limit: 5, page: 1 }),
    queryFn: ({ signal }) => ticketService.getTickets({ status: "open", limit: 5 }, signal),
    enabled: isAgent,
  });

  if (!user) return null;

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-12 w-72" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {Array.from({ length: isAdmin ? 5 : 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-80 rounded-xl" />
      </div>
    );
  }

  if (isError || !stats) {
    return (
      <ErrorState
        title="Failed to load dashboard metrics"
        message={getErrorMessage(error)}
        onRetry={() => refetch()}
      />
    );
  }

  if (isAdmin) {
    const adminStats = stats as AdminDashboardStats;
    return (
      <div className="space-y-6">
        <PageHeader
          title="Support Operations Overview"
          description="Monitor company-wide incident volume, priority distribution, and triage queues."
          actions={
            <>
              <Button asChild variant="outline">
                <Link to={ROUTES.USERS}>
                  <Users className="h-4 w-4" />
                  Manage Users
                </Link>
              </Button>
              <Button asChild>
                <Link to={ROUTES.CREATE_TICKET}>
                  <PlusCircle className="h-4 w-4" />
                  Create Ticket
                </Link>
              </Button>
            </>
          }
        />

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <StatCard label="Total Tickets" value={adminStats.totalTickets} icon={Layers} />
          <StatCard label="Open" value={adminStats.openTickets} icon={FolderOpen} accent="info" />
          <StatCard
            label="In Progress"
            value={adminStats.inProgressTickets}
            icon={Clock}
            accent="warning"
          />
          <StatCard
            label="Resolved"
            value={adminStats.resolvedTickets}
            icon={CheckCircle2}
            accent="success"
          />
          <StatCard
            label="Critical"
            value={adminStats.criticalTickets}
            icon={AlertOctagon}
            accent="danger"
          />
        </div>

        <TicketDistributionCharts
          ticketsByStatus={adminStats.ticketsByStatus}
          ticketsByPriority={adminStats.ticketsByPriority}
        />

        <div className="grid gap-6 xl:grid-cols-2">
          <RecentTicketsCard
            title="Recent Tickets"
            description="Latest incidents submitted across the organization."
            tickets={adminStats.recentTickets}
          />
          <RecentTicketsCard
            title="Critical Incidents"
            description="Highest-severity tickets requiring immediate attention."
            tickets={criticalQuery.data?.tickets ?? []}
            emptyTitle="No critical incidents"
            emptyDescription="There are currently no tickets marked with critical priority."
            viewAllTo={`${ROUTES.TICKETS}?priority=critical`}
          />
        </div>
      </div>
    );
  }

  if (isAgent) {
    const agentStats = stats as AgentDashboardStats;
    return (
      <div className="space-y-6">
        <PageHeader
          title="Agent Workload"
          description="Track tickets assigned to you and resolve open incidents."
          actions={
            <Button asChild>
              <Link to={ROUTES.TICKETS}>
                <FolderOpen className="h-4 w-4" />
                Open Assigned Queue
              </Link>
            </Button>
          }
        />

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Assigned Tickets" value={agentStats.assignedTickets} icon={Layers} />
          <StatCard label="Open" value={agentStats.openTickets} icon={FolderOpen} accent="info" />
          <StatCard
            label="In Progress"
            value={agentStats.inProgressTickets}
            icon={Clock}
            accent="warning"
          />
          <StatCard
            label="Resolved"
            value={agentStats.resolvedTickets}
            icon={CheckCircle2}
            accent="success"
          />
        </div>

        <TicketDistributionCharts
          ticketsByStatus={{
            open: agentStats.openTickets,
            "in-progress": agentStats.inProgressTickets,
            resolved: agentStats.resolvedTickets,
          }}
        />

        <div className="grid gap-6 xl:grid-cols-2">
          <RecentTicketsCard
            title="My Recent Assigned Tickets"
            description="Most recently updated tickets in your queue."
            tickets={agentStats.recentTickets}
            emptyTitle="No assigned tickets"
            emptyDescription="Tickets assigned to you by an administrator will appear here."
          />
          <RecentTicketsCard
            title="Open Tickets Awaiting Action"
            description="Assigned tickets that have not yet moved to in-progress."
            tickets={agentOpenQuery.data?.tickets ?? []}
            emptyTitle="All caught up"
            emptyDescription="You have no open tickets waiting to be started."
            viewAllTo={`${ROUTES.TICKETS}?status=open`}
          />
        </div>
      </div>
    );
  }

  const empStats = stats as EmployeeDashboardStats;
  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome, ${user.name}`}
        description="Submit IT support requests and follow real-time progress on your tickets."
        actions={
          <Button asChild>
            <Link to={ROUTES.CREATE_TICKET}>
              <PlusCircle className="h-4 w-4" />
              Create New Ticket
            </Link>
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="My Total Tickets" value={empStats.totalTickets} icon={Layers} />
        <StatCard label="Open" value={empStats.openTickets} icon={FolderOpen} accent="info" />
        <StatCard
          label="In Progress"
          value={empStats.inProgressTickets}
          icon={Clock}
          accent="warning"
        />
        <StatCard
          label="Resolved"
          value={empStats.resolvedTickets}
          icon={CheckCircle2}
          accent="success"
        />
      </div>

      <TicketDistributionCharts
        ticketsByStatus={{
          open: empStats.openTickets,
          "in-progress": empStats.inProgressTickets,
          resolved: empStats.resolvedTickets,
        }}
      />

      <RecentTicketsCard
        title="My Recent Tickets"
        description="Your latest submitted IT support requests."
        tickets={empStats.recentTickets}
        emptyTitle="No tickets submitted yet"
        emptyDescription="Need IT help? Create your first support ticket to get started."
      />
    </div>
  );
}
