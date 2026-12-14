"use client";

import { useState, useRef } from "react";
import { MdContentCopy, MdCheck, MdWarning, MdBlock } from "react-icons/md";
import type { NormalizedOutput } from "../types";
import {
  selectBestMime,
  createImageBlobUrl,
  stripAnsi,
} from "../utils/renderMimeBundle";
import {
  sanitizeHtml,
  sanitizeSvg,
  safeExternalLinks,
  blockRemoteImages,
  escapeHtml,
} from "../utils/sanitizeNotebookContent";
import { renderMarkdownSync } from "../utils/markdownRenderer";
import {
  BLOCKED_MIME_TYPES,
  REMOTE_IMAGE_BLOCKED_TEXT,
  HTML_OUTPUT_WARNING,
  JS_OUTPUT_BLOCKED_TEXT,
  WIDGET_OUTPUT_BLOCKED_TEXT,
  INTERACTIVE_OUTPUT_BLOCKED_TEXT,
} from "../constants";

interface OutputRendererProps {
  output: NormalizedOutput;
  cellNumber: number;
  outputIndex: number;
  searchQuery?: string;
}

export default function OutputRenderer({
  output,
  cellNumber,
  outputIndex,
  searchQuery,
}: OutputRendererProps) {
  const [copied, setCopied] = useState(false);
  const [viewAsText, setViewAsText] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);
  const imageUrlRef = useRef<string | null>(null);

  const handleCopy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard not available
    }
  };

  const outputLabel = `Saved output ${outputIndex + 1} for code cell ${cellNumber}`;

  // Stream output
  if (output.output_type === "stream") {
    const text = stripAnsi(output.text || "");
    const isStderr = output.name === "stderr";
    return (
      <div
        className="px-3 py-2 bg-surface-container-low/50 border-b border-outline-variant/10"
        aria-label={outputLabel}
      >
        <div className="flex items-center justify-between mb-1">
          <span
            className={`text-[10px] font-bold uppercase tracking-wider ${isStderr ? "text-red-500" : "text-on-surface-variant"}`}
          >
            {isStderr ? "stderr" : "stdout"}
          </span>
          <button
            onClick={() => handleCopy(text)}
            className="text-xs text-on-surface-variant hover:text-primary transition-colors border-0 bg-transparent cursor-pointer flex items-center gap-1"
            aria-label="Copy output text"
          >
            {copied ? (
              <MdCheck className="text-sm" />
            ) : (
              <MdContentCopy className="text-sm" />
            )}
          </button>
        </div>
        <pre className="text-xs font-mono whitespace-pre-wrap break-words m-0 text-on-surface">
          {highlightSearch(text, searchQuery)}
        </pre>
        {output.truncated && (
          <p className="text-[10px] text-amber-500 mt-1 italic">
            Output truncated for safety.
          </p>
        )}
      </div>
    );
  }

  // Error output
  if (output.output_type === "error") {
    const traceback = (output.traceback || []).join("\n");
    return (
      <div
        className="px-3 py-2 bg-red-50 dark:bg-red-950/20 border-b border-outline-variant/10"
        aria-label={outputLabel}
      >
        <div className="flex items-center justify-between mb-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-red-600 dark:text-red-400 flex items-center gap-1">
            <MdWarning className="text-sm" />
            Error: {output.ename}
          </span>
          <button
            onClick={() =>
              handleCopy(`${output.ename}: ${output.evalue}\n${traceback}`)
            }
            className="text-xs text-on-surface-variant hover:text-primary transition-colors border-0 bg-transparent cursor-pointer flex items-center gap-1"
            aria-label="Copy error output"
          >
            {copied ? (
              <MdCheck className="text-sm" />
            ) : (
              <MdContentCopy className="text-sm" />
            )}
          </button>
        </div>
        <pre className="text-xs font-mono whitespace-pre-wrap break-words m-0 text-red-700 dark:text-red-300">
          {highlightSearch(
            `${output.ename}: ${output.evalue}\n${traceback}`,
            searchQuery,
          )}
        </pre>
        {output.truncated && (
          <p className="text-[10px] text-amber-500 mt-1 italic">
            Traceback truncated for safety.
          </p>
        )}
      </div>
    );
  }

  // Execute result / display data
  if (
    output.output_type === "execute_result" ||
    output.output_type === "display_data"
  ) {
    if (!output.data) {
      return (
        <div
          className="px-3 py-2 text-xs text-on-surface-variant italic"
          aria-label={outputLabel}
        >
          Empty output
        </div>
      );
    }

    const selected = selectBestMime(output.data);

    if (!selected) {
      return (
        <div
          className="px-3 py-2 bg-amber-50 dark:bg-amber-950/20 border-b border-outline-variant/10"
          aria-label={outputLabel}
        >
          <p className="text-xs text-amber-700 dark:text-amber-500">
            No renderable output data found in this MIME bundle.
          </p>
        </div>
      );
    }

    // Check for blocked interactive types
    const availableTypes = Object.keys(output.data);
    const hasBlockedType = availableTypes.some((t) =>
      BLOCKED_MIME_TYPES.includes(t),
    );

    // Render based on type
    switch (selected.renderAs) {
      case "text":
        return (
          <div
            className="px-3 py-2 bg-surface-container-low/50 border-b border-outline-variant/10"
            aria-label={outputLabel}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-on-surface-variant">
                {selected.mimeType}
              </span>
              <button
                onClick={() => handleCopy(selected.data)}
                className="text-xs text-on-surface-variant hover:text-primary transition-colors border-0 bg-transparent cursor-pointer flex items-center gap-1"
                aria-label="Copy output text"
              >
                {copied ? (
                  <MdCheck className="text-sm" />
                ) : (
                  <MdContentCopy className="text-sm" />
                )}
              </button>
            </div>
            <pre className="text-xs font-mono whitespace-pre-wrap break-words m-0 text-on-surface">
              {highlightSearch(selected.data, searchQuery)}
            </pre>
            {selected.truncated && (
              <p className="text-[10px] text-amber-500 mt-1 italic">
                Output truncated for safety.
              </p>
            )}
            {hasBlockedType && (
              <p className="text-[10px] text-amber-600 dark:text-amber-400 mt-1 italic">
                {INTERACTIVE_OUTPUT_BLOCKED_TEXT}
              </p>
            )}
          </div>
        );

      case "markdown": {
        const rendered = renderMarkdownSync(selected.data);
        const sanitized = safeExternalLinks(
          blockRemoteImages(sanitizeHtml(rendered), REMOTE_IMAGE_BLOCKED_TEXT),
        );
        return (
          <div
            className="px-3 py-2 bg-surface-container-low/50 border-b border-outline-variant/10"
            aria-label={outputLabel}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-on-surface-variant">
                Markdown output
              </span>
              <button
                onClick={() => handleCopy(selected.data)}
                className="text-xs text-on-surface-variant hover:text-primary transition-colors border-0 bg-transparent cursor-pointer flex items-center gap-1"
                aria-label="Copy Markdown output"
              >
                {copied ? (
                  <MdCheck className="text-sm" />
                ) : (
                  <MdContentCopy className="text-sm" />
                )}
              </button>
            </div>
            <div
              className="prose prose-sm dark:prose-invert max-w-none text-on-surface
                [&_p]:my-1.5 [&_p]:leading-relaxed
                [&_ul]:list-disc [&_ul]:pl-5
                [&_ol]:list-decimal [&_ol]:pl-5
                [&_pre]:bg-surface-container [&_pre]:p-2 [&_pre]:rounded [&_pre]:text-xs
                [&_code]:font-mono [&_code]:text-xs
                [&_a]:text-primary [&_a]:underline"
              dangerouslySetInnerHTML={{ __html: sanitized }}
            />
          </div>
        );
      }

      case "json":
        return (
          <div
            className="px-3 py-2 bg-surface-container-low/50 border-b border-outline-variant/10"
            aria-label={outputLabel}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-on-surface-variant">
                {selected.mimeType}
              </span>
              <button
                onClick={() => handleCopy(selected.data)}
                className="text-xs text-on-surface-variant hover:text-primary transition-colors border-0 bg-transparent cursor-pointer flex items-center gap-1"
                aria-label="Copy JSON output"
              >
                {copied ? (
                  <MdCheck className="text-sm" />
                ) : (
                  <MdContentCopy className="text-sm" />
                )}
              </button>
            </div>
            <pre className="text-xs font-mono whitespace-pre-wrap break-words m-0 text-on-surface max-h-96 overflow-y-auto">
              {highlightSearch(selected.data, searchQuery)}
            </pre>
          </div>
        );

      case "image": {
        if (selected.truncated) {
          return (
            <div
              className="px-3 py-2 bg-amber-50 dark:bg-amber-950/20 border-b border-outline-variant/10"
              aria-label={outputLabel}
            >
              <p className="text-xs text-amber-700 dark:text-amber-500">
                An embedded output is too large to display safely.
              </p>
            </div>
          );
        }
        // Create data URL lazily
        if (!imageUrlRef.current) {
          imageUrlRef.current = createImageBlobUrl(
            selected.data,
            selected.mimeType,
          );
        }
        const url = imageUrlRef.current;
        if (!url) {
          return (
            <div
              className="px-3 py-2 bg-red-50 dark:bg-red-950/20 border-b border-outline-variant/10"
              aria-label={outputLabel}
            >
              <p className="text-xs text-red-600 dark:text-red-400">
                Invalid base64 image data.
              </p>
            </div>
          );
        }
        return (
          <div
            className="px-3 py-2 bg-surface-container-low/50 border-b border-outline-variant/10"
            aria-label={outputLabel}
          >
            <span className="text-[10px] font-bold uppercase tracking-wider text-on-surface-variant block mb-1">
              {selected.mimeType}
            </span>
            {!imageLoaded && (
              <div className="w-24 h-24 bg-surface-container animate-pulse rounded" />
            )}
            <img
              src={url}
              alt={`Saved notebook output image (${selected.mimeType}) for code cell ${cellNumber}`}
              className="max-w-full h-auto rounded-lg"
              style={{ maxHeight: "600px" }}
              onLoad={() => setImageLoaded(true)}
              onError={() => setImageLoaded(true)}
            />
          </div>
        );
      }

      case "html": {
        if (viewAsText) {
          return (
            <div
              className="px-3 py-2 bg-surface-container-low/50 border-b border-outline-variant/10"
              aria-label={outputLabel}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-on-surface-variant">
                  HTML output (as text)
                </span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setViewAsText(false)}
                    className="text-xs text-primary hover:underline border-0 bg-transparent cursor-pointer"
                  >
                    View sanitized
                  </button>
                  <button
                    onClick={() => handleCopy(selected.data)}
                    className="text-xs text-on-surface-variant hover:text-primary border-0 bg-transparent cursor-pointer"
                    aria-label="Copy HTML output"
                  >
                    {copied ? (
                      <MdCheck className="text-sm" />
                    ) : (
                      <MdContentCopy className="text-sm" />
                    )}
                  </button>
                </div>
              </div>
              <pre className="text-xs font-mono whitespace-pre-wrap break-words m-0 text-on-surface max-h-96 overflow-y-auto">
                {escapeHtml(selected.data)}
              </pre>
            </div>
          );
        }
        const sanitized = sanitizeHtml(selected.data);
        return (
          <div
            className="px-3 py-2 bg-surface-container-low/50 border-b border-outline-variant/10"
            aria-label={outputLabel}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                HTML output (sanitized)
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setViewAsText(true)}
                  className="text-xs text-primary hover:underline border-0 bg-transparent cursor-pointer"
                >
                  View as text
                </button>
              </div>
            </div>
            <p className="text-[10px] text-amber-600 dark:text-amber-400 mb-2 italic">
              {HTML_OUTPUT_WARNING}
            </p>
            <div
              className="prose prose-sm dark:prose-invert max-w-none text-on-surface
                [&_p]:my-1 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5
                [&_pre]:bg-surface-container [&_pre]:p-2 [&_pre]:rounded [&_pre]:text-xs
                [&_code]:font-mono [&_code]:text-xs
                [&_a]:text-primary [&_a]:underline
                [&_table]:border-collapse [&_table]:w-full
                [&_th]:border [&_th]:border-outline-variant [&_th]:p-1
                [&_td]:border [&_td]:border-outline-variant [&_td]:p-1"
              dangerouslySetInnerHTML={{ __html: sanitized }}
            />
          </div>
        );
      }

      case "svg": {
        if (viewAsText) {
          return (
            <div
              className="px-3 py-2 bg-surface-container-low/50 border-b border-outline-variant/10"
              aria-label={outputLabel}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-on-surface-variant">
                  SVG output (as text)
                </span>
                <button
                  onClick={() => setViewAsText(false)}
                  className="text-xs text-primary hover:underline border-0 bg-transparent cursor-pointer"
                >
                  View sanitized
                </button>
              </div>
              <pre className="text-xs font-mono whitespace-pre-wrap break-words m-0 text-on-surface max-h-96 overflow-y-auto">
                {escapeHtml(selected.data)}
              </pre>
            </div>
          );
        }
        const sanitized = sanitizeSvg(selected.data);
        return (
          <div
            className="px-3 py-2 bg-surface-container-low/50 border-b border-outline-variant/10"
            aria-label={outputLabel}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-on-surface-variant">
                SVG output (sanitized)
              </span>
              <button
                onClick={() => setViewAsText(true)}
                className="text-xs text-primary hover:underline border-0 bg-transparent cursor-pointer"
              >
                View as text
              </button>
            </div>
            <div
              className="max-w-full overflow-hidden"
              dangerouslySetInnerHTML={{ __html: sanitized }}
            />
          </div>
        );
      }

      case "blocked": {
        // Check for widget-specific message
        const isWidget = selected.mimeType.includes("widget");
        const message = isWidget
          ? WIDGET_OUTPUT_BLOCKED_TEXT
          : JS_OUTPUT_BLOCKED_TEXT;
        return (
          <div
            className="px-3 py-2 bg-amber-50 dark:bg-amber-950/20 border-b border-outline-variant/10"
            aria-label={outputLabel}
          >
            <div className="flex items-center gap-2 mb-1">
              <MdBlock className="text-amber-500 text-sm" />
              <span className="text-[10px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                Blocked for safety
              </span>
            </div>
            <p className="text-xs text-amber-700 dark:text-amber-500">
              {message}
            </p>
            <button
              onClick={() => setViewAsText(!viewAsText)}
              className="text-xs text-primary hover:underline mt-1 border-0 bg-transparent cursor-pointer"
            >
              {viewAsText ? "Hide source" : "View as text"}
            </button>
            {viewAsText && (
              <pre className="text-xs font-mono whitespace-pre-wrap break-words m-0 text-on-surface mt-2 max-h-48 overflow-y-auto">
                {escapeHtml(selected.data)}
              </pre>
            )}
            {/* Show safe fallback if available */}
            {hasBlockedType && selected.renderAs !== "blocked" && (
              <p className="text-[10px] text-on-surface-variant mt-1 italic">
                A safe fallback is shown above.
              </p>
            )}
          </div>
        );
      }

      default:
        return (
          <div
            className="px-3 py-2 bg-amber-50 dark:bg-amber-950/20 border-b border-outline-variant/10"
            aria-label={outputLabel}
          >
            <p className="text-xs text-amber-700 dark:text-amber-500">
              {output.warnings.join(" ") || "Unsupported output type."}
            </p>
          </div>
        );
    }
  }

  // Unknown output type
  return (
    <div
      className="px-3 py-2 bg-amber-50 dark:bg-amber-950/20 border-b border-outline-variant/10"
      aria-label={outputLabel}
    >
      <p className="text-xs text-amber-700 dark:text-amber-500">
        Unsupported output type &quot;{escapeHtml(String(output.output_type))}
        &quot;.
        {output.warnings.length > 0 && ` ${output.warnings.join(" ")}`}
      </p>
    </div>
  );
}

function highlightSearch(text: string, query?: string): React.ReactNode {
  if (!query || !query.trim()) return text;
  const regex = new RegExp(`(${escapeRegex(query.trim())})`, "gi");
  const parts = text.split(regex);
  return parts.map((part, idx) =>
    regex.test(part) ? (
      <mark
        key={idx}
        style={{ background: "rgba(68,229,194,0.3)", borderRadius: "2px" }}
      >
        {part}
      </mark>
    ) : (
      <span key={idx}>{part}</span>
    ),
  );
}

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
