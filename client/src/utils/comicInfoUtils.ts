/**
 * Safe ComicInfo.xml parsing and reconstruction utilities.
 * ComicInfo.xml is untrusted input — we reject dangerous XML constructs
 * and only extract known metadata fields.
 */

import type { ComicInfo } from "@/types/comicArchive";
import { DOMParser as XMLDOMParser } from "@xmldom/xmldom";

/** Known ComicInfo.xml field names mapped to ComicInfo keys. */
const FIELD_MAP: Record<string, keyof ComicInfo> = {
  Title: "title",
  Series: "series",
  Number: "number",
  Count: "count",
  Volume: "volume",
  Summary: "summary",
  Year: "year",
  Month: "month",
  Day: "day",
  Writer: "writer",
  Penciller: "penciller",
  Inker: "inker",
  Colorist: "colorist",
  Letterer: "letterer",
  CoverArtist: "coverArtist",
  Editor: "editor",
  Publisher: "publisher",
  Imprint: "imprint",
  Genre: "genre",
  LanguageISO: "languageISO",
  Format: "format",
  AgeRating: "ageRating",
  Characters: "characters",
  Teams: "teams",
  Locations: "locations",
  StoryArc: "storyArc",
  SeriesGroup: "seriesGroup",
  ScanInformation: "scanInformation",
  PageCount: "pageCount",
  Manga: "manga",
};

/** Check if XML text contains dangerous constructs (DOCTYPE, ENTITY). */
export function hasDangerousXmlConstructs(xmlText: string): boolean {
  const upper = xmlText.toUpperCase();
  if (upper.includes("<!DOCTYPE")) return true;
  if (upper.includes("<!ENTITY")) return true;
  if (upper.includes("SYSTEM")) return true;
  if (upper.includes("PUBLIC")) return true;
  return false;
}

/**
 * Parse ComicInfo.xml safely using DOMParser.
 * Rejects DOCTYPE/ENTITY constructs. Only extracts known text fields.
 * Does not resolve external entities. Does not render XML as HTML.
 */
export function parseComicInfo(xmlText: string): ComicInfo | null {
  if (hasDangerousXmlConstructs(xmlText)) {
    return null;
  }

  try {
    const parser = typeof DOMParser !== "undefined" ? new DOMParser() : new XMLDOMParser();
    const doc = parser.parseFromString(xmlText, "text/xml");

    // Check for parser errors
    const parserErrors = doc.getElementsByTagName("parsererror");
    if (parserErrors && parserErrors.length > 0) return null;

    const root = doc.documentElement;
    if (!root || root.tagName.toLowerCase() !== "comicinfo") return null;

    const info: ComicInfo = {};
    let hasAnyField = false;

    for (const [tagName, key] of Object.entries(FIELD_MAP)) {
      const els = root.getElementsByTagName(tagName);
      if (els && els.length > 0 && els[0].textContent) {
        const text = els[0].textContent.trim();
        if (text) {
          (info as Record<string, unknown>)[key] = text;
          hasAnyField = true;
        }
      }
    }

    return hasAnyField ? info : null;
  } catch {
    return null;
  }
}

/** XML-escape text for safe reconstruction. */
function xmlEscape(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/**
 * Reconstruct a safe ComicInfo.xml from parsed metadata.
 * No DTD, no entity definitions, no external resources.
 * Only includes fields that have values.
 */
export function reconstructComicInfo(info: ComicInfo): string {
  const lines: string[] = ['<?xml version="1.0" encoding="UTF-8"?>', "<ComicInfo>"];

  for (const [tagName, key] of Object.entries(FIELD_MAP)) {
    const value = (info as Record<string, unknown>)[key];
    if (typeof value === "string" && value) {
      lines.push(`  <${tagName}>${xmlEscape(value)}</${tagName}>`);
    }
  }

  lines.push("</ComicInfo>");
  return lines.join("\n");
}

/**
 * Check if ComicInfo Manga field indicates right-to-left reading.
 * Values like "YesAndRightToLeft" indicate RTL manga.
 */
export function isMangaRtl(mangaValue: string | undefined): boolean {
  if (!mangaValue) return false;
  const lower = mangaValue.toLowerCase();
  return lower === "yesandrighttoleft" || lower === "yesrtl";
}

/** Check if ComicInfo Manga field indicates manga at all. */
export function isManga(mangaValue: string | undefined): boolean {
  if (!mangaValue) return false;
  const lower = mangaValue.toLowerCase();
  return lower === "yes" || lower === "yesandrighttoleft" || lower === "yesrtl";
}