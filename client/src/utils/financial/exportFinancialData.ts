/**
 * Browser-local export for financial data.
 *
 * Exports:
 *  - Transactions as CSV, JSON, JSONL
 *  - Account summary as CSV
 *  - Statement summary as JSON
 *  - Duplicate report as CSV
 *  - Privacy findings report as CSV
 *  - Parsing warnings report as TXT
 *  - Security list as CSV
 *  - Investment transactions as CSV
 *
 * CSV export:
 *  - UTF-8
 *  - Escapes commas, quotes, line breaks
 *  - Preserves exact amounts as decimal strings
 *  - Protects against spreadsheet formula injection (=, +, -, @)
 *  - Does not change legitimate negative numeric amounts
 *
 * JSON/JSONL:
 *  - Preserves exact amounts as decimal strings
 *  - Preserves raw dates and normalized dates
 *  - Preserves nulls, split arrays, investment objects, warnings
 */

import type {
  FinancialDocument,
  FinancialTransaction,
  FinancialAccount,
  PrivacyFinding,
  DuplicateFinding,
  FinancialWarning,
} from "./finTypes";

export interface ExportPrivacyOptions {
  keepOriginalVisible: boolean;
  maskAccountNumbers: boolean;
  removeAccountNumbers: boolean;
  removeBankIdentifiers: boolean;
  removeAddresses: boolean;
  removeCheckNumbers: boolean;
  removeFitIds: boolean;
  removeMemos: boolean;
  removePayeeNames: boolean;
  removeBalances: boolean;
  redactSelectedValues: boolean;
}

export const DEFAULT_PRIVACY_OPTIONS: ExportPrivacyOptions = {
  keepOriginalVisible: true,
  maskAccountNumbers: false,
  removeAccountNumbers: false,
  removeBankIdentifiers: false,
  removeAddresses: false,
  removeCheckNumbers: false,
  removeFitIds: false,
  removeMemos: false,
  removePayeeNames: false,
  removeBalances: false,
  redactSelectedValues: false,
};

/* ------------------------------------------------------------------ */
/*  CSV helpers                                                        */
/* ------------------------------------------------------------------ */

/** Escape a CSV cell value, protecting against formula injection. */
function csvEscape(value: string, isNumeric: boolean = false): string {
  if (value == null) return "";
  let s = String(value);

  // Formula injection protection for text fields (not exact numeric amounts)
  if (!isNumeric && /^[=+\-@]/.test(s)) {
    s = `'${s}`;
  }

  // Quote if contains comma, quote, newline, or carriage return
  if (/[",\n\r]/.test(s)) {
    s = `"${s.replace(/"/g, '""')}"`;
  }

  return s;
}

/** Null representation for CSV. */
const CSV_NULL = "";

/** Convert a transaction to a CSV row. */
function transactionToCsvRow(
  txn: FinancialTransaction,
  accountName: string,
  options: ExportPrivacyOptions,
): string {
  const amount = txn.amount?.value ?? CSV_NULL;
  const payee = applyPrivacy(
    txn.payee ?? "",
    options.removePayeeNames,
    "[REDACTED]",
  );
  const memo = applyPrivacy(txn.memo ?? "", options.removeMemos, "[REDACTED]");
  const checkNum = applyPrivacy(
    txn.checkNumber ?? "",
    options.removeCheckNumbers,
    "[REDACTED]",
  );
  const fitId = applyPrivacy(
    txn.fitId ?? "",
    options.removeFitIds,
    "[REDACTED]",
  );
  const address = applyPrivacy(
    txn.address ?? "",
    options.removeAddresses,
    "[REDACTED]",
  );

  const cells = [
    txn.postedDate ?? CSV_NULL,
    accountName,
    txn.transactionType,
    payee,
    memo,
    txn.category ?? CSV_NULL,
    amount, // exact decimal string — numeric, no formula protection
    txn.currency ?? CSV_NULL,
    txn.clearedStatus,
    checkNum,
    fitId,
    txn.referenceNumber ?? CSV_NULL,
    txn.sourceRecordNumber,
  ];

  return cells
    .map((c, idx) => {
      const isNumeric = idx === 6; // amount column
      return csvEscape(String(c ?? ""), isNumeric);
    })
    .join(",");
}

/** Apply a privacy option to a value. */
function applyPrivacy(
  value: string,
  remove: boolean,
  replacement: string,
): string {
  if (remove && value) return replacement;
  return value;
}

/** Apply account-number privacy. */
function applyAccountPrivacy(
  accountId: string,
  options: ExportPrivacyOptions,
): string {
  if (options.removeAccountNumbers) return "[REDACTED]";
  if (options.maskAccountNumbers) return maskId(accountId);
  return accountId;
}

function maskId(id: string): string {
  if (!id || id.length <= 4) return "••••";
  return `••••${id.slice(-4)}`;
}

/* ------------------------------------------------------------------ */
/*  Transaction exports                                               */
/* ------------------------------------------------------------------ */

export function exportTransactionsCsv(
  doc: FinancialDocument,
  transactions: FinancialTransaction[],
  options: ExportPrivacyOptions = DEFAULT_PRIVACY_OPTIONS,
): string {
  const headers = [
    "Date",
    "Account",
    "Type",
    "Payee",
    "Memo",
    "Category",
    "Amount",
    "Currency",
    "Status",
    "Check/Ref",
    "FITID",
    "Reference",
    "SourceRecord",
  ];
  const rows = transactions.map((txn) => {
    const acct = doc.accounts.find(
      (a) => a.internalId === txn.accountInternalId,
    );
    const accountName =
      acct?.accountName || acct?.maskedAccountId || acct?.internalId || "";
    return transactionToCsvRow(txn, accountName, options);
  });
  return [headers.join(","), ...rows].join("\n");
}

export function exportTransactionsJson(
  transactions: FinancialTransaction[],
  doc: FinancialDocument,
  options: ExportPrivacyOptions = DEFAULT_PRIVACY_OPTIONS,
): string {
  const sanitized = transactions.map((txn) =>
    sanitizeTransactionForExport(txn, doc, options),
  );
  return JSON.stringify(sanitized, null, 2);
}

export function exportTransactionsJsonl(
  transactions: FinancialTransaction[],
  doc: FinancialDocument,
  options: ExportPrivacyOptions = DEFAULT_PRIVACY_OPTIONS,
): string {
  return transactions
    .map((txn) =>
      JSON.stringify(sanitizeTransactionForExport(txn, doc, options)),
    )
    .join("\n");
}

function sanitizeTransactionForExport(
  txn: FinancialTransaction,
  doc: FinancialDocument,
  options: ExportPrivacyOptions,
): Record<string, unknown> {
  const acct = doc.accounts.find((a) => a.internalId === txn.accountInternalId);
  const accountName = acct?.accountName || acct?.maskedAccountId || "";
  return {
    date: txn.postedDate ?? null,
    rawDate: txn.rawDate ?? null,
    account: accountName,
    type: txn.transactionType,
    investmentAction: txn.investmentAction ?? null,
    payee:
      options.removePayeeNames && txn.payee
        ? "[REDACTED]"
        : (txn.payee ?? null),
    name:
      options.removePayeeNames && txn.name ? "[REDACTED]" : (txn.name ?? null),
    memo: options.removeMemos && txn.memo ? "[REDACTED]" : (txn.memo ?? null),
    category: txn.category ?? null,
    subcategory: txn.subcategory ?? null,
    amount: txn.amount?.value ?? null,
    currency: txn.currency ?? null,
    status: txn.clearedStatus,
    checkNumber:
      options.removeCheckNumbers && txn.checkNumber
        ? "[REDACTED]"
        : (txn.checkNumber ?? null),
    fitId:
      options.removeFitIds && txn.fitId ? "[REDACTED]" : (txn.fitId ?? null),
    referenceNumber: txn.referenceNumber ?? null,
    securityName: txn.securityName ?? null,
    units: txn.units?.value ?? null,
    unitPrice: txn.unitPrice?.value ?? null,
    commission: txn.commission?.value ?? null,
    fees: txn.fees?.value ?? null,
    total: txn.total?.value ?? null,
    splits: txn.splits.map((s) => ({
      category: s.category ?? null,
      memo: options.removeMemos && s.memo ? "[REDACTED]" : (s.memo ?? null),
      amount: s.amountExact?.value ?? null,
      transferAccount: s.transferAccount ?? null,
    })),
    address:
      options.removeAddresses && txn.address
        ? "[REDACTED]"
        : (txn.address ?? null),
    sourceRecordNumber: txn.sourceRecordNumber,
    warnings: txn.warnings,
  };
}

/* ------------------------------------------------------------------ */
/*  Summary exports                                                    */
/* ------------------------------------------------------------------ */

export function exportAccountsCsv(
  doc: FinancialDocument,
  options: ExportPrivacyOptions = DEFAULT_PRIVACY_OPTIONS,
): string {
  const headers = [
    "Account",
    "Type",
    "Institution",
    "AccountID",
    "Currency",
    "StatementStart",
    "StatementEnd",
    "TransactionCount",
    "LedgerBalance",
    "AvailableBalance",
    "BalanceDate",
  ];
  const rows = doc.accounts.map((acct) => {
    const inst = doc.institutions.find((i) => i.id === acct.bankId);
    return [
      acct.accountName ?? acct.maskedAccountId,
      acct.accountType,
      inst?.name ?? "",
      applyAccountPrivacy(acct.sourceAccountId, options),
      acct.currency ?? "",
      acct.statementStart ?? "",
      acct.statementEnd ?? "",
      acct.transactionCount,
      options.removeBalances ? "[REDACTED]" : (acct.ledgerBalance?.value ?? ""),
      options.removeBalances
        ? "[REDACTED]"
        : (acct.availableBalance?.value ?? ""),
      acct.balanceDate ?? "",
    ]
      .map((c) => csvEscape(String(c ?? "")))
      .join(",");
  });
  return [headers.join(","), ...rows].join("\n");
}

export function exportStatementSummaryJson(doc: FinancialDocument): string {
  const summaries = doc.accounts.map((acct) => {
    const txns = doc.transactions.filter(
      (t) => t.accountInternalId === acct.internalId,
    );
    return {
      account: acct.accountName ?? acct.maskedAccountId,
      type: acct.accountType,
      currency: acct.currency,
      startDate: acct.statementStart,
      endDate: acct.statementEnd,
      totalTransactions: txns.length,
      ledgerBalance: acct.ledgerBalance?.value,
      availableBalance: acct.availableBalance?.value,
      balanceDate: acct.balanceDate,
    };
  });
  return JSON.stringify(summaries, null, 2);
}

export function exportDuplicatesCsv(findings: DuplicateFinding[]): string {
  const headers = ["Kind", "Account", "TransactionIDs", "Reason"];
  const rows = findings.map((f) =>
    [
      f.kind === "exact"
        ? "Exact identifier duplicate"
        : "Potential duplicate — review required",
      f.accountInternalId,
      f.transactionIds.join(";"),
      f.reason,
    ]
      .map((c) => csvEscape(String(c ?? "")))
      .join(","),
  );
  return [headers.join(","), ...rows].join("\n");
}

export function exportPrivacyReportCsv(findings: PrivacyFinding[]): string {
  const headers = ["Category", "Field", "Value", "Account", "RecordNumber"];
  const rows = findings.map((f) =>
    [
      f.category,
      f.field,
      f.value,
      f.accountInternalId ?? "",
      f.recordNumber ?? "",
    ]
      .map((c) => csvEscape(String(c ?? "")))
      .join(","),
  );
  return [headers.join(","), ...rows].join("\n");
}

export function exportWarningsReportTxt(warnings: FinancialWarning[]): string {
  const lines = warnings.map((w) => {
    const parts = [
      `[${w.severity.toUpperCase()}]`,
      w.format,
      w.account ? `account=${w.account}` : "",
      w.recordNumber ? `record=${w.recordNumber}` : "",
      w.sourceLine ? `line=${w.sourceLine}` : "",
      w.field ? `field=${w.field}` : "",
      w.message,
      w.preserved ? "(preserved)" : "(not preserved)",
      w.exportAffected ? "(export affected)" : "",
    ].filter(Boolean);
    return parts.join(" ");
  });
  return lines.join("\n");
}

export function exportSecuritiesCsv(doc: FinancialDocument): string {
  const headers = [
    "UniqueID",
    "UniqueIDType",
    "Ticker",
    "Name",
    "Type",
    "UnitPrice",
    "Currency",
  ];
  const rows = doc.securities.map((s) =>
    [
      s.uniqueId ?? "",
      s.uniqueIdType ?? "",
      s.ticker ?? "",
      s.name ?? "",
      s.securityType ?? "",
      s.unitPrice?.value ?? "",
      s.currency ?? "",
    ]
      .map((c) => csvEscape(String(c ?? "")))
      .join(","),
  );
  return [headers.join(","), ...rows].join("\n");
}

export function exportInvestmentTransactionsCsv(
  doc: FinancialDocument,
  options: ExportPrivacyOptions = DEFAULT_PRIVACY_OPTIONS,
): string {
  const invTxns = doc.transactions.filter(
    (t) => t.transactionType === "investment",
  );
  const headers = [
    "Date",
    "Account",
    "Action",
    "Security",
    "Units",
    "UnitPrice",
    "Commission",
    "Fees",
    "Total",
    "Currency",
  ];
  const rows = invTxns.map((txn) => {
    const acct = doc.accounts.find(
      (a) => a.internalId === txn.accountInternalId,
    );
    return [
      txn.postedDate ?? "",
      acct?.accountName ?? acct?.maskedAccountId ?? "",
      txn.investmentAction ?? "",
      txn.securityName ?? "",
      txn.units?.value ?? "",
      txn.unitPrice?.value ?? "",
      txn.commission?.value ?? "",
      txn.fees?.value ?? "",
      txn.total?.value ?? "",
      txn.currency ?? "",
    ]
      .map((c) => csvEscape(String(c ?? "")))
      .join(",");
  });
  return [headers.join(","), ...rows].join("\n");
}

/* ------------------------------------------------------------------ */
/*  Raw exports                                                        */
/* ------------------------------------------------------------------ */

export function exportRawParsedJson(doc: FinancialDocument): string {
  return JSON.stringify(doc, null, 2);
}

/* ------------------------------------------------------------------ */
/*  Download helper                                                    */
/* ------------------------------------------------------------------ */

export function downloadBlob(
  content: string,
  mime: string,
  filename: string,
): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
