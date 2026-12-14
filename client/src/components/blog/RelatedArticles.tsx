/**
 * RelatedArticles: shows 2–4 related guides for an article. Server component.
 */

import type { BlogArticleSummary } from "@/lib/blog/blogTypes";
import BlogGrid from "./BlogGrid";

interface RelatedArticlesProps {
  articles: readonly BlogArticleSummary[];
}

export default function RelatedArticles({ articles }: RelatedArticlesProps) {
  if (articles.length === 0) return null;
  return (
    <section className="not-prose mt-12 pt-8 border-t border-outline-variant/30">
      <h2 className="text-xl font-bold text-on-surface mb-6">Related guides</h2>
      <BlogGrid articles={articles} />
    </section>
  );
}
