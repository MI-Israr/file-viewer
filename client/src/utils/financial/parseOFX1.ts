/**
 * OFX 1.x SGML-style parser.
 *
 * OFX 1.x files use SGML-like tags where closing tags are often omitted.
 * This tolerant tokenizer:
 *  - Separates the header from the body
 *  - Reads header key/value pairs
 *  - Tokenizes opening and closing tags
 *  - Handles leaf values without explicit closing tags
 *  - Preserves tag order and duplicate tags
 *  - Detects malformed nesting
 *  - Recovers valid statements where possible
 *  - Never executes embedded text
 */

import type { OfxHeaders } from "./finTypes";

export interface SgmlNode {
  tag: string;
  /** Leaf value (if this is a leaf node). */
  value?: string;
  /** Child nodes (if this is a container). */
  children?: SgmlNode[];
  /** Source line number. */
  line: number;
}

export interface SgmlParseResult {
  headers: OfxHeaders;
  root: SgmlNode | null;
  warnings: string[];
}

/**
 * Parse an OFX 1.x SGML-style document.
 */
export function parseOfx1Sgml(text: string): SgmlParseResult {
  const warnings: string[] = [];

  // Normalize line endings
  const normalized = text.replace(/\r\n/g, "\n").replace(/\r/g, "\n");

  // Separate header from body.
  // The header is everything before the first <OFX> tag (case-insensitive).
  const ofxMatch = normalized.match(/<OFX\b/i);
  if (!ofxMatch || ofxMatch.index === undefined) {
    return {
      headers: {},
      root: null,
      warnings: ["The OFX document is missing its main OFX structure."],
    };
  }

  const headerText = normalized.slice(0, ofxMatch.index);
  const bodyText = normalized.slice(ofxMatch.index);

  const headers = parseHeader(headerText, warnings);
  const root = parseSgmlBody(bodyText, warnings);

  return { headers, root, warnings };
}

/**
 * Parse OFX header block (key:value pairs, one per line).
 */
function parseHeader(headerText: string, warnings: string[]): OfxHeaders {
  const headers: OfxHeaders = {};
  const lines = headerText.split("\n").map((l) => l.trim()).filter((l) => l !== "");
  for (const line of lines) {
    const colonIdx = line.indexOf(":");
    if (colonIdx === -1) {
      warnings.push(`Malformed OFX header line: "${line}"`);
      continue;
    }
    const key = line.slice(0, colonIdx).trim().toUpperCase();
    const value = line.slice(colonIdx + 1).trim();
    headers[key] = value;
  }
  return headers;
}

/**
 * Tokenize and parse the SGML body using a stack-based parser.
 *
 * In OFX 1.x, leaf values often have no closing tag:
 *   <TRNAMT>-42.18
 *   <DTPOSTED>20260704
 *
 * Container elements have matching closing tags:
 *   <STMTTRN>
 *     <TRNAMT>-42.18
 *   </STMTTRN>
 *
 * The parser distinguishes leaf vs container by lookahead:
 * if the next token after an opening tag is another opening tag (or EOF),
 * it's a container; if it's text followed by another opening tag or a
 * closing tag, it's a leaf.
 */
function parseSgmlBody(body: string, warnings: string[]): SgmlNode | null {
  const tokens = tokenizeSgml(body);
  if (tokens.length === 0) return null;

  let tokenIndex = 0;
  const lineCounter = 1;

  // Track line numbers from original text
  const lineMap = buildLineMap(body);

  function parseNode(parentTag?: string): SgmlNode | null {
    if (tokenIndex >= tokens.length) return null;
    const token = tokens[tokenIndex];

    if (token.type === "close") {
      // Unexpected closing tag
      return null;
    }

    if (token.type === "open") {
      const node: SgmlNode = {
        tag: token.tag,
        line: lineMap[tokenIndex] || lineCounter,
      };
      tokenIndex++;

      // Look ahead: is the next token an opening tag (container) or text (leaf)?
      if (tokenIndex < tokens.length) {
        const next = tokens[tokenIndex];
        if (next.type === "open") {
          // Container — parse children until matching close tag
          node.children = [];
          while (tokenIndex < tokens.length) {
            const peek = tokens[tokenIndex];
            if (peek.type === "close" && peek.tag === token.tag) {
              tokenIndex++; // consume closing tag
              return node;
            }
            if (peek.type === "close" && peek.tag !== token.tag) {
              // Mismatched closing tag — could be omitted close
              // Treat as if close was omitted; return node
              warnings.push(
                `Malformed SGML nesting: expected </${token.tag}> but found </${peek.tag}> near line ${lineMap[tokenIndex] || lineCounter}.`,
              );
              return node;
            }
            const child = parseNode(token.tag);
            if (child) node.children.push(child);
            else break;
          }
          // Missing closing tag at end
          warnings.push(`Missing closing tag </${token.tag}> near end of document.`);
          return node;
        } else if (next.type === "text") {
          // Leaf value
          node.value = next.value;
          tokenIndex++;
          // Check for optional closing tag
          if (tokenIndex < tokens.length && tokens[tokenIndex].type === "close" && tokens[tokenIndex].tag === token.tag) {
            tokenIndex++; // consume explicit closing tag
          }
          return node;
        }
      }
      // Empty element with no children and no value
      return node;
    }

    return null;
  }

  const root = parseNode();
  return root;
}

interface SgmlToken {
  type: "open" | "close" | "text";
  tag: string;
  value?: string;
}

function tokenizeSgml(body: string): SgmlToken[] {
  const tokens: SgmlToken[] = [];
  let i = 0;
  const len = body.length;

  while (i < len) {
    // Skip whitespace between tokens
    while (i < len && /\s/.test(body[i])) i++;
    if (i >= len) break;

    if (body[i] === "<") {
      // Tag
      const end = body.indexOf(">", i);
      if (end === -1) {
        // Unterminated tag
        break;
      }
      const tagContent = body.slice(i + 1, end).trim();
      i = end + 1;

      if (tagContent.startsWith("/")) {
        tokens.push({ type: "close", tag: tagContent.slice(1).toUpperCase() });
      } else {
        // Ignore XML declarations and comments
        if (tagContent.startsWith("?") || tagContent.startsWith("!--")) continue;
        tokens.push({ type: "open", tag: tagContent.split(/\s/)[0].toUpperCase() });
      }
    } else {
      // Text content until next < or end
      let end = body.indexOf("<", i);
      if (end === -1) end = len;
      const value = body.slice(i, end).trim();
      i = end;
      if (value !== "") {
        tokens.push({ type: "text", tag: "", value });
      }
    }
  }

  return tokens;
}

function buildLineMap(text: string): number[] {
  // Simple approximation: count newlines up to each character position
  // For token index → line mapping, we'd need to track positions.
  // This is a simplified version returning a map of token index → line.
  const lines: number[] = [];
  let line = 1;
  const tokenPositions: number[] = [];
  let i = 0;
  const len = text.length;
  while (i < len) {
    while (i < len && /\s/.test(text[i])) {
      if (text[i] === "\n") line++;
      i++;
    }
    if (i >= len) break;
    tokenPositions.push(i);
    if (text[i] === "<") {
      const end = text.indexOf(">", i);
      if (end === -1) break;
      i = end + 1;
    } else {
      let end = text.indexOf("<", i);
      if (end === -1) end = len;
      i = end;
    }
  }
  for (const pos of tokenPositions) {
    let l = 1;
    for (let j = 0; j < pos; j++) {
      if (text[j] === "\n") l++;
    }
    lines.push(l);
  }
  return lines;
}

/* ------------------------------------------------------------------ */
/*  Tree traversal helpers                                             */
/* ------------------------------------------------------------------ */

/** Find all child nodes with the given tag (case-insensitive). */
export function findChildren(node: SgmlNode | null, tag: string): SgmlNode[] {
  if (!node || !node.children) return [];
  return node.children.filter((c) => c.tag === tag.toUpperCase());
}

/** Find the first child node with the given tag. */
export function findChild(node: SgmlNode | null, tag: string): SgmlNode | null {
  if (!node || !node.children) return null;
  return node.children.find((c) => c.tag === tag.toUpperCase()) || null;
}

/** Get the leaf value of a child tag. */
export function getChildValue(node: SgmlNode | null, tag: string): string | undefined {
  const child = findChild(node, tag);
  return child?.value;
}

/** Recursively find all nodes with the given tag at any depth. */
export function findAllByTag(node: SgmlNode | null, tag: string): SgmlNode[] {
  if (!node) return [];
  const upperTag = tag.toUpperCase();
  const results: SgmlNode[] = [];
  function walk(n: SgmlNode) {
    if (n.tag === upperTag) results.push(n);
    if (n.children) n.children.forEach(walk);
  }
  walk(node);
  return results;
}