import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { TicketStatus } from "@/types/ticket";

const STATUS_CONFIG: Record<
  TicketStatus,
  { label: string; variant: "info" | "warning" | "success"; dotClass: string }
> = {
  open: {
    label: "Open",
    variant: "info",
    dotClass: "bg-sky-400",
  },
  "in-progress": {
    label: "In Progress",
    variant: "warning",
    dotClass: "bg-amber-400",
  },
  resolved: {
    label: "Resolved",
    variant: "success",
    dotClass: "bg-emerald-400",
  },
};

export function StatusBadge({ status, className }: { status: TicketStatus; className?: string }) {
  const config = STATUS_CONFIG[status] ?? STATUS_CONFIG.open;
  return (
    <Badge variant={config.variant} className={cn("font-medium", className)}>
      <span className={cn("h-1.5 w-1.5 rounded-full", config.dotClass)} aria-hidden="true" />
      {config.label}
    </Badge>
  );
}
