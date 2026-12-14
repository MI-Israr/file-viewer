"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import Link from "next/link";
import { createPortal } from "react-dom";
import {
  getNavigationViewers,
  getPopularViewers,
  getCategoryById,
  searchNavigationViewers,
  VIEWER_CATEGORIES,
  VIEWER_ICONS,
  ViewerRegistryItem,
} from "@/config/viewerRegistry";

interface ViewerMegaMenuProps {
  open: boolean;
  onClose: () => void;
  triggerRef: React.RefObject<HTMLButtonElement | null>;
  onMouseEnter?: () => void;
  onMouseLeave?: () => void;
}

export default function ViewerMegaMenu({
  open,
  onClose,
  triggerRef,
  onMouseEnter,
  onMouseLeave,
}: ViewerMegaMenuProps) {
  const [mounted, setMounted] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState("popular");

  const menuRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Handle mounting for Portal
  useEffect(() => {
    setMounted(true);
  }, []);

  // Debounce search
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedQuery(searchQuery);
    }, 150);
    return () => clearTimeout(handler);
  }, [searchQuery]);

  // Reset state when opening/closing
  useEffect(() => {
    if (!open) {
      setSearchQuery("");
      setDebouncedQuery("");
    } else {
      // Focus search input on open
      setTimeout(() => {
        searchInputRef.current?.focus();
      }, 50);
    }
  }, [open]);

  // Handle Escape and outside click
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && open) {
        onClose();
        triggerRef.current?.focus();
      }
    };

    const handleClickOutside = (e: MouseEvent) => {
      if (
        open &&
        menuRef.current &&
        !menuRef.current.contains(e.target as Node) &&
        triggerRef.current &&
        !triggerRef.current.contains(e.target as Node)
      ) {
        onClose();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [open, onClose, triggerRef]);

  // Search results using navigation-scoped search
  const searchResults = useMemo(() => {
    if (!debouncedQuery.trim()) return null;
    return searchNavigationViewers(debouncedQuery);
  }, [debouncedQuery]);

  // Active category viewers (navigation-scoped)
  const activeViewers = useMemo(() => {
    if (activeCategory === "popular") {
      return getPopularViewers(8);
    }
    return getNavigationViewers().filter((v) => v.categoryKey === activeCategory);
  }, [activeCategory]);

  const activeCategoryObj = useMemo(() => {
    return getCategoryById(activeCategory) || VIEWER_CATEGORIES.find((c) => c.id === activeCategory);
  }, [activeCategory]);

  // Keyboard navigation for categories
  const handleCategoryKeyDown = (e: React.KeyboardEvent, index: number) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      const next = document.getElementById(`cat-btn-${index + 1}`);
      next?.focus();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      const prev = document.getElementById(`cat-btn-${index - 1}`);
      prev?.focus();
    }
  };

  const handleViewerClick = () => {
    onClose();
  };

  if (!mounted) return null;

  const content = (
    <div
      ref={menuRef}
      role="dialog"
      aria-modal="true"
      aria-label="Viewers Menu"
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      className={`fixed z-[1000] bg-surface-container border border-outline-variant/40 rounded-2xl shadow-xl transition-all duration-200 overflow-hidden ${
        open
          ? "opacity-100 visible translate-y-0"
          : "opacity-0 invisible -translate-y-2 pointer-events-none"
      }`}
      style={{
        top: "64px", // Matches header height
        left: "50%",
        transform: open ? "translateX(-50%)" : "translate(-50%, -8px)",
        width: "min(1100px, calc(100vw - 32px))",
        maxHeight: "calc(100vh - 64px - 24px)",
      }}
    >
      {/* Top Bar */}
      <div className="flex items-center justify-between p-4 border-b border-outline-variant/30 bg-surface/50">
        <div className="relative flex-1 max-w-md">
          <svg
            className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant w-4 h-4"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
            />
          </svg>
          <input
            ref={searchInputRef}
            type="text"
            placeholder="Search viewers or extensions..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-surface rounded-lg border border-outline-variant/50 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 text-on-surface placeholder:text-on-surface-variant/70 transition-shadow"
            aria-label="Search viewers"
          />
        </div>
        <Link
          href="/categories"
          onClick={onClose}
          className="text-sm font-semibold text-primary hover:text-primary/80 transition-colors ml-4 hidden sm:block whitespace-nowrap"
        >
          View All Viewers &rarr;
        </Link>
      </div>

      {/* Main Body */}
      <div
        className="mega-grid-container h-full min-h-[360px] max-h-[520px] bg-surface-container"
        style={{
          display: "grid",
          gridTemplateColumns: "minmax(0, 1fr) clamp(220px, 25%, 260px)",
        }}
      >
        {/* Viewer Results (Left Side) */}
        <div
          id="viewer-results-panel"
          role="tabpanel"
          className="p-6 overflow-y-auto min-w-0"
        >
          {searchResults ? (
            <div className="flex flex-col gap-4">
              <h3
                className="text-sm font-semibold text-on-surface-variant px-1"
                aria-live="polite"
              >
                {searchResults.length === 0
                  ? "No viewers found"
                  : `Found ${searchResults.length} viewer${searchResults.length === 1 ? "" : "s"}`}
              </h3>

              {searchResults.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-4">
                  {searchResults.map((v) => (
                    <ViewerCard
                      key={v.slug}
                      viewer={v}
                      onClick={handleViewerClick}
                    />
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              <div className="flex items-center justify-between px-1 border-b border-outline-variant/20 pb-2">
                <h3 className="text-sm font-bold text-on-surface">
                  {activeCategoryObj?.label}
                </h3>
                {activeCategoryObj?.href && (
                  <Link
                    href={activeCategoryObj.href}
                    onClick={handleViewerClick}
                    className="text-xs font-semibold text-primary hover:underline inline-flex items-center gap-1"
                  >
                    Browse Category Hub &rarr;
                  </Link>
                )}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-4 content-start">
                {activeViewers.map((v) => (
                  <ViewerCard
                    key={v.slug}
                    viewer={v}
                    onClick={handleViewerClick}
                  />
                ))}
                {activeViewers.length === 0 && (
                  <div className="col-span-full py-8 text-center text-on-surface-variant text-sm">
                    No viewers found in this category.
                  </div>
                )}
              </div>
            </div>
          )}

        </div>

        {/* Category Rail (Right Side) */}
        <div className="border-l border-outline-variant/30 overflow-y-auto p-6 hidden sm:block bg-primary/5">
          <h3 className="text-sm font-bold text-primary mb-4 px-3">
            Categories
          </h3>
          <div
            role="tablist"
            aria-orientation="vertical"
            className="flex flex-col gap-1"
          >
            {VIEWER_CATEGORIES.map((cat, index) => {
              const isActive = activeCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  id={`cat-btn-${index}`}
                  role="tab"
                  aria-selected={isActive}
                  aria-controls="viewer-results-panel"
                  tabIndex={isActive ? 0 : -1}
                  onClick={() => setActiveCategory(cat.id)}
                  onKeyDown={(e) => handleCategoryKeyDown(e, index)}
                  className={`flex items-center justify-between px-3 py-2.5 text-sm rounded-lg text-left transition-colors duration-150 ${
                    isActive
                      ? "text-primary font-bold bg-primary/10"
                      : "text-on-surface hover:bg-primary/10 font-medium"
                  }`}
                >
                  <span className="truncate pr-2">{cat.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Mobile view all link (visible only on small screens) */}
      <div className="p-3 border-t border-outline-variant/30 bg-surface/50 sm:hidden block text-center">
        <Link
          href="/categories"
          onClick={onClose}
          className="text-sm font-semibold text-primary hover:text-primary/80 transition-colors"
        >
          View All Categories &rarr;
        </Link>
      </div>

      <style
        dangerouslySetInnerHTML={{
          __html: `
        @media (max-width: 1050px) {
          .mega-grid-container {
            grid-template-columns: minmax(0, 1fr) 220px !important;
          }
        }
        @media (max-width: 768px) {
          .mega-grid-container {
            grid-template-columns: 1fr !important;
          }
        }
        .viewer-description {
          display: -webkit-box;
          overflow: hidden;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
        }
      `,
        }}
      />
    </div>
  );

  return createPortal(content, document.body);
}

function ViewerCard({
  viewer,
  onClick,
}: {
  viewer: ViewerRegistryItem;
  onClick: () => void;
}) {
  return (
    <Link
      href={viewer.status === "live" ? viewer.slug : "#"}
      aria-disabled={viewer.status === "soon"}
      onClick={onClick}
      className={`flex gap-3 p-2 rounded-xl no-underline text-on-surface transition-colors duration-150 h-[72px] ${
        viewer.status === "soon"
          ? "opacity-60 cursor-default pointer-events-none"
          : "hover:bg-surface-container-high/60 focus:bg-surface-container-high/60 focus:outline-none focus:ring-2 focus:ring-primary/40"
      }`}
    >
      <span className="flex-none w-[36px] h-[36px] grid place-items-center rounded-xl bg-transparent text-primary shrink-0 mt-0.5 [&>svg]:w-5 [&>svg]:h-5">
        {VIEWER_ICONS[viewer.iconKey]}
      </span>
      <span className="flex flex-col gap-0.5 min-w-0 flex-1">
        <span className="flex items-center gap-2 text-[14px] leading-tight font-bold truncate">
          {viewer.name}
        </span>
        <span
          className="text-[13px] text-on-surface-variant leading-[1.4] viewer-description"
          title={viewer.short}
        >
          {viewer.short}
        </span>
      </span>
    </Link>
  );
}
