/**
 * ArticleSources: renders external source links with descriptive titles.
 * Uses rel="noopener noreferrer"; nofollow is not applied automatically.
 */

import type { BlogSource } from "@/lib/blog/blogTypes";

interface ArticleSourcesProps {
  sources: readonly BlogSource[];
}

export default function ArticleSources({ sources }: ArticleSourcesProps) {
  if (!sources || sources.length === 0) return null;
  return (
    <section className="not-prose mt-12 pt-8 border-t border-outline-variant/30">
      <h2 className="text-xl font-bold text-on-surface mb-4">Sources</h2>
      <ul className="space-y-2">
        {sources.map((source, i) => (
          <li key={i} className="text-sm">
            <a
              href={source.url}
              rel="noopener noreferrer"
              target="_blank"
              className="text-primary hover:underline focus:outline-none focus:underline"
            >
              {source.title}
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
