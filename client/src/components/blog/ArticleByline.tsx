/**
 * ArticleByline: organization author, published/updated dates and tested
 * platforms. Uses FileViewerHub as the visible author (linked to /about).
 */

import Link from "next/link";

import type { BlogArticleSummary } from "@/lib/blog/blogTypes";
import { formatDisplayDate } from "@/lib/blog/blogHelpers";

interface ArticleBylineProps {
  article: BlogArticleSummary;
}

export default function ArticleByline({ article }: ArticleBylineProps) {
  const testedOn = article.testedOn;
  const showTested = testedOn.length > 0;

  return (
    <div className="text-sm text-on-surface-variant space-y-1">
      <p>
        Published by{" "}
        <Link
          href="/about"
          className="text-primary hover:underline focus:outline-none focus:underline font-medium"
        >
          FileViewerHub
        </Link>
      </p>
      <p>
        Published {formatDisplayDate(article.datePublished)}
        {article.dateModified !== article.datePublished && (
          <> · Updated {formatDisplayDate(article.dateModified)}</>
        )}
      </p>
      {showTested && <p>Tested with {testedOn.join(", ")}</p>}
      {article.technicalReview && (
        <p className="italic text-on-surface-variant/80">
          Technical review by Muhammad Israr
        </p>
      )}
    </div>
  );
}
