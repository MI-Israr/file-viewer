"use client";

import { useMemo } from "react";
import type { ParsedNotebook } from "../types";
import { detectLanguage } from "../utils/exportNotebookHtml";
import { LANGUAGE_HIGHLIGHT_MAP } from "../constants";

interface NotebookSummaryProps {
  notebook: ParsedNotebook;
  fileName: string;
  fileSize: number;
  processingTimeMs: number;
}

export default function NotebookSummary({
  notebook,
  fileName,
  fileSize,
  processingTimeMs,
}: NotebookSummaryProps) {
  const language = useMemo(() => detectLanguage(notebook), [notebook]);

  const stats = useMemo(() => {
    let markdownCells = 0;
    let codeCells = 0;
    let rawCells = 0;
    let cellsWithOutputs = 0;
    let totalOutputs = 0;
    let cellsWithErrors = 0;
    let embeddedImageCount = 0;

    const imageMimes = ["image/png", "image/jpeg", "image/gif", "image/webp"];

    for (const cell of notebook.cells) {
      if (cell.cell_type === "markdown") markdownCells++;
      else if (cell.cell_type === "code") {
        codeCells++;
        if (cell.outputs && cell.outputs.length > 0) {
          cellsWithOutputs++;
          totalOutputs += cell.outputs.length;
          for (const out of cell.outputs) {
            if (out.output_type === "error") cellsWithErrors++;
            if (out.data) {
              for (const mime of imageMimes) {
                if (out.data[mime]) embeddedImageCount++;
              }
            }
          }
        }
      } else if (cell.cell_type === "raw") {
        rawCells++;
      }
    }

    return {
      markdownCells,
      codeCells,
      rawCells,
      cellsWithOutputs,
      totalOutputs,
      cellsWithErrors,
      embeddedImageCount,
    };
  }, [notebook]);

  const kernelName = notebook.metadata?.kernelspec?.name || "Not specified";
  const displayName =
    notebook.metadata?.kernelspec?.display_name || "Not specified";
  const langVersion =
    notebook.metadata?.language_info?.version || "Not available";
  const highlightLang = LANGUAGE_HIGHLIGHT_MAP[language] || "plaintext";

  const formatSize = (bytes: number): string => {
    if (bytes === 0) return "0 B";
    const k = 1024;
    const sizes = ["B", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
  };

  const facts: { label: string; value: string }[] = [
    { label: "File name", value: fileName },
    { label: "File size", value: formatSize(fileSize) },
    {
      label: "Format version",
      value: `${notebook.nbformat}.${notebook.nbformat_minor}`,
    },
    { label: "Kernel", value: kernelName },
    { label: "Display name", value: displayName },
    { label: "Language", value: language },
    { label: "Language version", value: langVersion },
    { label: "Highlight", value: highlightLang },
    { label: "Total cells", value: String(notebook.cells.length) },
    { label: "Markdown cells", value: String(stats.markdownCells) },
    { label: "Code cells", value: String(stats.codeCells) },
    { label: "Raw cells", value: String(stats.rawCells) },
    { label: "Cells with outputs", value: String(stats.cellsWithOutputs) },
    { label: "Total saved outputs", value: String(stats.totalOutputs) },
    { label: "Cells with errors", value: String(stats.cellsWithErrors) },
    { label: "Embedded images", value: String(stats.embeddedImageCount) },
    { label: "Processing time", value: `${processingTimeMs}ms` },
  ];

  return (
    <div className="space-y-4">
      <div className="bg-surface-container border border-outline-variant/30 rounded-xl overflow-hidden">
        <div className="bg-primary text-on-primary text-xs font-semibold tracking-wider uppercase px-5 py-3 font-mono">
          Notebook Summary
        </div>
        <dl className="m-0 px-5 pt-3 pb-5 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1">
          {facts.map((fact, idx) => (
            <div
              key={idx}
              className="flex justify-between items-baseline gap-4 py-[7px] border-b border-outline-variant/20 last:border-b-0"
            >
              <dt className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider shrink-0">
                {fact.label}
              </dt>
              <dd className="text-[13px] text-on-surface font-mono text-right break-words max-w-[200px]">
                {fact.value}
              </dd>
            </div>
          ))}
        </dl>
      </div>
      {notebook.warnings.length > 0 && (
        <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-700 rounded-xl p-4">
          <h4 className="text-sm font-bold text-amber-800 dark:text-amber-400 mb-2">
            Parsing Warnings ({notebook.warnings.length})
          </h4>
          <ul className="space-y-1 text-xs text-amber-700 dark:text-amber-500">
            {notebook.warnings.map((w, idx) => (
              <li key={idx}>• {w}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
