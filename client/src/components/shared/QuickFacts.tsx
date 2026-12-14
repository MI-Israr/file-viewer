"use client";

import React from "react";

interface FactRow {
  dt: string;
  dd: string;
}

interface QuickFactsProps {
  title: string;
  facts: FactRow[];
  layout?: "rows" | "columns";
}

export default function QuickFacts({ title, facts, layout = "rows" }: QuickFactsProps) {
  return (
    <aside className="bg-surface-container border border-outline-variant/30 [html.light_&]:bg-white [html.light_&]:border-[#e6eaf0] rounded-[14px] shadow-[0_1px_2px_rgba(0,0,0,0.15)] overflow-hidden w-full">
      <div className="bg-primary text-on-primary text-xs font-semibold tracking-wider uppercase px-5 py-3.5 font-mono select-none">
        {title}
      </div>
      <dl className={`m-0 px-5 pt-3 pb-5 ${layout === "columns" ? "grid grid-cols-2 gap-x-4 gap-y-4" : "space-y-2"}`}>
        {facts.map((row, idx) => (
          <div
            key={idx}
            className={
              layout === "columns"
                ? "flex flex-col items-start gap-1"
                : "flex justify-between items-baseline gap-4 py-[9px] border-b border-outline-variant/20 [html.light_&]:border-[#f1f5f9] last:border-b-0 last:pb-0"
            }
          >
            <dt className="text-[11px] font-bold text-on-surface-variant [html.light_&]:text-[#64748b] uppercase tracking-wider select-none shrink-0">
              {row.dt}
            </dt>
            <dd className={`text-[13.5px] text-on-surface [html.light_&]:text-[#0f172a] font-mono break-words ${layout === "columns" ? "text-left" : "text-right max-w-[190px]"}`}>
              {row.dd}
            </dd>
          </div>
        ))}
      </dl>
    </aside>
  );
}
