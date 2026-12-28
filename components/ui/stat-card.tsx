import type { LucideIcon } from "lucide-react";
import { Card } from "./card";

type StatTone = "primary" | "secondary" | "tertiary";

export type StatCardProps = {
  description?: string;
  icon?: LucideIcon;
  label: string;
  tone?: StatTone;
  value: string | number;
};

const iconToneClasses: Record<StatTone, string> = {
  primary: "bg-primary/10 text-primary",
  secondary: "bg-secondary/10 text-secondary",
  tertiary: "bg-tertiary/10 text-teal-800",
};

export function StatCard({
  description,
  icon: Icon,
  label,
  tone = "primary",
  value,
}: StatCardProps) {
  return (
    <Card>
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm font-medium text-muted-foreground">{label}</p>
          <p className="mt-2 font-heading text-2xl font-bold tracking-tight text-foreground">
            {value}
          </p>
          {description ? (
            <p className="mt-1 text-sm text-muted-foreground">{description}</p>
          ) : null}
        </div>
        {Icon ? (
          <span
            aria-hidden="true"
            className={`flex size-11 shrink-0 items-center justify-center rounded-xl ${iconToneClasses[tone]}`}
          >
            <Icon className="size-5" />
          </span>
        ) : null}
      </div>
    </Card>
  );
}
