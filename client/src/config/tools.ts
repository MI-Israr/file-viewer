/**
 * Compatibility facade for legacy tool categories and tool lists.
 * All data is derived from the canonical viewer registry in viewerRegistry.tsx.
 */

import {
  getLiveCategories,
  getViewersByCategory,
  getLiveViewers,
  ViewerRegistryItem,
} from "./viewerRegistry";

export interface Tool {
  slug: string;
  title: string;
  path: string;
  seoAnchorText: string;
  description: string;
}

export interface ToolCategory {
  name: string;
  path?: string;
  tools: Tool[];
}

function transformViewerToTool(v: ViewerRegistryItem): Tool {
  return {
    slug: v.slug.replace(/^\//, ""),
    title: v.name,
    path: v.slug,
    seoAnchorText: v.seoAnchorText || `${v.name} Online`,
    description: v.description || v.purpose || v.short,
  };
}

export const toolCategories: ToolCategory[] = getLiveCategories().map((cat) => ({
  name: cat.label,
  path: cat.href,
  tools: getViewersByCategory(cat.id).map(transformViewerToTool),
}));

export const allTools: Tool[] = getLiveViewers().map(transformViewerToTool);
