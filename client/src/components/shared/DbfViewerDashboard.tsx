"use client";

import { useState, useMemo, useRef, useEffect } from "react";
// @ts-ignore - react-window ships its own types
import { FixedSizeList as List } from "react-window";
import ViewerShell from "./ViewerShell";
import {
  MdSearch,
  MdDownload,
  MdTableRows,
  MdSchema,
  MdWarning,
  MdInfo,
  MdExpandMore,
  MdExpandLess,
  MdContentCopy,
  MdFilterList,
  MdFilterAltOff,
  MdKeyboardArrowDown,
  MdLayers,
  MdCheckCircle,
  MdDeleteOutline,
  MdClose,
  MdAutorenew,
} from "react-icons/md";
import type {
  DbfParseResult,
  DbfRecord,
  DbfFieldDescriptor,
  DbfCellValue,
} from "@/utils/dbfUtils";
import {
  cellToDisplay,
  cellToFullString,
  exportRecordsCsv,
  exportRecordsJson,
  exportSchemaCsv,
  exportWarningsText,
  formatBytes,
  formatDuration,
  copyToClipboard,
  downloadText,
  baseFilename,
  ENCODING_OPTIONS,
} from "@/utils/dbfUtils";

interface DbfViewerDashboardProps {
  data: DbfParseResult;
  filename: string;
  filesize: number;
  fileObject: File | null;
  onBack: () => void;
  workerRef: React.RefObject<Worker | null>;
  viewingSample?: boolean;
  /** Raw DBF bytes kept for re-decoding without re-uploading. */
  dbfBytesRef: React.RefObject<ArrayBuffer | null>;
  /** Raw memo bytes kept for re-decoding. */
  memoBytesRef: React.RefObject<ArrayBuffer | null>;
  memoType: "dbt" | "fpt" | null;
  cpgText: string | null;
}

type ViewMode = "records" | "schema";
type RecordStatusFilter = "active" | "deleted" | "all";
type SortDir = "asc" | "desc";

interface ColumnFilter {
  field: string;
  op: string;
  value: string;
  value2?: string;
}

const MAX_CELL_DISPLAY = 200;

export default function DbfViewerDashboard({
  data,
  filename,
  filesize,
  fileObject,
  onBack,
  workerRef,
  viewingSample = false,
  dbfBytesRef,
  memoBytesRef,
  memoType,
  cpgText,
}: DbfViewerDashboardProps) {
  const { header, parseTimeMs } = data;

  const [view, setView] = useState<ViewMode>("records");
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [sortField, setSortField] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<SortDir>("asc");
  const [statusFilter, setStatusFilter] =
    useState<RecordStatusFilter>("active");
  const [showDeleted, setShowDeleted] = useState(false);
  const [filters, setFilters] = useState<ColumnFilter[]>([]);
  const [showFilterPanel, setShowFilterPanel] = useState(false);
  const [hiddenColumns, setHiddenColumns] = useState<Set<string>>(new Set());
  const [showColumnToggle, setShowColumnToggle] = useState(false);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [copyFeedback, setCopyFeedback] = useState<string | null>(null);
  const [encodingSel, setEncodingSel] = useState<string>("auto");
  const [redecoding, setRedecoding] = useState(false);
  const [schemaSearch, setSchemaSearch] = useState("");
  const [activeResult, setActiveResult] = useState<DbfParseResult>(data);
  const [expandedCell, setExpandedCell] = useState<string | null>(null);

  const exportMenuRef = useRef<HTMLDivElement>(null);
  const columnToggleRef = useRef<HTMLDivElement>(null);
  const tableContainerRef = useRef<HTMLDivElement>(null);
  const [tableHeight, setTableHeight] = useState(500);
  const [containerWidth, setContainerWidth] = useState(0);

  // Keep activeResult in sync when a fresh parse arrives
  useEffect(() => {
    setActiveResult(data);
  }, [data]);

  // Debounce search
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(searchQuery), 200);
    return () => clearTimeout(t);
  }, [searchQuery]);

  // Reset state when file changes
  useEffect(() => {
    setView("records");
    setSearchQuery("");
    setDebouncedSearch("");
    setSortField(null);
    setSortDir("asc");
    setStatusFilter("active");
    setShowDeleted(false);
    setFilters([]);
    setHiddenColumns(new Set());
    setSchemaSearch("");
    setExpandedCell(null);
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

  // Measure table viewport height and width
  useEffect(() => {
    if (!tableContainerRef.current || view !== "records") return;
    const update = () => {
      if (tableContainerRef.current) {
        const rect = tableContainerRef.current.getBoundingClientRect();
        const header =
          tableContainerRef.current.querySelector(".dbf-table-header");
        const headerH = header ? header.getBoundingClientRect().height : 40;
        setTableHeight(Math.max(150, rect.height - headerH));
        setContainerWidth(rect.width);
      }
    };
    update();
    if (typeof ResizeObserver !== "undefined") {
      const obs = new ResizeObserver(update);
      obs.observe(tableContainerRef.current);
      return () => obs.disconnect();
    }
  }, [view]);

  // Listen for re-decode results from the worker
  useEffect(() => {
    const worker = workerRef.current;
    if (!worker) return;
    const handler = (e: MessageEvent) => {
      const { status, data: wData, redecode, reason } = e.data || {};
      if (!redecode) return;
      if (status === "ready" && wData) {
        setActiveResult(wData);
        setRedecoding(false);
      } else if (status === "error") {
        setRedecoding(false);
        setCopyFeedback(reason || "Encoding change failed");
        setTimeout(() => setCopyFeedback(null), 2500);
      }
    };
    worker.addEventListener("message", handler);
    return () => worker.removeEventListener("message", handler);
  }, [workerRef]);

  const current = activeResult;
  const currentRecords = current.records;
  const currentFields = current.fields;

  /* ---------------------------------------------------------------- */
  /*  Filtering pipeline                                              */
  /* ---------------------------------------------------------------- */
  const filteredRecords = useMemo(() => {
    let r = currentRecords;
    // Status filter
    if (statusFilter === "active")
      r = r.filter((rec) => rec.status === "active");
    else if (statusFilter === "deleted")
      r = r.filter((rec) => rec.status === "deleted");
    // Search
    if (debouncedSearch) {
      const q = debouncedSearch.toLowerCase();
      r = r.filter((rec) =>
        currentFields.some((f) =>
          cellToDisplay(rec.values[f.name], false).toLowerCase().includes(q),
        ),
      );
    }
    // Column filters
    if (filters.length > 0) {
      r = r.filter((rec) =>
        filters.every((flt) => matchFilter(rec, flt, currentFields)),
      );
    }
    // Sort
    if (sortField) {
      const dir = sortDir === "asc" ? 1 : -1;
      r = [...r].sort((a, b) => {
        const av = a.values[sortField];
        const bv = b.values[sortField];
        return dir * compareCells(av, bv);
      });
    }
    return r;
  }, [
    currentRecords,
    currentFields,
    statusFilter,
    debouncedSearch,
    filters,
    sortField,
    sortDir,
  ]);

  const visibleFields = useMemo(
    () => currentFields.filter((f) => !hiddenColumns.has(f.name)),
    [currentFields, hiddenColumns],
  );

  const filteredSchema = useMemo(() => {
    const q = schemaSearch.toLowerCase().trim();
    if (!q) return currentFields;
    return currentFields.filter(
      (f) =>
        f.name.toLowerCase().includes(q) ||
        f.friendlyType.toLowerCase().includes(q) ||
        f.type.toLowerCase().includes(q),
    );
  }, [currentFields, schemaSearch]);

  /* ---------------------------------------------------------------- */
  /*  Helpers                                                         */
  /* ---------------------------------------------------------------- */
  const flashCopy = (msg: string) => {
    setCopyFeedback(msg);
    setTimeout(() => setCopyFeedback(null), 1500);
  };

  const handleSort = (fieldName: string) => {
    if (sortField === fieldName) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortField(fieldName);
      setSortDir("asc");
    }
  };

  const handleCopyValue = async (cell: DbfCellValue) => {
    const ok = await copyToClipboard(cellToFullString(cell));
    flashCopy(ok ? "Copied" : "Copy failed");
  };

  const handleCopyRecord = async (rec: DbfRecord) => {
    const obj: Record<string, string> = {};
    for (const f of currentFields) {
      obj[f.name] = cellToFullString(rec.values[f.name]);
    }
    const ok = await copyToClipboard(JSON.stringify(obj, null, 2));
    flashCopy(ok ? "Record copied" : "Copy failed");
  };

  const handleCopyFieldName = async (name: string) => {
    const ok = await copyToClipboard(name);
    flashCopy(ok ? "Field name copied" : "Copy failed");
  };

  const handleEncodingChange = (enc: string) => {
    setEncodingSel(enc);
    const worker = workerRef.current;
    const dbfBytes = dbfBytesRef.current;
    if (!worker || !dbfBytes) return;
    setRedecoding(true);
    // Copy bytes because transfer would invalidate the ref for future changes
    const dbfCopy = dbfBytes.slice(0);
    const memoCopy = memoBytesRef.current
      ? memoBytesRef.current.slice(0)
      : null;
    worker.postMessage(
      {
        type: "redecode",
        dbfBytes: dbfCopy,
        memoBytes: memoCopy,
        memoType,
        encoding: enc,
        cpgText,
      },
      [dbfCopy, ...(memoCopy ? [memoCopy] : [])],
    );
  };

  /* ---------------------------------------------------------------- */
  /*  Export handlers                                                 */
  /* ---------------------------------------------------------------- */
  const base = baseFilename(filename) || "dbf-export";

  const handleExportActiveCsv = () => {
    setExportMenuOpen(false);
    const recs = currentRecords.filter((r) => r.status === "active");
    downloadText(
      exportRecordsCsv(recs, currentFields, false),
      `${base}-export.csv`,
    );
  };
  const handleExportFilteredCsv = () => {
    setExportMenuOpen(false);
    downloadText(
      exportRecordsCsv(filteredRecords, currentFields, false),
      `${base}-filtered.csv`,
    );
  };
  const handleExportAllCsv = () => {
    setExportMenuOpen(false);
    downloadText(
      exportRecordsCsv(currentRecords, currentFields, true),
      `${base}-all.csv`,
    );
  };
  const handleExportActiveJson = () => {
    setExportMenuOpen(false);
    const recs = currentRecords.filter((r) => r.status === "active");
    downloadText(
      exportRecordsJson(recs),
      `${base}-export.json`,
      "application/json;charset=utf-8",
    );
  };
  const handleExportFilteredJson = () => {
    setExportMenuOpen(false);
    downloadText(
      exportRecordsJson(filteredRecords),
      `${base}-filtered.json`,
      "application/json;charset=utf-8",
    );
  };
  const handleExportSchemaCsv = () => {
    setExportMenuOpen(false);
    downloadText(exportSchemaCsv(currentFields), `${base}-schema.csv`);
  };
  const handleExportWarnings = () => {
    setExportMenuOpen(false);
    downloadText(
      exportWarningsText(current.warnings, current.header),
      `${base}-warnings.txt`,
      "text/plain;charset=utf-8",
    );
  };

  /* ---------------------------------------------------------------- */
  /*  Sidebar content                                                 */
  /* ---------------------------------------------------------------- */
  const lastUpdateStr = header.lastUpdate
    ? `${header.lastUpdate.year}-${String(header.lastUpdate.month).padStart(2, "0")}-${String(header.lastUpdate.day).padStart(2, "0")}`
    : "—";

  const sidebarContent = (
    <div className="p-4 space-y-4 select-none overflow-y-auto h-full custom-scrollbar">
      <div className="bg-surface border border-outline-variant/30 rounded-xl p-4 space-y-3">
        <div className="text-xs font-bold text-on-surface-variant uppercase tracking-wider font-label-mono flex items-center gap-1.5">
          <MdInfo className="text-primary text-sm" />
          <span>File Summary</span>
        </div>
        <div className="space-y-2 text-xs">
          <SummaryRow label="File size" value={formatBytes(filesize)} />
          <SummaryRow label="DBF version" value={header.formatName} />
          <SummaryRow label="Last update" value={lastUpdateStr} />
          <SummaryRow
            label="Declared records"
            value={header.recordCount.toLocaleString()}
          />
          <SummaryRow
            label="Parsed records"
            value={current.parsedCount.toLocaleString()}
          />
          <SummaryRow
            label="Active records"
            value={current.activeCount.toLocaleString()}
            valueClass="text-primary"
          />
          <SummaryRow
            label="Deleted records"
            value={current.deletedCount.toLocaleString()}
            valueClass={current.deletedCount > 0 ? "text-error" : ""}
          />
          <SummaryRow
            label="Fields"
            value={currentFields.length.toLocaleString()}
          />
          <SummaryRow
            label="Record length"
            value={`${header.recordLength} bytes`}
          />
          <SummaryRow
            label="Header length"
            value={`${header.headerLength} bytes`}
          />
          <SummaryRow label="Encoding" value={current.encoding} />
          <SummaryRow
            label="Memo companion"
            value={
              current.memoProvided ? `${current.memoType} ✓` : "Not provided"
            }
            valueClass={
              current.memoProvided ? "text-primary" : "text-on-surface-variant"
            }
          />
          {parseTimeMs > 0 && (
            <SummaryRow
              label="Parse time"
              value={formatDuration(parseTimeMs)}
            />
          )}
        </div>
      </div>

      {current.warnings.length > 0 && (
        <div className="bg-amber-500/10 border-l-4 border-amber-500 rounded-r-xl p-3 space-y-2">
          <div className="text-xs font-bold text-amber-600 dark:text-amber-400 uppercase tracking-wider font-label-mono flex items-center gap-1.5">
            <MdWarning className="text-sm" />
            <span>Warnings ({current.warnings.length})</span>
          </div>
          <ul className="space-y-1.5 text-xs text-on-surface-variant leading-relaxed list-disc pl-4 m-0">
            {current.warnings.slice(0, 8).map((w, i) => (
              <li key={i}>{w.message}</li>
            ))}
            {current.warnings.length > 8 && (
              <li className="text-on-surface-variant/70">
                +{current.warnings.length - 8} more - export warnings for the
                full list.
              </li>
            )}
          </ul>
        </div>
      )}

      <div className="bg-surface border border-outline-variant/30 rounded-xl p-4 space-y-3">
        <div className="text-xs font-bold text-on-surface-variant uppercase tracking-wider font-label-mono">
          Encoding
        </div>
        <label className="block text-[11px] text-on-surface-variant mb-1">
          Text decoding
        </label>
        <select
          value={encodingSel}
          onChange={(e) => handleEncodingChange(e.target.value)}
          disabled={redecoding}
          className="w-full bg-surface border border-outline-variant text-on-surface text-xs rounded-lg px-2 py-2 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all cursor-pointer disabled:opacity-50"
          aria-label="Select character encoding"
        >
          {ENCODING_OPTIONS.map((enc) => (
            <option key={enc} value={enc}>
              {enc === "auto" ? "Auto detect" : enc}
            </option>
          ))}
        </select>
        <p className="text-[11px] text-on-surface-variant/80 leading-relaxed">
          Active: <span className="font-mono">{current.encoding}</span>
        </p>
      </div>

      <div className="bg-surface border border-outline-variant/30 rounded-xl p-4 space-y-3">
        <div className="text-xs font-bold text-on-surface-variant uppercase tracking-wider font-label-mono">
          Deleted Records
        </div>
        <label className="flex items-center gap-2 text-xs text-on-surface cursor-pointer">
          <input
            type="checkbox"
            checked={showDeleted}
            onChange={(e) => {
              setShowDeleted(e.target.checked);
              setStatusFilter(e.target.checked ? "all" : "active");
            }}
            className="accent-primary w-4 h-4 cursor-pointer"
          />
          <span>Show deleted records</span>
        </label>
        <p className="text-[11px] text-on-surface-variant/80 leading-relaxed">
          {current.deletedCount.toLocaleString()} deleted record
          {current.deletedCount === 1 ? "" : "s"} in this table.
        </p>
      </div>
    </div>
  );

  /* ---------------------------------------------------------------- */
  /*  Records table                                                   */
  /* ---------------------------------------------------------------- */
  const totalColWidth =
    80 +
    90 +
    visibleFields.reduce(
      (sum, f) => sum + Math.max(90, Math.min(260, f.length * 8 + 40)),
      0,
    );
  // The full content width includes the trailing copy-record column (40px)
  const contentWidth = totalColWidth + 40;
  // On mobile the table may be wider than the viewport — use the larger of
  // the container width and the content width so react-window renders rows
  // at the correct width and the container scrolls horizontally.
  const listWidth = Math.max(containerWidth, contentWidth);

  const renderCell = (
    rec: DbfRecord,
    field: DbfFieldDescriptor,
    colIdx: number,
  ) => {
    const cell = rec.values[field.name];
    const display = cellToDisplay(cell, true);
    const cellKey = `${rec.recordNumber}-${colIdx}`;
    const isExpanded = expandedCell === cellKey;
    const isMemoUnresolved = cell.kind === "memo" && !cell.resolved;
    const isUnsupported = cell.kind === "unsupported";

    return (
      <div
        className="relative group/cell px-3 py-2 text-xs text-on-surface border-r border-outline-variant/20 last:border-r-0 overflow-hidden"
        style={{ minWidth: 90, maxWidth: 260 }}
      >
        <div
          className={`whitespace-pre-wrap wrap-break-word ${isExpanded ? "" : "line-clamp-2"}`}
          title={cellToDisplay(cell, false)}
        >
          {isMemoUnresolved ? (
            <span className="text-amber-600 dark:text-amber-400 italic">
              Memo file required
            </span>
          ) : isUnsupported ? (
            <span className="text-on-surface-variant italic">{display}</span>
          ) : display === "" ? (
            <span className="text-on-surface-variant/40">—</span>
          ) : (
            display
          )}
        </div>
        <div className="absolute right-1 top-1 hidden group-hover/cell:flex items-center gap-0.5 bg-surface/90 rounded px-1">
          {display.length > MAX_CELL_DISPLAY && (
            <button
              onClick={() => setExpandedCell(isExpanded ? null : cellKey)}
              className="text-on-surface-variant hover:text-primary p-0.5"
              title={isExpanded ? "Collapse" : "Expand"}
              aria-label={
                isExpanded ? "Collapse cell value" : "Expand cell value"
              }
            >
              {isExpanded ? (
                <MdExpandLess className="text-sm" />
              ) : (
                <MdExpandMore className="text-sm" />
              )}
            </button>
          )}
          <button
            onClick={() => handleCopyValue(cell)}
            className="text-on-surface-variant hover:text-primary p-0.5"
            title="Copy value"
            aria-label="Copy cell value"
          >
            <MdContentCopy className="text-sm" />
          </button>
        </div>
      </div>
    );
  };

  const Row = ({
    index,
    style,
  }: {
    index: number;
    style: React.CSSProperties;
  }) => {
    const rec = filteredRecords[index];
    const isDeleted = rec.status === "deleted";
    return (
      <div
        style={style}
        className={`flex items-stretch border-b border-outline-variant/20 hover:bg-surface-container-high/40 ${
          isDeleted ? "bg-error/5" : ""
        }`}
      >
        <div className="flex-none w-20 px-3 py-2 text-xs font-mono text-on-surface-variant border-r border-outline-variant/20">
          {rec.recordNumber}
        </div>
        <div
          className={`flex-none w-22.5 px-3 py-2 text-xs font-semibold border-r border-outline-variant/20 flex items-center gap-1 ${
            isDeleted ? "text-error" : "text-primary"
          }`}
        >
          {isDeleted ? (
            <MdDeleteOutline className="text-sm" />
          ) : (
            <MdCheckCircle className="text-sm" />
          )}
          <span>{isDeleted ? "Deleted" : "Active"}</span>
        </div>
        {visibleFields.map((field, colIdx) => (
          <div key={field.name} className="flex-1 min-w-0">
            {renderCell(rec, field, colIdx)}
          </div>
        ))}
        <div className="flex-none w-10 px-1 py-2 flex items-center justify-center border-l border-outline-variant/20">
          <button
            onClick={() => handleCopyRecord(rec)}
            className="text-on-surface-variant hover:text-primary p-1 rounded"
            title="Copy record"
            aria-label={`Copy record ${rec.recordNumber}`}
          >
            <MdContentCopy className="text-sm" />
          </button>
        </div>
      </div>
    );
  };

  /* ---------------------------------------------------------------- */
  /*  Render                                                          */
  /* ---------------------------------------------------------------- */
  const statsText = `${filteredRecords.length.toLocaleString()} of ${currentRecords.length.toLocaleString()} records`;

  return (
    <ViewerShell
      filename={filename}
      filesize={filesize}
      onBack={onBack}
      fileObject={fileObject}
      sidebarTitle="DBF Table"
      statsText={statsText}
      searchPlaceholder="Search records..."
      searchValue={searchQuery}
      onSearchChange={setSearchQuery}
      sidebarContent={sidebarContent}
      viewingSample={viewingSample}
      onExport={() => setExportMenuOpen((v) => !v)}
      exportLabel="Export"
      exportIcon={<MdDownload className="text-base" />}
      exportMenuOpen={exportMenuOpen}
      exportMenuRef={exportMenuRef}
      exportMenuContent={
        <>
          <MenuLabel>CSV</MenuLabel>
          <MenuItem onClick={handleExportActiveCsv}>
            Export active records as CSV
          </MenuItem>
          <MenuItem onClick={handleExportFilteredCsv}>
            Export filtered records as CSV
          </MenuItem>
          <MenuItem onClick={handleExportAllCsv}>
            Export all parsed records as CSV
          </MenuItem>
          <MenuLabel>JSON</MenuLabel>
          <MenuItem onClick={handleExportActiveJson}>
            Export active records as JSON
          </MenuItem>
          <MenuItem onClick={handleExportFilteredJson}>
            Export filtered records as JSON
          </MenuItem>
          <MenuLabel>Reports</MenuLabel>
          <MenuItem onClick={handleExportSchemaCsv}>
            Export schema as CSV
          </MenuItem>
          <MenuItem onClick={handleExportWarnings}>
            Export warnings as text
          </MenuItem>
        </>
      }
    >
      {/* View toggle + toolbar */}
      <div className="flex-none border-b border-outline-variant/30 bg-surface-bright px-3 md:px-6 py-2 flex items-center gap-2 flex-wrap">
        <div className="inline-flex rounded-lg border border-outline-variant/70 overflow-hidden">
          <button
            onClick={() => setView("records")}
            className={`px-3 py-1.5 text-xs font-semibold flex items-center gap-1.5 cursor-pointer border-0 ${
              view === "records"
                ? "bg-primary text-on-primary"
                : "bg-transparent text-on-surface hover:bg-surface-container"
            }`}
          >
            <MdTableRows className="text-sm" /> Records
          </button>
          <button
            onClick={() => setView("schema")}
            className={`px-3 py-1.5 text-xs font-semibold flex items-center gap-1.5 cursor-pointer border-0 border-l border-outline-variant/70 ${
              view === "schema"
                ? "bg-primary text-on-primary"
                : "bg-transparent text-on-surface hover:bg-surface-container"
            }`}
          >
            <MdSchema className="text-sm" /> Schema
          </button>
        </div>

        {view === "records" && (
          <>
            <div className="relative" ref={columnToggleRef}>
              <button
                onClick={() => setShowColumnToggle((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-outline-variant/70 rounded-lg bg-transparent text-on-surface hover:bg-surface-container cursor-pointer"
              >
                <MdLayers className="text-sm" /> Columns
                <MdKeyboardArrowDown className="text-sm" />
              </button>
              {showColumnToggle && (
                <div className="absolute top-full left-0 mt-1 z-50 w-56 max-h-72 overflow-y-auto bg-surface border border-outline-variant/40 rounded-xl shadow-xl py-2 text-xs custom-scrollbar">
                  <div className="px-3 py-1 text-[11px] font-bold text-on-surface-variant uppercase tracking-wider">
                    Toggle columns
                  </div>
                  {currentFields.map((f) => (
                    <label
                      key={f.name}
                      className="flex items-center gap-2 px-3 py-1.5 hover:bg-surface-container cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={!hiddenColumns.has(f.name)}
                        onChange={() => {
                          setHiddenColumns((prev) => {
                            const next = new Set(prev);
                            if (next.has(f.name)) next.delete(f.name);
                            else next.add(f.name);
                            return next;
                          });
                        }}
                        className="accent-primary w-3.5 h-3.5 cursor-pointer"
                      />
                      <span className="truncate">{f.name}</span>
                    </label>
                  ))}
                </div>
              )}
            </div>

            <button
              onClick={() => setShowFilterPanel((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border rounded-lg cursor-pointer ${
                showFilterPanel || filters.length > 0
                  ? "border-primary text-primary bg-primary/10"
                  : "border-outline-variant/70 text-on-surface bg-transparent hover:bg-surface-container"
              }`}
            >
              <MdFilterList className="text-sm" /> Filters
              {filters.length > 0 && (
                <span className="ml-0.5 px-1.5 py-0.5 rounded-full bg-primary text-on-primary text-[10px]">
                  {filters.length}
                </span>
              )}
            </button>

            <select
              value={statusFilter}
              onChange={(e) => {
                const v = e.target.value as RecordStatusFilter;
                setStatusFilter(v);
                setShowDeleted(v === "all" || v === "deleted");
              }}
              className="text-xs border border-outline-variant/70 rounded-lg px-2 py-1.5 bg-transparent text-on-surface cursor-pointer focus:outline-none focus:border-primary"
              aria-label="Record status filter"
            >
              <option value="active" className="bg-surface text-on-surface">Active</option>
              <option value="deleted" className="bg-surface text-on-surface">Deleted</option>
              <option value="all" className="bg-surface text-on-surface">All</option>
            </select>

            {filters.length > 0 && (
              <button
                onClick={() => setFilters([])}
                className="inline-flex items-center gap-1 px-2 py-1.5 text-xs font-semibold text-on-surface-variant hover:text-error cursor-pointer bg-transparent border-0"
              >
                <MdFilterAltOff className="text-sm" /> Clear filters
              </button>
            )}

            {redecoding && (
              <span className="inline-flex items-center gap-1 text-xs text-on-surface-variant">
                <MdAutorenew className="text-sm animate-spin" /> Re-decoding…
              </span>
            )}
          </>
        )}

        {view === "schema" && (
          <input
            type="text"
            value={schemaSearch}
            onChange={(e) => setSchemaSearch(e.target.value)}
            placeholder="Search fields..."
            className="text-xs border border-outline-variant/70 rounded-lg px-3 py-1.5 bg-transparent text-on-surface focus:outline-none focus:border-primary w-48"
          />
        )}

        {copyFeedback && (
          <span className="ml-auto text-xs font-semibold text-primary inline-flex items-center gap-1">
            <MdCheckCircle className="text-sm" /> {copyFeedback}
          </span>
        )}
      </div>

      {/* Filter panel */}
      {view === "records" && showFilterPanel && (
        <FilterPanel
          fields={currentFields}
          filters={filters}
          onChange={setFilters}
        />
      )}

      {/* Main content area */}
      {view === "records" ? (
        <div
          ref={tableContainerRef}
          className="flex-1 min-h-0 overflow-x-auto overflow-y-hidden bg-surface custom-scrollbar relative"
        >
          {/* Sticky header */}
          <div
            className="dbf-table-header sticky top-0 z-10 flex bg-surface-container border-b border-outline-variant/40"
            style={{ minWidth: totalColWidth + 40 }}
          >
            <div className="flex-none w-20 px-3 py-2 text-[11px] font-bold text-on-surface-variant uppercase tracking-wider border-r border-outline-variant/20">
              Record
            </div>
            <div className="flex-none w-22.5 px-3 py-2 text-[11px] font-bold text-on-surface-variant uppercase tracking-wider border-r border-outline-variant/20">
              Status
            </div>
            {visibleFields.map((field) => (
              <button
                key={field.name}
                onClick={() => handleSort(field.name)}
                className="flex-1 min-w-0 px-3 py-2 text-[11px] font-bold text-on-surface-variant uppercase tracking-wider border-r border-outline-variant/20 last:border-r-0 text-left flex items-center gap-1 cursor-pointer bg-transparent hover:bg-surface-container-high/60"
                style={{ minWidth: 90, maxWidth: 260 }}
                title={`${field.friendlyType} (${field.type}) - ${field.length} bytes`}
              >
                <span className="truncate">{field.name}</span>
                {sortField === field.name && (
                  <span className="text-primary">
                    {sortDir === "asc" ? "▲" : "▼"}
                  </span>
                )}
              </button>
            ))}
            <div className="flex-none w-10 px-1 py-2 text-[11px] font-bold text-on-surface-variant uppercase tracking-wider border-l border-outline-variant/20">
              {" "}
            </div>
          </div>

          {filteredRecords.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <MdSearch className="text-4xl text-on-surface-variant/40 mb-3" />
              <p className="text-sm text-on-surface-variant">
                No records match the current search and filters.
              </p>
            </div>
          ) : (
            <List
              height={Math.min(tableHeight, filteredRecords.length * 44)}
              itemCount={filteredRecords.length}
              itemSize={44}
              width={listWidth}
              overscanCount={8}
              className="custom-scrollbar"
            >
              {Row}
            </List>
          )}
        </div>
      ) : (
        <SchemaView fields={filteredSchema} onCopyName={handleCopyFieldName} />
      )}
    </ViewerShell>
  );
}

/* ------------------------------------------------------------------ */
/*  Sub-components                                                     */
/* ------------------------------------------------------------------ */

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
    <div className="flex justify-between items-center gap-2">
      <span className="text-on-surface-variant">{label}</span>
      <span
        className={`font-mono text-on-surface text-right truncate ${valueClass}`}
      >
        {value}
      </span>
    </div>
  );
}

function MenuLabel({ children }: { children: React.ReactNode }) {
  return (
    <div className="px-3 pt-2 pb-1 text-[10px] font-bold text-on-surface-variant uppercase tracking-wider">
      {children}
    </div>
  );
}

function MenuItem({
  onClick,
  children,
}: {
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className="block w-full text-left px-3 py-1.5 text-on-surface hover:bg-surface-container cursor-pointer bg-transparent border-0"
    >
      {children}
    </button>
  );
}

function SchemaView({
  fields,
  onCopyName,
}: {
  fields: DbfFieldDescriptor[];
  onCopyName: (name: string) => void;
}) {
  return (
    <div className="flex-1 min-h-0 overflow-auto bg-surface custom-scrollbar">
      <div className="max-w-280 mx-auto p-4 md:p-6">
        <p className="text-xs text-on-surface-variant mb-4">
          {fields.length} field{fields.length === 1 ? "" : "s"} in this DBF
          table.
        </p>
        <div className="overflow-x-auto rounded-xl border border-outline-variant/30">
          <table className="w-full text-xs">
            <thead className="bg-surface-container border-b border-outline-variant/40">
              <tr>
                <th className="px-3 py-2 text-left font-bold text-on-surface-variant uppercase tracking-wider">
                  #
                </th>
                <th className="px-3 py-2 text-left font-bold text-on-surface-variant uppercase tracking-wider">
                  Field
                </th>
                <th className="px-3 py-2 text-left font-bold text-on-surface-variant uppercase tracking-wider">
                  Type
                </th>
                <th className="px-3 py-2 text-left font-bold text-on-surface-variant uppercase tracking-wider">
                  Length
                </th>
                <th className="px-3 py-2 text-left font-bold text-on-surface-variant uppercase tracking-wider">
                  Decimals
                </th>
                <th className="px-3 py-2 text-left font-bold text-on-surface-variant uppercase tracking-wider">
                  Memo
                </th>
                <th className="px-3 py-2 text-left font-bold text-on-surface-variant uppercase tracking-wider">
                  Status
                </th>
                <th className="px-3 py-2 text-left font-bold text-on-surface-variant uppercase tracking-wider">
                  Notes
                </th>
              </tr>
            </thead>
            <tbody>
              {fields.map((f) => (
                <tr
                  key={`${f.position}-${f.name}`}
                  className="border-b border-outline-variant/20 hover:bg-surface-container-high/40"
                >
                  <td className="px-3 py-2 font-mono text-on-surface-variant">
                    {f.position + 1}
                  </td>
                  <td className="px-3 py-2">
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono font-semibold text-on-surface">
                        {f.name}
                      </span>
                      <button
                        onClick={() => onCopyName(f.name)}
                        className="text-on-surface-variant hover:text-primary opacity-0 hover:opacity-100"
                        title="Copy field name"
                        aria-label={`Copy field name ${f.name}`}
                      >
                        <MdContentCopy className="text-xs" />
                      </button>
                    </div>
                  </td>
                  <td className="px-3 py-2">
                    <span className="font-mono text-on-surface-variant mr-1.5">
                      {f.type}
                    </span>
                    <span className="text-on-surface-variant/80">
                      {f.friendlyType}
                    </span>
                  </td>
                  <td className="px-3 py-2 font-mono text-on-surface-variant">
                    {f.length}
                  </td>
                  <td className="px-3 py-2 font-mono text-on-surface-variant">
                    {f.decimals}
                  </td>
                  <td className="px-3 py-2">
                    {f.needsMemo ? (
                      <span className="text-amber-600 dark:text-amber-400">
                        Yes
                      </span>
                    ) : (
                      <span className="text-on-surface-variant/60">—</span>
                    )}
                  </td>
                  <td className="px-3 py-2">
                    {f.supported ? (
                      <span className="inline-flex items-center gap-1 text-primary">
                        <MdCheckCircle className="text-sm" /> Supported
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400">
                        <MdWarning className="text-sm" /> Unsupported
                      </span>
                    )}
                  </td>
                  <td className="px-3 py-2 text-on-surface-variant/80 max-w-xs">
                    {f.notes || "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function FilterPanel({
  fields,
  filters,
  onChange,
}: {
  fields: DbfFieldDescriptor[];
  filters: ColumnFilter[];
  onChange: (f: ColumnFilter[]) => void;
}) {
  const [newField, setNewField] = useState(fields[0]?.name ?? "");
  const [newOp, setNewOp] = useState("contains");
  const [newValue, setNewValue] = useState("");
  const [newValue2, setNewValue2] = useState("");

  const opsForField = (field: DbfFieldDescriptor) => {
    switch (field.type) {
      case "N":
      case "F":
      case "I":
      case "Y":
        return [
          { op: "eq", label: "Equals" },
          { op: "gt", label: "Greater than" },
          { op: "lt", label: "Less than" },
          { op: "between", label: "Between" },
          { op: "is_empty", label: "Is empty" },
          { op: "is_not_empty", label: "Is not empty" },
        ];
      case "D":
      case "T":
        return [
          { op: "on", label: "On" },
          { op: "before", label: "Before" },
          { op: "after", label: "After" },
          { op: "between", label: "Between" },
          { op: "is_empty", label: "Invalid date" },
        ];
      case "L":
        return [
          { op: "is_true", label: "True" },
          { op: "is_false", label: "False" },
          { op: "is_unknown", label: "Unknown" },
        ];
      default:
        return [
          { op: "contains", label: "Contains" },
          { op: "not_contains", label: "Does not contain" },
          { op: "equals", label: "Equals" },
          { op: "starts_with", label: "Starts with" },
          { op: "ends_with", label: "Ends with" },
          { op: "is_empty", label: "Is empty" },
          { op: "is_not_empty", label: "Is not empty" },
        ];
    }
  };

  const currentField = fields.find((f) => f.name === newField);
  const ops = currentField ? opsForField(currentField) : [];
  const needsValue = ![
    "is_empty",
    "is_not_empty",
    "is_true",
    "is_false",
    "is_unknown",
    "is_invalid_date",
  ].includes(newOp);
  const needsValue2 = newOp === "between";

  const addFilter = () => {
    if (!newField) return;
    onChange([
      ...filters,
      { field: newField, op: newOp, value: newValue, value2: newValue2 },
    ]);
    setNewValue("");
    setNewValue2("");
  };

  const removeFilter = (idx: number) => {
    onChange(filters.filter((_, i) => i !== idx));
  };

  return (
    <div className="flex-none border-b border-outline-variant/30 bg-surface-container-low px-3 md:px-6 py-3 space-y-3">
      <div className="flex flex-wrap items-end gap-2">
        <div className="flex flex-col gap-1">
          <label className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider">
            Field
          </label>
          <select
            value={newField}
            onChange={(e) => {
              setNewField(e.target.value);
              const f = fields.find((fld) => fld.name === e.target.value);
              if (f) setNewOp(opsForField(f)[0].op);
            }}
            className="text-xs border border-outline-variant/40 rounded-lg px-2 py-1.5 bg-surface text-on-surface cursor-pointer focus:outline-none focus:border-primary"
          >
            {fields.map((f) => (
              <option key={`${f.position}-${f.name}`} value={f.name} className="bg-surface text-on-surface">
                {f.name} ({f.type})
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider">
            Condition
          </label>
          <select
            value={newOp}
            onChange={(e) => setNewOp(e.target.value)}
            className="text-xs border border-outline-variant/40 rounded-lg px-2 py-1.5 bg-surface text-on-surface cursor-pointer focus:outline-none focus:border-primary"
          >
            {ops.map((o) => (
              <option key={o.op} value={o.op} className="bg-surface text-on-surface">
                {o.label}
              </option>
            ))}
          </select>
        </div>
        {needsValue && (
          <div className="flex flex-col gap-1">
            <label className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider">
              Value
            </label>
            <input
              type="text"
              value={newValue}
              onChange={(e) => setNewValue(e.target.value)}
              placeholder="Enter value..."
              className="text-xs border border-outline-variant/40 rounded-lg px-2 py-1.5 bg-surface text-on-surface focus:outline-none focus:border-primary w-40"
            />
          </div>
        )}
        {needsValue2 && (
          <div className="flex flex-col gap-1">
            <label className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider">
              And
            </label>
            <input
              type="text"
              value={newValue2}
              onChange={(e) => setNewValue2(e.target.value)}
              placeholder="Enter value..."
              className="text-xs border border-outline-variant/40 rounded-lg px-2 py-1.5 bg-surface text-on-surface focus:outline-none focus:border-primary w-40"
            />
          </div>
        )}
        <button
          onClick={addFilter}
          disabled={!newField || (needsValue && !newValue)}
          className="px-3 py-1.5 text-xs font-semibold bg-primary text-on-primary rounded-lg cursor-pointer border-0 disabled:opacity-50 hover:brightness-110"
        >
          Add filter
        </button>
      </div>

      {filters.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {filters.map((flt, idx) => (
            <span
              key={idx}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-primary/10 text-primary text-xs"
            >
              <strong>{flt.field}</strong>
              <span className="opacity-70">{flt.op}</span>
              {flt.value && <span className="font-mono">{flt.value}</span>}
              {flt.value2 && <span className="font-mono">…{flt.value2}</span>}
              <button
                onClick={() => removeFilter(idx)}
                className="hover:text-error cursor-pointer bg-transparent border-0 p-0"
                aria-label={`Remove filter for ${flt.field}`}
              >
                <MdClose className="text-sm" />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Filter matching                                                    */
/* ------------------------------------------------------------------ */

function matchFilter(
  rec: DbfRecord,
  flt: ColumnFilter,
  fields: DbfFieldDescriptor[],
): boolean {
  const field = fields.find((f) => f.name === flt.field);
  if (!field) return true;
  const cell = rec.values[flt.field];
  const full = cellToFullString(cell);
  const display = cellToDisplay(cell, false);

  switch (flt.op) {
    case "contains":
      return display.toLowerCase().includes(flt.value.toLowerCase());
    case "not_contains":
      return !display.toLowerCase().includes(flt.value.toLowerCase());
    case "equals":
      return display.toLowerCase() === flt.value.toLowerCase();
    case "starts_with":
      return display.toLowerCase().startsWith(flt.value.toLowerCase());
    case "ends_with":
      return display.toLowerCase().endsWith(flt.value.toLowerCase());
    case "is_empty":
      return full.trim() === "";
    case "is_not_empty":
      return full.trim() !== "";
    case "eq": {
      const n = parseFloat(flt.value);
      const c =
        cell.kind === "number" ? (cell.value ?? NaN) : parseFloat(display);
      return Number.isFinite(n) && Number.isFinite(c) && c === n;
    }
    case "gt": {
      const n = parseFloat(flt.value);
      const c =
        cell.kind === "number" ? (cell.value ?? NaN) : parseFloat(display);
      return Number.isFinite(c) && c > n;
    }
    case "lt": {
      const n = parseFloat(flt.value);
      const c =
        cell.kind === "number" ? (cell.value ?? NaN) : parseFloat(display);
      return Number.isFinite(c) && c < n;
    }
    case "between": {
      const lo = parseFloat(flt.value);
      const hi = parseFloat(flt.value2 ?? "");
      const c =
        cell.kind === "number" ? (cell.value ?? NaN) : parseFloat(display);
      return Number.isFinite(c) && c >= lo && c <= hi;
    }
    case "on":
      return display === flt.value;
    case "before":
      return display < flt.value && display !== "";
    case "after":
      return display > flt.value && display !== "";
    case "is_true":
      return cell.kind === "boolean" && cell.value === true;
    case "is_false":
      return cell.kind === "boolean" && cell.value === false;
    case "is_unknown":
      return cell.kind === "boolean" && cell.value === null;
    case "is_invalid_date":
      return cell.kind === "date" && cell.value === null;
    default:
      return true;
  }
}

function compareCells(a: DbfCellValue, b: DbfCellValue): number {
  const av = cellToFullString(a);
  const bv = cellToFullString(b);
  // Numbers sort numerically when both are numeric
  if (a.kind === "number" && b.kind === "number") {
    const an = a.value ?? -Infinity;
    const bn = b.value ?? -Infinity;
    return an - bn;
  }
  if (av < bv) return -1;
  if (av > bv) return 1;
  return 0;
}
