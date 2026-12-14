/* ------------------------------------------------------------------ */
/*  MIME bundle handling                                               */
/*  Selects the best safe MIME type from a bundle and normalizes data. */
/* ------------------------------------------------------------------ */

import {
  MIME_PREFERENCE,
  SAFE_MIME_TYPES,
  IMAGE_MIME_TYPES,
  MAX_IMAGE_BYTES,
  MAX_HTML_OUTPUT_SIZE,
  MAX_SVG_OUTPUT_SIZE,
} from "../constants";
import type { MimeBundle } from "../types";

export interface SelectedMime {
  mimeType: string;
  /** Normalized string data. */
  data: string;
  /** How this MIME should be rendered. */
  renderAs: "image" | "text" | "markdown" | "json" | "html" | "svg" | "blocked";
  /** Whether the data was truncated. */
  truncated: boolean;
  /** Warnings collected. */
  warnings: string[];
}

/**
 * Normalize a MIME bundle: ensure all values are strings (joining arrays).
 * Collects warnings for unexpected value types.
 */
export function normalizeMimeBundle(
  data: unknown,
  warnings: string[],
): MimeBundle {
  if (data === null || typeof data !== "object" || Array.isArray(data)) {
    warnings.push("MIME bundle is not a valid object.");
    return {};
  }
  const bundle: MimeBundle = {};
  for (const key of Object.keys(data as Record<string, unknown>)) {
    const val = (data as Record<string, unknown>)[key];
    if (typeof val === "string") {
      bundle[key] = val;
    } else if (Array.isArray(val)) {
      // Join string arrays directly (nbformat: each element may have trailing newline)
      bundle[key] = val
        .map((s) => (typeof s === "string" ? s : String(s ?? "")))
        .join("");
    } else if (val !== null && typeof val === "object") {
      // Some MIME types (e.g. application/json) store data as a JSON object
      // Keep as-is for JSON rendering
      bundle[key] = val as Record<string, unknown>;
    } else {
      bundle[key] = String(val ?? "");
    }
  }
  return bundle;
}

/**
 * Select the best safe MIME type from a bundle.
 * Does not simply select the first MIME type — uses a preference order.
 */
export function selectBestMime(bundle: MimeBundle): SelectedMime | null {
  const warnings: string[] = [];
  const availableTypes = Object.keys(bundle);

  if (availableTypes.length === 0) {
    return null;
  }

  // Try preferred types in order
  for (const preferred of MIME_PREFERENCE) {
    if (availableTypes.includes(preferred)) {
      return buildSelectedMime(preferred, bundle[preferred], warnings);
    }
  }

  // If no preferred type matched, check if any available type is safe
  for (const mimeType of availableTypes) {
    if (SAFE_MIME_TYPES[mimeType]) {
      return buildSelectedMime(mimeType, bundle[mimeType], warnings);
    }
  }

  // All types are unknown/unsupported
  warnings.push(
    `The notebook contains output types that this viewer cannot safely render (${availableTypes.join(", ")}).`,
  );
  return {
    mimeType: availableTypes[0],
    data:
      typeof bundle[availableTypes[0]] === "string"
        ? String(bundle[availableTypes[0]])
        : JSON.stringify(bundle[availableTypes[0]], null, 2),
    renderAs: "text",
    truncated: false,
    warnings,
  };
}

function buildSelectedMime(
  mimeType: string,
  raw: string | string[] | Record<string, unknown>,
  warnings: string[],
): SelectedMime {
  let data: string;
  if (typeof raw === "string") {
    data = raw;
  } else if (Array.isArray(raw)) {
    data = raw.map((s) => String(s ?? "")).join("");
  } else {
    data = JSON.stringify(raw, null, 2);
  }

  const renderAs = SAFE_MIME_TYPES[mimeType] || "text";
  const truncated = false;

  // Size checks
  if (renderAs === "image" && IMAGE_MIME_TYPES.includes(mimeType)) {
    // Estimate decoded size (base64 → bytes ≈ data.length * 0.75)
    const estimatedBytes = Math.floor(data.length * 0.75);
    if (estimatedBytes > MAX_IMAGE_BYTES) {
      warnings.push(
        `Embedded image is too large to display safely (~${(estimatedBytes / 1024 / 1024).toFixed(1)}MB).`,
      );
      return {
        mimeType,
        data: "",
        renderAs: "text",
        truncated: true,
        warnings,
      };
    }
  }

  if (renderAs === "html" && data.length > MAX_HTML_OUTPUT_SIZE) {
    warnings.push(
      `HTML output is too large to display safely. Showing as text instead.`,
    );
    return {
      mimeType,
      data,
      renderAs: "text",
      truncated: true,
      warnings,
    };
  }

  if (renderAs === "svg" && data.length > MAX_SVG_OUTPUT_SIZE) {
    warnings.push(
      `SVG output is too large to display safely. Showing as text instead.`,
    );
    return {
      mimeType,
      data,
      renderAs: "text",
      truncated: true,
      warnings,
    };
  }

  return { mimeType, data, renderAs, truncated, warnings };
}

/**
 * Create a data URL from base64 image data.
 * Returns null if the data is invalid.
 *
 * Notebook base64 image data may contain whitespace (newlines, spaces)
 * from being stored as a string array. We strip all whitespace before
 * constructing the data URL, as required by the base64 specification
 * (RFC 4648).
 *
 * Using a data URL instead of a Blob URL avoids blob lifecycle issues
 * and is more reliable for base64 image rendering.
 */
export function createImageBlobUrl(
  base64Data: string,
  mimeType: string,
): string | null {
  try {
    // Strip all whitespace (newlines, spaces, tabs, carriage returns)
    // which are valid in base64 but cause rendering to fail.
    const cleanBase64 = base64Data.replace(/\s+/g, "");
    // Validate that the cleaned string is valid base64
    if (!/^[A-Za-z0-9+/]*={0,2}$/.test(cleanBase64)) {
      return null;
    }
    return `data:${mimeType};base64,${cleanBase64}`;
  } catch {
    return null;
  }
}

/**
 * Strip ANSI escape sequences from text output.
 * Handles common CSI sequences. Does not execute escape codes.
 */
export function stripAnsi(text: string): string {
   
  return text.replace(/\x1b\[[0-9;]*[a-zA-Z]/g, "");
}
