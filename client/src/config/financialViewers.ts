/**
 * Financial viewer configuration and helpers.
 * Global identity and routing resolve through canonical viewerRegistry.tsx.
 */

import {
  getViewersByCategory,
  getViewerByRoutingExtension,
  getViewerBySlug,
  ViewerRegistryItem,
} from "./viewerRegistry";

export type FinancialParser = "ofx-family" | "qif";
export type FinancialVariant = "qbo" | "ofx" | "qfx" | "qif";

export interface FinancialViewerConfig {
  name: string;
  fullName: string;
  route: string;
  extensions: string[];
  category: string;
  engine: string;
  parser: FinancialParser;
  variant: FinancialVariant;
  sampleFile: string;
  status: "live";
}

const FINANCIAL_METADATA: Record<
  string,
  {
    fullName: string;
    parser: FinancialParser;
  }
> = {
  "/qbo-viewer": {
    fullName: "QuickBooks Web Connect File Viewer",
    parser: "ofx-family",
  },
  "/ofx-viewer": {
    fullName: "Open Financial Exchange Viewer",
    parser: "ofx-family",
  },
  "/qfx-viewer": {
    fullName: "Quicken Web Connect File Viewer",
    parser: "ofx-family",
  },
  "/qif-viewer": {
    fullName: "Quicken Interchange Format Viewer",
    parser: "qif",
  },
};

function transformToFinancialConfig(v: ViewerRegistryItem): FinancialViewerConfig {
  const meta = FINANCIAL_METADATA[v.slug] || {
    fullName: v.name,
    parser: (v.id === "qif" ? "qif" : "ofx-family") as FinancialParser,
  };

  return {
    name: v.name,
    fullName: meta.fullName,
    route: v.slug,
    extensions: v.extensions,
    category: "Finance & Accounting",
    engine: "financial-file-viewer",
    parser: meta.parser,
    variant: (v.id as FinancialVariant) || "ofx",
    sampleFile: typeof v.sampleFile === "object" ? v.sampleFile.url : "",
    status: "live",
  };
}

export const financialViewerRegistry: FinancialViewerConfig[] =
  getViewersByCategory("finance").map(transformToFinancialConfig);

/** Map file extension (lowercase, with or without dot) → viewer route. */
export function getFinancialRouteForExtension(ext: string): string | null {
  const viewer = getViewerByRoutingExtension(ext);
  if (viewer && viewer.categoryKey === "finance") {
    return viewer.slug;
  }
  return null;
}

/** Get related financial viewers for a given route (excludes self). */
export function getRelatedFinancialViewers(
  route: string,
): FinancialViewerConfig[] {
  return financialViewerRegistry.filter((v) => v.route !== route);
}

/** Get a viewer config by route. */
export function getFinancialViewer(
  route: string,
): FinancialViewerConfig | undefined {
  return financialViewerRegistry.find((v) => v.route === route);
}

/** Get all supported extensions across all financial viewers. */
export function getAllFinancialExtensions(): string[] {
  return financialViewerRegistry.flatMap((v) => v.extensions);
}
