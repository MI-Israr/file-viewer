import { MetadataRoute } from "next";
import { getPublishedPosts } from "@/lib/blog/blogLoader";
import { getLiveCategories, getLiveViewers } from "@/config/viewerRegistry";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = "https://fileviewerhub.com";

  // Published blog articles (drafts/review are excluded by the loader).
  const publishedPosts = getPublishedPosts();
  const blogArticleEntries: MetadataRoute.Sitemap = publishedPosts.map(
    (post) => ({
      url: `${baseUrl}/blog/${post.slug}`,
      lastModified: new Date(`${post.dateModified}T00:00:00Z`),
      changeFrequency: "monthly",
      priority: 0.7,
    }),
  );

  // Category Hub entries dynamically derived from canonical categories
  const categoryEntries: MetadataRoute.Sitemap = [
    {
      url: `${baseUrl}/categories`,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    ...getLiveCategories()
      .filter((cat) => Boolean(cat.href))
      .map((cat) => ({
        url: `${baseUrl}${cat.href}`,
        changeFrequency: "weekly" as const,
        priority: 0.9,
      })),
  ];

  // Individual Viewer entries dynamically derived from canonical live viewers
  const viewerEntries: MetadataRoute.Sitemap = getLiveViewers()
    .filter((v) => v.indexable !== false)
    .map((v) => ({
      url: `${baseUrl}${v.slug}`,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    }));

  return [
    // 1. Core Pages
    {
      url: baseUrl,
      changeFrequency: "weekly",
      priority: 1.0,
    },

    // About Page
    {
      url: `${baseUrl}/about`,
      changeFrequency: "monthly",
      priority: 0.7,
    },

    // Contact Page
    {
      url: `${baseUrl}/contact`,
      changeFrequency: "monthly",
      priority: 0.7,
    },

    // 2. Category Hub Pages (Priority 0.9)
    ...categoryEntries,

    // 3a. Blog index and editorial policy
    {
      url: `${baseUrl}/blog`,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/editorial-policy`,
      changeFrequency: "yearly",
      priority: 0.5,
    },

    // 3b. Published blog articles (drafts excluded)
    ...blogArticleEntries,

    // 4. Individual Viewer Pages (Priority 0.8)
    ...viewerEntries,

    // 5. Legal & Trust Pages (Priority 0.5)
    {
      url: `${baseUrl}/privacy`,
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: `${baseUrl}/terms`,
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: `${baseUrl}/cookie-policy`,
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: `${baseUrl}/compliance`,
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: `${baseUrl}/team`,
      changeFrequency: "monthly",
      priority: 0.5,
    },
  ];
}
