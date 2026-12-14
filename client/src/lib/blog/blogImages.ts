import { SITE_BASE_URL } from "./blogHelpers";

/**
 * Returns relative URLs for the responsive versions of a blog cover image.
 */
export function getBlogCoverUrls(slug: string) {
  return {
    small: `/images/blog/${slug}/cover-480.webp`,
    medium: `/images/blog/${slug}/cover-768.webp`,
    large: `/images/blog/${slug}/cover-1200.webp`,
  };
}

/**
 * Returns the absolute URL for the 1200px cover image, used for Open Graph,
 * Twitter metadata, and structured data.
 */
export function getBlogCoverAbsoluteUrl(slug: string): string {
  return `${SITE_BASE_URL}/images/blog/${slug}/cover-1200.webp`;
}
