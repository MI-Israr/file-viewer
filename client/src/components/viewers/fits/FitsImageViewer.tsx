"use client";

import { useEffect, useRef, useState, useCallback, useMemo } from "react";
import type { FitsImageData } from "@/utils/fits/types";
import type { StretchMode } from "./FitsViewerDashboard";

interface FitsImageViewerProps {
  imageData: FitsImageData | null;
  loading: boolean;
  error: string | null;
  stretch: StretchMode;
  onStretchChange: (s: StretchMode) => void;
  percentileClip: [number, number];
  onPercentileClipChange: (clip: [number, number]) => void;
  bitpix: number;
  originalDimensions: number[];
  bscale: number;
  bzero: number;
}

export default function FitsImageViewer({
  imageData,
  loading,
  error,
  stretch,
  onStretchChange,
  percentileClip,
  onPercentileClipChange,
  bitpix,
  originalDimensions,
  bscale,
  bzero,
}: FitsImageViewerProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [cursorPixel, setCursorPixel] = useState<{
    x: number;
    y: number;
    value: number;
  } | null>(null);
  const [customMin, setCustomMin] = useState<number | null>(null);
  const [customMax, setCustomMax] = useState<number | null>(null);

  // Compute clipped min/max from percentile
  const { clipMin, clipMax } = usePercentileClip(
    imageData,
    percentileClip,
    customMin,
    customMax,
  );

  // Render image to canvas
  useEffect(() => {
    if (!imageData || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const { width, height, pixels, min, max } = imageData;

    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const imgData = ctx.createImageData(width, height);
    const lo = clipMin;
    const hi = clipMax;
    const range = hi - lo || 1;

    for (let i = 0; i < pixels.length; i++) {
      const raw = pixels[i];
      let normalized: number;

      if (isNaN(raw)) {
        // BLANK pixel — render as transparent/black
        imgData.data[i * 4] = 0;
        imgData.data[i * 4 + 1] = 0;
        imgData.data[i * 4 + 2] = 0;
        imgData.data[i * 4 + 3] = 0;
        continue;
      }

      const clipped = Math.max(lo, Math.min(hi, raw));

      switch (stretch) {
        case "log":
          // log stretch: log(1 + (v - lo) / range)
          normalized =
            Math.log(1 + Math.max(0, clipped - lo)) / Math.log(1 + range);
          break;
        case "sqrt":
          normalized = Math.sqrt(Math.max(0, clipped - lo) / range);
          break;
        case "asinh":
          // asinh stretch: asinh((v - lo) / sigma) / asinh(range / sigma)
          {
            const sigma = range / 10 || 1;
            normalized =
              Math.asinh((clipped - lo) / sigma) / Math.asinh(range / sigma);
          }
          break;
        case "linear":
        default:
          normalized = (clipped - lo) / range;
          break;
      }

      const gray = Math.max(0, Math.min(255, Math.round(normalized * 255)));
      imgData.data[i * 4] = gray;
      imgData.data[i * 4 + 1] = gray;
      imgData.data[i * 4 + 2] = gray;
      imgData.data[i * 4 + 3] = 255;
    }

    ctx.putImageData(imgData, 0, 0);
  }, [imageData, stretch, clipMin, clipMax]);

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      if (!imageData || !canvasRef.current) return;
      const canvas = canvasRef.current;
      const rect = canvas.getBoundingClientRect();
      const scaleX = canvas.width / rect.width;
      const scaleY = canvas.height / rect.height;
      const x = Math.floor((e.clientX - rect.left) * scaleX);
      const y = Math.floor((e.clientY - rect.top) * scaleY);
      if (x >= 0 && x < imageData.width && y >= 0 && y < imageData.height) {
        const value = imageData.pixels[y * imageData.width + x];
        setCursorPixel({ x, y, value });
      }
    },
    [imageData],
  );

  const handleMouseLeave = useCallback(() => {
    setCursorPixel(null);
  }, []);

  const handleReset = useCallback(() => {
    setCustomMin(null);
    setCustomMax(null);
    onPercentileClipChange([1, 99]);
    onStretchChange("linear");
  }, [onPercentileClipChange, onStretchChange]);

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center rounded-lg border border-outline-variant bg-surface">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          <p className="text-sm text-on-surface-variant">
            Decoding image data...
          </p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex h-64 items-center justify-center rounded-lg border border-red-500/30 bg-red-500/5">
        <p className="text-sm text-red-500">{error}</p>
      </div>
    );
  }

  if (!imageData) {
    return (
      <div className="flex h-64 items-center justify-center rounded-lg border border-outline-variant bg-surface">
        <p className="text-sm text-on-surface-variant">
          No image data available for this HDU.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Controls */}
      <div className="flex flex-wrap items-center gap-3 rounded-lg border border-outline-variant bg-surface p-3">
        {/* Stretch selector */}
        <div className="flex items-center gap-2">
          <label className="text-xs font-medium text-on-surface-variant">
            Stretch:
          </label>
          <select
            value={stretch}
            onChange={(e) => onStretchChange(e.target.value as StretchMode)}
            className="rounded-md border border-outline-variant bg-background px-2 py-1 text-xs outline-none focus:border-primary"
          >
            <option value="linear">Linear</option>
            <option value="log">Log</option>
            <option value="sqrt">Sqrt</option>
            <option value="asinh">Asinh</option>
          </select>
        </div>

        {/* Percentile clip */}
        <div className="flex items-center gap-2">
          <label className="text-xs font-medium text-on-surface-variant">
            Clip:
          </label>
          <select
            value={`${percentileClip[0]}-${percentileClip[1]}`}
            onChange={(e) => {
              const [lo, hi] = e.target.value.split("-").map(Number);
              setCustomMin(null);
              setCustomMax(null);
              onPercentileClipChange([lo, hi]);
            }}
            className="rounded-md border border-outline-variant bg-background px-2 py-1 text-xs outline-none focus:border-primary"
          >
            <option value="0-100">Min–Max</option>
            <option value="1-99">1%–99%</option>
            <option value="0.5-99.5">0.5%–99.5%</option>
            <option value="5-95">5%–95%</option>
          </select>
        </div>

        {/* Custom min/max */}
        <div className="flex items-center gap-1">
          <input
            type="number"
            placeholder="min"
            value={customMin ?? ""}
            onChange={(e) =>
              setCustomMin(e.target.value ? Number(e.target.value) : null)
            }
            className="w-20 rounded-md border border-outline-variant bg-background px-2 py-1 text-xs font-mono outline-none focus:border-primary"
          />
          <span className="text-xs text-on-surface-variant">–</span>
          <input
            type="number"
            placeholder="max"
            value={customMax ?? ""}
            onChange={(e) =>
              setCustomMax(e.target.value ? Number(e.target.value) : null)
            }
            className="w-20 rounded-md border border-outline-variant bg-background px-2 py-1 text-xs font-mono outline-none focus:border-primary"
          />
        </div>

        <button
          onClick={handleReset}
          className="rounded-md border border-outline-variant px-3 py-1 text-xs font-medium text-on-surface-variant transition hover:bg-surface-variant/10"
        >
          Reset
        </button>
      </div>

      {/* Canvas */}
      <div className="overflow-hidden rounded-lg border border-outline-variant bg-black">
        <canvas
          ref={canvasRef}
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
          className="mx-auto block max-w-full"
          style={{ imageRendering: "pixelated" }}
        />
      </div>

      {/* Info bar */}
      <div className="flex flex-wrap items-center gap-4 rounded-lg border border-outline-variant bg-surface px-3 py-2 text-xs">
        <span className="text-on-surface-variant">
          Display:{" "}
          <span className="font-mono text-on-surface">
            {imageData.width} × {imageData.height}
          </span>
        </span>
        {originalDimensions.length >= 2 &&
          (originalDimensions[0] !== imageData.width ||
            originalDimensions[1] !== imageData.height) && (
            <span className="text-on-surface-variant">
              Original:{" "}
              <span className="font-mono text-on-surface">
                {originalDimensions[0]} × {originalDimensions[1]}
              </span>
            </span>
          )}
        <span className="text-on-surface-variant">
          BITPIX: <span className="font-mono text-on-surface">{bitpix}</span>
        </span>
        {(bscale !== 1 || bzero !== 0) && (
          <span className="text-on-surface-variant">
            BSCALE/BZERO:{" "}
            <span className="font-mono text-on-surface">
              {bscale}/{bzero}
            </span>
          </span>
        )}
        <span className="text-on-surface-variant">
          Range:{" "}
          <span className="font-mono text-on-surface">
            {imageData.min.toExponential(3)} – {imageData.max.toExponential(3)}
          </span>
        </span>
        {cursorPixel && (
          <span className="text-on-surface-variant">
            Pixel ({cursorPixel.x}, {cursorPixel.y}):{" "}
            <span className="font-mono text-on-surface">
              {isNaN(cursorPixel.value)
                ? "BLANK"
                : cursorPixel.value.toExponential(4)}
            </span>
          </span>
        )}
        {imageData.hasBlank && (
          <span className="text-amber-600">BLANK pixels present</span>
        )}
      </div>
    </div>
  );
}

// ─── Percentile clipping hook ─────────────────────────────────────────

function usePercentileClip(
  imageData: FitsImageData | null,
  percentile: [number, number],
  customMin: number | null,
  customMax: number | null,
): { clipMin: number; clipMax: number } {
  return useMemo(() => {
    if (!imageData) return { clipMin: 0, clipMax: 1 };
    if (customMin !== null && customMax !== null) {
      return { clipMin: customMin, clipMax: customMax };
    }
    if (percentile[0] === 0 && percentile[1] === 100) {
      return { clipMin: imageData.min, clipMax: imageData.max };
    }

    // Sample pixels for percentile calculation (max 100k samples for performance)
    const sampleSize = Math.min(imageData.pixels.length, 100000);
    const step = Math.max(1, Math.floor(imageData.pixels.length / sampleSize));
    const samples: number[] = [];
    for (let i = 0; i < imageData.pixels.length; i += step) {
      const v = imageData.pixels[i];
      if (!isNaN(v) && isFinite(v)) samples.push(v);
    }
    samples.sort((a, b) => a - b);

    if (samples.length === 0)
      return { clipMin: imageData.min, clipMax: imageData.max };

    const loIdx = Math.floor((percentile[0] / 100) * samples.length);
    const hiIdx = Math.floor((percentile[1] / 100) * samples.length);
    return {
      clipMin: samples[Math.min(loIdx, samples.length - 1)],
      clipMax: samples[Math.min(hiIdx, samples.length - 1)],
    };
  }, [imageData, percentile, customMin, customMax]);
}
