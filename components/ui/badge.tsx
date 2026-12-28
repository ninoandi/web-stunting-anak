import type { HTMLAttributes } from "react";

type BadgeTone = "primary" | "secondary" | "success" | "neutral";

export type BadgeProps = HTMLAttributes<HTMLSpanElement> & {
  tone?: BadgeTone;
};

const toneClasses: Record<BadgeTone, string> = {
  primary: "bg-primary/10 text-primary",
  secondary: "bg-secondary/10 text-secondary",
  success: "bg-tertiary/10 text-teal-800",
  neutral: "bg-muted-background text-neutral",
};

export function Badge({
  children,
  className,
  tone = "neutral",
  ...props
}: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${toneClasses[tone]} ${className ?? ""}`}
      {...props}
    >
      {children}
    </span>
  );
}
