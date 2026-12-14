import React from "react";
import {
  ViewerRegistryItem,
  ViewerCategory,
  ViewerSampleFile,
  ViewerLimits,
  VIEWER_CATEGORIES,
  universalViewerRegistry,
} from "./viewerRegistryData";
import { VIEWER_ICONS } from "./viewerIcons";
import {
  resolveGlobalViewerForFile,
  resolveViewerForFile,
  isLikelyMbox,
  isLikelyGeoJson,
  isLikelyHar,
  isLikelyFit,
  FileRoutingInput,
} from "./viewerRouting";

// Re-export all core types, data, icons and routing resolvers
export * from "./viewerRegistryData";
export * from "./viewerIcons";
export * from "./viewerRouting";

/* ------------------------------------------------------------------ */
/*  Central Selectors                                                 */
/* ------------------------------------------------------------------ */

/** Return all viewers in the registry regardless of status. */
export function getAllViewers(): ViewerRegistryItem[] {
  return universalViewerRegistry;
}

/** Return only viewers marked as "live". */
export function getLiveViewers(): ViewerRegistryItem[] {
  return universalViewerRegistry.filter((v) => v.status === "live");
}

/** Return only viewers marked as "soon". */
export function getSoonViewers(): ViewerRegistryItem[] {
  return universalViewerRegistry.filter((v) => v.status === "soon");
}

/** Return coming soon viewers for a specific category. */
export function getSoonViewersByCategory(
  categoryKey: string,
): ViewerRegistryItem[] {
  return universalViewerRegistry.filter(
    (v) => v.status === "soon" && v.categoryKey === categoryKey,
  );
}

/** Get a viewer by its unique id (e.g. "csv", "sqlite", "mbox"). */
export function getViewerById(id: string): ViewerRegistryItem | undefined {
  const norm = id.toLowerCase().trim();
  return universalViewerRegistry.find(
    (v) =>
      v.id.toLowerCase() === norm ||
      v.iconKey.toLowerCase() === norm ||
      v.slug
        .replace(/^\//, "")
        .replace(/-viewer$/, "")
        .toLowerCase() === norm,
  );
}

/** Get a viewer by its route slug (e.g. "/csv-viewer" or "csv-viewer"). */
export function getViewerBySlug(slug: string): ViewerRegistryItem | undefined {
  const norm = slug.startsWith("/")
    ? slug.toLowerCase()
    : `/${slug.toLowerCase()}`;
  return universalViewerRegistry.find((v) => v.slug.toLowerCase() === norm);
}

/** Alias for getViewerBySlug to match href queries. */
export function getViewerByHref(href: string): ViewerRegistryItem | undefined {
  return getViewerBySlug(href);
}

/** Get a viewer by any displayed extension (e.g. "csv", ".csv", "json"). */
export function getViewerByExtension(
  ext: string,
): ViewerRegistryItem | undefined {
  const norm = ext.toLowerCase().replace(/^\./, "").trim();
  return universalViewerRegistry.find(
    (v) =>
      v.status === "live" &&
      v.extensions.some((e) => e.toLowerCase().replace(/^\./, "") === norm),
  );
}

/** Get a viewer strictly by safe routing extension (e.g. ".csv", ".gpx"). */
export function getViewerByRoutingExtension(
  ext: string,
): ViewerRegistryItem | undefined {
  const norm = ext.toLowerCase().replace(/^\./, "").trim();
  return universalViewerRegistry.find(
    (v) =>
      v.status === "live" &&
      v.routingExtensions.some(
        (e) => e.toLowerCase().replace(/^\./, "") === norm,
      ),
  );
}

/** Get all live viewers belonging to a specific category key. */
export function getViewersByCategory(
  categoryKey: string,
): ViewerRegistryItem[] {
  if (categoryKey === "all") return getLiveViewers();
  if (categoryKey === "popular") return getPopularViewers();
  return universalViewerRegistry.filter(
    (v) => v.status === "live" && v.categoryKey === categoryKey,
  );
}

/** Get viewers configured to display in navigation (status === live && showInNavigation !== false). */
export function getNavigationViewers(): ViewerRegistryItem[] {
  return universalViewerRegistry.filter(
    (v) => v.status === "live" && v.showInNavigation !== false,
  );
}

/** Get curated popular viewers sorted by popularRank. */
export function getPopularViewers(limit?: number): ViewerRegistryItem[] {
  const list = universalViewerRegistry
    .filter((v) => v.status === "live" && v.popularRank !== undefined)
    .sort((a, b) => (a.popularRank ?? 999) - (b.popularRank ?? 999));
  return typeof limit === "number" ? list.slice(0, limit) : list;
}

/** Get viewers configured for dedicated hero extension badges. */
export function getHeroBadgeViewers(): ViewerRegistryItem[] {
  return universalViewerRegistry
    .filter((v) => v.status === "live" && v.showInHeroBadge === true)
    .sort((a, b) => (a.heroBadgeRank ?? 999) - (b.heroBadgeRank ?? 999));
}

/** Get viewers configured for footer columns. */
export function getFooterViewers(): ViewerRegistryItem[] {
  return universalViewerRegistry.filter(
    (v) => v.status === "live" && v.showInFooter !== false,
  );
}

/** Get viewers configured for toolbox display. */
export function getToolboxViewers(): ViewerRegistryItem[] {
  return universalViewerRegistry.filter(
    (v) => v.status === "live" && v.showInToolbox !== false,
  );
}

/** Get viewers configured for global dropzone accept handling. */
export function getGlobalDropzoneViewers(): ViewerRegistryItem[] {
  return universalViewerRegistry.filter(
    (v) => v.status === "live" && v.showInGlobalDropzone !== false,
  );
}

/** Get all unique supported extensions across live viewers (with leading dots). */
export function getSupportedExtensions(): string[] {
  const set = new Set<string>();
  getLiveViewers().forEach((v) => {
    v.extensions.forEach((e) =>
      set.add(
        e.toLowerCase().startsWith(".")
          ? e.toLowerCase()
          : `.${e.toLowerCase()}`,
      ),
    );
  });
  return Array.from(set).sort();
}

/** Get all unique safe routing extensions across live viewers (with leading dots). */
export function getRoutingExtensions(): string[] {
  const set = new Set<string>();
  getLiveViewers().forEach((v) => {
    v.routingExtensions.forEach((e) =>
      set.add(
        e.toLowerCase().startsWith(".")
          ? e.toLowerCase()
          : `.${e.toLowerCase()}`,
      ),
    );
  });
  return Array.from(set).sort();
}

/** Get all unique routing extensions for global dropzone viewers. */
export function getGlobalRoutingExtensions(): string[] {
  const set = new Set<string>();
  getGlobalDropzoneViewers().forEach((v) => {
    v.routingExtensions.forEach((e) =>
      set.add(
        e.toLowerCase().startsWith(".")
          ? e.toLowerCase()
          : `.${e.toLowerCase()}`,
      ),
    );
  });
  return Array.from(set).sort();
}

/** Get all live categories (excluding virtual "popular" tab). */
export function getLiveCategories(): ViewerCategory[] {
  return VIEWER_CATEGORIES.filter((c) => c.id !== "popular");
}

/** Get a category by its id. */
export function getCategoryById(id: string): ViewerCategory | undefined {
  return VIEWER_CATEGORIES.find((c) => c.id === id);
}

export type ViewerSearchScope =
  | "all"
  | "navigation"
  | "toolbox"
  | "global-dropzone";

export interface SearchViewerOptions {
  categoryKey?: string;
  scope?: ViewerSearchScope;
}

/** Calculate viewer count for a given category with optional scope. */
export function getCategoryViewerCount(
  categoryKey: string,
  scope: ViewerSearchScope = "all",
): number {
  let list: ViewerRegistryItem[];
  switch (scope) {
    case "navigation":
      list = getNavigationViewers();
      break;
    case "toolbox":
      list = getToolboxViewers();
      break;
    case "global-dropzone":
      list = getGlobalDropzoneViewers();
      break;
    default:
      list = getLiveViewers();
  }

  if (categoryKey === "all") return list.length;
  if (categoryKey === "popular") {
    return list.filter((v) => v.popularRank !== undefined).length;
  }
  return list.filter((v) => v.categoryKey === categoryKey).length;
}

/** Search viewers by text query across names, descriptions, extensions, aliases, and categories. */
export function searchViewers(
  query: string,
  categoryKeyOrOptions?: string | SearchViewerOptions,
): ViewerRegistryItem[] {
  let categoryKey: string | undefined;
  let scope: ViewerSearchScope = "all";

  if (typeof categoryKeyOrOptions === "string") {
    categoryKey = categoryKeyOrOptions;
  } else if (categoryKeyOrOptions && typeof categoryKeyOrOptions === "object") {
    categoryKey = categoryKeyOrOptions.categoryKey;
    scope = categoryKeyOrOptions.scope || "all";
  }

  let list: ViewerRegistryItem[];
  switch (scope) {
    case "navigation":
      list = getNavigationViewers();
      break;
    case "toolbox":
      list = getToolboxViewers();
      break;
    case "global-dropzone":
      list = getGlobalDropzoneViewers();
      break;
    default:
      list = getLiveViewers();
  }

  if (categoryKey && categoryKey !== "all") {
    if (categoryKey === "popular") {
      list = list
        .filter((v) => v.popularRank !== undefined)
        .sort((a, b) => (a.popularRank ?? 999) - (b.popularRank ?? 999));
    } else {
      list = list.filter((v) => v.categoryKey === categoryKey);
    }
  }

  const q = query.trim().toLowerCase();
  if (!q) return list;

  const qExt = q.replace(/^\./, "");
  return list.filter((v) => {
    const matchName = v.name.toLowerCase().includes(q);
    const matchShort = v.short.toLowerCase().includes(q);
    const matchPurpose = v.purpose?.toLowerCase().includes(q) ?? false;
    const matchDesc = v.description?.toLowerCase().includes(q) ?? false;
    const matchExt = v.extensions.some((ext) =>
      ext.toLowerCase().replace(/^\./, "").includes(qExt),
    );
    const matchAliases = v.aliases.some((a) => a.toLowerCase().includes(q));
    const matchSearchTerms = v.searchTerms.some((st) =>
      st.toLowerCase().includes(q),
    );
    const matchCapabilities =
      v.capabilities?.some((cap) => cap.toLowerCase().includes(q)) ?? false;
    const matchCategory =
      VIEWER_CATEGORIES.find((c) => c.id === v.categoryKey)
        ?.label.toLowerCase()
        .includes(q) ?? false;

    return (
      matchName ||
      matchShort ||
      matchPurpose ||
      matchDesc ||
      matchExt ||
      matchAliases ||
      matchSearchTerms ||
      matchCapabilities ||
      matchCategory
    );
  });
}

/** Scoped search specifically for Navigation menus (MegaMenu & MobileDrawer). */
export function searchNavigationViewers(
  query: string,
  categoryKey?: string,
): ViewerRegistryItem[] {
  return searchViewers(query, { categoryKey, scope: "navigation" });
}

/** Scoped search specifically for Toolbox section. */
export function searchToolboxViewers(
  query: string,
  categoryKey?: string,
): ViewerRegistryItem[] {
  return searchViewers(query, { categoryKey, scope: "toolbox" });
}

export interface CategoryFormatCard {
  ext: string;
  slug: string;
  title: string;
  path: string;
  icon: React.ReactNode;
  description: string;
  isAvailable?: boolean;
}

/** Helper to generate format cards for Category Hub pages from canonical data */
export function getCategoryFormatCards(
  categoryKey: string,
  includeSoon = false,
): CategoryFormatCard[] {
  const liveCards: CategoryFormatCard[] = getViewersByCategory(categoryKey).map(
    (v) => ({
      ext: v.extensions.map((e) => e.toUpperCase()).join(" / "),
      slug: v.slug.replace(/^\//, ""),
      title: v.name,
      path: v.slug,
      icon: VIEWER_ICONS[v.iconKey] || VIEWER_ICONS.eml,
      description: v.description || v.purpose || v.short,
      isAvailable: true,
    }),
  );

  if (!includeSoon) return liveCards;

  const soonCards: CategoryFormatCard[] = getSoonViewersByCategory(
    categoryKey,
  ).map((v) => ({
    ext: v.extensions.map((e) => e.toUpperCase()).join(" / "),
    slug: v.slug.replace(/^\//, ""),
    title: v.name,
    path: "#",
    icon: VIEWER_ICONS.hourglass || VIEWER_ICONS.eml,
    description: v.description || v.purpose || v.short,
    isAvailable: false,
  }));

  return [...liveCards, ...soonCards];
}

/** Helper to generate dynamic 'Browse Other Categories' cross-links */
export function getOtherCategoryHubs(currentHref: string) {
  return getLiveCategories()
    .filter((cat) => Boolean(cat.href) && cat.href !== currentHref)
    .map((cat) => {
      const count = getCategoryViewerCount(cat.id);
      return {
        title: cat.label,
        path: cat.href!,
        count: `${count} ${count === 1 ? "tool" : "tools"}`,
        desc: cat.toolsDescription || "",
      };
    });
}
