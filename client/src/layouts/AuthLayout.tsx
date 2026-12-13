import { ShieldCheck, Moon, Sun, Ticket, Activity, Users } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { useTheme } from "@/context/ThemeContext";

const HIGHLIGHTS = [
  {
    icon: Ticket,
    title: "Structured Incident Intake",
    description: "Route hardware, software, network, and access requests with clear priority SLAs.",
  },
  {
    icon: Activity,
    title: "Full Audit Traceability",
    description:
      "Every assignment, status transition, and resolution timestamp is tracked automatically.",
  },
  {
    icon: Users,
    title: "Role-Scoped Operations",
    description: "Dedicated workflows for employees, support agents, and IT administrators.",
  },
];

export function AuthLayout({ children }: { children: ReactNode }) {
  const { theme, toggleTheme } = useTheme();

  return (
    <div className="min-h-screen bg-background text-foreground grid lg:grid-cols-12">
      <aside className="hidden lg:flex lg:col-span-5 flex-col justify-between border-r border-border bg-surface p-10">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </div>
          <span className="text-lg font-semibold tracking-tight">OpsDesk</span>
        </div>

        <div className="space-y-8">
          <div className="space-y-3">
            <h1 className="text-3xl font-semibold tracking-tight leading-tight">
              Internal IT support, built for operational clarity.
            </h1>
            <p className="text-sm text-muted-foreground leading-relaxed max-w-md">
              Report technical incidents, coordinate agent triage, and monitor resolution metrics
              from one centralized workspace.
            </p>
          </div>

          <div className="space-y-5">
            {HIGHLIGHTS.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="flex items-start gap-3.5">
                  <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-border bg-muted/60 text-primary">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div>
                    <h2 className="text-sm font-medium text-foreground">{item.title}</h2>
                    <p className="mt-0.5 text-xs text-muted-foreground leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <p className="text-xs text-muted-foreground">OpsDesk IT Service Management Platform</p>
      </aside>

      <main className="lg:col-span-7 flex flex-col">
        <header className="flex items-center justify-between px-6 py-4">
          <div className="flex items-center gap-2 lg:hidden">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            </div>
            <span className="text-base font-semibold tracking-tight">OpsDesk</span>
          </div>
          <div className="ml-auto">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
            >
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </Button>
          </div>
        </header>

        <div className="flex flex-1 items-center justify-center px-6 py-8">
          <div className="w-full max-w-md">{children}</div>
        </div>
      </main>
    </div>
  );
}
