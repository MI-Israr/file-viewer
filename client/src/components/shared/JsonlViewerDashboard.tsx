"use client";

import { useState, useMemo, useRef, useEffect } from "react";
// @ts-ignore - react-window ships its own types
import { FixedSizeList as List } from "react-window";
import ViewerShell from "./ViewerShell";
import {
  MdSearch,
  MdSearchOff,
  MdDownload,
  MdTableRows,
  MdViewModule,
  MdCode,
  MdError,
  MdInfo,
  MdExpandMore,
  MdExpandLess,
  MdContentCopy,
  MdFilterList,
  MdFilterAltOff,
  MdKeyboardArrowDown,
  MdFirstPage,
  MdChevronLeft,
  MdChevronRight,
  MdLastPage,
  MdLayers,
  MdCheckCircle,
} from "react-icons/md";
import type {
  JsonlParseResult,
  JsonlValidRecord,
  JsonlInvalidLine,
} from "@/workers/jsonl.worker";
import {
  type ColumnInfo,
  type ColumnFilter,
  type MaterializedRow,
  type SortDir,
  type FilterOp,
  detectColumns,
  materializeRows,
  applyFilters,
  rowMatchesSearch,
  sortRows,
  exportToJsonl,
  exportToCsv,
  exportErrorsCsv,
  exportErrorsText,
  isObjectDominant,
  valueToDisplay,
  valueToFullString,
  formatBytes,
  formatDuration,
  copyToClipboard,
  escapeHtml,
  FLATTEN_DEPTH_LIMIT,
} from "@/utils/jsonlUtils";

interface JsonlViewerDashboardProps {
  data: JsonlParseResult;
  filename: string;
  filesize: number;
  fileObject: File | null;
  onBack: () => void;
  viewingSample?: boolean;
}

type ViewMode = "table" | "cards" | "raw" | "errors";

const FILTER_OPS_BY_TYPE: Record<string, { op: FilterOp; label: string }[]> = {
  string: [
    { op: "contains", label: "Contains" },
    { op: "not_contains", label: "Does not contain" },
    { op: "equals", label: "Equals" },
    { op: "starts_with", label: "Starts with" },
    { op: "ends_with", label: "Ends with" },
    { op: "is_empty", label: "Is empty" },
    { op: "is_not_empty", label: "Is not empty" },
  ],
  number: [
    { op: "eq", label: "Equals" },
    { op: "gt", label: "Greater than" },
    { op: "lt", label: "Less than" },
    { op: "between", label: "Between" },
  ],
  boolean: [
    { op: "is_true", label: "True" },
    { op: "is_false", label: "False" },
  ],
  null: [
    { op: "is_null", label: "Is null" },
    { op: "is_not_null", label: "Is not null" },
    { op: "field_missing", label: "Field is missing" },
    { op: "field_exists", label: "Field exists" },
  ],
  mixed: [
    { op: "contains", label: "Contains" },
    { op: "equals", label: "Equals" },
    { op: "is_empty", label: "Is empty" },
    { op: "is_not_empty", label: "Is not empty" },
    { op: "is_null", label: "Is null" },
    { op: "is_not_null", label: "Is not null" },
  ],
  object: [{ op: "contains", label: "Contains" }],
  array: [{ op: "contains", label: "Contains" }],
};

const RAW_RENDER_LINE_LIMIT = 5000; // cap simultaneous raw-view lines for perf

export default function JsonlViewerDashboard({
  data,
  filename,
  filesize,
  fileObject,
  onBack,
  viewingSample = false,
}: JsonlViewerDashboardProps) {
  const {
    valid,
    invalid,
    totalLines,
    emptyLines,
    validCount,
    invalidCount,
    parseTimeMs,
    isLikelyJsonArray,
  } = data;

  const objectDominant = useMemo(() => isObjectDominant(valid), [valid]);
  const [view, setView] = useState<ViewMode>(
    objectDominant ? "table" : "table",
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [flatten, setFlatten] = useState(true);
  const [sortColumn, setSortColumn] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<SortDir>("asc");
  const [filters, setFilters] = useState<ColumnFilter[]>([]);
  const [showFilterPanel, setShowFilterPanel] = useState(false);
  const [hiddenColumns, setHiddenColumns] = useState<Set<string>>(new Set());
  const [showColumnToggle, setShowColumnToggle] = useState(false);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [copyFeedback, setCopyFeedback] = useState<string | null>(null);
  const [rawJumpLine, setRawJumpLine] = useState("");
  const [errorSearch, setErrorSearch] = useState("");
  const [activeErrorIdx, setActiveErrorIdx] = useState(0);

  const exportMenuRef = useRef<HTMLDivElement>(null);
  const columnToggleRef = useRef<HTMLDivElement>(null);
  const tableContainerRef = useRef<HTMLDivElement>(null);
  const [tableHeight, setTableHeight] = useState(500);
  const [cardsPage, setCardsPage] = useState(0);
  const CARDS_PER_PAGE = 24;

  // Debounce search to avoid freezing on large datasets
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(searchQuery), 200);
    return () => clearTimeout(t);
  }, [searchQuery]);

  // Reset paging/selection when data changes
  useEffect(() => {
    setCardsPage(0);
    setActiveErrorIdx(0);
    setFilters([]);
    setSortColumn(null);
    setHiddenColumns(new Set());
  }, [filename, filesize]);

  // Close menus on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (
        exportMenuRef.current &&
        !exportMenuRef.current.contains(e.target as Node)
      ) {
        setExportMenuOpen(false);
      }
      if (
        columnToggleRef.current &&
        !columnToggleRef.current.contains(e.target as Node)
      ) {
        setShowColumnToggle(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  // Measure table viewport height
  useEffect(() => {
    if (!tableContainerRef.current || view !== "table") return;
    const update = () => {
      if (tableContainerRef.current) {
        const rect = tableContainerRef.current.getBoundingClientRect();
        const header = tableContainerRef.current.querySelector(
          ".jsonl-table-header",
        );
        const headerH = header ? header.getBoundingClientRect().height : 40;
        setTableHeight(Math.max(150, rect.height - headerH));
      }
    };
    update();
    if (typeof ResizeObserver !== "undefined") {
      const obs = new ResizeObserver(update);
      obs.observe(tableContainerRef.current);
      return () => obs.disconnect();
    }
  }, [view]);

  /* ---------------------------------------------------------------- */
  /*  Column detection + row materialization                          */
  /* ---------------------------------------------------------------- */
  const columns: ColumnInfo[] = useMemo(
    () => detectColumns(valid, flatten),
    [valid, flatten],
  );

  const visibleColumns = useMemo(
    () => columns.filter((c) => !hiddenColumns.has(c.key)),
    [columns, hiddenColumns],
  );

  const allRows: MaterializedRow[] = useMemo(
    () => materializeRows(valid, columns, flatten),
    [valid, columns, flatten],
  );

  /* ---------------------------------------------------------------- */
  /*  Search + filter + sort pipeline                                 */
  /* ---------------------------------------------------------------- */
  const filteredRows = useMemo(() => {
    let r = allRows;
    if (debouncedSearch)
      r = r.filter((row) => rowMatchesSearch(row, debouncedSearch));
    if (filters.length > 0) r = applyFilters(r, filters);
    if (sortColumn) r = sortRows(r, sortColumn, sortDir);
    return r;
  }, [allRows, debouncedSearch, filters, sortColumn, sortDir]);

  /* ---------------------------------------------------------------- */
  /*  Errors filtering                                                */
  /* ---------------------------------------------------------------- */
  const filteredErrors = useMemo(() => {
    const q = errorSearch.toLowerCase().trim();
    if (!q) return invalid;
    return invalid.filter(
      (e) =>
        e.error.toLowerCase().includes(q) ||
        e.raw.toLowerCase().includes(q) ||
        String(e.line).includes(q),
    );
  }, [invalid, errorSearch]);

  /* ---------------------------------------------------------------- */
  /*  Toolbar handlers                                                */
  /* ---------------------------------------------------------------- */
  const flashCopy = (msg: string) => {
    setCopyFeedback(msg);
    setTimeout(() => setCopyFeedback(null), 1500);
  };

  const handleSort = (colKey: string) => {
    if (sortColumn === colKey) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortColumn(colKey);
      setSortDir("asc");
    }
  };

  const handleCopyValue = async (val: unknown) => {
    const ok = await copyToClipboard(valueToFullString(val));
    flashCopy(ok ? "Copied" : "Copy failed");
  };

  const handleCopyRecord = async (rec: JsonlValidRecord) => {
    const ok = await copyToClipboard(valueToFullString(rec.value));
    flashCopy(ok ? "Record copied" : "Copy failed");
  };

  const handleCopyLine = async (line: JsonlInvalidLine) => {
    const ok = await copyToClipboard(line.raw);
    flashCopy(ok ? "Line copied" : "Copy failed");
  };

  /* ---------------------------------------------------------------- */
  /*  Export handlers                                                 */
  /* ---------------------------------------------------------------- */
  const downloadBlob = (content: string, mime: string, suffix: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    const base = filename.replace(/\.(jsonl|ndjson)$/i, "") || "jsonl-export";
    a.download = `${base}_${suffix}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // Map filtered rows back to their source records for export
  const filteredRecords: JsonlValidRecord[] = useMemo(
    () => filteredRows.map((r) => r.record),
    [filteredRows],
  );

  const handleExportVisibleJsonl = () => {
    setExportMenuOpen(false);
    downloadBlob(
      exportToJsonl(filteredRecords),
      "application/x-ndjson;charset=utf-8;",
      "filtered.jsonl",
    );
  };
  const handleExportAllJsonl = () => {
    setExportMenuOpen(false);
    downloadBlob(
      exportToJsonl(valid),
      "application/x-ndjson;charset=utf-8;",
      "valid.jsonl",
    );
  };
  const handleExportVisibleCsv = () => {
    setExportMenuOpen(false);
    const cols = visibleColumns.map((c) => c.key);
    downloadBlob(
      exportToCsv(filteredRecords, cols, flatten),
      "text/csv;charset=utf-8;",
      "filtered.csv",
    );
  };
  const handleExportErrorsCsv = () => {
    setExportMenuOpen(false);
    downloadBlob(
      exportErrorsCsv(invalid),
      "text/csv;charset=utf-8;",
      "errors.csv",
    );
  };
  const handleExportErrorsText = () => {
    setExportMenuOpen(false);
    downloadBlob(
      exportErrorsText(invalid),
      "text/plain;charset=utf-8;",
      "errors.txt",
    );
  };

  /* ---------------------------------------------------------------- */
  /*  Raw view helpers                                                */
  /* ---------------------------------------------------------------- */
  const rawLines = useMemo(() => {
    // Reconstruct raw lines from valid + invalid records, ordered by line number.
    // We avoid holding the entire file text in memory twice by using the raw
    // snippets already stored on each record. Empty lines are represented as "".
    const map = new Map<number, string>();
    for (const r of valid) map.set(r.line, r.raw);
    for (const e of invalid) map.set(e.line, e.raw);
    const maxLine = totalLines;
    const out: { line: number; text: string; invalid: boolean }[] = [];
    const invalidSet = new Set(invalid.map((e) => e.line));
    // Only render up to RAW_RENDER_LINE_LIMIT lines at a time for performance
    const limit = Math.min(maxLine, RAW_RENDER_LINE_LIMIT);
    for (let i = 1; i <= limit; i++) {
      out.push({ line: i, text: map.get(i) ?? "", invalid: invalidSet.has(i) });
    }
    return out;
  }, [valid, invalid, totalLines]);

  const handleJumpToLine = (e: React.FormEvent) => {
    e.preventDefault();
    const n = parseInt(rawJumpLine, 10);
    if (!Number.isFinite(n)) return;
    const el = document.getElementById(`raw-line-${n}`);
    if (el) {
      el.scrollIntoView({ block: "center", behavior: "smooth" });
      el.classList.add("ring-2", "ring-primary");
      setTimeout(() => el.classList.remove("ring-2", "ring-primary"), 1500);
    }
  };

  const jumpToError = (idx: number) => {
    const list = filteredErrors;
    if (list.length === 0) return;
    const wrapped = ((idx % list.length) + list.length) % list.length;
    setActiveErrorIdx(wrapped);
    const el = document.getElementById(`error-row-${wrapped}`);
    if (el) el.scrollIntoView({ block: "center", behavior: "smooth" });
  };

  /* ---------------------------------------------------------------- */
  /*  Sidebar content                                                 */
  /* ---------------------------------------------------------------- */
  const sidebarContent = (
    <div className="p-4 space-y-4 select-none overflow-y-auto h-full custom-scrollbar">
      <div className="bg-surface border border-outline-variant/30 rounded-xl p-4 space-y-3">
        <div className="text-xs font-bold text-on-surface-variant uppercase tracking-wider font-label-mono flex items-center gap-1.5">
          <MdInfo className="text-primary text-sm" />
          <span>File Summary</span>
        </div>
        <div className="space-y-2 text-xs">
          <SummaryRow label="File size" value={formatBytes(filesize)} />
          <SummaryRow label="Total lines" value={totalLines.toLocaleString()} />
          <SummaryRow
            label="Valid records"
            value={validCount.toLocaleString()}
            valueClass="text-primary"
          />
          <SummaryRow
            label="Invalid lines"
            value={invalidCount.toLocaleString()}
            valueClass={invalidCount > 0 ? "text-error" : ""}
          />
          <SummaryRow label="Empty lines" value={emptyLines.toLocaleString()} />
          <SummaryRow label="Columns" value={columns.length.toLocaleString()} />
          {parseTimeMs > 0 && (
            <SummaryRow
              label="Parse time"
              value={formatDuration(parseTimeMs)}
            />
          )}
        </div>
      </div>

      {isLikelyJsonArray && (
        <div className="bg-orange-500/10 border-l-4 border-orange-500 rounded-r-xl p-3 text-xs text-on-surface-variant leading-relaxed">
          <p className="font-semibold text-orange-500 mb-1">
            Standard JSON array detected
          </p>
          <p>
            This file looks like a single JSON array spread across multiple
            lines. JSONL expects one complete JSON value per line. Try
            reformatting it with one array element per line.
          </p>
        </div>
      )}

      <div className="bg-surface border border-outline-variant/30 rounded-xl p-4 space-y-3">
        <div className="text-xs font-bold text-on-surface-variant uppercase tracking-wider font-label-mono">
          Options
        </div>
        <label className="flex items-center gap-2 text-xs text-on-surface cursor-pointer">
          <input
            type="checkbox"
            checked={flatten}
            onChange={(e) => setFlatten(e.target.checked)}
            className="accent-primary w-4 h-4 cursor-pointer"
          />
          <span>Flatten nested objects (dot notation)</span>
        </label>
        <p className="text-[10px] text-on-surface-variant/70 leading-relaxed">
          Max depth: {FLATTEN_DEPTH_LIMIT}. Arrays are kept as JSON values to
          avoid column explosion.
        </p>
      </div>
    </div>
  );

  /* ---------------------------------------------------------------- */
  /*  Render                                                          */
  /* ---------------------------------------------------------------- */
  const exportMenu = (
    <div className="relative" ref={exportMenuRef}>
      <button
        onClick={() => setExportMenuOpen((v) => !v)}
        className="flex items-center gap-1.5 border border-primary text-primary hover:bg-primary/10 font-bold px-3 py-2 rounded-lg text-sm active:scale-[0.98] transition-all cursor-pointer bg-transparent"
        aria-haspopup="menu"
        aria-expanded={exportMenuOpen}
      >
        <MdDownload className="text-base" />
        <span>Export</span>
        <MdKeyboardArrowDown
          className={`text-lg transition-transform ${exportMenuOpen ? "rotate-180" : ""}`}
        />
      </button>
      {exportMenuOpen && (
        <div className="absolute right-0 mt-2 w-64 bg-surface-container border border-outline-variant/40 rounded-xl shadow-xl z-50 py-1.5 animate-in fade-in slide-in-from-top-2 duration-150">
          <button
            onClick={handleExportVisibleJsonl}
            className="export-menu-item"
          >
            <MdDownload className="text-base text-on-surface-variant" />
            <span>Filtered records as JSONL</span>
          </button>
          <button onClick={handleExportAllJsonl} className="export-menu-item">
            <MdDownload className="text-base text-on-surface-variant" />
            <span>All valid records as JSONL</span>
          </button>
          <button onClick={handleExportVisibleCsv} className="export-menu-item">
            <MdDownload className="text-base text-on-surface-variant" />
            <span>Filtered records as CSV</span>
          </button>
          <div className="my-1 border-t border-outline-variant/30" />
          <button
            onClick={handleExportErrorsCsv}
            disabled={invalid.length === 0}
            className="export-menu-item disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <MdError className="text-base text-error" />
            <span>Error report as CSV</span>
          </button>
          <button
            onClick={handleExportErrorsText}
            disabled={invalid.length === 0}
            className="export-menu-item disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <MdError className="text-base text-error" />
            <span>Error report as text</span>
          </button>
        </div>
      )}
    </div>
  );

  return (
    <ViewerShell
      filename={filename}
      filesize={filesize}
      fileObject={fileObject}
      onBack={onBack}
      viewingSample={viewingSample}
      sidebarTitle="JSONL"
      statsText={`${validCount.toLocaleString()} Records`}
      sidebarContent={sidebarContent}
      exportLabel="Export"
      onExport={handleExportVisibleJsonl}
      exportIcon={<MdDownload />}
    >
      <div className="flex-1 w-full h-full flex flex-col p-4 md:p-6 bg-surface-container-lowest overflow-hidden">
        {/* Toolbar */}
        <div className="flex flex-col gap-3 mb-4 select-none">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            {/* View tabs */}
            <div className="flex items-center gap-1 overflow-x-auto no-scrollbar -mx-1 px-1">
              <ViewTab
                active={view === "table"}
                onClick={() => setView("table")}
                icon={<MdTableRows />}
                label="Table"
              />
              <ViewTab
                active={view === "cards"}
                onClick={() => setView("cards")}
                icon={<MdViewModule />}
                label="Cards"
              />
              <ViewTab
                active={view === "raw"}
                onClick={() => setView("raw")}
                icon={<MdCode />}
                label="Raw"
              />
              <ViewTab
                active={view === "errors"}
                onClick={() => setView("errors")}
                icon={<MdError />}
                label="Errors"
                badge={
                  invalidCount > 0 ? invalidCount.toLocaleString() : undefined
                }
                badgeClass="bg-error/20 text-error"
              />
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {/* Search */}
              <div className="relative w-full sm:w-64">
                <MdSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant text-base select-none" />
                <input
                  type="text"
                  placeholder="Search records..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-surface border border-outline-variant text-on-surface text-xs rounded-lg py-1.5 pl-10 pr-8 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all"
                  aria-label="Search records"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery("")}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-primary transition-colors bg-transparent border-0 cursor-pointer"
                    title="Clear search"
                    aria-label="Clear search"
                  >
                    <MdSearchOff className="text-sm" />
                  </button>
                )}
              </div>

              {/* Filter toggle */}
              <button
                onClick={() => setShowFilterPanel((v) => !v)}
                className={`flex items-center gap-1.5 border font-bold px-3 py-2 rounded-lg text-sm transition-all cursor-pointer ${
                  filters.length > 0
                    ? "border-primary text-primary bg-primary/10"
                    : "border-outline-variant text-on-surface-variant hover:bg-surface-container-high/60 bg-transparent"
                }`}
                title="Column filters"
              >
                <MdFilterList className="text-base" />
                <span className="hidden sm:inline">Filter</span>
                {filters.length > 0 && (
                  <span className="text-[10px] bg-primary text-on-primary rounded-full px-1.5 py-0.5 font-mono">
                    {filters.length}
                  </span>
                )}
              </button>

              {exportMenu}
            </div>
          </div>

          {/* Result count line */}
          <div className="flex items-center gap-2 text-[10px] text-on-surface-variant font-mono">
            <span className="bg-surface-container-high px-2 py-0.5 rounded">
              {validCount.toLocaleString()} valid
            </span>
            {searchQuery || filters.length > 0 ? (
              <span className="text-primary bg-primary/10 px-2 py-0.5 rounded">
                {filteredRows.length.toLocaleString()} matched
              </span>
            ) : null}
            {invalidCount > 0 && (
              <span className="text-error bg-error/10 px-2 py-0.5 rounded">
                {invalidCount.toLocaleString()} invalid
              </span>
            )}
            {copyFeedback && (
              <span className="text-primary bg-primary/10 px-2 py-0.5 rounded ml-auto animate-in fade-in">
                {copyFeedback}
              </span>
            )}
          </div>
        </div>

        {/* Filter panel */}
        {showFilterPanel && (
          <FilterPanel
            columns={columns}
            filters={filters}
            onChange={setFilters}
            onClose={() => setShowFilterPanel(false)}
          />
        )}

        {/* Views */}
        <div className="flex-1 min-h-0 overflow-hidden flex flex-col">
          {view === "table" && (
            <TableView
              rows={filteredRows}
              columns={visibleColumns}
              allColumns={columns}
              sortColumn={sortColumn}
              sortDir={sortDir}
              onSort={handleSort}
              onCopyValue={handleCopyValue}
              containerRef={tableContainerRef}
              tableHeight={tableHeight}
              showColumnToggle={showColumnToggle}
              onToggleColumnToggle={() => setShowColumnToggle((v) => !v)}
              columnToggleRef={columnToggleRef}
              hiddenColumns={hiddenColumns}
              onToggleColumn={(key) =>
                setHiddenColumns((prev) => {
                  const next = new Set(prev);
                  if (next.has(key)) next.delete(key);
                  else next.add(key);
                  return next;
                })
              }
              searchQuery={debouncedSearch}
            />
          )}

          {view === "cards" && (
            <CardsView
              rows={filteredRows}
              page={cardsPage}
              onPageChange={setCardsPage}
              pageSize={CARDS_PER_PAGE}
              onCopyRecord={handleCopyRecord}
            />
          )}

          {view === "raw" && (
            <RawView
              lines={rawLines}
              totalLines={totalLines}
              jumpLine={rawJumpLine}
              onJumpLineChange={setRawJumpLine}
              onJump={handleJumpToLine}
              onCopyLine={async (text) => {
                const ok = await copyToClipboard(text);
                flashCopy(ok ? "Line copied" : "Copy failed");
              }}
              renderLimit={RAW_RENDER_LINE_LIMIT}
            />
          )}

          {view === "errors" && (
            <ErrorsView
              errors={filteredErrors}
              errorSearch={errorSearch}
              onSearchChange={setErrorSearch}
              activeIdx={activeErrorIdx}
              onPrev={() => jumpToError(activeErrorIdx - 1)}
              onNext={() => jumpToError(activeErrorIdx + 1)}
              onCopyLine={handleCopyLine}
              onJumpToRaw={(line) => {
                setView("raw");
                setRawJumpLine(String(line));
                setTimeout(() => {
                  const el = document.getElementById(`raw-line-${line}`);
                  if (el)
                    el.scrollIntoView({ block: "center", behavior: "smooth" });
                }, 100);
              }}
              onExportCsv={handleExportErrorsCsv}
              onExportText={handleExportErrorsText}
            />
          )}
        </div>
      </div>

      <style>{`
        .export-menu-item {
          width: 100%;
          text-align: left;
          display: flex;
          align-items: center;
          gap: 0.5rem;
          padding: 0.625rem 1rem;
          font-size: 0.8125rem;
          color: var(--color-on-surface, #e6e9ec);
          background: transparent;
          border: 0;
          cursor: pointer;
          transition: background-color 0.15s;
        }
        .export-menu-item:hover {
          background: rgba(255,255,255,0.05);
        }
      `}</style>
    </ViewerShell>
  );
}

/* ================================================================== */
/*  Small subcomponents                                                */
/* ================================================================== */

function SummaryRow({
  label,
  value,
  valueClass = "",
}: {
  label: string;
  value: string;
  valueClass?: string;
}) {
  return (
    <div className="flex justify-between border-b border-outline-variant/15 pb-2 last:border-b-0 last:pb-0">
      <span className="text-on-surface-variant">{label}:</span>
      <span className={`font-mono font-semibold text-on-surface ${valueClass}`}>
        {value}
      </span>
    </div>
  );
}

function ViewTab({
  active,
  onClick,
  icon,
  label,
  badge,
  badgeClass = "bg-primary/20 text-primary",
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
  badge?: string;
  badgeClass?: string;
}) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-semibold transition-all cursor-pointer border-0 shrink-0 ${
        active
          ? "bg-primary text-on-primary shadow-[0_4px_12px_rgba(68,229,194,0.18)]"
          : "bg-surface-container-high/40 text-on-surface-variant hover:bg-surface-container-high/70"
      }`}
      aria-pressed={active}
    >
      <span className="text-base">{icon}</span>
      <span>{label}</span>
      {badge && (
        <span
          className={`text-[10px] font-mono px-1.5 py-0.5 rounded-full ${active ? "bg-on-primary/20 text-on-primary" : badgeClass}`}
        >
          {badge}
        </span>
      )}
    </button>
  );
}

/* ================================================================== */
/*  Table view                                                         */
/* ================================================================== */

interface TableViewProps {
  rows: MaterializedRow[];
  columns: ColumnInfo[];
  allColumns: ColumnInfo[];
  sortColumn: string | null;
  sortDir: SortDir;
  onSort: (col: string) => void;
  onCopyValue: (val: unknown) => void;
  containerRef: React.RefObject<HTMLDivElement | null>;
  tableHeight: number;
  showColumnToggle: boolean;
  onToggleColumnToggle: () => void;
  columnToggleRef: React.RefObject<HTMLDivElement | null>;
  hiddenColumns: Set<string>;
  onToggleColumn: (key: string) => void;
  searchQuery: string;
}

function TableView(props: TableViewProps) {
  const {
    rows,
    columns,
    allColumns,
    sortColumn,
    sortDir,
    onSort,
    onCopyValue,
    containerRef,
    tableHeight,
    showColumnToggle,
    onToggleColumnToggle,
    columnToggleRef,
    hiddenColumns,
    onToggleColumn,
    searchQuery,
  } = props;

  const colWidthPx = 180;
  const lineColWidthPx = 80;
  const totalWidth = lineColWidthPx + columns.length * colWidthPx;

  if (rows.length === 0) {
    return (
      <div className="flex-grow flex flex-col items-center justify-center py-12 text-center bg-surface rounded-xl border border-outline-variant/25">
        {searchQuery ? (
          <>
            <MdSearchOff className="text-3xl text-on-surface-variant/40 mb-2 select-none" />
            <p className="text-xs text-on-surface-variant">
              No records matched your search.
            </p>
          </>
        ) : (
          <>
            <MdTableRows className="text-3xl text-on-surface-variant/40 mb-2 select-none" />
            <p className="text-xs text-on-surface-variant">
              No valid records to display.
            </p>
          </>
        )}
      </div>
    );
  }

  const renderHeader = () => (
    <div className="jsonl-table-header flex bg-surface-container-high border-b border-outline-variant z-30 shrink-0 sticky top-0">
      <div
        className="px-3 py-3 text-xs font-bold text-on-surface border-r border-outline-variant/25 text-left font-mono sticky left-0 bg-surface-container-high z-40"
        style={{ width: lineColWidthPx, minWidth: lineColWidthPx }}
      >
        Line
      </div>
      {columns.map((col) => (
        <button
          key={col.key}
          onClick={() => onSort(col.key)}
          className={`px-4 py-3 text-xs font-bold text-on-surface border-r border-outline-variant/25 truncate text-left font-mono flex items-center gap-1 cursor-pointer hover:bg-surface-container-highest/60 transition-colors ${
            sortColumn === col.key ? "text-primary" : ""
          }`}
          style={{ width: colWidthPx, minWidth: colWidthPx }}
          title={col.key}
        >
          <span className="truncate">{col.key}</span>
          {sortColumn === col.key && (
            <span className="text-primary text-[10px]">
              {sortDir === "asc" ? "▲" : "▼"}
            </span>
          )}
        </button>
      ))}
    </div>
  );

  const renderRow = (row: MaterializedRow, style?: React.CSSProperties) => (
    <div
      key={`row-${row.line}-${row.recordNumber}`}
      style={style}
      className="flex border-b border-outline-variant/15 hover:bg-surface-container-high/30 items-center shrink-0 group"
    >
      <div
        className="px-3 py-2 text-xs text-on-surface-variant font-mono border-r border-outline-variant/10 sticky left-0 bg-surface group-hover:bg-surface-container-high/30 z-20"
        style={{ width: lineColWidthPx, minWidth: lineColWidthPx }}
      >
        {row.line}
      </div>
      {columns.map((col) => {
        const val = row.cells[col.key];
        const present = col.key in row.cells;
        return (
          <div
            key={col.key}
            className="px-4 py-2 text-xs text-on-surface-variant font-mono truncate border-r border-outline-variant/10 relative"
            style={{ width: colWidthPx, minWidth: colWidthPx }}
            title={present ? valueToFullString(val) : "(missing)"}
          >
            {!present ? (
              <span className="text-on-surface-variant/25 italic font-sans">
                —
              </span>
            ) : val === null ? (
              <span className="text-on-surface-variant/40 italic font-sans">
                null
              </span>
            ) : typeof val === "boolean" ? (
              <span
                className={val ? "text-primary" : "text-on-surface-variant"}
              >
                {String(val)}
              </span>
            ) : (
              <span>{valueToDisplay(val)}</span>
            )}
            <button
              onClick={() => onCopyValue(val)}
              className="absolute right-1 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity bg-surface-container-high/80 rounded p-0.5 cursor-pointer border-0 text-on-surface-variant hover:text-primary"
              title="Copy value"
              aria-label="Copy value"
            >
              <MdContentCopy className="text-xs" />
            </button>
          </div>
        );
      })}
    </div>
  );

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-surface-container-low border border-outline-variant/30 rounded-2xl p-4 md:p-5 overflow-hidden">
      {/* Column toggle + copy record hint */}
      <div className="flex items-center justify-between mb-3 select-none">
        <div className="text-[10px] text-on-surface-variant font-mono">
          {rows.length.toLocaleString()} rows · {columns.length} columns
        </div>
        <div className="relative" ref={columnToggleRef}>
          <button
            onClick={onToggleColumnToggle}
            className="flex items-center gap-1 text-xs text-on-surface-variant hover:text-primary bg-transparent border-0 cursor-pointer"
            title="Show / hide columns"
          >
            <MdLayers className="text-sm" />
            <span className="hidden sm:inline">Columns</span>
            <MdKeyboardArrowDown
              className={`text-base transition-transform ${showColumnToggle ? "rotate-180" : ""}`}
            />
          </button>
          {showColumnToggle && (
            <div className="absolute right-0 mt-2 w-64 max-h-72 overflow-y-auto bg-surface-container border border-outline-variant/40 rounded-xl shadow-xl z-50 py-1.5 custom-scrollbar">
              {allColumns.map((col) => (
                <label
                  key={col.key}
                  className="flex items-center gap-2 px-4 py-2 text-xs text-on-surface hover:bg-surface-container-high/60 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={!hiddenColumns.has(col.key)}
                    onChange={() => onToggleColumn(col.key)}
                    className="accent-primary w-4 h-4 cursor-pointer"
                  />
                  <span className="truncate font-mono">{col.key}</span>
                  <span className="ml-auto text-[10px] text-on-surface-variant/60">
                    {col.count}
                  </span>
                </label>
              ))}
            </div>
          )}
        </div>
      </div>

      <div
        ref={containerRef}
        className={`flex-1 overflow-x-auto ${rows.length > 500 ? "overflow-y-hidden" : "overflow-y-auto"} custom-scrollbar border border-outline-variant/30 rounded-xl bg-surface relative min-h-0`}
      >
        <div
          style={{ width: totalWidth, minWidth: "100%" }}
          className="flex flex-col min-h-full"
        >
          {renderHeader()}
          {rows.length <= 500 ? (
            <div>{rows.map((r) => renderRow(r))}</div>
          ) : (
            <List
              height={Math.min(tableHeight, rows.length * 36)}
              itemCount={rows.length}
              itemSize={36}
              width={totalWidth}
              className="custom-scrollbar"
            >
              {({
                index,
                style,
              }: {
                index: number;
                style: React.CSSProperties;
              }) => renderRow(rows[index], style)}
            </List>
          )}
        </div>
      </div>
    </div>
  );
}

/* ================================================================== */
/*  Cards view                                                         */
/* ================================================================== */

interface CardsViewProps {
  rows: MaterializedRow[];
  page: number;
  onPageChange: (p: number) => void;
  pageSize: number;
  onCopyRecord: (rec: JsonlValidRecord) => void;
}

function CardsView({
  rows,
  page,
  onPageChange,
  pageSize,
  onCopyRecord,
}: CardsViewProps) {
  const totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
  const safePage = Math.min(page, totalPages - 1);
  const start = safePage * pageSize;
  const pageRows = rows.slice(start, start + pageSize);

  if (rows.length === 0) {
    return (
      <div className="flex-grow flex flex-col items-center justify-center py-12 text-center bg-surface rounded-xl border border-outline-variant/25">
        <MdViewModule className="text-3xl text-on-surface-variant/40 mb-2 select-none" />
        <p className="text-xs text-on-surface-variant">
          No records to display as cards.
        </p>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-surface-container-low border border-outline-variant/30 rounded-2xl p-4 md:p-5 overflow-hidden">
      <div className="flex-1 overflow-y-auto custom-scrollbar">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {pageRows.map((row) => (
            <CardItem
              key={`${row.line}-${row.recordNumber}`}
              row={row}
              onCopyRecord={onCopyRecord}
            />
          ))}
        </div>
      </div>
      {/* Pagination */}
      <div className="flex items-center justify-between gap-2 pt-3 mt-3 border-t border-outline-variant/30 select-none">
        <span className="text-[10px] text-on-surface-variant font-mono">
          {start + 1}–{Math.min(start + pageSize, rows.length)} of{" "}
          {rows.length.toLocaleString()}
        </span>
        <div className="flex items-center gap-1">
          <button
            onClick={() => onPageChange(0)}
            disabled={safePage === 0}
            className="p-1.5 rounded text-on-surface-variant hover:bg-surface-container-high/60 disabled:opacity-30 disabled:cursor-not-allowed bg-transparent border-0 cursor-pointer"
            aria-label="First page"
          >
            <MdFirstPage />
          </button>
          <button
            onClick={() => onPageChange(safePage - 1)}
            disabled={safePage === 0}
            className="p-1.5 rounded text-on-surface-variant hover:bg-surface-container-high/60 disabled:opacity-30 disabled:cursor-not-allowed bg-transparent border-0 cursor-pointer"
            aria-label="Previous page"
          >
            <MdChevronLeft />
          </button>
          <span className="text-xs text-on-surface-variant font-mono px-2">
            {safePage + 1} / {totalPages}
          </span>
          <button
            onClick={() => onPageChange(safePage + 1)}
            disabled={safePage >= totalPages - 1}
            className="p-1.5 rounded text-on-surface-variant hover:bg-surface-container-high/60 disabled:opacity-30 disabled:cursor-not-allowed bg-transparent border-0 cursor-pointer"
            aria-label="Next page"
          >
            <MdChevronRight />
          </button>
          <button
            onClick={() => onPageChange(totalPages - 1)}
            disabled={safePage >= totalPages - 1}
            className="p-1.5 rounded text-on-surface-variant hover:bg-surface-container-high/60 disabled:opacity-30 disabled:cursor-not-allowed bg-transparent border-0 cursor-pointer"
            aria-label="Last page"
          >
            <MdLastPage />
          </button>
        </div>
      </div>
    </div>
  );
}

function CardItem({
  row,
  onCopyRecord,
}: {
  row: MaterializedRow;
  onCopyRecord: (r: JsonlValidRecord) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const [showJson, setShowJson] = useState(false);
  const entries = Object.entries(row.cells);
  const jsonText = useMemo(
    () => valueToFullString(row.record.value),
    [row.record.value],
  );

  return (
    <div className="bg-surface border border-outline-variant/30 rounded-xl p-4 flex flex-col gap-2 text-xs">
      <div className="flex items-center justify-between gap-2 select-none">
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-mono bg-primary/10 text-primary px-2 py-0.5 rounded">
            Line {row.line}
          </span>
          <span className="text-[10px] font-mono text-on-surface-variant">
            #{row.recordNumber}
          </span>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={() => setShowJson((v) => !v)}
            className="p-1 rounded text-on-surface-variant hover:text-primary bg-transparent border-0 cursor-pointer"
            title="Toggle JSON view"
            aria-label="Toggle JSON view"
          >
            <MdCode className="text-sm" />
          </button>
          <button
            onClick={() => onCopyRecord(row.record)}
            className="p-1 rounded text-on-surface-variant hover:text-primary bg-transparent border-0 cursor-pointer"
            title="Copy record"
            aria-label="Copy record"
          >
            <MdContentCopy className="text-sm" />
          </button>
          <button
            onClick={() => setExpanded((v) => !v)}
            className="p-1 rounded text-on-surface-variant hover:text-primary bg-transparent border-0 cursor-pointer"
            title={expanded ? "Collapse" : "Expand"}
            aria-label={expanded ? "Collapse" : "Expand"}
          >
            {expanded ? (
              <MdExpandLess className="text-sm" />
            ) : (
              <MdExpandMore className="text-sm" />
            )}
          </button>
        </div>
      </div>

      {showJson ? (
        <pre className="text-[11px] font-mono text-on-surface-variant whitespace-pre-wrap break-all bg-surface-container-high/40 rounded p-2 max-h-72 overflow-y-auto custom-scrollbar m-0">
          {jsonText}
        </pre>
      ) : (
        <dl className="space-y-1.5 m-0">
          {(expanded ? entries : entries.slice(0, 6)).map(([key, val]) => (
            <div key={key} className="flex gap-2 items-baseline">
              <dt
                className="font-mono text-[10px] text-on-surface-variant/70 shrink-0 max-w-[40%] truncate"
                title={key}
              >
                {key}
              </dt>
              <dd className="font-mono text-on-surface break-all m-0 flex-1">
                {val === null ? (
                  <span className="text-on-surface-variant/40 italic">
                    null
                  </span>
                ) : typeof val === "boolean" ? (
                  <span className={val ? "text-primary" : ""}>
                    {String(val)}
                  </span>
                ) : (
                  <span>{valueToDisplay(val, false)}</span>
                )}
              </dd>
            </div>
          ))}
          {!expanded && entries.length > 6 && (
            <div className="text-[10px] text-on-surface-variant/60 italic">
              +{entries.length - 6} more fields
            </div>
          )}
        </dl>
      )}
    </div>
  );
}

/* ================================================================== */
/*  Raw view                                                           */
/* ================================================================== */

interface RawViewProps {
  lines: { line: number; text: string; invalid: boolean }[];
  totalLines: number;
  jumpLine: string;
  onJumpLineChange: (v: string) => void;
  onJump: (e: React.FormEvent) => void;
  onCopyLine: (text: string) => void;
  renderLimit: number;
}

function RawView(props: RawViewProps) {
  const {
    lines,
    totalLines,
    jumpLine,
    onJumpLineChange,
    onJump,
    onCopyLine,
    renderLimit,
  } = props;

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-surface-container-low border border-outline-variant/30 rounded-2xl p-4 md:p-5 overflow-hidden">
      <form
        onSubmit={onJump}
        className="flex items-center gap-2 mb-3 select-none"
      >
        <label className="text-xs text-on-surface-variant font-mono">
          Go to line:
        </label>
        <input
          type="number"
          min={1}
          max={totalLines}
          value={jumpLine}
          onChange={(e) => onJumpLineChange(e.target.value)}
          className="w-24 bg-surface border border-outline-variant text-on-surface text-xs rounded-lg py-1 px-2 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
          placeholder="1"
        />
        <button
          type="submit"
          className="text-xs font-semibold text-primary border border-primary/30 rounded-lg px-3 py-1 hover:bg-primary/10 bg-transparent cursor-pointer"
        >
          Jump
        </button>
        <span className="ml-auto text-[10px] text-on-surface-variant/70 font-mono">
          {totalLines.toLocaleString()} lines · rendering first{" "}
          {Math.min(totalLines, renderLimit).toLocaleString()}
        </span>
      </form>

      <div className="flex-1 min-h-0 overflow-auto custom-scrollbar border border-outline-variant/30 rounded-xl bg-surface font-mono text-xs">
        {lines.map((l) => (
          <div
            key={l.line}
            id={`raw-line-${l.line}`}
            className={`flex group hover:bg-surface-container-high/30 ${l.invalid ? "bg-error/5" : ""}`}
          >
            <div className="sticky left-0 bg-surface group-hover:bg-surface-container-high/30 px-3 py-1 text-on-surface-variant/50 select-none border-r border-outline-variant/15 shrink-0 w-16 text-right">
              {l.line}
            </div>
            <div
              className={`px-3 py-1 whitespace-pre-wrap break-all flex-1 ${l.invalid ? "text-error" : "text-on-surface-variant"}`}
              dangerouslySetInnerHTML={{ __html: escapeHtml(l.text || "") }}
            />
            <button
              onClick={() => onCopyLine(l.text)}
              className="opacity-0 group-hover:opacity-100 transition-opacity px-2 text-on-surface-variant hover:text-primary bg-transparent border-0 cursor-pointer shrink-0"
              title="Copy line"
              aria-label="Copy line"
            >
              <MdContentCopy className="text-xs" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ================================================================== */
/*  Errors view                                                        */
/* ================================================================== */

interface ErrorsViewProps {
  errors: JsonlInvalidLine[];
  errorSearch: string;
  onSearchChange: (v: string) => void;
  activeIdx: number;
  onPrev: () => void;
  onNext: () => void;
  onCopyLine: (e: JsonlInvalidLine) => void;
  onJumpToRaw: (line: number) => void;
  onExportCsv: () => void;
  onExportText: () => void;
}

function ErrorsView(props: ErrorsViewProps) {
  const {
    errors,
    errorSearch,
    onSearchChange,
    activeIdx,
    onPrev,
    onNext,
    onCopyLine,
    onJumpToRaw,
    onExportCsv,
    onExportText,
  } = props;
  const [expanded, setExpanded] = useState<Set<number>>(new Set());

  if (errors.length === 0) {
    return (
      <div className="flex-grow flex flex-col items-center justify-center py-12 text-center bg-surface rounded-xl border border-outline-variant/25">
        <MdCheckCircle className="text-3xl text-primary mb-2 select-none" />
        <p className="text-xs text-on-surface-variant">
          {errorSearch
            ? "No malformed lines match your search."
            : "No malformed lines were found in this file."}
        </p>
      </div>
    );
  }

  const toggle = (i: number) =>
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return next;
    });

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-surface-container-low border border-outline-variant/30 rounded-2xl p-4 md:p-5 overflow-hidden">
      {/* Error toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-2 mb-3 select-none">
        <div className="relative flex-1 max-w-xs">
          <MdSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant text-base select-none" />
          <input
            type="text"
            placeholder="Search errors..."
            value={errorSearch}
            onChange={(e) => onSearchChange(e.target.value)}
            className="w-full bg-surface border border-outline-variant text-on-surface text-xs rounded-lg py-1.5 pl-10 pr-3 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
            aria-label="Search errors"
          />
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={onPrev}
            className="p-1.5 rounded text-on-surface-variant hover:bg-surface-container-high/60 bg-transparent border-0 cursor-pointer"
            aria-label="Previous error"
          >
            <MdChevronLeft />
          </button>
          <span className="text-xs text-on-surface-variant font-mono px-2">
            {activeIdx + 1} / {errors.length}
          </span>
          <button
            onClick={onNext}
            className="p-1.5 rounded text-on-surface-variant hover:bg-surface-container-high/60 bg-transparent border-0 cursor-pointer"
            aria-label="Next error"
          >
            <MdChevronRight />
          </button>
        </div>
        <div className="flex items-center gap-2 sm:ml-auto">
          <button
            onClick={onExportCsv}
            className="flex items-center gap-1 text-xs font-semibold text-primary border border-primary/30 rounded-lg px-2.5 py-1.5 hover:bg-primary/10 bg-transparent cursor-pointer"
          >
            <MdDownload className="text-sm" /> CSV
          </button>
          <button
            onClick={onExportText}
            className="flex items-center gap-1 text-xs font-semibold text-primary border border-primary/30 rounded-lg px-2.5 py-1.5 hover:bg-primary/10 bg-transparent cursor-pointer"
          >
            <MdDownload className="text-sm" /> Text
          </button>
        </div>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar space-y-2">
        {errors.map((e, idx) => (
          <div
            key={e.line}
            id={`error-row-${idx}`}
            className={`bg-surface border rounded-xl p-3 text-xs ${
              idx === activeIdx
                ? "border-primary ring-1 ring-primary/40"
                : "border-error/30"
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="font-mono font-bold text-error shrink-0">
                  Line {e.line}
                </span>
                <span
                  className="text-on-surface-variant truncate"
                  title={e.error}
                >
                  — {e.error}
                  {e.position !== undefined && (
                    <span className="text-on-surface-variant/60">
                      {" "}
                      (position {e.position})
                    </span>
                  )}
                </span>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  onClick={() => onCopyLine(e)}
                  className="p-1 rounded text-on-surface-variant hover:text-primary bg-transparent border-0 cursor-pointer"
                  title="Copy line"
                  aria-label="Copy line"
                >
                  <MdContentCopy className="text-sm" />
                </button>
                <button
                  onClick={() => onJumpToRaw(e.line)}
                  className="p-1 rounded text-on-surface-variant hover:text-primary bg-transparent border-0 cursor-pointer"
                  title="Jump to raw line"
                  aria-label="Jump to raw line"
                >
                  <MdCode className="text-sm" />
                </button>
                <button
                  onClick={() => toggle(idx)}
                  className="p-1 rounded text-on-surface-variant hover:text-primary bg-transparent border-0 cursor-pointer"
                  title={expanded.has(idx) ? "Collapse" : "Expand"}
                  aria-label={expanded.has(idx) ? "Collapse" : "Expand"}
                >
                  {expanded.has(idx) ? (
                    <MdExpandLess className="text-sm" />
                  ) : (
                    <MdExpandMore className="text-sm" />
                  )}
                </button>
              </div>
            </div>
            <div className="mt-2 font-mono text-on-surface-variant bg-surface-container-high/40 rounded p-2 break-all">
              {expanded.has(idx) ? (
                <pre className="whitespace-pre-wrap break-all m-0 text-[11px]">
                  {e.raw}
                </pre>
              ) : (
                <span className="text-[11px]">
                  {e.raw.slice(0, 200)}
                  {e.raw.length > 200 ? "…" : ""}
                </span>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ================================================================== */
/*  Filter panel                                                       */
/* ================================================================== */

interface FilterPanelProps {
  columns: ColumnInfo[];
  filters: ColumnFilter[];
  onChange: (f: ColumnFilter[]) => void;
  onClose: () => void;
}

function FilterPanel({
  columns,
  filters,
  onChange,
  onClose,
}: FilterPanelProps) {
  const addFilter = () => {
    if (columns.length === 0) return;
    onChange([
      ...filters,
      { column: columns[0].key, op: "contains", value: "" },
    ]);
  };
  const updateFilter = (idx: number, patch: Partial<ColumnFilter>) => {
    onChange(filters.map((f, i) => (i === idx ? { ...f, ...patch } : f)));
  };
  const removeFilter = (idx: number) =>
    onChange(filters.filter((_, i) => i !== idx));

  const opsForColumn = (col: ColumnInfo) =>
    FILTER_OPS_BY_TYPE[col.type] || FILTER_OPS_BY_TYPE.mixed;
  const opNeedsValue = (op: FilterOp) =>
    ![
      "is_empty",
      "is_not_empty",
      "is_true",
      "is_false",
      "is_null",
      "is_not_null",
      "field_missing",
      "field_exists",
    ].includes(op);

  return (
    <div className="mb-4 bg-surface border border-outline-variant/30 rounded-xl p-4 select-none">
      <div className="flex items-center justify-between mb-3">
        <div className="text-xs font-bold text-on-surface-variant uppercase tracking-wider font-label-mono flex items-center gap-1.5">
          <MdFilterList className="text-primary text-sm" />
          Column filters
        </div>
        <div className="flex items-center gap-2">
          {filters.length > 0 && (
            <button
              onClick={() => onChange([])}
              className="flex items-center gap-1 text-xs text-on-surface-variant hover:text-error bg-transparent border-0 cursor-pointer"
            >
              <MdFilterAltOff className="text-sm" /> Clear all
            </button>
          )}
          <button
            onClick={onClose}
            className="text-xs text-on-surface-variant hover:text-primary bg-transparent border-0 cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>

      {filters.length === 0 ? (
        <p className="text-xs text-on-surface-variant/70">
          No filters applied. Click “Add filter” to filter by column.
        </p>
      ) : (
        <div className="space-y-2">
          {filters.map((f, idx) => {
            const col = columns.find((c) => c.key === f.column);
            const ops = col ? opsForColumn(col) : FILTER_OPS_BY_TYPE.mixed;
            return (
              <div
                key={idx}
                className="flex flex-wrap items-center gap-2 text-xs"
              >
                <select
                  value={f.column}
                  onChange={(e) => {
                    const newCol = columns.find(
                      (c) => c.key === e.target.value,
                    );
                    const newOps = newCol
                      ? opsForColumn(newCol)
                      : FILTER_OPS_BY_TYPE.mixed;
                    updateFilter(idx, {
                      column: e.target.value,
                      op: newOps[0].op,
                      value: "",
                      value2: "",
                    });
                  }}
                  className="bg-surface border border-outline-variant text-on-surface rounded px-2 py-1 focus:outline-none focus:border-primary"
                >
                  {columns.map((c) => (
                    <option key={c.key} value={c.key}>
                      {c.key}
                    </option>
                  ))}
                </select>
                <select
                  value={f.op}
                  onChange={(e) =>
                    updateFilter(idx, { op: e.target.value as FilterOp })
                  }
                  className="bg-surface border border-outline-variant text-on-surface rounded px-2 py-1 focus:outline-none focus:border-primary"
                >
                  {ops.map((o) => (
                    <option key={o.op} value={o.op}>
                      {o.label}
                    </option>
                  ))}
                </select>
                {opNeedsValue(f.op) && (
                  <input
                    type="text"
                    value={f.value ?? ""}
                    onChange={(e) =>
                      updateFilter(idx, { value: e.target.value })
                    }
                    placeholder="Value"
                    className="bg-surface border border-outline-variant text-on-surface rounded px-2 py-1 focus:outline-none focus:border-primary w-32"
                  />
                )}
                {f.op === "between" && (
                  <input
                    type="text"
                    value={f.value2 ?? ""}
                    onChange={(e) =>
                      updateFilter(idx, { value2: e.target.value })
                    }
                    placeholder="Max"
                    className="bg-surface border border-outline-variant text-on-surface rounded px-2 py-1 focus:outline-none focus:border-primary w-24"
                  />
                )}
                <button
                  onClick={() => removeFilter(idx)}
                  className="text-on-surface-variant hover:text-error bg-transparent border-0 cursor-pointer p-1"
                  aria-label="Remove filter"
                >
                  <MdSearchOff className="text-sm" />
                </button>
              </div>
            );
          })}
        </div>
      )}

      <button
        onClick={addFilter}
        className="mt-3 text-xs font-semibold text-primary border border-primary/30 rounded-lg px-3 py-1.5 hover:bg-primary/10 bg-transparent cursor-pointer"
      >
        + Add filter
      </button>
    </div>
  );
}
