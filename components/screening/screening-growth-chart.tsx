import { Card } from "@/components/ui/card";
import type { ScreeningRecord } from "@/types/screening";

type ScreeningGrowthChartProps = {
  metric: "weight" | "height";
  records: ScreeningRecord[];
};

const chartSettings = {
  weight: {
    color: "var(--primary)",
    label: "Berat badan",
    unit: "kg",
  },
  height: {
    color: "var(--secondary)",
    label: "Tinggi/panjang badan",
    unit: "cm",
  },
} as const;

function formatNumber(value: number) {
  return new Intl.NumberFormat("id-ID", {
    maximumFractionDigits: 1,
    minimumFractionDigits: 1,
  }).format(value);
}

function formatDate(value: string, includeYear = false) {
  return new Date(`${value}T00:00:00`).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    ...(includeYear ? { year: "numeric" } : {}),
  });
}

export function ScreeningGrowthChart({
  metric,
  records,
}: ScreeningGrowthChartProps) {
  const settings = chartSettings[metric];
  const readings = [...records].sort((first, second) =>
    first.examinationDate.localeCompare(second.examinationDate),
  );

  if (readings.length === 0) {
    return (
      <Card>
        <h3 className="font-heading text-base font-bold text-foreground">
          {settings.label}
        </h3>
        <p className="mt-2 text-sm text-muted-foreground">
          Belum ada data pengukuran.
        </p>
      </Card>
    );
  }

  const values = readings.map((record) => record[metric]);
  const minValue = Math.min(...values);
  const maxValue = Math.max(...values);
  const padding = (maxValue - minValue) * 0.18 || Math.max(maxValue * 0.08, 0.5);
  const lowerBound = Math.max(0, minValue - padding);
  const upperBound = maxValue + padding;
  const chartWidth = 640;
  const chartHeight = 250;
  const plotLeft = 52;
  const plotRight = 620;
  const plotTop = 22;
  const plotBottom = 184;
  const points = readings.map((record, index) => {
    const x =
      readings.length === 1
        ? (plotLeft + plotRight) / 2
        : plotLeft + (index / (readings.length - 1)) * (plotRight - plotLeft);
    const value = record[metric];
    const y =
      plotBottom -
      ((value - lowerBound) / (upperBound - lowerBound)) *
        (plotBottom - plotTop);

    return { record, value, x, y };
  });
  const linePoints = points.map(({ x, y }) => `${x},${y}`).join(" ");
  const labelIndexes =
    points.length <= 5
      ? new Set(points.map((_, index) => index))
      : new Set([0, Math.floor((points.length - 1) / 2), points.length - 1]);
  const gridLines = [plotTop, plotTop + 54, plotTop + 108, plotBottom];

  return (
    <Card className="min-w-0">
      <h3 className="font-heading text-base font-bold text-foreground">
        {settings.label}
      </h3>
      <p className="mt-1 text-xs text-muted-foreground">
        Catatan pengukuran aktual · {settings.unit}
      </p>
      <div className="mt-4">
        <svg
          aria-label={`Grafik ${settings.label.toLocaleLowerCase("id-ID")} berdasarkan tanggal pemeriksaan`}
          className="h-52 w-full"
          preserveAspectRatio="none"
          role="img"
          viewBox={`0 0 ${chartWidth} ${chartHeight}`}
        >
          <title>
            {settings.label} berdasarkan {readings.length} pemeriksaan
          </title>
          {gridLines.map((y) => (
            <line
              key={y}
              stroke="var(--border)"
              strokeDasharray="4 5"
              strokeWidth="1"
              x1={plotLeft}
              x2={plotRight}
              y1={y}
              y2={y}
            />
          ))}
          {points.length > 1 ? (
            <polyline
              fill="none"
              points={linePoints}
              stroke={settings.color}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="3"
            />
          ) : null}
          {points.map(({ record, value, x, y }, index) => (
            <g key={record.id}>
              <circle
                cx={x}
                cy={y}
                fill="var(--card)"
                r="5"
                stroke={settings.color}
                strokeWidth="3"
              >
                <title>
                  {formatDate(record.examinationDate, true)} ·{" "}
                  {formatNumber(value)} {settings.unit}
                </title>
              </circle>
              {labelIndexes.has(index) ? (
                <text
                  className="fill-muted-foreground"
                  fontSize="11"
                  textAnchor="middle"
                  x={x}
                  y="218"
                >
                  {formatDate(record.examinationDate)}
                </text>
              ) : null}
            </g>
          ))}
        </svg>
      </div>
      {readings.length === 1 ? (
        <p className="mt-2 rounded-lg bg-muted-background px-3 py-2 text-xs leading-5 text-muted-foreground">
          Baru ada satu catatan pengukuran. Data belum cukup untuk menunjukkan
          tren.
        </p>
      ) : null}
    </Card>
  );
}
