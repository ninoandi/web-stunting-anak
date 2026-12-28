import Link from "next/link";
import type { ReactNode } from "react";
import {
  Activity,
  ArrowRight,
  BookOpen,
  ClipboardList,
  GraduationCap,
  Stethoscope,
  Users,
  type LucideIcon,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { StatCard } from "@/components/ui/stat-card";
import type {
  DashboardContent,
  DashboardIconKey,
  DashboardStatistic,
} from "@/lib/mock-data/dashboard";

const statIcons: Record<DashboardIconKey, LucideIcon> = {
  activity: Activity,
  book: BookOpen,
  cases: ClipboardList,
  graduation: GraduationCap,
  screening: Stethoscope,
  users: Users,
};

export function StatGrid({ stats }: { stats: DashboardStatistic[] }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
      {stats.map((stat) => (
        <StatCard
          description={stat.description}
          icon={statIcons[stat.icon]}
          key={stat.label}
          label={stat.label}
          tone={stat.tone}
          value={stat.value}
        />
      ))}
    </div>
  );
}

export function DashboardActionLink({
  children,
  href,
}: {
  children: ReactNode;
  href: string;
}) {
  return (
    <Link
      className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      href={href}
    >
      {children}
    </Link>
  );
}

export function SectionHeading({
  actionLabel,
  description,
  href,
  title,
}: {
  actionLabel?: string;
  description?: string;
  href?: string;
  title: string;
}) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 className="font-heading text-lg font-semibold text-foreground">
          {title}
        </h2>
        {description ? (
          <p className="mt-1 text-sm leading-5 text-muted-foreground">
            {description}
          </p>
        ) : null}
      </div>
      {href && actionLabel ? (
        <Link
          className="inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-primary transition-colors hover:text-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          href={href}
        >
          {actionLabel}
          <ArrowRight aria-hidden="true" className="size-4" />
        </Link>
      ) : null}
    </div>
  );
}

export function ContentLinkCard({ item }: { item: DashboardContent }) {
  const Icon = item.kind === "Materi" ? BookOpen : ClipboardList;

  return (
    <Link
      className="group block rounded-xl border border-border p-4 transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      href={item.href}
    >
      <div className="flex items-start justify-between gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <Icon aria-hidden="true" className="size-5" />
        </span>
        <Badge tone={item.kind === "Materi" ? "primary" : "secondary"}>
          {item.category}
        </Badge>
      </div>
      <h3 className="mt-4 font-heading text-sm font-semibold leading-5 text-foreground group-hover:text-primary">
        {item.title}
      </h3>
      <p className="mt-2 line-clamp-2 text-sm leading-5 text-muted-foreground">
        {item.description}
      </p>
      <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-neutral">
        <Icon aria-hidden="true" className="size-3.5" />
        {item.duration}
      </span>
    </Link>
  );
}

export function DiscussionList({
  href,
  items,
}: {
  href: string;
  items: {
    author: string;
    id: string;
    replies: number;
    time: string;
    title: string;
  }[];
}) {
  return (
    <div className="divide-y divide-border">
      {items.map((item) => (
        <Link
          className="group flex items-start justify-between gap-4 py-4 first:pt-0 last:pb-0"
          href={href}
          key={item.id}
        >
          <span className="min-w-0">
            <span className="block font-medium leading-5 text-foreground group-hover:text-primary">
              {item.title}
            </span>
            <span className="mt-1 block text-xs text-muted-foreground">
              {item.author} · {item.time}
            </span>
          </span>
          <span className="shrink-0 rounded-full bg-muted-background px-2.5 py-1 text-xs font-medium text-neutral">
            {item.replies} balasan
          </span>
        </Link>
      ))}
    </div>
  );
}

export function MetricRow({
  description,
  label,
  value,
}: {
  description?: string;
  label: string;
  value: number | string;
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0">
      <div>
        <p className="text-sm font-medium text-foreground">{label}</p>
        {description ? (
          <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>
        ) : null}
      </div>
      <p className="font-heading text-lg font-bold text-foreground">{value}</p>
    </div>
  );
}

export function ProgressBar({
  label,
  percent,
}: {
  label: string;
  percent: number;
}) {
  return (
    <div>
      <div className="mb-2 flex items-center justify-between gap-3 text-sm">
        <span className="font-medium text-foreground">{label}</span>
        <span className="font-semibold text-primary">{percent}%</span>
      </div>
      <div
        aria-label={`${label}: ${percent}%`}
        aria-valuemax={100}
        aria-valuemin={0}
        aria-valuenow={percent}
        className="h-2.5 overflow-hidden rounded-full bg-muted-background"
        role="progressbar"
      >
        <div
          className="h-full rounded-full bg-primary transition-[width]"
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}

