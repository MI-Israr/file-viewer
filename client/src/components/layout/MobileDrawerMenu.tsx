"use client";

import React, { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { trackAppEvent } from "@/lib/analytics/events";
import {
  getNavigationViewers,
  getPopularViewers,
  getCategoryViewerCount,
  searchNavigationViewers,
  VIEWER_CATEGORIES,
  VIEWER_ICONS,
  ViewerRegistryItem,
} from "@/config/viewerRegistry";
import ThemeToggle from "../shared/ThemeToggle";

interface MobileDrawerMenuProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function MobileDrawerMenu({
  isOpen,
  onClose,
}: MobileDrawerMenuProps) {
  const { user, enabled: authEnabled } = useAuth();
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [openCategory, setOpenCategory] = useState<string | null>(null);

  const liveViewers = useMemo(() => {
    return getNavigationViewers();
  }, []);

  const popularViewers = useMemo(() => {
    return getPopularViewers(6);
  }, []);

  // Debounce search
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedQuery(searchQuery);
    }, 150);
    return () => clearTimeout(handler);
  }, [searchQuery]);

  // Reset state on close
  useEffect(() => {
    if (!isOpen) {
      setSearchQuery("");
      setDebouncedQuery("");
      setOpenCategory(null);
    }
  }, [isOpen]);

  // Keyboard support for Escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  // Lock body scrolling when open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  const searchResults = useMemo(() => {
    if (!debouncedQuery.trim()) return null;
    return searchNavigationViewers(debouncedQuery);
  }, [debouncedQuery]);

  /*
   * Record the search and how many viewers it matched.
   *
   * The result count is the point: a search that returns nothing is a
   * content or viewer gap, and that is invisible without storing the count
   * alongside the term. Fired on the debounced value so a single search is
   * one event rather than one per keystroke.
   */
  useEffect(() => {
    const term = debouncedQuery.trim();
    if (term.length < 2 || searchResults === null) return;
    trackAppEvent({
      name: "search",
      source: "nav",
      label: term,
      value: searchResults.length,
    });
  }, [debouncedQuery, searchResults]);

  const handleLinkClick = () => {
    onClose();
  };

  const clearSearch = () => {
    setSearchQuery("");
  };

  return (
    <div
      className={`md:hidden fixed inset-x-0 top-16 z-[2999] bg-surface-container border-b border-outline-variant/30 shadow-xl h-[calc(100dvh-64px)] overflow-hidden transition-all duration-200 flex flex-col ${
        isOpen
          ? "opacity-100 visible translate-y-0"
          : "opacity-0 invisible -translate-y-3 pointer-events-none"
      }`}
    >
      <div className="mobile-menu-body flex-1 overflow-y-auto overscroll-contain pb-24 min-h-0">
        <div className="p-4 flex flex-col gap-6">
          {/* Search */}
          <div className="relative">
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
              type="text"
              placeholder="Search viewers or extensions..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Search viewers"
              className="w-full pl-9 pr-10 py-2.5 bg-surface rounded-xl border border-outline-variant/50 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 text-on-surface placeholder:text-on-surface-variant/70"
            />
            {searchQuery && (
              <button
                onClick={clearSearch}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-on-surface p-1 rounded-full"
              >
                <svg
                  className="w-4 h-4"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </button>
            )}
          </div>

          {searchResults !== null ? (
            /* Search Results */
            <div className="flex flex-col gap-3">
              <h3
                className="text-sm font-semibold text-on-surface-variant px-1"
                aria-live="polite"
              >
                {searchResults.length === 0
                  ? "No viewers found"
                  : `Found ${searchResults.length} viewer${searchResults.length === 1 ? "" : "s"}`}
              </h3>
              <div className="flex flex-col gap-2">
                {searchResults.map((v) => (
                  <ViewerRow
                    key={v.slug}
                    viewer={v}
                    onClick={handleLinkClick}
                  />
                ))}
              </div>
            </div>
          ) : (
            <>
              {/* Popular Viewers */}
              <div className="flex flex-col gap-3">
                <h3 className="text-sm font-semibold text-on-surface-variant px-1">
                  Popular Viewers
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {popularViewers.map((v) => (
                    <ViewerRow
                      key={v.slug}
                      viewer={v}
                      onClick={handleLinkClick}
                    />
                  ))}
                </div>
                <Link
                  href="/categories"
                  onClick={handleLinkClick}
                  className="text-sm text-primary font-medium px-1 mt-1 inline-flex items-center hover:underline"
                >
                  View All Viewers &rarr;
                </Link>
              </div>

              {/* Category Accordions */}
              <div className="flex flex-col gap-2">
                <h3 className="text-sm font-semibold text-on-surface-variant px-1 mb-1">
                  Browse by Category
                </h3>
                {VIEWER_CATEGORIES.map((cat) => {
                  const count = getCategoryViewerCount(cat.id, "navigation");
                  if (count === 0) return null;
                  const isCatOpen = openCategory === cat.id;

                  return (
                    <div
                      key={cat.id}
                      className="border border-outline-variant/30 rounded-xl overflow-hidden bg-surface/30"
                    >
                      <button
                        onClick={() =>
                          setOpenCategory(isCatOpen ? null : cat.id)
                        }
                        aria-expanded={isCatOpen}
                        className="w-full flex items-center justify-between p-3.5 bg-transparent text-left hover:bg-surface-container-high/40 transition-colors"
                      >
                        <span className="text-[15px] font-semibold text-on-surface">
                          {cat.label}
                        </span>
                        <div className="flex items-center gap-3">
                          <span className="text-xs font-medium text-on-surface-variant bg-surface-container-highest px-2 py-0.5 rounded-md">
                            {count}
                          </span>
                          <svg
                            width="16"
                            height="16"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            className={`text-on-surface-variant transition-transform duration-200 ${isCatOpen ? "rotate-180" : ""}`}
                          >
                            <polyline points="6 9 12 15 18 9" />
                          </svg>
                        </div>
                      </button>
                      <div
                        className={`transition-all duration-200 overflow-hidden ${isCatOpen ? "max-h-[2000px] opacity-100" : "max-h-0 opacity-0"}`}
                      >
                        <div className="p-2 pt-0 flex flex-col gap-1 border-t border-outline-variant/10">
                          {getNavigationViewers().filter((v) => v.categoryKey === cat.id).map((v) => (
                            <ViewerRow
                              key={v.slug}
                              viewer={v}
                              onClick={handleLinkClick}
                            />
                          ))}
                          {cat.href && (
                            <Link
                              href={cat.href}
                              onClick={handleLinkClick}
                              className="text-xs font-semibold text-primary hover:underline px-3 py-2 mt-1 inline-flex items-center gap-1"
                            >
                              View all in {cat.label} &rarr;
                            </Link>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {/* Main Navigation Links */}
          <div className="mt-2 pt-6 border-t border-outline-variant/30 flex flex-col gap-1">
            {authEnabled && (
              <Link
                href={user ? "/account" : "/login"}
                onClick={handleLinkClick}
                className="px-3 py-3 text-[15px] font-semibold text-primary rounded-lg hover:bg-surface-container-high/40 transition-colors"
              >
                {user ? "Your account" : "Sign in"}
              </Link>
            )}
            <Link
              href="/categories"
              onClick={handleLinkClick}
              className="px-3 py-3 text-[15px] font-medium text-on-surface rounded-lg hover:bg-surface-container-high/40 transition-colors"
            >
              All Viewers
            </Link>
            <Link
              href="/categories"
              onClick={handleLinkClick}
              className="px-3 py-3 text-[15px] font-medium text-on-surface rounded-lg hover:bg-surface-container-high/40 transition-colors"
            >
              Categories
            </Link>
            <Link
              href="/blog"
              onClick={handleLinkClick}
              className="px-3 py-3 text-[15px] font-medium text-on-surface rounded-lg hover:bg-surface-container-high/40 transition-colors"
            >
              Blog
            </Link>
            <Link
              href="/about"
              onClick={handleLinkClick}
              className="px-3 py-3 text-[15px] font-medium text-on-surface rounded-lg hover:bg-surface-container-high/40 transition-colors"
            >
              About
            </Link>
            <Link
              href="/contact"
              onClick={handleLinkClick}
              className="px-3 py-3 text-[15px] font-medium text-on-surface rounded-lg hover:bg-surface-container-high/40 transition-colors"
            >
              Contact
            </Link>
          </div>

          {/* Theme Control */}
          <div className="mt-2 px-1">
            <ThemeToggle />
          </div>
        </div>
      </div>

      {/* Fixed Bottom Action */}
      <div className="absolute bottom-0 left-0 right-0 p-4 bg-surface-container border-t border-outline-variant/30 pb-[calc(1rem+env(safe-area-inset-bottom))]">
        <Link
          href="/categories"
          onClick={handleLinkClick}
          className="flex items-center justify-center w-full px-5 py-3.5 text-[15px] font-semibold text-on-primary bg-primary rounded-xl transition-transform active:scale-[0.98] shadow-[0_4px_12px_rgba(68,229,194,0.2)]"
        >
          Browse All Viewers
        </Link>
      </div>

      <style
        dangerouslySetInnerHTML={{
          __html: `
        .mobile-viewer-description {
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
}

function ViewerRow({
  viewer,
  onClick,
}: {
  viewer: ViewerRegistryItem;
  onClick: () => void;
}) {
  return (
    <Link
      href={viewer.slug}
      onClick={onClick}
      className="flex gap-3 p-2.5 rounded-xl text-on-surface hover:bg-surface-container-high/60 transition-colors min-h-[44px]"
    >
      <span className="flex-none w-[38px] h-[38px] grid place-items-center rounded-xl bg-primary/10 text-primary shrink-0 [&>svg]:w-5 [&>svg]:h-5">
        {VIEWER_ICONS[viewer.iconKey]}
      </span>
      <span className="flex flex-col gap-0.5 min-w-0 flex-1 justify-center">
        <span className="flex items-center gap-2 text-[15px] leading-tight font-semibold truncate">
          {viewer.name}
        </span>
        <span
          className="text-[13px] text-on-surface-variant leading-[1.3] mobile-viewer-description"
          title={viewer.short}
        >
          {viewer.short}
        </span>
      </span>
    </Link>
  );
}
