"use client";

import { useState, useMemo, useCallback } from "react";
import type { FitDocument } from "@/utils/fit/types";
import FitOverview from "./FitOverview";
import FitActivitySummary from "./FitActivitySummary";
import FitLapsTable from "./FitLapsTable";
import FitRecordsTable from "./FitRecordsTable";
import FitCharts from "./FitCharts";
import FitRouteMap from "./FitRouteMap";
import FitDevices from "./FitDevices";

interface FitViewerDashboardProps {
  data: FitDocument;
  filename: string;
  filesize: number;
  fileObject: File | null;
  onBack: () => void;
  viewingSample: boolean;
}

type Tab =
  | "overview"
  | "activity"
  | "laps"
  | "records"
  | "charts"
  | "route"
  | "devices";

const TABS: { id: Tab; label: string }[] = [
  { id: "overview", label: "Overview" },
  { id: "activity", label: "Activity" },
  { id: "laps", label: "Laps" },
  { id: "records", label: "Records" },
  { id: "charts", label: "Charts" },
  { id: "route", label: "Route" },
  { id: "devices", label: "Devices" },
];

export default function FitViewerDashboard({
  data,
  filename,
  filesize,
  onBack,
}: FitViewerDashboardProps) {
  const [activeTab, setActiveTab] = useState<Tab>("overview");

  const hasRoute = useMemo(
    () =>
      data.records.some(
        (r) => r.latitude !== undefined && r.longitude !== undefined,
      ),
    [data.records],
  );

  const hasLaps = data.laps.length > 0;
  const hasRecords = data.records.length > 0;
  const hasDevices = data.devices.length > 0;
  const hasCharts = hasRecords && data.records.length >= 2;

  const availableTabs = useMemo(
    () =>
      TABS.filter((t) => {
        if (t.id === "laps") return hasLaps;
        if (t.id === "records") return hasRecords;
        if (t.id === "charts") return hasCharts;
        if (t.id === "route") return hasRoute;
        if (t.id === "devices") return hasDevices;
        return true;
      }),
    [hasLaps, hasRecords, hasCharts, hasRoute, hasDevices],
  );

  const handleBack = useCallback(() => {
    onBack();
  }, [onBack]);

  return (
    <div className="h-screen w-full flex flex-col overflow-hidden bg-background text-on-surface">
      {/* Top bar */}
      <div className="flex-shrink-0 border-b border-outline-variant/20 bg-surface px-3 md:px-6 py-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={handleBack}
              className="flex-shrink-0 inline-flex items-center gap-1.5 text-sm font-medium text-on-surface-variant hover:text-on-surface transition-colors"
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M19 12H5M12 19l-7-7 7-7" />
              </svg>
              <span className="hidden sm:inline">Back</span>
            </button>
            <div className="min-w-0">
              <h1 className="text-sm md:text-base font-semibold truncate text-on-surface">
                {filename}
              </h1>
              <p className="text-xs text-on-surface-variant truncate">
                FIT Activity File · {(filesize / 1024).toFixed(1)} KB
              </p>
            </div>
          </div>
          {data.warnings.length > 0 && (
            <span className="flex-shrink-0 text-xs px-2 py-1 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400">
              {data.warnings.length} warning
              {data.warnings.length > 1 ? "s" : ""}
            </span>
          )}
        </div>
      </div>

      {/* Tab bar */}
      <div className="flex-shrink-0 border-b border-outline-variant/20 bg-surface overflow-x-auto">
        <div className="flex gap-1 px-3 md:px-6 min-w-max">
          {availableTabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-3 md:px-4 py-2.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
                activeTab === tab.id
                  ? "border-primary text-primary"
                  : "border-transparent text-on-surface-variant hover:text-on-surface"
              }`}
            >
              {tab.label}
              {tab.id === "records" && hasRecords && (
                <span className="ml-1.5 text-xs text-on-surface-variant/60">
                  ({data.records.length})
                </span>
              )}
              {tab.id === "laps" && hasLaps && (
                <span className="ml-1.5 text-xs text-on-surface-variant/60">
                  ({data.laps.length})
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-[1120px] mx-auto px-3 md:px-6 py-4 md:py-6">
          {activeTab === "overview" && <FitOverview data={data} />}
          {activeTab === "activity" && (
            <FitActivitySummary
              sessions={data.sessions}
              activity={data.activity}
            />
          )}
          {activeTab === "laps" && hasLaps && <FitLapsTable laps={data.laps} />}
          {activeTab === "records" && hasRecords && (
            <FitRecordsTable records={data.records} />
          )}
          {activeTab === "charts" && hasCharts && (
            <FitCharts records={data.records} />
          )}
          {activeTab === "route" && hasRoute && (
            <FitRouteMap records={data.records} />
          )}
          {activeTab === "devices" && hasDevices && (
            <FitDevices devices={data.devices} />
          )}
        </div>
      </div>
    </div>
  );
}
