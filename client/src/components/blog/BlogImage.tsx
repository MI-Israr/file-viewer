import { getBlogCoverUrls } from "@/lib/blog/blogImages";

interface BlogImageProps {
  slug: string;
  alt: string;
  priority?: boolean;
}

/**
 * Responsive blog cover image that automatically serves 480, 768, or 1200 WebP
 * versions depending on the visitor's screen size.
 */
export default function BlogImage({ slug, alt, priority = false }: BlogImageProps) {
  const urls = getBlogCoverUrls(slug);

  return (
    <img
      src={urls.medium}
      srcSet={`
        ${urls.small} 480w,
        ${urls.medium} 768w,
        ${urls.large} 1200w
      `}
      sizes="
        (max-width: 640px) 100vw,
        (max-width: 1024px) 50vw,
        33vw
      "
      width="1200"
      height="630"
      loading={priority ? undefined : "lazy"}
      fetchPriority={priority ? "high" : undefined}
      decoding="async"
      alt={alt}
      className="w-full h-full object-cover"
    />
  );
}
