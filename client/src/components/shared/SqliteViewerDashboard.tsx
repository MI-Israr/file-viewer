"use client";

import { useState, useEffect, useRef, useMemo } from "react";
// @ts-ignore
import { FixedSizeList as List } from "react-window";
import ViewerShell from "./ViewerShell";
import {
  MdSearch,
  MdSearchOff,
  MdTerminal,
  MdWarning,
  MdAutorenew,
  MdPlayArrow,
  MdError,
  MdClose,
  MdFullscreen,
  MdFullscreenExit,
  MdTableRows,
  MdStorage
} from "react-icons/md";

interface TableInfo {
  name: string;
  rowCount: number;
}

interface QueryResult {
  columns: string[];
  rows: any[][];
}

interface SqliteViewerDashboardProps {
  tables: TableInfo[];
  filename: string;
  filesize: number;
  fileObject: File | null;
  onBack: () => void;
  workerRef: React.RefObject<Worker | null>;
  viewingSample?: boolean;
}

export default function SqliteViewerDashboard({
  tables: initialTables,
  filename,
  filesize,
  fileObject,
  onBack,
  workerRef,
  viewingSample = false,
}: SqliteViewerDashboardProps) {
  const [tables, setTables] = useState<TableInfo[]>(initialTables);
  const [searchTableQuery, setSearchTableQuery] = useState("");
  const [sqlQuery, setSqlQuery] = useState("");
  const [queryResults, setQueryResults] = useState<QueryResult | null>(null);
  const [queryError, setQueryError] = useState<string | null>(null);
  const [activeTable, setActiveTable] = useState<string | null>(null);
  const [searchRecordQuery, setSearchRecordQuery] = useState("");
  const [isConsoleCollapsed, setIsConsoleCollapsed] = useState(false);
  const [consoleHeight, setConsoleHeight] = useState(200);
  const [gridHeight, setGridHeight] = useState(500);

  // Pagination / Load More states
  const [limit] = useState(100);
  const [offset, setOffset] = useState(0);
  const [hasMore, setHasMore] = useState(false);

  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [isExecuting, setIsExecuting] = useState(false);
  const [pendingQueryId, setPendingQueryId] = useState<string | null>(null);

  // Drag resizing console ref and handlers
  const isDragging = useRef(false);

  const handleMouseMove = (e: MouseEvent) => {
    if (!isDragging.current) return;
    const consoleElement = document.getElementById("sqlite-query-console");
    if (consoleElement) {
      const rect = consoleElement.getBoundingClientRect();
      const newHeight = e.clientY - rect.top;
      setConsoleHeight(Math.max(120, Math.min(newHeight, 500)));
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

  // Drag resizing results grid ref and handlers
  const isDraggingGrid = useRef(false);
  const hasManuallyResizedGrid = useRef(false);

  const handleGridMouseMove = (e: MouseEvent) => {
    if (!isDraggingGrid.current) return;
    const gridElement = document.getElementById("sqlite-results-grid");
    if (gridElement) {
      const rect = gridElement.getBoundingClientRect();
      const newHeight = e.clientY - rect.top;
      setGridHeight(Math.max(250, newHeight));
    }
  };

  const handleGridMouseUp = () => {
    isDraggingGrid.current = false;
    document.removeEventListener("mousemove", handleGridMouseMove);
    document.removeEventListener("mouseup", handleGridMouseUp);
  };

  const handleGridMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    isDraggingGrid.current = true;
    hasManuallyResizedGrid.current = true;
    document.addEventListener("mousemove", handleGridMouseMove);
    document.addEventListener("mouseup", handleGridMouseUp);
  };

  // Cleanup listeners on unmount
  useEffect(() => {
    return () => {
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
      document.removeEventListener("mousemove", handleGridMouseMove);
      document.removeEventListener("mouseup", handleGridMouseUp);
    };
  }, []);

  // Auto-run first table on load if present
  useEffect(() => {
    if (initialTables.length > 0 && activeTable === null) {
      handleTableSelect(initialTables[0].name);
    }
  }, [initialTables]);

  // Listen for worker messages
  useEffect(() => {
    const worker = workerRef.current;
    if (!worker) return;

    const handleMessage = (e: MessageEvent) => {
      const { status, results, reason, queryId, isWrite, tables: updatedTables } = e.data;

      // Handle Database Export
      if (status === "exported") {
        const { buffer } = e.data;
        const blob = new Blob([buffer], { type: "application/x-sqlite3" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        return;
      }

      // Filter query messages
      if (queryId === null || queryId === undefined) return;

      setIsExecuting(false);

      if (status === "ok") {
        setQueryError(null);

        if (isWrite) {
          setHasUnsavedChanges(true);
          if (updatedTables) {
            setTables(updatedTables);
          }
        }

        // Check if this was a load-more pagination append
        if (queryId.startsWith("load-more-")) {
          setQueryResults((prev) => {
            if (!prev) return results;
            return {
              columns: prev.columns,
              rows: [...prev.rows, ...(results.rows || [])],
            };
          });

          // Determine if we have more rows to load
          const match = queryId.match(/load-more-(.+)-(\d+)/);
          if (match) {
            const tName = match[1];
            const currentOffset = parseInt(match[2], 10);
            const table = tables.find((t) => t.name === tName);
            const totalRows = table ? table.rowCount : 0;
            const newOffset = currentOffset + limit;
            setOffset(newOffset);
            setHasMore(newOffset < totalRows && (results.rows || []).length === limit);
          }
        } else if (queryId.startsWith("table-")) {
          // New table selection
          setQueryResults(results);
          const tName = queryId.replace("table-", "");
          const table = tables.find((t) => t.name === tName);
          const totalRows = table ? table.rowCount : 0;
          setOffset(limit);
          setHasMore(limit < totalRows && (results.rows || []).length === limit);
        } else {
          // Custom Query
          setQueryResults(results);
          setActiveTable(null);
          setHasMore(false);
        }
      } else if (status === "error") {
        setQueryError(reason || "An error occurred running the query.");
        setQueryResults(null);
        setHasMore(false);
      }
    };

    worker.addEventListener("message", handleMessage);
    return () => worker.removeEventListener("message", handleMessage);
  }, [workerRef, tables, filename, limit]);

  const runSql = (queryText: string, queryId: string) => {
    if (!queryText.trim() || !workerRef.current) return;
    setIsExecuting(true);
    setPendingQueryId(queryId);
    workerRef.current.postMessage({
      type: "query",
      sql: queryText,
      queryId,
    });
  };

  const handleTableSelect = (tableName: string) => {
    setActiveTable(tableName);
    setSearchRecordQuery("");
    setSqlQuery(`SELECT * FROM "${tableName}" LIMIT 100 OFFSET 0;`);
    runSql(`SELECT * FROM "${tableName}" LIMIT 100 OFFSET 0;`, `table-${tableName}`);
  };

  const handleLoadMore = () => {
    if (!activeTable || isExecuting) return;
    const loadMoreQuery = `SELECT * FROM "${activeTable}" LIMIT ${limit} OFFSET ${offset};`;
    runSql(loadMoreQuery, `load-more-${activeTable}-${offset}`);
  };

  const handleCustomQueryRun = () => {
    setSearchRecordQuery("");
    runSql(sqlQuery, `custom-${Date.now()}`);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      handleCustomQueryRun();
    }
  };

  const handleDownloadOverride = () => {
    if (!workerRef.current) return;
    workerRef.current.postMessage({ type: "export" });
  };

  // Filter tables in sidebar
  const filteredTables = tables.filter((t) =>
    t.name.toLowerCase().includes(searchTableQuery.toLowerCase().trim())
  );

  // Filter records client-side
  const filteredRows = useMemo(() => {
    return queryResults?.rows ? queryResults.rows.filter((row) =>
      row.some((val) =>
        val !== null && String(val).toLowerCase().includes(searchRecordQuery.toLowerCase().trim())
      )
    ) : [];
  }, [queryResults, searchRecordQuery]);

  // Auto-calculate grid height to fit the rows when data changes, unless manually resized
  useEffect(() => {
    if (!hasManuallyResizedGrid.current && filteredRows.length > 0) {
      const rowsHeight = filteredRows.length * 36 + 180; // row count * height + header/filters
      setGridHeight(Math.max(250, Math.min(rowsHeight, 550)));
    }
  }, [filteredRows]);

  // Compute horizontal header and virtual cell sizes
  const columnsCount = queryResults?.columns?.length || 0;
  const colWidth = columnsCount <= 4 ? "flex-1 min-w-[150px]" : "w-[180px] shrink-0";
  const colWidthPx = 180;
  const totalWidth = columnsCount <= 4 ? "100%" : `${columnsCount * colWidthPx}px`;

  return (
    <ViewerShell
      filename={filename}
      filesize={filesize}
      fileObject={fileObject}
      onBack={onBack}
      viewingSample={viewingSample}
      sidebarTitle="SQLITE DATABASE"
      statsText={`${tables.length} Tables`}
      onDownload={handleDownloadOverride}
      sidebarContent={
        <div className="flex flex-col h-full overflow-hidden">
          {/* Table Search bar */}
          <div className="p-4 border-b border-outline-variant/30 select-none">
            <div className="relative">
              <MdSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant text-base select-none" />
              <input
                type="text"
                placeholder="Search tables..."
                value={searchTableQuery}
                onChange={(e) => setSearchTableQuery(e.target.value)}
                className="w-full bg-surface-container border border-outline-variant text-on-surface text-sm rounded-lg py-2 pl-9 pr-3 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all"
              />
            </div>
          </div>

          {/* Tables List */}
          <div className="flex-1 overflow-y-auto custom-scrollbar">
            {filteredTables.length === 0 ? (
              <div className="p-6 text-center select-none">
                <MdSearchOff className="text-3xl text-on-surface-variant/40 mb-2 select-none" />
                <p className="text-xs text-on-surface-variant leading-normal">
                  No tables found.
                </p>
              </div>
            ) : (
              <div className="flex flex-col">
                {filteredTables.map((t) => {
                  const isActive = t.name === activeTable;
                  return (
                    <button
                      key={t.name}
                      onClick={() => handleTableSelect(t.name)}
                      className={`flex items-center justify-between px-4 py-3 border-b border-outline-variant/20 text-left cursor-pointer transition-all select-none border-0 ${isActive
                        ? "bg-primary/10 border-l-4 border-primary! text-on-surface font-semibold"
                        : "hover:bg-surface-container-high/60 text-on-surface-variant bg-transparent"
                        }`}
                    >
                      <span className="text-xs font-mono truncate mr-2" title={t.name}>
                        {t.name}
                      </span>
                      <span className="text-[10px] text-on-surface-variant font-mono bg-surface-container-high px-1.5 py-0.5 rounded shrink-0">
                        {t.rowCount.toLocaleString()}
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
      <div className="flex flex-col gap-6 w-full">
        {/* Command Center (SQL Editor) */}
        {!isConsoleCollapsed && (
          <div
            id="sqlite-query-console"
            style={{ height: `${consoleHeight}px` }}
            className="bg-surface-container-low border border-outline-variant/30 rounded-2xl p-4 md:p-5 flex flex-col gap-3 shrink-0 min-h-0"
          >
            <div className="flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <MdTerminal className="text-primary text-xl select-none" />
                <h3 className="text-sm font-bold text-on-surface uppercase tracking-wider font-label-mono">
                  SQL Query Console
                </h3>
              </div>

              {hasUnsavedChanges && (
                <span className="inline-flex items-center gap-1 bg-tertiary-container/30 text-tertiary text-xs font-semibold px-2.5 py-1 rounded-full animate-pulse select-none border border-tertiary/20">
                  <MdWarning className="text-[14px]" />
                  <span>Unsaved changes in memory</span>
                </span>
              )}
            </div>

            <div className="relative flex-1 min-h-0">
              <textarea
                value={sqlQuery}
                onChange={(e) => setSqlQuery(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="SELECT * FROM table LIMIT 100;"
                className="w-full h-full bg-surface-container text-on-surface font-mono text-xs rounded-xl p-4 border border-outline-variant/50 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all resize-none custom-scrollbar"
              />
              <span className="absolute bottom-2.5 right-3 text-[10px] text-on-surface-variant/40 font-mono select-none pointer-events-none hidden sm:inline">
                Ctrl + Enter to run
              </span>
            </div>

            <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3 sm:gap-4 shrink-0">
              <p className="text-[11px] text-on-surface-variant leading-relaxed max-w-xl">
                Write queries directly against your local database sandbox. Database runs fully in WebAssembly. Modify tables at will and export updated .db file.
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

        {/* Data Grid / Query Results view */}
        <div
          id="sqlite-results-grid"
          style={{ height: `${gridHeight}px` }}
          className="bg-surface-container-low border border-outline-variant/30 rounded-2xl p-4 md:p-5 flex flex-col overflow-hidden animate-fade-in relative shrink-0"
        >
          {isExecuting && pendingQueryId && !pendingQueryId.startsWith("custom-") ? (
            <div className="flex-1 flex flex-col items-center justify-center py-12">
              <MdAutorenew className="text-primary text-5xl animate-spin mb-4 select-none" />
              <div className="text-base font-bold text-on-surface mb-1">
                Querying database...
              </div>
              <p className="text-xs text-on-surface-variant">
                Fetching rows from WebAssembly memory.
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
                    {activeTable ? `Browsing Table: ${activeTable}` : "Custom Query Results"}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] text-on-surface-variant font-mono bg-surface-container-high px-2 py-0.5 rounded">
                      {queryResults.rows.length.toLocaleString()} rows
                    </span>
                    {searchRecordQuery && (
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

                  {/* Expand/Contract Toggle Button */}
                  <button
                    onClick={() => setIsConsoleCollapsed(!isConsoleCollapsed)}
                    className="flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-on-surface hover:bg-surface-container transition-all cursor-pointer border border-outline-variant bg-surface shrink-0 h-[32px]"
                    title={isConsoleCollapsed ? "Contract Table View (Show Console)" : "Expand Table View (Hide Console)"}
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
              ) : searchRecordQuery && filteredRows.length === 0 ? (
                <div className="flex-grow flex flex-col items-center justify-center py-12 text-center bg-surface rounded-xl border border-outline-variant/25">
                  <MdSearchOff className="text-3xl text-on-surface-variant/40 mb-2 select-none" />
                  <p className="text-xs text-on-surface-variant select-none">
                    No records matched your search query.
                  </p>
                </div>
              ) : (
                <div className="flex-1 flex flex-col min-h-0">
                  {/* Results grid container */}
                  <div className="flex-1 overflow-auto custom-scrollbar border border-outline-variant/30 rounded-xl bg-surface relative min-h-0">
                    <div style={{ width: totalWidth }} className="flex flex-col min-h-full">
                      {/* Sticky Table Header */}
                      <div className="flex bg-surface-container-high border-b border-outline-variant z-10 shrink-0 sticky top-0">
                        {queryResults.columns.map((col, idx) => (
                          <div
                            key={col + "_" + idx}
                            className={`px-4 py-3 text-xs font-bold text-on-surface border-r border-outline-variant/20 truncate text-left font-mono ${colWidth}`}
                            title={col}
                          >
                            {col}
                          </div>
                        ))}
                      </div>

                      {/* Dynamic Virtualization / Standard Table rendering */}
                      {filteredRows.length <= 500 ? (
                        <div className="flex-1">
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
                        <div className="flex-1 min-h-0">
                          <List
                            height={Math.max(150, gridHeight - 170)}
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

                  {/* Load More Pagination */}
                  {hasMore && (
                    <div className="flex justify-center mt-4">
                      <button
                        onClick={handleLoadMore}
                        disabled={isExecuting}
                        className="bg-surface-container hover:bg-surface-container-high text-on-surface border border-outline-variant/50 font-bold px-6 py-2 rounded-lg text-xs transition-all disabled:opacity-50 disabled:pointer-events-none cursor-pointer flex items-center gap-1 border-0"
                      >
                        {isExecuting && pendingQueryId?.startsWith("load-more-") && (
                          <MdAutorenew className="text-xs animate-spin" />
                        )}
                        <span>Load More Rows</span>
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="flex-grow flex flex-col items-center justify-center py-16 text-center select-none">
              <MdStorage className="text-5xl text-on-surface-variant/30 mb-4 select-none" />
              <div className="text-base font-bold text-on-surface mb-1">
                Explore Database Content
              </div>
              <p className="text-xs text-on-surface-variant max-w-sm leading-relaxed">
                Select a table from the left sidebar index list to display its rows, or type a custom query above and hit Execute.
              </p>
            </div>
          )}

          {/* Draggable bottom-right corner resizer */}
          <div
            onMouseDown={handleGridMouseDown}
            className="absolute bottom-1.5 right-1.5 w-4 h-4 cursor-se-resize flex items-end justify-end select-none active:text-primary hover:text-primary-container text-on-surface-variant/40 transition-colors z-30"
            title="Drag to resize table height"
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
              <line x1="6" y1="18" x2="18" y2="6" />
              <line x1="12" y1="18" x2="18" y2="12" />
            </svg>
          </div>
        </div>
      </div>
    </ViewerShell>
  );
}
