/**
 * Exact decimal parsing and arithmetic for financial values.
 *
 * Amounts are preserved as strings to avoid JavaScript floating-point
 * precision loss. All calculations (totals, inflow, outflow, running
 * balances, split totals, duplicate comparisons) use BigInt-based
 * fixed-point arithmetic so values like 123456789012345.67 are never
 * silently rounded.
 */

import type { ExactDecimal } from "./finTypes";

/**
 * Parse a raw amount string into an ExactDecimal.
 *
 * Handles:
 *  - Leading/trailing whitespace
 *  - Optional sign (+ / -)
 *  - Grouping commas (1,234.56)
 *  - Parentheses for negatives (123.45)
 *  - Missing decimal part (123)
 *  - Missing integer part (.45)
 *  - Currency symbols ($, €, £) — stripped
 */
export function parseExactAmount(
  raw: string,
  currency?: string,
): ExactDecimal | undefined {
  if (raw == null) return undefined;
  let text = String(raw).trim();
  if (text === "") return undefined;

  let negative = false;

  // Parentheses negative notation: (123.45)
  if (text.startsWith("(") && text.endsWith(")")) {
    negative = true;
    text = text.slice(1, -1).trim();
  }

  // Strip currency symbols and common codes
  text = text.replace(/^[A-Z]{3}\s+/i, ""); // "USD 123"
  text = text.replace(/[$€£¥₹]/g, "");
  text = text.trim();

  // Explicit sign
  if (text.startsWith("-")) {
    negative = true;
    text = text.slice(1).trim();
  } else if (text.startsWith("+")) {
    text = text.slice(1).trim();
  }

  // Remove grouping commas
  text = text.replace(/,/g, "");

  // Validate: digits with optional single decimal point
  if (!/^\d*\.?\d*$/.test(text) || text === "" || text === ".") {
    return undefined;
  }

  const dotIndex = text.indexOf(".");
  let value: string;
  let scale: number;
  if (dotIndex === -1) {
    value = text;
    scale = 0;
  } else {
    const intPart = text.slice(0, dotIndex) || "0";
    const fracPart = text.slice(dotIndex + 1);
    value = `${intPart}.${fracPart}`;
    scale = fracPart.length;
  }

  // Normalize: remove leading zeros from integer part but keep at least "0"
  const normValue = normalizeDecimalString(value);

  return {
    text: String(raw).trim(),
    value: negative ? `-${normValue}` : normValue,
    negative,
    scale,
    currency,
  };
}

/** Normalize "00123.4500" → "123.4500" (preserve scale). */
function normalizeDecimalString(s: string): string {
  const [intPart, fracPart] = s.split(".");
  const normInt = intPart.replace(/^0+(?=\d)/, "") || "0";
  if (fracPart === undefined) return normInt;
  return `${normInt}.${fracPart}`;
}

/**
 * Convert an ExactDecimal to a BigInt fixed-point integer with `scale`
 * digits after the decimal point. Used for exact arithmetic.
 */
export function toFixedInt(d: ExactDecimal): { int: bigint; scale: number } {
  const [intStr, fracStr = ""] = d.value.split(".");
  const combined = intStr.replace("-", "") + fracStr;
  const int = BigInt(combined || "0");
  return { int: d.negative ? -int : int, scale: d.scale };
}

/** Add two ExactDecimal values (aligns scales). */
export function addExact(
  a: ExactDecimal | undefined,
  b: ExactDecimal | undefined,
): ExactDecimal | undefined {
  if (!a && !b) return undefined;
  if (!a) return b;
  if (!b) return a;
  const ai = toFixedInt(a);
  const bi = toFixedInt(b);
  const scale = Math.max(ai.scale, bi.scale);
  const aScaled = ai.int * BigInt(10) ** BigInt(scale - ai.scale);
  const bScaled = bi.int * BigInt(10) ** BigInt(scale - bi.scale);
  const sum = aScaled + bScaled;
  return fromFixedInt(sum, scale, a.currency || b.currency);
}

/** Subtract b from a. */
export function subExact(
  a: ExactDecimal | undefined,
  b: ExactDecimal | undefined,
): ExactDecimal | undefined {
  if (!a && !b) return undefined;
  if (!a) return b ? negate(b) : undefined;
  if (!b) return a;
  return addExact(a, negate(b));
}

function negate(d: ExactDecimal): ExactDecimal {
  return {
    ...d,
    value: d.value.startsWith("-") ? d.value.slice(1) : `-${d.value}`,
    negative: !d.negative,
  };
}

/** Convert a fixed-point BigInt back to ExactDecimal. */
function fromFixedInt(
  int: bigint,
  scale: number,
  currency?: string,
): ExactDecimal {
  const negative = int < 0;
  const abs = negative ? -int : int;
  const absStr = abs.toString().padStart(scale + 1, "0");
  const intPart = absStr.slice(0, absStr.length - scale) || "0";
  const fracPart = scale > 0 ? absStr.slice(-scale) : "";
  const value = fracPart ? `${intPart}.${fracPart}` : intPart;
  return {
    text: value,
    value: negative ? `-${value}` : value,
    negative,
    scale,
    currency,
  };
}

/** Compare two exact decimals: -1, 0, 1. */
export function compareExact(
  a: ExactDecimal | undefined,
  b: ExactDecimal | undefined,
): number {
  if (!a && !b) return 0;
  if (!a) return -1;
  if (!b) return 1;
  const ai = toFixedInt(a);
  const bi = toFixedInt(b);
  const scale = Math.max(ai.scale, bi.scale);
  const aScaled = ai.int * BigInt(10) ** BigInt(scale - ai.scale);
  const bScaled = bi.int * BigInt(10) ** BigInt(scale - bi.scale);
  if (aScaled < bScaled) return -1;
  if (aScaled > bScaled) return 1;
  return 0;
}

/** Check if amount is zero. */
export function isZeroExact(d: ExactDecimal | undefined): boolean {
  if (!d) return true;
  return d.value.replace(/^-?0+\.?0*$/, "") === "" || d.value === "0" || /^-?0(\.0+)?$/.test(d.value);
}

/** Format an ExactDecimal for display, preserving precision. */
export function formatExact(d: ExactDecimal | undefined): string {
  if (!d) return "";
  return d.value;
}

/** Format with currency code prefix. */
export function formatWithCurrency(d: ExactDecimal | undefined): string {
  if (!d) return "";
  const amt = d.value;
  return d.currency ? `${d.currency} ${amt}` : amt;
}