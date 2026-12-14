/* ------------------------------------------------------------------ */
/*  Notebook parsing and normalization                                 */
/*  Converts raw JSON into a ParsedNotebook with normalized cells.    */
/* ------------------------------------------------------------------ */

import type {
  ParsedNotebook,
  NotebookCell,
  NormalizedOutput,
  NotebookMetadata,
  CellSource,
  CellAttachments,
} from "../types";
import { validateNotebook, safeJsonParse } from "./validateNotebook";
import { normalizeSource, getRawSource } from "./normalizeSource";
import { normalizeMimeBundle } from "./renderMimeBundle";
import {
  MAX_TEXT_OUTPUT_LENGTH,
  MAX_TRACEBACK_LENGTH,
  RECOGNIZED_CELL_TYPES,
} from "../constants";

/**
 * Parse a raw JSON string into a ParsedNotebook.
 * Throws user-friendly errors for invalid files.
 */
export function parseNotebook(text: string): ParsedNotebook {
  const raw = safeJsonParse(text);
  const validation = validateNotebook(raw);

  if (!validation.valid) {
    throw new Error(validation.error);
  }

  const obj = raw as Record<string, unknown>;
  const cellsRaw = obj.cells as unknown[];
  const metadata = (obj.metadata || {}) as NotebookMetadata;

  const cells: NotebookCell[] = [];
  for (let i = 0; i < cellsRaw.length; i++) {
    const cell = cellsRaw[i];
    if (cell === null || typeof cell !== "object" || Array.isArray(cell)) {
      // Create a minimal unsupported cell entry
      cells.push({
        index: i,
        cell_type: "unknown",
        source: "",
        rawSource: "",
        metadata: {},
        id: `cell-${i}`,
        warnings: ["This cell is not a valid object."],
      });
      continue;
    }
    const cellObj = cell as Record<string, unknown>;
    const cellType = String(cellObj.cell_type ?? "unknown");
    const warnings: string[] = [];

    if (!RECOGNIZED_CELL_TYPES.includes(cellType)) {
      warnings.push(`Unsupported cell type "${cellType}".`);
    }

    // Normalize source
    let source = "";
    let rawSource: CellSource = "";
    if (isValidSourceValue(cellObj.source)) {
      source = normalizeSource(cellObj.source);
      rawSource = getRawSource(cellObj.source);
    } else {
      warnings.push("Invalid source value.");
    }

    // Normalize outputs for code cells
    let outputs: NormalizedOutput[] | undefined;
    if (cellType === "code" && Array.isArray(cellObj.outputs)) {
      outputs = [];
      for (let j = 0; j < cellObj.outputs.length; j++) {
        const out = normalizeOutput(cellObj.outputs[j], i, j);
        outputs.push(out);
      }
    }

    // Execution count
    let executionCount: number | null | undefined;
    if (cellType === "code") {
      if (
        cellObj.execution_count === null ||
        typeof cellObj.execution_count === "number"
      ) {
        executionCount = cellObj.execution_count as number | null;
      }
    }

    // Attachments
    let attachments: CellAttachments | undefined;
    if (cellObj.attachments && typeof cellObj.attachments === "object") {
      attachments = cellObj.attachments as CellAttachments;
    }

    cells.push({
      index: i,
      cell_type: cellType,
      source,
      rawSource,
      executionCount,
      outputs,
      metadata: (cellObj.metadata || {}) as Record<string, unknown>,
      attachments,
      id: `cell-${i}`,
      warnings,
    });
  }

  return {
    nbformat: validation.nbformat,
    nbformat_minor: validation.nbformatMinor,
    metadata,
    cells,
    warnings: validation.warnings,
    versionSupported: validation.versionSupported,
    raw,
  };
}

/**
 * Normalize a single output object.
 */
function normalizeOutput(
  raw: unknown,
  cellIndex: number,
  outIndex: number,
): NormalizedOutput {
  const warnings: string[] = [];

  if (raw === null || typeof raw !== "object" || Array.isArray(raw)) {
    return {
      output_type: "unknown",
      warnings: ["Output is not a valid object."],
    };
  }

  const obj = raw as Record<string, unknown>;
  const outputType = String(obj.output_type ?? "unknown");

  switch (outputType) {
    case "stream": {
      let text = normalizeSource(obj.text);
      let truncated = false;
      if (text.length > MAX_TEXT_OUTPUT_LENGTH) {
        text = text.slice(0, MAX_TEXT_OUTPUT_LENGTH);
        truncated = true;
        warnings.push(
          `Stream output truncated to ${MAX_TEXT_OUTPUT_LENGTH} characters.`,
        );
      }
      return {
        output_type: "stream",
        name: typeof obj.name === "string" ? obj.name : "stdout",
        text,
        warnings,
        truncated,
      };
    }

    case "error": {
      let traceback: string[] = [];
      if (Array.isArray(obj.traceback)) {
        traceback = obj.traceback.map((t) => String(t ?? ""));
      }
      // Check total traceback length
      const totalLen = traceback.join("\n").length;
      let truncated = false;
      if (totalLen > MAX_TRACEBACK_LENGTH) {
        const joined = traceback.join("\n").slice(0, MAX_TRACEBACK_LENGTH);
        traceback = joined.split("\n");
        truncated = true;
        warnings.push(
          `Traceback truncated to ${MAX_TRACEBACK_LENGTH} characters.`,
        );
      }
      return {
        output_type: "error",
        ename: String(obj.ename ?? "Unknown"),
        evalue: String(obj.evalue ?? ""),
        traceback,
        warnings,
        truncated,
      };
    }

    case "execute_result":
    case "display_data": {
      const data = normalizeMimeBundle(obj.data, warnings);
      return {
        output_type: outputType,
        data,
        metadata: (obj.metadata || {}) as Record<string, unknown>,
        executionCount:
          outputType === "execute_result"
            ? (obj.execution_count as number | null | undefined)
            : undefined,
        warnings,
      };
    }

    default:
      return {
        output_type: outputType,
        warnings: [`Unsupported output type "${outputType}".`],
        metadata: (obj.metadata || {}) as Record<string, unknown>,
      };
  }
}

/**
 * Check if a source value is valid (string or array of strings).
 */
function isValidSourceValue(source: unknown): boolean {
  if (typeof source === "string") return true;
  if (Array.isArray(source)) {
    return source.every((s) => typeof s === "string");
  }
  return false;
}
