/**
 * Geospatial viewer configuration and helpers.
 * Global identity and routing resolve through canonical viewerRegistry.tsx.
 */

import {
  getViewersByCategory,
  getViewerByRoutingExtension,
  ViewerRegistryItem,
} from "./viewerRegistry";

export interface GeoViewerConfig {
  name: string;
  shortName: string;
  route: string;
  extensions: string[];
  mimeTypes: string[];
  category: string;
  description: string;
  sampleFile: string;
  parser: "gpx" | "kml" | "kmz" | "geojson";
  status: "live";
}

function transformToGeoConfig(v: ViewerRegistryItem): GeoViewerConfig {
  return {
    name: v.name,
    shortName: v.name,
    route: v.slug,
    extensions: v.extensions,
    mimeTypes: v.mimeTypes || [],
    category: "Maps & GPS",
    description: v.short,
    sampleFile: typeof v.sampleFile === "object" ? v.sampleFile.url : "",
    parser: (v.id as "gpx" | "kml" | "kmz" | "geojson") || "gpx",
    status: "live",
  };
}

export const geoViewerRegistry: GeoViewerConfig[] =
  getViewersByCategory("maps").map(transformToGeoConfig);

/** Map file extension (lowercase, with or without dot) → viewer route. */
export function getGeoRouteForExtension(ext: string): string | null {
  const viewer = getViewerByRoutingExtension(ext);
  if (viewer && viewer.categoryKey === "maps") {
    return viewer.slug;
  }
  return null;
}

/** Get related viewers for a given route (excludes self). */
export function getRelatedGeoViewers(route: string): GeoViewerConfig[] {
  return geoViewerRegistry.filter((v) => v.route !== route);
}
