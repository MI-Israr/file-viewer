/* ------------------------------------------------------------------ */
/*  Export utilities for IPYNB Viewer                                  */
/*  Generates safe static HTML, Markdown, and code exports locally.   */
/* ------------------------------------------------------------------ */

import type { ParsedNotebook, NotebookCell } from "../types";
import {
  sanitizeHtml,
  safeExternalLinks,
  blockRemoteImages,
  escapeHtml,
} from "./sanitizeNotebookContent";
import { selectBestMime } from "./renderMimeBundle";
import {
  LANGUAGE_FILE_EXTENSIONS,
  SAFETY_NOTICE,
  REMOTE_IMAGE_BLOCKED_TEXT,
  HTML_OUTPUT_WARNING,
  JS_OUTPUT_BLOCKED_TEXT,
  WIDGET_OUTPUT_BLOCKED_TEXT,
  INTERACTIVE_OUTPUT_BLOCKED_TEXT,
} from "../constants";
import { renderMarkdownSync } from "./markdownRenderer";

/**
 * Detect the programming language from notebook metadata.
 */
export function detectLanguage(notebook: ParsedNotebook): string {
  const langInfo = notebook.metadata?.language_info;
  if (langInfo?.name) return String(langInfo.name).toLowerCase();
  const kernelspec = notebook.metadata?.kernelspec;
  if (kernelspec?.language) return String(kernelspec.language).toLowerCase();
  if (kernelspec?.name) {
    const name = String(kernelspec.name).toLowerCase();
    // Common kernel name patterns
    if (name.includes("python")) return "python";
    if (name.includes("ir") || name === "r") return "r";
    if (name.includes("julia")) return "julia";
  }
  return "python"; // Default fallback
}

/**
 * Get the file extension for code export based on detected language.
 */
export function getCodeFileExtension(language: string): string {
  return LANGUAGE_FILE_EXTENSIONS[language.toLowerCase()] || "txt";
}

/**
 * Export notebook as a safe static HTML preview.
 * Never includes executable notebook code or active JavaScript outputs.
 */
export function exportNotebookHtml(
  notebook: ParsedNotebook,
  fileName: string,
): string {
  const language = detectLanguage(notebook);
  const cellsHtml: string[] = [];

  for (const cell of notebook.cells) {
    cellsHtml.push(renderCellForExport(cell, language));
  }

  const kernelName = notebook.metadata?.kernelspec?.name || "Not specified";
  const displayName =
    notebook.metadata?.kernelspec?.display_name || "Not specified";
  const langName = notebook.metadata?.language_info?.name || "Unknown";
  const langVersion =
    notebook.metadata?.language_info?.version || "Not available";

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${escapeHtml(fileName)} – Static HTML Preview</title>
<style>
  body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; max-width: 900px; margin: 0 auto; padding: 1.5rem; color: #1a1a1a; line-height: 1.6; }
  .safety-notice { background: #e8f5e9; border: 1px solid #4caf50; border-radius: 8px; padding: 0.75rem 1rem; margin-bottom: 1.5rem; font-size: 0.875rem; }
  .notebook-meta { background: #f5f5f5; border-radius: 8px; padding: 1rem; margin-bottom: 1.5rem; font-size: 0.85rem; }
  .notebook-meta dt { font-weight: bold; display: inline; }
  .notebook-meta dd { display: inline; margin-left: 0.5rem; }
  .notebook-meta dl { margin: 0; display: grid; grid-template-columns: auto 1fr; gap: 0.25rem 1rem; }
  .cell { margin-bottom: 1.5rem; border-left: 3px solid #ddd; padding-left: 1rem; }
  .cell.code { border-left-color: #4caf50; }
  .cell.markdown { border-left-color: #2196f3; }
  .cell.raw { border-left-color: #ff9800; }
  .cell-label { font-size: 0.75rem; color: #666; text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 0.5rem; }
  .cell-source { background: #f8f8f8; border: 1px solid #e0e0e0; border-radius: 4px; padding: 0.75rem; overflow-x: auto; font-family: 'Courier New', monospace; font-size: 0.85rem; white-space: pre; }
  .cell-output { margin-top: 0.5rem; background: #fafafa; border: 1px solid #e0e0e0; border-radius: 4px; padding: 0.75rem; }
  .output-stream { font-family: monospace; font-size: 0.85rem; white-space: pre-wrap; }
  .output-error { color: #d32f2f; font-family: monospace; font-size: 0.85rem; white-space: pre-wrap; }
  .output-blocked { padding: 0.5rem; background: #fff3e0; border: 1px dashed #ff9800; border-radius: 4px; font-size: 0.8rem; color: #e65100; }
  .output-image img { max-width: 100%; height: auto; border-radius: 4px; }
  .remote-image-blocked { padding: 0.75rem; border: 1px dashed #ccc; border-radius: 0.5rem; color: #666; font-size: 0.85rem; text-align: center; }
  h1, h2, h3, h4, h5, h6 { margin-top: 1.5rem; }
  pre { background: #f8f8f8; padding: 0.75rem; border-radius: 4px; overflow-x: auto; }
  code { font-family: 'Courier New', monospace; }
  table { border-collapse: collapse; width: 100%; }
  th, td { border: 1px solid #ddd; padding: 0.5rem; }
  th { background: #f5f5f5; }
</style>
</head>
<body>
<div class="safety-notice">${escapeHtml(SAFETY_NOTICE)}</div>
<h1>${escapeHtml(fileName)}</h1>
<div class="notebook-meta">
<dl>
<dt>Format:</dt><dd>${notebook.nbformat}.${notebook.nbformat_minor}</dd>
<dt>Kernel:</dt><dd>${escapeHtml(kernelName)}</dd>
<dt>Display name:</dt><dd>${escapeHtml(displayName)}</dd>
<dt>Language:</dt><dd>${escapeHtml(langName)} ${escapeHtml(langVersion)}</dd>
<dt>Total cells:</dt><dd>${notebook.cells.length}</dd>
</dl>
</div>
${cellsHtml.join("\n")}
</body>
</html>`;
}

function renderCellForExport(cell: NotebookCell, language: string): string {
  const cellType = cell.cell_type;
  const label = `Cell ${cell.index + 1} – ${cellType}${cell.executionCount != null ? ` (execution count: ${cell.executionCount})` : ""}`;

  if (cellType === "markdown") {
    const rendered = renderMarkdownSync(cell.source);
    const sanitized = safeExternalLinks(
      blockRemoteImages(sanitizeHtml(rendered), REMOTE_IMAGE_BLOCKED_TEXT),
    );
    return `<div class="cell markdown"><div class="cell-label">${escapeHtml(label)}</div>${sanitized}</div>`;
  }

  if (cellType === "raw") {
    return `<div class="cell raw"><div class="cell-label">${escapeHtml(label)}</div><div class="cell-source">${escapeHtml(cell.source)}</div></div>`;
  }

  if (cellType === "code") {
    const outputsHtml = (cell.outputs || [])
      .map((out) => renderOutputForExport(out))
      .join("\n");
    return `<div class="cell code"><div class="cell-label">${escapeHtml(label)}</div><div class="cell-source">${escapeHtml(cell.source)}</div>${outputsHtml}</div>`;
  }

  // Unsupported cell type
  return `<div class="cell"><div class="cell-label">${escapeHtml(label)}</div><div class="output-blocked">Unsupported cell type: ${escapeHtml(cellType)}</div></div>`;
}

function renderOutputForExport(
  output: NotebookCell["outputs"] extends (infer T)[] | undefined ? T : never,
): string {
  switch (output.output_type) {
    case "stream": {
      return `<div class="cell-output"><div class="output-stream">${escapeHtml(output.text || "")}</div></div>`;
    }
    case "error": {
      const traceback = (output.traceback || []).join("\n");
      return `<div class="cell-output"><div class="output-error">${escapeHtml(output.ename || "")}: ${escapeHtml(output.evalue || "")}\n${escapeHtml(traceback)}</div></div>`;
    }
    case "execute_result":
    case "display_data": {
      if (!output.data) return "";
      const selected = selectBestMime(output.data);
      if (!selected) return "";
      switch (selected.renderAs) {
        case "text":
          return `<div class="cell-output"><div class="output-stream">${escapeHtml(selected.data)}</div></div>`;
        case "markdown": {
          const rendered = renderMarkdownSync(selected.data);
          const sanitized = safeExternalLinks(
            blockRemoteImages(
              sanitizeHtml(rendered),
              REMOTE_IMAGE_BLOCKED_TEXT,
            ),
          );
          return `<div class="cell-output">${sanitized}</div>`;
        }
        case "json":
          return `<div class="cell-output"><pre>${escapeHtml(selected.data)}</pre></div>`;
        case "image": {
          if (selected.truncated) {
            return `<div class="cell-output"><div class="output-blocked">Embedded image too large to display safely.</div></div>`;
          }
          return `<div class="cell-output output-image"><img src="data:${selected.mimeType};base64,${selected.data}" alt="Saved notebook output image" style="max-width:100%;height:auto;" /></div>`;
        }
        case "html": {
          const sanitized = sanitizeHtml(selected.data);
          return `<div class="cell-output"><div class="output-blocked">${escapeHtml(HTML_OUTPUT_WARNING)}</div>${sanitized}</div>`;
        }
        case "svg": {
          return `<div class="cell-output"><div class="output-blocked">SVG output sanitized. View in FileViewerHub for interactive preview.</div></div>`;
        }
        case "blocked":
          return `<div class="cell-output"><div class="output-blocked">${escapeHtml(JS_OUTPUT_BLOCKED_TEXT)}</div></div>`;
        default:
          return "";
      }
    }
    default:
      return `<div class="cell-output"><div class="output-blocked">Unsupported output type: ${escapeHtml(String(output.output_type))}</div></div>`;
  }
}

/**
 * Export notebook content as Markdown.
 */
export function exportNotebookMarkdown(
  notebook: ParsedNotebook,
  options: {
    includeCode?: boolean;
    includeOutputs?: boolean;
    excludeOutputs?: boolean;
  } = {},
): string {
  const {
    includeCode = true,
    includeOutputs = true,
    excludeOutputs = false,
  } = options;
  const language = detectLanguage(notebook);
  const lines: string[] = [];

  for (const cell of notebook.cells) {
    if (cell.cell_type === "markdown") {
      lines.push(cell.source);
      lines.push("");
    } else if (cell.cell_type === "code" && includeCode) {
      lines.push(`\`\`\`${language}`);
      lines.push(cell.source);
      lines.push("```");
      lines.push("");
      if (includeOutputs && !excludeOutputs && cell.outputs) {
        for (const output of cell.outputs) {
          if (output.output_type === "stream" && output.text) {
            lines.push("```");
            lines.push(output.text);
            lines.push("```");
            lines.push("");
          } else if (output.output_type === "error") {
            lines.push("```");
            lines.push(`${output.ename || ""}: ${output.evalue || ""}`);
            if (output.traceback) lines.push(...output.traceback);
            lines.push("```");
            lines.push("");
          } else if (
            (output.output_type === "execute_result" ||
              output.output_type === "display_data") &&
            output.data
          ) {
            const selected = selectBestMime(output.data);
            if (selected && selected.renderAs === "text") {
              lines.push("```");
              lines.push(selected.data);
              lines.push("```");
              lines.push("");
            } else if (selected && selected.renderAs === "blocked") {
              lines.push(`> ${INTERACTIVE_OUTPUT_BLOCKED_TEXT}`);
              lines.push("");
            }
          }
        }
      }
    } else if (cell.cell_type === "raw") {
      lines.push("```");
      lines.push(cell.source);
      lines.push("```");
      lines.push("");
    }
  }

  return lines.join("\n");
}

/**
 * Export code-cell source as a text file with cell separators.
 */
export function exportNotebookCode(notebook: ParsedNotebook): string {
  const language = detectLanguage(notebook);
  const lines: string[] = [];

  for (const cell of notebook.cells) {
    if (cell.cell_type === "code") {
      lines.push(`# --- Cell ${cell.index + 1} ---`);
      lines.push(cell.source);
      lines.push("");
    }
  }

  return lines.join("\n");
}

/**
 * Export notebook metadata as JSON.
 */
export function exportMetadata(notebook: ParsedNotebook): string {
  return JSON.stringify(notebook.metadata, null, 2);
}

/**
 * Trigger a browser download of a text blob.
 */
export function downloadTextFile(
  content: string,
  filename: string,
  mimeType = "text/plain",
): void {
  const blob = new Blob([content], { type: `${mimeType};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  // Revoke after a short delay to ensure download starts
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
