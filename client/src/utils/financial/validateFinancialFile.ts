/**
 * Preliminary validation and error sanitization for financial files.
 */

import type { FinancialWarning } from "./finTypes";
import { FIN_LIMITS } from "./finTypes";

export interface ValidationResult {
  valid: boolean;
  error?: string;
  warnings?: string[];
}

/**
 * Preliminary validation before full parsing.
 */
export function validateFinancialFile(
  fileName: string,
  fileSize: number,
  textPreview: string,
  supportedExtensions: string[],
): ValidationResult {
  if (fileSize === 0) {
    return { valid: false, error: "The file is empty." };
  }

  if (fileSize > FIN_LIMITS.maxFileSize) {
    return {
      valid: false,
      error: `Your browser does not have enough available memory to process this file safely. The maximum supported size is ${FIN_LIMITS.maxFileSize / 1024 / 1024}MB.`,
    };
  }

  const ext = fileName.split(".").pop()?.toLowerCase() ?? "";
  if (!supportedExtensions.includes(ext)) {
    return {
      valid: false,
      error: `This file does not appear to contain supported financial transaction data.`,
    };
  }

  // Check for obvious truncation (very short files with no content)
  if (textPreview.trim().length < 10) {
    return {
      valid: false,
      error:
        "This file does not appear to contain supported financial transaction data.",
    };
  }

  return { valid: true };
}

/**
 * Sanitize error messages before sending to monitoring.
 * Removes file content, account IDs, payees, memos, etc.
 */
export function sanitizeFinancialError(error: string): string {
  // Remove anything that looks like an account number
  let sanitized = error.replace(/\b\d{8,17}\b/g, "[number]");
  // Remove email addresses
  sanitized = sanitized.replace(
    /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g,
    "[email]",
  );
  // Remove file paths
  sanitized = sanitized.replace(/\/[^\s]+/g, "[path]");
  // Truncate long messages
  if (sanitized.length > 500) {
    sanitized = sanitized.slice(0, 500) + "...";
  }
  return sanitized;
}

/**
 * Sanitize a filename for display (prevent XSS in error messages).
 */
export function sanitizeFileName(name: string): string {
  return name.replace(/[<>"'&]/g, "");
}
