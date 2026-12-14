/**
 * Blog relationships: related-post resolution and viewer/category guide
 * lookups. Pure functions over `BlogArticleSummary[]`.
 */

import type { BlogArticleSummary } from "./blogTypes";

/**
 * Normalizes any category label, slug, or synonym to a stable internal category ID.
 * This prevents reliance on fragile display strings and supports future categories.
 */
export function normalizeCategoryId(category: string): string {
  if (!category) return "";
  const c = category.toLowerCase().trim();

  if (
    c === "email-files" ||
    c === "email" ||
    c.includes("email") ||
    c.includes("contact") ||
    c.includes("msg") ||
    c.includes("mbox") ||
    c.includes("eml")
  ) {
    return "email-files";
  }

  if (
    c === "document-files" ||
    c === "document" ||
    c.includes("document") ||
    c.includes("xps")
  ) {
    return "document-files";
  }

  if (
    c === "data-databases" ||
    c === "data" ||
    c === "database" ||
    c.includes("database") ||
    c.includes("data") ||
    c.includes("csv") ||
    c.includes("parquet") ||
    c.includes("mdb") ||
    c.includes("jsonl")
  ) {
    return "data-databases";
  }

  if (
    c === "maps-gps" ||
    c === "maps" ||
    c === "gps" ||
    c.includes("map") ||
    c.includes("gps") ||
    c.includes("kml") ||
    c.includes("kmz") ||
    c.includes("gpx") ||
    c.includes("geojson")
  ) {
    return "maps-gps";
  }

  if (
    c === "finance-files" ||
    c === "finance" ||
    c.includes("finance") ||
    c.includes("accounting") ||
    c.includes("ofx") ||
    c.includes("qbo") ||
    c.includes("qfx") ||
    c.includes("qif")
  ) {
    return "finance-files";
  }

  if (
    c === "developer-diagnostics" ||
    c === "developer-tools" ||
    c === "dev" ||
    c.includes("developer") ||
    c.includes("diagnostics") ||
    c.includes("har") ||
    c.includes("ipynb")
  ) {
    return "developer-diagnostics";
  }

  if (
    c === "image-files" ||
    c === "image" ||
    c.includes("image") ||
    c.includes("photo") ||
    c.includes("heic") ||
    c.includes("cbr")
  ) {
    return "image-files";
  }

  return c.replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

/** Deterministic comparator: newest published/modified first with slug tie-breaker. */
function sortByNewestPublished(
  a: BlogArticleSummary,
  b: BlogArticleSummary,
): number {
  const timeA = new Date(a.datePublished || a.dateModified || 0).getTime();
  const timeB = new Date(b.datePublished || b.dateModified || 0).getTime();
  if (timeB !== timeA) return timeB - timeA;
  return a.slug.localeCompare(b.slug);
}

/**
 * Returns up to `limit` (default 3) related posts for an article:
 *   1. Explicit `relatedPosts` / `relatedPostSlugs`
 *   2. Same primary category (matched via stable internal category ID)
 *   3. Optional `relatedCategories` cross-category matches
 *   4. Stop — never returns random, arbitrary, or unrelated filler posts.
 *
 * Excludes the current article, drafts, and non-published posts.
 * Returns 0–3 results deterministically sorted by datePublished (newest first).
 */
export function getRelatedPosts(
  article: BlogArticleSummary,
  allPublished: readonly BlogArticleSummary[],
  limit = 3,
): BlogArticleSummary[] {
  const publishedOthers = allPublished.filter(
    (a) => a.slug !== article.slug && a.status === "published",
  );
  const result: BlogArticleSummary[] = [];
  const seen = new Set<string>();

  const addCandidate = (candidate: BlogArticleSummary | undefined) => {
    if (!candidate) return;
    if (result.length >= limit) return;
    if (candidate.slug === article.slug) return;
    if (candidate.status !== "published") return;
    if (!seen.has(candidate.slug)) {
      result.push(candidate);
      seen.add(candidate.slug);
    }
  };

  // Priority 1 — Explicit related posts (from relatedPosts or relatedPostSlugs)
  const explicitSlugs = article.relatedPosts ?? article.relatedPostSlugs ?? [];
  for (const slug of explicitSlugs) {
    if (result.length >= limit) break;
    const match = publishedOthers.find((a) => a.slug === slug);
    addCandidate(match);
  }

  // Priority 2 — Same primary category (using stable category ID)
  if (result.length < limit) {
    const articleCatId = normalizeCategoryId(article.category);
    const sameCategoryCandidates = publishedOthers
      .filter(
        (a) =>
          !seen.has(a.slug) && normalizeCategoryId(a.category) === articleCatId,
      )
      .slice()
      .sort(sortByNewestPublished);

    for (const candidate of sameCategoryCandidates) {
      if (result.length >= limit) break;
      addCandidate(candidate);
    }
  }

  // Priority 3 — Optional related category IDs
  if (
    result.length < limit &&
    article.relatedCategories &&
    article.relatedCategories.length > 0
  ) {
    const relatedCatIds = new Set(
      article.relatedCategories.map(normalizeCategoryId),
    );
    const crossCategoryCandidates = publishedOthers
      .filter(
        (a) =>
          !seen.has(a.slug) &&
          relatedCatIds.has(normalizeCategoryId(a.category)),
      )
      .slice()
      .sort(sortByNewestPublished);

    for (const candidate of crossCategoryCandidates) {
      if (result.length >= limit) break;
      addCandidate(candidate);
    }
  }

  return result;
}

/** Returns published posts for a viewer id (used by ViewerGuidesSection). */
export function getPostsByViewerId(
  viewerId: string,
  allPublished: readonly BlogArticleSummary[],
): BlogArticleSummary[] {
  const lower = viewerId.toLowerCase();
  return allPublished.filter(
    (a) =>
      a.status === "published" &&
      a.viewerIds.some((id) => id.toLowerCase() === lower),
  );
}

/** Returns published posts for a category string or ID (case-insensitive). */
export function getPostsByCategory(
  category: string,
  allPublished: readonly BlogArticleSummary[],
): BlogArticleSummary[] {
  const targetId = normalizeCategoryId(category);
  return allPublished.filter(
    (a) =>
      a.status === "published" && normalizeCategoryId(a.category) === targetId,
  );
}

/**
 * Returns up to `limit` relevant published guides for a viewer category page,
 * matching category ID or referenced viewerIds.
 */
export function getGuidesForCategoryPage(
  categoryLabel: string,
  viewerIds: readonly string[],
  allPublished: readonly BlogArticleSummary[],
  limit = 4,
): BlogArticleSummary[] {
  const result: BlogArticleSummary[] = [];
  const seen = new Set<string>();
  const targetId = normalizeCategoryId(categoryLabel);

  // First: posts whose category matches the category ID.
  for (const a of allPublished) {
    if (result.length >= limit) break;
    if (a.status !== "published") continue;
    if (seen.has(a.slug)) continue;
    if (normalizeCategoryId(a.category) === targetId) {
      result.push(a);
      seen.add(a.slug);
    }
  }

  // Then: posts referencing any of the viewer ids on the category page.
  for (const a of allPublished) {
    if (result.length >= limit) break;
    if (a.status !== "published") continue;
    if (seen.has(a.slug)) continue;
    if (a.viewerIds.some((id) => viewerIds.includes(id))) {
      result.push(a);
      seen.add(a.slug);
    }
  }

  return result;
}

export interface CategoryHubLink {
  name: string;
  href: string;
}

/**
 * Resolves the canonical category hub URL and display name for an article or viewer.
 * Uses stable category IDs and primary viewer mappings.
 */
export function resolveCategoryHub(
  category: string,
  viewerId?: string,
): CategoryHubLink {
  const vid = viewerId ? viewerId.toLowerCase().trim() : "";

  // 1. Viewer-specific category hub resolutions
  if (vid) {
    if (["msg", "eml", "mbox"].includes(vid)) {
      return { name: "Email File Viewers", href: "/email-file-viewers" };
    }
    if (["vcf"].includes(vid)) {
      return { name: "Contact File Viewers", href: "/contact-file-viewers" };
    }
    if (["sqlite", "dbf", "mdb"].includes(vid)) {
      return { name: "Database File Viewers", href: "/database-file-viewers" };
    }
    if (["csv", "jsonl", "parquet"].includes(vid)) {
      return { name: "Data File Viewers", href: "/data-file-viewers" };
    }
    if (["ipynb", "har"].includes(vid)) {
      return {
        name: "Developer & Diagnostics",
        href: "/developer-file-viewers",
      };
    }
    if (["qbo", "ofx", "qfx", "qif"].includes(vid)) {
      return { name: "Finance File Viewers", href: "/finance-file-viewers" };
    }
    if (["heic", "cbr", "cr2", "dng", "psd", "psb", "fits"].includes(vid)) {
      return { name: "Image File Viewers", href: "/image-file-viewers" };
    }
    if (["xps"].includes(vid)) {
      return { name: "Document File Viewers", href: "/document-file-viewers" };
    }
    if (["gpx", "kml", "kmz", "geojson", "fit"].includes(vid)) {
      return {
        name: "Map & GPS File Viewers",
        href: "/map-and-gps-file-viewers",
      };
    }
  }

  // 2. Normalized category-based resolutions
  const catId = normalizeCategoryId(category);
  switch (catId) {
    case "email-files":
      return { name: "Email File Viewers", href: "/email-file-viewers" };
    case "contact-files":
      return { name: "Contact File Viewers", href: "/contact-file-viewers" };
    case "database-files":
      return { name: "Database File Viewers", href: "/database-file-viewers" };
    case "document-files":
      return { name: "Document File Viewers", href: "/document-file-viewers" };
    case "maps-gps":
      return {
        name: "Map & GPS File Viewers",
        href: "/map-and-gps-file-viewers",
      };
    case "finance-files":
      return { name: "Finance File Viewers", href: "/finance-file-viewers" };
    case "image-files":
      return { name: "Image File Viewers", href: "/image-file-viewers" };
    case "developer-diagnostics":
      return {
        name: "Developer & Diagnostics",
        href: "/developer-file-viewers",
      };
    case "data-databases":
    default:
      return { name: "Data File Viewers", href: "/data-file-viewers" };
  }
}
