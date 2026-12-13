import type { LucideIcon } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export function StatCard({
  label,
  value,
  icon: Icon,
  accent = "default",
  helper,
}: {
  label: string;
  value: number;
  icon: LucideIcon;
  accent?: "default" | "info" | "warning" | "success" | "danger";
  helper?: string;
}) {
  const iconColors = {
    default: "bg-primary/12 text-primary",
    info: "bg-sky-500/12 text-sky-500",
    warning: "bg-amber-500/12 text-amber-500",
    success: "bg-emerald-500/12 text-emerald-500",
    danger: "bg-rose-500/12 text-rose-500",
  };

  return (
    <Card className="transition-colors hover:border-border/80">
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              {label}
            </p>
            <p className="text-2xl font-semibold tracking-tight tabular-nums text-foreground">
              {value}
            </p>
            {helper ? <p className="text-xs text-muted-foreground">{helper}</p> : null}
          </div>
          <div
            className={cn(
              "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg",
              iconColors[accent]
            )}
          >
            <Icon className="h-4 w-4" aria-hidden="true" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
