"use client";

import { useState, useMemo } from "react";
import type { FitRecord } from "@/utils/fit/types";
import { downsample } from "@/utils/fit/fitFormat";

interface FitChartsProps {
  records: FitRecord[];
}

type ChartType =
  | "elevation"
  | "heartRate"
  | "speed"
  | "cadence"
  | "power"
  | "temperature";

interface ChartDef {
  key: ChartType;
  label: string;
  unit: string;
  color: string;
  extract: (r: FitRecord) => number | undefined;
  format: (v: number) => string;
}

const CHART_DEFS: ChartDef[] = [
  {
    key: "elevation",
    label: "Elevation",
    unit: "m",
    color: "#10B981",
    extract: (r) => r.altitude,
    format: (v) => `${Math.round(v)} m`,
  },
  {
    key: "heartRate",
    label: "Heart Rate",
    unit: "bpm",
    color: "#EF4444",
    extract: (r) => r.heartRate,
    format: (v) => `${Math.round(v)} bpm`,
  },
  {
    key: "speed",
    label: "Speed",
    unit: "km/h",
    color: "#3B82F6",
    extract: (r) => (r.speed !== undefined ? r.speed * 3.6 : undefined),
    format: (v) => `${v.toFixed(1)} km/h`,
  },
  {
    key: "cadence",
    label: "Cadence",
    unit: "rpm",
    color: "#F59E0B",
    extract: (r) => r.cadence,
    format: (v) => `${Math.round(v)} rpm`,
  },
  {
    key: "power",
    label: "Power",
    unit: "W",
    color: "#8B5CF6",
    extract: (r) => r.power,
    format: (v) => `${Math.round(v)} W`,
  },
  {
    key: "temperature",
    label: "Temperature",
    unit: "°C",
    color: "#F97316",
    extract: (r) => r.temperature,
    format: (v) => `${v.toFixed(1)} °C`,
  },
];

const MAX_CHART_POINTS = 500;

function MiniChart({ def, records }: { def: ChartDef; records: FitRecord[] }) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const points = useMemo(() => {
    const raw = records
      .map((r, i) => ({ idx: i, val: def.extract(r) }))
      .filter((p) => p.val !== undefined && p.val !== null) as {
      idx: number;
      val: number;
    }[];
    if (raw.length < 2) return null;
    return downsample(raw, MAX_CHART_POINTS);
  }, [records, def]);

  if (!points || points.length < 2) return null;

  const values = points.map((p) => p.val);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;

  const width = 800;
  const height = 200;
  const padding = { top: 20, right: 20, bottom: 30, left: 50 };
  const chartW = width - padding.left - padding.right;
  const chartH = height - padding.top - padding.bottom;

  const xScale = (i: number) =>
    padding.left + (i / (points.length - 1)) * chartW;
  const yScale = (v: number) =>
    padding.top + chartH - ((v - min) / range) * chartH;

  const pathD = points
    .map(
      (p, i) =>
        `${i === 0 ? "M" : "L"} ${xScale(i).toFixed(1)} ${yScale(p.val).toFixed(1)}`,
    )
    .join(" ");

  const areaD =
    pathD +
    ` L ${xScale(points.length - 1).toFixed(1)} ${padding.top + chartH} L ${xScale(0).toFixed(1)} ${padding.top + chartH} Z`;

  return (
    <div className="bg-surface-container-lowest border border-outline-variant/20 rounded-xl p-4">
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-sm font-semibold text-on-surface">{def.label}</h3>
        <span className="text-xs text-on-surface-variant">
          {def.format(min)} – {def.format(max)}
        </span>
      </div>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto"
        style={{ maxHeight: "220px" }}
        onMouseLeave={() => setHoverIdx(null)}
      >
        {/* Grid lines */}
        {[0, 0.25, 0.5, 0.75, 1].map((t) => {
          const y = padding.top + chartH * t;
          const val = max - range * t;
          return (
            <g key={t}>
              <line
                x1={padding.left}
                y1={y}
                x2={width - padding.right}
                y2={y}
                stroke="currentColor"
                strokeWidth="0.5"
                className="text-on-surface-variant/20"
              />
              <text
                x={padding.left - 8}
                y={y + 4}
                textAnchor="end"
                fontSize="10"
                className="fill-on-surface-variant/60"
              >
                {def.format(val).replace(/\s+\w+$/, "")}
              </text>
            </g>
          );
        })}

        {/* Area */}
        <path d={areaD} fill={def.color} opacity="0.1" />

        {/* Line */}
        <path
          d={pathD}
          fill="none"
          stroke={def.color}
          strokeWidth="1.5"
          vectorEffect="non-scaling-stroke"
        />

        {/* Hover indicator */}
        {hoverIdx !== null && hoverIdx < points.length && (
          <g>
            <line
              x1={xScale(hoverIdx)}
              y1={padding.top}
              x2={xScale(hoverIdx)}
              y2={padding.top + chartH}
              stroke="currentColor"
              strokeWidth="0.5"
              strokeDasharray="3,3"
              className="text-on-surface-variant/40"
            />
            <circle
              cx={xScale(hoverIdx)}
              cy={yScale(points[hoverIdx].val)}
              r="3"
              fill={def.color}
            />
          </g>
        )}

        {/* Hover capture rect */}
        <rect
          x={padding.left}
          y={padding.top}
          width={chartW}
          height={chartH}
          fill="transparent"
          onMouseMove={(e) => {
            const rect = (e.target as SVGRectElement).getBoundingClientRect();
            const x = e.clientX - rect.left;
            const ratio = x / rect.width;
            const idx = Math.round(ratio * (points.length - 1));
            setHoverIdx(Math.max(0, Math.min(points.length - 1, idx)));
          }}
        />
      </svg>
      {hoverIdx !== null && hoverIdx < points.length && (
        <p className="text-xs text-on-surface-variant mt-1">
          Point {points[hoverIdx].idx + 1}: {def.format(points[hoverIdx].val)}
        </p>
      )}
    </div>
  );
}

export default function FitCharts({ records }: FitChartsProps) {
  const availableCharts = useMemo(
    () =>
      CHART_DEFS.filter((def) =>
        records.some((r) => def.extract(r) !== undefined),
      ),
    [records],
  );

  if (availableCharts.length === 0) {
    return (
      <div className="bg-surface-container-lowest border border-outline-variant/20 rounded-xl p-6 text-center">
        <p className="text-sm text-on-surface-variant">
          No chartable data was found in the record messages.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold text-on-surface">Charts</h2>
      <p className="text-sm text-on-surface-variant">
        Charts are downsampled from {records.length.toLocaleString()} records
        for responsive rendering. Original data is preserved in the Records tab.
      </p>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {availableCharts.map((def) => (
          <MiniChart key={def.key} def={def} records={records} />
        ))}
      </div>
    </div>
  );
}
