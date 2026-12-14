"use client";

import type { FitsHdu } from "@/utils/fits/types";

interface FitsHduNavigatorProps {
  hdus: FitsHdu[];
  selectedIndex: number;
  onSelect: (index: number) => void;
  hduTypeLabel: (hdu: FitsHdu) => string;
  hduDimensions: (hdu: FitsHdu) => string;
}

export default function FitsHduNavigator({
  hdus,
  selectedIndex,
  onSelect,
  hduTypeLabel,
  hduDimensions,
}: FitsHduNavigatorProps) {
  return (
    <div className="rounded-lg border border-outline-variant bg-surface">
      <div className="border-b border-outline-variant px-3 py-2">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-on-surface-variant">
          HDUs ({hdus.length})
        </h2>
      </div>
      <div className="max-h-[60vh] overflow-y-auto">
        {hdus.map((hdu) => {
          const isSelected = hdu.index === selectedIndex;
          return (
            <button
              key={hdu.index}
              onClick={() => onSelect(hdu.index)}
              className={`flex w-full flex-col gap-0.5 border-l-2 px-3 py-2.5 text-left transition ${
                isSelected
                  ? "border-primary bg-primary/5"
                  : "border-transparent hover:bg-surface-variant/10"
              }`}
            >
              <div className="flex items-center gap-2">
                <span
                  className={`text-xs font-mono font-semibold ${
                    isSelected ? "text-primary" : "text-on-surface"
                  }`}
                >
                  HDU {hdu.index}
                </span>
                <span className="rounded bg-surface-variant/20 px-1.5 py-0.5 text-[10px] font-medium text-on-surface-variant">
                  {hduTypeLabel(hdu)}
                </span>
              </div>
              {hdu.extName && (
                <span className="truncate text-xs font-medium text-on-surface">
                  {hdu.extName}
                </span>
              )}
              <span className="text-[11px] text-on-surface-variant">
                {hduDimensions(hdu)}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
