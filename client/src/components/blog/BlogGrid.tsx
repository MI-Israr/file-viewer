/**
 * BlogGrid: responsive grid of BlogCards. Used for latest guides and the
 * filtered article list on /blog.
 */

import type { BlogArticleSummary } from "@/lib/blog/blogTypes";
import BlogCard from "./BlogCard";

interface BlogGridProps {
  articles: readonly BlogArticleSummary[];
  featured?: boolean;
  priority?: boolean;
}

export default function BlogGrid({
  articles,
  featured = false,
  priority = false,
}: BlogGridProps) {
  if (articles.length === 0) return null;
  return (
    <div
      className={
        featured
          ? "grid grid-cols-1 gap-4 md:gap-6"
          : "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6"
      }
    >
      {articles.map((article, i) => (
        <BlogCard
          key={article.slug}
          article={article}
          featured={featured}
          priority={priority && i === 0}
        />
      ))}
    </div>
  );
}
