"use client";

import { useMemo, useState, useRef, useEffect } from "react";
import type { FitRecord } from "@/utils/fit/types";
import { downsample } from "@/utils/fit/fitFormat";

interface FitRouteMapProps {
  records: FitRecord[];
}

const MAX_ROUTE_POINTS = 1000;

interface BBox {
  minLat: number;
  maxLat: number;
  minLon: number;
  maxLon: number;
}

export default function FitRouteMap({ records }: FitRouteMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [dimensions, setDimensions] = useState({ width: 800, height: 400 });
  const [showStart, setShowStart] = useState(true);

  // Extract GPS points
  const gpsPoints = useMemo(() => {
    return records
      .filter((r) => r.latitude !== undefined && r.longitude !== undefined)
      .map((r) => ({ lat: r.latitude!, lon: r.longitude! }));
  }, [records]);

  // Downsample for rendering
  const points = useMemo(
    () => downsample(gpsPoints, MAX_ROUTE_POINTS),
    [gpsPoints],
  );

  // Calculate bounding box
  const bbox = useMemo<BBox | null>(() => {
    if (points.length === 0) return null;
    let minLat = Infinity,
      maxLat = -Infinity,
      minLon = Infinity,
      maxLon = -Infinity;
    for (const p of points) {
      if (p.lat < minLat) minLat = p.lat;
      if (p.lat > maxLat) maxLat = p.lat;
      if (p.lon < minLon) minLon = p.lon;
      if (p.lon > maxLon) maxLon = p.lon;
    }
    return { minLat, maxLat, minLon, maxLon };
  }, [points]);

  // Responsive sizing
  useEffect(() => {
    const update = () => {
      if (containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        setDimensions({
          width: rect.width,
          height: Math.max(300, Math.min(500, rect.width * 0.5)),
        });
      }
    };
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  if (!bbox || points.length < 2) {
    return (
      <div className="bg-surface-container-lowest border border-outline-variant/20 rounded-xl p-6 text-center">
        <p className="text-sm text-on-surface-variant">
          No GPS coordinates were found in this FIT file.
        </p>
      </div>
    );
  }

  const { width, height } = dimensions;
  const padding = 40;

  // Project lat/lon to SVG coordinates
  // Use aspect-ratio-preserving projection
  const latRange = bbox.maxLat - bbox.minLat || 0.0001;
  const lonRange = bbox.maxLon - bbox.minLon || 0.0001;

  // Adjust for latitude distortion (cos of mean latitude)
  const meanLat = (bbox.minLat + bbox.maxLat) / 2;
  const latAdjust = Math.cos((meanLat * Math.PI) / 180) || 1;

  const availW = width - padding * 2;
  const availH = height - padding * 2;

  // Scale to fit while preserving aspect ratio
  const scale = Math.min(availW / (lonRange * latAdjust), availH / latRange);

  const offsetX = (availW - lonRange * latAdjust * scale) / 2 + padding;
  const offsetY = (availH - latRange * scale) / 2 + padding;

  const project = (lat: number, lon: number) => ({
    x: offsetX + (lon - bbox.minLon) * latAdjust * scale,
    // Invert Y because SVG Y increases downward
    y: offsetY + (bbox.maxLat - lat) * scale,
  });

  const projected = points.map((p) => project(p.lat, p.lon));
  const pathD = projected
    .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(" ");

  const startPoint = projected[0];
  const endPoint = projected[projected.length - 1];

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h2 className="text-lg font-semibold text-on-surface">
          GPS Route ({points.length.toLocaleString()} points)
        </h2>
        <button
          onClick={() => setShowStart((s) => !s)}
          className="text-xs px-2.5 py-1.5 rounded-lg border border-outline-variant/30 hover:bg-primary/5 transition-colors text-on-surface-variant"
        >
          {showStart ? "Hide" : "Show"} markers
        </button>
      </div>

      <div
        ref={containerRef}
        className="bg-surface-container-lowest border border-outline-variant/20 rounded-xl overflow-hidden"
      >
        <svg
          width={width}
          height={height}
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto"
        >
          {/* Background grid */}
          <defs>
            <pattern
              id="fit-grid"
              width="40"
              height="40"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M 40 0 L 0 0 0 40"
                fill="none"
                stroke="currentColor"
                strokeWidth="0.5"
                className="text-on-surface-variant/10"
              />
            </pattern>
          </defs>
          <rect width={width} height={height} fill="url(#fit-grid)" />

          {/* Route path */}
          <path
            d={pathD}
            fill="none"
            stroke="#FF6B35"
            strokeWidth="2.5"
            strokeLinejoin="round"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />

          {/* Start marker (green) */}
          {showStart && (
            <>
              <circle
                cx={startPoint.x}
                cy={startPoint.y}
                r="6"
                fill="#10B981"
                stroke="white"
                strokeWidth="2"
              />
              <text
                x={startPoint.x}
                y={startPoint.y - 10}
                textAnchor="middle"
                fontSize="10"
                fontWeight="bold"
                className="fill-on-surface"
              >
                Start
              </text>
            </>
          )}

          {/* End marker (red) */}
          {showStart && (
            <>
              <circle
                cx={endPoint.x}
                cy={endPoint.y}
                r="6"
                fill="#EF4444"
                stroke="white"
                strokeWidth="2"
              />
              <text
                x={endPoint.x}
                y={endPoint.y - 10}
                textAnchor="middle"
                fontSize="10"
                fontWeight="bold"
                className="fill-on-surface"
              >
                Finish
              </text>
            </>
          )}
        </svg>
      </div>

      <div className="flex flex-wrap gap-4 text-xs text-on-surface-variant">
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-[#10B981] inline-block" />
          Start: {points[0].lat.toFixed(5)}, {points[0].lon.toFixed(5)}
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-[#EF4444] inline-block" />
          Finish: {points[points.length - 1].lat.toFixed(5)},{" "}
          {points[points.length - 1].lon.toFixed(5)}
        </span>
      </div>

      <p className="text-xs text-on-surface-variant/60">
        Route is rendered locally as an SVG polyline. GPS coordinates are not
        sent to any mapping service.
      </p>
    </div>
  );
}
