"use client";

import React from "react";

interface SampleFileCardProps {
  filename: string;
  description: string;
  downloadUrl: string;
  onTrySample: () => void;
}

export default function SampleFileCard({
  filename,
  description,
  downloadUrl,
  onTrySample,
}: SampleFileCardProps) {
  // Determine icon based on file extension
  const ext = filename.split(".").pop()?.toLowerCase() || "";
  
  let icon = (
    <svg className="w-5.5 h-5.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
    </svg>
  );

  if (ext === "msg" || ext === "eml" || ext === "mbox") {
    icon = (
      <svg className="w-5.5 h-5.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
        <polyline points="22,6 12,13 2,6" />
      </svg>
    );
  } else if (ext === "vcf") {
    icon = (
      <svg className="w-5.5 h-5.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
        <circle cx="12" cy="7" r="4" />
      </svg>
    );
  } else if (ext === "db" || ext === "sqlite" || ext === "sqlite3") {
    icon = (
      <svg className="w-5.5 h-5.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <ellipse cx="12" cy="5" rx="9" ry="3"></ellipse>
        <path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"></path>
        <path d="M3 12c0 1.66 4 3 9 3s9-1.34 9-3"></path>
      </svg>
    );
  } else if (ext === "xps" || ext === "oxps") {
    icon = (
      <svg className="w-5.5 h-5.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
        <polyline points="14 2 14 8 20 8" />
        <line x1="8" y1="13" x2="16" y2="13" />
        <line x1="8" y1="17" x2="16" y2="17" />
      </svg>
    );
  } else if (ext === "cbr" || ext === "cbz") {
    icon = (
      <svg className="w-5.5 h-5.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
        <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
      </svg>
    );
  }

  return (
    <div className="bg-surface-container border border-outline-variant/30 [html.light_&]:bg-white [html.light_&]:border-[#e6eaf0] rounded-[14px] p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
      <div className="flex flex-col md:flex-row items-center gap-4 min-w-0 w-full md:w-auto">
        <div className="w-[48px] h-[48px] rounded-[11px] bg-primary/10 text-primary flex items-center justify-center shrink-0">
          {icon}
        </div>
        <div className="flex-1 min-w-0 w-full">
          <h3 className="font-bold text-on-surface text-base m-0 font-sans truncate text-center md:text-left w-full">
            {filename}
          </h3>
          <p className="text-[14px] text-on-surface-variant leading-relaxed m-0 mt-1.5 text-center md:text-left">
            {description}
          </p>
        </div>
      </div>
      <div className="flex flex-col sm:flex-row justify-center gap-3 shrink-0 w-full md:w-auto">
        <button
          type="button"
          onClick={onTrySample}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-base font-semibold leading-none text-on-primary bg-primary rounded-lg cursor-pointer transition-all duration-150 hover:brightness-110 active:translate-y-px shadow-[0_6px_20px_rgba(68,229,194,0.28)] border-0 whitespace-nowrap w-full sm:w-auto"
        >
          Try sample
        </button>
        <a
          href={downloadUrl}
          download
          className="bg-transparent hover:bg-primary/10 text-primary border border-primary/30 font-semibold text-[14.5px] px-5 py-2.5 rounded-lg active:scale-95 transition-all no-underline inline-flex items-center justify-center whitespace-nowrap w-full sm:w-auto"
        >
          Download sample
        </a>
      </div>
    </div>
  );
}
