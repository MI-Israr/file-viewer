"use client";

import type { ReactNode } from "react";
import Link from "next/link";

/**
 * The small slice of Markdown a support answer actually uses.
 *
 * Rendered to React elements rather than to an HTML string, which means
 * there is no `dangerouslySetInnerHTML` and nothing to sanitise: model output
 * can never become markup. That is the whole reason for hand-rolling this
 * instead of pulling in a Markdown library.
 *
 * Supports: paragraphs, bullet and numbered lists, bold, italic, inline
 * code, and links. Anything else is shown as plain text, which is a better
 * failure than a half-parsed document.
 */

/** Internal links become client-side navigations; external ones open away. */
function Anchor({ href, children }: { href: string; children: ReactNode }) {
  const internal = href.startsWith("/") && !href.startsWith("//");
  if (internal) {
    return (
      <Link href={href} className="text-primary font-medium hover:underline">
        {children}
      </Link>
    );
  }
  // Only http(s) survives; anything else renders as text, so a `javascript:`
  // URL from the model cannot become a link.
  if (!/^https?:\/\//i.test(href)) return <>{children}</>;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="text-primary font-medium hover:underline"
    >
      {children}
    </a>
  );
}

/** `[text](href)` — run first so its contents are not treated as emphasis. */
function renderLinks(text: string, keyBase: string): ReactNode[] {
  const out: ReactNode[] = [];
  const pattern = /\[([^\]]+)\]\(([^)\s]+)\)/g;
  let last = 0;
  let match: RegExpExecArray | null;
  let index = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > last) out.push(text.slice(last, match.index));
    out.push(
      <Anchor key={`${keyBase}-a${index++}`} href={match[2]}>
        {match[1]}
      </Anchor>,
    );
    last = match.index + match[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

/**
 * Wrap the parts of a string that match `pattern` in `wrap`.
 *
 * Only applied to plain strings, so already-rendered elements (a link, a code
 * span) are left untouched and cannot be re-parsed.
 */
function wrapMatches(
  nodes: ReactNode[],
  pattern: RegExp,
  wrap: (inner: string, key: string) => ReactNode,
  keyBase: string,
): ReactNode[] {
  const out: ReactNode[] = [];
  let index = 0;

  for (const node of nodes) {
    if (typeof node !== "string") {
      out.push(node);
      continue;
    }
    const re = new RegExp(pattern.source, "g");
    let last = 0;
    let match: RegExpExecArray | null;
    while ((match = re.exec(node)) !== null) {
      if (match.index > last) out.push(node.slice(last, match.index));
      out.push(wrap(match[1] ?? "", `${keyBase}-w${index++}`));
      last = match.index + match[0].length;
    }
    if (last < node.length) out.push(node.slice(last));
  }
  return out;
}

function renderInline(text: string, keyBase: string): ReactNode[] {
  let nodes = renderLinks(text, keyBase);

  // Code first: its contents must not be read as emphasis.
  nodes = wrapMatches(
    nodes,
    /`([^`]+)`/,
    (inner, key) => (
      <code
        key={key}
        className="px-1 py-0.5 rounded bg-surface-container-high text-[0.92em] font-mono"
      >
        {inner}
      </code>
    ),
    `${keyBase}-code`,
  );

  nodes = wrapMatches(
    nodes,
    /\*\*([^*]+)\*\*/,
    (inner, key) => (
      <strong key={key} className="font-semibold">
        {inner}
      </strong>
    ),
    `${keyBase}-b`,
  );

  nodes = wrapMatches(
    nodes,
    /(?:\*|_)([^*_]+)(?:\*|_)/,
    (inner, key) => <em key={key}>{inner}</em>,
    `${keyBase}-i`,
  );

  return nodes;
}

const BULLET = /^\s*[-*•]\s+/;
const ORDERED = /^\s*\d+[.)]\s+/;

function renderBlocks(text: string): ReactNode[] {
  const out: ReactNode[] = [];
  const blocks = text.replace(/\r\n/g, "\n").split(/\n{2,}/);

  blocks.forEach((block, blockIndex) => {
    const lines = block.split("\n").filter((line) => line.trim().length > 0);
    if (lines.length === 0) return;

    // Group consecutive lines of the same kind, so a paragraph followed by a
    // list inside one block still renders as both.
    const runs: Array<{ kind: "p" | "ul" | "ol"; lines: string[] }> = [];
    for (const line of lines) {
      const kind: "p" | "ul" | "ol" = BULLET.test(line)
        ? "ul"
        : ORDERED.test(line)
          ? "ol"
          : "p";
      const current = runs.at(-1);
      if (current && current.kind === kind) current.lines.push(line);
      else runs.push({ kind, lines: [line] });
    }

    runs.forEach((run, runIndex) => {
      const key = `b${blockIndex}-r${runIndex}`;
      const spaced = blockIndex > 0 || runIndex > 0;

      if (run.kind === "ul") {
        out.push(
          <ul
            key={key}
            className={`list-disc pl-5 space-y-0.5 ${spaced ? "mt-2" : ""}`}
          >
            {run.lines.map((line, i) => (
              <li key={i}>
                {renderInline(line.replace(BULLET, ""), `${key}-${i}`)}
              </li>
            ))}
          </ul>,
        );
        return;
      }

      if (run.kind === "ol") {
        out.push(
          <ol
            key={key}
            className={`list-decimal pl-5 space-y-0.5 ${spaced ? "mt-2" : ""}`}
          >
            {run.lines.map((line, i) => (
              <li key={i}>
                {renderInline(line.replace(ORDERED, ""), `${key}-${i}`)}
              </li>
            ))}
          </ol>,
        );
        return;
      }

      out.push(
        <p key={key} className={spaced ? "mt-2" : ""}>
          {renderInline(run.lines.join(" "), key)}
        </p>,
      );
    });
  });

  return out;
}

export default function ChatMarkdown({ text }: { text: string }) {
  return <div className="leading-relaxed">{renderBlocks(text)}</div>;
}
