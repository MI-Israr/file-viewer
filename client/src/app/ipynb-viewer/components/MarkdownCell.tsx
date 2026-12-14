"use client";

import { useMemo, useEffect, useRef, useState } from "react";
import { MdContentCopy, MdCheck } from "react-icons/md";
import { renderMarkdownSync } from "../utils/markdownRenderer";
import {
  sanitizeHtml,
  safeExternalLinks,
  blockRemoteImages,
  resolveAttachments,
} from "../utils/sanitizeNotebookContent";
import { REMOTE_IMAGE_BLOCKED_TEXT } from "../constants";
import type { NotebookCell } from "../types";

interface MarkdownCellProps {
  cell: NotebookCell;
  cellNumber: number;
  collapsed: boolean;
  onToggleCollapse: () => void;
  searchQuery?: string;
}

export default function MarkdownCell({
  cell,
  cellNumber,
  collapsed,
  onToggleCollapse,
  searchQuery,
}: MarkdownCellProps) {
  const [copied, setCopied] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const blobUrlsRef = useRef<string[]>([]);

  const html = useMemo(() => {
    const rendered = renderMarkdownSync(cell.source);
    const sanitized = sanitizeHtml(rendered);
    const withLinks = safeExternalLinks(sanitized);
    const withBlockedImages = blockRemoteImages(
      withLinks,
      REMOTE_IMAGE_BLOCKED_TEXT,
    );
    // Resolve attachment images
    const { html: finalHtml, blobUrls } = resolveAttachments(
      withBlockedImages,
      cell.attachments as Record<string, Record<string, string>> | undefined,
    );
    // Revoke previous blob URLs and store new ones
    blobUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    blobUrlsRef.current = blobUrls;
    return finalHtml;
  }, [cell.source, cell.attachments]);

  // Cleanup blob URLs on unmount
  useEffect(() => {
    return () => {
      blobUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    };
  }, []);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(cell.source);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard not available
    }
  };

  // Highlight search matches in the rendered text
  useEffect(() => {
    if (!searchQuery || !containerRef.current) return;
    const walker = document.createTreeWalker(
      containerRef.current,
      NodeFilter.SHOW_TEXT,
    );
    const nodes: Text[] = [];
    let node: Node | null;
    while ((node = walker.nextNode())) {
      if (
        node.textContent &&
        node.textContent.toLowerCase().includes(searchQuery.toLowerCase())
      ) {
        nodes.push(node as Text);
      }
    }
    // Simple highlight: wrap matches in <mark>
    for (const textNode of nodes) {
      const text = textNode.textContent || "";
      const regex = new RegExp(`(${escapeRegex(searchQuery)})`, "gi");
      const span = document.createElement("span");
      span.innerHTML = text.replace(
        regex,
        '<mark style="background:rgba(68,229,194,0.3);border-radius:2px;">$1</mark>',
      );
      textNode.replaceWith(span);
    }
  }, [searchQuery, html]);

  return (
    <div
      id={cell.id}
      className="border-l-4 border-blue-500/40 dark:border-blue-400/40 bg-surface-container-lowest [html.light_&]:bg-white rounded-r-lg"
      aria-label={`Markdown cell ${cellNumber}`}
    >
      <div className="flex items-center justify-between px-3 py-1.5 border-b border-outline-variant/20">
        <div className="flex items-center gap-2">
          <button
            onClick={onToggleCollapse}
            className="text-xs font-bold text-on-surface-variant uppercase tracking-wider hover:text-primary transition-colors border-0 bg-transparent cursor-pointer flex items-center gap-1"
            aria-expanded={!collapsed}
            aria-label={collapsed ? "Expand cell" : "Collapse cell"}
          >
            <svg
              className={`w-3 h-3 transition-transform ${collapsed ? "rotate-0" : "rotate-90"}`}
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
            >
              <polyline points="9 18 15 12 9 6" />
            </svg>
            <span className="bg-blue-500/10 text-blue-600 dark:text-blue-400 px-2 py-0.5 rounded-full">
              Markdown [{cellNumber}]
            </span>
          </button>
          {cell.warnings.length > 0 && (
            <span
              className="text-amber-500 text-xs"
              title={cell.warnings.join(", ")}
            >
              ⚠
            </span>
          )}
        </div>
        <button
          onClick={handleCopy}
          className="text-xs text-on-surface-variant hover:text-primary transition-colors border-0 bg-transparent cursor-pointer flex items-center gap-1"
          aria-label="Copy Markdown source"
        >
          {copied ? (
            <MdCheck className="text-sm" />
          ) : (
            <MdContentCopy className="text-sm" />
          )}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      {!collapsed && (
        <div
          ref={containerRef}
          className="px-4 py-3 prose prose-sm dark:prose-invert max-w-none text-on-surface
            [&_h1]:text-xl [&_h1]:font-bold [&_h1]:mt-4 [&_h1]:mb-2
            [&_h2]:text-lg [&_h2]:font-bold [&_h2]:mt-3 [&_h2]:mb-2
            [&_h3]:text-base [&_h3]:font-semibold [&_h3]:mt-2 [&_h3]:mb-1
            [&_h4]:text-sm [&_h4]:font-semibold
            [&_p]:my-2 [&_p]:leading-relaxed
            [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:my-2
            [&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:my-2
            [&_li]:my-0.5
            [&_blockquote]:border-l-4 [&_blockquote]:border-outline-variant [&_blockquote]:pl-3 [&_blockquote]:italic [&_blockquote]:text-on-surface-variant
            [&_pre]:bg-surface-container [&_pre]:p-3 [&_pre]:rounded-lg [&_pre]:overflow-x-auto [&_pre]:text-xs
            [&_code]:font-mono [&_code]:text-xs
            [&_a]:text-primary [&_a]:underline
            [&_table]:border-collapse [&_table]:w-full
            [&_th]:border [&_th]:border-outline-variant [&_th]:p-1.5 [&_th]:bg-surface-container
            [&_td]:border [&_td]:border-outline-variant [&_td]:p-1.5
            [&_hr]:border-outline-variant [&_hr]:my-3
            [&_img]:max-w-full [&_img]:h-auto [&_img]:rounded-lg"
          dangerouslySetInnerHTML={{ __html: html }}
        />
      )}
    </div>
  );
}

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
