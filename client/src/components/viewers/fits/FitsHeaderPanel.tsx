"use client";

import { useMemo, useState } from "react";
import type { FitsHeaderCard } from "@/utils/fits/types";

interface FitsHeaderPanelProps {
  header: FitsHeaderCard[];
}

export default function FitsHeaderPanel({ header }: FitsHeaderPanelProps) {
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    if (!search.trim()) return header;
    const q = search.toLowerCase();
    return header.filter(
      (c) =>
        c.keyword.toLowerCase().includes(q) ||
        (c.comment?.toLowerCase().includes(q) ?? false) ||
        (typeof c.value === "string" && c.value.toLowerCase().includes(q)),
    );
  }, [header, search]);

  return (
    <div className="rounded-lg border border-outline-variant bg-surface">
      {/* Search bar */}
      <div className="border-b border-outline-variant p-3">
        <div className="relative">
          <svg
            className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant"
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.3-4.3" />
          </svg>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by keyword, value, or comment..."
            className="w-full rounded-lg border border-outline-variant bg-background py-2 pl-9 pr-3 text-sm outline-none focus:border-primary"
          />
        </div>
        <p className="mt-2 text-xs text-on-surface-variant">
          {filtered.length} of {header.length} cards
        </p>
      </div>

      {/* Header cards table */}
      <div className="max-h-[60vh] overflow-auto">
        <table className="w-full text-xs">
          <thead className="sticky top-0 bg-surface">
            <tr className="border-b border-outline-variant text-left">
              <th className="px-3 py-2 font-semibold text-on-surface-variant">
                Keyword
              </th>
              <th className="px-3 py-2 font-semibold text-on-surface-variant">
                Value
              </th>
              <th className="px-3 py-2 font-semibold text-on-surface-variant">
                Comment
              </th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((card, i) => (
              <tr
                key={i}
                className="border-b border-outline-variant/30 hover:bg-surface-variant/5"
              >
                <td className="whitespace-nowrap px-3 py-1.5 font-mono font-medium text-on-surface">
                  {card.keyword || (
                    <span className="text-on-surface-variant/40">—</span>
                  )}
                </td>
                <td className="px-3 py-1.5 font-mono text-on-surface">
                  {card.isCommentary ? (
                    <span className="text-on-surface-variant/60">
                      {card.comment ?? ""}
                    </span>
                  ) : card.value === null ? (
                    <span className="text-on-surface-variant/40">—</span>
                  ) : typeof card.value === "boolean" ? (
                    <span
                      className={card.value ? "text-green-600" : "text-red-500"}
                    >
                      {card.value ? "T" : "F"}
                    </span>
                  ) : (
                    String(card.value)
                  )}
                </td>
                <td className="px-3 py-1.5 text-on-surface-variant">
                  {card.isCommentary ? "" : (card.comment ?? "")}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
