import { Badge } from "@/components/ui/badge";
import type { UserRole } from "@/types/user";

const ROLE_CONFIG: Record<UserRole, { label: string; variant: "default" | "info" | "secondary" }> =
  {
    admin: { label: "Admin", variant: "default" },
    agent: { label: "Agent", variant: "info" },
    employee: { label: "Employee", variant: "secondary" },
  };

export function RoleBadge({ role }: { role: UserRole }) {
  const config = ROLE_CONFIG[role] ?? ROLE_CONFIG.employee;
  return <Badge variant={config.variant}>{config.label}</Badge>;
}
