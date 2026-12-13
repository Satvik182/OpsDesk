import { Check, Circle } from "lucide-react";
import { cn } from "@/lib/utils";

interface PasswordRule {
  label: string;
  met: boolean;
}

export function PasswordStrengthIndicator({ password }: { password: string }) {
  const rules: PasswordRule[] = [
    { label: "At least 8 characters", met: password.length >= 8 },
    { label: "Contains a letter", met: /[A-Za-z]/.test(password) },
    { label: "Contains a number", met: /\d/.test(password) },
  ];

  const metCount = rules.filter((r) => r.met).length;
  const hasBonus = /[^A-Za-z0-9]/.test(password) && password.length >= 10;
  const score = metCount === 3 && hasBonus ? 4 : metCount;

  const strengthLabel =
    password.length === 0
      ? "Enter a password"
      : score <= 1
        ? "Weak"
        : score === 2
          ? "Fair"
          : score === 3
            ? "Good"
            : "Strong";

  const barColors = ["bg-muted", "bg-rose-500", "bg-amber-500", "bg-sky-500", "bg-emerald-500"];

  return (
    <div className="space-y-2 rounded-lg border border-border bg-muted/40 p-3">
      <div className="flex items-center justify-between text-xs">
        <span className="text-muted-foreground">Password strength</span>
        <span
          className={cn(
            "font-medium",
            score <= 1 && password.length > 0 && "text-rose-500",
            score === 2 && "text-amber-500",
            score === 3 && "text-sky-500",
            score === 4 && "text-emerald-500"
          )}
        >
          {strengthLabel}
        </span>
      </div>
      <div className="grid grid-cols-4 gap-1.5" aria-hidden="true">
        {[1, 2, 3, 4].map((step) => (
          <div
            key={step}
            className={cn(
              "h-1.5 rounded-full transition-colors",
              password.length > 0 && score >= step ? barColors[score] : "bg-border"
            )}
          />
        ))}
      </div>
      <ul className="space-y-1 pt-0.5 text-xs">
        {rules.map((rule) => (
          <li
            key={rule.label}
            className={cn(
              "flex items-center gap-1.5",
              rule.met ? "text-emerald-600 dark:text-emerald-400" : "text-muted-foreground"
            )}
          >
            {rule.met ? (
              <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            ) : (
              <Circle className="h-3 w-3 shrink-0" aria-hidden="true" />
            )}
            <span>{rule.label}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
