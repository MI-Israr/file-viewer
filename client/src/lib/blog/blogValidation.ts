/**
 * Blog validation: enforces the frontmatter contract and cross-article
 * integrity. Runs at build/dev time via `validateBlog()` and is exercised
 * by the blog test suite. Failures throw in development builds.
 */

import { universalViewerRegistry } from "@/config/viewerRegistry";

import { getAllArticleSummaries, loadAllArticles } from "./blogLoader";
import { isIsoDate, isUrlSafeSlug } from "./blogHelpers";
import { viewerMatchesId } from "./blogViewerResolver";
import type {
  BlogArticle,
  BlogArticleStatus,
  BlogArticleType,
  BlogFrontmatter,
  BlogValidationResult,
} from "./blogTypes";

const ARTICLE_TYPES: readonly BlogArticleType[] = [
  "how-to",
  "troubleshooting",
  "conversion",
  "comparison",
  // Explainers ("What is a CR2 file?"). Added when the first seven of these
  // shipped and failed validation: the content was right, the list was stale.
  "what-is",
];

const ARTICLE_STATUSES: readonly BlogArticleStatus[] = [
  "draft",
  "review",
  "published",
  "updating",
];

const MAX_TITLE_LENGTH = 120;
const MAX_DESCRIPTION_LENGTH = 320;

/** Returns the set of live viewer IDs (iconKey-based, e.g. "msg"). */
export function getLiveViewerIds(): Set<string> {
  return new Set(
    universalViewerRegistry
      .filter((v) => v.status === "live")
      .map((v) => v.iconKey),
  );
}

/** Returns the set of live viewer routes (with leading slash), e.g. /msg-viewer. */
export function getLiveViewerRoutes(): Set<string> {
  return new Set(
    universalViewerRegistry
      .filter((v) => v.status === "live")
      .map((v) => v.slug),
  );
}

/** True when a viewerId resolves to a live viewer in the registry. */
export function isLiveViewerId(viewerId: string): boolean {
  return universalViewerRegistry.some(
    (v) => v.status === "live" && viewerMatchesId(viewerId, v.slug, v.iconKey),
  );
}

function validateFrontmatter(
  article: BlogArticle,
  errors: string[],
  warnings: string[],
): void {
  const f = article.frontmatter as Partial<BlogFrontmatter>;
  const file = article.filePath;

  const require = <K extends keyof BlogFrontmatter>(
    key: K,
  ): BlogFrontmatter[K] => {
    const value = f[key];
    if (value === undefined || value === null) {
      errors.push(
        `${file}: missing required frontmatter field "${String(key)}".`,
      );
    }
    return value as BlogFrontmatter[K];
  };

  const title = require("title");
  const description = require("description");
  const slug = require("slug");
  const status = require("status");
  const articleType = require("articleType");
  const category = require("category");
  const primaryKeyword = require("primaryKeyword");
  const viewerIds = require("viewerIds");
  const datePublished = require("datePublished");
  const dateModified = require("dateModified");

  if (typeof title !== "string" || title.trim().length === 0) {
    errors.push(`${file}: "title" must be a non-empty string.`);
  } else if (title.length > MAX_TITLE_LENGTH) {
    warnings.push(
      `${file}: "title" is ${title.length} chars (recommended max ${MAX_TITLE_LENGTH}).`,
    );
  }

  if (f.seoTitle !== undefined) {
    if (typeof f.seoTitle !== "string" || f.seoTitle.trim().length === 0) {
      errors.push(`${file}: "seoTitle" must be a non-empty string if provided.`);
    } else if (f.seoTitle.length > 65) {
      warnings.push(
        `${file}: "seoTitle" is ${f.seoTitle.length} chars (recommended max 65 for SEO).`,
      );
    }
  }

  if (f.seoDescription !== undefined) {
    if (typeof f.seoDescription !== "string" || f.seoDescription.trim().length === 0) {
      errors.push(`${file}: "seoDescription" must be a non-empty string if provided.`);
    } else if (f.seoDescription.length > 155) {
      warnings.push(
        `${file}: "seoDescription" is ${f.seoDescription.length} chars (recommended max 155 for SEO).`,
      );
    }
  }

  if (typeof description !== "string" || description.trim().length === 0) {
    errors.push(`${file}: "description" must be a non-empty string.`);
  } else if (description.length > MAX_DESCRIPTION_LENGTH) {
    warnings.push(
      `${file}: "description" is ${description.length} chars (recommended max ${MAX_DESCRIPTION_LENGTH}).`,
    );
  }

  if (typeof slug !== "string" || !isUrlSafeSlug(slug)) {
    errors.push(
      `${file}: "slug" must be lowercase URL-safe text (a-z, 0-9, dashes). Got "${String(slug)}".`,
    );
  }

  if (!ARTICLE_STATUSES.includes(status as BlogArticleStatus)) {
    errors.push(
      `${file}: "status" must be one of ${ARTICLE_STATUSES.join(", ")}. Got "${String(status)}".`,
    );
  }

  if (!ARTICLE_TYPES.includes(articleType as BlogArticleType)) {
    errors.push(
      `${file}: "articleType" must be one of ${ARTICLE_TYPES.join(", ")}. Got "${String(articleType)}".`,
    );
  }

  if (typeof category !== "string" || category.trim().length === 0) {
    errors.push(`${file}: "category" must be a non-empty string.`);
  }

  if (
    typeof primaryKeyword !== "string" ||
    primaryKeyword.trim().length === 0
  ) {
    errors.push(`${file}: "primaryKeyword" must be a non-empty string.`);
  }

  /*
   * Empty is allowed: some guides are about formats with no viewer yet
   * (.gguf, .thm, .aae, .pak). The page handles that — resolvePrimaryViewer
   * returns null and the CTA falls back to "Browse All Viewers" — and forcing
   * an id would send a reader to a viewer that cannot open their file.
   * Every id that IS listed must still be a live viewer, which is the check
   * that actually catches typos.
   */
  if (
    !Array.isArray(viewerIds) ||
    viewerIds.some((id) => typeof id !== "string")
  ) {
    errors.push(`${file}: "viewerIds" must be an array of strings.`);
  } else {
    for (const id of viewerIds) {
      if (!isLiveViewerId(id)) {
        errors.push(
          `${file}: viewerId "${id}" is not a live viewer in the universal viewer registry.`,
        );
      }
    }
  }

  if (typeof datePublished !== "string" || !isIsoDate(datePublished)) {
    errors.push(
      `${file}: "datePublished" must be a valid ISO date (YYYY-MM-DD).`,
    );
  }

  if (typeof dateModified !== "string" || !isIsoDate(dateModified)) {
    errors.push(
      `${file}: "dateModified" must be a valid ISO date (YYYY-MM-DD).`,
    );
  }

  if (
    isIsoDate(datePublished as string) &&
    isIsoDate(dateModified as string) &&
    (dateModified as string) < (datePublished as string)
  ) {
    errors.push(
      `${file}: "dateModified" (${dateModified}) is earlier than "datePublished" (${datePublished}).`,
    );
  }

  if (f.ogImage !== undefined) {
    if (typeof f.ogImage !== "string" || f.ogImage.trim().length === 0) {
      errors.push(`${file}: "ogImage" must be a non-empty string path if provided.`);
    } else if (!f.ogImage.startsWith("/")) {
      errors.push(
        `${file}: "ogImage" must be an absolute path starting with "/" (got "${f.ogImage}").`,
      );
    }
  }

  // Optional fields
  if (f.secondaryKeywords !== undefined) {
    if (
      !Array.isArray(f.secondaryKeywords) ||
      f.secondaryKeywords.some((k) => typeof k !== "string")
    ) {
      errors.push(`${file}: "secondaryKeywords" must be an array of strings.`);
    }
  }

  if (f.relatedPostSlugs !== undefined) {
    if (
      !Array.isArray(f.relatedPostSlugs) ||
      f.relatedPostSlugs.some((s) => typeof s !== "string")
    ) {
      errors.push(`${file}: "relatedPostSlugs" must be an array of strings.`);
    }
  }

  if (f.testedOn !== undefined) {
    if (
      !Array.isArray(f.testedOn) ||
      f.testedOn.some((t) => typeof t !== "string")
    ) {
      errors.push(`${file}: "testedOn" must be an array of strings.`);
    }
  }

  if (f.featured !== undefined && typeof f.featured !== "boolean") {
    errors.push(`${file}: "featured" must be a boolean.`);
  }

  if (
    f.technicalReview !== undefined &&
    typeof f.technicalReview !== "boolean"
  ) {
    errors.push(`${file}: "technicalReview" must be a boolean.`);
  }

  if (f.sources !== undefined) {
    if (!Array.isArray(f.sources)) {
      errors.push(`${file}: "sources" must be an array.`);
    } else {
      f.sources.forEach((s, i) => {
        if (
          typeof s !== "object" ||
          s === null ||
          typeof s.title !== "string" ||
          typeof s.url !== "string" ||
          !/^https?:\/\//.test(s.url)
        ) {
          errors.push(
            `${file}: sources[${i}] must have a title and a valid url.`,
          );
        }
      });
    }
  }

  if (f.faq !== undefined) {
    if (!Array.isArray(f.faq)) {
      errors.push(`${file}: "faq" must be an array.`);
    } else if (f.faq.length > 7) {
      warnings.push(
        `${file}: faq has ${f.faq.length} entries (recommended max 7).`,
      );
    } else {
      f.faq.forEach((q, i) => {
        if (
          typeof q !== "object" ||
          q === null ||
          typeof q.question !== "string" ||
          typeof q.answer !== "string"
        ) {
          errors.push(
            `${file}: faq[${i}] must have a question and an answer string.`,
          );
        }
      });
    }
  }
}

/** Prohibited editorial, draft, testing, verification, and screenshot patterns. */
export const FORBIDDEN_CONTENT_PATTERNS: readonly {
  pattern: RegExp;
  label: string;
}[] = [
  {
    pattern: /\bBefore publishing\b/i,
    label: "Editorial note ('Before publishing')",
  },
  {
    pattern: /\[VERIFY\b/i,
    label: "Unverified fact marker ('[VERIFY]')",
  },
  {
    pattern: /\bVERIFY\s*:/i,
    label: "Verification instruction ('VERIFY:')",
  },
  {
    pattern: /\bTODO\b/i,
    label: "TODO marker",
  },
  {
    pattern: /\bFIXME\b/i,
    label: "FIXME marker",
  },
  {
    pattern: /\bscreenshot placeholder\b/i,
    label: "Screenshot placeholder",
  },
  {
    pattern: /\b(replace|add|insert|capture)\s+screenshot\b/i,
    label: "Screenshot instruction",
  },
  {
    pattern: /\b(editor|editorial|writer|developer|internal)\s+note\b/i,
    label: "Internal note",
  },
  {
    pattern: /\{\/\*\s*SCREENSHOT/i,
    label: "JSX screenshot comment",
  },
  {
    pattern: /\btest this guide\b/i,
    label: "Testing instruction ('test this guide')",
  },
];

/** Scans article body content for accidental editorial/publishing markers. */
export function validateArticleContent(
  article: BlogArticle,
  errors: string[],
): void {
  const file = article.filePath;
  const content = article.content;
  if (!content) return;

  for (const { pattern, label } of FORBIDDEN_CONTENT_PATTERNS) {
    if (pattern.test(content)) {
      errors.push(
        `${file}: contains internal editorial marker: ${label}. Prohibited in public articles.`,
      );
    }
  }
}

/**
 * Validates the full article set: frontmatter, body content, slug uniqueness,
 * related-post references and self-references. Returns a structured result.
 */
export function validateBlog(): BlogValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  const articles = loadAllArticles();
  if (articles.length === 0) {
    return { valid: true, errors: [], warnings: [] };
  }

  const seenSlugs = new Map<string, string>();

  for (const article of articles) {
    validateFrontmatter(article, errors, warnings);
    validateArticleContent(article, errors);

    const slug = article.frontmatter.slug;
    if (slug) {
      const existing = seenSlugs.get(slug);
      if (existing) {
        errors.push(
          `Duplicate slug "${slug}" in ${article.filePath} (also in ${existing}).`,
        );
      } else {
        seenSlugs.set(slug, article.filePath);
      }
    }
  }

  // Cross-article: relatedPostSlugs must exist and not self-reference.
  const publishedSlugs = new Set(
    getAllArticleSummaries()
      .filter((a) => a.status === "published")
      .map((a) => a.slug),
  );
  for (const article of articles) {
    const related = article.frontmatter.relatedPosts ?? article.frontmatter.relatedPostSlugs;
    if (!related) continue;
    for (const relSlug of related) {
      if (relSlug === article.frontmatter.slug) {
        errors.push(
          `${article.filePath}: relatedPosts references itself ("${relSlug}").`,
        );
      } else if (!publishedSlugs.has(relSlug)) {
        warnings.push(
          `${article.filePath}: relatedPostSlugs references unknown or unpublished slug "${relSlug}".`,
        );
      }
    }
  }

  return { valid: errors.length === 0, errors, warnings };
}

/** Throws when validation fails. Intended for dev/build guards. */
export function assertBlogValid(): void {
  const result = validateBlog();
  if (!result.valid) {
    const message = [
      "Blog validation failed:",
      ...result.errors.map((e) => `  - ${e}`),
      ...(result.warnings.length
        ? ["Warnings:", ...result.warnings.map((w) => `  - ${w}`)]
        : []),
    ].join("\n");
    throw new Error(message);
  }
}
