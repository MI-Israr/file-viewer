"use client";

interface FitsCubeControlsProps {
  dimensions: number[];
  sliceIndex: number;
  onSliceChange: (slice: number) => void;
}

export default function FitsCubeControls({
  dimensions,
  sliceIndex,
  onSliceChange,
}: FitsCubeControlsProps) {
  // For NAXIS > 2, the 3rd and higher dimensions form the cube depth.
  // We treat the product of dimensions[2..] as the number of slices.
  const depth = dimensions.slice(2).reduce((a, b) => a * b, 1);
  const axisLabels = dimensions.slice(2).map((d, i) => `NAXIS${i + 3}`);

  return (
    <div className="flex items-center gap-3 rounded-lg border border-outline-variant bg-surface p-3">
      <div className="flex items-center gap-2">
        <label className="text-xs font-medium text-on-surface-variant">
          Slice:
        </label>
        <input
          type="range"
          min={0}
          max={depth - 1}
          value={sliceIndex}
          onChange={(e) => onSliceChange(Number(e.target.value))}
          className="w-48 accent-primary"
        />
        <span className="font-mono text-xs text-on-surface">
          {sliceIndex + 1} / {depth}
        </span>
      </div>
      <div className="text-xs text-on-surface-variant">
        Cube axes:{" "}
        <span className="font-mono">
          {axisLabels
            .map((label, i) => `${label}=${dimensions[i + 2]}`)
            .join(", ")}
        </span>
      </div>
    </div>
  );
}
