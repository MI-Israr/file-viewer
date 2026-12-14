"use client";

/**
 * BlogExplorer: client-side search + topic filtering for the /blog index.
 * All article links are server-rendered in the initial HTML; this component
 * only toggles visibility based on the query and active filter.
 */

import { useMemo, useState } from "react";

import type { BlogArticleSummary } from "@/lib/blog/blogTypes";
import {
  BLOG_TOPIC_FILTERS,
  articleMatchesFilter,
} from "@/lib/blog/blogHelpers";
import { resolvePrimaryViewer } from "@/lib/blog/blogViewerResolver";
import BlogSearch from "./BlogSearch";
import BlogCategoryFilters from "./BlogCategoryFilters";
import BlogGrid from "./BlogGrid";
import Link from "next/link";
import { MdChevronRight } from "react-icons/md";

interface BlogExplorerProps {
  articles: readonly BlogArticleSummary[];
  topChildren?: React.ReactNode;
  bottomChildren?: React.ReactNode;
}

/** Searches an article across title, description, keywords, category, viewer. */
function articleMatchesSearch(
  article: BlogArticleSummary,
  query: string,
): boolean {
  const q = query.toLowerCase().trim();
  if (!q) return true;
  const viewer = resolvePrimaryViewer(article.viewerIds);
  const haystack = [
    article.title,
    article.description,
    article.primaryKeyword,
    ...article.secondaryKeywords,
    article.category,
    viewer?.name ?? "",
    viewer?.extension ?? "",
    ...(viewer ? [viewer.name, viewer.extension] : []),
  ]
    .join(" ")
    .toLowerCase();
  return haystack.includes(q);
}

export default function BlogExplorer({ articles, topChildren, bottomChildren }: BlogExplorerProps) {
  const [query, setQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState("all");

  const counts = useMemo(() => {
    const result: Record<string, number> = {};
    for (const filter of BLOG_TOPIC_FILTERS) {
      result[filter.id] = articles.filter((a) =>
        articleMatchesFilter(a, filter.id),
      ).length;
    }
    return result;
  }, [articles]);

  const filtered = useMemo(() => {
    return articles.filter((a) => {
      const matchesSearch = articleMatchesSearch(a, query);
      const matchesFilter = articleMatchesFilter(a, activeFilter);
      return matchesSearch && matchesFilter;
    });
  }, [articles, query, activeFilter]);

  return (
    <>
      <section className="relative overflow-hidden border-b border-outline-variant/20 bg-surface-container-low pb-16 md:pb-24">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#3c4a4512_1px,transparent_1px),linear-gradient(to_bottom,#3c4a4512_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none" />
        <div className="absolute -top-40 left-1/2 -translate-x-1/2 w-[600px] h-[300px] bg-primary/5 rounded-full blur-[120px] pointer-events-none" />

        <div className="max-w-[1120px] mx-auto px-3 md:px-8 pt-6 relative z-10">
          <div className="flex items-center justify-start w-full gap-2 text-xs md:text-sm text-on-surface-variant/80 select-none">
            <Link
              href="/"
              className="hover:text-primary transition-colors no-underline"
            >
              Home
            </Link>
            <MdChevronRight className="text-[14px] text-on-surface-variant/40 select-none" />
            <span className="text-on-surface-variant font-medium">
              Blog
            </span>
          </div>
        </div>

        <div className="max-w-[1120px] mx-auto px-3 md:px-8 flex flex-col items-center space-y-4 md:space-y-6 relative z-10 pt-10 md:pt-16">
          <div className="text-center space-y-2 md:space-y-4 max-w-3xl">
            <h1 className="font-sans text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight text-on-surface leading-tight">
              File Format Guides
            </h1>
            <p className="text-base md:text-lg text-on-surface-variant max-w-2xl leading-relaxed mx-auto font-sans">
              Practical guides for opening, inspecting, troubleshooting, and understanding supported file formats.
            </p>
          </div>

          <BlogSearch
            value={query}
            onChange={setQuery}
            resultCount={filtered.length}
            totalCount={articles.length}
          />
        </div>
      </section>

      <section className="py-[36px] md:py-12 bg-surface">
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-12">
          {topChildren}
          <div className="space-y-6">
            <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
              All guides
            </h2>
            <BlogCategoryFilters
              activeFilter={activeFilter}
              onFilterChange={setActiveFilter}
              counts={counts}
            />
            {filtered.length > 0 ? (
              <BlogGrid articles={filtered} priority />
            ) : (
              <div className="py-16 text-center bg-surface-container rounded-2xl border border-outline-variant min-h-[300px] flex flex-col justify-center items-center">
                <p className="text-lg font-medium text-on-surface">No guides found</p>
                <p className="mt-2 text-sm text-on-surface-variant">
                  Try a different search term or topic filter.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    setActiveFilter("all");
                  }}
                  className="mt-4 bg-primary text-background font-body-sm text-body-sm font-bold px-6 py-2 rounded-lg hover:bg-primary/95 hover:scale-[1.02] active:scale-95 transition-all"
                >
                  Clear filters
                </button>
              </div>
            )}
          </div>
          {bottomChildren}
        </div>
      </section>
    </>
  );
}
