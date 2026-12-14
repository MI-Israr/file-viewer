/* ------------------------------------------------------------------ */
/*  Source normalization for notebook cells                           */
/*  Converts string | string[] into a single display string.          */
/* ------------------------------------------------------------------ */

import type { CellSource } from "../types";

/**
 * Normalize a notebook cell source value (which may be a string or an
 * array of strings) into a single display string.
 *
 * - Preserves line breaks, indentation, Unicode and tabs.
 * - Does not trim meaningful whitespace.
 * - Does not alter code or Markdown source.
 * - Does not execute or evaluate the source.
 */
export function normalizeSource(source: unknown): string {
  if (source == null) return "";
  if (typeof source === "string") return source;
  if (Array.isArray(source)) {
    // Join array elements directly — the nbformat spec says each element
    // already contains its trailing newline when present, so we do NOT
    // add extra newlines.
    return source
      .map((line) => (typeof line === "string" ? line : String(line ?? "")))
      .join("");
  }
  // Fallback for unexpected types — convert to string without executing.
  return String(source);
}

/**
 * Check whether a source value is valid (string or array of strings).
 */
export function isValidSource(source: unknown): boolean {
  if (typeof source === "string") return true;
  if (Array.isArray(source)) {
    return source.every((s) => typeof s === "string");
  }
  return false;
}

/**
 * Get the original raw source value for inspection.
 * Avoids storing unnecessary duplicate copies.
 */
export function getRawSource(source: unknown): CellSource {
  if (typeof source === "string") return source;
  if (Array.isArray(source)) return source as string[];
  return "";
}
