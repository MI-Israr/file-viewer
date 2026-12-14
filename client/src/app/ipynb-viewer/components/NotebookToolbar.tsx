"use client";

import { useState, useRef, useEffect } from "react";
import {
  MdSearch,
  MdKeyboardArrowUp,
  MdKeyboardArrowDown,
  MdClose,
  MdExpandMore,
  MdUnfoldMore,
  MdUnfoldLess,
  MdCode,
  MdCodeOff,
  MdVisibility,
  MdVisibilityOff,
  MdDownload,
  MdMenu,
} from "react-icons/md";

export type ViewMode = "notebook" | "outline" | "metadata" | "raw" | "warnings";

interface NotebookToolbarProps {
  view: ViewMode;
  onViewChange: (view: ViewMode) => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  searchMatchCount: number;
  currentMatchIndex: number;
  onPrevMatch: () => void;
  onNextMatch: () => void;
  onClearSearch: () => void;
  showCode: boolean;
  onToggleShowCode: () => void;
  showOutputs: boolean;
  onToggleShowOutputs: () => void;
  onCollapseAll: () => void;
  onExpandAll: () => void;
  exportMenuOpen: boolean;
  onExportToggle: () => void;
  exportMenuRef: React.RefObject<HTMLDivElement | null>;
  exportMenuContent: React.ReactNode;
  onReset: () => void;
}

const VIEW_TABS: { id: ViewMode; label: string }[] = [
  { id: "notebook", label: "Notebook" },
  { id: "outline", label: "Outline" },
  { id: "metadata", label: "Metadata" },
  { id: "raw", label: "Raw JSON" },
  { id: "warnings", label: "Warnings" },
];

export default function NotebookToolbar({
  view,
  onViewChange,
  searchQuery,
  onSearchChange,
  searchMatchCount,
  currentMatchIndex,
  onPrevMatch,
  onNextMatch,
  onClearSearch,
  showCode,
  onToggleShowCode,
  showOutputs,
  onToggleShowOutputs,
  onCollapseAll,
  onExpandAll,
  exportMenuOpen,
  onExportToggle,
  exportMenuRef,
  exportMenuContent,
  onReset,
}: NotebookToolbarProps) {
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const moreMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (
        moreMenuRef.current &&
        !moreMenuRef.current.contains(e.target as Node)
      ) {
        setMoreMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  return (
    <div className="flex-none bg-surface-bright border-b border-outline-variant/30 z-40">
      {/* View tabs */}
      <div className="flex items-center gap-1 px-3 pt-2 overflow-x-auto no-scrollbar">
        {VIEW_TABS.map((tab) => (
          <button
            key={tab.id}
            onClick={() => onViewChange(tab.id)}
            className={`px-3 py-1.5 text-xs font-semibold rounded-t-lg transition-colors border-0 cursor-pointer whitespace-nowrap ${
              view === tab.id
                ? "bg-primary/10 text-primary border-b-2 border-primary"
                : "text-on-surface-variant hover:bg-surface-container-high/60"
            }`}
            aria-selected={view === tab.id}
            role="tab"
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Controls row */}
      <div className="flex items-center gap-2 px-3 py-2 flex-wrap">
        {/* Search */}
        <div className="relative flex-1 min-w-[180px] max-w-md">
          <MdSearch className="absolute left-2.5 top-1/2 -translate-y-1/2 text-on-surface-variant text-base" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search notebook..."
            className="w-full bg-surface-container border border-outline-variant text-on-surface text-sm rounded-lg py-1.5 pl-8 pr-20 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
            aria-label="Search notebook content"
          />
          {searchQuery && (
            <div className="absolute right-1 top-1/2 -translate-y-1/2 flex items-center gap-0.5">
              <span className="text-[10px] text-on-surface-variant font-mono px-1">
                {searchMatchCount > 0
                  ? `${currentMatchIndex + 1}/${searchMatchCount}`
                  : "0/0"}
              </span>
              <button
                onClick={onPrevMatch}
                disabled={searchMatchCount === 0}
                className="p-0.5 text-on-surface-variant hover:text-primary disabled:opacity-30 border-0 bg-transparent cursor-pointer"
                aria-label="Previous match"
              >
                <MdKeyboardArrowUp className="text-base" />
              </button>
              <button
                onClick={onNextMatch}
                disabled={searchMatchCount === 0}
                className="p-0.5 text-on-surface-variant hover:text-primary disabled:opacity-30 border-0 bg-transparent cursor-pointer"
                aria-label="Next match"
              >
                <MdKeyboardArrowDown className="text-base" />
              </button>
              <button
                onClick={onClearSearch}
                className="p-0.5 text-on-surface-variant hover:text-primary border-0 bg-transparent cursor-pointer"
                aria-label="Clear search"
              >
                <MdClose className="text-base" />
              </button>
            </div>
          )}
        </div>

        {/* Desktop controls */}
        <div className="hidden md:flex items-center gap-1">
          {view === "notebook" && (
            <>
              <ToolbarButton
                onClick={onToggleShowCode}
                active={showCode}
                icon={<MdCode className="text-base" />}
                label="Code"
                ariaLabel="Toggle code visibility"
              />
              <ToolbarButton
                onClick={onToggleShowOutputs}
                active={showOutputs}
                icon={
                  showOutputs ? (
                    <MdVisibility className="text-base" />
                  ) : (
                    <MdVisibilityOff className="text-base" />
                  )
                }
                label="Outputs"
                ariaLabel="Toggle output visibility"
              />
              <ToolbarButton
                onClick={onCollapseAll}
                icon={<MdUnfoldLess className="text-base" />}
                label="Collapse"
                ariaLabel="Collapse all cells"
              />
              <ToolbarButton
                onClick={onExpandAll}
                icon={<MdUnfoldMore className="text-base" />}
                label="Expand"
                ariaLabel="Expand all cells"
              />
            </>
          )}

          {/* Export dropdown */}
          <div className="relative" ref={exportMenuRef}>
            <button
              onClick={onExportToggle}
              className={`flex items-center gap-1 border border-primary text-primary hover:bg-primary/10 font-bold px-3 py-1.5 rounded-lg text-xs transition-all cursor-pointer bg-transparent ${exportMenuOpen ? "bg-primary/10" : ""}`}
            >
              <MdDownload className="text-base" />
              <span>Export</span>
              <MdExpandMore
                className={`text-base transition-transform ${exportMenuOpen ? "rotate-180" : ""}`}
              />
            </button>
            {exportMenuOpen && exportMenuContent && (
              <div className="absolute right-0 top-full mt-1 z-[60] w-56 bg-surface border border-outline-variant/40 rounded-xl shadow-xl py-2 text-xs">
                {exportMenuContent}
              </div>
            )}
          </div>

          <button
            onClick={onReset}
            className="flex items-center gap-1 text-on-surface-variant hover:text-primary hover:bg-surface-container-high/60 font-semibold px-3 py-1.5 rounded-lg text-xs transition-all border-0 bg-transparent cursor-pointer"
            aria-label="Reset viewer and open another notebook"
          >
            Reset
          </button>
        </div>

        {/* Mobile more menu */}
        <div className="relative md:hidden" ref={moreMenuRef}>
          <button
            onClick={() => setMoreMenuOpen(!moreMenuOpen)}
            className="flex items-center gap-1 text-on-surface-variant hover:text-primary font-semibold px-2.5 py-1.5 rounded-lg text-xs border border-outline-variant/40 bg-transparent cursor-pointer"
            aria-label="More options"
          >
            <MdMenu className="text-base" />
          </button>
          {moreMenuOpen && (
            <div className="absolute right-0 top-full mt-1 z-[60] w-52 bg-surface border border-outline-variant/40 rounded-xl shadow-xl py-2">
              {view === "notebook" && (
                <>
                  <MobileMenuItem
                    onClick={() => {
                      onToggleShowCode();
                      setMoreMenuOpen(false);
                    }}
                    icon={<MdCode className="text-base" />}
                    label={showCode ? "Hide code" : "Show code"}
                  />
                  <MobileMenuItem
                    onClick={() => {
                      onToggleShowOutputs();
                      setMoreMenuOpen(false);
                    }}
                    icon={
                      showOutputs ? (
                        <MdVisibility className="text-base" />
                      ) : (
                        <MdVisibilityOff className="text-base" />
                      )
                    }
                    label={showOutputs ? "Hide outputs" : "Show outputs"}
                  />
                  <MobileMenuItem
                    onClick={() => {
                      onCollapseAll();
                      setMoreMenuOpen(false);
                    }}
                    icon={<MdUnfoldLess className="text-base" />}
                    label="Collapse all"
                  />
                  <MobileMenuItem
                    onClick={() => {
                      onExpandAll();
                      setMoreMenuOpen(false);
                    }}
                    icon={<MdUnfoldMore className="text-base" />}
                    label="Expand all"
                  />
                  <div className="border-t border-outline-variant/20 my-1" />
                </>
              )}
              <MobileMenuItem
                onClick={() => {
                  onExportToggle();
                  setMoreMenuOpen(false);
                }}
                icon={<MdDownload className="text-base" />}
                label="Export..."
              />
              <MobileMenuItem
                onClick={() => {
                  onReset();
                  setMoreMenuOpen(false);
                }}
                icon={<MdClose className="text-base" />}
                label="Reset"
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function ToolbarButton({
  onClick,
  active,
  icon,
  label,
  ariaLabel,
}: {
  onClick: () => void;
  active?: boolean;
  icon: React.ReactNode;
  label: string;
  ariaLabel: string;
}) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-1 font-semibold px-2.5 py-1.5 rounded-lg text-xs transition-all border-0 cursor-pointer ${
        active
          ? "text-primary bg-primary/10"
          : "text-on-surface-variant hover:text-primary hover:bg-surface-container-high/60 bg-transparent"
      }`}
      aria-label={ariaLabel}
      aria-pressed={active}
    >
      {icon}
      <span>{label}</span>
    </button>
  );
}

function MobileMenuItem({
  onClick,
  icon,
  label,
}: {
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
}) {
  return (
    <button
      onClick={onClick}
      className="w-full text-left flex items-center gap-2 px-4 py-2.5 text-xs text-on-surface hover:bg-surface-container-high/60 border-0 bg-transparent cursor-pointer"
    >
      {icon}
      <span>{label}</span>
    </button>
  );
}
