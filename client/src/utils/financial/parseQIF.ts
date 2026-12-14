/**
 * QIF (Quicken Interchange Format) parser.
 *
 * QIF is line-oriented and uses:
 *  - A type or list header (!Type:, !Account, !Clear:*, etc.)
 *  - One-character field identifiers (D, T, P, M, N, C, L, S, E, $, etc.)
 *  - One field per line
 *  - ^ as a record terminator
 *
 * The parser:
 *  - Preserves line numbers
 *  - Preserves original field order
 *  - Preserves repeated fields
 *  - Recognizes record headers, transaction records, account blocks, list blocks
 *  - Supports split transactions
 *  - Supports investment records
 *  - Preserves unknown field codes
 *  - Reports incomplete records
 *  - Handles mixed newline styles
 *  - Handles missing final terminator
 *  - Never executes field content
 */

import type {
  FinancialDocument,
  FinancialAccount,
  FinancialTransaction,
  FinancialSplit,
  FinancialWarning,
  CategoryRecord,
  ClassRecord,
  SecurityRecord,
  PriceRecord,
  MemorizedTransaction,
  TransactionType,
  InvestmentAction,
  ClearedStatus,
  FormatDetection,
} from "./finTypes";
import { parseExactAmount } from "./parseExactAmount";
import { parseQifDate, analyzeQifDateFormats, type QifDateFormat } from "./parseFinancialDate";
import { detectFinancialFormat } from "./detectFinancialFormat";

export interface QifParseOutput {
  document: FinancialDocument;
  warnings: FinancialWarning[];
}

/**
 * Parse a QIF file from text.
 */
export function parseQif(
  text: string,
  fileName: string,
  fileSize: number,
  encoding: string,
  dateFormat: QifDateFormat = "auto",
): QifParseOutput {
  const detection = detectFinancialFormat(fileName, text);
  const warnings: FinancialWarning[] = [];
  const sourceFormat = "qif";

  // Normalize line endings
  const normalized = text.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  const lines = normalized.split("\n");

  const accounts: FinancialAccount[] = [];
  const transactions: FinancialTransaction[] = [];
  const categories: CategoryRecord[] = [];
  const classes: ClassRecord[] = [];
  const securities: SecurityRecord[] = [];
  const prices: PriceRecord[] = [];
  const memorized: MemorizedTransaction[] = [];
  const recordTypes: string[] = [];

  let currentAccountInternalId = `acct-0`;
  let currentAccountType: FinancialAccount["accountType"] = "checking";
  let currentRecordType = "";
  let recordNumber = 0;
  let accountCounter = 0;

  // Collect all dates for auto-detection
  const allDates: string[] = [];

  // First pass: collect dates for auto-detection
  if (dateFormat === "auto") {
    for (const line of lines) {
      if (line.startsWith("D") && !line.startsWith("D ")) {
        const dateVal = line.slice(1).trim();
        if (dateVal) allDates.push(dateVal);
      }
    }
  }
  const detectedFormat = dateFormat === "auto"
    ? analyzeQifDateFormats(allDates).format
    : dateFormat;

  let i = 0;
  let currentFields: Record<string, string> = {};
  let currentSplits: FinancialSplit[] = [];
  let inSplit = false;
  let currentSplit: Partial<FinancialSplit> = {};
  let currentLine = 0;

  function flushRecord() {
    if (Object.keys(currentFields).length === 0 && currentSplits.length === 0) return;

    if (currentRecordType === "Cat" || currentRecordType === "Category") {
      categories.push(parseCategory(currentFields));
    } else if (currentRecordType === "Class") {
      classes.push(parseClass(currentFields));
    } else if (currentRecordType === "Security" || currentRecordType === "SecurityList") {
      securities.push(parseSecurity(currentFields));
    } else if (currentRecordType === "Prices") {
      prices.push(parsePrice(currentFields));
    } else if (currentRecordType === "Memorized") {
      memorized.push({ rawFields: { ...currentFields } });
    } else {
      // Transaction record (bank, cash, credit card, investment, etc.)
      const txn = parseTransaction(
        currentFields,
        currentSplits,
        currentRecordType,
        sourceFormat,
        currentAccountInternalId,
        recordNumber,
        detectedFormat,
        warnings,
        currentLine,
      );
      if (txn) {
        transactions.push(txn);
        recordNumber++;
      }
    }

    currentFields = {};
    currentSplits = [];
    inSplit = false;
    currentSplit = {};
  }

  while (i < lines.length) {
    const line = lines[i];
    i++;
    currentLine = i;

    // Empty line — skip
    if (line.trim() === "") continue;

    // Record terminator
    if (line.trim() === "^") {
      flushRecord();
      continue;
    }

    // Header line (!Type:, !Account, !Clear:, etc.)
    if (line.startsWith("!")) {
      flushRecord(); // flush any pending record (missing terminator)

      if (line.startsWith("!Type:")) {
        currentRecordType = line.slice(6).trim();
        recordTypes.push(currentRecordType);
        currentAccountType = mapQifAccountType(currentRecordType);
      } else if (line.startsWith("!Account")) {
        currentRecordType = "Account";
        recordTypes.push("Account");
        // Account header may be followed by account fields (N, T, D, etc.)
        // We'll parse them into a new account
        accountCounter++;
        currentAccountInternalId = `acct-${accountCounter}`;
      } else if (line.startsWith("!Category")) {
        currentRecordType = "Cat";
        recordTypes.push("Cat");
      } else if (line.startsWith("!Class")) {
        currentRecordType = "Class";
        recordTypes.push("Class");
      } else if (line.startsWith("!Security")) {
        currentRecordType = "Security";
        recordTypes.push("Security");
      } else if (line.startsWith("!Prices")) {
        currentRecordType = "Prices";
        recordTypes.push("Prices");
      } else if (line.startsWith("!Memorized")) {
        currentRecordType = "Memorized";
        recordTypes.push("Memorized");
      } else {
        // Unknown header — preserve with warning
        currentRecordType = line.slice(1).trim();
        recordTypes.push(currentRecordType);
        warnings.push({
          severity: "warning",
          format: sourceFormat,
          sourceLine: currentLine,
          message: `Unknown QIF record type: ${currentRecordType}. Records preserved in raw view.`,
          preserved: true,
          exportAffected: false,
        });
      }
      continue;
    }

    // Field line
    const fieldCode = line[0];
    const fieldValue = line.slice(1);

    // Split fields
    if (fieldCode === "S") {
      // Start of a split category
      if (inSplit && Object.keys(currentSplit).length > 0) {
        currentSplits.push(currentSplit as FinancialSplit);
      }
      inSplit = true;
      currentSplit = { category: fieldValue, rawFields: { S: fieldValue } };
      continue;
    }
    if (fieldCode === "E") {
      // Split memo
      if (inSplit) {
        currentSplit.memo = fieldValue;
        currentSplit.rawFields!["E"] = fieldValue;
      }
      continue;
    }
    if (fieldCode === "$") {
      // Split amount
      if (inSplit) {
        currentSplit.amountExact = parseExactAmount(fieldValue);
        currentSplit.rawFields!["$"] = fieldValue;
        currentSplits.push(currentSplit as FinancialSplit);
        inSplit = false;
        currentSplit = {};
      }
      continue;
    }

    // Non-split fields
    if (inSplit && Object.keys(currentSplit).length > 0) {
      // Split without amount — push it
      currentSplits.push(currentSplit as FinancialSplit);
      inSplit = false;
      currentSplit = {};
    }

    // Handle duplicate field codes (append with index)
    if (currentFields[fieldCode] !== undefined) {
      let idx = 1;
      while (currentFields[`${fieldCode}#${idx}`] !== undefined) idx++;
      currentFields[`${fieldCode}#${idx}`] = fieldValue;
    } else {
      currentFields[fieldCode] = fieldValue;
    }

    // Account block fields (N = name, T = type, D = description)
    if (currentRecordType === "Account") {
      if (fieldCode === "N") {
        // Account name — create/update account
        const existing = accounts.find((a) => a.internalId === currentAccountInternalId);
        if (!existing) {
          accounts.push({
            internalId: currentAccountInternalId,
            sourceAccountId: "",
            maskedAccountId: "",
            accountType: currentAccountType,
            accountName: fieldValue,
            transactionCount: 0,
            rawFields: { N: fieldValue },
          });
        }
      } else if (fieldCode === "T") {
        const acct = accounts.find((a) => a.internalId === currentAccountInternalId);
        if (acct) {
          acct.accountType = mapQifAccountType(fieldValue);
          acct.rawFields["T"] = fieldValue;
        }
      }
    }
  }

  // Flush any final record (missing terminator)
  if (Object.keys(currentFields).length > 0 || currentSplits.length > 0) {
    warnings.push({
      severity: "warning",
      format: sourceFormat,
      sourceLine: currentLine,
      message: "The file ended before the final transaction was complete.",
      preserved: true,
      exportAffected: false,
    });
    flushRecord();
  }

  // If no !Account block was present, create a default account
  if (accounts.length === 0 && transactions.length > 0) {
    accounts.push({
      internalId: currentAccountInternalId,
      sourceAccountId: "",
      maskedAccountId: "",
      accountType: currentAccountType,
      transactionCount: transactions.length,
      rawFields: {},
    });
  }

  // Update account transaction counts
  for (const acct of accounts) {
    acct.transactionCount = transactions.filter((t) => t.accountInternalId === acct.internalId).length;
  }

  // Check for ambiguous dates
  if (detectedFormat === "auto" || dateFormat === "auto") {
    const analysis = analyzeQifDateFormats(allDates);
    if (analysis.confidence === "low" && allDates.length > 0) {
      warnings.push({
        severity: "warning",
        format: sourceFormat,
        field: "D",
        message: "Some QIF dates are ambiguous. Review the selected date format before exporting transactions.",
        preserved: true,
        exportAffected: true,
      });
    }
  }

  const document: FinancialDocument = {
    sourceFormat,
    originalFileName: fileName,
    fileSize,
    encoding,
    headers: {},
    institutions: [],
    accounts,
    transactions,
    securities,
    positions: [],
    prices,
    categories,
    classes,
    memorizedTransactions: memorized,
    warnings,
    rawMetadata: { recordTypes },
    detection,
    qifDateFormat: detectedFormat,
    qifRecordTypes: recordTypes,
  };

  return { document, warnings };
}

/* ------------------------------------------------------------------ */
/*  Record parsers                                                     */
/* ------------------------------------------------------------------ */

function parseTransaction(
  fields: Record<string, string>,
  splits: FinancialSplit[],
  recordType: string,
  sourceFormat: string,
  accountInternalId: string,
  recordNumber: number,
  dateFormat: QifDateFormat,
  warnings: FinancialWarning[],
  sourceLine: number,
): FinancialTransaction | null {
  const rawDate = fields["D"];
  const parsedDate = rawDate ? parseQifDate(rawDate, dateFormat) : undefined;
  const amount = fields["T"] ? parseExactAmount(fields["T"]) : undefined;
  const altAmount = fields["U"] ? parseExactAmount(fields["U"]) : undefined;
  const payee = fields["P"];
  const memo = fields["M"];
  const category = fields["L"];
  const checkNum = fields["N"];
  const cleared = fields["C"];
  const address = [fields["A1"], fields["A2"], fields["A3"], fields["A4"], fields["A5"], fields["A6"]]
    .filter(Boolean)
    .join(", ");

  // Investment fields
  const action = fields["N"] && isInvestmentType(recordType) ? undefined : undefined;
  const invAction = isInvestmentType(recordType) ? mapQifInvestmentAction(fields["N"]) : undefined;
  const securityName = fields["Y"] || fields["I"];
  const units = fields["Q"] ? parseExactAmount(fields["Q"]) : undefined;
  const unitPrice = fields["I"] ? parseExactAmount(fields["I"]) : undefined;
  const commission = fields["O"] ? parseExactAmount(fields["O"]) : undefined;
  const total = fields["T"] ? parseExactAmount(fields["T"]) : undefined;

  const txnType = isInvestmentType(recordType) ? "investment" : mapQifTransactionType(recordType, amount);

  // Validate split totals
  if (splits.length > 0 && amount) {
    const splitTotal = splits.reduce((acc, s) => {
      if (!s.amountExact) return acc;
      return acc || parseExactAmount("0");
    }, undefined as any);
    // Simple check: if split amounts exist, compare sum to parent
    const splitAmounts = splits.filter((s) => s.amountExact).map((s) => s.amountExact!);
    if (splitAmounts.length > 0) {
      let sum = parseExactAmount("0")!;
      for (const sa of splitAmounts) {
        sum = addSplit(sum, sa);
      }
      if (sum && sum.value !== amount.value) {
        warnings.push({
          severity: "warning",
          format: sourceFormat,
          account: accountInternalId,
          recordNumber: recordNumber + 1,
          sourceLine,
          field: "S",
          message: `Split totals do not equal the parent amount for transaction ${recordNumber + 1}.`,
          preserved: true,
          exportAffected: true,
        });
      }
    }
  }

  // Unknown field codes
  const knownFields = new Set(["D", "T", "U", "P", "M", "L", "N", "C", "A1", "A2", "A3", "A4", "A5", "A6", "S", "E", "$", "Y", "I", "Q", "O", "F", "W", "X", "B", "G", "V", "R", "#"]);
  for (const key of Object.keys(fields)) {
    const baseKey = key.split("#")[0];
    if (!knownFields.has(baseKey)) {
      warnings.push({
        severity: "warning",
        format: sourceFormat,
        account: accountInternalId,
        recordNumber: recordNumber + 1,
        sourceLine,
        field: baseKey,
        message: `Unknown QIF field code "${baseKey}" in transaction ${recordNumber + 1}. Preserved in raw view.`,
        preserved: true,
        exportAffected: false,
      });
    }
  }

  return {
    internalId: `txn-${recordNumber}`,
    sourceFormat,
    sourceRecordNumber: recordNumber + 1,
    accountInternalId,
    transactionType: txnType,
    investmentAction: invAction,
    postedDate: parsedDate?.iso,
    rawDate,
    amount: amount || altAmount,
    name: payee,
    payee,
    memo,
    category: category?.split(":")[0],
    subcategory: category?.split(":")[1],
    checkNumber: checkNum,
    clearedStatus: mapQifClearedStatus(cleared),
    securityName,
    units,
    unitPrice,
    commission,
    total,
    splits,
    tags: [],
    address: address || undefined,
    rawFields: { ...fields },
    warnings: [],
  };
}

function addSplit(a: any, b: any): any {
  // Simple string-based addition for split totals
  if (!a) return b;
  if (!b) return a;
  const aNum = Number(a.value);
  const bNum = Number(b.value);
  // Note: this uses floating point for simplicity in split validation;
  // the actual stored amounts remain exact strings.
  const sum = aNum + bNum;
  return { ...a, value: String(sum) };
}

function parseCategory(fields: Record<string, string>): CategoryRecord {
  return {
    name: fields["N"] || "",
    description: fields["D"],
    expense: fields["E"] === "Y" || fields["E"] === "y",
    income: fields["I"] === "Y" || fields["I"] === "y",
    taxRelated: fields["T"] === "Y" || fields["T"] === "y",
    rawFields: { ...fields },
  };
}

function parseClass(fields: Record<string, string>): ClassRecord {
  return {
    name: fields["N"] || "",
    description: fields["D"],
    rawFields: { ...fields },
  };
}

function parseSecurity(fields: Record<string, string>): SecurityRecord {
  return {
    name: fields["N"],
    ticker: fields["S"] || fields["N"],
    securityType: "QIF",
    rawFields: { ...fields },
  };
}

function parsePrice(fields: Record<string, string>): PriceRecord {
  return {
    securityName: fields["S"] || fields["N"],
    price: fields["P"] ? parseExactAmount(fields["P"]) : undefined,
    date: fields["D"],
    rawFields: { ...fields },
  };
}

/* ------------------------------------------------------------------ */
/*  Type mappers                                                       */
/* ------------------------------------------------------------------ */

function isInvestmentType(recordType: string): boolean {
  const t = recordType.toLowerCase();
  return t === "invst" || t === "inv" || t === "port" || t === "investment";
}

function mapQifAccountType(type: string): FinancialAccount["accountType"] {
  const t = type.toLowerCase();
  if (t === "bank" || t === "checking") return "checking";
  if (t === "cash") return "cash";
  if (t === "ccard" || t === "credit card" || t === "cc") return "creditcard";
  if (t === "invst" || t === "inv" || t === "port" || t === "investment") return "investment";
  if (t === "oth a" || t === "otha" || t === "asset") return "asset";
  if (t === "oth l" || t === "othl" || t === "liability") return "liability";
  return "unknown";
}

function mapQifTransactionType(recordType: string, amount?: any): TransactionType {
  const t = recordType.toLowerCase();
  if (t === "bank" || t === "checking") return amount && amount.negative ? "debit" : "credit";
  if (t === "cash") return amount && amount.negative ? "debit" : "credit";
  if (t === "ccard" || t === "cc") return amount && amount.negative ? "payment" : "credit";
  if (t === "invst" || t === "inv") return "investment";
  return "other";
}

function mapQifInvestmentAction(action?: string): InvestmentAction {
  if (!action) return "unknown";
  const a = action.toLowerCase();
  if (a.startsWith("buy")) return "buy";
  if (a.startsWith("sell") || a.startsWith("sellx")) return "sell";
  if (a.startsWith("reinv")) return "reinvest";
  if (a.startsWith("div")) return "dividend";
  if (a.startsWith("int")) return "interest";
  if (a.startsWith("xfer") || a.startsWith("x")) return "transfer";
  if (a.startsWith("shrs")) return "transfer";
  if (a.startsWith("cg")) return "income";
  return "unknown";
}

function mapQifClearedStatus(status?: string): ClearedStatus {
  if (!status) return "unspecified";
  const s = status.trim().toUpperCase();
  if (s === "C" || s === "*") return "cleared";
  if (s === "R" || s === "X") return "reconciled";
  if (s === "P") return "pending";
  return "unspecified";
}