import { NextResponse } from "next/server";
import { existsSync } from "node:fs";
import path from "node:path";
import { getAdminContext, forbidden } from "@/lib/admin/auth";
import { getAllViewers } from "@/config/viewerRegistry";
import {
  getAllArticleSummaries,
  getPublishedPosts,
} from "@/lib/blog/blogLoader";

export const dynamic = "force-dynamic";

/**
 * GET /api/admin/content
 *
 * A health check over the content that already exists, rather than a CMS.
 * Everything here is derived from the viewer registry and the blog loader,
 * which are the sources of truth — so this reports reality instead of a
 * second copy of it that could drift.
 *
 * What it is actually for: catching the things that are invisible until a
 * visitor hits them. A viewer marked live whose sample file 404s, an article
 * with no description, a viewer with no guide written for it.
 */

/** Sample files live in public/, so their presence is checkable on disk. */
function sampleExists(url: string | undefined): boolean | null {
  if (!url) return null;
  if (!url.startsWith("/")) return null;
  try {
    return existsSync(path.join(process.cwd(), "public", url.slice(1)));
  } catch {
    return null;
  }
}

export async function GET() {
  const context = await getAdminContext();
  if (!context) return forbidden();

  const viewers = getAllViewers();
  const published = getPublishedPosts();
  const allArticles = getAllArticleSummaries();

  // Which viewers have at least one guide written about them.
  const viewerIdsWithGuides = new Set(
    published.flatMap((post) => post.viewerIds ?? []),
  );

  const viewerRows = viewers.map((viewer) => {
    const sample = sampleExists(viewer.sampleFile?.url);
    return {
      id: viewer.id,
      name: viewer.name,
      slug: viewer.slug,
      status: viewer.status,
      category: viewer.categoryKey,
      extensions: viewer.extensions,
      indexable: viewer.indexable !== false,
      hasDescription: Boolean(viewer.description),
      hasSample: Boolean(viewer.sampleFile),
      // null when there is no sample to check, false when the file is gone.
      sampleFilePresent: sample,
      hasGuide: viewerIdsWithGuides.has(viewer.id),
      maxSizeMb: viewer.limits?.maxSizeBytes
        ? Math.round(viewer.limits.maxSizeBytes / 1048576)
        : null,
    };
  });

  const blogRows = allArticles.map((article) => ({
    slug: article.slug,
    title: article.title,
    published: published.some((p) => p.slug === article.slug),
    category: article.category ?? null,
    hasDescription: Boolean(article.description),
    viewerIds: article.viewerIds ?? [],
    // An article that links to no viewer is a dead end for the reader and
    // for us: it cannot convert.
    linksToViewer: (article.viewerIds ?? []).length > 0,
    datePublished: article.datePublished ?? null,
    dateModified: article.dateModified ?? null,
  }));

  /*
   * The problems worth acting on, pulled out so nobody has to read two
   * tables to find them.
   */
  const problems: Array<{ severity: string; item: string; issue: string }> = [];

  for (const row of viewerRows) {
    if (row.status === "live" && row.sampleFilePresent === false) {
      problems.push({
        severity: "high",
        item: row.name,
        issue: "Sample file is referenced but missing from public/.",
      });
    }
    if (row.status === "live" && !row.hasDescription) {
      problems.push({
        severity: "medium",
        item: row.name,
        issue: "No registry description, so metadata falls back to page copy.",
      });
    }
    if (row.status === "live" && !row.hasGuide) {
      problems.push({
        severity: "low",
        item: row.name,
        issue: "No blog guide written for this viewer yet.",
      });
    }
  }

  for (const row of blogRows) {
    if (row.published && !row.hasDescription) {
      problems.push({
        severity: "medium",
        item: row.slug,
        issue: "Published article has no description for search results.",
      });
    }
    if (row.published && !row.linksToViewer) {
      problems.push({
        severity: "low",
        item: row.slug,
        issue: "Published article links to no viewer, so it cannot convert.",
      });
    }
  }

  return NextResponse.json({
    summary: {
      viewersLive: viewerRows.filter((v) => v.status === "live").length,
      viewersSoon: viewerRows.filter((v) => v.status === "soon").length,
      viewersHidden: viewerRows.filter((v) => v.status === "hidden").length,
      viewersWithoutGuide: viewerRows.filter(
        (v) => v.status === "live" && !v.hasGuide,
      ).length,
      articlesPublished: blogRows.filter((b) => b.published).length,
      articlesDraft: blogRows.filter((b) => !b.published).length,
      problems: problems.length,
    },
    problems: problems.sort((a, b) => {
      const order = { high: 0, medium: 1, low: 2 } as Record<string, number>;
      return (order[a.severity] ?? 9) - (order[b.severity] ?? 9);
    }),
    viewers: viewerRows,
    blog: blogRows,
  });
}
