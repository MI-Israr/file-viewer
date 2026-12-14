/**
 * BlogCard: a single article card for the blog grid and featured/latest
 * sections. Uses crawlable Next.js links (no JS-only click handlers).
 */

import Link from "next/link";
import { MdChevronRight } from "react-icons/md";
import BlogImage from "./BlogImage";

import type { BlogArticleSummary } from "@/lib/blog/blogTypes";
import { resolvePrimaryViewer } from "@/lib/blog/blogViewerResolver";
import { articleTypeLabel, formatDisplayDate } from "@/lib/blog/blogHelpers";

interface BlogCardProps {
  article: BlogArticleSummary;
  /** When true, renders a larger featured layout. */
  featured?: boolean;
  /** Priority loading for above-the-fold images. */
  priority?: boolean;
}

export default function BlogCard({
  article,
  featured = false,
  priority = false,
}: BlogCardProps) {
  const viewer = resolvePrimaryViewer(article.viewerIds);
  const viewerLabel = viewer
    ? viewer.extension || viewer.name
    : article.category;

  return (
    <article
      className={`group relative flex flex-col bg-surface-container [html.light_&]:bg-white border border-outline-variant/30 [html.light_&]:border-[#e6eaf0] rounded-2xl overflow-hidden transition-all duration-300 hover:border-primary/40 [html.light_&]:hover:border-primary/30 hover:shadow-[0_8px_24px_-8px_rgba(68,229,194,0.15)] [html.light_&]:hover:shadow-[0_8px_24px_-8px_rgba(0,0,0,0.08)] hover:-translate-y-1 ${featured ? "md:flex-row" : ""
        }`}
    >

      <Link
        href={`/blog/${article.slug}`}
        className={`relative w-full overflow-hidden bg-surface-container-high/40 block ${featured
            ? "md:w-2/5 min-h-[200px] md:min-h-[260px]"
            : "aspect-[1200/630]"
          }`}
        tabIndex={-1}
        aria-hidden="true"
      >
        <BlogImage
          slug={article.slug}
          alt={article.coverImage?.alt || article.title}
          priority={priority}
        />
      </Link>
      <div
        className={`flex flex-col p-5 md:p-6 gap-3 ${featured ? "md:w-3/5" : ""}`}
      >
        <div className="flex items-center gap-2 text-xs">
          <span className="inline-flex items-center px-2 py-1 rounded-md bg-primary/10 text-primary font-semibold uppercase tracking-wide">
            {articleTypeLabel(article.articleType)}
          </span>
          <span className="text-on-surface-variant">{article.category}</span>
        </div>
        <h2
          className={`font-bold text-on-surface group-hover:text-primary transition-colors leading-snug ${featured ? "text-xl md:text-2xl" : "text-lg"
            }`}
        >
          <Link
            href={`/blog/${article.slug}`}
            className="after:absolute after:inset-0 focus:outline-none"
          >
            {article.title}
          </Link>
        </h2>
        <p className="text-sm text-on-surface-variant leading-relaxed line-clamp-3">
          {article.description}
        </p>
        <div className="mt-auto flex items-center justify-between gap-2 pt-2">
          <div className="flex flex-col text-xs text-on-surface-variant">
            <span>Updated {formatDisplayDate(article.dateModified)}</span>
            <span className="mt-0.5">{viewerLabel}</span>
          </div>
          <span className="relative z-20 pointer-events-none inline-flex items-center gap-1 text-primary text-sm font-semibold">
            Read guide
            <MdChevronRight aria-hidden="true" className="transition-transform duration-300 group-hover:translate-x-1" />
          </span>
        </div>
      </div>
    </article>
  );
}
