/* ------------------------------------------------------------------ */
/*  Notebook search                                                    */
/*  Searches Markdown source, code source, raw-cell source and        */
/*  safe text outputs. Case-insensitive by default.                   */
/* ------------------------------------------------------------------ */

import type { ParsedNotebook, NotebookCell, NormalizedOutput } from "../types";

export interface SearchMatch {
  cellIndex: number;
  /** "source" or "output" */
  location: "source" | "output";
  /** Output index when location is "output". */
  outputIndex?: number;
  /** Character offset within the searched text. */
  offset: number;
  /** Length of the match. */
  length: number;
  /** A snippet of surrounding text for context. */
  snippet: string;
}

export interface SearchResult {
  query: string;
  matches: SearchMatch[];
  totalMatches: number;
}

/**
 * Search the notebook for a query string.
 * Searches Markdown source, code source, raw-cell source and safe text outputs.
 * Case-insensitive by default.
 */
export function searchNotebook(
  notebook: ParsedNotebook,
  query: string,
  options: { includeOutputs?: boolean; caseSensitive?: boolean } = {},
): SearchResult {
  const { includeOutputs = true, caseSensitive = false } = options;
  const trimmedQuery = query.trim();

  if (!trimmedQuery) {
    return { query, matches: [], totalMatches: 0 };
  }

  const matches: SearchMatch[] = [];
  const flags = caseSensitive ? "g" : "gi";
  let regex: RegExp;
  try {
    regex = new RegExp(escapeRegex(trimmedQuery), flags);
  } catch {
    return { query, matches: [], totalMatches: 0 };
  }

  for (const cell of notebook.cells) {
    // Search cell source
    searchInText(cell.source, regex, (offset, length, snippet) => {
      matches.push({
        cellIndex: cell.index,
        location: "source",
        offset,
        length,
        snippet,
      });
    });

    // Search safe text outputs
    if (includeOutputs && cell.outputs) {
      for (let i = 0; i < cell.outputs.length; i++) {
        const output = cell.outputs[i];
        const text = getOutputSearchText(output);
        if (text) {
          searchInText(text, regex, (offset, length, snippet) => {
            matches.push({
              cellIndex: cell.index,
              location: "output",
              outputIndex: i,
              offset,
              length,
              snippet,
            });
          });
        }
      }
    }
  }

  return { query, matches, totalMatches: matches.length };
}

/**
 * Get searchable text from an output.
 * Only searches safe text outputs — does not decode binary image data.
 */
function getOutputSearchText(output: NormalizedOutput): string {
  switch (output.output_type) {
    case "stream":
      return output.text || "";
    case "error":
      return [
        output.ename || "",
        output.evalue || "",
        ...(output.traceback || []),
      ].join("\n");
    case "execute_result":
    case "display_data": {
      if (!output.data) return "";
      // Search text/plain and text/markdown content
      const parts: string[] = [];
      if (typeof output.data["text/plain"] === "string") {
        parts.push(output.data["text/plain"]);
      }
      if (typeof output.data["text/markdown"] === "string") {
        parts.push(output.data["text/markdown"]);
      }
      return parts.join("\n");
    }
    default:
      return "";
  }
}

function searchInText(
  text: string,
  regex: RegExp,
  onMatch: (offset: number, length: number, snippet: string) => void,
) {
  if (!text) return;
  let match: RegExpExecArray | null;
  // Reset regex lastIndex
  regex.lastIndex = 0;
  while ((match = regex.exec(text)) !== null) {
    const offset = match.index;
    const length = match[0].length;
    const snippetStart = Math.max(0, offset - 30);
    const snippetEnd = Math.min(text.length, offset + length + 30);
    const snippet = text.slice(snippetStart, snippetEnd);
    onMatch(offset, length, snippet);
    // Prevent infinite loop on zero-length matches
    if (match.index === regex.lastIndex) {
      regex.lastIndex++;
    }
  }
}

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Generate a stable internal ID for a cell from its heading text.
 */
export function generateHeadingId(
  text: string,
  existingIds: Set<string>,
): string {
  const base =
    text
      .toLowerCase()
      .replace(/[^\w\s-]/g, "")
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 50) || "heading";
  let id = base;
  let counter = 1;
  while (existingIds.has(id)) {
    id = `${base}-${counter}`;
    counter++;
  }
  existingIds.add(id);
  return id;
}
