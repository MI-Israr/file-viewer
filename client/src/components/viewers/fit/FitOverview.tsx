"use client";

import type { FitDocument } from "@/utils/fit/types";
import {
  formatDuration,
  formatDistance,
  formatAltitude,
  formatCalories,
  formatProtocolVersion,
  formatFileSize,
  formatTimestamp,
} from "@/utils/fit/fitFormat";

interface FitOverviewProps {
  data: FitDocument;
}

function OverviewRow({
  label,
  value,
}: {
  label: string;
  value: string | undefined;
}) {
  if (value === undefined || value === null || value === "—") return null;
  return (
    <div className="flex justify-between items-center py-2 border-b border-outline-variant/10 last:border-0">
      <span className="text-sm text-on-surface-variant">{label}</span>
      <span className="text-sm font-medium text-on-surface text-right">
        {value}
      </span>
    </div>
  );
}

export default function FitOverview({ data }: FitOverviewProps) {
  const { fileInfo, activity } = data;

  const duration = activity.totalTimerTime ?? activity.totalElapsedTime;
  const startTime = activity.startTime;
  const endTime = activity.endTime;

  return (
    <div className="space-y-6">
      {/* File Info */}
      <section>
        <h2 className="text-lg font-semibold text-on-surface mb-3">
          File Information
        </h2>
        <div className="bg-surface-container-lowest border border-outline-variant/20 rounded-xl p-4 md:p-5">
          <OverviewRow
            label="File type"
            value="FIT (Flexible and Interoperable Data Transfer)"
          />
          <OverviewRow
            label="File size"
            value={formatFileSize(fileInfo.fileSize)}
          />
          {fileInfo.protocolVersion !== undefined && (
            <OverviewRow
              label="Protocol version"
              value={formatProtocolVersion(fileInfo.protocolVersion)}
            />
          )}
          {fileInfo.profileVersion !== undefined && (
            <OverviewRow
              label="Profile version"
              value={String(fileInfo.profileVersion)}
            />
          )}
          {fileInfo.fileType && (
            <OverviewRow
              label="File type (message)"
              value={fileInfo.fileType}
            />
          )}
          {fileInfo.manufacturer && (
            <OverviewRow label="Manufacturer" value={fileInfo.manufacturer} />
          )}
          {fileInfo.product && (
            <OverviewRow label="Product" value={fileInfo.product} />
          )}
          {fileInfo.serialNumber !== undefined && (
            <OverviewRow
              label="Serial number"
              value={String(fileInfo.serialNumber)}
            />
          )}
          {fileInfo.timeCreated && (
            <OverviewRow
              label="Time created"
              value={formatTimestamp(fileInfo.timeCreated)}
            />
          )}
        </div>
      </section>

      {/* Activity Summary */}
      <section>
        <h2 className="text-lg font-semibold text-on-surface mb-3">
          Activity Summary
        </h2>
        <div className="bg-surface-container-lowest border border-outline-variant/20 rounded-xl p-4 md:p-5">
          {activity.sport && (
            <OverviewRow label="Sport" value={activity.sport} />
          )}
          {activity.subSport && (
            <OverviewRow label="Sub-sport" value={activity.subSport} />
          )}
          {startTime && (
            <OverviewRow
              label="Start time"
              value={formatTimestamp(startTime)}
            />
          )}
          {endTime && (
            <OverviewRow label="End time" value={formatTimestamp(endTime)} />
          )}
          {duration !== undefined && (
            <OverviewRow label="Duration" value={formatDuration(duration)} />
          )}
          {activity.totalElapsedTime !== undefined &&
            activity.totalTimerTime !== undefined &&
            activity.totalElapsedTime !== activity.totalTimerTime && (
              <OverviewRow
                label="Elapsed time"
                value={formatDuration(activity.totalElapsedTime)}
              />
            )}
          {activity.totalDistance !== undefined && (
            <OverviewRow
              label="Total distance"
              value={formatDistance(activity.totalDistance)}
            />
          )}
          {activity.totalAscent !== undefined && (
            <OverviewRow
              label="Total ascent"
              value={formatAltitude(activity.totalAscent)}
            />
          )}
          {activity.totalDescent !== undefined && (
            <OverviewRow
              label="Total descent"
              value={formatAltitude(activity.totalDescent)}
            />
          )}
          {activity.totalCalories !== undefined && (
            <OverviewRow
              label="Calories"
              value={formatCalories(activity.totalCalories)}
            />
          )}
          {activity.numSessions !== undefined && activity.numSessions > 0 && (
            <OverviewRow
              label="Sessions"
              value={String(activity.numSessions)}
            />
          )}
          {activity.numLaps !== undefined && activity.numLaps > 0 && (
            <OverviewRow label="Laps" value={String(activity.numLaps)} />
          )}
          {activity.numRecords !== undefined && activity.numRecords > 0 && (
            <OverviewRow label="Records" value={String(activity.numRecords)} />
          )}
        </div>
      </section>

      {/* Warnings */}
      {data.warnings.length > 0 && (
        <section>
          <h2 className="text-lg font-semibold text-on-surface mb-3">
            Warnings ({data.warnings.length})
          </h2>
          <div className="bg-amber-500/5 border border-amber-500/20 rounded-xl p-4 md:p-5 space-y-2">
            {data.warnings.map((w, i) => (
              <p key={i} className="text-sm text-amber-700 dark:text-amber-400">
                ⚠ {w.message}
              </p>
            ))}
          </div>
        </section>
      )}

      {/* Developer Fields */}
      {data.developerFields.length > 0 && (
        <section>
          <h2 className="text-lg font-semibold text-on-surface mb-3">
            Developer Fields ({data.developerFields.length})
          </h2>
          <div className="bg-surface-container-lowest border border-outline-variant/20 rounded-xl p-4 md:p-5">
            <p className="text-sm text-on-surface-variant mb-3">
              This file contains developer-defined data fields. These are custom
              fields created by the device or application that generated the FIT
              file.
            </p>
            <div className="space-y-2">
              {data.developerFields.map((f, i) => (
                <div
                  key={i}
                  className="flex flex-wrap gap-2 text-sm py-1.5 border-b border-outline-variant/10 last:border-0"
                >
                  {f.fieldName && (
                    <span className="font-medium text-on-surface">
                      {f.fieldName}
                    </span>
                  )}
                  {f.units && (
                    <span className="text-on-surface-variant">({f.units})</span>
                  )}
                  {f.fitBaseType && (
                    <span className="text-on-surface-variant/60 text-xs">
                      type: {f.fitBaseType}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Privacy note */}
      <section>
        <div className="bg-primary/5 border border-primary/20 rounded-xl p-4">
          <p className="text-sm text-on-surface-variant">
            🔒 Supported files are processed locally in the browser, helping
            users inspect their files without uploading the contents to
            FileViewerHub servers.
          </p>
        </div>
      </section>
    </div>
  );
}
