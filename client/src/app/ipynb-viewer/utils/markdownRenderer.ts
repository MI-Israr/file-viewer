/* ------------------------------------------------------------------ */
/*  Minimal safe Markdown renderer                                     */
/*  Renders a subset of CommonMark for notebook Markdown cells.       */
/*  Output is always passed through DOMPurify by the caller.           */
/* ------------------------------------------------------------------ */

/**
 * Render Markdown to HTML using a minimal, safe parser.
 * This avoids adding a heavy dependency like `marked` or `remark`.
 * Supports: headings, bold, italics, inline code, code blocks, ordered
 * lists, unordered lists, blockquotes, tables, horizontal rules, links,
 * and paragraphs.
 *
 * The output MUST be sanitized by the caller before insertion into the DOM.
 */
export function renderMarkdownSync(markdown: string): string {
  if (!markdown) return "";
  const lines = markdown.split("\n");
  const html: string[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    // Skip empty lines
    if (line.trim() === "") {
      i++;
      continue;
    }

    // Horizontal rule
    if (/^(-{3,}|\*{3,}|_{3,})\s*$/.test(line)) {
      html.push("<hr />");
      i++;
      continue;
    }

    // Headings (ATX style)
    const headingMatch = line.match(/^(#{1,6})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const text = renderInline(headingMatch[2]);
      html.push(`<h${level}>${text}</h${level}>`);
      i++;
      continue;
    }

    // Fenced code block
    const fenceMatch = line.match(/^```(\w*)\s*$/);
    if (fenceMatch) {
      const lang = fenceMatch[1] || "";
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].match(/^```\s*$/)) {
        codeLines.push(lines[i]);
        i++;
      }
      i++; // skip closing ```
      const code = escapeHtml(codeLines.join("\n"));
      html.push(
        `<pre><code${lang ? ` class="language-${escapeHtml(lang)}"` : ""}>${code}</code></pre>`,
      );
      continue;
    }

    // Table (GFM style — pipe tables)
    if (
      line.includes("|") &&
      i + 1 < lines.length &&
      /^\s*\|?[\s:|-]+\|?\s*$/.test(lines[i + 1])
    ) {
      const tableHtml = renderTable(lines, i);
      if (tableHtml) {
        html.push(tableHtml.html);
        i = tableHtml.nextIndex;
        continue;
      }
    }

    // Blockquote
    if (/^>\s?/.test(line)) {
      const quoteLines: string[] = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) {
        quoteLines.push(lines[i].replace(/^>\s?/, ""));
        i++;
      }
      html.push(
        `<blockquote>${renderInline(quoteLines.join(" "))}</blockquote>`,
      );
      continue;
    }

    // Unordered list
    if (/^[-*+]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*+]\s+/.test(lines[i])) {
        items.push(
          `<li>${renderInline(lines[i].replace(/^[-*+]\s+/, ""))}</li>`,
        );
        i++;
      }
      html.push(`<ul>${items.join("")}</ul>`);
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i])) {
        items.push(
          `<li>${renderInline(lines[i].replace(/^\d+\.\s+/, ""))}</li>`,
        );
        i++;
      }
      html.push(`<ol>${items.join("")}</ol>`);
      continue;
    }

    // Paragraph (collect consecutive non-empty, non-special lines)
    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== "" &&
      !/^(#{1,6})\s+/.test(lines[i]) &&
      !/^```/.test(lines[i]) &&
      !/^>\s?/.test(lines[i]) &&
      !/^[-*+]\s+/.test(lines[i]) &&
      !/^\d+\.\s+/.test(lines[i]) &&
      !/^(-{3,}|\*{3,}|_{3,})\s*$/.test(lines[i])
    ) {
      paraLines.push(lines[i]);
      i++;
    }
    if (paraLines.length > 0) {
      html.push(`<p>${renderInline(paraLines.join(" "))}</p>`);
    }
  }

  return html.join("\n");
}

/**
 * Render inline Markdown: bold, italics, inline code, links.
 */
function renderInline(text: string): string {
  let result = text;

  // Inline code (do first to protect content)
  const codePlaceholders: string[] = [];
  result = result.replace(/`([^`]+)`/g, (_m, code: string) => {
    const placeholder = `\x00CODE${codePlaceholders.length}\x00`;
    codePlaceholders.push(`<code>${escapeHtml(code)}</code>`);
    return placeholder;
  });

  // Links [text](url) — only safe schemes
  result = result.replace(
    /\[([^\]]+)\]\(([^)]+)\)/g,
    (_m, linkText: string, url: string) => {
      const trimmedUrl = url.trim();
      if (isDangerousScheme(trimmedUrl)) {
        return escapeHtml(linkText);
      }
      const isExternal = /^(?:https?:)?\/\//i.test(trimmedUrl);
      const attrs = isExternal
        ? ` href="${escapeHtml(trimmedUrl)}" target="_blank" rel="noopener noreferrer"`
        : ` href="${escapeHtml(trimmedUrl)}"`;
      return `<a${attrs}>${escapeHtml(linkText)}</a>`;
    },
  );

  // Bold (**text** or __text__)
  result = result.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  result = result.replace(/__([^_]+)__/g, "<strong>$1</strong>");

  // Italics (*text* or _text_)
  result = result.replace(/(?<!\*)\*([^*]+)\*(?!\*)/g, "<em>$1</em>");
  result = result.replace(/(?<!_)_([^_]+)_(?!_)/g, "<em>$1</em>");

  // Strikethrough (~~text~~)
  result = result.replace(/~~([^~]+)~~/g, "<del>$1</del>");

  // Restore code placeholders
  result = result.replace(/\x00CODE(\d+)\x00/g, (_m, idx: string) => {
    return codePlaceholders[parseInt(idx, 10)] || "";
  });

  return result;
}

/**
 * Render a GFM pipe table.
 */
function renderTable(
  lines: string[],
  startIdx: number,
): { html: string; nextIndex: number } | null {
  const headerLine = lines[startIdx];
  const separatorLine = lines[startIdx + 1];

  // Validate separator
  if (!/^\s*\|?[\s:|-]+\|?\s*$/.test(separatorLine)) return null;
  if (!separatorLine.includes("-")) return null;

  const parseRow = (line: string): string[] => {
    return line
      .replace(/^\s*\|/, "")
      .replace(/\|\s*$/, "")
      .split("|")
      .map((cell) => cell.trim());
  };

  const headers = parseRow(headerLine);
  const rows: string[][] = [];
  let i = startIdx + 2;
  while (i < lines.length && lines[i].trim() !== "" && lines[i].includes("|")) {
    rows.push(parseRow(lines[i]));
    i++;
  }

  const headerHtml = headers.map((h) => `<th>${renderInline(h)}</th>`).join("");
  const rowsHtml = rows
    .map(
      (row) =>
        `<tr>${row.map((cell) => `<td>${renderInline(cell)}</td>`).join("")}</tr>`,
    )
    .join("");

  return {
    html: `<table><thead><tr>${headerHtml}</tr></thead><tbody>${rowsHtml}</tbody></table>`,
    nextIndex: i,
  };
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function isDangerousScheme(url: string): boolean {
  const trimmed = url.trim().toLowerCase();
  return /^(?:javascript:|vbscript:|file:)/i.test(trimmed);
}
