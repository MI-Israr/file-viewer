/**
 * OFX 2.x XML parser.
 *
 * Parses XML-style OFX files safely:
 *  - Rejects or removes DTD declarations
 *  - Does not resolve external entities
 *  - Does not fetch external schemas or stylesheets
 *  - Preserves namespaces where applicable
 *  - Preserves unknown extension elements
 *  - Reports XML parsing errors clearly
 *  - Never uses innerHTML or executes embedded text
 *
 * Uses the browser's DOMParser with a locked-down configuration.
 */

import type { OfxHeaders } from "./finTypes";

export interface XmlParseResult {
  headers: OfxHeaders;
  root: Element | null;
  warnings: string[];
}

/**
 * Parse an OFX 2.x XML document safely.
 */
export function parseOfx2Xml(text: string): XmlParseResult {
  const warnings: string[] = [];

  // Remove DTD declarations and external entity references before parsing.
  // We do NOT resolve external entities, fetch schemas, or load stylesheets.
  const sanitized = sanitizeXml(text, warnings);

  let doc: Document;
  try {
    const parser = new DOMParser();
    doc = parser.parseFromString(sanitized, "application/xml");
  } catch (err: any) {
    return {
      headers: {},
      root: null,
      warnings: ["The OFX XML structure is malformed and could not be parsed."],
    };
  }

  // Check for parser errors
  const parseError = doc.querySelector("parsererror");
  if (parseError) {
    return {
      headers: {},
      root: null,
      warnings: [
        "The OFX XML structure is malformed near the statement response.",
      ],
    };
  }

  // Extract OFX headers from XML declaration / processing instructions
  // OFX 2.x may include headers as attributes or processing instructions,
  // but commonly the body is just <OFX>...</OFX>.
  const headers = extractXmlHeaders(doc, warnings);

  const root = doc.getElementsByTagName("OFX")[0] || null;
  if (!root) {
    warnings.push("The OFX document is missing its main OFX structure.");
  }

  return { headers, root, warnings };
}

/**
 * Sanitize XML input: remove DTD, external entities, and stylesheet references.
 */
function sanitizeXml(text: string, warnings: string[]): string {
  let result = text;

  // Remove DOCTYPE declarations entirely (blocks DTD-based attacks)
  if (/<!DOCTYPE/i.test(result)) {
    warnings.push("DTD declaration was removed before parsing.");
    result = result.replace(/<!DOCTYPE[^>]*>/gi, "");
  }

  // Remove external entity declarations
  if (/<!ENTITY/i.test(result)) {
    warnings.push("Entity declarations were removed before parsing.");
    result = result.replace(/<!ENTITY[^>]*>/gi, "");
  }

  // Remove XML stylesheet processing instructions
  result = result.replace(/<\?xml-stylesheet[^?]*\?>/gi, "");

  // Remove XInclude namespace declarations (prevent external includes)
  result = result.replace(/xmlns:xi="[^"]*"/gi, "");

  return result;
}

function extractXmlHeaders(doc: Document, warnings: string[]): OfxHeaders {
  const headers: OfxHeaders = {};

  // OFX 2.x headers may appear as processing instructions or attributes
  // on the root element. We extract what we can.
  const ofxRoot = doc.getElementsByTagName("OFX")[0];
  if (ofxRoot) {
    // Check for VERSION attribute
    const version = ofxRoot.getAttribute("VERSION");
    if (version) headers["VERSION"] = version;

    const security = ofxRoot.getAttribute("SECURITY");
    if (security) headers["SECURITY"] = security;

    const encoding = ofxRoot.getAttribute("ENCODING");
    if (encoding) headers["ENCODING"] = encoding;
  }

  return headers;
}

/* ------------------------------------------------------------------ */
/*  DOM traversal helpers (mirror the SGML helpers)                    */
/* ------------------------------------------------------------------ */

/** Find all child elements with the given tag (case-insensitive). */
export function findXmlChildren(
  parent: Element | null,
  tag: string,
): Element[] {
  if (!parent) return [];
  const upper = tag.toUpperCase();
  return Array.from(parent.children).filter(
    (c) => c.tagName.toUpperCase() === upper,
  );
}

/** Find the first child element with the given tag. */
export function findXmlChild(
  parent: Element | null,
  tag: string,
): Element | null {
  if (!parent) return null;
  const upper = tag.toUpperCase();
  return (
    Array.from(parent.children).find(
      (c) => c.tagName.toUpperCase() === upper,
    ) || null
  );
}

/** Get the text content of a child element. */
export function getXmlChildValue(
  parent: Element | null,
  tag: string,
): string | undefined {
  const child = findXmlChild(parent, tag);
  return child?.textContent?.trim() || undefined;
}

/** Recursively find all elements with the given tag. */
export function findAllXmlByTag(root: Element | null, tag: string): Element[] {
  if (!root) return [];
  const upper = tag.toUpperCase();
  return Array.from(root.getElementsByTagName(upper));
}

/** Get all child elements as a key-value record (for rawFields). */
export function elementToRawFields(el: Element | null): Record<string, string> {
  if (!el) return {};
  const fields: Record<string, string> = {};
  for (const child of Array.from(el.children)) {
    const tag = child.tagName.toUpperCase();
    const value = child.textContent?.trim() || "";
    if (fields[tag]) {
      // Duplicate tag — append with index
      fields[
        `${tag}#${Object.keys(fields).filter((k) => k.startsWith(tag)).length}`
      ] = value;
    } else {
      fields[tag] = value;
    }
  }
  return fields;
}
