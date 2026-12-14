/**
 * ArticleViewerCTA: reusable call-to-action linking an article to its primary
 * viewer. Resolves viewer name, route, icon and description from the registry.
 */

import Link from "next/link";
import { MdChevronRight } from "react-icons/md";
import { VIEWER_ICONS } from "@/config/viewerRegistry";

import type { BlogArticleSummary } from "@/lib/blog/blogTypes";
import { resolvePrimaryViewer } from "@/lib/blog/blogViewerResolver";

interface ArticleViewerCTAProps {
  article: BlogArticleSummary;
  /** Optional heading override. */
  heading?: string;
}

export default function ArticleViewerCTA({
  article,
  heading,
}: ArticleViewerCTAProps) {
  const viewer = resolvePrimaryViewer(article.viewerIds);
  if (!viewer) return null;

  const icon = VIEWER_ICONS[viewer.iconKey];

  return (
    <div className="not-prose my-8 rounded-2xl bg-gradient-to-br from-primary/10 to-primary/5 border border-primary/30 p-6 md:p-8">
      <div className="flex flex-col md:flex-row md:items-center gap-4 md:gap-6">
        <div className="flex items-start gap-4 flex-1">
          {icon && (
            <div className="shrink-0 w-12 h-12 rounded-xl bg-primary/15 text-primary flex items-center justify-center">
              {icon}
            </div>
          )}
          <div className="space-y-1">
            <h2 className="text-xl font-bold text-on-surface">
              {heading ??
                `Open your ${viewer.extension.replace(".", "").toUpperCase()} file`}
            </h2>
            <p className="text-sm text-on-surface-variant leading-relaxed">
              {viewer.description}. Inspect supported {viewer.extension} content
              directly in your browser.
            </p>
          </div>
        </div>
        <Link
          href={viewer.route}
          className="inline-flex items-center justify-center gap-1 px-6 py-3 rounded-xl bg-primary text-on-primary font-semibold text-sm hover:brightness-110 active:translate-y-px transition-all shadow-[0_6px_20px_rgba(68,229,194,0.28)] focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 whitespace-nowrap"
        >
          Open {viewer.name}
          <MdChevronRight aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}
