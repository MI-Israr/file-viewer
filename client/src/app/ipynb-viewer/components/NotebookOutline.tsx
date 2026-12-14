"use client";

import { useMemo } from "react";
import type { ParsedNotebook } from "../types";
import { generateHeadingId } from "../utils/notebookSearch";

interface OutlineEntry {
  level: number;
  text: string;
  cellIndex: number;
  id: string;
}

interface NotebookOutlineProps {
  notebook: ParsedNotebook;
  onNavigate: (cellIndex: number) => void;
  activeCellIndex?: number;
}

export default function NotebookOutline({
  notebook,
  onNavigate,
  activeCellIndex,
}: NotebookOutlineProps) {
  const entries = useMemo(() => {
    const result: OutlineEntry[] = [];
    const existingIds = new Set<string>();

    for (const cell of notebook.cells) {
      if (cell.cell_type !== "markdown") continue;
      const lines = cell.source.split("\n");
      let inCodeBlock = false;

      for (const line of lines) {
        // Track code blocks — ignore headings inside code blocks
        if (line.match(/^```/)) {
          inCodeBlock = !inCodeBlock;
          continue;
        }
        if (inCodeBlock) continue;

        const match = line.match(/^(#{1,6})\s+(.+)$/);
        if (match) {
          const level = match[1].length;
          const text = match[2].trim();
          const id = generateHeadingId(text, existingIds);
          result.push({ level, text, cellIndex: cell.index, id });
        }
      }
    }

    return result;
  }, [notebook]);

  if (entries.length === 0) {
    return (
      <div className="p-6 text-center text-on-surface-variant text-sm">
        No Markdown headings were found in this notebook.
      </div>
    );
  }

  return (
    <nav className="space-y-0.5" aria-label="Notebook outline">
      <h3 className="text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-3 px-2">
        Outline
      </h3>
      <ul className="space-y-0.5 list-none p-0 m-0">
        {entries.map((entry, idx) => (
          <li key={idx}>
            <button
              onClick={() => onNavigate(entry.cellIndex)}
              className={`w-full text-left text-sm py-1.5 px-2 rounded-lg transition-colors border-0 cursor-pointer ${
                activeCellIndex === entry.cellIndex
                  ? "bg-primary/10 text-primary font-semibold"
                  : "text-on-surface-variant hover:bg-surface-container-high/60 hover:text-on-surface"
              }`}
              style={{ paddingLeft: `${0.5 + (entry.level - 1) * 0.75}rem` }}
              aria-label={`Heading level ${entry.level}: ${entry.text}`}
            >
              <span className="text-on-surface-variant/50 mr-1.5 font-mono text-xs">
                {"#".repeat(entry.level)}
              </span>
              {entry.text}
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
}
