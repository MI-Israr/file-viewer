"use client";

import { useState, useMemo, useRef, useEffect } from "react";
// @ts-ignore
import { FixedSizeList as List } from "react-window";
import ViewerShell from "./ViewerShell";
import {
  MdSearch,
  MdSearchOff,
  MdDownload,
  MdTableRows,
  MdInfo
} from "react-icons/md";

interface CsvViewerDashboardProps {
  data: {
    columns: string[];
    rows: any[][];
    delimiter?: string;
  };
  filename: string;
  filesize: number;
  fileObject: File | null;
  onBack: () => void;
  viewingSample?: boolean;
}

export default function CsvViewerDashboard({
  data,
  filename,
  filesize,
  fileObject,
  onBack,
  viewingSample = false,
}: CsvViewerDashboardProps) {
  const { columns, rows, delimiter } = data;
  const [searchQuery, setSearchQuery] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);
  const [containerHeight, setContainerHeight] = useState(500);

  useEffect(() => {
    if (!containerRef.current) return;

    const updateHeight = () => {
      if (containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        const headerEl = containerRef.current.querySelector(".sticky");
        const headerHeight = headerEl ? headerEl.getBoundingClientRect().height : 40;
        setContainerHeight(Math.max(150, rect.height - headerHeight));
      }
    };

    updateHeight();

    if (typeof ResizeObserver !== "undefined") {
      const observer = new ResizeObserver(updateHeight);
      observer.observe(containerRef.current);
      return () => observer.disconnect();
    }
  }, []);

  const handleExportCSV = () => {
    import("papaparse").then((Papa) => {
      const dataToUnparse = rows.map((row) => {
        const obj: Record<string, any> = {};
        columns.forEach((col, idx) => {
          obj[col] = row[idx];
        });
        return obj;
      });
      const csvStr = Papa.unparse({ fields: columns, data: dataToUnparse });
      const blob = new Blob([csvStr], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      const nameWithoutExt = filename.replace(/\.(csv|tsv)$/i, "");
      a.download = `${nameWithoutExt}_exported.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    });
  };

  // Filter records client-side
  const filteredRows = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return rows;

    return rows.filter((row) =>
      row.some((val) => val !== null && String(val).toLowerCase().includes(q))
    );
  }, [rows, searchQuery]);

  // Compute horizontal header and virtual cell sizes
  const columnsCount = columns.length;
  const colWidth = columnsCount <= 4 ? "flex-1 min-w-[150px]" : "w-[180px] shrink-0";
  const colWidthPx = 180;
  const totalWidth = columnsCount <= 4 ? "100%" : `${columnsCount * colWidthPx}px`;

  // Human readable delimiter
  const detectedDelimiterName = useMemo(() => {
    if (!delimiter) return "Auto-detected";
    if (delimiter === ",") return "Comma (,)";
    if (delimiter === "\t") return "Tab (\\t)";
    if (delimiter === ";") return "Semicolon (;)";
    if (delimiter === "|") return "Pipe (|)";
    return `Other ("${delimiter}")`;
  }, [delimiter]);

  const sidebarContent = (
    <div className="p-4 space-y-4 select-none">
      <div className="bg-surface border border-outline-variant/30 rounded-xl p-4 space-y-3">
        <div className="text-xs font-bold text-on-surface-variant uppercase tracking-wider font-label-mono flex items-center gap-1.5">
          <MdInfo className="text-primary text-sm" />
          <span>Properties</span>
        </div>
        <div className="space-y-2">
          <div className="flex justify-between text-xs border-b border-outline-variant/15 pb-2">
            <span className="text-on-surface-variant">Format:</span>
            <span className="font-semibold text-on-surface">
              {filename.toLowerCase().endsWith(".tsv") ? "TSV Spreadsheet" : "CSV Spreadsheet"}
            </span>
          </div>
          <div className="flex justify-between text-xs border-b border-outline-variant/15 pb-2">
            <span className="text-on-surface-variant">Delimiter:</span>
            <span className="font-semibold text-on-surface">{detectedDelimiterName}</span>
          </div>
          <div className="flex justify-between text-xs border-b border-outline-variant/15 pb-2">
            <span className="text-on-surface-variant">Rows count:</span>
            <span className="font-mono font-semibold text-on-surface">{rows.length.toLocaleString()}</span>
          </div>
          <div className="flex justify-between text-xs pb-1">
            <span className="text-on-surface-variant">Columns count:</span>
            <span className="font-mono font-semibold text-on-surface">{columns.length.toLocaleString()}</span>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <ViewerShell
      filename={filename}
      filesize={filesize}
      fileObject={fileObject}
      onBack={onBack}
      viewingSample={viewingSample}
      sidebarTitle="SPREADSHEET"
      statsText={`${rows.length.toLocaleString()} Rows`}
      sidebarContent={sidebarContent}
      exportLabel="Save as CSV"
      onExport={handleExportCSV}
      exportIcon={<MdDownload />}
    >
      <div className="flex-1 w-full h-full flex flex-col p-4 md:p-6 bg-surface-container-lowest overflow-hidden">
        {/* Results grid container */}
        <div
          id="csv-results-grid"
          className="flex-1 bg-surface-container-low border border-outline-variant/30 rounded-2xl p-4 md:p-5 flex flex-col overflow-hidden animate-fade-in relative min-h-0"
        >
          {/* Search & Actions Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 select-none">
            <div className="flex flex-col gap-1">
              <div className="text-xs font-bold text-on-surface-variant uppercase tracking-wider font-label-mono">
                Spreadsheet Browser
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] text-on-surface-variant font-mono bg-surface-container-high px-2 py-0.5 rounded">
                  {rows.length.toLocaleString()} rows
                </span>
                {searchQuery && (
                  <span className="text-[10px] text-primary font-mono bg-primary/10 px-2 py-0.5 rounded">
                    {filteredRows.length.toLocaleString()} matched
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-center gap-3">
              {/* Search Record Bar */}
              <div className="relative w-full sm:w-64">
                <MdSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant text-base select-none" />
                <input
                  type="text"
                  placeholder="Filter rows..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-surface border border-outline-variant text-on-surface text-xs rounded-lg py-1.5 pl-10 pr-8 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery("")}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-primary transition-colors bg-transparent border-0 cursor-pointer flex"
                    title="Clear filter"
                  >
                    <MdCloseIcon className="text-sm" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {rows.length === 0 ? (
            <div className="flex-grow flex flex-col items-center justify-center py-12 text-center bg-surface rounded-xl border border-outline-variant/25">
              <MdTableRows className="text-3xl text-on-surface-variant/40 mb-2 select-none" />
              <p className="text-xs text-on-surface-variant select-none">
                This spreadsheet file contains no rows of data.
              </p>
            </div>
          ) : searchQuery && filteredRows.length === 0 ? (
            <div className="flex-grow flex flex-col items-center justify-center py-12 text-center bg-surface rounded-xl border border-outline-variant/25">
              <MdSearchOff className="text-3xl text-on-surface-variant/40 mb-2 select-none" />
              <p className="text-xs text-on-surface-variant select-none">
                No records matched your search query.
              </p>
            </div>
          ) : (
            <div className="flex-1 flex flex-col min-h-0">
              {/* Results grid viewport */}
              <div
                ref={containerRef}
                className={`flex-1 overflow-x-auto ${filteredRows.length > 500 ? "overflow-y-hidden" : "overflow-y-auto"} custom-scrollbar border border-outline-variant/30 rounded-xl bg-surface relative min-h-0`}
              >
                <div style={{ width: totalWidth }} className="flex flex-col min-h-full">
                  {/* Sticky Table Header */}
                  <div className="flex bg-surface-container-high border-b border-outline-variant z-10 shrink-0 sticky top-0">
                    {columns.map((col, idx) => (
                      <div
                        key={col + "_" + idx}
                        className={`px-4 py-3 text-xs font-bold text-on-surface border-r border-outline-variant/25 truncate text-left font-mono ${colWidth}`}
                        title={col}
                      >
                        {col}
                      </div>
                    ))}
                  </div>

                  {/* Table Rows: Virtualized if > 500 records */}
                  {filteredRows.length <= 500 ? (
                    <div className="flex-grow">
                      {filteredRows.map((row, rowIdx) => (
                        <div
                          key={rowIdx}
                          className="flex border-b border-outline-variant/15 hover:bg-surface-container-high/30 items-center shrink-0"
                        >
                          {row.map((val, colIdx) => (
                            <div
                              key={colIdx}
                              className={`px-4 py-2.5 text-xs text-on-surface-variant font-mono truncate border-r border-outline-variant/10 ${colWidth}`}
                              title={val === null ? "NULL" : String(val)}
                            >
                              {val === null ? (
                                <span className="text-on-surface-variant/30 italic font-sans">NULL</span>
                              ) : (
                                String(val)
                              )}
                            </div>
                          ))}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="flex-grow min-h-0">
                      <List
                        height={Math.min(containerHeight, filteredRows.length * 36)}
                        itemCount={filteredRows.length}
                        itemSize={36}
                        width="100%"
                        className="custom-scrollbar"
                      >
                        {({ index, style }: { index: number; style: React.CSSProperties }) => {
                          const row = filteredRows[index];
                          return (
                            <div
                              style={style}
                              className="flex border-b border-outline-variant/15 hover:bg-surface-container-high/30 items-center"
                            >
                              {row.map((val, colIdx) => (
                                <div
                                  key={colIdx}
                                  className={`px-4 py-2 text-xs text-on-surface-variant font-mono truncate border-r border-outline-variant/10 ${colWidth}`}
                                  title={val === null ? "NULL" : String(val)}
                                >
                                  {val === null ? (
                                    <span className="text-on-surface-variant/30 italic font-sans">NULL</span>
                                  ) : (
                                    String(val)
                                  )}
                                </div>
                              ))}
                            </div>
                          );
                        }}
                      </List>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </ViewerShell>
  );
}

// Minimal icons fallback wrapper to avoid import crashes
function MdCloseIcon({ className }: { className?: string }) {
  return (
    <svg className={className} width="1em" height="1em" viewBox="0 0 24 24" fill="currentColor">
      <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/>
    </svg>
  );
}
