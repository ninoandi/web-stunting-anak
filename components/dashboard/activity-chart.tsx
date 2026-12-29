"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { ActivityChartData, ActivityPeriod } from "@/types/dashboard";

const activityPeriods: { id: ActivityPeriod; label: string }[] = [
  { id: "7hari", label: "7 hari" },
  { id: "30hari", label: "30 hari" },
  { id: "90hari", label: "90 hari" },
];

export function ActivityChart({
  chartActivity,
}: {
  chartActivity: ActivityChartData;
}) {
  const [period, setPeriod] = useState<ActivityPeriod>("7hari");
  const entries = chartActivity[period];
  const maxValue = Math.max(1, ...entries.map((entry) => entry.value));
  const points = entries.map((entry, index) => {
    const x = 26 + (index * 568) / (entries.length - 1);
    const y = 185 - (entry.value / maxValue) * 145;

    return { ...entry, x, y };
  });
  const pointsAttribute = points
    .map((point) => `${point.x},${point.y}`)
    .join(" ");
  const totalActivity = entries.reduce((total, entry) => total + entry.value, 0);

  return (
    <div>
      <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-sm font-medium text-muted-foreground">
            Total aktivitas
          </p>
          <p className="mt-1 font-heading text-2xl font-bold text-foreground">
            {new Intl.NumberFormat("id-ID").format(totalActivity)}
          </p>
        </div>
        <div
          aria-label="Filter periode aktivitas"
          className="flex flex-wrap gap-1 rounded-xl bg-muted-background p-1"
          role="group"
        >
          {activityPeriods.map((option) => (
            <Button
              aria-pressed={period === option.id}
              className={
                period === option.id
                  ? "bg-card text-primary shadow-sm hover:bg-card"
                  : "text-muted-foreground"
              }
              key={option.id}
              onClick={() => setPeriod(option.id)}
              size="sm"
              variant="ghost"
            >
              {option.label}
            </Button>
          ))}
        </div>
      </div>

      <div className="overflow-hidden">
        <svg
          aria-label={`Grafik aktivitas selama ${activityPeriods.find((option) => option.id === period)?.label}`}
          className="h-52 w-full overflow-visible"
          preserveAspectRatio="none"
          role="img"
          viewBox="0 0 620 205"
        >
          {[40, 85, 130, 185].map((y) => (
            <line
              key={y}
              stroke="var(--border)"
              strokeDasharray="4 5"
              strokeWidth="1"
              x1="20"
              x2="600"
              y1={y}
              y2={y}
            />
          ))}
          <polygon
            fill="var(--primary)"
            fillOpacity="0.08"
            points={`26,185 ${pointsAttribute} 594,185`}
          />
          <polyline
            fill="none"
            points={pointsAttribute}
            stroke="var(--primary)"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="3"
          />
          {points.map((point) => (
            <circle
              cx={point.x}
              cy={point.y}
              fill="var(--card)"
              key={point.label}
              r="4.5"
              stroke="var(--primary)"
              strokeWidth="3"
            />
          ))}
        </svg>
        <div
          aria-hidden="true"
          className="mt-1 flex justify-between gap-1 text-[10px] text-muted-foreground sm:text-xs"
        >
          {entries.map((entry) => (
            <span className="text-center" key={entry.label}>
              {entry.label}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
