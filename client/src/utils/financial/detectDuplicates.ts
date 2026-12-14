/**
 * Duplicate detection for financial transactions.
 *
 * Two categories:
 *  1. Exact source duplicates — repeated FITID within the same account (OFX-family)
 *  2. Potential duplicates — heuristic based on account, date, exact amount, payee, memo
 *
 * Never deletes or modifies records. Never claims heuristic matches are definite.
 */

import type { FinancialTransaction, DuplicateFinding } from "./finTypes";
import { compareExact } from "./parseExactAmount";

/**
 * Detect exact identifier duplicates (same FITID within same account).
 */
export function detectExactDuplicates(
  transactions: FinancialTransaction[],
): DuplicateFinding[] {
  const findings: DuplicateFinding[] = [];
  const fitidMap = new Map<string, string[]>();

  for (const txn of transactions) {
    if (!txn.fitId) continue;
    const key = `${txn.accountInternalId}:${txn.fitId}`;
    if (!fitidMap.has(key)) fitidMap.set(key, []);
    fitidMap.get(key)!.push(txn.internalId);
  }

  for (const [key, ids] of fitidMap) {
    if (ids.length > 1) {
      findings.push({
        kind: "exact",
        accountInternalId: key.split(":")[0],
        transactionIds: ids,
        reason: `Exact identifier duplicate — FITID "${key.split(":")[1]}" appears ${ids.length} times in this account.`,
      });
    }
  }

  return findings;
}

/**
 * Detect potential duplicates using a heuristic based on account, date, exact amount, payee, memo.
 *
 * This is a clearly labelled heuristic. Matches are NOT definite duplicates.
 */
export function detectPotentialDuplicates(
  transactions: FinancialTransaction[],
): DuplicateFinding[] {
  const findings: DuplicateFinding[] = [];
  const seen = new Map<string, string[]>();

  for (const txn of transactions) {
    if (!txn.postedDate || !txn.amount) continue;
    const key = [
      txn.accountInternalId,
      txn.postedDate,
      txn.amount.value,
      (txn.payee || txn.name || "").toLowerCase().trim(),
      (txn.memo || "").toLowerCase().trim(),
    ].join("|");

    if (!seen.has(key)) seen.set(key, []);
    seen.get(key)!.push(txn.internalId);
  }

  for (const [key, ids] of seen) {
    if (ids.length > 1) {
      findings.push({
        kind: "potential",
        accountInternalId: key.split("|")[0],
        transactionIds: ids,
        reason: `Potential duplicate — review required. Same account, date, exact amount, payee and memo.`,
      });
    }
  }

  return findings;
}

/**
 * Get all duplicate findings (exact + potential).
 */
export function detectAllDuplicates(
  transactions: FinancialTransaction[],
): DuplicateFinding[] {
  return [
    ...detectExactDuplicates(transactions),
    ...detectPotentialDuplicates(transactions),
  ];
}

/**
 * Check if a transaction is flagged as a duplicate.
 */
export function isDuplicate(
  txn: FinancialTransaction,
  findings: DuplicateFinding[],
): DuplicateFinding | null {
  for (const f of findings) {
    if (f.transactionIds.includes(txn.internalId)) return f;
  }
  return null;
}
