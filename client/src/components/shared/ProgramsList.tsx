"use client";

import React from "react";

interface ProgramsListProps {
  programs: string[];
}

export default function ProgramsList({ programs }: ProgramsListProps) {
  return (
    <div className="flex flex-wrap gap-2.5 pt-1.5">
      {programs.map((prog, idx) => (
        <span
          key={idx}
          className="font-sans text-[14.5px] font-semibold text-on-surface bg-surface-container border border-outline-variant/40 [html.light_&]:text-[#334155] [html.light_&]:bg-white [html.light_&]:border-[#e6eaf0] rounded-[9px] px-5 py-3 inline-flex items-center gap-2 shadow-[0_1px_2px_rgba(0,0,0,0.15)] select-none"
        >
          <svg
            className="w-3.5 h-3.5 text-primary [html.light_&]:text-[#059669] flex-shrink-0"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <polyline points="20 6 9 17 4 12" />
          </svg>
          {prog}
        </span>
      ))}
    </div>
  );
}
