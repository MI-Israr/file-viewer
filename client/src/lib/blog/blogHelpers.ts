/**
 * Blog helpers: topic filters, date formatting, slug utilities and
 * summary conversion. Pure functions with no filesystem or React access.
 */

import type {
  BlogArticle,
  BlogArticleSummary,
  BlogTopicFilter,
} from "./blogTypes";

/** Canonical site URL (kept in sync with layout.tsx / sitemap.ts). */
export const SITE_BASE_URL = "https://fileviewerhub.com";

/**
 * Topic filters shown on /blog. Each filter maps to one or more article
 * `category` strings (matched case-insensitively). "All Guides" matches
 * everything and is the default.
 *
 * These are display-only filters on /blog — no indexable category routes
 * are created in the initial release.
 */
export const BLOG_TOPIC_FILTERS: readonly BlogTopicFilter[] = [
  { id: "all", label: "All Guides", matches: [] },
  {
    id: "email",
    label: "Email Files",
    matches: ["Email Files", "Email & Contact"],
  },
  {
    id: "document",
    label: "Document Files",
    matches: ["Document Files", "Document File Viewers", "Documents"],
  },
  {
    id: "data",
    label: "Data & Databases",
    matches: ["Data & Databases", "Data & Databases Hub"],
  },
  { id: "maps", label: "Maps & GPS", matches: ["Maps & GPS"] },
  { id: "finance", label: "Finance Files", matches: ["Finance Files"] },
  {
    id: "dev",
    label: "Developer & Diagnostics",
    matches: ["Developer & Diagnostics", "Developer Tools"],
  },
  { id: "image", label: "Image Files", matches: ["Image Files"] },
];

/** Returns true when an article belongs to a given topic filter. */
export function articleMatchesFilter(
  article: Pick<BlogArticleSummary, "category">,
  filterId: string,
): boolean {
  const filter = BLOG_TOPIC_FILTERS.find((f) => f.id === filterId);
  if (!filter) return false;
  if (filter.matches.length === 0) return true; // "All Guides"
  const category = article.category.toLowerCase();
  return filter.matches.some((m) => m.toLowerCase() === category);
}

/** Lowercase, URL-safe slug with single dashes and no trailing dash. */
export function normalizeSlug(slug: string): string {
  return slug
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** True when a slug is lowercase URL-safe text (a-z, 0-9, single dashes). */
export function isUrlSafeSlug(slug: string): boolean {
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug);
}

/** True when a string is a valid ISO calendar date (YYYY-MM-DD). */
export function isIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return (
    !Number.isNaN(date.getTime()) &&
    date.getUTCFullYear() > 1900 &&
    date.getUTCFullYear() < 3000
  );
}

/** Format an ISO date for display, e.g. "August 15, 2026". */
export function formatDisplayDate(iso: string): string {
  if (!isIsoDate(iso)) return iso;
  const date = new Date(`${iso}T00:00:00Z`);
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });
}

/** Convert a full article to a lightweight summary (no body content). */
export function toSummary(article: BlogArticle): BlogArticleSummary {
  const f = article.frontmatter;
  return {
    slug: f.slug,
    title: f.title,
    seoTitle: f.seoTitle,
    description: f.description,
    seoDescription: f.seoDescription,
    status: f.status,
    articleType: f.articleType,
    category: f.category,
    primaryKeyword: f.primaryKeyword,
    secondaryKeywords: f.secondaryKeywords ?? [],
    viewerIds: f.viewerIds,
    relatedPostSlugs: f.relatedPosts ?? f.relatedPostSlugs ?? [],
    relatedPosts: f.relatedPosts ?? f.relatedPostSlugs ?? [],
    relatedCategories: f.relatedCategories ?? [],
    datePublished: f.datePublished,
    dateModified: f.dateModified,
    coverImage: f.coverImage,
    ogImage: f.ogImage,
    testedOn: f.testedOn ?? [],
    featured: f.featured ?? false,
    technicalReview: f.technicalReview ?? false,
    sources: f.sources ?? [],
    faq: f.faq ?? [],
  };
}

/** 
 * Convert a full article (or summary) to a lightweight summary for client-side rendering.
 * Removes heavy unused fields (faq, sources, testedOn, etc) to reduce hydration and TBT.
 */
export function toLightweightSummary(
  article: Pick<BlogArticleSummary, "slug" | "title" | "seoTitle" | "description" | "status" | "articleType" | "category" | "primaryKeyword" | "secondaryKeywords" | "viewerIds" | "datePublished" | "dateModified" | "coverImage" | "featured">
): BlogArticleSummary {
  return {
    slug: article.slug,
    title: article.title,
    seoTitle: article.seoTitle,
    description: article.description,
    status: article.status,
    articleType: article.articleType,
    category: article.category,
    primaryKeyword: article.primaryKeyword,
    secondaryKeywords: article.secondaryKeywords ?? [],
    viewerIds: article.viewerIds,
    relatedPostSlugs: [], // Omit
    datePublished: article.datePublished,
    dateModified: article.dateModified,
    coverImage: article.coverImage,
    ogImage: undefined, // Omit
    testedOn: [], // Omit
    featured: article.featured ?? false,
    technicalReview: false, // Omit
    sources: [], // Omit
    faq: [], // Omit
  };
}

/** Canonical blog URL for an article slug. */
export function blogArticleUrl(slug: string): string {
  return `${SITE_BASE_URL}/blog/${slug}`;
}

/** Canonical blog index URL. */
export const BLOG_INDEX_URL = `${SITE_BASE_URL}/blog`;

/** Human-readable label for an article type. */
export function articleTypeLabel(type: string): string {
  switch (type) {
    case "how-to":
      return "How-to";
    case "troubleshooting":
      return "Troubleshooting";
    case "conversion":
      return "Conversion";
    case "comparison":
      return "Comparison";
    case "what-is":
      return "Explainer";
    default:
      return type;
  }
}
