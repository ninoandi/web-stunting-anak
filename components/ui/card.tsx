import type { HTMLAttributes } from "react";

export type CardProps = HTMLAttributes<HTMLDivElement>;

export function Card({ children, className, ...props }: CardProps) {
  return (
    <div
      className={`rounded-2xl border border-border bg-card p-5 shadow-card sm:p-6 ${className ?? ""}`}
      {...props}
    >
      {children}
    </div>
  );
}
