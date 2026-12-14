"use client";

/**
 * BlogCategoryFilters: topic filter buttons for /blog. Client-side filtering
 * only — all article links remain present in server-rendered HTML.
 */

import { BLOG_TOPIC_FILTERS } from "@/lib/blog/blogHelpers";
import CategoryFilterPill from "@/components/shared/CategoryFilterPill";

interface BlogCategoryFiltersProps {
  activeFilter: string;
  onFilterChange: (id: string) => void;
  /** Per-filter counts, keyed by filter id. */
  counts: Record<string, number>;
}

export default function BlogCategoryFilters({
  activeFilter,
  onFilterChange,
  counts,
}: BlogCategoryFiltersProps) {
  return (
    <div className="sticky top-[64px] z-40 w-full max-w-full bg-surface py-2 -mt-2 mb-4">
      <div
        className="flex overflow-x-auto gap-2 pb-3 pt-2 px-1 snap-x [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden w-full"
        role="group"
        aria-label="Filter guides by topic"
      >
        {BLOG_TOPIC_FILTERS.map((filter) => {
          const isActive = activeFilter === filter.id;
          const count = counts[filter.id] ?? 0;
          if (filter.id !== "all" && count === 0) return null;
          return (
            <CategoryFilterPill
              key={filter.id}
              label={filter.label}
              count={count}
              isActive={isActive}
              ariaPressed={isActive}
              onClick={() => onFilterChange(filter.id)}
              className="shrink-0 snap-start"
            />
          );
        })}
      </div>
    </div>
  );
}
