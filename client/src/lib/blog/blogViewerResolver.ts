/**
 * Resolves viewer information for blog CTAs from the universal viewer
 * registry. Avoids duplicating viewer identity inside articles.
 */

import { universalViewerRegistry } from "@/config/viewerRegistry";

export interface ViewerCtaInfo {
  /** Viewer id without leading slash, e.g. "msg". */
  id: string;
  /** Display name, e.g. "MSG Viewer". */
  name: string;
  /** Route with leading slash, e.g. "/msg-viewer". */
  route: string;
  /** Short description from the registry. */
  description: string;
  /** Primary extension including dot, e.g. ".msg". */
  extension: string;
  /** Icon key from the registry. */
  iconKey: string;
}

/**
 * Returns true when a viewerId matches a registry viewer. Matches by:
 *   - slug without leading slash (e.g. "msg-viewer")
 *   - iconKey (e.g. "msg")
 *   - the `/{id}-viewer` slug pattern (e.g. "msg" → "/msg-viewer")
 */
export function viewerMatchesId(
  viewerId: string,
  slug: string,
  iconKey: string,
): boolean {
  const id = viewerId.toLowerCase();
  const slugNoSlash = slug.replace(/^\//, "").toLowerCase();
  if (slugNoSlash === id) return true;
  if (iconKey.toLowerCase() === id) return true;
  if (slug.toLowerCase() === `/${id}-viewer`) return true;
  return false;
}

/**
 * Resolves the primary viewer for an article from its `viewerIds`.
 * Returns the first live viewer match, or null when none resolve.
 */
export function resolvePrimaryViewer(
  viewerIds: readonly string[],
): ViewerCtaInfo | null {
  for (const id of viewerIds) {
    const match = universalViewerRegistry.find(
      (v) => v.status === "live" && viewerMatchesId(id, v.slug, v.iconKey),
    );
    if (match) {
      return {
        id: match.iconKey,
        name: match.name,
        route: match.slug,
        description: match.short,
        extension: match.extensions[0] ?? "",
        iconKey: match.iconKey,
      };
    }
  }
  return null;
}

/** Resolves all live viewers referenced by an article. */
export function resolveViewers(viewerIds: readonly string[]): ViewerCtaInfo[] {
  const results: ViewerCtaInfo[] = [];
  for (const id of viewerIds) {
    const match = universalViewerRegistry.find(
      (v) => v.status === "live" && viewerMatchesId(id, v.slug, v.iconKey),
    );
    if (match) {
      results.push({
        id: match.iconKey,
        name: match.name,
        route: match.slug,
        description: match.short,
        extension: match.extensions[0] ?? "",
        iconKey: match.iconKey,
      });
    }
  }
  return results;
}
