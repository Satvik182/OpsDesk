import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowUpDown, Eye, FilterX, PlusCircle, Search, Ticket as TicketIcon } from "lucide-react";
import { CategoryBadge } from "@/components/common/CategoryBadge";
import { PageHeader } from "@/components/common/PageHeader";
import { PaginationControls } from "@/components/common/PaginationControls";
import { PriorityBadge } from "@/components/common/PriorityBadge";
import { StatusBadge } from "@/components/common/StatusBadge";
import { EmptyState } from "@/components/feedback/EmptyState";
import { ErrorState } from "@/components/feedback/ErrorState";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  ROUTES,
  TICKET_CATEGORY_OPTIONS,
  TICKET_PRIORITY_OPTIONS,
  TICKET_STATUS_OPTIONS,
} from "@/constants";
import { useAuthContext } from "@/context/AuthContext";
import { getErrorMessage } from "@/services/api/apiError";
import type { TicketCategory, TicketPriority, TicketStatus } from "@/types/ticket";
import { formatDate, formatShortId, getUserDisplayName } from "@/utils/formatters";
import { useTicketsList } from "../hooks/useTickets";

type SortKey = "createdAt" | "title" | "priority" | "status";
type SortOrder = "asc" | "desc";

const PRIORITY_RANK: Record<TicketPriority, number> = {
  low: 1,
  medium: 2,
  high: 3,
  critical: 4,
};

const STATUS_RANK: Record<TicketStatus, number> = {
  open: 1,
  "in-progress": 2,
  resolved: 3,
};

export function TicketsPage() {
  const { user } = useAuthContext();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialSearch = searchParams.get("search") ?? "";
  const [searchInput, setSearchInput] = useState(initialSearch);
  const [debouncedSearch, setDebouncedSearch] = useState(initialSearch);
  const [sortKey, setSortKey] = useState<SortKey>("createdAt");
  const [sortOrder, setSortOrder] = useState<SortOrder>("desc");

  const page = Math.max(Number(searchParams.get("page")) || 1, 1);
  const status = (searchParams.get("status") as TicketStatus | null) || "";
  const priority = (searchParams.get("priority") as TicketPriority | null) || "";
  const category = (searchParams.get("category") as TicketCategory | null) || "";

  useEffect(() => {
    const urlSearch = searchParams.get("search") ?? "";
    setSearchInput(urlSearch);
    setDebouncedSearch(urlSearch);
  }, [searchParams]);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchInput !== debouncedSearch) {
        setDebouncedSearch(searchInput);
        const next = new URLSearchParams(searchParams);
        if (searchInput.trim()) {
          next.set("search", searchInput.trim());
        } else {
          next.delete("search");
        }
        next.set("page", "1");
        setSearchParams(next, { replace: true });
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [searchInput, debouncedSearch, searchParams, setSearchParams]);

  const ticketsQuery = useTicketsList({
    page,
    limit: 10,
    search: debouncedSearch,
    status,
    priority,
    category,
  });

  const updateFilterParam = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (!value || value === "all") {
      next.delete(key);
    } else {
      next.set(key, value);
    }
    next.set("page", "1");
    setSearchParams(next);
  };

  const clearFilters = () => {
    setSearchInput("");
    setDebouncedSearch("");
    setSearchParams({});
  };

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortOrder(key === "createdAt" ? "desc" : "asc");
    }
  };

  const sortedTickets = useMemo(() => {
    const items = [...(ticketsQuery.data?.tickets ?? [])];
    items.sort((a, b) => {
      let comparison = 0;
      if (sortKey === "createdAt") {
        comparison = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      } else if (sortKey === "title") {
        comparison = a.title.localeCompare(b.title);
      } else if (sortKey === "priority") {
        comparison = PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
      } else if (sortKey === "status") {
        comparison = STATUS_RANK[a.status] - STATUS_RANK[b.status];
      }
      return sortOrder === "asc" ? comparison : -comparison;
    });
    return items;
  }, [ticketsQuery.data?.tickets, sortKey, sortOrder]);

  const hasActiveFilters = Boolean(debouncedSearch || status || priority || category);

  const pageTitle =
    user?.role === "admin"
      ? "All Company Tickets"
      : user?.role === "agent"
        ? "Assigned Tickets"
        : "My Support Tickets";

  const pageDescription =
    user?.role === "admin"
      ? "Search, filter, triage, and assign support requests across the company."
      : user?.role === "agent"
        ? "Manage and resolve incidents currently assigned to you."
        : "Track the status and updates of your submitted IT requests.";

  return (
    <div className="space-y-6">
      <PageHeader
        title={pageTitle}
        description={pageDescription}
        actions={
          <Button asChild>
            <Link to={ROUTES.CREATE_TICKET}>
              <PlusCircle className="h-4 w-4" />
              Create Ticket
            </Link>
          </Button>
        }
      />

      <Card className="p-4">
        <div className="grid gap-3 md:grid-cols-12">
          <div className="relative md:col-span-4">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search by title or description..."
              aria-label="Search tickets"
              className="pl-9"
            />
          </div>

          <div className="md:col-span-2">
            <Select
              value={status || "all"}
              onValueChange={(value) => updateFilterParam("status", value)}
            >
              <SelectTrigger aria-label="Filter by status">
                <SelectValue placeholder="All Statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                {TICKET_STATUS_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="md:col-span-2">
            <Select
              value={priority || "all"}
              onValueChange={(value) => updateFilterParam("priority", value)}
            >
              <SelectTrigger aria-label="Filter by priority">
                <SelectValue placeholder="All Priorities" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Priorities</SelectItem>
                {TICKET_PRIORITY_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="md:col-span-2">
            <Select
              value={category || "all"}
              onValueChange={(value) => updateFilterParam("category", value)}
            >
              <SelectTrigger aria-label="Filter by category">
                <SelectValue placeholder="All Categories" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                {TICKET_CATEGORY_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center md:col-span-2">
            {hasActiveFilters ? (
              <Button type="button" variant="outline" onClick={clearFilters} className="w-full">
                <FilterX className="h-4 w-4" />
                Clear
              </Button>
            ) : null}
          </div>
        </div>
      </Card>

      {ticketsQuery.isLoading ? (
        <Card className="p-4 space-y-3">
          {Array.from({ length: 5 }).map((_, idx) => (
            <Skeleton key={idx} className="h-12 rounded-lg" />
          ))}
        </Card>
      ) : ticketsQuery.isError ? (
        <ErrorState
          title="Unable to load tickets"
          message={getErrorMessage(ticketsQuery.error)}
          onRetry={() => ticketsQuery.refetch()}
        />
      ) : sortedTickets.length === 0 ? (
        <EmptyState
          icon={TicketIcon}
          title={hasActiveFilters ? "No matching tickets" : "No tickets in this queue"}
          description={
            hasActiveFilters
              ? "Try adjusting your search query or clearing active filters."
              : "Create a new ticket to report a technical problem or request support."
          }
          action={
            hasActiveFilters ? (
              <Button type="button" variant="outline" onClick={clearFilters}>
                Clear Filters
              </Button>
            ) : (
              <Button asChild>
                <Link to={ROUTES.CREATE_TICKET}>Create Ticket</Link>
              </Button>
            )
          }
        />
      ) : (
        <Card className="overflow-hidden">
          {/* Desktop Table */}
          <div className="hidden md:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>ID</TableHead>
                  <TableHead>
                    <button
                      type="button"
                      onClick={() => toggleSort("title")}
                      className="inline-flex items-center gap-1 hover:text-foreground"
                    >
                      Title
                      <ArrowUpDown className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>
                    <button
                      type="button"
                      onClick={() => toggleSort("priority")}
                      className="inline-flex items-center gap-1 hover:text-foreground"
                    >
                      Priority
                      <ArrowUpDown className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </TableHead>
                  <TableHead>
                    <button
                      type="button"
                      onClick={() => toggleSort("status")}
                      className="inline-flex items-center gap-1 hover:text-foreground"
                    >
                      Status
                      <ArrowUpDown className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </TableHead>
                  <TableHead>Created By</TableHead>
                  <TableHead>Assigned Agent</TableHead>
                  <TableHead>
                    <button
                      type="button"
                      onClick={() => toggleSort("createdAt")}
                      className="inline-flex items-center gap-1 hover:text-foreground"
                    >
                      Created
                      <ArrowUpDown className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sortedTickets.map((ticket) => (
                  <TableRow key={ticket._id}>
                    <TableCell className="font-mono text-xs text-muted-foreground whitespace-nowrap">
                      {formatShortId(ticket._id)}
                    </TableCell>
                    <TableCell className="max-w-[260px]">
                      <Link
                        to={`/tickets/${ticket._id}`}
                        className="block truncate font-medium text-foreground hover:text-primary transition-colors"
                      >
                        {ticket.title}
                      </Link>
                    </TableCell>
                    <TableCell>
                      <CategoryBadge category={ticket.category} />
                    </TableCell>
                    <TableCell>
                      <PriorityBadge priority={ticket.priority} />
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={ticket.status} />
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground whitespace-nowrap">
                      {getUserDisplayName(ticket.createdBy)}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground whitespace-nowrap">
                      {getUserDisplayName(ticket.assignedTo)}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground tabular-nums whitespace-nowrap">
                      {formatDate(ticket.createdAt)}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button asChild variant="ghost" size="sm">
                        <Link to={`/tickets/${ticket._id}`}>
                          <Eye className="h-3.5 w-3.5" />
                          View
                        </Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {/* Mobile Card List */}
          <div className="divide-y divide-border md:hidden">
            {sortedTickets.map((ticket) => (
              <Link
                key={ticket._id}
                to={`/tickets/${ticket._id}`}
                className="block p-4 space-y-2.5 transition-colors hover:bg-muted/30"
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="font-mono text-xs text-muted-foreground">
                    {formatShortId(ticket._id)}
                  </span>
                  <StatusBadge status={ticket.status} />
                </div>
                <p className="font-medium text-foreground">{ticket.title}</p>
                <div className="flex flex-wrap items-center gap-2">
                  <CategoryBadge category={ticket.category} />
                  <PriorityBadge priority={ticket.priority} />
                </div>
                <div className="flex items-center justify-between text-xs text-muted-foreground pt-1">
                  <span>Assignee: {getUserDisplayName(ticket.assignedTo)}</span>
                  <span className="tabular-nums">{formatDate(ticket.createdAt)}</span>
                </div>
              </Link>
            ))}
          </div>

          {ticketsQuery.data?.pagination ? (
            <PaginationControls
              pagination={ticketsQuery.data.pagination}
              isFetching={ticketsQuery.isFetching}
              onPageChange={(nextPage) => {
                const next = new URLSearchParams(searchParams);
                next.set("page", String(nextPage));
                setSearchParams(next);
              }}
            />
          ) : null}
        </Card>
      )}
    </div>
  );
}
