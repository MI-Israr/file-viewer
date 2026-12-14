"use client";

/**
 * ViewerGuidesSection: displays relevant published guides on viewer pages.
 * Resolves guides via passed props or hides itself when no guides are provided.
 */

import Link from "next/link";
import type { BlogArticleSummary } from "@/lib/blog/blogTypes";
import { formatDisplayDate } from "@/lib/blog/blogHelpers";

interface GuideItem {
  readonly title: string;
  readonly slug: string;
  readonly description?: string;
  readonly intro?: string;
  readonly problem?: string;
  readonly category: string;
  readonly viewerIds: readonly string[];
  readonly dateModified?: string;
  readonly status?: string;
}

interface ViewerGuidesSectionProps {
  /** Viewer ID without leading slash or "-viewer", e.g. "msg" or "csv". */
  viewerId: string;
  /** Display heading, e.g. "MSG File Guides" or "Learn More & Related Guides". */
  heading?: string;
  /** Optional pre-resolved guides for this viewer. */
  guides?: readonly (BlogArticleSummary | GuideItem)[];
  /** Max number of guides to show. */
  limit?: number;
}

export default function ViewerGuidesSection({
  viewerId: _viewerId,
  heading,
  guides,
  limit = 3,
}: ViewerGuidesSectionProps) {
  // Resolve guides: use explicit props if passed, otherwise empty array.
  const resolved: readonly (BlogArticleSummary | GuideItem)[] = guides ?? [];

  // Exclude drafts or invalid entries if status is present
  const publishedOnly = resolved.filter(
    (g) => !("status" in g) || (g as { status?: string }).status === "published",
  );

  const visible = publishedOnly.slice(0, limit);
  if (visible.length === 0) return null;

  const title = heading ?? "Learn More & Related Guides";

  return (
    <section
      id="related-guides"
      className="py-9 md:py-12 bg-surface-container-low border-b border-outline-variant/10"
    >
      <div className="max-w-280 mx-auto px-3 md:px-8 space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
              {title}
            </h2>
            <p className="text-xs md:text-sm text-on-surface-variant mt-1">
              Step-by-step troubleshooting, inspection tips, and formatting guides.
            </p>
          </div>
          <Link
            href="/blog"
            className="text-sm font-medium text-primary hover:underline focus:outline-none focus:underline whitespace-nowrap hidden sm:inline-block"
          >
            Browse all guides &rarr;
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
          {visible.map((guide) => {
            const desc =
              ("description" in guide && (guide as BlogArticleSummary | GuideItem).description) ||
              ("intro" in guide && (guide as GuideItem).intro) ||
              ("problem" in guide && (guide as GuideItem).problem) ||
              "";
            const date = "dateModified" in guide ? (guide as { dateModified?: string }).dateModified : undefined;

            return (
              <Link
                key={guide.slug}
                href={`/blog/${guide.slug}`}
                className="group bg-surface-container [html.light_&]:bg-white hover:bg-surface-container-high [html.light_&]:hover:bg-[#f8fafc]/50 border border-outline-variant/40 [html.light_&]:border-[#e6eaf0] rounded-xl p-5 md:p-6 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md flex flex-col justify-between no-underline"
              >
                <div className="space-y-2">
                  <span className="text-[11px] font-bold text-primary tracking-wider uppercase">
                    {guide.category}
                  </span>
                  <h3 className="font-semibold text-on-surface group-hover:text-primary transition-colors leading-snug text-base md:text-lg font-sans">
                    {guide.title}
                  </h3>
                  {desc && (
                    <p className="text-on-surface-variant text-xs md:text-sm line-clamp-2 leading-relaxed">
                      {desc}
                    </p>
                  )}
                </div>

                <div className="mt-4 flex items-center justify-between text-xs text-on-surface-variant/80 pt-3 border-t border-outline-variant/20">
                  <span>{date ? `Updated ${formatDisplayDate(date)}` : "Guide"}</span>
                  <span className="text-primary font-semibold group-hover:translate-x-0.5 transition-transform inline-flex items-center gap-0.5">
                    Read guide &rarr;
                  </span>
                </div>
              </Link>
            );
          })}
        </div>

        <div className="sm:hidden text-center pt-2">
          <Link
            href="/blog"
            className="text-sm font-medium text-primary hover:underline focus:outline-none focus:underline"
          >
            Browse all guides &rarr;
          </Link>
        </div>
      </div>
    </section>
  );
}
