/**
 * CSV generation for admin exports.
 *
 * Separate from the route so the escaping can be tested. Getting CSV escaping
 * subtly wrong is the normal outcome, and here the input includes
 * visitor-supplied search terms.
 */

/**
 * Escape one field.
 *
 * Two separate concerns, and the second is the one people forget:
 *
 *  1. CSV quoting — a value containing a comma, quote or newline must be
 *     wrapped in quotes with inner quotes doubled.
 *  2. Formula injection — Excel and Google Sheets execute a cell beginning
 *     with =, +, - or @ when the file is opened. Search terms in this export
 *     are typed by visitors, so without this a crafted term becomes a payload
 *     in whoever opens the spreadsheet. Prefixing an apostrophe makes the
 *     cell literal text.
 */
export function csvField(value: unknown): string {
  if (value === null || value === undefined) return "";

  let text = String(value);

  // Tab and carriage return are included because both can precede a formula
  // character and still be executed.
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;

  if (/[",\n\r]/.test(text)) text = `"${text.replace(/"/g, '""')}"`;

  return text;
}

/**
 * Build a CSV document from uniform rows.
 *
 * Headers come from the first row's keys, so the caller controls column order
 * by controlling the shape of its objects.
 *
 * CRLF line endings and a leading byte-order mark are both for Excel on
 * Windows, which mis-reads UTF-8 without the BOM and shows accented
 * characters as mojibake. This file exists to be opened in Excel, so it is
 * written for Excel.
 */
export function toCsv(rows: Array<Record<string, unknown>>): string {
  if (rows.length === 0) return "";

  const headers = Object.keys(rows[0]);
  const lines = [headers.map(csvField).join(",")];

  for (const row of rows) {
    lines.push(headers.map((key) => csvField(row[key])).join(","));
  }

  return `\uFEFF${lines.join("\r\n")}\r\n`;
}
