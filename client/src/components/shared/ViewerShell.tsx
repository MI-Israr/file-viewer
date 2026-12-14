"use client";

import Link from "next/link";
import { useState, useRef, useEffect } from "react";
import {
  MdArrowBack,
  MdDownload,
  MdSearch,
  MdKeyboardArrowDown,
} from "react-icons/md";
import ViewerActions from "@/components/account/ViewerActions";

interface ViewerShellProps {
  filename: string;
  filesize: number;
  onBack: () => void;
  fileObject: File | null;
  sidebarTitle: string;
  statsText: string;
  searchPlaceholder?: string;
  searchValue?: string;
  onSearchChange?: (val: string) => void;
  children: React.ReactNode;
  sidebarContent?: React.ReactNode;
  onDownload?: () => void;
  exportLabel?: string;
  onExport?: () => void;
  exportIcon?: React.ReactNode;
  exportDisabled?: boolean;
  viewingSample?: boolean;
  /** When provided, the Export button becomes a dropdown trigger and this
   *  content is shown directly below it when open. */
  exportMenuContent?: React.ReactNode;
  /** Controls whether the export dropdown is open (controlled by parent). */
  exportMenuOpen?: boolean;
  /** Ref for the export dropdown container (for outside-click detection). */
  exportMenuRef?: React.RefObject<HTMLDivElement | null>;
}

export default function ViewerShell({
  filename,
  filesize,
  onBack,
  fileObject,
  sidebarTitle,
  statsText,
  searchPlaceholder = "Search...",
  searchValue = "",
  onSearchChange,
  children,
  sidebarContent,
  onDownload,
  exportLabel,
  onExport,
  exportIcon,
  exportDisabled = false,
  viewingSample = false,
  exportMenuContent,
  exportMenuOpen = false,
  exportMenuRef,
}: ViewerShellProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const formatSize = (bytes: number): string => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
  };

  const handleDownload = () => {
    if (onDownload) {
      onDownload();
      return;
    }
    if (!fileObject) return;
    const url = URL.createObjectURL(fileObject);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileObject.name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex flex-col flex-1 min-h-0 w-full overflow-hidden bg-background">
      <div className="flex-none h-14 bg-surface-bright border-b border-outline-variant/30 flex items-center justify-between px-3 md:px-6 select-none z-[2000] gap-2 relative">
        <div className="flex items-center gap-1.5 md:gap-4 min-w-0">
          <button
            onClick={onBack}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-sm font-semibold text-on-surface hover:bg-surface-container transition-colors cursor-pointer border-0 shrink-0"
            aria-label={
              viewingSample ? "Choose your own file" : "View another file"
            }
          >
            <MdArrowBack className="text-lg" />
            <span className="hidden xs:inline">
              {viewingSample ? "Choose your own file" : "View another file"}
            </span>
          </button>

          <div className="h-4 w-px bg-outline-variant/40 hidden sm:block shrink-0" />

          <div className="flex items-center gap-1.5 min-w-0">
            <span className="text-sm font-semibold text-on-surface truncate max-w-[110px] min-[400px]:max-w-[160px] sm:max-w-[280px] md:max-w-[400px]">
              {filename}
            </span>
            <span className="px-2 py-0.5 bg-primary/10 text-primary text-xs font-mono font-semibold rounded-full shrink-0">
              {formatSize(filesize)}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {/* Save / Embed for the open file. Renders nothing on the embed
              surface, where there is no viewer session. */}
          <ViewerActions variant="toolbar" />

          {onExport ? (
            <>
              {/* Desktop view: Export dropdown + Download button */}
              <div className="hidden md:flex items-center gap-2">
                <div className="relative" ref={exportMenuRef}>
                  <button
                    onClick={onExport}
                    disabled={exportDisabled}
                    className={`flex items-center gap-1.5 border border-primary text-primary hover:bg-primary/10 font-bold px-3 py-2 rounded-lg text-sm active:scale-[0.98] transition-all cursor-pointer bg-transparent disabled:opacity-50 disabled:cursor-not-allowed ${exportMenuOpen ? "bg-primary/10" : ""}`}
                  >
                    {exportIcon}
                    <span>{exportLabel}</span>
                    <MdKeyboardArrowDown
                      className={`text-lg transition-transform duration-200 ${exportMenuOpen ? "rotate-180" : ""}`}
                    />
                  </button>

                  {exportMenuOpen && exportMenuContent && (
                    <div className="absolute right-0 top-full mt-1 z-[60] w-64 bg-surface border border-outline-variant/40 rounded-xl shadow-xl py-2 text-xs">
                      {exportMenuContent}
                    </div>
                  )}
                </div>
                <button
                  onClick={handleDownload}
                  className="flex items-center gap-1.5 bg-primary text-on-primary font-bold px-3 py-2 rounded-lg text-sm hover:brightness-110 active:scale-[0.98] transition-all cursor-pointer shadow-[0_4px_12px_rgba(68,229,194,0.18)] border-0"
                >
                  <MdDownload className="text-base" />
                  <span>Download</span>
                </button>
              </div>

              {/* Mobile view: combined dropdown */}
              <div className="relative md:hidden" ref={menuRef}>
                <button
                  onClick={() => setMenuOpen(!menuOpen)}
                  className="flex items-center gap-1 bg-primary text-on-primary font-bold px-3 py-2 rounded-lg text-sm hover:brightness-110 active:scale-[0.98] transition-all cursor-pointer shadow-[0_4px_12px_rgba(68,229,194,0.18)] border-0"
                >
                  <MdDownload className="text-base" />
                  <span>Actions</span>
                  <MdKeyboardArrowDown
                    className={`text-lg transition-transform duration-200 ${menuOpen ? "rotate-180" : ""}`}
                  />
                </button>

                {menuOpen && (
                  <div className="absolute right-0 mt-2 w-48 bg-surface-container border border-outline-variant/40 rounded-xl shadow-xl z-50 py-1.5 animate-in fade-in slide-in-from-top-2 duration-150">
                    <button
                      onClick={() => {
                        setMenuOpen(false);
                        handleDownload();
                      }}
                      className="w-full text-left flex items-center gap-2 px-4 py-2.5 text-sm text-on-surface hover:bg-surface-container-high/60 transition-colors border-0 bg-transparent cursor-pointer"
                    >
                      <MdDownload className="text-base text-on-surface-variant" />
                      <span>Download Original</span>
                    </button>
                    <button
                      onClick={(e) => {
                        if (exportMenuContent) {
                          e.stopPropagation();
                          if (exportDisabled) return;
                          onExport();
                        } else {
                          setMenuOpen(false);
                          onExport();
                        }
                      }}
                      disabled={exportDisabled}
                      className="w-full text-left flex items-center justify-between px-4 py-2.5 text-sm text-on-surface hover:bg-surface-container-high/60 transition-colors border-0 bg-transparent cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <div className="flex items-center gap-2">
                        {exportIcon}
                        <span>{exportLabel}</span>
                      </div>
                      {exportMenuContent && (
                        <MdKeyboardArrowDown className={`text-lg transition-transform duration-200 ${exportMenuOpen ? "rotate-180" : ""}`} />
                      )}
                    </button>
                    {exportMenuOpen && exportMenuContent && (
                      <div
                        className="bg-surface-container-low border-y border-outline-variant/30 py-1 shadow-inner"
                        onClick={(e) => {
                          if ((e.target as HTMLElement).closest('button')) {
                            setMenuOpen(false);
                          }
                        }}
                      >
                        {exportMenuContent}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </>
          ) : (
            <button
              onClick={handleDownload}
              className="flex items-center gap-1.5 bg-primary text-on-primary font-bold px-3 py-2 rounded-lg text-sm hover:brightness-110 active:scale-[0.98] transition-all cursor-pointer shadow-[0_4px_12px_rgba(68,229,194,0.18)] border-0"
            >
              <MdDownload className="text-base" />
              <span>Download</span>
            </button>
          )}
        </div>
      </div>

      {/* Mobile Search Bar Row */}
      {onSearchChange && (
        <div className="md:hidden flex-none bg-surface-bright border-b border-outline-variant/30 px-3 py-2">
          <div className="relative">
            <MdSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant text-base select-none" />
            <input
              type="text"
              placeholder={searchPlaceholder}
              value={searchValue}
              onChange={(e) => onSearchChange(e.target.value)}
              className="w-full bg-surface-container border border-outline-variant text-on-surface text-sm rounded-lg py-2 pl-9 pr-3 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all"
            />
          </div>
        </div>
      )}

      {/* Main Body Layout (Sidebar + Content) */}
      <div className="flex flex-1 w-full overflow-hidden">
        {/* Sidebar */}
        <aside className="hidden md:flex flex-col w-[280px] bg-surface-container-low border-r border-outline-variant/30 flex-none overflow-hidden">
          {/* Stats Box */}
          <div className="p-4 border-b border-outline-variant/30 select-none">
            <div className="text-xs font-bold text-on-surface-variant uppercase tracking-wider font-label-mono mb-1.5">
              {sidebarTitle}
            </div>
            <p className="text-lg font-bold text-on-surface font-mono">
              {statsText}
            </p>
          </div>

          {/* Search bar */}
          {onSearchChange && (
            <div className="p-4 border-b border-outline-variant/30">
              <div className="relative">
                <MdSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant text-base select-none" />
                <input
                  type="text"
                  placeholder={searchPlaceholder}
                  value={searchValue}
                  onChange={(e) => onSearchChange(e.target.value)}
                  className="w-full bg-surface-container border border-outline-variant text-on-surface text-sm rounded-lg py-2 pl-9 pr-3 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all"
                />
              </div>
            </div>
          )}

          {/* Additional Sidebar Content (like lists, categories, options) */}
          <div className="flex-1 overflow-hidden">{sidebarContent}</div>
        </aside>

        {/* Dynamic Main Dashboard Viewport */}
        <main className="flex flex-col flex-1 overflow-y-auto custom-scrollbar p-3 md:p-6 bg-surface">
          {children}
        </main>
      </div>
    </div>
  );
}
