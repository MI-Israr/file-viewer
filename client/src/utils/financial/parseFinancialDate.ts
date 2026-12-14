/**
 * Financial date parsing for OFX-family and QIF formats.
 *
 * Preserves the raw source date alongside the parsed calendar date.
 * Never discards timezone offsets. Returns "Invalid date" label when a
 * date cannot be parsed safely.
 */

export interface ParsedDate {
  raw: string;
  /** ISO 8601 date string (YYYY-MM-DD) or undefined if invalid. */
  iso?: string;
  /** ISO 8601 datetime string with timezone if available. */
  isoDateTime?: string;
  /** Original timezone offset string if present. */
  timezone?: string;
  /** Parsing confidence. */
  confidence: "high" | "low";
  valid: boolean;
}

/**
 * Parse an OFX-family date.
 *
 * OFX dates can be:
 *  - Date only:       20260704
 *  - With time:        20260704120000
 *  - With timezone:    20260704120000.000[-5:EST]
 *  - With fractional:  20260704120000.000
 */
export function parseOfxDate(raw: string): ParsedDate {
  const trimmed = (raw || "").trim();
  if (!trimmed) return { raw, confidence: "low", valid: false };

  // Extract timezone label: 20260704120000.000[-5:EST]
  let timezone: string | undefined;
  let datePart = trimmed;
  const tzMatch = trimmed.match(/\[([^\]]+)\]$/);
  if (tzMatch) {
    timezone = tzMatch[1];
    datePart = trimmed.slice(0, tzMatch.index).trim();
  }

  // Strip fractional seconds: .000
  datePart = datePart.replace(/\.\d+$/, "");

  // Now datePart should be YYYYMMDD or YYYYMMDDHHMMSS
  if (!/^\d{8}(\d{6})?$/.test(datePart)) {
    return { raw, confidence: "low", valid: false };
  }

  const year = datePart.slice(0, 4);
  const month = datePart.slice(4, 6);
  const day = datePart.slice(6, 8);
  const hour = datePart.length > 8 ? datePart.slice(8, 10) : "00";
  const minute = datePart.length > 8 ? datePart.slice(10, 12) : "00";
  const second = datePart.length > 8 ? datePart.slice(12, 14) : "00";

  const isoDate = `${year}-${month}-${day}`;
  if (!isValidCalendarDate(Number(year), Number(month), Number(day))) {
    return { raw, confidence: "low", valid: false };
  }

  const isoDateTime = `${isoDate}T${hour}:${minute}:${second}${timezoneOffsetString(timezone)}`;

  return {
    raw,
    iso: isoDate,
    isoDateTime,
    timezone,
    confidence: "high",
    valid: true,
  };
}

function timezoneOffsetString(tz?: string): string {
  if (!tz) return "";
  // tz like "-5:EST" or "+2" or "0"
  const match = tz.match(/^([+-]?\d+)/);
  if (!match) return "";
  const hours = Number(match[1]);
  if (isNaN(hours)) return "";
  const sign = hours >= 0 ? "+" : "-";
  const absH = Math.abs(hours);
  const h = String(absH).padStart(2, "0");
  return `${sign}${h}:00`;
}

/**
 * Parse a QIF date with configurable format.
 *
 * QIF date formats:
 *  - "mdy": Month/Day/Year  (03/04/2026 → March 4)
 *  - "dmy": Day/Month/Year  (03/04/2026 → 3 April)
 *  - "ymd": Year/Month/Day  (2026/03/04)
 *
 * Years may be 2 or 4 digits. 2-digit years use a pivot of 1950.
 */
export type QifDateFormat = "auto" | "mdy" | "dmy" | "ymd";

export function parseQifDate(
  raw: string,
  format: QifDateFormat = "auto",
): ParsedDate {
  const trimmed = (raw || "").trim();
  if (!trimmed) return { raw, confidence: "low", valid: false };

  // QIF dates can use / or - or ' as separators: 03/04'26, 3-4-2026
  const parts = trimmed.split(/[/'-]/).filter((p) => p !== "");
  if (parts.length < 3) {
    return { raw, confidence: "low", valid: false };
  }

  const [p1, p2, p3] = parts.map((p) => p.padStart(2, "0"));
  let year: string, month: string, day: string;

  const detected = format === "auto" ? detectQifFormat(trimmed) : format;

  if (detected === "ymd" || /^\d{4}$/.test(parts[0])) {
    year = p1;
    month = p2;
    day = p3;
  } else if (detected === "dmy") {
    day = p1;
    month = p2;
    year = p3;
  } else {
    // mdy (default)
    month = p1;
    day = p2;
    year = p3;
  }

  // 2-digit year pivot
  if (year.length === 2) {
    const yNum = Number(year);
    year = yNum >= 50 ? `19${year}` : `20${year}`;
  }

  if (!isValidCalendarDate(Number(year), Number(month), Number(day))) {
    return { raw, confidence: "low", valid: false };
  }

  return {
    raw,
    iso: `${year}-${month}-${day}`,
    confidence: format === "auto" ? "low" : "high",
    valid: true,
  };
}

/**
 * Auto-detect QIF date format from a single date string.
 * If the first part is > 12, it's a day (dmy). If the middle part is > 12, it's a day (mdy).
 * If the first part is 4 digits, it's ymd.
 */
export function detectQifFormat(dateStr: string): QifDateFormat {
  const parts = dateStr.split(/[/'-]/).filter((p) => p !== "");
  if (parts.length < 3) return "mdy";
  if (/^\d{4}$/.test(parts[0])) return "ymd";
  const p1 = Number(parts[0]);
  const p2 = Number(parts[1]);
  if (p1 > 12 && p2 <= 12) return "dmy";
  if (p2 > 12 && p1 <= 12) return "mdy";
  return "mdy";
}

/**
 * Analyze a collection of QIF dates to determine the most likely format.
 */
export function analyzeQifDateFormats(dates: string[]): {
  format: QifDateFormat;
  confidence: "high" | "medium" | "low";
} {
  if (dates.length === 0) return { format: "mdy", confidence: "low" };

  let mdyCount = 0;
  let dmyCount = 0;
  let ymdCount = 0;
  let ambiguous = 0;

  for (const d of dates) {
    const parts = d.split(/[/'-]/).filter((p) => p !== "");
    if (parts.length < 3) continue;
    if (/^\d{4}$/.test(parts[0])) {
      ymdCount++;
      continue;
    }
    const p1 = Number(parts[0]);
    const p2 = Number(parts[1]);
    if (p1 > 12 && p2 <= 12) dmyCount++;
    else if (p2 > 12 && p1 <= 12) mdyCount++;
    else ambiguous++;
  }

  if (ymdCount > mdyCount && ymdCount > dmyCount) {
    return { format: "ymd", confidence: "high" };
  }
  if (dmyCount > mdyCount && dmyCount > 0) {
    return { format: "dmy", confidence: dmyCount > ambiguous ? "high" : "medium" };
  }
  if (mdyCount > dmyCount && mdyCount > 0) {
    return { format: "mdy", confidence: mdyCount > ambiguous ? "high" : "medium" };
  }
  return { format: "mdy", confidence: "low" };
}

function isValidCalendarDate(year: number, month: number, day: number): boolean {
  if (month < 1 || month > 12) return false;
  if (day < 1 || day > 31) return false;
  if (year < 1900 || year > 2100) return false;
  const daysInMonth = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  const isLeap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
  const maxDay = month === 2 && isLeap ? 29 : daysInMonth[month - 1];
  return day <= maxDay;
}

/** Human-readable label for invalid dates. */
export const INVALID_DATE_LABEL = "Invalid date";