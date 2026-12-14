/* ------------------------------------------------------------------ */
/*  Notebook schema validation                                        */
/*  Validates the internal structure after JSON.parse.                */
/* ------------------------------------------------------------------ */

import {
  SUPPORTED_NBFORMAT,
  SUPPORTED_NBFORMAT_MINOR_MIN,
  SUPPORTED_NBFORMAT_MINOR_MAX,
  RECOGNIZED_CELL_TYPES,
  RECOGNIZED_OUTPUT_TYPES,
  MAX_METADATA_DEPTH,
} from "../constants";
import { isValidSource } from "./normalizeSource";
import type { ParsedNotebook } from "../types";

export interface ValidationResult {
  valid: boolean;
  error?: string;
  warnings: string[];
  nbformat: number;
  nbformatMinor: number;
  versionSupported: boolean;
}

/**
 * Validate that a parsed JSON object is a Jupyter Notebook.
 * Does not validate the file using the .ipynb extension alone.
 */
export function validateNotebook(raw: unknown): ValidationResult {
  const warnings: string[] = [];

  // 1. Top-level value must be an object
  if (raw === null || typeof raw !== "object" || Array.isArray(raw)) {
    return {
      valid: false,
      error: "This JSON file does not appear to be a Jupyter Notebook.",
      warnings,
      nbformat: -1,
      nbformatMinor: -1,
      versionSupported: false,
    };
  }

  const obj = raw as Record<string, unknown>;

  // 2. nbformat must be a valid number
  if (typeof obj.nbformat !== "number" || !Number.isFinite(obj.nbformat)) {
    return {
      valid: false,
      error:
        "This JSON file does not appear to be a Jupyter Notebook (missing or invalid nbformat).",
      warnings,
      nbformat: -1,
      nbformatMinor: -1,
      versionSupported: false,
    };
  }

  const nbformat = obj.nbformat;

  // 3. nbformat_minor must be a valid number when present
  let nbformatMinor = 0;
  if (obj.nbformat_minor !== undefined) {
    if (
      typeof obj.nbformat_minor !== "number" ||
      !Number.isFinite(obj.nbformat_minor)
    ) {
      return {
        valid: false,
        error:
          "This JSON file does not appear to be a Jupyter Notebook (invalid nbformat_minor).",
        warnings,
        nbformat,
        nbformatMinor: -1,
        versionSupported: false,
      };
    }
    nbformatMinor = obj.nbformat_minor;
  }

  // 4. cells must be an array
  if (!Array.isArray(obj.cells)) {
    return {
      valid: false,
      error: "The notebook is missing its cells array.",
      warnings,
      nbformat,
      nbformatMinor,
      versionSupported: false,
    };
  }

  // 5. Check version support
  const versionSupported =
    nbformat === SUPPORTED_NBFORMAT &&
    nbformatMinor >= SUPPORTED_NBFORMAT_MINOR_MIN &&
    nbformatMinor <= SUPPORTED_NBFORMAT_MINOR_MAX;

  if (!versionSupported) {
    warnings.push(
      `Notebook format ${nbformat}.${nbformatMinor} is not fully supported. FileViewerHub supports format ${SUPPORTED_NBFORMAT}.${SUPPORTED_NBFORMAT_MINOR_MIN}–${SUPPORTED_NBFORMAT_MINOR_MAX}.`,
    );
  }

  // 6. Validate each cell is an object with a recognized or safely handled cell_type
  for (let i = 0; i < obj.cells.length; i++) {
    const cell = obj.cells[i];
    if (cell === null || typeof cell !== "object" || Array.isArray(cell)) {
      warnings.push(`Cell ${i} is not a valid object.`);
      continue;
    }
    const cellObj = cell as Record<string, unknown>;
    if (!RECOGNIZED_CELL_TYPES.includes(String(cellObj.cell_type))) {
      warnings.push(
        `Cell ${i} has an unrecognized cell_type "${String(cellObj.cell_type)}". It will be shown as an unsupported cell.`,
      );
    }
    if (!isValidSource(cellObj.source)) {
      warnings.push(`Cell ${i} contains an invalid source value.`);
    }
    // Validate outputs for code cells
    if (cellObj.cell_type === "code" && cellObj.outputs !== undefined) {
      if (!Array.isArray(cellObj.outputs)) {
        warnings.push(`Cell ${i} has invalid outputs (not an array).`);
      } else {
        for (let j = 0; j < cellObj.outputs.length; j++) {
          const out = cellObj.outputs[j];
          if (out === null || typeof out !== "object" || Array.isArray(out)) {
            warnings.push(`Cell ${i} output ${j} is not a valid object.`);
            continue;
          }
          const outObj = out as Record<string, unknown>;
          if (!RECOGNIZED_OUTPUT_TYPES.includes(String(outObj.output_type))) {
            warnings.push(
              `Cell ${i} output ${j} has an unrecognized output_type "${String(outObj.output_type)}".`,
            );
          }
        }
      }
    }
  }

  // 7. Check metadata nesting depth
  if (obj.metadata !== undefined) {
    const depth = measureDepth(obj.metadata);
    if (depth > MAX_METADATA_DEPTH) {
      warnings.push(
        `Metadata nesting depth (${depth}) exceeds the safe limit (${MAX_METADATA_DEPTH}). Deeply nested values may be truncated.`,
      );
    }
  }

  return {
    valid: true,
    warnings,
    nbformat,
    nbformatMinor,
    versionSupported,
  };
}

/**
 * Measure the nesting depth of an object/array.
 */
function measureDepth(value: unknown, current = 0): number {
  if (current > 200) return current; // hard safety cap
  if (value === null || typeof value !== "object") return current;
  if (Array.isArray(value)) {
    let max = current;
    for (const item of value) {
      const d = measureDepth(item, current + 1);
      if (d > max) max = d;
    }
    return max;
  }
  let max = current;
  for (const key of Object.keys(value as Record<string, unknown>)) {
    const d = measureDepth(
      (value as Record<string, unknown>)[key],
      current + 1,
    );
    if (d > max) max = d;
  }
  return max;
}

/**
 * Check if a string is valid JSON and return the parsed value or throw
 * a user-friendly error.
 */
export function safeJsonParse(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch (err: any) {
    // Provide a useful error without exposing the stack trace
    const msg = err?.message || "Unknown JSON parse error";
    throw new Error(`This file does not contain valid JSON. ${msg}`);
  }
}
