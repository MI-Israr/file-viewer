/**
 * Blog metadata generation: builds Next.js `Metadata` objects for the blog
 * index and individual articles from frontmatter.
 */

import type { Metadata } from "next";

import type { BlogArticleSummary } from "./blogTypes";
import { SITE_BASE_URL, blogArticleUrl } from "./blogHelpers";

import { getBlogCoverAbsoluteUrl } from "./blogImages";

/** Metadata for the /blog index page. */
export function buildBlogIndexMetadata(): Metadata {
  return {
    title: "File Format Guides and Tutorials",
    description:
      "Read practical guides for opening, inspecting, troubleshooting, comparing, and understanding supported file formats with FileViewerHub.",
    alternates: {
      canonical: `${SITE_BASE_URL}/blog`,
    },
    openGraph: {
      title: "File Format Guides and Tutorials | FileViewerHub",
      description:
        "Read practical guides for opening, inspecting, troubleshooting, comparing, and understanding supported file formats with FileViewerHub.",
      url: `${SITE_BASE_URL}/blog`,
      siteName: "FileViewerHub",
      type: "website",
      images: [
        {
          url: `${SITE_BASE_URL}/default-social-preview-dark.webp`,
          width: 1200,
          height: 630,
          alt: "FileViewerHub file format guides",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: "File Format Guides and Tutorials | FileViewerHub",
      description:
        "Read practical guides for opening, inspecting, troubleshooting, comparing, and understanding supported file formats with FileViewerHub.",
      images: [`${SITE_BASE_URL}/default-social-preview-dark.webp`],
    },
  };
}

/** Metadata for an individual article page. */
export function buildArticleMetadata(article: BlogArticleSummary): Metadata {
  const url = blogArticleUrl(article.slug);
  const imageUrl = article.ogImage
    ? (article.ogImage.startsWith("http") ? article.ogImage : `${SITE_BASE_URL}${article.ogImage}`)
    : getBlogCoverAbsoluteUrl(article.slug);
  const seoTitleBase = article.seoTitle ?? article.title;
  const displayTitle = seoTitleBase.endsWith(" | FileViewerHub")
    ? seoTitleBase
    : `${seoTitleBase} | FileViewerHub`;

  const seoDescription = article.seoDescription ?? article.description;

  // Drafts/review/updating are not indexable; published is.
  const isIndexable = article.status === "published";

  return {
    title: article.seoTitle ?? article.title,
    description: seoDescription,
    alternates: {
      canonical: url,
    },
    openGraph: {
      title: displayTitle,
      description: seoDescription,
      url,
      siteName: "FileViewerHub",
      type: "article",
      publishedTime: article.datePublished,
      modifiedTime: article.dateModified,
      authors: ["FileViewerHub"],
      images: [
        {
          url: imageUrl,
          width: 1200,
          height: 630,
          alt: article.title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: displayTitle,
      description: seoDescription,
      images: [imageUrl],
    },
    robots: isIndexable
      ? { index: true, follow: true }
      : { index: false, follow: false },
  };
}

/** Metadata for the /editorial-policy page. */
export function buildEditorialPolicyMetadata(): Metadata {
  return {
    title: "Editorial Policy",
    description:
      "Learn how FileViewerHub researches, tests, reviews and updates its file-format guides and technical content.",
    alternates: {
      canonical: `${SITE_BASE_URL}/editorial-policy`,
    },
    openGraph: {
      title: "Editorial Policy | FileViewerHub",
      description:
        "Learn how FileViewerHub researches, tests, reviews and updates its file-format guides and technical content.",
      url: `${SITE_BASE_URL}/editorial-policy`,
      siteName: "FileViewerHub",
      type: "website",
      images: [
        {
          url: `${SITE_BASE_URL}/default-social-preview-dark.webp`,
          width: 1200,
          height: 630,
          alt: "FileViewerHub editorial policy",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: "Editorial Policy | FileViewerHub",
      description:
        "Learn how FileViewerHub researches, tests, reviews and updates its file-format guides and technical content.",
      images: [`${SITE_BASE_URL}/default-social-preview-dark.webp`],
    },
  };
}
