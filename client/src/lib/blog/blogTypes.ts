/**
 * Strongly-typed model for FileViewerHub blog articles.
 *
 * The frontmatter shape is the single source of truth for article metadata.
 * Validation lives in `blogValidation.ts`; loading in `blogLoader.ts`.
 */

export type BlogArticleType =
  | "how-to"
  | "troubleshooting"
  | "conversion"
  | "what-is"
  | "comparison";

export type BlogArticleStatus = "draft" | "review" | "published" | "updating";

/** A single external source referenced by an article. */
export interface BlogSource {
  readonly title: string;
  readonly url: string;
}

/** A single FAQ entry rendered with FAQPage structured data. */
export interface BlogFaq {
  readonly question: string;
  readonly answer: string;
}

/** Cover image metadata stored in frontmatter. */
export interface BlogCoverImage {
  readonly alt: string;
}

/**
 * The canonical frontmatter contract for every blog MDX file.
 * Required fields must be present on every article; optional fields are
 * omitted when not relevant.
 */
export interface BlogFrontmatter {
  readonly title: string;
  readonly seoTitle?: string;
  readonly description: string;
  readonly seoDescription?: string;
  readonly slug: string;

  readonly status: BlogArticleStatus;
  readonly articleType: BlogArticleType;
  readonly category: string;

  readonly primaryKeyword: string;
  readonly secondaryKeywords?: readonly string[];

  readonly viewerIds: readonly string[];
  readonly relatedPostSlugs?: readonly string[];
  readonly relatedPosts?: readonly string[];
  readonly relatedCategories?: readonly string[];

  readonly datePublished: string;
  readonly dateModified: string;

  readonly coverImage?: BlogCoverImage;
  /** @deprecated use coverImage.alt and dynamically generated URLs instead. */
  readonly ogImage?: string;
  
  readonly testedOn?: readonly string[];

  readonly featured?: boolean;

  /** When true, displays "Technical review by Muhammad Israr". */
  readonly technicalReview?: boolean;

  readonly sources?: readonly BlogSource[];
  readonly faq?: readonly BlogFaq[];
}

/**
 * A loaded article: frontmatter plus the raw MDX body and the file path
 * (used for error messages and debugging).
 */
export interface BlogArticle {
  readonly frontmatter: BlogFrontmatter;
  readonly content: string;
  /** Absolute path to the source .mdx file (for error reporting). */
  readonly filePath: string;
}

/**
 * A lightweight article summary used by the blog index, search, filters,
 * related posts and viewer/category integrations. Never contains the body.
 */
export interface BlogArticleSummary {
  readonly slug: string;
  readonly title: string;
  readonly seoTitle?: string;
  readonly description: string;
  readonly seoDescription?: string;
  readonly status: BlogArticleStatus;
  readonly articleType: BlogArticleType;
  readonly category: string;
  readonly primaryKeyword: string;
  readonly secondaryKeywords: readonly string[];
  readonly viewerIds: readonly string[];
  readonly relatedPostSlugs: readonly string[];
  readonly relatedPosts?: readonly string[];
  readonly relatedCategories?: readonly string[];
  readonly datePublished: string;
  readonly dateModified: string;
  readonly coverImage?: BlogCoverImage;
  /** @deprecated */
  readonly ogImage?: string;
  readonly testedOn: readonly string[];
  readonly featured: boolean;
  readonly technicalReview: boolean;
  readonly sources: readonly BlogSource[];
  readonly faq: readonly BlogFaq[];
}

/** Topic filter shown on /blog. Maps to article `category` values. */
export interface BlogTopicFilter {
  readonly id: string;
  readonly label: string;
  /** Category strings that map to this filter (case-insensitive). */
  readonly matches: readonly string[];
}

/** Result of validating the full article set. */
export interface BlogValidationResult {
  readonly valid: boolean;
  readonly errors: readonly string[];
  readonly warnings: readonly string[];
}
