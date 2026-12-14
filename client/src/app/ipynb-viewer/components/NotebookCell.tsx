"use client";

import type { NotebookCell } from "../types";
import MarkdownCell from "./MarkdownCell";
import CodeCell from "./CodeCell";
import RawCell from "./RawCell";

interface NotebookCellProps {
  cell: NotebookCell;
  cellNumber: number;
  language: string;
  collapsed: boolean;
  showCode: boolean;
  showOutputs: boolean;
  onToggleCollapse: () => void;
  searchQuery?: string;
}

export default function NotebookCell({
  cell,
  cellNumber,
  language,
  collapsed,
  showCode,
  showOutputs,
  onToggleCollapse,
  searchQuery,
}: NotebookCellProps) {
  if (cell.cell_type === "markdown") {
    return (
      <MarkdownCell
        cell={cell}
        cellNumber={cellNumber}
        collapsed={collapsed}
        onToggleCollapse={onToggleCollapse}
        searchQuery={searchQuery}
      />
    );
  }

  if (cell.cell_type === "code") {
    return (
      <CodeCell
        cell={cell}
        cellNumber={cellNumber}
        language={language}
        collapsed={collapsed}
        showCode={showCode}
        showOutputs={showOutputs}
        onToggleCollapse={onToggleCollapse}
        searchQuery={searchQuery}
      />
    );
  }

  if (cell.cell_type === "raw") {
    return (
      <RawCell
        cell={cell}
        cellNumber={cellNumber}
        collapsed={collapsed}
        onToggleCollapse={onToggleCollapse}
        searchQuery={searchQuery}
      />
    );
  }

  // Unknown / unsupported cell type — show as safe JSON preview
  return (
    <div
      id={cell.id}
      className="border-l-4 border-amber-500/40 bg-surface-container-lowest [html.light_&]:bg-white rounded-r-lg"
      aria-label={`Unsupported cell ${cellNumber}`}
    >
      <div className="px-3 py-1.5 border-b border-outline-variant/20">
        <span className="bg-amber-500/10 text-amber-600 dark:text-amber-400 px-2 py-0.5 rounded-full text-xs font-bold uppercase">
          Unsupported [{cellNumber}] - {String(cell.cell_type)}
        </span>
      </div>
      <div className="px-3 py-2">
        <p className="text-xs text-amber-700 dark:text-amber-500 mb-2">
          This cell uses an unsupported type. Showing safe JSON preview:
        </p>
        <pre className="text-xs font-mono whitespace-pre-wrap break-words m-0 text-on-surface-variant bg-surface-container p-2 rounded max-h-48 overflow-y-auto">
          {JSON.stringify(
            {
              cell_type: cell.cell_type,
              source: cell.rawSource,
              metadata: cell.metadata,
            },
            null,
            2,
          )}
        </pre>
      </div>
    </div>
  );
}
