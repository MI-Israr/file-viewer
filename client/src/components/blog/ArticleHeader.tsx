/**
 * ArticleHeader: category, H1, description/direct answer for an article page.
 * Server component — no client interactivity needed.
 */

import type { BlogArticleSummary } from "@/lib/blog/blogTypes";
import { articleTypeLabel } from "@/lib/blog/blogHelpers";

interface ArticleHeaderProps {
  article: BlogArticleSummary;
}

export default function ArticleHeader({ article }: ArticleHeaderProps) {
  return (
    <header className="max-w-3xl">
      <div className="flex items-center gap-2 text-sm">
        <span className="inline-flex items-center px-2 py-1 rounded-md bg-primary/10 text-primary font-semibold uppercase tracking-wide text-xs">
          {articleTypeLabel(article.articleType)}
        </span>
        <span className="text-on-surface-variant">{article.category}</span>
      </div>
      <h1 className="mt-4 text-3xl md:text-4xl font-bold tracking-tight text-on-surface leading-tight">
        {article.title}
      </h1>
      <p className="mt-4 text-lg text-on-surface-variant leading-relaxed">
        {article.description}
      </p>
    </header>
  );
}
