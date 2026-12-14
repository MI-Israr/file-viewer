"use client";

import { useMemo } from "react";

interface FitsHistogramProps {
  pixels: Float32Array;
  min: number;
  max: number;
}

const NUM_BINS = 128;

export default function FitsHistogram({
  pixels,
  min,
  max,
}: FitsHistogramProps) {
  const histogram = useMemo(() => {
    // Sample for performance — max 500k pixels
    const sampleSize = Math.min(pixels.length, 500000);
    const step = Math.max(1, Math.floor(pixels.length / sampleSize));

    const bins = new Float32Array(NUM_BINS);
    let count = 0;
    const range = max - min || 1;

    for (let i = 0; i < pixels.length; i += step) {
      const v = pixels[i];
      if (isNaN(v) || !isFinite(v)) continue;
      let binIdx = Math.floor(((v - min) / range) * NUM_BINS);
      binIdx = Math.max(0, Math.min(NUM_BINS - 1, binIdx));
      bins[binIdx]++;
      count++;
    }

    return { bins, count };
  }, [pixels, min, max]);

  const maxBin = useMemo(() => {
    let m = 0;
    for (let i = 0; i < histogram.bins.length; i++) {
      if (histogram.bins[i] > m) m = histogram.bins[i];
    }
    return m || 1;
  }, [histogram]);

  return (
    <div className="rounded-lg border border-outline-variant bg-surface p-4">
      <div className="mb-2 flex items-center justify-between">
        <h3 className="text-sm font-semibold">Histogram</h3>
        <span className="text-xs text-on-surface-variant">
          {histogram.count.toLocaleString()} sampled pixels · {NUM_BINS} bins
        </span>
      </div>
      <div className="flex h-32 items-end gap-px">
        {Array.from(histogram.bins).map((count, i) => {
          const height = (count / maxBin) * 100;
          return (
            <div
              key={i}
              className="flex-1 rounded-t-sm bg-primary/60 transition-colors hover:bg-primary"
              style={{ height: `${Math.max(height, 0.5)}%` }}
              title={`Bin ${i}: ${count.toLocaleString()} pixels`}
            />
          );
        })}
      </div>
      <div className="mt-1 flex justify-between text-[10px] font-mono text-on-surface-variant">
        <span>{min.toExponential(2)}</span>
        <span>{max.toExponential(2)}</span>
      </div>
    </div>
  );
}
