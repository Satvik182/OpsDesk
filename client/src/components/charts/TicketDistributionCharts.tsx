import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { BarChart3 } from "lucide-react";
import { EmptyState } from "@/components/feedback/EmptyState";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import type { TicketPriority, TicketStatus } from "@/types/ticket";

const STATUS_COLORS: Record<TicketStatus, string> = {
  open: "#38bdf8",
  "in-progress": "#f59e0b",
  resolved: "#10b981",
};

const PRIORITY_COLORS: Record<TicketPriority, string> = {
  low: "#94a3b8",
  medium: "#6366f1",
  high: "#f59e0b",
  critical: "#f43f5e",
};

function ChartTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: Array<{ name?: string; value?: number }>;
  label?: string;
}) {
  if (!active || !payload?.length) return null;
  const item = payload[0];

  return (
    <div className="rounded-lg border border-border bg-popover px-3 py-2 text-xs text-popover-foreground shadow-md">
      <p className="font-medium">{label || item.name}</p>
      <p className="mt-0.5 text-muted-foreground tabular-nums">
        Tickets: <span className="font-semibold text-foreground">{item.value ?? 0}</span>
      </p>
    </div>
  );
}

export function TicketDistributionCharts({
  ticketsByStatus,
  ticketsByPriority,
  isLoading = false,
}: {
  ticketsByStatus: Record<TicketStatus, number>;
  ticketsByPriority?: Record<TicketPriority, number>;
  isLoading?: boolean;
}) {
  if (isLoading) {
    return (
      <div className="grid gap-4 lg:grid-cols-2">
        <Skeleton className="h-80 rounded-xl" />
        <Skeleton className="h-80 rounded-xl" />
      </div>
    );
  }

  const statusData = [
    { key: "open" as const, name: "Open", value: ticketsByStatus.open || 0 },
    {
      key: "in-progress" as const,
      name: "In Progress",
      value: ticketsByStatus["in-progress"] || 0,
    },
    { key: "resolved" as const, name: "Resolved", value: ticketsByStatus.resolved || 0 },
  ];

  const totalStatusCount = statusData.reduce((acc, item) => acc + item.value, 0);

  const priorityData = ticketsByPriority
    ? [
        { key: "low" as const, name: "Low", value: ticketsByPriority.low || 0 },
        { key: "medium" as const, name: "Medium", value: ticketsByPriority.medium || 0 },
        { key: "high" as const, name: "High", value: ticketsByPriority.high || 0 },
        { key: "critical" as const, name: "Critical", value: ticketsByPriority.critical || 0 },
      ]
    : [];

  return (
    <div className={ticketsByPriority ? "grid gap-4 lg:grid-cols-2" : "grid gap-4"}>
      <Card>
        <CardHeader>
          <CardTitle>Tickets by Status</CardTitle>
          <CardDescription>
            Live breakdown across open, active, and resolved queues.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {totalStatusCount === 0 ? (
            <EmptyState
              icon={BarChart3}
              title="No ticket data yet"
              description="Status distribution will populate as soon as tickets enter this queue."
              className="py-10"
            />
          ) : (
            <div className="flex flex-col items-center gap-4 sm:flex-row">
              <div className="h-56 w-full sm:w-56 shrink-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={statusData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={52}
                      outerRadius={82}
                      paddingAngle={3}
                      stroke="none"
                    >
                      {statusData.map((entry) => (
                        <Cell key={entry.key} fill={STATUS_COLORS[entry.key]} />
                      ))}
                    </Pie>
                    <Tooltip content={<ChartTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex-1 w-full space-y-2.5">
                {statusData.map((item) => {
                  const pct =
                    totalStatusCount > 0 ? Math.round((item.value / totalStatusCount) * 100) : 0;
                  return (
                    <div
                      key={item.key}
                      className="flex items-center justify-between rounded-lg border border-border bg-muted/30 px-3 py-2 text-sm"
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: STATUS_COLORS[item.key] }}
                          aria-hidden="true"
                        />
                        <span className="font-medium">{item.name}</span>
                      </div>
                      <span className="tabular-nums text-muted-foreground">
                        <strong className="font-semibold text-foreground">{item.value}</strong> (
                        {pct}
                        %)
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {ticketsByPriority ? (
        <Card>
          <CardHeader>
            <CardTitle>Tickets by Priority</CardTitle>
            <CardDescription>Severity distribution across all support incidents.</CardDescription>
          </CardHeader>
          <CardContent>
            {totalStatusCount === 0 ? (
              <EmptyState
                icon={BarChart3}
                title="No priority metrics yet"
                description="Priority breakdown appears once incidents are reported."
                className="py-10"
              />
            ) : (
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={priorityData}
                    margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="hsl(var(--border))"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="name"
                      tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
                      axisLine={{ stroke: "hsl(var(--border))" }}
                      tickLine={false}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      content={<ChartTooltip />}
                      cursor={{ fill: "hsl(var(--muted) / 0.4)" }}
                    />
                    <Bar dataKey="value" radius={[6, 6, 0, 0]} maxBarSize={48}>
                      {priorityData.map((entry) => (
                        <Cell key={entry.key} fill={PRIORITY_COLORS[entry.key]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
