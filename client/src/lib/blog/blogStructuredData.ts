/**
 * Blog structured-data builders: BlogPosting, BreadcrumbList, FAQPage and
 * CollectionPage JSON-LD. All builders return plain objects rendered via
 * the existing <JsonLd /> component.
 */

import type { BlogArticleSummary } from "./blogTypes";
import { BLOG_INDEX_URL, SITE_BASE_URL, blogArticleUrl } from "./blogHelpers";
import { getBlogCoverAbsoluteUrl } from "./blogImages";
import { resolveCategoryHub } from "./blogRelationships";

/** Organization author used across all blog structured data. */
export const BLOG_ORGANIZATION_AUTHOR = {
  "@type": "Organization" as const,
  name: "FileViewerHub",
  url: `${SITE_BASE_URL}/about`,
};

/** Organization publisher (with logo) used across all blog structured data. */
export const BLOG_ORGANIZATION_PUBLISHER = {
  "@type": "Organization" as const,
  name: "FileViewerHub",
  url: `${SITE_BASE_URL}/`,
  logo: {
    "@type": "ImageObject" as const,
    url: `${SITE_BASE_URL}/icon.svg`,
  },
};

/** Builds a BlogPosting JSON-LD object for an article. */
export function buildBlogPostingSchema(article: BlogArticleSummary): object {
  const url = blogArticleUrl(article.slug);
  const imageUrl = article.ogImage
    ? (article.ogImage.startsWith("http") ? article.ogImage : `${SITE_BASE_URL}${article.ogImage}`)
    : getBlogCoverAbsoluteUrl(article.slug);

  const schema: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: article.title,
    description: article.description,
    url,
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": url,
    },
    datePublished: article.datePublished,
    dateModified: article.dateModified,
    image: {
      "@type": "ImageObject",
      url: imageUrl,
      width: 1200,
      height: 630,
    },
    author: BLOG_ORGANIZATION_AUTHOR,
    publisher: BLOG_ORGANIZATION_PUBLISHER,
  };

  return schema;
}

/** Builds a BreadcrumbList JSON-LD for an article (Home > Blog > Category > Title). */
export function buildArticleBreadcrumbSchema(
  article: BlogArticleSummary,
): object {
  const url = blogArticleUrl(article.slug);
  const primaryViewerId = article.viewerIds?.[0];
  const hub = resolveCategoryHub(article.category, primaryViewerId);

  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Home",
        item: `${SITE_BASE_URL}/`,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "Blog",
        item: BLOG_INDEX_URL,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: article.category,
        item: `${SITE_BASE_URL}${hub.href}`,
      },
      {
        "@type": "ListItem",
        position: 4,
        name: article.title,
        item: url,
      },
    ],
  };
}

/** Builds a FAQPage JSON-LD only when the article has visible FAQ entries. */
export function buildFaqSchema(article: BlogArticleSummary): object | null {
  if (!article.faq || article.faq.length === 0) return null;
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: article.faq.map((q) => ({
      "@type": "Question",
      name: q.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: q.answer,
      },
    })),
  };
}

/** Builds a CollectionPage JSON-LD for the /blog index. */
export function buildBlogCollectionPageSchema(): object {
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "File Format Guides",
    description:
      "Practical guides for opening, inspecting, troubleshooting, and understanding supported file formats.",
    url: BLOG_INDEX_URL,
    isPartOf: {
      "@type": "WebSite",
      "@id": `${SITE_BASE_URL}/#website`,
    },
    publisher: BLOG_ORGANIZATION_PUBLISHER,
  };
}

/** Builds a BreadcrumbList JSON-LD for the /blog index (Home > Blog). */
export function buildBlogIndexBreadcrumbSchema(): object {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Home",
        item: `${SITE_BASE_URL}/`,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "Blog",
        item: BLOG_INDEX_URL,
      },
    ],
  };
}
