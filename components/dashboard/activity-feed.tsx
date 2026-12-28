"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Activity,
  BookOpen,
  ClipboardList,
  GraduationCap,
  Stethoscope,
  Users,
  type LucideIcon,
} from "lucide-react";
import type {
  DashboardActivity,
  DashboardIconKey,
} from "@/lib/mock-data/dashboard";

const activityIcons: Record<DashboardIconKey, LucideIcon> = {
  activity: Activity,
  book: BookOpen,
  cases: ClipboardList,
  graduation: GraduationCap,
  screening: Stethoscope,
  users: Users,
};

export function ActivityFeed({
  items,
  initialLimit = 4,
}: {
  initialLimit?: number;
  items: DashboardActivity[];
}) {
  const [showAll, setShowAll] = useState(false);
  const visibleItems = showAll ? items : items.slice(0, initialLimit);

  return (
    <div>
      <ol className="space-y-4">
        {visibleItems.map((item) => {
          const Icon = activityIcons[item.icon];
          const content = (
            <>
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-muted-background text-neutral">
                <Icon aria-hidden="true" className="size-4" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold leading-5 text-foreground">
                  {item.title}
                </span>
                <span className="mt-1 block text-sm leading-5 text-muted-foreground">
                  {item.detail}
                </span>
              </span>
              <span className="shrink-0 pt-0.5 text-xs text-muted-foreground">
                {item.time}
              </span>
            </>
          );

          return (
            <li key={item.id}>
              {item.href ? (
                <Link
                  className="group flex items-start gap-3 rounded-xl transition-colors hover:bg-muted-background/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  href={item.href}
                >
                  {content}
                </Link>
              ) : (
                <div className="flex items-start gap-3">{content}</div>
              )}
            </li>
          );
        })}
      </ol>
      {items.length > initialLimit ? (
        <button
          aria-expanded={showAll}
          className="mt-5 inline-flex items-center gap-2 rounded-lg text-sm font-semibold text-primary hover:text-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          onClick={() => setShowAll((current) => !current)}
          type="button"
        >
          {showAll ? "Tampilkan lebih sedikit" : "Lihat seluruh aktivitas"}
        </button>
      ) : null}
    </div>
  );
}
