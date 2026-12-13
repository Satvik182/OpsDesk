import { History } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { TicketActivity } from "@/types/ticket";
import { formatDateTime } from "@/utils/formatters";

export function TicketActivityTimeline({ activities }: { activities: TicketActivity[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Activity History</CardTitle>
        <CardDescription>Read-only audit log of ticket lifecycle events.</CardDescription>
      </CardHeader>
      <CardContent>
        {activities.length === 0 ? (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <History className="h-4 w-4" aria-hidden="true" />
            <span>No activity recorded yet.</span>
          </div>
        ) : (
          <ol className="relative space-y-4 border-l border-border pl-5">
            {activities.map((activity) => (
              <li key={activity._id} className="relative space-y-0.5">
                <span
                  className="absolute -left-[25px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-card bg-primary"
                  aria-hidden="true"
                />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-medium text-foreground">{activity.action}</p>
                  <time
                    dateTime={activity.createdAt}
                    className="text-xs text-muted-foreground tabular-nums"
                  >
                    {formatDateTime(activity.createdAt)}
                  </time>
                </div>
                <p className="text-xs text-muted-foreground">
                  By {activity.performedBy?.name ?? "System"}
                  {activity.performedBy?.role ? ` (${activity.performedBy.role})` : ""}
                </p>
                {activity.oldValue || activity.newValue ? (
                  <p className="text-xs text-muted-foreground pt-0.5">
                    {activity.oldValue ? (
                      <span className="line-through opacity-75">{activity.oldValue}</span>
                    ) : null}
                    {activity.oldValue && activity.newValue ? " → " : null}
                    {activity.newValue ? (
                      <span className="font-medium text-foreground">{activity.newValue}</span>
                    ) : null}
                  </p>
                ) : null}
              </li>
            ))}
          </ol>
        )}
      </CardContent>
    </Card>
  );
}
