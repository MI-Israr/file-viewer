"use client";

import React from "react";

interface FeaturesListProps {
  items: string[];
  cols?: 1 | 2;
  layout?: "grid" | "inline";
}

export default function FeaturesList({ items, cols = 2, layout = "grid" }: FeaturesListProps) {
  return (
    <div className={layout === "inline" ? "flex flex-wrap gap-x-6 gap-y-2 pt-2" : `grid grid-cols-1 ${cols === 2 ? 'md:grid-cols-2 gap-x-8' : ''} gap-y-2 pt-2`}>
      {items.map((item, idx) => (
        <div key={idx} className="flex items-start gap-3 py-2 border-b border-outline-variant/20">
          <svg
            className="w-5 h-5 text-primary flex-shrink-0"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <polyline points="20 6 9 17 4 12" />
          </svg>
          <span className="text-on-surface-variant text-sm md:text-base">
            {item}
          </span>
        </div>
      ))}
    </div>
  );
}
