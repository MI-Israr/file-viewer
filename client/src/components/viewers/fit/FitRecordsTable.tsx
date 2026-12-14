"use client";

import { useState, useMemo } from "react";
import type { FitRecord } from "@/utils/fit/types";
import {
  formatTime,
  formatDistance,
  formatSpeed,
  formatHeartRate,
  formatCadence,
  formatPower,
  formatAltitude,
  formatTemperature,
} from "@/utils/fit/fitFormat";

interface FitRecordsTableProps {
  records: FitRecord[];
}

const PAGE_SIZE = 50;

export default function FitRecordsTable({ records }: FitRecordsTableProps) {
  const [page, setPage] = useState(0);

  const columns = useMemo(() => {
    const cols: {
      key: keyof FitRecord;
      label: string;
      format: (v: number | string) => string;
    }[] = [];
    const has = (key: keyof FitRecord) =>
      records.some((r) => r[key] !== undefined);

    if (has("timestamp"))
      cols.push({
        key: "timestamp",
        label: "Time",
        format: (v) => formatTime(v as string),
      });
    if (has("latitude"))
      cols.push({
        key: "latitude",
        label: "Lat",
        format: (v) => (v as number).toFixed(5),
      });
    if (has("longitude"))
      cols.push({
        key: "longitude",
        label: "Lon",
        format: (v) => (v as number).toFixed(5),
      });
    if (has("altitude"))
      cols.push({
        key: "altitude",
        label: "Altitude",
        format: (v) => formatAltitude(v as number),
      });
    if (has("distance"))
      cols.push({
        key: "distance",
        label: "Distance",
        format: (v) => formatDistance(v as number),
      });
    if (has("speed"))
      cols.push({
        key: "speed",
        label: "Speed",
        format: (v) => formatSpeed(v as number),
      });
    if (has("heartRate"))
      cols.push({
        key: "heartRate",
        label: "HR",
        format: (v) => formatHeartRate(v as number),
      });
    if (has("cadence"))
      cols.push({
        key: "cadence",
        label: "Cadence",
        format: (v) => formatCadence(v as number),
      });
    if (has("power"))
      cols.push({
        key: "power",
        label: "Power",
        format: (v) => formatPower(v as number),
      });
    if (has("temperature"))
      cols.push({
        key: "temperature",
        label: "Temp",
        format: (v) => formatTemperature(v as number),
      });
    return cols;
  }, [records]);

  const totalPages = Math.ceil(records.length / PAGE_SIZE);
  const pageRecords = records.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h2 className="text-lg font-semibold text-on-surface">
          Records ({records.length.toLocaleString()})
        </h2>
        <span className="text-xs text-on-surface-variant">
          Showing {page * PAGE_SIZE + 1}–
          {Math.min((page + 1) * PAGE_SIZE, records.length)} of{" "}
          {records.length.toLocaleString()}
        </span>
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
            {pageRecords.map((record, i) => (
              <tr
                key={page * PAGE_SIZE + i}
                className="border-b border-outline-variant/10 last:border-0 hover:bg-primary/5 transition-colors"
              >
                <td className="px-3 py-1.5 text-left text-on-surface-variant/60 whitespace-nowrap">
                  {page * PAGE_SIZE + i + 1}
                </td>
                {columns.map((col) => {
                  const val = record[col.key];
                  return (
                    <td
                      key={String(col.key)}
                      className="px-3 py-1.5 text-right text-on-surface-variant whitespace-nowrap"
                    >
                      {val !== undefined && val !== null
                        ? col.format(val)
                        : "—"}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-2">
          <button
            onClick={() => setPage(0)}
            disabled={page === 0}
            className="px-2.5 py-1.5 text-sm rounded-lg border border-outline-variant/30 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-primary/5 transition-colors"
          >
            First
          </button>
          <button
            onClick={() => setPage((p) => Math.max(0, p - 1))}
            disabled={page === 0}
            className="px-3 py-1.5 text-sm rounded-lg border border-outline-variant/30 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-primary/5 transition-colors"
          >
            Prev
          </button>
          <span className="text-sm text-on-surface-variant px-2">
            {page + 1} / {totalPages}
          </span>
          <button
            onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
            disabled={page >= totalPages - 1}
            className="px-3 py-1.5 text-sm rounded-lg border border-outline-variant/30 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-primary/5 transition-colors"
          >
            Next
          </button>
          <button
            onClick={() => setPage(totalPages - 1)}
            disabled={page >= totalPages - 1}
            className="px-2.5 py-1.5 text-sm rounded-lg border border-outline-variant/30 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-primary/5 transition-colors"
          >
            Last
          </button>
        </div>
      )}
    </div>
  );
}
