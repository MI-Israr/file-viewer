"use client";

import type { FitActivity, FitSession } from "@/utils/fit/types";
import {
  formatDuration,
  formatDistance,
  formatSpeed,
  formatHeartRate,
  formatCadence,
  formatPower,
  formatAltitude,
  formatTemperature,
  formatCalories,
  formatTimestamp,
} from "@/utils/fit/fitFormat";

interface FitActivitySummaryProps {
  sessions: FitSession[];
  activity: FitActivity;
}

function MetricCard({
  label,
  value,
  unit,
}: {
  label: string;
  value: string;
  unit?: string;
}) {
  return (
    <div className="bg-surface-container-lowest border border-outline-variant/20 rounded-xl p-4">
      <p className="text-xs text-on-surface-variant mb-1">{label}</p>
      <p className="text-xl md:text-2xl font-bold text-on-surface">
        {value}
        {unit && (
          <span className="text-sm font-normal text-on-surface-variant ml-1">
            {unit}
          </span>
        )}
      </p>
    </div>
  );
}

function SessionDetail({
  session,
  index,
}: {
  session: FitSession;
  index: number;
}) {
  const hasData =
    session.avgSpeed !== undefined ||
    session.avgHeartRate !== undefined ||
    session.avgPower !== undefined ||
    session.totalDistance !== undefined;
  if (!hasData) return null;

  return (
    <div className="bg-surface-container-lowest border border-outline-variant/20 rounded-xl p-4 md:p-5">
      <h3 className="text-base font-semibold text-on-surface mb-3">
        Session {index + 1}
        {session.sportProfileName && (
          <span className="text-sm font-normal text-on-surface-variant ml-2">
            {session.sportProfileName}
          </span>
        )}
      </h3>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {session.startTime && (
          <MetricCard
            label="Start time"
            value={formatTimestamp(session.startTime)}
          />
        )}
        {session.totalElapsedTime !== undefined && (
          <MetricCard
            label="Elapsed time"
            value={formatDuration(session.totalElapsedTime)}
          />
        )}
        {session.totalDistance !== undefined && (
          <MetricCard
            label="Distance"
            value={formatDistance(session.totalDistance)}
          />
        )}
        {session.totalCalories !== undefined && (
          <MetricCard
            label="Calories"
            value={formatCalories(session.totalCalories)}
          />
        )}
        {session.avgSpeed !== undefined && (
          <MetricCard label="Avg speed" value={formatSpeed(session.avgSpeed)} />
        )}
        {session.maxSpeed !== undefined && (
          <MetricCard label="Max speed" value={formatSpeed(session.maxSpeed)} />
        )}
        {session.avgHeartRate !== undefined && (
          <MetricCard
            label="Avg HR"
            value={formatHeartRate(session.avgHeartRate)}
          />
        )}
        {session.maxHeartRate !== undefined && (
          <MetricCard
            label="Max HR"
            value={formatHeartRate(session.maxHeartRate)}
          />
        )}
        {session.avgCadence !== undefined && (
          <MetricCard
            label="Avg cadence"
            value={formatCadence(session.avgCadence)}
          />
        )}
        {session.maxCadence !== undefined && (
          <MetricCard
            label="Max cadence"
            value={formatCadence(session.maxCadence)}
          />
        )}
        {session.avgPower !== undefined && (
          <MetricCard label="Avg power" value={formatPower(session.avgPower)} />
        )}
        {session.maxPower !== undefined && (
          <MetricCard label="Max power" value={formatPower(session.maxPower)} />
        )}
        {session.normalizedPower !== undefined && (
          <MetricCard
            label="Normalized power"
            value={formatPower(session.normalizedPower)}
          />
        )}
        {session.totalAscent !== undefined && (
          <MetricCard
            label="Ascent"
            value={formatAltitude(session.totalAscent)}
          />
        )}
        {session.totalDescent !== undefined && (
          <MetricCard
            label="Descent"
            value={formatAltitude(session.totalDescent)}
          />
        )}
        {session.avgTemperature !== undefined && (
          <MetricCard
            label="Avg temp"
            value={formatTemperature(session.avgTemperature)}
          />
        )}
        {session.maxAltitude !== undefined && (
          <MetricCard
            label="Max altitude"
            value={formatAltitude(session.maxAltitude)}
          />
        )}
        {session.trainingStressScore !== undefined && (
          <MetricCard
            label="TSS"
            value={session.trainingStressScore.toFixed(1)}
          />
        )}
        {session.intensityFactor !== undefined && (
          <MetricCard label="IF" value={session.intensityFactor.toFixed(3)} />
        )}
      </div>
    </div>
  );
}

export default function FitActivitySummary({
  sessions,
  activity,
}: FitActivitySummaryProps) {
  if (sessions.length === 0) {
    return (
      <div className="bg-surface-container-lowest border border-outline-variant/20 rounded-xl p-6 text-center">
        <p className="text-sm text-on-surface-variant">
          No session messages were found in this FIT file.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {sessions.map((session, i) => (
        <SessionDetail key={i} session={session} index={i} />
      ))}
    </div>
  );
}
