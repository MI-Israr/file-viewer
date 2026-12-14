"use client";

import { useMemo } from "react";
import type { FitLap } from "@/utils/fit/types";
import {
  formatDuration,
  formatDistance,
  formatSpeed,
  formatHeartRate,
  formatCadence,
  formatPower,
  formatAltitude,
  formatTemperature,
  formatTime,
} from "@/utils/fit/fitFormat";

interface FitLapsTableProps {
  laps: FitLap[];
}

export default function FitLapsTable({ laps }: FitLapsTableProps) {
  // Determine which columns have data
  const columns = useMemo(() => {
    const cols: {
      key: keyof FitLap;
      label: string;
      format: (v: number) => string;
    }[] = [];
    const has = (key: keyof FitLap) => laps.some((l) => l[key] !== undefined);

    if (has("startTime"))
      cols.push({ key: "startTime", label: "Start", format: () => "" });
    if (has("totalElapsedTime"))
      cols.push({
        key: "totalElapsedTime",
        label: "Duration",
        format: formatDuration,
      });
    if (has("totalDistance"))
      cols.push({
        key: "totalDistance",
        label: "Distance",
        format: formatDistance,
      });
    if (has("avgSpeed"))
      cols.push({ key: "avgSpeed", label: "Avg Speed", format: formatSpeed });
    if (has("maxSpeed"))
      cols.push({ key: "maxSpeed", label: "Max Speed", format: formatSpeed });
    if (has("avgHeartRate"))
      cols.push({
        key: "avgHeartRate",
        label: "Avg HR",
        format: formatHeartRate,
      });
    if (has("maxHeartRate"))
      cols.push({
        key: "maxHeartRate",
        label: "Max HR",
        format: formatHeartRate,
      });
    if (has("avgCadence"))
      cols.push({ key: "avgCadence", label: "Avg Cad", format: formatCadence });
    if (has("avgPower"))
      cols.push({ key: "avgPower", label: "Avg Power", format: formatPower });
    if (has("maxPower"))
      cols.push({ key: "maxPower", label: "Max Power", format: formatPower });
    if (has("totalAscent"))
      cols.push({
        key: "totalAscent",
        label: "Ascent",
        format: formatAltitude,
      });
    if (has("totalDescent"))
      cols.push({
        key: "totalDescent",
        label: "Descent",
        format: formatAltitude,
      });
    if (has("avgTemperature"))
      cols.push({
        key: "avgTemperature",
        label: "Avg Temp",
        format: formatTemperature,
      });
    return cols;
  }, [laps]);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-on-surface">
          Laps ({laps.length})
        </h2>
      </div>
      <div className="overflow-x-auto bg-surface-container-lowest border border-outline-variant/20 rounded-xl">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-outline-variant/20">
              <th className="px-3 py-2.5 text-left font-medium text-on-surface-variant whitespace-nowrap">
                #
              </th>
              {columns.map((col) => (
                <th
                  key={String(col.key)}
                  className="px-3 py-2.5 text-right font-medium text-on-surface-variant whitespace-nowrap"
                >
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {laps.map((lap, i) => (
              <tr
                key={i}
                className="border-b border-outline-variant/10 last:border-0 hover:bg-primary/5 transition-colors"
              >
                <td className="px-3 py-2 text-left font-medium text-on-surface whitespace-nowrap">
                  {lap.lapNumber}
                </td>
                {columns.map((col) => {
                  const val = lap[col.key];
                  return (
                    <td
                      key={String(col.key)}
                      className="px-3 py-2 text-right text-on-surface-variant whitespace-nowrap"
                    >
                      {col.key === "startTime"
                        ? formatTime(val as unknown as string)
                        : val !== undefined && val !== null
                          ? col.format(val as number)
                          : "—"}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
