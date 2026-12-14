"use client";

import React, { useState, useMemo, useRef } from "react";
import Link from "next/link";
import { useScrollAnimation } from "@/hooks/useScrollAnimation";
import {
  getToolboxViewers,
  getLiveCategories,
  getCategoryViewerCount,
  searchToolboxViewers,
  VIEWER_ICONS,
  ViewerRegistryItem,
} from "@/config/viewerRegistry";
import CategoryFilterPill from "@/components/shared/CategoryFilterPill";
import SearchBar from "@/components/shared/SearchBar";
import { MdExpandMore } from "react-icons/md";

const INITIAL_VISIBLE_COUNT = 8;

export default function FullToolboxSection() {
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("" );
  const [isExpanded, setIsExpanded] = useState<boolean>(false);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const headerAnim = useScrollAnimation<HTMLDivElement>();
  const contentAnim = useScrollAnimation<HTMLDivElement>();

  // Live toolbox viewers list
  const liveViewers = useMemo(() => {
    return getToolboxViewers();
  }, []);

  // Filter categories with counts (toolbox-scoped)
  const categoryFilters = useMemo(() => {
    const list = [
      { id: "all", label: "All Viewers", count: getCategoryViewerCount("all", "toolbox") },
      {
        id: "popular",
        label: "Popular",
        count: getCategoryViewerCount("popular", "toolbox"),
      },
    ];

    // Map canonical categories from registry
    getLiveCategories().forEach((cat) => {
      const count = getCategoryViewerCount(cat.id, "toolbox");
      if (count > 0) {
        list.push({
          id: cat.id,
          label: cat.label
            .replace(" File Viewers", "")
            .replace(" & Accounting", "")
            .replace(" & Diagnostics", ""),
          count,
        });
      }
    });

    return list;
  }, []);

  // Filter viewers by category and search query using toolbox selector
  const filteredViewers = useMemo(() => {
    return searchToolboxViewers(searchQuery, selectedCategory);
  }, [selectedCategory, searchQuery]);

  // Viewers currently displayed (limited in "All Viewers" tab when not searching)
  const isLimitedInAllTab =
    selectedCategory === "all" &&
    !searchQuery.trim() &&
    filteredViewers.length > INITIAL_VISIBLE_COUNT;

  const displayedViewers = useMemo(() => {
    if (isLimitedInAllTab && !isExpanded) {
      return filteredViewers.slice(0, INITIAL_VISIBLE_COUNT);
    }
    return filteredViewers;
  }, [filteredViewers, isLimitedInAllTab, isExpanded]);

  const handleCategorySelect = (categoryId: string) => {
    setSelectedCategory(categoryId);
    setIsExpanded(false);
  };

  const handleClearSearch = () => {
    setSearchQuery("");
    searchInputRef.current?.focus();
  };

  return (
    <section
      id="all-viewers"
      className="py-[48px] bg-surface transition-colors duration-300 relative border-t border-outline-variant/20"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-8">
        {/* Section Heading & Description - Clean Centered (No Eyebrow) */}
        <div
          ref={headerAnim.ref}
          className={`text-center max-w-2xl mx-auto mb-10 md:mb-12 scroll-fade-up ${
            headerAnim.isVisible ? "scroll-visible" : ""
          }`}
        >
          <h2 className="font-display-lg text-[clamp(1.85rem,1.4rem+2vw,2.5rem)] font-bold tracking-tight text-on-surface leading-tight">
            Browse File Viewers
          </h2>
          <p className="mt-3 text-sm md:text-base text-on-surface-variant leading-relaxed">
            Find browser-based viewers for specialized email, database, data, map,
            document, image, finance, and developer formats. Search by file
            extension or browse by category.
          </p>
        </div>

        {/* Controls Container: Full-width Search Bar & Category Pills */}
        <div
          ref={contentAnim.ref}
          className={`space-y-4 mb-8 scroll-fade-up ${
            contentAnim.isVisible ? "scroll-visible" : ""
          }`}
        >
          {/* Search Bar */}
          <SearchBar
            ref={searchInputRef}
            value={searchQuery}
            onChange={setSearchQuery}
            onClear={handleClearSearch}
            placeholder="Search viewers or file extensions..."
            ariaLabel="Search viewers or file extensions"
          />

          {/* Category Filter Pills */}
          <div
            role="tablist"
            aria-label="Filter viewers by category"
            className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-2 pt-1 -mx-4 px-4 sm:mx-0 sm:px-0 flex-nowrap md:flex-wrap"
          >
            {categoryFilters.map((cat) => {
              const isActive = selectedCategory === cat.id;
              return (
                <CategoryFilterPill
                  key={cat.id}
                  label={cat.label}
                  count={cat.count}
                  isActive={isActive}
                  role="tab"
                  ariaSelected={isActive}
                  ariaPressed={isActive}
                  onClick={() => handleCategorySelect(cat.id)}
                  className="shrink-0"
                />
              );
            })}
          </div>

          {/* Active Viewer Count & Search Status below Categories */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-surface-container-high/60 [html.light_&]:bg-white border border-outline-variant/30 [html.light_&]:border-[#e6eaf0] text-xs md:text-sm font-mono text-on-surface-variant shadow-2xs">
              <span className="font-semibold text-on-surface">
                {displayedViewers.length}{" "}
                {displayedViewers.length === 1 ? "viewer" : "viewers"}
                {isLimitedInAllTab && !isExpanded && ` of ${filteredViewers.length}`}
              </span>
              <span className="text-outline">·</span>
              <span>
                {selectedCategory === "all"
                  ? `${getLiveCategories().length} categories`
                  : categoryFilters.find((c) => c.id === selectedCategory)?.label ||
                    "Category"}
              </span>
            </div>

            {searchQuery.trim() && (
              <div className="text-xs md:text-sm text-on-surface-variant">
                Filtered for{" "}
                <span className="font-semibold text-on-surface">
                  &ldquo;{searchQuery}&rdquo;
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Viewers Cards Grid */}
        {displayedViewers.length > 0 ? (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-5">
              {displayedViewers.map((viewer) => (
                <ViewerCardItem key={viewer.slug} viewer={viewer} />
              ))}
            </div>

            {/* Load More / View More Viewers Button in the Middle */}
            {isLimitedInAllTab && (
              <div className="mt-8 flex flex-col items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsExpanded((prev) => !prev)}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-surface-container-low hover:bg-surface-container-high border border-outline-variant/40 hover:border-primary/50 text-sm font-semibold text-on-surface hover:text-primary transition-all duration-200 shadow-xs cursor-pointer group active:scale-[0.99]"
                >
                  <span>
                    {isExpanded
                      ? "Show Fewer Viewers"
                      : `View More Viewers (${
                          filteredViewers.length - INITIAL_VISIBLE_COUNT
                        } remaining)`}
                  </span>
                  <MdExpandMore
                    className={`w-5 h-5 transition-transform duration-200 ${
                      isExpanded ? "rotate-180" : "group-hover:translate-y-0.5"
                    }`}
                  />
                </button>
              </div>
            )}
          </>
        ) : (
          <div className="py-16 px-4 text-center rounded-2xl bg-surface-container [html.light_&]:bg-white border border-outline-variant/30 [html.light_&]:border-[#e6eaf0]">
            <p className="text-base font-semibold text-on-surface mb-2">
              No matching viewer found.
            </p>
            <p className="text-sm text-on-surface-variant mb-5 max-w-sm mx-auto">
              Try another extension or browse all viewers.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setSelectedCategory("all");
              }}
              className="inline-flex items-center px-4 py-2 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary/90 transition-colors cursor-pointer"
            >
              Browse All Viewers
            </button>
          </div>
        )}
      </div>
    </section>
  );
}

function ViewerCardItem({ viewer }: { viewer: ViewerRegistryItem }) {
  const capabilityLine = viewer.capabilities?.join(" · ") || "View · Inspect";
  const extensionLabel = viewer.extensions.join(" · ");

  return (
    <Link
      href={viewer.slug}
      className="group relative flex flex-col justify-between p-5 md:p-6 rounded-2xl bg-surface-container [html.light_&]:bg-white border border-outline-variant/30 [html.light_&]:border-[#e6eaf0] hover:border-primary/40 [html.light_&]:hover:border-primary/30 hover:shadow-[0_8px_24px_-8px_rgba(68,229,194,0.15)] [html.light_&]:hover:shadow-[0_8px_24px_-8px_rgba(0,0,0,0.08)] transition-all duration-300 hover:-translate-y-1 overflow-hidden no-underline text-on-surface"
    >
      <div>
        {/* Card Header: Icon + Popular Badge */}
        <div className="flex items-center justify-between mb-4">
          <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center group-hover:scale-105 group-hover:bg-primary/20 transition-all duration-200 flex-shrink-0">
            {VIEWER_ICONS[viewer.iconKey]}
          </div>
          {viewer.menuFeatured && (
            <span className="px-2 py-0.5 text-[10px] font-mono font-bold tracking-wider uppercase text-primary bg-primary/10 border border-primary/25 rounded-md select-none">
              POPULAR
            </span>
          )}
        </div>

        {/* Card Title & Purpose Description */}
        <h3 className="font-bold text-base md:text-[1.05rem] text-on-surface group-hover:text-primary transition-colors leading-snug">
          {viewer.name}
        </h3>
        <p className="mt-1.5 text-xs md:text-sm text-on-surface-variant/80 leading-relaxed line-clamp-2">
          {viewer.purpose || viewer.short}
        </p>
      </div>

      {/* Card Footer: Extensions & Capability Line */}
      <div className="mt-4 pt-3 border-t border-outline-variant/15 flex flex-col gap-1">
        <div className="font-mono text-xs text-on-surface-variant/80 group-hover:text-primary transition-colors truncate">
          {extensionLabel}
        </div>
        <div className="text-[11px] font-medium text-primary/80 group-hover:text-primary transition-colors">
          {capabilityLine}
        </div>
      </div>
    </Link>
  );
}
