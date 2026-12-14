/**
 * Shared normalized financial-data model for FileViewerHub financial viewers.
 *
 * All format parsers (QBO, OFX, QFX, QIF) convert their source data into this
 * common model so the transaction table, account summary, statement summary,
 * search, filters, statistics, privacy scanner and exports can be shared
 * across every financial viewer.
 *
 * Uploaded file contents are never sent to a server. Everything here is
 * processed locally in the browser.
 */

/* ------------------------------------------------------------------ */
/*  Exact decimal (string-based, no floating point)                   */
/* ------------------------------------------------------------------ */

/**
 * An exact decimal value preserved as a string to avoid floating-point
 * precision loss. The sign is separate so "-0.00" is representable.
 * `scale` is the number of digits after the decimal point in `text`.
 */
export interface ExactDecimal {
  /** Original text exactly as it appeared in the source file. */
  text: string;
  /** Normalized decimal string, e.g. "-1234.56" (no grouping separators). */
  value: string;
  /** True when the amount is negative. */
  negative: boolean;
  /** Number of digits after the decimal point. */
  scale: number;
  /** Currency code if known, e.g. "USD". */
  currency?: string;
}

/* ------------------------------------------------------------------ */
/*  Accounts                                                           */
/* ------------------------------------------------------------------ */

export type FinancialAccountType =
  | "checking"
  | "savings"
  | "creditcard"
  | "money market"
  | "line of credit"
  | "investment"
  | "cash"
  | "asset"
  | "liability"
  | "unknown";

export interface FinancialAccount {
  internalId: string;
  sourceAccountId: string;
  maskedAccountId: string;
  accountType: FinancialAccountType;
  bankId?: string;
  branchId?: string;
  brokerId?: string;
  currency?: string;
  accountName?: string;
  description?: string;
  statementStart?: string;
  statementEnd?: string;
  ledgerBalance?: ExactDecimal;
  availableBalance?: ExactDecimal;
  balanceDate?: string;
  transactionCount: number;
  rawFields: Record<string, string>;
}

/* ------------------------------------------------------------------ */
/*  Splits                                                             */
/* ------------------------------------------------------------------ */

export interface FinancialSplit {
  category?: string;
  memo?: string;
  amountExact?: ExactDecimal;
  transferAccount?: string;
  rawFields: Record<string, string>;
}

/* ------------------------------------------------------------------ */
/*  Transactions                                                       */
/* ------------------------------------------------------------------ */

export type TransactionType =
  | "credit"
  | "debit"
  | "check"
  | "payment"
  | "deposit"
  | "transfer"
  | "interest"
  | "fee"
  | "investment"
  | "other";

export type InvestmentAction =
  | "buy"
  | "sell"
  | "reinvest"
  | "income"
  | "interest"
  | "dividend"
  | "transfer"
  | "split"
  | "returnofcapital"
  | "other"
  | "unknown";

export type ClearedStatus =
  | "cleared"
  | "reconciled"
  | "pending"
  | "unspecified";

export interface FinancialTransaction {
  internalId: string;
  sourceFormat: string;
  sourceRecordNumber: number;
  accountInternalId: string;
  transactionType: TransactionType;
  investmentAction?: InvestmentAction;
  postedDate?: string;
  initiatedDate?: string;
  availableDate?: string;
  rawDate?: string;
  amount?: ExactDecimal;
  currency?: string;
  name?: string;
  payee?: string;
  memo?: string;
  category?: string;
  subcategory?: string;
  transferAccount?: string;
  checkNumber?: string;
  referenceNumber?: string;
  fitId?: string;
  correctionFitId?: string;
  correctionAction?: string;
  clearedStatus: ClearedStatus;
  status?: string;
  securityId?: string;
  securityName?: string;
  units?: ExactDecimal;
  unitPrice?: ExactDecimal;
  commission?: ExactDecimal;
  fees?: ExactDecimal;
  withholding?: ExactDecimal;
  total?: ExactDecimal;
  splits: FinancialSplit[];
  tags: string[];
  address?: string;
  rawFields: Record<string, string>;
  warnings: string[];
}

/* ------------------------------------------------------------------ */
/*  Securities                                                         */
/* ------------------------------------------------------------------ */

export interface SecurityRecord {
  uniqueId?: string;
  uniqueIdType?: string;
  ticker?: string;
  name?: string;
  securityType?: string;
  unitPrice?: ExactDecimal;
  currency?: string;
  memo?: string;
  rawFields: Record<string, string>;
}

export interface PositionRecord {
  securityId?: string;
  securityName?: string;
  units?: ExactDecimal;
  unitPrice?: ExactDecimal;
  marketValue?: ExactDecimal;
  currency?: string;
  rawFields: Record<string, string>;
}

export interface PriceRecord {
  securityName?: string;
  ticker?: string;
  price?: ExactDecimal;
  date?: string;
  currency?: string;
  rawFields: Record<string, string>;
}

/* ------------------------------------------------------------------ */
/*  Categories / Classes (QIF)                                          */
/* ------------------------------------------------------------------ */

export interface CategoryRecord {
  name: string;
  description?: string;
  expense?: boolean;
  income?: boolean;
  taxRelated?: boolean;
  rawFields: Record<string, string>;
}

export interface ClassRecord {
  name: string;
  description?: string;
  rawFields: Record<string, string>;
}

export interface MemorizedTransaction {
  rawFields: Record<string, string>;
}

/* ------------------------------------------------------------------ */
/*  Institutions                                                       */
/* ------------------------------------------------------------------ */

export interface InstitutionRecord {
  id?: string;
  name?: string;
  rawFields: Record<string, string>;
}

/* ------------------------------------------------------------------ */
/*  Warnings                                                           */
/* ------------------------------------------------------------------ */

export type WarningSeverity = "warning" | "error";

export interface FinancialWarning {
  severity: WarningSeverity;
  format: string;
  account?: string;
  recordNumber?: number;
  sourceLine?: number;
  field?: string;
  message: string;
  preserved: boolean;
  exportAffected: boolean;
}

/* ------------------------------------------------------------------ */
/*  Duplicate detection                                                */
/* ------------------------------------------------------------------ */

export type DuplicateKind = "exact" | "potential";

export interface DuplicateFinding {
  kind: DuplicateKind;
  accountInternalId: string;
  transactionIds: string[];
  reason: string;
}

/* ------------------------------------------------------------------ */
/*  Privacy findings                                                   */
/* ------------------------------------------------------------------ */

export type PrivacyCategory =
  | "sensitive financial identifier"
  | "personal information"
  | "transaction detail"
  | "authentication-like value"
  | "review recommended";

export interface PrivacyFinding {
  category: PrivacyCategory;
  field: string;
  value: string;
  accountInternalId?: string;
  recordNumber?: number;
}

/* ------------------------------------------------------------------ */
/*  Format detection                                                   */
/* ------------------------------------------------------------------ */

export type DetectedFamily =
  | "qbo"
  | "ofx"
  | "qfx"
  | "qif"
  | "unknown-ofx"
  | "unsupported";

export interface FormatDetection {
  extension: string;
  family: DetectedFamily;
  version?: string;
  confidence: "high" | "medium" | "low";
  classificationWarning?: string;
  applicationSpecific?: string;
}

/* ------------------------------------------------------------------ */
/*  Headers (OFX-family)                                               */
/* ------------------------------------------------------------------ */

export interface OfxHeaders {
  [key: string]: string;
}

/* ------------------------------------------------------------------ */
/*  Dataset                                                            */
/* ------------------------------------------------------------------ */

export interface FinancialDocument {
  sourceFormat: string;
  sourceVersion?: string;
  originalFileName: string;
  fileSize: number;
  encoding: string;
  headers: OfxHeaders;
  institutions: InstitutionRecord[];
  accounts: FinancialAccount[];
  transactions: FinancialTransaction[];
  securities: SecurityRecord[];
  positions: PositionRecord[];
  prices: PriceRecord[];
  categories: CategoryRecord[];
  classes: ClassRecord[];
  memorizedTransactions: MemorizedTransaction[];
  warnings: FinancialWarning[];
  rawMetadata: Record<string, unknown>;
  detection: FormatDetection;
  qifDateFormat?: string;
  qifRecordTypes?: string[];
}

/* ------------------------------------------------------------------ */
/*  Parse result (worker → main thread)                                */
/* ------------------------------------------------------------------ */

export interface FinancialParseResult {
  document: FinancialDocument;
  rawText: string;
  filename: string;
  filesize: number;
  hasWarnings: boolean;
  parseTimeMs: number;
}

/* ------------------------------------------------------------------ */
/*  Limits                                                             */
/* ------------------------------------------------------------------ */

export const FIN_LIMITS = {
  maxFileSize: 100 * 1024 * 1024, // 100 MB
  maxTransactions: 500_000,
  maxAccounts: 1_000,
  maxSecurities: 10_000,
  maxSplitsPerTransaction: 500,
  maxQifRecords: 500_000,
  maxOfxTokens: 2_000_000,
  maxXmlDepth: 200,
  maxLineLength: 100_000,
  maxRawTextLength: 500_000,
} as const;
