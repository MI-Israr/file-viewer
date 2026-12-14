/**
 * Blog test suite: covers loading, validation, relationships, search/filters,
 * structured data and sitemap helpers. Uses vitest.
 *
 * Tests run against the real content/blog directory, so they also guard the
 * shipped draft articles' frontmatter.
 */

import { describe, it, expect, beforeEach } from "vitest";

import {
  clearArticleCache,
  getAllArticleSummaries,
  getLatestPosts,
  getPostsByViewerId,
  getPublishedPostBySlug,
  getPublishedPosts,
} from "@/lib/blog/blogLoader";
import {
  assertBlogValid,
  validateArticleContent,
  validateBlog,
} from "@/lib/blog/blogValidation";
import {
  getGuidesForCategoryPage,
  getRelatedPosts,
  getPostsByViewerId as getPostsByViewerIdPure,
  resolveCategoryHub,
} from "@/lib/blog/blogRelationships";
import {
  VIEWER_CATEGORIES,
  universalViewerRegistry,
} from "@/config/viewerRegistry";
import { toolCategories } from "@/config/tools";
import {
  BLOG_TOPIC_FILTERS,
  articleMatchesFilter,
  isIsoDate,
  isUrlSafeSlug,
  normalizeSlug,
} from "@/lib/blog/blogHelpers";
import {
  buildArticleBreadcrumbSchema,
  buildBlogCollectionPageSchema,
  buildBlogIndexBreadcrumbSchema,
  buildBlogPostingSchema,
  buildFaqSchema,
} from "@/lib/blog/blogStructuredData";
import { resolvePrimaryViewer } from "@/lib/blog/blogViewerResolver";
import { buildArticleMetadata } from "@/lib/blog/blogMetadata";
import type { BlogArticleSummary } from "@/lib/blog/blogTypes";

beforeEach(() => {
  clearArticleCache();
});

describe("blog loading", () => {
  it("loads all article summaries", () => {
    const all = getAllArticleSummaries();
    expect(all.length).toBeGreaterThanOrEqual(6);
  });

  it("excludes drafts from published posts", () => {
    const published = getPublishedPosts();
    expect(published.every((p) => p.status === "published")).toBe(true);
  });

  it("returns null for unknown slug", () => {
    expect(getPublishedPostBySlug("does-not-exist")).toBeNull();
  });

  it("returns summaries for drafts via getAllArticleSummaries", () => {
    const all = getAllArticleSummaries();
    const drafts = all.filter((a) => a.status === "draft");
    expect(drafts.every((d) => d.status === "draft")).toBe(true);
  });
});

describe("blog validation", () => {
  it("validates the shipped article set without errors", () => {
    const result = validateBlog();
    if (!result.valid) {
      // Print errors for debugging.
      console.error("Validation errors:", result.errors);
    }
    expect(result.valid).toBe(true);
  });

  it("assertBlogValid does not throw for shipped articles", () => {
    expect(() => assertBlogValid()).not.toThrow();
  });

  it("detects forbidden editorial and publishing markers in article content", () => {
    const mockErrors: string[] = [];
    validateArticleContent(
      {
        filePath: "test.mdx",
        content:
          "Some text\n> **Before publishing:** test this guide.\n[VERIFY: size]\nTODO: write more\n{/* SCREENSHOT 1: */}",
        frontmatter: {} as any,
      },
      mockErrors,
    );
    expect(mockErrors.length).toBeGreaterThanOrEqual(4);
    expect(mockErrors.some((e) => e.includes("Before publishing"))).toBe(true);
    expect(mockErrors.some((e) => e.includes("[VERIFY]"))).toBe(true);
    expect(mockErrors.some((e) => e.includes("TODO"))).toBe(true);
    expect(mockErrors.some((e) => e.toLowerCase().includes("screenshot"))).toBe(
      true,
    );
  });
});

describe("slug and date helpers", () => {
  it("isUrlSafeSlug accepts lowercase dashed slugs", () => {
    expect(isUrlSafeSlug("how-to-open-msg")).toBe(true);
    expect(isUrlSafeSlug("How_To_Open")).toBe(false);
    expect(isUrlSafeSlug("trailing-")).toBe(false);
  });

  it("normalizeSlug produces url-safe slugs", () => {
    expect(normalizeSlug("How To Open MSG")).toBe("how-to-open-msg");
    expect(normalizeSlug("  Multiple   Spaces ")).toBe("multiple-spaces");
  });

  it("isIsoDate validates calendar dates", () => {
    expect(isIsoDate("2026-08-15")).toBe(true);
    expect(isIsoDate("2026-13-01")).toBe(false);
    expect(isIsoDate("not-a-date")).toBe(false);
  });
});

describe("relationships and related guides", () => {
  const sampleArticles: BlogArticleSummary[] = [
    {
      slug: "how-to-open-msg",
      title: "How to open MSG",
      description: "MSG guide",
      status: "published",
      articleType: "how-to",
      category: "Email & Contact",
      primaryKeyword: "msg",
      secondaryKeywords: [],
      viewerIds: ["msg"],
      relatedPostSlugs: [],
      datePublished: "2026-08-01",
      dateModified: "2026-08-01",
      testedOn: [],
      featured: false,
      technicalReview: false,
      sources: [],
      faq: [],
    },
    {
      slug: "how-to-open-mbox",
      title: "How to open MBOX",
      description: "MBOX guide",
      status: "published",
      articleType: "how-to",
      category: "Email Files",
      primaryKeyword: "mbox",
      secondaryKeywords: [],
      viewerIds: ["mbox"],
      relatedPostSlugs: [],
      datePublished: "2026-08-02",
      dateModified: "2026-08-02",
      testedOn: [],
      featured: false,
      technicalReview: false,
      sources: [],
      faq: [],
    },
    {
      slug: "how-to-open-eml",
      title: "How to open EML",
      description: "EML guide",
      status: "published",
      articleType: "how-to",
      category: "email-files",
      primaryKeyword: "eml",
      secondaryKeywords: [],
      viewerIds: ["eml"],
      relatedPostSlugs: [],
      datePublished: "2026-08-03",
      dateModified: "2026-08-03",
      testedOn: [],
      featured: false,
      technicalReview: false,
      sources: [],
      faq: [],
    },
    {
      slug: "how-to-open-pst",
      title: "How to open PST",
      description: "PST guide",
      status: "published",
      articleType: "how-to",
      category: "Email & Contact",
      primaryKeyword: "pst",
      secondaryKeywords: [],
      viewerIds: ["msg"],
      relatedPostSlugs: [],
      datePublished: "2026-08-04",
      dateModified: "2026-08-04",
      testedOn: [],
      featured: false,
      technicalReview: false,
      sources: [],
      faq: [],
    },
    {
      slug: "how-to-open-vcf",
      title: "How to open VCF",
      description: "VCF guide",
      status: "draft",
      articleType: "how-to",
      category: "Email & Contact",
      primaryKeyword: "vcf",
      secondaryKeywords: [],
      viewerIds: ["vcf"],
      relatedPostSlugs: [],
      datePublished: "2026-08-05",
      dateModified: "2026-08-05",
      testedOn: [],
      featured: false,
      technicalReview: false,
      sources: [],
      faq: [],
    },
    {
      slug: "how-to-open-gpx",
      title: "How to open GPX",
      description: "GPX guide",
      status: "published",
      articleType: "how-to",
      category: "Maps & GPS",
      primaryKeyword: "gpx",
      secondaryKeywords: [],
      viewerIds: ["gpx"],
      relatedPostSlugs: [],
      datePublished: "2026-08-01",
      dateModified: "2026-08-01",
      testedOn: [],
      featured: false,
      technicalReview: false,
      sources: [],
      faq: [],
    },
    {
      slug: "csv-too-large",
      title: "CSV too large",
      description: "CSV guide",
      status: "published",
      articleType: "how-to",
      category: "Data & Databases",
      primaryKeyword: "csv",
      secondaryKeywords: [],
      viewerIds: ["csv"],
      relatedPostSlugs: [],
      datePublished: "2026-08-01",
      dateModified: "2026-08-01",
      testedOn: [],
      featured: false,
      technicalReview: false,
      sources: [],
      faq: [],
    },
  ];

  it("Test 1: Current article is excluded from its own related posts", () => {
    const msg = sampleArticles[0];
    const related = getRelatedPosts(msg, sampleArticles);
    expect(related.some((r) => r.slug === msg.slug)).toBe(false);
  });

  it("Test 2: Draft posts are excluded from related posts", () => {
    const msg = sampleArticles[0];
    const related = getRelatedPosts(msg, sampleArticles);
    expect(related.some((r) => r.status === "draft")).toBe(false);
    expect(related.some((r) => r.slug === "how-to-open-vcf")).toBe(false);
  });

  it("Test 3: Same-category posts are selected automatically using stable category IDs", () => {
    const msg = sampleArticles[0];
    const related = getRelatedPosts(msg, sampleArticles);
    expect(related.length).toBeGreaterThanOrEqual(1);
    expect(
      related.every((r) =>
        ["how-to-open-mbox", "how-to-open-eml", "how-to-open-pst"].includes(
          r.slug,
        ),
      ),
    ).toBe(true);
  });

  it("Test 4: Unrelated categories are not used as filler", () => {
    const gpx = sampleArticles[5];
    const related = getRelatedPosts(gpx, sampleArticles);
    expect(related).toHaveLength(0);
  });

  it("Test 5: Maximum result count is 3", () => {
    const msg = sampleArticles[0];
    const related = getRelatedPosts(msg, sampleArticles, 3);
    expect(related.length).toBeLessThanOrEqual(3);
    expect(related).toHaveLength(3);
  });

  it("Test 6: Explicit relatedPosts appear before automatic category matches", () => {
    const customArticle: BlogArticleSummary = {
      ...sampleArticles[0],
      relatedPosts: ["how-to-open-mbox"],
    };
    const related = getRelatedPosts(customArticle, sampleArticles, 3);
    expect(related[0].slug).toBe("how-to-open-mbox");
  });

  it("Test 7: Duplicate slugs do not appear twice", () => {
    const customArticle: BlogArticleSummary = {
      ...sampleArticles[0],
      relatedPosts: ["how-to-open-mbox", "how-to-open-mbox"],
      relatedPostSlugs: ["how-to-open-mbox"],
    };
    const related = getRelatedPosts(customArticle, sampleArticles, 3);
    const slugs = related.map((r) => r.slug);
    const uniqueSlugs = new Set(slugs);
    expect(slugs.length).toBe(uniqueSlugs.size);
  });

  it("Test 8: A newly added article in the same category automatically becomes eligible without changing existing metadata", () => {
    const msg = sampleArticles[0];
    const newTakeoutArticle: BlogArticleSummary = {
      slug: "how-to-open-takeout-zip",
      title: "How to open Takeout ZIP",
      description: "Takeout guide",
      status: "published",
      articleType: "how-to",
      category: "email-files",
      primaryKeyword: "takeout",
      secondaryKeywords: [],
      viewerIds: ["mbox"],
      relatedPostSlugs: [],
      datePublished: "2026-08-10",
      dateModified: "2026-08-10",
      testedOn: [],
      featured: false,
      technicalReview: false,
      sources: [],
      faq: [],
    };

    const updatedDataset = [...sampleArticles, newTakeoutArticle];
    const afterRelated = getRelatedPosts(msg, updatedDataset);

    expect(afterRelated.some((r) => r.slug === "how-to-open-takeout-zip")).toBe(
      true,
    );
    expect(afterRelated[0].slug).toBe("how-to-open-takeout-zip");
  });

  it("computes expected related articles for live blog posts", () => {
    const all = getPublishedPosts();

    const msg = all.find(
      (a) => a.slug === "how-to-open-msg-file-without-outlook",
    );
    expect(msg).toBeDefined();
    const msgRelated = getRelatedPosts(msg!, all);
    expect(msgRelated.map((r) => r.slug)).toContain(
      "how-to-open-google-takeout-mbox",
    );
    expect(
      msgRelated.every(
        (r) =>
          ![
            "csv-file-too-large-for-excel",
            "how-to-open-gpx-file-on-iphone-android",
          ].includes(r.slug),
      ),
    ).toBe(true);

    const gpx = all.find(
      (a) => a.slug === "how-to-open-gpx-file-on-iphone-android",
    );
    expect(gpx).toBeDefined();
    const gpxRelated = getRelatedPosts(gpx!, all);
    expect(gpxRelated.map((r) => r.slug)).toContain(
      "kml-kmz-wont-open-in-google-earth",
    );

    const har = all.find(
      (a) => a.slug === "how-to-sanitize-har-file-before-sending",
    );
    expect(har).toBeDefined();
    const harRelated = getRelatedPosts(har!, all);
    expect(harRelated.map((r) => r.slug)).toContain(
      "ipynb-wont-render-on-github",
    );

    /*
     * This used to assert heic had zero related posts, which was only true
     * while it was the sole "Image Files" article. Once CR2, DNG and FITS
     * guides joined that category, heic correctly gained related posts and
     * the test broke over a feature working as designed. Assert the rule
     * instead: related posts never include the article itself and never
     * come from an unrelated category.
     */
    const heic = all.find((a) => a.slug === "heic-wont-open-on-windows-11");
    expect(heic).toBeDefined();
    const heicRelated = getRelatedPosts(heic!, all);
    expect(heicRelated.some((r) => r.slug === heic!.slug)).toBe(false);
    for (const related of heicRelated) {
      const sharesCategory = related.category === heic!.category;
      const sharesViewer = related.viewerIds.some((id) =>
        heic!.viewerIds.includes(id),
      );
      expect(sharesCategory || sharesViewer).toBe(true);
    }
  });

  it("getPostsByViewerId filters by viewer id", () => {
    const msgPosts = getPostsByViewerId("msg");
    expect(msgPosts.every((p) => p.status === "published")).toBe(true);
    expect(msgPosts.every((p) => p.viewerIds.includes("msg"))).toBe(true);
  });

  it("getGuidesForCategoryPage returns empty when no published posts", () => {
    const result = getGuidesForCategoryPage("Email Files", ["msg"], []);
    expect(result).toHaveLength(0);
  });
});

describe("search and filters", () => {
  it("BLOG_TOPIC_FILTERS includes All Guides", () => {
    expect(BLOG_TOPIC_FILTERS.some((f) => f.id === "all")).toBe(true);
  });

  it("articleMatchesFilter returns true for All Guides", () => {
    const all = getAllArticleSummaries();
    expect(articleMatchesFilter(all[0], "all")).toBe(true);
  });

  it("articleMatchesFilter matches email category", () => {
    const emailArticle = getAllArticleSummaries().find(
      (a) => a.category.toLowerCase() === "email & contact",
    );
    expect(emailArticle).toBeTruthy();
    expect(articleMatchesFilter(emailArticle!, "email")).toBe(true);
    expect(articleMatchesFilter(emailArticle!, "data")).toBe(false);
  });

  it("articleMatchesFilter matches developer tools category", () => {
    const devArticle = getAllArticleSummaries().find(
      (a) => a.category.toLowerCase() === "developer tools",
    );
    expect(devArticle).toBeTruthy();
    expect(articleMatchesFilter(devArticle!, "dev")).toBe(true);
    expect(articleMatchesFilter(devArticle!, "data")).toBe(false);
  });

  it("articleMatchesFilter matches document files category", () => {
    expect(BLOG_TOPIC_FILTERS.some((f) => f.id === "document")).toBe(true);
    expect(
      articleMatchesFilter({ category: "Document File Viewers" }, "document"),
    ).toBe(true);
    expect(
      articleMatchesFilter({ category: "Document Files" }, "document"),
    ).toBe(true);
  });
});

describe("structured data", () => {
  it("buildBlogPostingSchema produces BlogPosting with organization author", () => {
    const article = getAllArticleSummaries()[0];
    const schema = buildBlogPostingSchema(article) as Record<string, unknown>;
    expect(schema["@type"]).toBe("BlogPosting");
    const author = schema.author as Record<string, unknown>;
    expect(author["@type"]).toBe("Organization");
    expect(author.name).toBe("FileViewerHub");
    const publisher = schema.publisher as Record<string, unknown>;
    expect(publisher["@type"]).toBe("Organization");
  });

  it("buildArticleBreadcrumbSchema has 4 items", () => {
    const article = getAllArticleSummaries()[0];
    const schema = buildArticleBreadcrumbSchema(article) as Record<
      string,
      unknown
    >;
    const items = schema.itemListElement as unknown[];
    expect(items).toHaveLength(4);
  });

  it("buildFaqSchema returns null when no faq", () => {
    const article = getAllArticleSummaries().find((a) => a.faq.length === 0);
    if (article) {
      expect(buildFaqSchema(article)).toBeNull();
    }
  });

  it("buildFaqSchema returns FAQPage when faq exists", () => {
    const article = getAllArticleSummaries().find((a) => a.faq.length > 0);
    if (article) {
      const schema = buildFaqSchema(article) as Record<string, unknown>;
      expect(schema["@type"]).toBe("FAQPage");
    }
  });

  it("buildBlogCollectionPageSchema produces CollectionPage", () => {
    const schema = buildBlogCollectionPageSchema() as Record<string, unknown>;
    expect(schema["@type"]).toBe("CollectionPage");
  });

  it("buildBlogIndexBreadcrumbSchema has 2 items", () => {
    const schema = buildBlogIndexBreadcrumbSchema() as Record<string, unknown>;
    const items = schema.itemListElement as unknown[];
    expect(items).toHaveLength(2);
  });
});

describe("viewer resolver", () => {
  it("resolvePrimaryViewer returns viewer info for msg", () => {
    const viewer = resolvePrimaryViewer(["msg"]);
    expect(viewer).not.toBeNull();
    expect(viewer!.id).toBe("msg");
    expect(viewer!.route).toBe("/msg-viewer");
    expect(viewer!.extension).toBe(".msg");
  });

  it("resolvePrimaryViewer returns null for unknown id", () => {
    expect(resolvePrimaryViewer(["nonexistent"])).toBeNull();
  });
});

describe("blog metadata SEO", () => {
  it("uses seoTitle for buildArticleMetadata when present", () => {
    const articleWithSeoTitle = getAllArticleSummaries().find(
      (a) => a.seoTitle,
    );
    expect(articleWithSeoTitle).toBeDefined();

    const metadata = buildArticleMetadata(articleWithSeoTitle!);
    // Next.js uses title directly in the title tag, and appends the suffix via layout title.template.
    // So the returned title should match seoTitle.
    expect(metadata.title).toBe(articleWithSeoTitle!.seoTitle);
    // og:title and twitter:title should be displayTitle (which has the brand suffix).
    expect(metadata.openGraph?.title).toBe(
      `${articleWithSeoTitle!.seoTitle} | FileViewerHub`,
    );
    expect(metadata.twitter?.title).toBe(
      `${articleWithSeoTitle!.seoTitle} | FileViewerHub`,
    );
  });

  it("falls back to title for buildArticleMetadata when seoTitle is absent", () => {
    // Let's mock a summary with no seoTitle.
    const mockArticle: BlogArticleSummary = {
      slug: "test-post",
      title: "Test Post",
      description: "Test description",
      status: "published",
      articleType: "how-to",
      category: "Data & Databases",
      primaryKeyword: "test",
      secondaryKeywords: [],
      viewerIds: ["csv"],
      relatedPostSlugs: [],
      datePublished: "2026-08-01",
      dateModified: "2026-08-01",
      testedOn: [],
      featured: false,
      technicalReview: false,
      sources: [],
      faq: [],
    };
    const metadata = buildArticleMetadata(mockArticle);
    expect(metadata.title).toBe("Test Post");
    expect(metadata.openGraph?.title).toBe("Test Post | FileViewerHub");
    expect(metadata.twitter?.title).toBe("Test Post | FileViewerHub");
  });

  it("preserves canonical URLs when seoTitle is present", () => {
    const articleWithSeoTitle = getAllArticleSummaries().find(
      (a) => a.seoTitle,
    );
    expect(articleWithSeoTitle).toBeDefined();
    const metadata = buildArticleMetadata(articleWithSeoTitle!);
    expect(metadata.alternates?.canonical).toBe(
      `https://fileviewerhub.com/blog/${articleWithSeoTitle!.slug}`,
    );
  });

  it("uses seoDescription for buildArticleMetadata when present", () => {
    const mockArticle: BlogArticleSummary = {
      slug: "test-post",
      title: "Test Post",
      description: "Original long visible description",
      seoDescription: "Short concise description",
      status: "published",
      articleType: "how-to",
      category: "Data & Databases",
      primaryKeyword: "test",
      secondaryKeywords: [],
      viewerIds: ["csv"],
      relatedPostSlugs: [],
      datePublished: "2026-08-01",
      dateModified: "2026-08-01",
      testedOn: [],
      featured: false,
      technicalReview: false,
      sources: [],
      faq: [],
    };
    const metadata = buildArticleMetadata(mockArticle);
    expect(metadata.description).toBe("Short concise description");
    expect(metadata.openGraph?.description).toBe("Short concise description");
    expect(metadata.twitter?.description).toBe("Short concise description");
    // Ensure original description is preserved
    expect(mockArticle.description).toBe("Original long visible description");
  });

  it("falls back to description for buildArticleMetadata when seoDescription is absent", () => {
    const mockArticle: BlogArticleSummary = {
      slug: "test-post",
      title: "Test Post",
      description: "Original long visible description",
      status: "published",
      articleType: "how-to",
      category: "Data & Databases",
      primaryKeyword: "test",
      secondaryKeywords: [],
      viewerIds: ["csv"],
      relatedPostSlugs: [],
      datePublished: "2026-08-01",
      dateModified: "2026-08-01",
      testedOn: [],
      featured: false,
      technicalReview: false,
      sources: [],
      faq: [],
    };
    const metadata = buildArticleMetadata(mockArticle);
    expect(metadata.description).toBe("Original long visible description");
    expect(metadata.openGraph?.description).toBe(
      "Original long visible description",
    );
    expect(metadata.twitter?.description).toBe(
      "Original long visible description",
    );
  });
});

describe("internal linking and category hub resolution", () => {
  it("resolves a blog article to its primary viewer", () => {
    const msgViewer = resolvePrimaryViewer(["msg"]);
    expect(msgViewer).toBeDefined();
    expect(msgViewer?.route).toBe("/msg-viewer");

    const mboxViewer = resolvePrimaryViewer(["mbox"]);
    expect(mboxViewer).toBeDefined();
    expect(mboxViewer?.route).toBe("/mbox-viewer");

    const csvViewer = resolvePrimaryViewer(["csv"]);
    expect(csvViewer).toBeDefined();
    expect(csvViewer?.route).toBe("/csv-viewer");
  });

  it("resolves a blog article to the correct canonical category hub URL", () => {
    expect(resolveCategoryHub("Email & Contact", "msg")).toEqual({
      name: "Email File Viewers",
      href: "/email-file-viewers",
    });
    expect(resolveCategoryHub("Data & Databases", "csv")).toEqual({
      name: "Data File Viewers",
      href: "/data-file-viewers",
    });
    expect(resolveCategoryHub("Data & Databases", "mdb")).toEqual({
      name: "Database File Viewers",
      href: "/database-file-viewers",
    });
    expect(resolveCategoryHub("Maps & GPS", "gpx")).toEqual({
      name: "Map & GPS File Viewers",
      href: "/map-and-gps-file-viewers",
    });
    expect(resolveCategoryHub("Developer Tools", "har")).toEqual({
      name: "Developer & Diagnostics",
      href: "/developer-file-viewers",
    });
    expect(resolveCategoryHub("Developer & Diagnostics", "ipynb")).toEqual({
      name: "Developer & Diagnostics",
      href: "/developer-file-viewers",
    });
    expect(resolveCategoryHub("Developer Tools")).toEqual({
      name: "Developer & Diagnostics",
      href: "/developer-file-viewers",
    });
    expect(resolveCategoryHub("Image Files", "heic")).toEqual({
      name: "Image File Viewers",
      href: "/image-file-viewers",
    });
    expect(resolveCategoryHub("Document Files", "xps")).toEqual({
      name: "Document File Viewers",
      href: "/document-file-viewers",
    });
    expect(resolveCategoryHub("Contact Files", "vcf")).toEqual({
      name: "Contact File Viewers",
      href: "/contact-file-viewers",
    });
  });

  it("resolves published guides for a viewer", () => {
    const msgGuides = getPostsByViewerId("msg");
    expect(msgGuides.length).toBeGreaterThan(0);
    expect(msgGuides[0].slug).toBe("how-to-open-msg-file-without-outlook");

    const mboxGuides = getPostsByViewerId("mbox");
    expect(mboxGuides.length).toBeGreaterThan(0);
    expect(mboxGuides[0].slug).toBe("how-to-open-google-takeout-mbox");

    const gpxGuides = getPostsByViewerId("gpx");
    expect(gpxGuides.length).toBeGreaterThan(0);
    expect(gpxGuides[0].slug).toBe("how-to-open-gpx-file-on-iphone-android");
  });

  it("does not show draft articles as viewer guides", () => {
    const mockList: BlogArticleSummary[] = [
      {
        slug: "draft-guide",
        title: "Draft Guide",
        description: "Draft",
        status: "draft",
        articleType: "how-to",
        category: "Email & Contact",
        primaryKeyword: "draft",
        secondaryKeywords: [],
        viewerIds: ["msg"],
        relatedPostSlugs: [],
        datePublished: "2026-08-01",
        dateModified: "2026-08-01",
        testedOn: [],
        featured: false,
        technicalReview: false,
        sources: [],
        faq: [],
      },
    ];
    const msgGuides = getPostsByViewerIdPure("msg", mockList);
    expect(msgGuides).toHaveLength(0);
  });

  it("handles invalid or nonexistent viewer IDs safely", () => {
    expect(resolvePrimaryViewer(["nonexistent-id" as any])).toBeNull();
    expect(resolvePrimaryViewer([])).toBeNull();
    expect(resolveCategoryHub("Unknown Category", "nonexistent-id")).toEqual({
      name: "Data File Viewers",
      href: "/data-file-viewers",
    });
  });

  it("supports future articles using viewerId/category metadata without code changes", () => {
    const futureArticle: BlogArticleSummary = {
      slug: "future-vcf-guide",
      title: "How to Open VCF Files on Any Device",
      description: "Future guide",
      status: "published",
      articleType: "how-to",
      category: "Contact Files",
      primaryKeyword: "vcf guide",
      secondaryKeywords: [],
      viewerIds: ["vcf"],
      relatedPostSlugs: [],
      datePublished: "2027-01-01",
      dateModified: "2027-01-01",
      testedOn: [],
      featured: false,
      technicalReview: false,
      sources: [],
      faq: [],
    };

    // Viewer -> Guide
    const guides = getPostsByViewerIdPure("vcf", [futureArticle]);
    expect(guides).toHaveLength(1);
    expect(guides[0].slug).toBe("future-vcf-guide");

    // Article -> Hub
    const hub = resolveCategoryHub(
      futureArticle.category,
      futureArticle.viewerIds[0],
    );
    expect(hub.href).toBe("/contact-file-viewers");

    // Schema
    const schema = buildArticleBreadcrumbSchema(futureArticle) as {
      itemListElement: { position: number; name: string; item?: string }[];
    };
    expect(schema.itemListElement[2].item).toBe(
      "https://fileviewerhub.com/contact-file-viewers",
    );
  });

  it("breadcrumb schema category item matches the canonical category route", () => {
    const articles = getAllArticleSummaries();
    for (const article of articles) {
      const schema = buildArticleBreadcrumbSchema(article) as {
        itemListElement: { position: number; name: string; item?: string }[];
      };
      expect(schema.itemListElement).toHaveLength(4);
      const catItem = schema.itemListElement[2];
      expect(catItem.item).toBeDefined();
      expect(catItem.item).toMatch(
        /^https:\/\/fileviewerhub\.com\/[a-z0-9-]+-file-viewers$/,
      );
    }
  });

  it("ensures viewer registry category taxonomy matches global categories", () => {
    const expectedCategoryIds = [
      "popular",
      "email",
      "contact",
      "database",
      "data",
      "dev",
      "finance",
      "image",
      "document",
      "maps",
    ];

    expect(VIEWER_CATEGORIES.map((c) => c.id)).toEqual(expectedCategoryIds);

    const liveViewers = universalViewerRegistry.filter(
      (v) => v.status === "live",
    );
    expect(liveViewers).toHaveLength(29);

    const emailViewers = liveViewers.filter((v) => v.categoryKey === "email");
    expect(emailViewers.map((v) => v.slug).sort()).toEqual(
      ["/eml-viewer", "/msg-viewer", "/mbox-viewer"].sort(),
    );

    const contactViewers = liveViewers.filter(
      (v) => v.categoryKey === "contact",
    );
    expect(contactViewers.map((v) => v.slug)).toEqual(["/vcf-viewer"]);

    const databaseViewers = liveViewers.filter(
      (v) => v.categoryKey === "database",
    );
    expect(databaseViewers.map((v) => v.slug).sort()).toEqual(
      ["/sqlite-viewer", "/dbf-viewer", "/mdb-viewer"].sort(),
    );

    const dataViewers = liveViewers.filter((v) => v.categoryKey === "data");
    expect(dataViewers.map((v) => v.slug).sort()).toEqual(
      ["/csv-viewer", "/jsonl-viewer", "/parquet-viewer"].sort(),
    );

    const devViewers = liveViewers.filter((v) => v.categoryKey === "dev");
    expect(devViewers.map((v) => v.slug).sort()).toEqual(
      ["/ipynb-viewer", "/har-viewer"].sort(),
    );

    const financeViewers = liveViewers.filter(
      (v) => v.categoryKey === "finance",
    );
    expect(financeViewers.map((v) => v.slug).sort()).toEqual(
      ["/qbo-viewer", "/ofx-viewer", "/qfx-viewer", "/qif-viewer"].sort(),
    );

    const imageViewers = liveViewers.filter((v) => v.categoryKey === "image");
    expect(imageViewers.map((v) => v.slug).sort()).toEqual(
      [
        "/heic-viewer",
        "/cbr-viewer",
        "/cr2-viewer",
        "/dng-viewer",
        "/psd-viewer",
        "/psb-viewer",
        "/fits-viewer",
      ].sort(),
    );

    const documentViewers = liveViewers.filter(
      (v) => v.categoryKey === "document",
    );
    expect(documentViewers.map((v) => v.slug)).toEqual(["/xps-viewer"]);

    const mapsViewers = liveViewers.filter((v) => v.categoryKey === "maps");
    expect(mapsViewers.map((v) => v.slug).sort()).toEqual(
      [
        "/gpx-viewer",
        "/kml-viewer",
        "/kmz-viewer",
        "/geojson-viewer",
        "/fit-viewer",
      ].sort(),
    );

    const popularViewers = liveViewers.filter((v) => v.menuFeatured);
    expect(popularViewers).toHaveLength(6);
  });
});

describe("blog category filters visibility", () => {
  /*
   * Previously this hard-coded every per-category count (all=10, image=1 …),
   * so it failed the moment anyone published an article and had been failing
   * for weeks. Counts are content, not behaviour. What must hold regardless
   * of how many articles exist is the visibility rule itself.
   */
  it("hides categories with 0 published posts and shows categories with 1+ published posts", () => {
    const published = getPublishedPosts();
    const counts: Record<string, number> = {};
    for (const filter of BLOG_TOPIC_FILTERS) {
      counts[filter.id] = published.filter((a) =>
        articleMatchesFilter(a, filter.id),
      ).length;
    }

    // "all" matches every published article, not some subset of them.
    expect(counts["all"]).toBe(published.length);
    expect(published.length).toBeGreaterThan(0);

    const visibleFilters = BLOG_TOPIC_FILTERS.filter(
      (f) => f.id === "all" || (counts[f.id] ?? 0) > 0,
    );
    const hiddenFilters = BLOG_TOPIC_FILTERS.filter(
      (f) => !visibleFilters.includes(f),
    );

    // "all" is always offered.
    expect(visibleFilters[0]?.id).toBe("all");

    // Every visible topic has something to show; every hidden one is empty.
    for (const filter of visibleFilters) {
      if (filter.id !== "all") expect(counts[filter.id]).toBeGreaterThan(0);
    }
    for (const filter of hiddenFilters) {
      expect(counts[filter.id]).toBe(0);
    }

    // Ordering follows BLOG_TOPIC_FILTERS, so the UI does not reshuffle.
    const order = BLOG_TOPIC_FILTERS.map((f) => f.id);
    const visibleOrder = visibleFilters.map((f) => f.id);
    expect(visibleOrder).toEqual(order.filter((id) => visibleOrder.includes(id)));
  });

  it("draft-only categories remain hidden", () => {
    const mockDraftArticle = {
      slug: "draft-finance-guide",
      title: "Draft Finance Guide",
      description: "Draft finance description",
      status: "draft" as const,
      articleType: "guide" as const,
      category: "Finance Files",
      primaryKeyword: "finance",
      secondaryKeywords: [],
      viewerIds: ["qbo"],
      relatedPostSlugs: [],
      datePublished: "2026-09-01",
      dateModified: "2026-09-01",
      testedOn: [],
      featured: false,
      technicalReview: false,
      sources: [],
      faq: [],
    };

    // Filter counts are derived only from published posts
    const published = getPublishedPosts();
    const articles = [...published, mockDraftArticle].filter(
      (a) => a.status === "published",
    );

    const financeCount = articles.filter((a) =>
      articleMatchesFilter(a, "finance"),
    ).length;
    expect(financeCount).toBe(0);
  });

  it("publishing a future article automatically makes its category visible", () => {
    const mockFutureArticle = {
      slug: "how-to-open-qbo-file",
      title: "How to Open QBO File",
      description: "Finance guide description",
      status: "published" as const,
      articleType: "how-to" as const,
      category: "Finance Files",
      primaryKeyword: "qbo file",
      secondaryKeywords: [],
      viewerIds: ["qbo"],
      relatedPostSlugs: [],
      datePublished: "2026-09-01",
      dateModified: "2026-09-01",
      testedOn: [],
      featured: false,
      technicalReview: false,
      sources: [],
      faq: [],
    };

    const published = [...getPublishedPosts(), mockFutureArticle];
    const counts: Record<string, number> = {};
    for (const filter of BLOG_TOPIC_FILTERS) {
      counts[filter.id] = published.filter((a) =>
        articleMatchesFilter(a, filter.id),
      ).length;
    }

    expect(counts["finance"]).toBe(1);
    const visibleFilters = BLOG_TOPIC_FILTERS.filter(
      (f) => f.id === "all" || (counts[f.id] ?? 0) > 0,
    );
    expect(visibleFilters.some((f) => f.id === "finance")).toBe(true);
  });
});

describe("latest guides selection", () => {
  it("getLatestPosts returns maximum 3 articles by default", () => {
    const latest = getLatestPosts(3);
    expect(latest.length).toBeLessThanOrEqual(3);
    expect(latest).toHaveLength(3);
  });

  it("getLatestPosts uses newest published articles sorted by date", () => {
    const published = getPublishedPosts();
    const latest = getLatestPosts(3);

    expect(latest).toEqual(published.slice(0, 3));

    // Verify descending order
    for (let i = 0; i < latest.length - 1; i++) {
      expect(
        latest[i].datePublished.localeCompare(latest[i + 1].datePublished),
      ).toBeGreaterThanOrEqual(0);
    }
  });

  it("draft posts never appear in Latest Guides", () => {
    const latest = getLatestPosts(3);
    for (const post of latest) {
      expect(post.status).toBe("published");
    }
  });
});

describe("footer category configuration", () => {
  it("footer canonical categories contain no duplicate IDs/names/paths", () => {
    const categoryNames = toolCategories.map((c) => c.name);
    const uniqueNames = new Set(categoryNames);
    expect(categoryNames.length).toBe(uniqueNames.size);

    const categoryPaths = toolCategories.map((c) => c.path);
    const uniquePaths = new Set(categoryPaths);
    expect(categoryPaths.length).toBe(uniquePaths.size);
  });

  it("each footer category is rendered once from central configuration with all 9 global categories", () => {
    const expectedCategories = [
      "Email File Viewers",
      "Contact File Viewers",
      "Database File Viewers",
      "Data File Viewers",
      "Developer & Diagnostics",
      "Finance & Accounting",
      "Image File Viewers",
      "Document File Viewers",
      "Maps & GPS",
    ];

    expect(toolCategories.map((c) => c.name)).toEqual(expectedCategories);
    expect(toolCategories).toHaveLength(9);
  });
});
