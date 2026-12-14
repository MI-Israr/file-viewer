/** Helpers for building the iframe snippets offered to site owners. */

export const SITE_ORIGIN = "https://fileviewerhub.com";

/** Default iframe height. Viewers need vertical room to be usable. */
export const DEFAULT_EMBED_HEIGHT = 640;
export const MIN_EMBED_HEIGHT = 320;
export const MAX_EMBED_HEIGHT = 2000;

/** Use the live origin in the browser so snippets work on preview hosts. */
export function getOrigin(): string {
  if (typeof window !== "undefined" && window.location?.origin) {
    return window.location.origin;
  }
  return SITE_ORIGIN;
}

/** Turn a registry slug ("/csv-viewer") into an embed path segment. */
export function toEmbedSegment(viewerSlug: string): string {
  return viewerSlug.replace(/^\//, "");
}

/** URL of the blank, drop-your-own-file widget for a viewer. */
export function buildWidgetEmbedUrl(
  viewerSlug: string,
  options: { theme?: "light" | "dark" | "auto" } = {},
): string {
  const url = new URL(
    `/embed/${toEmbedSegment(viewerSlug)}`,
    getOrigin(),
  );
  if (options.theme && options.theme !== "auto") {
    url.searchParams.set("theme", options.theme);
  }
  return url.toString();
}

/** URL of a specific shared file rendered in its viewer. */
export function buildFileEmbedUrl(
  shareToken: string,
  options: { theme?: "light" | "dark" | "auto" } = {},
): string {
  const url = new URL(`/embed/f/${shareToken}`, getOrigin());
  if (options.theme && options.theme !== "auto") {
    url.searchParams.set("theme", options.theme);
  }
  return url.toString();
}

/** Public share page (not an iframe) for a shared file. */
export function buildSharePageUrl(shareToken: string): string {
  return new URL(`/s/${shareToken}`, getOrigin()).toString();
}

function clampHeight(height: number): number {
  if (!Number.isFinite(height)) return DEFAULT_EMBED_HEIGHT;
  return Math.min(Math.max(Math.round(height), MIN_EMBED_HEIGHT), MAX_EMBED_HEIGHT);
}

/**
 * Build the iframe tag a site owner pastes into their page.
 *
 * `clipboard-write` is granted because viewers offer copy actions, and
 * `title` is required for the snippet to be accessible on the host page.
 */
export function buildIframeSnippet(
  src: string,
  options: { height?: number; title?: string } = {},
): string {
  const height = clampHeight(options.height ?? DEFAULT_EMBED_HEIGHT);
  const title = (options.title ?? "FileViewerHub viewer").replace(/"/g, "&quot;");
  return [
    `<iframe src="${src}"`,
    `        title="${title}"`,
    `        width="100%"`,
    `        height="${height}"`,
    `        style="border:1px solid #d4ddd9;border-radius:12px;max-width:100%"`,
    `        loading="lazy"`,
    `        allow="clipboard-write"`,
    `        referrerpolicy="no-referrer-when-downgrade"></iframe>`,
  ].join("\n");
}
