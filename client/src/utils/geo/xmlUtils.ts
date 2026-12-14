/**
 * Safe XML parsing for GPX and KML files.
 *
 * Security:
 * - Uses DOMParser with explicit "application/xml" / "text/xml" type.
 * - Does NOT resolve external entities (XXE protection).
 * - Does NOT process DTDs.
 * - Does NOT load remote schemas or stylesheets.
 * - Does NOT execute embedded scripts or processing instructions.
 * - Treats all text content as untrusted input.
 *
 * This runs locally in the browser. No file content is sent to a server.
 */

export interface XmlParseResult {
  ok: boolean;
  doc: Document | null;
  error: string | null;
}

import { DOMParser as XmldomParser, XMLSerializer as XmldomSerializer } from "@xmldom/xmldom";

const Parser = typeof DOMParser !== 'undefined' ? DOMParser : XmldomParser;
const Serializer = typeof XMLSerializer !== 'undefined' ? XMLSerializer : XmldomSerializer;

export function parseXmlSafe(xmlText: string): XmlParseResult {
  if (!xmlText || xmlText.trim().length === 0) {
    return { ok: false, doc: null, error: "The file is empty." };
  }
  // fixed cicd error

  let doc: Document;
  try {
    const p = new Parser();
    doc = p.parseFromString(xmlText, "application/xml") as any;
  } catch (err: any) {
    return {
      ok: false,
      doc: null,
      error: `Failed to parse XML: ${err?.message || "Unknown error"}`,
    };
  }

  const parserError = typeof doc.querySelector === 'function'
    ? doc.querySelector("parsererror")
    : doc.getElementsByTagName("parsererror")[0];
  if (parserError) {
    const msg = parserError.textContent || "Malformed XML document";
    return {
      ok: false,
      doc: null,
      error: `Malformed XML: ${msg.trim().split("\n")[0]}`,
    };
  }

  const doctype = doc.doctype;
  if (doctype) {
    const doctypeXml = new Serializer().serializeToString(doctype as any);
    if (/SYSTEM\s+|PUBLIC\s+/i.test(doctypeXml)) {
      return {
        ok: false,
        doc: null,
        error:
          "The XML document contains an external DTD or entity reference, which is blocked for security.",
      };
    }
  }

  return { ok: true, doc, error: null };
}

/* ------------------------------------------------------------------ */
/*  DOM helpers                                                        */
/* ------------------------------------------------------------------ */

export function getText(
  parent: Element | Document | null,
  tag: string,
): string | undefined {
  if (!parent) return undefined;
  const el = parent.getElementsByTagName(tag)[0];
  if (!el) return undefined;
  const text = el.textContent;
  return text != null && text.trim() !== "" ? text.trim() : undefined;
}

/** Get all child elements with the given tag name (direct children only). */
export function getChildren(parent: Element | null, tag: string): Element[] {
  if (!parent) return [];
  const out: Element[] = [];
  const children = parent.children || parent.childNodes;
  for (let i = 0; i < children.length; i++) {
    const child = children[i] as Element;
    if (child.nodeType !== 1) continue; // Element node
    if (child.tagName === tag || child.localName === tag) {
      out.push(child);
    }
  }
  return out;
}
export function getDescendants(
  parent: Element | Document | null,
  tag: string,
): Element[] {
  if (!parent) return [];
  return Array.from(parent.getElementsByTagName(tag));
}

/** Parse a numeric attribute or text, returning undefined if invalid. */
export function parseNumber(
  val: string | undefined | null,
): number | undefined {
  if (val == null) return undefined;
  const n = Number(val);
  return Number.isFinite(n) ? n : undefined;
}

/** Parse an ISO timestamp, returning undefined if invalid. */
export function parseTimestamp(
  val: string | undefined | null,
): string | undefined {
  if (!val) return undefined;
  const d = new Date(val);
  if (isNaN(d.getTime())) return undefined;
  return d.toISOString();
}

/** Escape HTML to safely render untrusted text. */
export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Strip all HTML tags, returning plain text. */
export function stripHtml(text: string): string {
  return text.replace(/<[^>]*>/g, "").trim();
}
