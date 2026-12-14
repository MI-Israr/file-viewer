"use client";

import { useState, useMemo, useRef, useEffect, useCallback } from "react";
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
  MdClose,
  MdAutorenew,
  MdStorage,
  MdLock,
  MdCheckCircle,
} from "react-icons/md";
import type {
  AccessDatabaseDocument,
  AccessTableSummary,
  AccessColumn,
  AccessCellValue,
  AccessRowBatch,
  MdbParseResult,
} from "@/utils/mdbUtils";
import {
  exportRowsCsv,
  exportRowsJson,
  exportRowsJsonl,
  exportSchemaJson,
  exportSchemaCsv,
  exportWarningsText,
  formatBytes,
  formatDuration,
  copyToClipboard,
  downloadText,
  baseFilename,
  MDB_LIMITS,
} from "@/utils/mdbUtils";

interface MdbViewerDashboardProps {
  data: MdbParseResult;
  filename: string;
  filesize: number;
  fileObject: File | null;
  onBack: () => void;
  workerRef: React.RefObject<Worker | null>;
  viewingSample?: boolean;
}

type TabKey = "overview" | "tables" | "schema" | "warnings";
type TableTypeFilter = "user" | "system" | "all";

const MAX_CELL_DISPLAY = 200;

export default function MdbViewerDashboard({
  data,
  filename,
  filesize,
  fileObject,
  onBack,
  workerRef,
  viewingSample = false,
}: MdbViewerDashboardProps) {
  const { document: doc } = data;

  const [tab, setTab] = useState<TabKey>("tables");
  const [tableSearch, setTableSearch] = useState("");
  const [tableTypeFilter, setTableTypeFilter] =
    useState<TableTypeFilter>("user");
  const [showSystemTables, setShowSystemTables] = useState(false);
  const [selectedTable, setSelectedTable] = useState<string | null>(null);
  const [tableColumns, setTableColumns] = useState<AccessColumn[]>([]);
  const [tableRows, setTableRows] = useState<AccessCellValue[][]>([]);
  const [rowOffset, setRowOffset] = useState(0);
  const [rowLimit, setRowLimit] = useState<number>(
    MDB_LIMITS.defaultPreviewRows,
  );
  const [totalRows, setTotalRows] = useState(0);
  const [loadingRows, setLoadingRows] = useState(false);
  const [rowError, setRowError] = useState<string | null>(null);
  const [rowSearch, setRowSearch] = useState("");
  const [debouncedRowSearch, setDebouncedRowSearch] = useState("");
  const [hiddenColumns, setHiddenColumns] = useState<Set<string>>(new Set());
  const [showColumnToggle, setShowColumnToggle] = useState(false);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [copyFeedback, setCopyFeedback] = useState<string | null>(null);
  const [expandedCell, setExpandedCell] = useState<string | null>(null);
  const [binaryInspector, setBinaryInspector] =
    useState<AccessCellValue | null>(null);

  const exportMenuRef = useRef<HTMLDivElement>(null);
  const columnToggleRef = useRef<HTMLDivElement>(null);
  const tableContainerRef = useRef<HTMLDivElement>(null);
  const [tableHeight, setTableHeight] = useState(500);

  // Reset state when file changes
  useEffect(() => {
    setTab("tables");
    setTableSearch("");
    setTableTypeFilter("user");
    setShowSystemTables(false);
    setSelectedTable(null);
    setTableColumns([]);
    setTableRows([]);
    setRowOffset(0);
    setRowLimit(MDB_LIMITS.defaultPreviewRows);
    setTotalRows(0);
    setRowError(null);
    setRowSearch("");
    setHiddenColumns(new Set());
    setExpandedCell(null);
    setBinaryInspector(null);
  }, [filename, filesize]);

  // Debounce row search
  useEffect(() => {
    const t = setTimeout(() => setDebouncedRowSearch(rowSearch), 200);
    return () => clearTimeout(t);
  }, [rowSearch]);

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
    if (!tableContainerRef.current || tab !== "tables" || !selectedTable)
      return;
    const update = () => {
      if (tableContainerRef.current) {
        const rect = tableContainerRef.current.getBoundingClientRect();
        const header =
          tableContainerRef.current.querySelector(".mdb-table-header");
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
  }, [tab, selectedTable]);

  // Listen for row-batch messages from the worker
  useEffect(() => {
    const worker = workerRef.current;
    if (!worker) return;
    const handler = (e: MessageEvent) => {
      const { status, tableName, columns, rows, offset, total, reason } =
        e.data || {};
      if (status === "rows" && tableName === selectedTable) {
        setTableColumns(columns || []);
        setTableRows(rows || []);
        setRowOffset(offset || 0);
        setTotalRows(total || 0);
        setLoadingRows(false);
      } else if (status === "error" && loadingRows) {
        setLoadingRows(false);
        setRowError(reason || "An error occurred while reading table records.");
      }
    };
    worker.addEventListener("message", handler);
    return () => worker.removeEventListener("message", handler);
  }, [workerRef, selectedTable, loadingRows]);

  // Load rows for the selected table on demand
  const loadTableRows = useCallback(
    (tableName: string, offset: number, limit: number) => {
      const worker = workerRef.current;
      if (!worker) return;
      setLoadingRows(true);
      setRowError(null);
      worker.postMessage({
        type: "load-table-rows",
        tableName,
        offset,
        limit,
      });
    },
    [workerRef],
  );

  // When a table is selected, load its first batch
  useEffect(() => {
    if (selectedTable) {
      setRowOffset(0);
      loadTableRows(selectedTable, 0, rowLimit);
    }
  }, [selectedTable, rowLimit, loadTableRows]);

  // Filtered tables
  const filteredTables = useMemo(() => {
    const q = tableSearch.toLowerCase();
    return doc.tables.filter((t) => {
      if (tableTypeFilter === "user" && t.type !== "user") return false;
      if (tableTypeFilter === "system" && t.type !== "system") return false;
      if (tableTypeFilter === "all" && !showSystemTables && t.type === "system")
        return false;
      if (!q) return true;
      return (
        t.name.toLowerCase().includes(q) ||
        String(t.rowCount).includes(q) ||
        String(t.columnCount).includes(q)
      );
    });
  }, [doc.tables, tableSearch, tableTypeFilter, showSystemTables]);

  // Filtered rows (client-side, within the loaded batch only)
  const filteredRows = useMemo(() => {
    if (!debouncedRowSearch) return tableRows;
    const q = debouncedRowSearch.toLowerCase();
    return tableRows.filter((row) =>
      row.some((cell) => cell.display.toLowerCase().includes(q)),
    );
  }, [tableRows, debouncedRowSearch]);

  const visibleColumns = useMemo(
    () => tableColumns.filter((c) => !hiddenColumns.has(c.name)),
    [tableColumns, hiddenColumns],
  );

  const handleCopy = async (text: string, label: string) => {
    const ok = await copyToClipboard(text);
    setCopyFeedback(ok ? `${label} copied` : "Copy failed");
    setTimeout(() => setCopyFeedback(null), 2000);
  };

  const handleExport = (kind: string) => {
    setExportMenuOpen(false);
    const base = baseFilename(filename);
    switch (kind) {
      case "rows-csv":
        downloadText(
          exportRowsCsv(visibleColumns, filteredRows),
          `${base}-${selectedTable}.csv`,
        );
        break;
      case "rows-json":
        downloadText(
          exportRowsJson(visibleColumns, filteredRows),
          `${base}-${selectedTable}.json`,
          "application/json;charset=utf-8",
        );
        break;
      case "rows-jsonl":
        downloadText(
          exportRowsJsonl(visibleColumns, filteredRows),
          `${base}-${selectedTable}.jsonl`,
          "application/jsonl;charset=utf-8",
        );
        break;
      case "schema-json":
        downloadText(
          exportSchemaJson(tableColumns),
          `${base}-${selectedTable}-schema.json`,
          "application/json;charset=utf-8",
        );
        break;
      case "schema-csv":
        downloadText(
          exportSchemaCsv(tableColumns),
          `${base}-${selectedTable}-schema.csv`,
        );
        break;
      case "warnings":
        downloadText(
          exportWarningsText(doc),
          `${base}-warnings.txt`,
          "text/plain;charset=utf-8",
        );
        break;
    }
  };

  const tabs: {
    key: TabKey;
    label: string;
    icon: React.ReactNode;
    show?: boolean;
  }[] = [
    {
      key: "overview",
      label: "Overview",
      icon: <MdInfo className="text-base" />,
    },
    {
      key: "tables",
      label: "Tables",
      icon: <MdTableRows className="text-base" />,
    },
    {
      key: "schema",
      label: "Schema",
      icon: <MdSchema className="text-base" />,
      show: !!selectedTable,
    },
    {
      key: "warnings",
      label: "Warnings",
      icon: <MdWarning className="text-base" />,
      show: doc.warnings.length > 0,
    },
  ];

  const visibleTabs = tabs.filter((t) => t.show === undefined || t.show);

  return (
    <ViewerShell
      filename={filename}
      filesize={filesize}
      onBack={onBack}
      fileObject={fileObject}
      viewingSample={viewingSample}
      sidebarTitle="Tables"
      statsText={`${doc.userTableCount} user tables · ${doc.tableCount} total`}
      searchPlaceholder="Search tables..."
      searchValue={tableSearch}
      onSearchChange={setTableSearch}
      exportLabel="Export"
      exportMenuContent={
        <div className="absolute right-0 mt-2 w-56 bg-surface-container [html.light_&]:bg-white border border-outline-variant/40 rounded-xl shadow-lg z-50 py-1">
          <ExportItem
            label="Rows as CSV"
            onClick={() => handleExport("rows-csv")}
            disabled={!selectedTable || tableRows.length === 0}
          />
          <ExportItem
            label="Rows as JSON"
            onClick={() => handleExport("rows-json")}
            disabled={!selectedTable || tableRows.length === 0}
          />
          <ExportItem
            label="Rows as JSONL"
            onClick={() => handleExport("rows-jsonl")}
            disabled={!selectedTable || tableRows.length === 0}
          />
          <div className="border-t border-outline-variant/20 my-1" />
          <ExportItem
            label="Schema as JSON"
            onClick={() => handleExport("schema-json")}
            disabled={!selectedTable || tableColumns.length === 0}
          />
          <ExportItem
            label="Schema as CSV"
            onClick={() => handleExport("schema-csv")}
            disabled={!selectedTable || tableColumns.length === 0}
          />
          {doc.warnings.length > 0 && (
            <>
              <div className="border-t border-outline-variant/20 my-1" />
              <ExportItem
                label="Warnings report"
                onClick={() => handleExport("warnings")}
              />
            </>
          )}
        </div>
      }
      exportMenuOpen={exportMenuOpen}
      exportMenuRef={exportMenuRef}
      sidebarContent={
        <div className="flex flex-col h-full">
          <div className="px-3 py-2 flex items-center gap-2 border-b border-outline-variant/20">
            <select
              value={tableTypeFilter}
              onChange={(e) =>
                setTableTypeFilter(e.target.value as TableTypeFilter)
              }
              className="text-xs bg-surface-container-high rounded px-2 py-1 border border-outline-variant/30 text-on-surface"
              aria-label="Filter tables by type"
            >
              <option value="user">User tables</option>
              <option value="all">All tables</option>
              <option value="system">System tables</option>
            </select>
            {tableTypeFilter === "all" && (
              <label className="flex items-center gap-1 text-xs text-on-surface-variant">
                <input
                  type="checkbox"
                  checked={showSystemTables}
                  onChange={(e) => setShowSystemTables(e.target.checked)}
                  className="accent-primary"
                />
                System
              </label>
            )}
          </div>
          <div className="flex-1 overflow-y-auto">
            {filteredTables.length === 0 ? (
              <p className="text-xs text-on-surface-variant p-4 text-center">
                No tables match the current filter.
              </p>
            ) : (
              <ul className="py-1">
                {filteredTables.map((t) => (
                  <li key={`${t.type}-${t.name}`}>
                    <button
                      onClick={() => {
                        setSelectedTable(t.name);
                        setTab(t.type === "system" ? "tables" : "tables");
                      }}
                      className={`w-full text-left px-3 py-2 text-sm transition-colors flex flex-col gap-0.5 border-l-2 ${
                        selectedTable === t.name
                          ? "bg-primary/10 border-primary text-primary"
                          : "border-transparent hover:bg-surface-container-high/40 text-on-surface"
                      }`}
                    >
                      <span className="font-medium truncate flex items-center gap-1.5">
                        {t.type === "system" && (
                          <span
                            className="text-[10px] px-1 rounded bg-on-surface-variant/15 text-on-surface-variant"
                            title="System table"
                          >
                            SYS
                          </span>
                        )}
                        {t.type === "linked" && (
                          <span
                            className="text-[10px] px-1 rounded bg-amber-500/20 text-amber-600"
                            title="Linked table"
                          >
                            LINK
                          </span>
                        )}
                        {t.name}
                      </span>
                      <span className="text-[11px] text-on-surface-variant pl-0.5">
                        {t.rowCount} rows · {t.columnCount} cols
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      }
    >
      <div className="flex flex-col h-full">
        {/* Tabs */}
        <div
          className="flex items-center gap-1 px-3 py-2 border-b border-outline-variant/20 overflow-x-auto"
          role="tablist"
        >
          {visibleTabs.map((t) => (
            <button
              key={t.key}
              role="tab"
              aria-selected={tab === t.key}
              onClick={() => setTab(t.key)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium rounded-lg whitespace-nowrap transition-colors ${
                tab === t.key
                  ? "bg-primary/15 text-primary"
                  : "text-on-surface-variant hover:bg-surface-container-high/40"
              }`}
            >
              {t.icon}
              {t.label}
              {t.key === "warnings" && doc.warnings.length > 0 && (
                <span className="ml-1 text-[10px] px-1.5 rounded-full bg-amber-500/20 text-amber-600">
                  {doc.warnings.length}
                </span>
              )}
            </button>
          ))}
          {copyFeedback && (
            <span className="ml-auto text-xs text-primary font-medium">
              {copyFeedback}
            </span>
          )}
        </div>

        {/* Tab content */}
        <div className="flex-1 overflow-hidden">
          {tab === "overview" && (
            <OverviewPanel doc={doc} filesize={filesize} />
          )}
          {tab === "tables" && (
            <TablesPanel
              selectedTable={selectedTable}
              tableColumns={tableColumns}
              filteredRows={filteredRows}
              visibleColumns={visibleColumns}
              loadingRows={loadingRows}
              rowError={rowError}
              rowOffset={rowOffset}
              rowLimit={rowLimit}
              totalRows={totalRows}
              rowSearch={rowSearch}
              setRowSearch={setRowSearch}
              setRowLimit={setRowLimit}
              loadTableRows={loadTableRows}
              hiddenColumns={hiddenColumns}
              setHiddenColumns={setHiddenColumns}
              showColumnToggle={showColumnToggle}
              setShowColumnToggle={setShowColumnToggle}
              columnToggleRef={columnToggleRef}
              tableContainerRef={tableContainerRef}
              tableHeight={tableHeight}
              expandedCell={expandedCell}
              setExpandedCell={setExpandedCell}
              setBinaryInspector={setBinaryInspector}
              onCopy={handleCopy}
            />
          )}
          {tab === "schema" && (
            <SchemaPanel columns={tableColumns} onCopy={handleCopy} />
          )}
          {tab === "warnings" && <WarningsPanel doc={doc} />}
        </div>
      </div>

      {/* Binary inspector modal */}
      {binaryInspector && (
        <BinaryInspector
          cell={binaryInspector}
          onClose={() => setBinaryInspector(null)}
          onCopy={handleCopy}
        />
      )}
    </ViewerShell>
  );
}

/* ------------------------------------------------------------------ */
/*  Overview panel                                                    */
/* ------------------------------------------------------------------ */

function OverviewPanel({
  doc,
  filesize,
}: {
  doc: AccessDatabaseDocument;
  filesize: number;
}) {
  const rows: { label: string; value: string }[] = [
    { label: "Filename", value: doc.databaseName },
    { label: "File size", value: formatBytes(filesize) },
    {
      label: "Filename extension",
      value: doc.sourceFormat === "accdb" ? ".accdb" : ".mdb",
    },
    { label: "Detected format", value: doc.detectedFormat },
    { label: "Detected version", value: doc.detectedVersion },
    { label: "Engine family", value: doc.engineFamily },
    {
      label: "Parser",
      value: `${doc.parserMetadata.parserName} v${doc.parserMetadata.parserVersion}`,
    },
    { label: "Creation date", value: doc.creationDate ?? "Not available" },
    { label: "Default sort order", value: doc.encoding },
    {
      label: "Password / encryption",
      value: doc.passwordProtected ? "Protected" : "Not detected",
    },
    { label: "Total tables", value: String(doc.tableCount) },
    { label: "User tables", value: String(doc.userTableCount) },
    { label: "System tables", value: String(doc.systemTableCount) },
    { label: "Linked tables", value: String(doc.linkedTableCount) },
    { label: "Warnings", value: String(doc.warnings.length) },
  ];
  return (
    <div className="h-full overflow-y-auto p-4 md:p-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 max-w-4xl">
        {rows.map((r) => (
          <div
            key={r.label}
            className="bg-surface-container [html.light_&]:bg-white border border-outline-variant/30 rounded-xl p-4"
          >
            <div className="text-[11px] uppercase tracking-wide text-on-surface-variant font-semibold">
              {r.label}
            </div>
            <div className="text-sm text-on-surface font-medium mt-1 break-words">
              {r.value}
            </div>
          </div>
        ))}
      </div>
      {doc.passwordProtected && (
        <div className="mt-4 flex items-start gap-2 p-4 bg-amber-500/10 border border-amber-500/30 rounded-xl max-w-4xl">
          <MdLock className="text-amber-600 text-xl flex-shrink-0 mt-0.5" />
          <p className="text-sm text-on-surface">
            This Microsoft Access database appears to be password protected or
            encrypted. The browser viewer cannot currently open protected
            database content.
          </p>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Tables panel (record data grid)                                   */
/* ------------------------------------------------------------------ */

interface TablesPanelProps {
  selectedTable: string | null;
  tableColumns: AccessColumn[];
  filteredRows: AccessCellValue[][];
  visibleColumns: AccessColumn[];
  loadingRows: boolean;
  rowError: string | null;
  rowOffset: number;
  rowLimit: number;
  totalRows: number;
  rowSearch: string;
  setRowSearch: (v: string) => void;
  setRowLimit: (v: number) => void;
  loadTableRows: (tableName: string, offset: number, limit: number) => void;
  hiddenColumns: Set<string>;
  setHiddenColumns: (s: Set<string>) => void;
  showColumnToggle: boolean;
  setShowColumnToggle: (v: boolean) => void;
  columnToggleRef: React.RefObject<HTMLDivElement | null>;
  tableContainerRef: React.RefObject<HTMLDivElement | null>;
  tableHeight: number;
  expandedCell: string | null;
  setExpandedCell: (v: string | null) => void;
  setBinaryInspector: (c: AccessCellValue | null) => void;
  onCopy: (text: string, label: string) => void;
}

function TablesPanel(props: TablesPanelProps) {
  const {
    selectedTable,
    tableColumns,
    filteredRows,
    visibleColumns,
    loadingRows,
    rowError,
    rowOffset,
    rowLimit,
    totalRows,
    rowSearch,
    setRowSearch,
    setRowLimit,
    loadTableRows,
    hiddenColumns,
    setHiddenColumns,
    showColumnToggle,
    setShowColumnToggle,
    columnToggleRef,
    tableContainerRef,
    tableHeight,
    expandedCell,
    setExpandedCell,
    setBinaryInspector,
    onCopy,
  } = props;

  if (!selectedTable) {
    return (
      <div className="h-full flex items-center justify-center p-6">
        <div className="text-center max-w-md">
          <MdTableRows className="text-4xl text-on-surface-variant/40 mx-auto mb-3" />
          <p className="text-on-surface-variant text-sm">
            Select a table from the sidebar to preview its records. Records are
            loaded in bounded batches and never in full for large tables.
          </p>
        </div>
      </div>
    );
  }

  if (loadingRows && filteredRows.length === 0) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  if (rowError && filteredRows.length === 0) {
    return (
      <div className="h-full flex items-center justify-center p-6">
        <div className="text-center max-w-md">
          <MdWarning className="text-4xl text-amber-500 mx-auto mb-3" />
          <p className="text-on-surface text-sm font-medium">{rowError}</p>
        </div>
      </div>
    );
  }

  const toggleColumn = (name: string) => {
    const next = new Set(hiddenColumns);
    if (next.has(name)) next.delete(name);
    else next.add(name);
    setHiddenColumns(next);
  };

  return (
    <div className="flex flex-col h-full">
      {/* Toolbar */}
      <div className="flex items-center gap-2 px-3 py-2 border-b border-outline-variant/20 flex-wrap">
        <div className="relative flex-1 min-w-[160px] max-w-xs">
          <MdSearch className="absolute left-2 top-1/2 -translate-y-1/2 text-on-surface-variant/60" />
          <input
            value={rowSearch}
            onChange={(e) => setRowSearch(e.target.value)}
            placeholder="Search loaded rows..."
            className="w-full pl-8 pr-3 py-1.5 text-sm bg-surface-container-high rounded-lg border border-outline-variant/30 text-on-surface focus:outline-none focus:ring-1 focus:ring-primary"
            aria-label="Search loaded rows"
          />
        </div>
        <select
          value={rowLimit}
          onChange={(e) => setRowLimit(Number(e.target.value))}
          className="text-xs bg-surface-container-high rounded px-2 py-1.5 border border-outline-variant/30 text-on-surface"
          aria-label="Rows per batch"
        >
          {MDB_LIMITS.rowBatchOptions.map((n) => (
            <option key={n} value={n}>
              {n} rows
            </option>
          ))}
        </select>
        <div className="relative" ref={columnToggleRef}>
          <button
            onClick={() => setShowColumnToggle(!showColumnToggle)}
            className="text-xs px-2 py-1.5 rounded-lg border border-outline-variant/30 hover:bg-surface-container-high/40 text-on-surface"
            aria-label="Toggle column visibility"
          >
            Columns
          </button>
          {showColumnToggle && (
            <div className="absolute left-0 mt-2 w-56 max-h-64 overflow-y-auto bg-surface-container [html.light_&]:bg-white border border-outline-variant/40 rounded-xl shadow-lg z-50 py-1">
              {tableColumns.map((c) => (
                <label
                  key={c.name}
                  className="flex items-center gap-2 px-3 py-1.5 text-xs hover:bg-surface-container-high/40 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={!hiddenColumns.has(c.name)}
                    onChange={() => toggleColumn(c.name)}
                    className="accent-primary"
                  />
                  <span className="truncate">{c.name}</span>
                  <span className="ml-auto text-on-surface-variant/60">
                    {c.sourceType}
                  </span>
                </label>
              ))}
            </div>
          )}
        </div>
        <span className="text-xs text-on-surface-variant ml-auto">
          {rowOffset + 1}–{Math.min(rowOffset + rowLimit, totalRows)} of{" "}
          {totalRows}
        </span>
      </div>

      {/* Pagination */}
      <div className="flex items-center gap-2 px-3 py-1.5 border-b border-outline-variant/20 text-xs">
        <button
          disabled={rowOffset === 0}
          onClick={() =>
            loadTableRows(
              selectedTable,
              Math.max(0, rowOffset - rowLimit),
              rowLimit,
            )
          }
          className="px-2 py-1 rounded border border-outline-variant/30 disabled:opacity-40 hover:bg-surface-container-high/40"
        >
          ← Prev
        </button>
        <button
          disabled={rowOffset + rowLimit >= totalRows}
          onClick={() =>
            loadTableRows(selectedTable, rowOffset + rowLimit, rowLimit)
          }
          className="px-2 py-1 rounded border border-outline-variant/30 disabled:opacity-40 hover:bg-surface-container-high/40"
        >
          Next →
        </button>
        {loadingRows && (
          <span className="text-on-surface-variant">Loading…</span>
        )}
      </div>

      {/* Grid */}
      <div ref={tableContainerRef} className="flex-1 overflow-hidden">
        {visibleColumns.length === 0 ? (
          <div className="h-full flex items-center justify-center text-sm text-on-surface-variant">
            No columns to display.
          </div>
        ) : filteredRows.length === 0 ? (
          <div className="h-full flex items-center justify-center text-sm text-on-surface-variant">
            No rows match the current search.
          </div>
        ) : (
          <div className="h-full flex flex-col">
            {/* Header */}
            <div className="mdb-table-header flex border-b border-outline-variant/30 bg-surface-container-high/30">
              <div className="w-12 flex-shrink-0 px-2 py-2 text-[11px] font-semibold text-on-surface-variant border-r border-outline-variant/20">
                #
              </div>
              {visibleColumns.map((c) => (
                <div
                  key={c.name}
                  className="flex-1 min-w-[120px] px-3 py-2 text-[11px] font-semibold text-on-surface border-r border-outline-variant/20 truncate"
                  title={`${c.name} (${c.sourceType})`}
                >
                  {c.name}
                  <span className="ml-1 text-on-surface-variant/50 font-normal">
                    {c.sourceType}
                  </span>
                </div>
              ))}
            </div>
            {/* Virtualized rows */}
            <List
              height={tableHeight}
              itemCount={filteredRows.length}
              itemSize={36}
              width="100%"
              className="mdb-grid"
            >
              {({ index, style }: { index: number; style: any }) => {
                const row = filteredRows[index];
                return (
                  <div
                    style={style}
                    className={`flex border-b border-outline-variant/10 ${
                      index % 2 ? "bg-surface-container-high/10" : ""
                    }`}
                  >
                    <div className="w-12 flex-shrink-0 px-2 py-1 text-[11px] text-on-surface-variant/70 border-r border-outline-variant/20 flex items-center">
                      {rowOffset + index + 1}
                    </div>
                    {visibleColumns.map((col, ci) => {
                      const cell = row[ci];
                      const cellKey = `${index}-${ci}`;
                      const isExpanded = expandedCell === cellKey;
                      const display =
                        cell.display.length > MAX_CELL_DISPLAY && !isExpanded
                          ? cell.display.slice(0, MAX_CELL_DISPLAY) + "…"
                          : cell.display;
                      return (
                        <div
                          key={col.name}
                          className="flex-1 min-w-[120px] px-3 py-1 text-xs border-r border-outline-variant/10 flex items-center gap-1 group"
                        >
                          {cell.isNull ? (
                            <span className="text-on-surface-variant/40 italic">
                              null
                            </span>
                          ) : (
                            <span
                              className={`truncate ${cell.unsupported ? "text-amber-600 italic" : "text-on-surface"}`}
                              title={cell.full || cell.display}
                            >
                              {display}
                            </span>
                          )}
                          <div className="ml-auto flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                            {cell.full &&
                              cell.full.length > MAX_CELL_DISPLAY && (
                                <button
                                  onClick={() =>
                                    setExpandedCell(isExpanded ? null : cellKey)
                                  }
                                  className="text-on-surface-variant/60 hover:text-primary p-0.5"
                                  title={isExpanded ? "Collapse" : "Expand"}
                                  aria-label={
                                    isExpanded ? "Collapse cell" : "Expand cell"
                                  }
                                >
                                  {isExpanded ? (
                                    <MdExpandLess className="text-sm" />
                                  ) : (
                                    <MdExpandMore className="text-sm" />
                                  )}
                                </button>
                              )}
                            {cell.binary && (
                              <button
                                onClick={() => setBinaryInspector(cell)}
                                className="text-on-surface-variant/60 hover:text-primary p-0.5"
                                title="Inspect binary value"
                                aria-label="Inspect binary value"
                              >
                                <MdInfo className="text-sm" />
                              </button>
                            )}
                            {!cell.isNull && (
                              <button
                                onClick={() =>
                                  onCopy(cell.full || cell.display, "Cell")
                                }
                                className="text-on-surface-variant/60 hover:text-primary p-0.5"
                                title="Copy cell"
                                aria-label="Copy cell value"
                              >
                                <MdContentCopy className="text-sm" />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                );
              }}
            </List>
          </div>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Schema panel                                                      */
/* ------------------------------------------------------------------ */

function SchemaPanel({
  columns,
  onCopy,
}: {
  columns: AccessColumn[];
  onCopy: (text: string, label: string) => void;
}) {
  if (columns.length === 0) {
    return (
      <div className="h-full flex items-center justify-center text-sm text-on-surface-variant">
        Select a table to view its schema.
      </div>
    );
  }
  return (
    <div className="h-full overflow-auto">
      <table className="w-full text-sm">
        <thead className="sticky top-0 bg-surface-container-high/80 backdrop-blur">
          <tr className="border-b border-outline-variant/30">
            <th className="text-left px-3 py-2 text-[11px] font-semibold text-on-surface-variant">
              #
            </th>
            <th className="text-left px-3 py-2 text-[11px] font-semibold text-on-surface-variant">
              Name
            </th>
            <th className="text-left px-3 py-2 text-[11px] font-semibold text-on-surface-variant">
              Source type
            </th>
            <th className="text-left px-3 py-2 text-[11px] font-semibold text-on-surface-variant">
              Normalized
            </th>
            <th className="text-left px-3 py-2 text-[11px] font-semibold text-on-surface-variant">
              Size
            </th>
            <th className="text-left px-3 py-2 text-[11px] font-semibold text-on-surface-variant">
              Precision
            </th>
            <th className="text-left px-3 py-2 text-[11px] font-semibold text-on-surface-variant">
              Scale
            </th>
            <th className="text-left px-3 py-2 text-[11px] font-semibold text-on-surface-variant">
              Nullable
            </th>
            <th className="text-left px-3 py-2 text-[11px] font-semibold text-on-surface-variant">
              Auto
            </th>
          </tr>
        </thead>
        <tbody>
          {columns.map((c, i) => (
            <tr
              key={c.name}
              className="border-b border-outline-variant/10 hover:bg-surface-container-high/20"
            >
              <td className="px-3 py-2 text-on-surface-variant/70">
                {c.ordinal}
              </td>
              <td className="px-3 py-2 font-medium text-on-surface flex items-center gap-1">
                {c.name}
                <button
                  onClick={() => onCopy(c.name, "Column name")}
                  className="text-on-surface-variant/40 hover:text-primary"
                  aria-label="Copy column name"
                >
                  <MdContentCopy className="text-xs" />
                </button>
              </td>
              <td className="px-3 py-2 text-on-surface-variant">
                {c.sourceType}
              </td>
              <td className="px-3 py-2 text-on-surface-variant">
                {c.normalizedType}
              </td>
              <td className="px-3 py-2 text-on-surface-variant">{c.size}</td>
              <td className="px-3 py-2 text-on-surface-variant">
                {c.precision ?? "—"}
              </td>
              <td className="px-3 py-2 text-on-surface-variant">
                {c.scale ?? "—"}
              </td>
              <td className="px-3 py-2">
                {c.nullable ? (
                  <MdCheckCircle className="text-green-500 text-sm" />
                ) : (
                  <MdClose className="text-on-surface-variant/40 text-sm" />
                )}
              </td>
              <td className="px-3 py-2 text-on-surface-variant">
                {c.autoLong || c.autoUUID ? "yes" : "—"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Warnings panel                                                    */
/* ------------------------------------------------------------------ */

function WarningsPanel({ doc }: { doc: AccessDatabaseDocument }) {
  if (doc.warnings.length === 0) {
    return (
      <div className="h-full flex items-center justify-center text-sm text-on-surface-variant">
        No warnings were detected while parsing this database.
      </div>
    );
  }
  return (
    <div className="h-full overflow-y-auto p-4 space-y-2">
      {doc.warnings.map((w, i) => (
        <div
          key={i}
          className="flex items-start gap-2 p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl"
        >
          <MdWarning className="text-amber-600 text-lg flex-shrink-0 mt-0.5" />
          <div>
            <div className="text-xs font-mono text-amber-700">{w.code}</div>
            <div className="text-sm text-on-surface">{w.message}</div>
          </div>
        </div>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Binary inspector modal                                            */
/* ------------------------------------------------------------------ */

function BinaryInspector({
  cell,
  onClose,
  onCopy,
}: {
  cell: AccessCellValue;
  onClose: () => void;
  onCopy: (text: string, label: string) => void;
}) {
  if (!cell.binary) return null;
  return (
    <div
      className="fixed inset-0 z-[4000] flex items-center justify-center bg-black/50 p-4"
      onClick={onClose}
    >
      <div
        className="bg-surface [html.light_&]:bg-white border border-outline-variant/40 rounded-2xl shadow-xl max-w-2xl w-full max-h-[80vh] overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-outline-variant/20">
          <h3 className="text-sm font-semibold text-on-surface">
            Binary value inspector
          </h3>
          <button
            onClick={onClose}
            className="text-on-surface-variant hover:text-primary"
            aria-label="Close inspector"
          >
            <MdClose />
          </button>
        </div>
        <div className="p-4 overflow-y-auto space-y-3 text-sm">
          <div>
            <span className="text-on-surface-variant">Type: </span>
            <span className="font-medium text-on-surface">
              {cell.sourceType}
            </span>
          </div>
          <div>
            <span className="text-on-surface-variant">Byte length: </span>
            <span className="font-medium text-on-surface">
              {cell.binary.byteLength}
            </span>
          </div>
          {cell.binary.mimeHint && (
            <div>
              <span className="text-on-surface-variant">Detected MIME: </span>
              <span className="font-medium text-on-surface">
                {cell.binary.mimeHint}
              </span>
            </div>
          )}
          <div>
            <div className="flex items-center justify-between mb-1">
              <span className="text-on-surface-variant">Hex preview:</span>
              <button
                onClick={() => onCopy(cell.binary!.hexPreview, "Hex")}
                className="text-xs text-primary hover:underline"
              >
                Copy
              </button>
            </div>
            <pre className="text-xs font-mono bg-surface-container-high/40 p-3 rounded-lg overflow-x-auto text-on-surface-variant break-all whitespace-pre-wrap">
              {cell.binary.hexPreview}
              {cell.binary.byteLength > 64 && "\n… (truncated)"}
            </pre>
          </div>
          <p className="text-xs text-on-surface-variant italic">
            OLE and binary values are treated as untrusted. Embedded objects are
            not executed or rendered as active content.
          </p>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Export menu item                                                  */
/* ------------------------------------------------------------------ */

function ExportItem({
  label,
  onClick,
  disabled,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className="w-full text-left px-3 py-2 text-sm text-on-surface hover:bg-surface-container-high/40 disabled:opacity-40 disabled:cursor-not-allowed"
    >
      {label}
    </button>
  );
}
