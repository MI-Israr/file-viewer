"use client";

import { useState, useMemo, useEffect, useRef } from "react";
import { MdContentCopy, MdCheck, MdSearch } from "react-icons/md";
import type { ParsedNotebook } from "../types";

interface RawNotebookViewProps {
  notebook: ParsedNotebook;
}

const MAX_RENDER_LINES = 5000;

export default function RawNotebookView({ notebook }: RawNotebookViewProps) {
  const [copied, setCopied] = useState(false);
  const [search, setSearch] = useState("");
  const [visibleLines, setVisibleLines] = useState(MAX_RENDER_LINES);
  const scrollRef = useRef<HTMLDivElement>(null);

  const rawJson = useMemo(
    () => JSON.stringify(notebook.raw, null, 2),
    [notebook.raw],
  );

  const allLines = useMemo(() => rawJson.split("\n"), [rawJson]);
  const lines = allLines.slice(0, visibleLines);
  const hasMore = allLines.length > visibleLines;

  // Reset visible lines when notebook changes
  useEffect(() => {
    setVisibleLines(MAX_RENDER_LINES);
  }, [notebook]);

  const handleScroll = () => {
    if (!scrollRef.current || !hasMore) return;
    const { scrollTop, scrollHeight, clientHeight } = scrollRef.current;
    if (scrollHeight - scrollTop - clientHeight < 200) {
      setVisibleLines((prev) =>
        Math.min(prev + MAX_RENDER_LINES, allLines.length),
      );
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(rawJson);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard not available
    }
  };

  const searchLower = search.toLowerCase().trim();

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-bold text-on-surface">Raw JSON</h3>
        <button
          onClick={handleCopy}
          className="text-xs text-on-surface-variant hover:text-primary transition-colors border-0 bg-transparent cursor-pointer flex items-center gap-1"
          aria-label="Copy raw JSON"
        >
          {copied ? (
            <MdCheck className="text-sm" />
          ) : (
            <MdContentCopy className="text-sm" />
          )}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>

      <div className="relative">
        <MdSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant text-base" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search raw JSON..."
          className="w-full bg-surface-container border border-outline-variant text-on-surface text-sm rounded-lg py-2 pl-9 pr-3 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
          aria-label="Search raw JSON"
        />
      </div>

      <div
        ref={scrollRef}
        onScroll={handleScroll}
        className="bg-surface-container border border-outline-variant/30 rounded-xl overflow-y-auto custom-scrollbar max-h-[60vh]"
      >
        <pre className="text-xs font-mono leading-relaxed p-3 m-0">
          {lines.map((line, idx) => {
            const matchesSearch =
              !searchLower || line.toLowerCase().includes(searchLower);
            return (
              <div
                key={idx}
                className={`flex ${matchesSearch ? "" : "opacity-20"}`}
              >
                <span className="text-on-surface-variant/40 select-none w-12 text-right pr-3 shrink-0">
                  {idx + 1}
                </span>
                <span className="flex-1 whitespace-pre">{line}</span>
              </div>
            );
          })}
        </pre>
        {hasMore && (
          <div className="text-center py-2 text-xs text-on-surface-variant italic">
            Showing {visibleLines} of {allLines.length} lines. Scroll to load
            more.
          </div>
        )}
      </div>
    </div>
  );
}
