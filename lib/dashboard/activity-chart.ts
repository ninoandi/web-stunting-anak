import type {
  ActivityChartData,
  ActivityPeriod,
} from "@/types/dashboard";

type DailyActivityCount = {
  date: string;
  count: number;
};

const activityPeriods: Record<
  ActivityPeriod,
  { bucketDays: number; buckets: number }
> = {
  "7hari": { bucketDays: 1, buckets: 7 },
  "30hari": { bucketDays: 5, buckets: 6 },
  "90hari": { bucketDays: 15, buckets: 6 },
};

function dateKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function makeLabel(date: Date, period: ActivityPeriod) {
  if (period === "7hari") {
    return new Intl.DateTimeFormat("id-ID", { weekday: "short" }).format(date);
  }

  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
  }).format(date);
}

function buildPeriod(
  dailyCounts: ReadonlyMap<string, number>,
  now: Date,
  period: ActivityPeriod,
) {
  const { bucketDays, buckets } = activityPeriods[period];
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  return Array.from({ length: buckets }, (_, index) => {
    const start = new Date(today);
    start.setDate(today.getDate() - (buckets - index) * bucketDays + 1);
    let value = 0;

    for (let offset = 0; offset < bucketDays; offset += 1) {
      const day = new Date(start);
      day.setDate(start.getDate() + offset);
      value += dailyCounts.get(dateKey(day)) ?? 0;
    }

    return { label: makeLabel(start, period), value };
  });
}

export function buildActivityChartData(
  dailyCounts: readonly DailyActivityCount[],
  now = new Date(),
): ActivityChartData {
  const countByDate = new Map<string, number>(
    dailyCounts.map(({ date, count }) => [date, count]),
  );

  return {
    "7hari": buildPeriod(countByDate, now, "7hari"),
    "30hari": buildPeriod(countByDate, now, "30hari"),
    "90hari": buildPeriod(countByDate, now, "90hari"),
  };
}

export function getActivityChartStartDate(now = new Date()) {
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  start.setDate(start.getDate() - 89);
  return start;
}
