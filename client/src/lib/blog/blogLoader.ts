/**
 * Blog loader: reads MDX files from `content/blog/`, parses frontmatter with
 * gray-matter, and returns typed articles. Server/build-time only — never
 * import from a client component.
 */

import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";

import type { BlogArticle, BlogArticleSummary } from "./blogTypes";
import { toSummary } from "./blogHelpers";

/** Absolute path to the blog content directory (project root / content/blog). */
const BLOG_CONTENT_DIR = path.join(process.cwd(), "content", "blog");

/** Cache of all loaded articles (frontmatter + body). */
let articleCache: BlogArticle[] | null = null;

/** Reads and parses every .mdx file in the blog content directory. */
export function loadAllArticles(): BlogArticle[] {
  if (process.env.NODE_ENV === "production" && articleCache) return articleCache;

  const articles: BlogArticle[] = [];

  if (!fs.existsSync(BLOG_CONTENT_DIR)) {
    if (process.env.NODE_ENV === "production") {
      articleCache = articles;
    }
    return articles;
  }

  const files = fs.readdirSync(BLOG_CONTENT_DIR);
  for (const file of files) {
    if (!file.endsWith(".mdx")) continue;
    const filePath = path.join(BLOG_CONTENT_DIR, file);
    const raw = fs.readFileSync(filePath, "utf-8");
    const parsed = matter(raw);
    articles.push({
      // gray-matter returns a plain object; cast through unknown for safety.
      frontmatter: parsed.data as unknown as BlogArticle["frontmatter"],
      content: parsed.content,
      filePath,
    });
  }

  if (process.env.NODE_ENV === "production") {
    articleCache = articles;
  }
  return articles;
}

/** Returns summaries for every loaded article (including drafts). */
export function getAllArticleSummaries(): BlogArticleSummary[] {
  return loadAllArticles().map(toSummary);
}

/** Returns only published article summaries, newest first by datePublished. */
export function getPublishedPosts(): BlogArticleSummary[] {
  return getAllArticleSummaries()
    .filter((a) => a.status === "published")
    .sort((a, b) => b.datePublished.localeCompare(a.datePublished));
}

/** Returns a single published article by slug, or null. */
export function getPublishedPostBySlug(
  slug: string,
): BlogArticleSummary | null {
  return getPublishedPosts().find((a) => a.slug === slug) ?? null;
}

/** Returns the full article (with body) for a slug, or null. Only published. */
export function getArticleContent(slug: string): BlogArticle | null {
  const article = loadAllArticles().find((a) => a.frontmatter.slug === slug);
  if (!article) return null;
  if (article.frontmatter.status !== "published") return null;
  return article;
}

/** Returns published posts in a given category (case-insensitive). */
export function getPostsByCategory(category: string): BlogArticleSummary[] {
  const lower = category.toLowerCase();
  return getPublishedPosts().filter((a) => a.category.toLowerCase() === lower);
}

/** Returns published posts that reference a given viewer id. */
export function getPostsByViewerId(viewerId: string): BlogArticleSummary[] {
  const lower = viewerId.toLowerCase();
  return getPublishedPosts().filter((a) =>
    a.viewerIds.some((id) => id.toLowerCase() === lower),
  );
}

/** Returns up to `limit` featured published posts. */
export function getFeaturedPosts(limit = 3): BlogArticleSummary[] {
  return getPublishedPosts()
    .filter((a) => a.featured)
    .slice(0, limit);
}

/** Returns the newest published posts (for homepage / latest section). */
export function getLatestPosts(limit = 3): BlogArticleSummary[] {
  return getPublishedPosts().slice(0, limit);
}

/** Clears the in-memory cache (test helper). */
export function clearArticleCache(): void {
  articleCache = null;
}
