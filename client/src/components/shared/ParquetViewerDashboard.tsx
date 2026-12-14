"use client";

import { useState, useEffect, useRef, useMemo } from "react";
// @ts-ignore
import { FixedSizeList as List } from "react-window";
import ViewerShell from "./ViewerShell";
import {
  MdSearch,
  MdSearchOff,
  MdTerminal,
  MdAutorenew,
  MdPlayArrow,
  MdError,
  MdClose,
  MdFullscreen,
  MdFullscreenExit,
  MdTableRows,
  MdStorage,
  MdSchema,
  MdGridView,
  MdCode,
  MdDownload,
  MdExpandMore,
} from "react-icons/md";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface ColumnInfo {
  name: string;
  type: string;
  nullable: boolean;
}

interface QueryResult {
  columns: string[];
  rows: any[][];
}

interface ParquetMetadata {
  schema?: any[];
  rowGroups?: any[];
  totalRows?: number | null;
  columnCount?: number | null;
}

interface ParquetViewerDashboardProps {
  tables: ColumnInfo[];
  filename: string;
  filesize: number;
  fileObject: File | null;
  onBack: () => void;
  workerRef: React.RefObject<Worker | null>;
  viewingSample?: boolean;
  totalRows?: number | null;
  metadata?: ParquetMetadata | null;
}

type TabKey = "data" | "schema" | "rowgroups" | "sql" | "metadata";

const TABS: { key: TabKey; label: string; icon: React.ReactNode }[] = [
  { key: "data", label: "Data", icon: <MdTableRows className="text-base" /> },
  { key: "schema", label: "Schema", icon: <MdSchema className="text-base" /> },
  {
    key: "rowgroups",
    label: "Row Groups",
    icon: <MdGridView className="text-base" />,
  },
  { key: "sql", label: "SQL", icon: <MdTerminal className="text-base" /> },
  {
    key: "metadata",
    label: "Metadata",
    icon: <MdCode className="text-base" />,
  },
];

const PREVIEW_SIZES = [100, 500, 1000, 5000];

const SQL_TEMPLATES = [
  { label: "Preview rows", sql: "SELECT * FROM parquet_data LIMIT 100;" },
  {
    label: "Select columns",
    sql: "SELECT column1, column2 FROM parquet_data LIMIT 100;",
  },
  {
    label: "Filter values",
    sql: "SELECT * FROM parquet_data WHERE column1 > 0 LIMIT 500;",
  },
  {
    label: "Group and count",
    sql: "SELECT column1, COUNT(*) AS rows FROM parquet_data GROUP BY column1 ORDER BY rows DESC;",
  },
  {
    label: "Aggregate numeric",
    sql: "SELECT AVG(column1), SUM(column1), MIN(column1), MAX(column1) FROM parquet_data;",
  },
  {
    label: "Find null values",
    sql: "SELECT * FROM parquet_data WHERE column1 IS NULL LIMIT 100;",
  },
  {
    label: "Top values",
    sql: "SELECT column1, COUNT(*) AS cnt FROM parquet_data GROUP BY column1 ORDER BY cnt DESC LIMIT 10;",
  },
  { label: "Count rows", sql: "SELECT COUNT(*) AS total FROM parquet_data;" },
];

// ---------------------------------------------------------------------------
// Safe identifier quoting
// ---------------------------------------------------------------------------

function quoteIdentifier(name: string): string {
  return '"' + name.replace(/"/g, '""') + '"';
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export default function ParquetViewerDashboard({
  tables: columns,
  filename,
  filesize,
  fileObject,
  onBack,
  workerRef,
  viewingSample = false,
  totalRows: initialTotalRows = null,
  metadata: initialMetadata = null,
}: ParquetViewerDashboardProps) {
  const [activeTab, setActiveTab] = useState<TabKey>("data");
  const [sqlQuery, setSqlQuery] = useState(
    "SELECT * FROM parquet_data LIMIT 100;",
  );
  const [queryResults, setQueryResults] = useState<QueryResult | null>(null);
  const [queryError, setQueryError] = useState<string | null>(null);
  const [searchRecordQuery, setSearchRecordQuery] = useState("");
  const [isConsoleCollapsed, setIsConsoleCollapsed] = useState(false);
  const [consoleHeight, setConsoleHeight] = useState(200);
  const [gridHeight, setGridHeight] = useState(500);
  const [isExecuting, setIsExecuting] = useState(false);
  const [pendingQueryId, setPendingQueryId] = useState<string | null>(null);
  const [previewSize, setPreviewSize] = useState(500);
  const [totalRows] = useState<number | null>(initialTotalRows);
  const [metadata] = useState<ParquetMetadata | null>(initialMetadata);
  const [selectedColumns, setSelectedColumns] = useState<Set<string>>(
    new Set(),
  );
  const [columnSearchQuery, setColumnSearchQuery] = useState("");
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [exportLoading, setExportLoading] = useState(false);
  const [resultTruncated, setResultTruncated] = useState(false);

  const exportMenuRef = useRef<HTMLDivElement>(null);
  const isDragging = useRef(false);

  // -------------------------------------------------------------------------
  // Drag-resize handlers
  // -------------------------------------------------------------------------
  const handleMouseMove = (e: MouseEvent) => {
    if (!isDragging.current) return;
    const el = document.getElementById("parquet-query-console");
    if (el) {
      const rect = el.getBoundingClientRect();
      setConsoleHeight(Math.max(120, Math.min(e.clientY - rect.top, 500)));
    }
  };
  const handleMouseUp = () => {
    isDragging.current = false;
    document.removeEventListener("mousemove", handleMouseMove);
    document.removeEventListener("mouseup", handleMouseUp);
  };
  const handleMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    isDragging.current = true;
    document.addEventListener("mousemove", handleMouseMove);
    document.addEventListener("mouseup", handleMouseUp);
  };

  useEffect(() => {
    return () => {
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
    };
  }, []);

  // -------------------------------------------------------------------------
  // Initialize: select all columns, load metadata, run initial preview
  // -------------------------------------------------------------------------
  useEffect(() => {
    if (columns.length > 0) {
      setSelectedColumns(new Set(columns.map((c) => c.name)));
    }
  }, [columns]);

  // Extract metadata from initial load data (passed as `tables` prop is columns;
  // the full metadata comes via the worker "ok" message which ViewerPageLayout
  // stores in parsedData). We receive columns + totalRows + metadata via props
  // through the `tables` param — but ViewerPageLayout passes the whole parsedData
  // object as `data`. Let's handle both shapes.
  // Actually the renderDashboard callback receives `data` which is parsedData.
  // For Parquet, parsedData = { columns, totalRows, metadata, fileName }.

  // -------------------------------------------------------------------------
  // Worker message listener
  // -------------------------------------------------------------------------
  useEffect(() => {
    const worker = workerRef.current;
    if (!worker) return;

    const handleMessage = (e: MessageEvent) => {
      const {
        status,
        reason,
        queryId,
        columns: resCols,
        rows,
        truncated,
        url,
        filename: dlFilename,
      } = e.data;

      // Handle export download
      if (status === "exported" && url) {
        const a = document.createElement("a");
        a.href = url;
        a.download = dlFilename || "parquet-export";
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setExportLoading(false);
        return;
      }

      if (status === "exported_ok") {
        setExportLoading(false);
        return;
      }

      // Filter: only handle query messages
      if (queryId === null || queryId === undefined) return;

      setIsExecuting(false);

      if (status === "ok") {
        setQueryError(null);
        setQueryResults({ columns: resCols || [], rows: rows || [] });
        setResultTruncated(!!truncated);
      } else if (status === "error") {
        setQueryError(reason || "An error occurred running the query.");
        setQueryResults(null);
      }
    };

    worker.addEventListener("message", handleMessage);
    return () => worker.removeEventListener("message", handleMessage);
  }, [workerRef]);

  // -------------------------------------------------------------------------
  // Query execution
  // -------------------------------------------------------------------------
  const runSql = (queryText: string, queryId: string, maxRows?: number) => {
    if (!queryText.trim() || !workerRef.current) return;
    setIsExecuting(true);
    setPendingQueryId(queryId);
    workerRef.current.postMessage({
      type: "query",
      sql: queryText,
      queryId,
      maxRows: maxRows || previewSize,
    });
  };

  // Run initial preview when columns are loaded
  useEffect(() => {
    if (columns.length > 0 && !queryResults) {
      runInitialPreview();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [columns]);

  const runInitialPreview = () => {
    const colList = columns.map((c) => quoteIdentifier(c.name)).join(", ");
    const sql = `SELECT ${colList} FROM parquet_data LIMIT ${previewSize}`;
    setSqlQuery(sql);
    runSql(sql, "initial-preview", previewSize);
  };

  const handlePreviewSizeChange = (size: number) => {
    setPreviewSize(size);
    const colList = getSelectedColumnList();
    const sql = `SELECT ${colList} FROM parquet_data LIMIT ${size}`;
    setSqlQuery(sql);
    runSql(sql, `preview-${size}`, size);
  };

  const getSelectedColumnList = (): string => {
    if (selectedColumns.size === 0) {
      return "";
    }
    if (selectedColumns.size === columns.length) {
      return "*";
    }
    return Array.from(selectedColumns)
      .map((name) => quoteIdentifier(name))
      .join(", ");
  };

  // Re-run the data preview query when selected columns change
  useEffect(() => {
    // Skip if columns aren't loaded or we haven't done initial preview yet
    if (columns.length === 0 || !queryResults) return;

    const colList = getSelectedColumnList();
    if (!colList) {
      // If no columns are selected, empty the data table immediately
      setQueryResults({ columns: [], rows: [] });
      setSqlQuery("");
      return;
    }

    const sql = `SELECT ${colList} FROM parquet_data LIMIT ${previewSize}`;
    if (sql !== sqlQuery) {
      setSqlQuery(sql);
      runSql(sql, `preview-${previewSize}`, previewSize);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedColumns]);

  const handleColumnToggle = (name: string) => {
    setSelectedColumns((prev) => {
      const next = new Set(prev);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });
  };

  const handleSelectAllColumns = () => {
    setSelectedColumns(new Set(columns.map((c) => c.name)));
  };

  const handleClearAllColumns = () => {
    setSelectedColumns(new Set());
  };

  const handleCustomQueryRun = () => {
    setSearchRecordQuery("");
    runSql(sqlQuery, `custom-query`, 1000);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      handleCustomQueryRun();
    }
  };

  // -------------------------------------------------------------------------
  // Export
  // -------------------------------------------------------------------------
  const handleExport = (format: "csv" | "json" | "jsonl" | "parquet") => {
    if (!workerRef.current) return;
    setExportMenuOpen(false);
    setExportLoading(true);

    const colList = getSelectedColumnList();
    const baseSql = `SELECT ${colList} FROM parquet_data`;
    const baseName = filename.replace(/\.[^.]+$/, "") || "parquet-export";

    workerRef.current.postMessage({
      type: "export",
      format,
      sql: baseSql,
      queryId: `export-view`,
      filename: `${baseName}-export.${format}`,
    });
  };

  const handleExportQueryResults = (
    format: "csv" | "json" | "jsonl" | "parquet",
  ) => {
    if (!workerRef.current || !sqlQuery.trim()) return;
    setExportMenuOpen(false);
    setExportLoading(true);

    const baseName = filename.replace(/\.[^.]+$/, "") || "parquet-export";

    workerRef.current.postMessage({
      type: "export",
      format,
      sql: sqlQuery,
      queryId: `export-query`,
      filename: `${baseName}-query.${format}`,
    });
  };

  // Close export menu on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (
        exportMenuRef.current &&
        !exportMenuRef.current.contains(e.target as Node)
      ) {
        setExportMenuOpen(false);
      }
    };
    if (exportMenuOpen) {
      document.addEventListener("mousedown", handler);
      return () => document.removeEventListener("mousedown", handler);
    }
  }, [exportMenuOpen]);

  // -------------------------------------------------------------------------
  // Filtering
  // -------------------------------------------------------------------------
  const filteredRows = useMemo(() => {
    if (!queryResults?.rows) return [];
    const q = searchRecordQuery.toLowerCase().trim();
    if (!q) return queryResults.rows;
    return queryResults.rows.filter((row) =>
      row.some((val) => val !== null && String(val).toLowerCase().includes(q)),
    );
  }, [queryResults, searchRecordQuery]);

  const filteredColumns = useMemo(() => {
    const q = columnSearchQuery.toLowerCase().trim();
    if (!q) return columns;
    return columns.filter((c) => c.name.toLowerCase().includes(q));
  }, [columns, columnSearchQuery]);

  // Auto-calculate grid height
  useEffect(() => {
    if (filteredRows.length > 0) {
      const rowsHeight = filteredRows.length * 36 + 180;
      setGridHeight(Math.max(250, Math.min(rowsHeight, 550)));
    }
  }, [filteredRows]);

  // -------------------------------------------------------------------------
  // Grid rendering helpers
  // -------------------------------------------------------------------------
  const columnsCount = queryResults?.columns?.length || 0;
  const colWidth =
    columnsCount <= 4 ? "flex-1 min-w-[150px]" : "w-[180px] shrink-0";
  const colWidthPx = 180;
  const totalWidth =
    columnsCount <= 4 ? "100%" : `${columnsCount * colWidthPx}px`;

  const renderCellValue = (val: any): React.ReactNode => {
    if (val === null || val === undefined) {
      return (
        <span className="text-on-surface-variant/30 italic font-sans">
          NULL
        </span>
      );
    }
    if (typeof val === "object" && val?.__binary) {
      return (
        <span
          className="text-on-surface-variant/60 font-mono text-[10px]"
          title={val.hex}
        >
          🔒 {val.length} bytes
        </span>
      );
    }
    const str = typeof val === "string" ? val : String(val);
    if (str === "NaN")
      return <span className="text-tertiary font-mono">NaN</span>;
    if (str === "+∞")
      return <span className="text-tertiary font-mono">+∞</span>;
    if (str === "−∞")
      return <span className="text-tertiary font-mono">−∞</span>;
    return str;
  };

  // -------------------------------------------------------------------------
  // Render
  // -------------------------------------------------------------------------
  return (
    <ViewerShell
      filename={filename}
      filesize={filesize}
      fileObject={fileObject}
      onBack={onBack}
      viewingSample={viewingSample}
      sidebarTitle="PARQUET COLUMNS"
      statsText={`${columns.length} Columns${totalRows !== null ? ` · ${totalRows.toLocaleString()} Rows` : ""}`}
      onExport={() => setExportMenuOpen(!exportMenuOpen)}
      exportIcon={<MdDownload className="text-base" />}
      exportLabel={exportLoading ? "Exporting..." : "Export"}
      exportDisabled={exportLoading}
      exportMenuOpen={exportMenuOpen}
      exportMenuRef={exportMenuRef}
      exportMenuContent={
        <div className="absolute right-0 top-full mt-2 w-64 bg-surface-container border border-outline-variant rounded-xl shadow-lg z-50 overflow-hidden">
          <div className="px-3 py-2 text-[10px] font-bold text-on-surface-variant uppercase tracking-wider bg-surface-container-high border-b border-outline-variant/20">
            Export Current View
          </div>
          {(["csv", "json", "jsonl", "parquet"] as const).map((fmt) => (
            <button
              key={fmt}
              onClick={() => handleExport(fmt)}
              className="w-full text-left px-4 py-2.5 text-xs text-on-surface hover:bg-surface-container-high transition-all cursor-pointer border-0 bg-transparent flex items-center gap-2"
            >
              <MdDownload className="text-sm text-on-surface-variant" />
              <span>Export as {fmt.toUpperCase()}</span>
            </button>
          ))}
          {queryResults && (
            <>
              <div className="px-3 py-2 text-[10px] font-bold text-on-surface-variant uppercase tracking-wider bg-surface-container-high border-b border-outline-variant/20 border-t">
                Export Query Results
              </div>
              {(["csv", "json", "jsonl", "parquet"] as const).map((fmt) => (
                <button
                  key={`q-${fmt}`}
                  onClick={() => handleExportQueryResults(fmt)}
                  className="w-full text-left px-4 py-2.5 text-xs text-on-surface hover:bg-surface-container-high transition-all cursor-pointer border-0 bg-transparent flex items-center gap-2"
                >
                  <MdDownload className="text-sm text-on-surface-variant" />
                  <span>Query → {fmt.toUpperCase()}</span>
                </button>
              ))}
            </>
          )}
        </div>
      }
      sidebarContent={
        <div className="flex flex-col h-full overflow-hidden">
          {/* Column search */}
          <div className="p-4 border-b border-outline-variant/30 select-none">
            <div className="relative">
              <MdSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant text-base select-none" />
              <input
                type="text"
                placeholder="Search columns..."
                value={columnSearchQuery}
                onChange={(e) => setColumnSearchQuery(e.target.value)}
                className="w-full bg-surface-container border border-outline-variant text-on-surface text-sm rounded-lg py-2 pl-9 pr-3 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all"
              />
            </div>
            <div className="flex gap-2 mt-2">
              <button
                onClick={handleSelectAllColumns}
                className="text-[10px] text-primary hover:text-primary-container transition-colors cursor-pointer bg-transparent border-0"
              >
                Select all
              </button>
              <span className="text-on-surface-variant/30 text-[10px]">|</span>
              <button
                onClick={handleClearAllColumns}
                className="text-[10px] text-primary hover:text-primary-container transition-colors cursor-pointer bg-transparent border-0"
              >
                Clear all
              </button>
            </div>
          </div>

          {/* Column list */}
          <div className="flex-1 overflow-y-auto custom-scrollbar">
            {filteredColumns.length === 0 ? (
              <div className="p-6 text-center select-none">
                <MdSearchOff className="text-3xl text-on-surface-variant/40 mb-2 select-none" />
                <p className="text-xs text-on-surface-variant leading-normal">
                  No columns found.
                </p>
              </div>
            ) : (
              <div className="flex flex-col">
                {filteredColumns.map((col) => {
                  const isSelected = selectedColumns.has(col.name);
                  return (
                    <button
                      key={col.name}
                      onClick={() => handleColumnToggle(col.name)}
                      className={`flex items-center justify-between px-4 py-2 border-b border-outline-variant/20 text-left cursor-pointer transition-all select-none border-0 hover:bg-surface-container-high/60 ${
                        isSelected ? "text-on-surface" : "text-on-surface-variant bg-transparent"
                      }`}
                    >
                      <div className="flex items-center gap-2.5 overflow-hidden flex-1 mr-2">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          readOnly
                          className="w-3.5 h-3.5 rounded border-outline-variant text-primary focus:ring-primary shrink-0 cursor-pointer bg-surface-container"
                        />
                        <div 
                          className={`w-2 h-2 rounded-[2px] shrink-0 ${
                            col.type.toLowerCase().includes('varchar') || 
                            col.type.toLowerCase().includes('utf8') || 
                            col.type.toLowerCase().includes('string') ||
                            col.type.toLowerCase().includes('char') ||
                            col.type.toLowerCase().includes('text')
                              ? 'bg-[#34A853]' // Green for text
                              : col.type.toLowerCase().includes('date') ||
                                col.type.toLowerCase().includes('time')
                              ? 'bg-[#FBBC04]' // Yellow for time
                              : 'bg-[#4285F4]' // Blue for numeric/other
                          }`}
                        />
                        <span
                          className={`text-[13px] font-mono truncate ${isSelected ? "font-semibold" : "font-normal"}`}
                          title={col.name}
                        >
                          {col.name}
                        </span>
                      </div>
                      <span 
                        className={`text-[10px] font-mono uppercase tracking-wider shrink truncate text-right ml-2 max-w-[50%] ${isSelected ? "text-on-surface-variant" : "text-on-surface-variant/60"}`}
                        title={col.type}
                      >
                        {col.type.toUpperCase()}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      }
    >
      <div className="flex flex-col gap-4 w-full">
        {/* Tab Navigation */}
        <div className="flex items-center gap-1 overflow-x-auto custom-scrollbar border-b border-outline-variant/20 pb-1 shrink-0">
          {TABS.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer border-0 whitespace-nowrap ${
                activeTab === tab.key
                  ? "bg-primary text-on-primary"
                  : "text-on-surface-variant hover:bg-surface-container-high bg-transparent"
              }`}
              aria-selected={activeTab === tab.key}
              role="tab"
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        {/* Tab Content */}
        {activeTab === "data" && (
          <div className="flex flex-col gap-4">
            {/* Preview size selector */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2">
                <span className="text-[11px] text-on-surface-variant font-semibold">
                  Preview size:
                </span>
                {PREVIEW_SIZES.map((size) => (
                  <button
                    key={size}
                    onClick={() => handlePreviewSizeChange(size)}
                    className={`px-3 py-1 rounded-lg text-[11px] font-mono transition-all cursor-pointer border ${
                      previewSize === size
                        ? "bg-primary text-on-primary border-primary"
                        : "bg-surface text-on-surface-variant border-outline-variant hover:bg-surface-container-high"
                    }`}
                  >
                    {size.toLocaleString()}
                  </button>
                ))}
              </div>
            </div>

            {/* Data Grid */}
            <DataGrid
              queryResults={queryResults}
              queryError={queryError}
              isExecuting={isExecuting}
              pendingQueryId={pendingQueryId}
              filteredRows={filteredRows}
              searchRecordQuery={searchRecordQuery}
              setSearchRecordQuery={setSearchRecordQuery}
              gridHeight={gridHeight}
              colWidth={colWidth}
              totalWidth={totalWidth}
              resultTruncated={resultTruncated}
              renderCellValue={renderCellValue}
            />
          </div>
        )}

        {activeTab === "schema" && (
          <SchemaView columns={columns} metadata={metadata} />
        )}

        {activeTab === "rowgroups" && <RowGroupView metadata={metadata} />}

        {activeTab === "sql" && (
          <SQLWorkspace
            sqlQuery={sqlQuery}
            setSqlQuery={setSqlQuery}
            handleKeyDown={handleKeyDown}
            handleCustomQueryRun={handleCustomQueryRun}
            isExecuting={isExecuting}
            pendingQueryId={pendingQueryId}
            isConsoleCollapsed={isConsoleCollapsed}
            setIsConsoleCollapsed={setIsConsoleCollapsed}
            consoleHeight={consoleHeight}
            handleMouseDown={handleMouseDown}
            queryResults={queryResults}
            queryError={queryError}
            isDataTab={false}
            filteredRows={filteredRows}
            searchRecordQuery={searchRecordQuery}
            setSearchRecordQuery={setSearchRecordQuery}
            gridHeight={gridHeight}
            colWidth={colWidth}
            totalWidth={totalWidth}
            resultTruncated={resultTruncated}
            renderCellValue={renderCellValue}
          />
        )}

        {activeTab === "metadata" && (
          <MetadataView
            metadata={metadata}
            filename={filename}
            filesize={filesize}
          />
        )}
      </div>
    </ViewerShell>
  );
}

// ---------------------------------------------------------------------------
// DataGrid sub-component
// ---------------------------------------------------------------------------
function DataGrid({
  queryResults,
  queryError,
  isExecuting,
  pendingQueryId,
  filteredRows,
  searchRecordQuery,
  setSearchRecordQuery,
  gridHeight,
  colWidth,
  totalWidth,
  resultTruncated,
  renderCellValue,
}: any) {
  return (
    <div
      id="parquet-results-grid"
      style={{ height: `${gridHeight}px` }}
      className="bg-surface-container-low border border-outline-variant/30 rounded-2xl p-4 md:p-5 flex flex-col overflow-hidden animate-fade-in relative shrink-0"
    >
      {isExecuting &&
      pendingQueryId &&
      !pendingQueryId.startsWith("custom-") ? (
        <div className="flex-1 flex flex-col items-center justify-center py-12">
          <MdAutorenew className="text-primary text-5xl animate-spin mb-4 select-none" />
          <div className="text-base font-bold text-on-surface mb-1">
            Querying Parquet data...
          </div>
          <p className="text-xs text-on-surface-variant">
            Fetching rows from DuckDB-Wasm.
          </p>
        </div>
      ) : queryError ? (
        <div className="flex-grow flex flex-col items-center justify-center p-6 border border-error/20 rounded-xl bg-error/5 my-4">
          <MdError className="text-error text-4xl mb-3 select-none" />
          <div className="text-sm font-bold text-on-surface mb-1 select-none">
            Query Failed
          </div>
          <p className="text-xs text-on-surface-variant text-center max-w-md font-mono leading-relaxed bg-surface p-3 rounded-lg border border-outline-variant/20 whitespace-pre-wrap select-text">
            {queryError}
          </p>
        </div>
      ) : queryResults ? (
        <div className="flex-grow flex flex-col min-h-0">
          {/* Search & Actions Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 select-none">
            <div className="flex flex-col gap-1">
              <div className="text-xs font-bold text-on-surface-variant uppercase tracking-wider font-label-mono">
                Data Preview
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] text-on-surface-variant font-mono bg-surface-container-high px-2 py-0.5 rounded">
                  {queryResults.rows.length.toLocaleString()} rows
                </span>
                {resultTruncated && (
                  <span className="text-[10px] text-tertiary font-mono bg-tertiary/10 px-2 py-0.5 rounded">
                    Truncated
                  </span>
                )}
                {searchRecordQuery && (
                  <span className="text-[10px] text-primary font-mono bg-primary/10 px-2 py-0.5 rounded">
                    {filteredRows.length.toLocaleString()} matched
                  </span>
                )}
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="relative w-full sm:w-64">
                <MdSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant text-base select-none" />
                <input
                  type="text"
                  placeholder="Filter records..."
                  value={searchRecordQuery}
                  onChange={(e) => setSearchRecordQuery(e.target.value)}
                  className="w-full bg-surface border border-outline-variant text-on-surface text-xs rounded-lg py-1.5 pl-10 pr-8 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all"
                />
                {searchRecordQuery && (
                  <button
                    onClick={() => setSearchRecordQuery("")}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-primary transition-colors bg-transparent border-0 cursor-pointer"
                    title="Clear filter"
                  >
                    <MdClose className="text-sm" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {queryResults.rows.length === 0 ? (
            <div className="flex-grow flex flex-col items-center justify-center py-12 text-center bg-surface rounded-xl border border-outline-variant/25">
              <MdTableRows className="text-3xl text-on-surface-variant/40 mb-2 select-none" />
              <p className="text-xs text-on-surface-variant select-none">
                Query completed successfully with no rows returned.
              </p>
            </div>
          ) : searchRecordQuery && filteredRows.length === 0 ? (
            <div className="flex-grow flex flex-col items-center justify-center py-12 text-center bg-surface rounded-xl border border-outline-variant/25">
              <MdSearchOff className="text-3xl text-on-surface-variant/40 mb-2 select-none" />
              <p className="text-xs text-on-surface-variant select-none">
                No records matched your search query.
              </p>
            </div>
          ) : (
            <div className="flex-1 flex flex-col min-h-0">
              <div className={`flex-1 ${filteredRows.length <= 500 ? 'overflow-auto' : 'overflow-x-auto overflow-y-hidden'} custom-scrollbar border border-outline-variant/30 rounded-xl bg-surface relative min-h-0`}>
                <div
                  style={{ width: totalWidth }}
                  className="flex flex-col min-h-full"
                >
                  {/* Sticky Header */}
                  <div className="flex bg-surface-container-high border-b border-outline-variant z-10 shrink-0 sticky top-0">
                    {queryResults.columns.map((col: string, idx: number) => (
                      <div
                        key={col + "_" + idx}
                        className={`px-4 py-3 text-xs font-bold text-on-surface border-r border-outline-variant/20 truncate text-left font-mono ${colWidth}`}
                        title={col}
                      >
                        {col}
                      </div>
                    ))}
                  </div>

                  {/* Virtualized / Standard rendering */}
                  {filteredRows.length <= 500 ? (
                    <div className="flex-1">
                      {filteredRows.map((row: any[], rowIdx: number) => (
                        <div
                          key={rowIdx}
                          className="flex border-b border-outline-variant/15 hover:bg-surface-container-high/30 items-center shrink-0"
                        >
                          {row.map((val: any, colIdx: number) => (
                            <div
                              key={colIdx}
                              className={`px-4 py-2.5 text-xs text-on-surface-variant font-mono truncate border-r border-outline-variant/10 ${colWidth}`}
                              title={
                                val === null
                                  ? "NULL"
                                  : typeof val === "object"
                                    ? JSON.stringify(val)
                                    : String(val)
                              }
                            >
                              {renderCellValue(val)}
                            </div>
                          ))}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="flex-1 min-h-0">
                      <List
                        height={Math.max(150, gridHeight - 170)}
                        itemCount={filteredRows.length}
                        itemSize={36}
                        width="100%"
                        className="custom-scrollbar"
                        style={{ overflowX: "hidden" }}
                      >
                        {({
                          index,
                          style,
                        }: {
                          index: number;
                          style: React.CSSProperties;
                        }) => {
                          const row = filteredRows[index];
                          return (
                            <div
                              style={style}
                              className="flex border-b border-outline-variant/15 hover:bg-surface-container-high/30 items-center"
                            >
                              {row.map((val: any, colIdx: number) => (
                                <div
                                  key={colIdx}
                                  className={`px-4 py-2 text-xs text-on-surface-variant font-mono truncate border-r border-outline-variant/10 ${colWidth}`}
                                  title={val === null ? "NULL" : String(val)}
                                >
                                  {renderCellValue(val)}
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
      ) : (
        <div className="flex-grow flex flex-col items-center justify-center py-16 text-center select-none">
          <MdStorage className="text-5xl text-on-surface-variant/30 mb-4 select-none" />
          <div className="text-base font-bold text-on-surface mb-1">
            Loading Parquet data...
          </div>
          <p className="text-xs text-on-surface-variant max-w-sm leading-relaxed">
            Preparing the data preview from your Parquet file.
          </p>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// SchemaView sub-component
// ---------------------------------------------------------------------------
function SchemaView({
  columns,
  metadata,
}: {
  columns: ColumnInfo[];
  metadata: ParquetMetadata | null;
}) {
  const [searchQuery, setSearchQuery] = useState("");

  const filtered = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return columns;
    return columns.filter((c) => c.name.toLowerCase().includes(q));
  }, [columns, searchQuery]);

  const schemaRows = metadata?.schema || [];

  return (
    <div className="bg-surface-container-low border border-outline-variant/30 rounded-2xl p-4 md:p-5 flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <div className="text-xs font-bold text-on-surface-variant uppercase tracking-wider font-label-mono">
          Parquet Schema
        </div>
        <div className="relative w-full sm:w-64">
          <MdSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant text-base select-none" />
          <input
            type="text"
            placeholder="Search fields..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-surface border border-outline-variant text-on-surface text-xs rounded-lg py-1.5 pl-10 pr-3 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all"
          />
        </div>
      </div>

      <div className="overflow-x-auto custom-scrollbar">
        <table className="w-full text-xs">
          <thead>
            <tr className="bg-surface-container-high border-b border-outline-variant">
              <th className="px-4 py-3 text-left font-bold text-on-surface font-mono">
                Field Name
              </th>
              <th className="px-4 py-3 text-left font-bold text-on-surface font-mono">
                DuckDB Type
              </th>
              <th className="px-4 py-3 text-left font-bold text-on-surface font-mono">
                Nullable
              </th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((col, idx) => (
              <tr
                key={col.name + idx}
                className="border-b border-outline-variant/15 hover:bg-surface-container-high/30"
              >
                <td
                  className="px-4 py-2.5 font-mono text-on-surface truncate max-w-[200px]"
                  title={col.name}
                >
                  {col.name}
                </td>
                <td className="px-4 py-2.5 font-mono text-on-surface-variant">
                  {col.type}
                </td>
                <td className="px-4 py-2.5">
                  {col.nullable ? (
                    <span className="text-tertiary font-mono">Nullable</span>
                  ) : (
                    <span className="text-on-surface-variant font-mono">
                      Required
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {schemaRows.length > 0 && (
        <div className="mt-4">
          <div className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider mb-2">
            Raw Parquet Schema Metadata
          </div>
          <div className="overflow-x-auto custom-scrollbar bg-surface rounded-xl border border-outline-variant/20">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-surface-container-high border-b border-outline-variant">
                  {Object.keys(schemaRows[0]).map((key) => (
                    <th
                      key={key}
                      className="px-3 py-2 text-left font-bold text-on-surface font-mono whitespace-nowrap"
                    >
                      {key}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {schemaRows.map((row: any, idx: number) => (
                  <tr
                    key={idx}
                    className="border-b border-outline-variant/15 hover:bg-surface-container-high/30"
                  >
                    {Object.values(row).map((val: any, vidx: number) => (
                      <td
                        key={vidx}
                        className="px-3 py-2 font-mono text-on-surface-variant whitespace-nowrap max-w-[200px] truncate"
                        title={String(val)}
                      >
                        {val === null || val === undefined ? (
                          <span className="italic text-on-surface-variant/30">
                            NULL
                          </span>
                        ) : (
                          String(val)
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// RowGroupView sub-component
// ---------------------------------------------------------------------------
function RowGroupView({ metadata }: { metadata: ParquetMetadata | null }) {
  const rgRows = metadata?.rowGroups || [];

  if (rgRows.length === 0) {
    return (
      <div className="bg-surface-container-low border border-outline-variant/30 rounded-2xl p-8 flex flex-col items-center justify-center text-center">
        <MdGridView className="text-4xl text-on-surface-variant/30 mb-3 select-none" />
        <div className="text-sm font-bold text-on-surface mb-1">
          Row group metadata not available
        </div>
        <p className="text-xs text-on-surface-variant max-w-sm leading-relaxed">
          Row group details may not be exposed by this Parquet file or the
          installed DuckDB version.
        </p>
      </div>
    );
  }

  const columns = Object.keys(rgRows[0]);

  return (
    <div className="bg-surface-container-low border border-outline-variant/30 rounded-2xl p-4 md:p-5 flex flex-col gap-4">
      <div className="text-xs font-bold text-on-surface-variant uppercase tracking-wider font-label-mono">
        Row Groups & Column Chunks ({rgRows.length} entries)
      </div>
      <div className="overflow-x-auto custom-scrollbar bg-surface rounded-xl border border-outline-variant/20">
        <table className="w-full text-xs">
          <thead>
            <tr className="bg-surface-container-high border-b border-outline-variant">
              {columns.map((key) => (
                <th
                  key={key}
                  className="px-3 py-2 text-left font-bold text-on-surface font-mono whitespace-nowrap"
                >
                  {key}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rgRows.map((row: any, idx: number) => (
              <tr
                key={idx}
                className="border-b border-outline-variant/15 hover:bg-surface-container-high/30"
              >
                {columns.map((key) => (
                  <td
                    key={key}
                    className="px-3 py-2 font-mono text-on-surface-variant whitespace-nowrap max-w-[200px] truncate"
                    title={String(row[key])}
                  >
                    {row[key] === null || row[key] === undefined ? (
                      <span className="italic text-on-surface-variant/30">
                        NULL
                      </span>
                    ) : (
                      String(row[key])
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// SQLWorkspace sub-component
// ---------------------------------------------------------------------------
function SQLWorkspace({
  sqlQuery,
  setSqlQuery,
  handleKeyDown,
  handleCustomQueryRun,
  isExecuting,
  pendingQueryId,
  isConsoleCollapsed,
  setIsConsoleCollapsed,
  consoleHeight,
  handleMouseDown,
  queryResults,
  queryError,
  filteredRows,
  searchRecordQuery,
  setSearchRecordQuery,
  gridHeight,
  colWidth,
  totalWidth,
  resultTruncated,
  renderCellValue,
}: any) {
  const [showTemplates, setShowTemplates] = useState(false);

  return (
    <div className="flex flex-col gap-4 w-full">
      {/* SQL Templates */}
      <div className="flex flex-wrap gap-2 shrink-0">
        <button
          onClick={() => setShowTemplates(!showTemplates)}
          className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold text-on-surface bg-surface-container border border-outline-variant hover:bg-surface-container-high transition-all cursor-pointer"
        >
          <MdExpandMore
            className={`text-base transition-transform ${showTemplates ? "rotate-180" : ""}`}
          />
          Templates
        </button>
        {showTemplates && (
          <div className="flex flex-wrap gap-2 w-full mt-1">
            {SQL_TEMPLATES.map((tpl) => (
              <button
                key={tpl.label}
                onClick={() => setSqlQuery(tpl.sql)}
                className="px-3 py-1.5 rounded-lg text-[11px] font-mono text-on-surface-variant bg-surface border border-outline-variant/40 hover:bg-surface-container-high hover:text-on-surface transition-all cursor-pointer"
              >
                {tpl.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* SQL Editor */}
      {!isConsoleCollapsed && (
        <div
          id="parquet-query-console"
          style={{ height: `${consoleHeight}px` }}
          className="bg-surface-container-low border border-outline-variant/30 rounded-2xl p-4 md:p-5 flex flex-col gap-3 shrink-0 min-h-0"
        >
          <div className="flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2">
              <MdTerminal className="text-primary text-xl select-none" />
              <h3 className="text-sm font-bold text-on-surface uppercase tracking-wider font-label-mono">
                Read-Only SQL Workspace
              </h3>
            </div>
            <span className="inline-flex items-center gap-1 bg-primary/10 text-primary text-xs font-semibold px-2.5 py-1 rounded-full select-none border border-primary/20">
              <MdSchema className="text-[14px]" />
              <span>parquet_data</span>
            </span>
          </div>

          <div className="relative flex-1 min-h-0">
            <textarea
              value={sqlQuery}
              onChange={(e) => setSqlQuery(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="SELECT * FROM parquet_data LIMIT 100;"
              className="w-full h-full bg-surface-container text-on-surface font-mono text-xs rounded-xl p-4 border border-outline-variant/50 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all resize-none custom-scrollbar"
              aria-label="SQL query editor"
            />
            <span className="absolute bottom-2.5 right-3 text-[10px] text-on-surface-variant/40 font-mono select-none pointer-events-none hidden sm:inline">
              Ctrl + Enter to run
            </span>
          </div>

          <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3 sm:gap-4 shrink-0">
            <p className="text-[11px] text-on-surface-variant leading-relaxed max-w-xl">
              Read-only queries against the{" "}
              <code className="font-mono text-primary">parquet_data</code> view.
              INSERT, UPDATE, DELETE, COPY, ATTACH and extension loading are
              blocked.
            </p>
            <button
              onClick={handleCustomQueryRun}
              disabled={isExecuting || !sqlQuery.trim()}
              className="bg-primary text-on-primary font-bold px-6 py-2.5 rounded-lg text-sm hover:brightness-110 active:scale-[0.98] transition-all disabled:opacity-50 disabled:pointer-events-none cursor-pointer flex items-center justify-center gap-1.5 shadow-[0_4px_12px_rgba(68,229,194,0.18)] border-0 self-end sm:self-auto shrink-0"
            >
              {isExecuting && pendingQueryId?.startsWith("custom-") ? (
                <MdAutorenew className="text-base animate-spin" />
              ) : (
                <MdPlayArrow className="text-base" />
              )}
              <span>Execute</span>
            </button>
          </div>
        </div>
      )}

      {/* Draggable Divider */}
      {!isConsoleCollapsed && (
        <div
          onMouseDown={handleMouseDown}
          className="h-1.5 hover:h-2 hover:bg-primary/50 cursor-row-resize bg-outline-variant/20 rounded-full my-1 transition-all select-none flex-none flex items-center justify-center group"
          title="Drag to resize SQL console"
        >
          <div className="w-8 h-1 bg-outline-variant/40 rounded group-hover:bg-primary/70 transition-colors" />
        </div>
      )}

      {/* Results Grid */}
      <div
        id="parquet-sql-results-grid"
        style={{ height: `${gridHeight}px` }}
        className="bg-surface-container-low border border-outline-variant/30 rounded-2xl p-4 md:p-5 flex flex-col overflow-hidden animate-fade-in relative shrink-0"
      >
        {isExecuting && pendingQueryId?.startsWith("custom-") ? (
          <div className="flex-1 flex flex-col items-center justify-center py-12">
            <MdAutorenew className="text-primary text-5xl animate-spin mb-4 select-none" />
            <div className="text-base font-bold text-on-surface mb-1">
              Running query...
            </div>
            <p className="text-xs text-on-surface-variant">
              Executing SQL in DuckDB-Wasm.
            </p>
          </div>
        ) : queryError ? (
          <div className="flex-grow flex flex-col items-center justify-center p-6 border border-error/20 rounded-xl bg-error/5 my-4">
            <MdError className="text-error text-4xl mb-3 select-none" />
            <div className="text-sm font-bold text-on-surface mb-1 select-none">
              Query Failed
            </div>
            <p className="text-xs text-on-surface-variant text-center max-w-md font-mono leading-relaxed bg-surface p-3 rounded-lg border border-outline-variant/20 whitespace-pre-wrap select-text">
              {queryError}
            </p>
          </div>
        ) : queryResults ? (
          <div className="flex-grow flex flex-col min-h-0">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 select-none">
              <div className="flex flex-col gap-1">
                <div className="text-xs font-bold text-on-surface-variant uppercase tracking-wider font-label-mono">
                  Query Results
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] text-on-surface-variant font-mono bg-surface-container-high px-2 py-0.5 rounded">
                    {queryResults.rows.length.toLocaleString()} rows
                  </span>
                  {resultTruncated && (
                    <span className="text-[10px] text-tertiary font-mono bg-tertiary/10 px-2 py-0.5 rounded">
                      Showing first {queryResults.rows.length.toLocaleString()}
                    </span>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="relative w-full sm:w-64">
                  <MdSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant text-base select-none" />
                  <input
                    type="text"
                    placeholder="Filter results..."
                    value={searchRecordQuery}
                    onChange={(e) => setSearchRecordQuery(e.target.value)}
                    className="w-full bg-surface border border-outline-variant text-on-surface text-xs rounded-lg py-1.5 pl-10 pr-8 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all"
                  />
                </div>
                <button
                  onClick={() => setIsConsoleCollapsed(!isConsoleCollapsed)}
                  className="flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-on-surface hover:bg-surface-container transition-all cursor-pointer border border-outline-variant bg-surface shrink-0 h-[32px]"
                >
                  {isConsoleCollapsed ? (
                    <MdFullscreen className="text-[16px] leading-none" />
                  ) : (
                    <MdFullscreenExit className="text-[16px] leading-none" />
                  )}
                  <span>{isConsoleCollapsed ? "Contract" : "Expand"}</span>
                </button>
              </div>
            </div>

            {queryResults.rows.length === 0 ? (
              <div className="flex-grow flex flex-col items-center justify-center py-12 text-center bg-surface rounded-xl border border-outline-variant/25">
                <MdTableRows className="text-3xl text-on-surface-variant/40 mb-2 select-none" />
                <p className="text-xs text-on-surface-variant select-none">
                  Query completed successfully with no rows returned.
                </p>
              </div>
            ) : (
              <div className="flex-1 flex flex-col min-h-0">
                <div className="flex-1 overflow-auto custom-scrollbar border border-outline-variant/30 rounded-xl bg-surface relative min-h-0">
                  <div
                    style={{ width: totalWidth }}
                    className="flex flex-col min-h-full"
                  >
                    <div className="flex bg-surface-container-high border-b border-outline-variant z-10 shrink-0 sticky top-0">
                      {queryResults.columns.map((col: string, idx: number) => (
                        <div
                          key={col + "_" + idx}
                          className={`px-4 py-3 text-xs font-bold text-on-surface border-r border-outline-variant/20 truncate text-left font-mono ${colWidth}`}
                          title={col}
                        >
                          {col}
                        </div>
                      ))}
                    </div>
                    {filteredRows.length <= 500 ? (
                      <div className="flex-1">
                        {filteredRows.map((row: any[], rowIdx: number) => (
                          <div
                            key={rowIdx}
                            className="flex border-b border-outline-variant/15 hover:bg-surface-container-high/30 items-center shrink-0"
                          >
                            {row.map((val: any, colIdx: number) => (
                              <div
                                key={colIdx}
                                className={`px-4 py-2.5 text-xs text-on-surface-variant font-mono truncate border-r border-outline-variant/10 ${colWidth}`}
                                title={val === null ? "NULL" : String(val)}
                              >
                                {renderCellValue(val)}
                              </div>
                            ))}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="flex-1 min-h-0">
                        <List
                          height={Math.max(150, gridHeight - 170)}
                          itemCount={filteredRows.length}
                          itemSize={36}
                          width="100%"
                          className="custom-scrollbar"
                        >
                          {({
                            index,
                            style,
                          }: {
                            index: number;
                            style: React.CSSProperties;
                          }) => {
                            const row = filteredRows[index];
                            return (
                              <div
                                style={style}
                                className="flex border-b border-outline-variant/15 hover:bg-surface-container-high/30 items-center"
                              >
                                {row.map((val: any, colIdx: number) => (
                                  <div
                                    key={colIdx}
                                    className={`px-4 py-2 text-xs text-on-surface-variant font-mono truncate border-r border-outline-variant/10 ${colWidth}`}
                                    title={val === null ? "NULL" : String(val)}
                                  >
                                    {renderCellValue(val)}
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
        ) : (
          <div className="flex-grow flex flex-col items-center justify-center py-16 text-center select-none">
            <MdTerminal className="text-5xl text-on-surface-variant/30 mb-4 select-none" />
            <div className="text-base font-bold text-on-surface mb-1">
              SQL Workspace
            </div>
            <p className="text-xs text-on-surface-variant max-w-sm leading-relaxed">
              Write a read-only SQL query above and hit Execute. Results appear
              here.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// MetadataView sub-component
// ---------------------------------------------------------------------------
function MetadataView({
  metadata,
  filename,
  filesize,
}: {
  metadata: ParquetMetadata | null;
  filename: string;
  filesize: number;
}) {
  if (!metadata) {
    return (
      <div className="bg-surface-container-low border border-outline-variant/30 rounded-2xl p-8 flex flex-col items-center justify-center text-center">
        <MdCode className="text-4xl text-on-surface-variant/30 mb-3 select-none" />
        <div className="text-sm font-bold text-on-surface mb-1">
          Metadata not available
        </div>
        <p className="text-xs text-on-surface-variant max-w-sm leading-relaxed">
          Parquet metadata could not be extracted from this file.
        </p>
      </div>
    );
  }

  const formatBytes = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const summaryItems = [
    { label: "Filename", value: filename },
    { label: "File size", value: formatBytes(filesize) },
    {
      label: "Total rows",
      value:
        metadata.totalRows !== null && metadata.totalRows !== undefined
          ? metadata.totalRows.toLocaleString()
          : "Not available",
    },
    {
      label: "Column count",
      value:
        metadata.columnCount !== null && metadata.columnCount !== undefined
          ? String(metadata.columnCount)
          : "Not available",
    },
  ];

  return (
    <div className="flex flex-col gap-4">
      {/* Summary */}
      <div className="bg-surface-container-low border border-outline-variant/30 rounded-2xl p-4 md:p-5">
        <div className="text-xs font-bold text-on-surface-variant uppercase tracking-wider font-label-mono mb-3">
          File Summary
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {summaryItems.map((item) => (
            <div
              key={item.label}
              className="bg-surface rounded-xl border border-outline-variant/20 p-3"
            >
              <div className="text-[10px] text-on-surface-variant uppercase tracking-wider mb-1">
                {item.label}
              </div>
              <div
                className="text-sm font-mono text-on-surface truncate"
                title={item.value}
              >
                {item.value}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Schema metadata */}
      {metadata.schema && metadata.schema.length > 0 && (
        <div className="bg-surface-container-low border border-outline-variant/30 rounded-2xl p-4 md:p-5">
          <div className="text-xs font-bold text-on-surface-variant uppercase tracking-wider font-label-mono mb-3">
            Schema Metadata
          </div>
          <div className="overflow-x-auto custom-scrollbar bg-surface rounded-xl border border-outline-variant/20">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-surface-container-high border-b border-outline-variant">
                  {Object.keys(metadata.schema[0]).map((key) => (
                    <th
                      key={key}
                      className="px-3 py-2 text-left font-bold text-on-surface font-mono whitespace-nowrap"
                    >
                      {key}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {metadata.schema.map((row: any, idx: number) => (
                  <tr
                    key={idx}
                    className="border-b border-outline-variant/15 hover:bg-surface-container-high/30"
                  >
                    {Object.values(row).map((val: any, vidx: number) => (
                      <td
                        key={vidx}
                        className="px-3 py-2 font-mono text-on-surface-variant whitespace-nowrap max-w-[200px] truncate"
                        title={String(val)}
                      >
                        {val === null || val === undefined ? (
                          <span className="italic text-on-surface-variant/30">
                            NULL
                          </span>
                        ) : (
                          String(val)
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Row group metadata */}
      {metadata.rowGroups && metadata.rowGroups.length > 0 && (
        <div className="bg-surface-container-low border border-outline-variant/30 rounded-2xl p-4 md:p-5">
          <div className="text-xs font-bold text-on-surface-variant uppercase tracking-wider font-label-mono mb-3">
            Row Group & Column Chunk Metadata ({metadata.rowGroups.length}{" "}
            entries)
          </div>
          <div className="overflow-x-auto custom-scrollbar bg-surface rounded-xl border border-outline-variant/20">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-surface-container-high border-b border-outline-variant">
                  {Object.keys(metadata.rowGroups[0]).map((key) => (
                    <th
                      key={key}
                      className="px-3 py-2 text-left font-bold text-on-surface font-mono whitespace-nowrap"
                    >
                      {key}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {metadata.rowGroups.map((row: any, idx: number) => (
                  <tr
                    key={idx}
                    className="border-b border-outline-variant/15 hover:bg-surface-container-high/30"
                  >
                    {Object.values(row).map((val: any, vidx: number) => (
                      <td
                        key={vidx}
                        className="px-3 py-2 font-mono text-on-surface-variant whitespace-nowrap max-w-[200px] truncate"
                        title={String(val)}
                      >
                        {val === null || val === undefined ? (
                          <span className="italic text-on-surface-variant/30">
                            NULL
                          </span>
                        ) : (
                          String(val)
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
