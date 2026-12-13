import { AlertOctagon, ArrowDown, ArrowUp, Minus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { TicketPriority } from "@/types/ticket";

const PRIORITY_CONFIG: Record<
  TicketPriority,
  {
    label: string;
    variant: "outline" | "secondary" | "warning" | "danger";
    Icon: typeof Minus;
  }
> = {
  low: {
    label: "Low",
    variant: "outline",
    Icon: ArrowDown,
  },
  medium: {
    label: "Medium",
    variant: "secondary",
    Icon: Minus,
  },
  high: {
    label: "High",
    variant: "warning",
    Icon: ArrowUp,
  },
  critical: {
    label: "Critical",
    variant: "danger",
    Icon: AlertOctagon,
  },
};

export function PriorityBadge({ priority }: { priority: TicketPriority }) {
  const config = PRIORITY_CONFIG[priority] ?? PRIORITY_CONFIG.medium;
  const Icon = config.Icon;
  return (
    <Badge variant={config.variant}>
      <Icon className="h-3 w-3" aria-hidden="true" />
      {config.label}
    </Badge>
  );
}
