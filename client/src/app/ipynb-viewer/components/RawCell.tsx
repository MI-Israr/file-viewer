"use client";

import { useState } from "react";
import { MdContentCopy, MdCheck } from "react-icons/md";
import type { NotebookCell } from "../types";

interface RawCellProps {
  cell: NotebookCell;
  cellNumber: number;
  collapsed: boolean;
  onToggleCollapse: () => void;
  searchQuery?: string;
}

export default function RawCell({
  cell,
  cellNumber,
  collapsed,
  onToggleCollapse,
  searchQuery,
}: RawCellProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(cell.source);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard not available
    }
  };

  const rawFormat = (cell.metadata?.raw_notebook_format ||
    cell.metadata?.format) as string | undefined;

  return (
    <div
      id={cell.id}
      className="border-l-4 border-orange-500/40 dark:border-orange-400/40 bg-surface-container-lowest [html.light_&]:bg-white rounded-r-lg"
      aria-label={`Raw cell ${cellNumber}`}
    >
      <div className="flex items-center justify-between px-3 py-1.5 border-b border-outline-variant/20">
        <div className="flex items-center gap-2">
          <button
            onClick={onToggleCollapse}
            className="text-xs font-bold text-on-surface-variant uppercase tracking-wider hover:text-primary transition-colors border-0 bg-transparent cursor-pointer flex items-center gap-1"
            aria-expanded={!collapsed}
            aria-label={collapsed ? "Expand cell" : "Collapse cell"}
          >
            <svg
              className={`w-3 h-3 transition-transform ${collapsed ? "rotate-0" : "rotate-90"}`}
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
            >
              <polyline points="9 18 15 12 9 6" />
            </svg>
            <span className="bg-orange-500/10 text-orange-600 dark:text-orange-400 px-2 py-0.5 rounded-full">
              Raw [{cellNumber}]
            </span>
          </button>
          {rawFormat && (
            <span className="text-[10px] text-on-surface-variant/60 font-mono">
              format: {String(rawFormat)}
            </span>
          )}
        </div>
        <button
          onClick={handleCopy}
          className="text-xs text-on-surface-variant hover:text-primary transition-colors border-0 bg-transparent cursor-pointer flex items-center gap-1"
          aria-label="Copy raw source"
        >
          {copied ? (
            <MdCheck className="text-sm" />
          ) : (
            <MdContentCopy className="text-sm" />
          )}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      {!collapsed && (
        <div className="overflow-x-auto bg-surface-container-low dark:bg-[#1e1e1e] [html.light_&]:bg-[#f8f8f8]">
          <pre className="text-xs font-mono leading-relaxed p-3 m-0 whitespace-pre-wrap">
            <code>{highlightSearch(cell.source, searchQuery)}</code>
          </pre>
        </div>
      )}
    </div>
  );
}

function highlightSearch(text: string, query?: string): React.ReactNode {
  if (!query || !query.trim()) return text;
  const regex = new RegExp(`(${escapeRegex(query.trim())})`, "gi");
  const parts = text.split(regex);
  return parts.map((part, idx) =>
    regex.test(part) ? (
      <mark
        key={idx}
        style={{ background: "rgba(68,229,194,0.3)", borderRadius: "2px" }}
      >
        {part}
      </mark>
    ) : (
      <span key={idx}>{part}</span>
    ),
  );
}

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
