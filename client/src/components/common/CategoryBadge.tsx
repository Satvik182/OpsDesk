import { Badge } from "@/components/ui/badge";
import type { TicketCategory } from "@/types/ticket";

const CATEGORY_LABELS: Record<TicketCategory, string> = {
  hardware: "Hardware",
  software: "Software",
  network: "Network",
  access: "Access",
  infrastructure: "Infrastructure",
  other: "Other",
};

export function CategoryBadge({ category }: { category: TicketCategory }) {
  return (
    <Badge variant="outline" className="font-normal">
      {CATEGORY_LABELS[category] ?? category}
    </Badge>
  );
}
