import { NextResponse } from "next/server";

import { getPublishedPosts } from "@/lib/blog/blogLoader";
import { SITE_BASE_URL, blogArticleUrl } from "@/lib/blog/blogHelpers";

/**
 * RSS 2.0 feed for FileViewerHub blog. Includes published articles only,
 * with title, description, canonical URL, published and updated dates.
 * Route handler at /feed.xml.
 */
export async function GET() {
  const posts = getPublishedPosts();
  const baseUrl = SITE_BASE_URL;

  const items = posts
    .map((post) => {
      const url = blogArticleUrl(post.slug);
      const pubDate = new Date(`${post.datePublished}T00:00:00Z`).toUTCString();
      const modDate = new Date(`${post.dateModified}T00:00:00Z`).toUTCString();
      const escapedTitle = escapeXml(post.title);
      const escapedDescription = escapeXml(post.description);
      return `    <item>
      <title>${escapedTitle}</title>
      <link>${url}</link>
      <guid isPermaLink="true">${url}</guid>
      <description>${escapedDescription}</description>
      <pubDate>${pubDate}</pubDate>
      <atom:updated>${modDate}</atom:updated>
    </item>`;
    })
    .join("\n");

  const feed = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>FileViewerHub File Format Guides</title>
    <link>${baseUrl}/blog</link>
    <description>Practical guides for opening, inspecting, troubleshooting, and understanding supported file formats with FileViewerHub.</description>
    <language>en-us</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
    <atom:link href="${baseUrl}/feed.xml" rel="self" type="application/rss+xml" />
${items}
  </channel>
</rss>`;

  return new NextResponse(feed, {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=3600",
    },
  });
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}
