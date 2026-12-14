/**
 * Blog lib barrel. Import from `@/lib/blog`.
 *
 * Note: `getPostsByCategory` and `getPostsByViewerId` are exported from both
 * blogLoader (loads from disk) and blogRelationships (pure functions over a
 * passed array). We re-export the loader versions here; import the
 * relationships versions directly from `@/lib/blog/blogRelationships` when
 * you need to pass a pre-loaded array.
 */

export * from "./blogTypes";
export * from "./blogHelpers";
export * from "./blogLoader";
export * from "./blogValidation";
export {
  getRelatedPosts,
  getGuidesForCategoryPage,
  resolveCategoryHub,
  normalizeCategoryId,
  type CategoryHubLink,
} from "./blogRelationships";
export * from "./blogStructuredData";
export * from "./blogMetadata";
export * from "./blogViewerResolver";
