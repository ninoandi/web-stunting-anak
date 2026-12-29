import assert from "node:assert/strict";
import test from "node:test";
import { buildActivityChartData } from "../../lib/dashboard/activity-chart";

test("builds 7, 30, and 90 day activity totals from daily database counts", () => {
  const now = new Date(2026, 11, 28, 12);
  const dailyCounts = [
    { date: "2026-10-01", count: 4 },
    { date: "2026-12-21", count: 2 },
    { date: "2026-12-27", count: 3 },
    { date: "2026-12-28", count: 5 },
    { date: "2026-12-29", count: 100 },
  ];

  const chart = buildActivityChartData(dailyCounts, now);

  assert.equal(chart["7hari"].length, 7);
  assert.equal(chart["7hari"].reduce((total, item) => total + item.value, 0), 8);
  assert.equal(chart["30hari"].length, 6);
  assert.equal(chart["30hari"].reduce((total, item) => total + item.value, 0), 10);
  assert.equal(chart["90hari"].length, 6);
  assert.equal(chart["90hari"].reduce((total, item) => total + item.value, 0), 14);
});

test("returns zero-valued chart points when the database has no activity", () => {
  const chart = buildActivityChartData([], new Date(2026, 11, 28, 12));

  assert.ok(
    Object.values(chart)
      .flat()
      .every((item) => item.value === 0),
  );
});
