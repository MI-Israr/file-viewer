"use client";

import { useState, useMemo, useRef, useEffect, useCallback } from "react";
import {
  MdArrowBack,
  MdDownload,
  MdDescription,
  MdCode,
  MdDataObject,
  MdListAlt,
  MdWarning,
  MdClose,
} from "react-icons/md";
import ViewerShell from "@/components/shared/ViewerShell";
import type { IpynbParseResult } from "../types";
import {
  detectLanguage,
  getCodeFileExtension,
} from "../utils/exportNotebookHtml";
import {
  exportNotebookHtml,
  exportNotebookMarkdown,
  exportNotebookCode,
  exportMetadata,
  downloadTextFile,
} from "../utils/exportNotebookHtml";
import { searchNotebook } from "../utils/notebookSearch";
import { SAFETY_NOTICE } from "../constants";
import NotebookToolbar, { type ViewMode } from "./NotebookToolbar";
import NotebookSummary from "./NotebookSummary";
import NotebookOutline from "./NotebookOutline";
import NotebookCell from "./NotebookCell";
import NotebookWarnings from "./NotebookWarnings";
import MetadataPanel from "./MetadataPanel";
import RawNotebookView from "./RawNotebookView";

interface IPYNBViewerProps {
  data: IpynbParseResult;
  filename: string;
  filesize: number;
  fileObject: File | null;
  onBack: () => void;
  viewingSample?: boolean;
}

export default function IPYNBViewer({
  data,
  filename,
  filesize,
  fileObject,
  onBack,
  viewingSample,
}: IPYNBViewerProps) {
  const { notebook, summary } = data;
  const language = useMemo(() => detectLanguage(notebook), [notebook]);

  const [view, setView] = useState<ViewMode>("notebook");
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [showCode, setShowCode] = useState(true);
  const [showOutputs, setShowOutputs] = useState(true);
  const [collapsedCells, setCollapsedCells] = useState<Set<number>>(new Set());
  const [currentMatchIndex, setCurrentMatchIndex] = useState(0);
  const [activeCellIndex, setActiveCellIndex] = useState<number | undefined>();
  const [shellExportMenuOpen, setShellExportMenuOpen] = useState(false);
  const [toolbarExportMenuOpen, setToolbarExportMenuOpen] = useState(false);
  const [showSafetyNotice, setShowSafetyNotice] = useState(true);
  const shellExportMenuRef = useRef<HTMLDivElement>(null);
  const toolbarExportMenuRef = useRef<HTMLDivElement>(null);

  // Progressive rendering
  const MAX_IMMEDIATE = 60;
  const [visibleCellCount, setVisibleCellCount] = useState(MAX_IMMEDIATE);

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
    }, 250);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Search results
  const searchResults = useMemo(() => {
    if (!debouncedSearch.trim()) return null;
    return searchNotebook(notebook, debouncedSearch, { includeOutputs: true });
  }, [notebook, debouncedSearch]);

  const searchMatchCount = searchResults?.totalMatches || 0;

  // Reset match index when search changes
  useEffect(() => {
    setCurrentMatchIndex(0);
  }, [debouncedSearch]);

  // Navigate to a specific cell
  const navigateToCell = useCallback((cellIndex: number) => {
    const el = document.getElementById(`cell-${cellIndex}`);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
      setActiveCellIndex(cellIndex);
    }
  }, []);

  // Navigate to next/prev search match
  const navigateToMatch = useCallback(
    (index: number) => {
      if (!searchResults || searchResults.matches.length === 0) return;
      const match = searchResults.matches[index];
      navigateToCell(match.cellIndex);
    },
    [searchResults, navigateToCell],
  );

  const handleNextMatch = () => {
    if (searchMatchCount === 0) return;
    const next = (currentMatchIndex + 1) % searchMatchCount;
    setCurrentMatchIndex(next);
    navigateToMatch(next);
  };

  const handlePrevMatch = () => {
    if (searchMatchCount === 0) return;
    const prev = (currentMatchIndex - 1 + searchMatchCount) % searchMatchCount;
    setCurrentMatchIndex(prev);
    navigateToMatch(prev);
  };

  const handleClearSearch = () => {
    setSearchQuery("");
    setDebouncedSearch("");
  };

  // Collapse / expand
  const toggleCellCollapse = (cellIndex: number) => {
    setCollapsedCells((prev) => {
      const next = new Set(prev);
      if (next.has(cellIndex)) next.delete(cellIndex);
      else next.add(cellIndex);
      return next;
    });
  };

  const handleCollapseAll = () => {
    setCollapsedCells(new Set(notebook.cells.map((c) => c.index)));
  };

  const handleExpandAll = () => {
    setCollapsedCells(new Set());
  };

  // Reset visible cells when notebook changes
  useEffect(() => {
    setVisibleCellCount(MAX_IMMEDIATE);
  }, [notebook]);

  // Lazy load more cells on scroll
  const handleScroll = useCallback(
    (e: React.UIEvent<HTMLDivElement>) => {
      if (visibleCellCount >= notebook.cells.length) return;
      const target = e.currentTarget;
      const { scrollTop, scrollHeight, clientHeight } = target;
      if (scrollHeight - scrollTop - clientHeight < 500) {
        setVisibleCellCount((prev) =>
          Math.min(prev + MAX_IMMEDIATE, notebook.cells.length),
        );
      }
    },
    [visibleCellCount, notebook.cells.length],
  );

  // Export handlers
  const baseName = filename.replace(/\.ipynb$/i, "");

  const handleExportHtml = () => {
    setShellExportMenuOpen(false);
    setToolbarExportMenuOpen(false);
    const html = exportNotebookHtml(notebook, filename);
    downloadTextFile(html, `${baseName}-preview.html`, "text/html");
  };

  const handleExportMarkdown = () => {
    setShellExportMenuOpen(false);
    setToolbarExportMenuOpen(false);
    const md = exportNotebookMarkdown(notebook, {
      includeCode: true,
      includeOutputs: true,
    });
    downloadTextFile(md, `${baseName}.md`, "text/markdown");
  };

  const handleExportCode = () => {
    setShellExportMenuOpen(false);
    setToolbarExportMenuOpen(false);
    const code = exportNotebookCode(notebook);
    const ext = getCodeFileExtension(language);
    downloadTextFile(code, `${baseName}.${ext}`, "text/plain");
  };

  const handleExportMetadata = () => {
    setShellExportMenuOpen(false);
    setToolbarExportMenuOpen(false);
    const meta = exportMetadata(notebook);
    downloadTextFile(meta, `${baseName}-metadata.json`, "application/json");
  };

  const exportMenuContent = (
    <div className="space-y-0.5">
      <ExportMenuItem onClick={handleExportHtml} label="Static HTML preview" />
      <ExportMenuItem onClick={handleExportMarkdown} label="Markdown (.md)" />
      <ExportMenuItem
        onClick={handleExportCode}
        label={`Code (.${getCodeFileExtension(language)})`}
      />
      <ExportMenuItem onClick={handleExportMetadata} label="Metadata (.json)" />
    </div>
  );

  // Download original file
  const handleDownload = () => {
    if (!fileObject) return;
    const url = URL.createObjectURL(fileObject);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileObject.name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const statsText = `${notebook.cells.length} cells · ${summary.totalOutputs} outputs`;

  return (
    <ViewerShell
      filename={filename}
      filesize={filesize}
      onBack={onBack}
      fileObject={fileObject}
      sidebarTitle="Notebook"
      statsText={statsText}
      onDownload={fileObject ? handleDownload : undefined}
      exportLabel="Export"
      onExport={() => setShellExportMenuOpen(!shellExportMenuOpen)}
      exportIcon={<MdDownload className="text-base" />}
      exportMenuContent={exportMenuContent}
      exportMenuOpen={shellExportMenuOpen}
      exportMenuRef={shellExportMenuRef}
      viewingSample={viewingSample}
      sidebarContent={
        view === "outline" ? (
          <NotebookOutline
            notebook={notebook}
            onNavigate={navigateToCell}
            activeCellIndex={activeCellIndex}
          />
        ) : view === "metadata" ? (
          <div className="p-4 text-xs text-on-surface-variant">
            <p>Use the main panel to inspect metadata.</p>
          </div>
        ) : (
          <NotebookOutline
            notebook={notebook}
            onNavigate={navigateToCell}
            activeCellIndex={activeCellIndex}
          />
        )
      }
    >
      <div className="flex flex-col h-full">
        {/* Safety notice */}
        {showSafetyNotice && (
          <div className="flex-none bg-green-50 dark:bg-green-950/20 border border-green-300 dark:border-green-700/40 rounded-lg px-3 py-2 mb-3 text-xs text-green-800 dark:text-green-400 flex items-center gap-2 justify-between">
            <div className="flex items-center gap-2">
              <svg
                className="w-4 h-4 shrink-0"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                <path d="M7 11V7a5 5 0 0 1 10 0v4" />
              </svg>
              <span>{SAFETY_NOTICE}</span>
            </div>
            <button
              onClick={() => setShowSafetyNotice(false)}
              className="text-green-800 dark:text-green-400 hover:text-green-900 dark:hover:text-green-300 bg-transparent border-0 cursor-pointer p-1 rounded hover:bg-green-100 dark:hover:bg-green-900/40 transition-colors"
              aria-label="Dismiss notice"
            >
              <MdClose className="text-sm" />
            </button>
          </div>
        )}

        {/* Toolbar */}
        <NotebookToolbar
          view={view}
          onViewChange={setView}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          searchMatchCount={searchMatchCount}
          currentMatchIndex={currentMatchIndex}
          onPrevMatch={handlePrevMatch}
          onNextMatch={handleNextMatch}
          onClearSearch={handleClearSearch}
          showCode={showCode}
          onToggleShowCode={() => setShowCode(!showCode)}
          showOutputs={showOutputs}
          onToggleShowOutputs={() => setShowOutputs(!showOutputs)}
          onCollapseAll={handleCollapseAll}
          onExpandAll={handleExpandAll}
          exportMenuOpen={toolbarExportMenuOpen}
          onExportToggle={() => setToolbarExportMenuOpen(!toolbarExportMenuOpen)}
          exportMenuRef={toolbarExportMenuRef}
          exportMenuContent={exportMenuContent}
          onReset={onBack}
        />

        {/* Content area */}
        <div
          className="flex-1 overflow-y-auto custom-scrollbar mt-3"
          onScroll={view === "notebook" ? handleScroll : undefined}
        >
          {view === "notebook" && (
            <div className="space-y-3 pb-6">
              {/* Summary */}
              <NotebookSummary
                notebook={notebook}
                fileName={filename}
                fileSize={filesize}
                processingTimeMs={summary.processingTimeMs}
              />

              {/* Warnings (inline) */}
              {notebook.warnings.length > 0 && (
                <NotebookWarnings notebook={notebook} />
              )}

              {/* Cells */}
              {notebook.cells.slice(0, visibleCellCount).map((cell) => (
                <NotebookCell
                  key={cell.index}
                  cell={cell}
                  cellNumber={cell.index + 1}
                  language={language}
                  collapsed={collapsedCells.has(cell.index)}
                  showCode={showCode}
                  showOutputs={showOutputs}
                  onToggleCollapse={() => toggleCellCollapse(cell.index)}
                  searchQuery={debouncedSearch}
                />
              ))}
              {visibleCellCount < notebook.cells.length && (
                <div className="text-center py-4 text-xs text-on-surface-variant italic">
                  Loading more cells... ({visibleCellCount}/
                  {notebook.cells.length})
                </div>
              )}
              {notebook.cells.length === 0 && (
                <div className="text-center py-12 text-on-surface-variant">
                  <MdDescription className="text-5xl mx-auto mb-3 opacity-30" />
                  <p className="text-sm">This notebook contains no cells.</p>
                </div>
              )}
            </div>
          )}

          {view === "outline" && (
            <div className="pb-6">
              <NotebookOutline
                notebook={notebook}
                onNavigate={navigateToCell}
                activeCellIndex={activeCellIndex}
              />
            </div>
          )}

          {view === "metadata" && (
            <div className="pb-6">
              <MetadataPanel notebook={notebook} />
            </div>
          )}

          {view === "raw" && (
            <div className="pb-6">
              <RawNotebookView notebook={notebook} />
            </div>
          )}

          {view === "warnings" && (
            <div className="pb-6 space-y-3">
              <h3 className="text-sm font-bold text-on-surface">
                Notebook Warnings
              </h3>
              {notebook.warnings.length === 0 ? (
                <div className="bg-green-50 dark:bg-green-950/20 border border-green-300 dark:border-green-700/40 rounded-xl p-6 text-center">
                  <p className="text-sm text-green-700 dark:text-green-400">
                    No warnings. The notebook parsed successfully.
                  </p>
                </div>
              ) : (
                <NotebookWarnings notebook={notebook} />
              )}
            </div>
          )}
        </div>
      </div>
    </ViewerShell>
  );
}

function ExportMenuItem({
  onClick,
  label,
}: {
  onClick: () => void;
  label: string;
}) {
  return (
    <button
      onClick={onClick}
      className="w-full text-left flex items-center gap-2 px-4 py-2.5 text-xs text-on-surface hover:bg-surface-container-high/60 border-0 bg-transparent cursor-pointer"
    >
      <MdDownload className="text-sm text-on-surface-variant" />
      <span>{label}</span>
    </button>
  );
}
