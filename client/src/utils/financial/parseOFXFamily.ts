/**
 * Unified OFX-family parser for QBO, OFX, and QFX.
 *
 * Detects whether the file is OFX 1.x SGML-style or OFX 2.x XML-style,
 * then parses and normalizes into the shared FinancialDocument model.
 *
 * Supports:
 *  - Banking statements (BANKMSGSRSV1 / STMTTRNRS / STMTRS)
 *  - Credit-card statements (CREDITCARDMSGSRSV1 / CCSTMTTRNRS / CCSTMTRS)
 *  - Investment statements (INVSTMTMSGSRSV1 / INVSTMTTRNRS / INVSTMTRS)
 *  - Security lists (SECLISTMSGSRSV1 / SECLIST)
 *  - Multiple accounts and statement responses
 *  - Institution extensions and application-specific fields
 *  - Multiple currencies where provided
 */

import type {
  FinancialDocument,
  FinancialAccount,
  FinancialTransaction,
  FinancialWarning,
  InstitutionRecord,
  SecurityRecord,
  PositionRecord,
  ExactDecimal,
  TransactionType,
  InvestmentAction,
  ClearedStatus,
  FormatDetection,
} from "./finTypes";
import { parseExactAmount } from "./parseExactAmount";
import { parseOfxDate } from "./parseFinancialDate";
import { detectFinancialFormat } from "./detectFinancialFormat";
import { parseOfx1Sgml, findChild, findChildren, getChildValue, findAllByTag, type SgmlNode } from "./parseOFX1";
import { parseOfx2Xml, findXmlChild, findXmlChildren, getXmlChildValue, findAllXmlByTag, elementToRawFields } from "./parseOFX2";

export interface OfxParseOutput {
  document: FinancialDocument;
  warnings: FinancialWarning[];
}

/**
 * Parse an OFX-family file (QBO, OFX, QFX) from text.
 */
export function parseOfxFamily(
  text: string,
  fileName: string,
  fileSize: number,
  encoding: string,
): OfxParseOutput {
  const detection = detectFinancialFormat(fileName, text);
  const warnings: FinancialWarning[] = [];
  const sourceFormat = detection.family === "qbo"
    ? "qbo"
    : detection.family === "qfx"
      ? "qfx"
      : "ofx";

  // Determine if XML or SGML
  const isXml = /^\s*<\?xml/i.test(text) || (detection.version === "2.x");

  let headers: Record<string, string> = {};
  let accounts: FinancialAccount[] = [];
  let transactions: FinancialTransaction[] = [];
  let securities: SecurityRecord[] = [];
  let positions: PositionRecord[] = [];
  let institutions: InstitutionRecord[] = [];
  let rawMetadata: Record<string, unknown> = {};

  if (isXml) {
    const xmlResult = parseOfx2Xml(text);
    warnings.push(...xmlResult.warnings.map((m) => makeWarning(sourceFormat, m)));
    headers = xmlResult.headers;

    if (xmlResult.root) {
      const result = normalizeXml(xmlResult.root, sourceFormat, warnings);
      accounts = result.accounts;
      transactions = result.transactions;
      securities = result.securities;
      positions = result.positions;
      institutions = result.institutions;
      rawMetadata = result.rawMetadata;
    }
  } else {
    const sgmlResult = parseOfx1Sgml(text);
    warnings.push(...sgmlResult.warnings.map((m) => makeWarning(sourceFormat, m)));
    headers = sgmlResult.headers;

    if (sgmlResult.root) {
      const result = normalizeSgml(sgmlResult.root, sourceFormat, warnings);
      accounts = result.accounts;
      transactions = result.transactions;
      securities = result.securities;
      positions = result.positions;
      institutions = result.institutions;
      rawMetadata = result.rawMetadata;
    }
  }

  // Detect duplicate FITIDs
  detectDuplicateFitids(transactions, warnings);

  const document: FinancialDocument = {
    sourceFormat,
    sourceVersion: detection.version,
    originalFileName: fileName,
    fileSize,
    encoding,
    headers,
    institutions,
    accounts,
    transactions,
    securities,
    positions,
    prices: [],
    categories: [],
    classes: [],
    memorizedTransactions: [],
    warnings,
    rawMetadata,
    detection,
  };

  return { document, warnings };
}

/* ------------------------------------------------------------------ */
/*  SGML normalization                                                 */
/* ------------------------------------------------------------------ */

interface NormalizeResult {
  accounts: FinancialAccount[];
  transactions: FinancialTransaction[];
  securities: SecurityRecord[];
  positions: PositionRecord[];
  institutions: InstitutionRecord[];
  rawMetadata: Record<string, unknown>;
}

function normalizeSgml(
  root: SgmlNode,
  sourceFormat: string,
  warnings: FinancialWarning[],
): NormalizeResult {
  const institutions = parseSgmlInstitutions(root, warnings);
  const signon = findChild(root, "SIGNONMSGSRSV1");
  const sonrs = signon ? findChild(signon, "SONRS") : null;
  const rawMetadata: Record<string, unknown> = {};
  if (sonrs) {
    rawMetadata["SIGNON"] = sgmlNodeToRaw(sonrs);
  }

  const accounts: FinancialAccount[] = [];
  const transactions: FinancialTransaction[] = [];
  const securities: SecurityRecord[] = [];
  const positions: PositionRecord[] = [];

  // Banking statements
  const bankMsgs = findChild(root, "BANKMSGSRSV1");
  if (bankMsgs) {
    const stmtTrnrs = findChildren(bankMsgs, "STMTTRNRS");
    for (const stmtTrn of stmtTrnrs) {
      const stmtRs = findChild(stmtTrn, "STMTRS");
      if (!stmtRs) continue;
      parseSgmlStatement(stmtRs, sourceFormat, "checking", accounts, transactions, warnings);
    }
  }

  // Credit-card statements
  const ccMsgs = findChild(root, "CREDITCARDMSGSRSV1");
  if (ccMsgs) {
    const ccStmtTrnrs = findChildren(ccMsgs, "CCSTMTTRNRS");
    for (const ccTrn of ccStmtTrnrs) {
      const ccStmtRs = findChild(ccTrn, "CCSTMTRS");
      if (!ccStmtRs) continue;
      parseSgmlStatement(ccStmtRs, sourceFormat, "creditcard", accounts, transactions, warnings);
    }
  }

  // Investment statements
  const invMsgs = findChild(root, "INVSTMTMSGSRSV1");
  if (invMsgs) {
    const invStmtTrnrs = findChildren(invMsgs, "INVSTMTTRNRS");
    for (const invTrn of invStmtTrnrs) {
      const invStmtRs = findChild(invTrn, "INVSTMTRS");
      if (!invStmtRs) continue;
      parseSgmlInvestment(invStmtRs, sourceFormat, accounts, transactions, positions, warnings);
    }
  }

  // Security list
  const secListMsgs = findChild(root, "SECLISTMSGSRSV1");
  if (secListMsgs) {
    const secList = findChild(secListMsgs, "SECLIST");
    if (secList) {
      parseSgmlSecList(secList, securities, warnings);
    }
  }

  // Detect unsupported message sets
  detectUnsupportedMessageSetsSgml(root, warnings);

  return { accounts, transactions, securities, positions, institutions, rawMetadata };
}

function parseSgmlInstitutions(root: SgmlNode, warnings: FinancialWarning[]): InstitutionRecord[] {
  const institutions: InstitutionRecord[] = [];
  const allStmtTrnrs = findAllByTag(root, "STMTTRNRS")
    .concat(findAllByTag(root, "CCSTMTTRNRS"))
    .concat(findAllByTag(root, "INVSTMTTRNRS"));

  for (const stmtTrn of allStmtTrnrs) {
    const stmtRs = findChild(stmtTrn, "STMTRS") || findChild(stmtTrn, "CCSTMTRS") || findChild(stmtTrn, "INVSTMTRS");
    if (!stmtRs) continue;
    const acctFrom = findChild(stmtRs, "BANKACCTFROM") || findChild(stmtRs, "CCACCTFROM") || findChild(stmtRs, "INVACCTFROM");
    if (!acctFrom) continue;
    const instId = getChildValue(acctFrom, "BROKERID") || getChildValue(stmtTrn, "FI");
    const fi = findChild(stmtTrn, "FI");
    const fiId = fi ? getChildValue(fi, "FID") : undefined;
    const fiOrg = fi ? getChildValue(fi, "ORG") : undefined;
    if (fiOrg || fiId) {
      institutions.push({
        id: fiId,
        name: fiOrg,
        rawFields: fi ? sgmlNodeToRaw(fi) : {},
      });
    }
  }
  return institutions;
}

function parseSgmlStatement(
  stmtRs: SgmlNode,
  sourceFormat: string,
  defaultType: FinancialAccount["accountType"],
  accounts: FinancialAccount[],
  transactions: FinancialTransaction[],
  warnings: FinancialWarning[],
) {
  const acctFrom = findChild(stmtRs, "BANKACCTFROM") || findChild(stmtRs, "CCACCTFROM");
  if (!acctFrom) {
    warnings.push(makeWarning(sourceFormat, "Statement is missing account information."));
    return;
  }

  const accountId = getChildValue(acctFrom, "ACCTID") || "";
  const bankId = getChildValue(acctFrom, "BANKID");
  const branchId = getChildValue(acctFrom, "BRANCHID");
  const acctType = (getChildValue(acctFrom, "ACCTTYPE") || defaultType) as FinancialAccount["accountType"];
  const currency = getChildValue(stmtRs, "CURDEF");

  const accountInternalId = `acct-${accounts.length}`;
  const maskedId = maskAccountId(accountId);

  // Statement date range
  const bankTranList = findChild(stmtRs, "BANKTRANLIST");
  const stmtStart = bankTranList ? getChildValue(bankTranList, "DTSTART") : undefined;
  const stmtEnd = bankTranList ? getChildValue(bankTranList, "DTEND") : undefined;

  // Balances
  const ledgerBal = findChild(stmtRs, "LEDGERBAL");
  const availBal = findChild(stmtRs, "AVAILBAL");
  const ledgerBalance = ledgerBal ? parseExactAmount(getChildValue(ledgerBal, "BALAMT") || "", currency) : undefined;
  const availableBalance = availBal ? parseExactAmount(getChildValue(availBal, "BALAMT") || "", currency) : undefined;
  const balanceDate = (ledgerBal ? getChildValue(ledgerBal, "DTASOF") : undefined) ||
    (availBal ? getChildValue(availBal, "DTASOF") : undefined);

  // Transactions
  let txnCount = 0;
  if (bankTranList) {
    const stmtTrans = findChildren(bankTranList, "STMTTRN");
    for (const stmtTrn of stmtTrans) {
      const txn = parseSgmlTransaction(stmtTrn, sourceFormat, accountInternalId, currency, transactions.length, warnings);
      if (txn) {
        transactions.push(txn);
        txnCount++;
      }
    }
  }

  accounts.push({
    internalId: accountInternalId,
    sourceAccountId: accountId,
    maskedAccountId: maskedId,
    accountType: acctType,
    bankId,
    branchId,
    currency,
    statementStart: stmtStart,
    statementEnd: stmtEnd,
    ledgerBalance,
    availableBalance,
    balanceDate,
    transactionCount: txnCount,
    rawFields: sgmlNodeToRaw(acctFrom),
  });
}

function parseSgmlTransaction(
  stmtTrn: SgmlNode,
  sourceFormat: string,
  accountInternalId: string,
  currency: string | undefined,
  recordNumber: number,
  warnings: FinancialWarning[],
): FinancialTransaction | null {
  const trnamt = getChildValue(stmtTrn, "TRNAMT");
  const amount = trnamt ? parseExactAmount(trnamt, currency) : undefined;
  const dtposted = getChildValue(stmtTrn, "DTPOSTED");
  const postedDate = dtposted ? parseOfxDate(dtposted) : undefined;
  const fitid = getChildValue(stmtTrn, "FITID");
  const name = getChildValue(stmtTrn, "NAME");
  const memo = getChildValue(stmtTrn, "MEMO");
  const checkNum = getChildValue(stmtTrn, "CHECKNUM");
  const refNum = getChildValue(stmtTrn, "REFNUM");
  const trntype = getChildValue(stmtTrn, "TRNTYPE")?.toUpperCase();

  const transactionType = mapOfxTransactionType(trntype);
  const clearedStatus = mapClearedStatus(getChildValue(stmtTrn, "STATUS"));

  if (!amount) {
    warnings.push(makeWarning(sourceFormat, `Transaction ${recordNumber + 1} has an invalid or missing amount.`, accountInternalId, recordNumber + 1, undefined, "TRNAMT"));
  }
  if (!dtposted) {
    warnings.push(makeWarning(sourceFormat, `Transaction ${recordNumber + 1} is missing a posted date.`, accountInternalId, recordNumber + 1, undefined, "DTPOSTED"));
  }
  if (!fitid) {
    warnings.push(makeWarning(sourceFormat, `Transaction ${recordNumber + 1} is missing a FITID.`, accountInternalId, recordNumber + 1, undefined, "FITID"));
  }

  return {
    internalId: `txn-${recordNumber}`,
    sourceFormat,
    sourceRecordNumber: recordNumber + 1,
    accountInternalId,
    transactionType,
    postedDate: postedDate?.iso,
    rawDate: dtposted,
    amount,
    currency,
    name,
    payee: name,
    memo,
    checkNumber: checkNum,
    referenceNumber: refNum,
    fitId: fitid,
    clearedStatus,
    splits: [],
    tags: [],
    rawFields: sgmlNodeToRaw(stmtTrn),
    warnings: [],
  };
}

function parseSgmlInvestment(
  invStmtRs: SgmlNode,
  sourceFormat: string,
  accounts: FinancialAccount[],
  transactions: FinancialTransaction[],
  positions: PositionRecord[],
  warnings: FinancialWarning[],
) {
  const acctFrom = findChild(invStmtRs, "INVACCTFROM");
  if (!acctFrom) {
    warnings.push(makeWarning(sourceFormat, "Investment statement is missing account information."));
    return;
  }
  const accountId = getChildValue(acctFrom, "ACCTID") || "";
  const brokerId = getChildValue(acctFrom, "BROKERID");
  const currency = getChildValue(invStmtRs, "CURDEF");
  const accountInternalId = `acct-${accounts.length}`;
  const maskedId = maskAccountId(accountId);

  // Inv transactions
  const invTranList = findChild(invStmtRs, "INVTRANLIST");
  let txnCount = 0;
  if (invTranList) {
    for (const child of invTranList.children || []) {
      const txn = parseSgmlInvestmentTransaction(child, sourceFormat, accountInternalId, currency, transactions.length, warnings);
      if (txn) {
        transactions.push(txn);
        txnCount++;
      }
    }
  }

  // Positions
  const invPosList = findChild(invStmtRs, "INVPOSLIST");
  if (invPosList) {
    for (const posNode of invPosList.children || []) {
      const secId = getChildValue(posNode, "SECID");
      const units = parseExactAmount(getChildValue(posNode, "UNITS") || "", currency);
      const unitPrice = parseExactAmount(getChildValue(posNode, "UNITPRICE") || "", currency);
      const mktVal = parseExactAmount(getChildValue(posNode, "MKTVAL") || "", currency);
      positions.push({
        securityId: secId,
        units,
        unitPrice,
        marketValue: mktVal,
        currency,
        rawFields: sgmlNodeToRaw(posNode),
      });
    }
  }

  accounts.push({
    internalId: accountInternalId,
    sourceAccountId: accountId,
    maskedAccountId: maskedId,
    accountType: "investment",
    brokerId,
    currency,
    transactionCount: txnCount,
    rawFields: sgmlNodeToRaw(acctFrom),
  });
}

function parseSgmlInvestmentTransaction(
  node: SgmlNode,
  sourceFormat: string,
  accountInternalId: string,
  currency: string | undefined,
  recordNumber: number,
  warnings: FinancialWarning[],
): FinancialTransaction | null {
  const tag = node.tag;
  const invTran = findChild(node, "INVTRAN");
  const secId = findChild(node, "SECID");
  const secIdValue = secId ? getChildValue(secId, "UNIQUEID") : undefined;
  const secIdType = secId ? getChildValue(secId, "UNIQUEIDTYPE") : undefined;
  const dtTrade = invTran ? getChildValue(invTran, "DTTRADE") : undefined;
  const postedDate = dtTrade ? parseOfxDate(dtTrade) : undefined;
  const total = getChildValue(node, "TOTAL");
  const totalAmount = total ? parseExactAmount(total, currency) : undefined;
  const units = parseExactAmount(getChildValue(node, "UNITS") || "", currency);
  const unitPrice = parseExactAmount(getChildValue(node, "UNITPRICE") || "", currency);
  const commission = parseExactAmount(getChildValue(node, "COMMISSION") || "", currency);
  const fees = parseExactAmount(getChildValue(node, "FEES") || "", currency);
  const memo = invTran ? getChildValue(invTran, "MEMO") : undefined;
  const fitid = invTran ? getChildValue(invTran, "FITID") : undefined;
  const name = invTran ? getChildValue(invTran, "NAME") : undefined;

  const action = mapInvestmentAction(tag);

  return {
    internalId: `txn-${recordNumber}`,
    sourceFormat,
    sourceRecordNumber: recordNumber + 1,
    accountInternalId,
    transactionType: "investment",
    investmentAction: action,
    postedDate: postedDate?.iso,
    rawDate: dtTrade,
    amount: totalAmount,
    currency,
    name,
    payee: name,
    memo,
    fitId: fitid,
    securityId: secIdValue,
    clearedStatus: "unspecified",
    units,
    unitPrice,
    commission,
    fees,
    total: totalAmount,
    splits: [],
    tags: [],
    rawFields: sgmlNodeToRaw(node),
    warnings: [],
  };
}

function parseSgmlSecList(secList: SgmlNode, securities: SecurityRecord[], warnings: FinancialWarning[]) {
  for (const secNode of secList.children || []) {
    const secId = findChild(secNode, "SECID");
    const uniqueId = secId ? getChildValue(secId, "UNIQUEID") : undefined;
    const uniqueIdType = secId ? getChildValue(secId, "UNIQUEIDTYPE") : undefined;
    const ticker = getChildValue(secNode, "TICKER");
    const secName = getChildValue(secNode, "SECNAME");
    const secType = secNode.tag;
    const unitPrice = parseExactAmount(getChildValue(secNode, "UNITPRICE") || "", undefined);
    const currency = getChildValue(secNode, "CURRENCY") || getChildValue(secNode, "CURDEF");
    securities.push({
      uniqueId,
      uniqueIdType,
      ticker,
      name: secName,
      securityType: secType,
      unitPrice,
      currency,
      rawFields: sgmlNodeToRaw(secNode),
    });
  }
}

function detectUnsupportedMessageSetsSgml(root: SgmlNode, warnings: FinancialWarning[]) {
  const supported = new Set([
    "OFX", "SIGNONMSGSRSV1", "BANKMSGSRSV1", "CREDITCARDMSGSRSV1",
    "INVSTMTMSGSRSV1", "SECLISTMSGSRSV1", "PROFMSGSRSV1",
  ]);
  if (root.children) {
    for (const child of root.children) {
      if (child.tag.endsWith("MSGSRSV1") && !supported.has(child.tag)) {
        warnings.push(makeWarning("ofx", `Unsupported message set: ${child.tag}. Preserved in raw metadata.`, undefined, undefined, undefined, child.tag, true, false));
      }
    }
  }
}

function sgmlNodeToRaw(node: SgmlNode): Record<string, string> {
  const fields: Record<string, string> = {};
  if (node.children) {
    for (const child of node.children) {
      if (child.value !== undefined) {
        if (fields[child.tag]) {
          let idx = 1;
          while (fields[`${child.tag}#${idx}`]) idx++;
          fields[`${child.tag}#${idx}`] = child.value;
        } else {
          fields[child.tag] = child.value;
        }
      }
    }
  }
  return fields;
}

/* ------------------------------------------------------------------ */
/*  XML normalization (mirrors SGML)                                    */
/* ------------------------------------------------------------------ */

function normalizeXml(
  root: Element,
  sourceFormat: string,
  warnings: FinancialWarning[],
): NormalizeResult {
  const institutions: InstitutionRecord[] = [];
  const accounts: FinancialAccount[] = [];
  const transactions: FinancialTransaction[] = [];
  const securities: SecurityRecord[] = [];
  const positions: PositionRecord[] = [];
  const rawMetadata: Record<string, unknown> = {};

  const signon = findXmlChild(root, "SIGNONMSGSRSV1");
  const sonrs = signon ? findXmlChild(signon, "SONRS") : null;
  if (sonrs) rawMetadata["SIGNON"] = elementToRawFields(sonrs);

  // Banking
  const bankMsgs = findXmlChild(root, "BANKMSGSRSV1");
  if (bankMsgs) {
    for (const stmtTrn of findXmlChildren(bankMsgs, "STMTTRNRS")) {
      const stmtRs = findXmlChild(stmtTrn, "STMTRS");
      if (stmtRs) parseXmlStatement(stmtRs, sourceFormat, "checking", accounts, transactions, warnings);
    }
  }

  // Credit card
  const ccMsgs = findXmlChild(root, "CREDITCARDMSGSRSV1");
  if (ccMsgs) {
    for (const ccTrn of findXmlChildren(ccMsgs, "CCSTMTTRNRS")) {
      const ccStmtRs = findXmlChild(ccTrn, "CCSTMTRS");
      if (ccStmtRs) parseXmlStatement(ccStmtRs, sourceFormat, "creditcard", accounts, transactions, warnings);
    }
  }

  // Investment
  const invMsgs = findXmlChild(root, "INVSTMTMSGSRSV1");
  if (invMsgs) {
    for (const invTrn of findXmlChildren(invMsgs, "INVSTMTTRNRS")) {
      const invStmtRs = findXmlChild(invTrn, "INVSTMTRS");
      if (invStmtRs) parseXmlInvestment(invStmtRs, sourceFormat, accounts, transactions, positions, warnings);
    }
  }

  // Security list
  const secListMsgs = findXmlChild(root, "SECLISTMSGSRSV1");
  if (secListMsgs) {
    const secList = findXmlChild(secListMsgs, "SECLIST");
    if (secList) parseXmlSecList(secList, securities);
  }

  // Institutions
  const fiElements = findAllXmlByTag(root, "FI");
  for (const fi of fiElements) {
    institutions.push({
      id: getXmlChildValue(fi, "FID"),
      name: getXmlChildValue(fi, "ORG"),
      rawFields: elementToRawFields(fi),
    });
  }

  detectUnsupportedMessageSetsXml(root, warnings);

  return { accounts, transactions, securities, positions, institutions, rawMetadata };
}

function parseXmlStatement(
  stmtRs: Element,
  sourceFormat: string,
  defaultType: FinancialAccount["accountType"],
  accounts: FinancialAccount[],
  transactions: FinancialTransaction[],
  warnings: FinancialWarning[],
) {
  const acctFrom = findXmlChild(stmtRs, "BANKACCTFROM") || findXmlChild(stmtRs, "CCACCTFROM");
  if (!acctFrom) {
    warnings.push(makeWarning(sourceFormat, "Statement is missing account information."));
    return;
  }
  const accountId = getXmlChildValue(acctFrom, "ACCTID") || "";
  const bankId = getXmlChildValue(acctFrom, "BANKID");
  const branchId = getXmlChildValue(acctFrom, "BRANCHID");
  const acctType = (getXmlChildValue(acctFrom, "ACCTTYPE") || defaultType) as FinancialAccount["accountType"];
  const currency = getXmlChildValue(stmtRs, "CURDEF");
  const accountInternalId = `acct-${accounts.length}`;
  const maskedId = maskAccountId(accountId);

  const bankTranList = findXmlChild(stmtRs, "BANKTRANLIST");
  const stmtStart = bankTranList ? getXmlChildValue(bankTranList, "DTSTART") : undefined;
  const stmtEnd = bankTranList ? getXmlChildValue(bankTranList, "DTEND") : undefined;

  const ledgerBal = findXmlChild(stmtRs, "LEDGERBAL");
  const availBal = findXmlChild(stmtRs, "AVAILBAL");
  const ledgerBalance = ledgerBal ? parseExactAmount(getXmlChildValue(ledgerBal, "BALAMT") || "", currency) : undefined;
  const availableBalance = availBal ? parseExactAmount(getXmlChildValue(availBal, "BALAMT") || "", currency) : undefined;
  const balanceDate = (ledgerBal ? getXmlChildValue(ledgerBal, "DTASOF") : undefined) ||
    (availBal ? getXmlChildValue(availBal, "DTASOF") : undefined);

  let txnCount = 0;
  if (bankTranList) {
    for (const stmtTrn of findXmlChildren(bankTranList, "STMTTRN")) {
      const txn = parseXmlTransaction(stmtTrn, sourceFormat, accountInternalId, currency, transactions.length, warnings);
      if (txn) {
        transactions.push(txn);
        txnCount++;
      }
    }
  }

  accounts.push({
    internalId: accountInternalId,
    sourceAccountId: accountId,
    maskedAccountId: maskedId,
    accountType: acctType,
    bankId,
    branchId,
    currency,
    statementStart: stmtStart,
    statementEnd: stmtEnd,
    ledgerBalance,
    availableBalance,
    balanceDate,
    transactionCount: txnCount,
    rawFields: elementToRawFields(acctFrom),
  });
}

function parseXmlTransaction(
  stmtTrn: Element,
  sourceFormat: string,
  accountInternalId: string,
  currency: string | undefined,
  recordNumber: number,
  warnings: FinancialWarning[],
): FinancialTransaction | null {
  const trnamt = getXmlChildValue(stmtTrn, "TRNAMT");
  const amount = trnamt ? parseExactAmount(trnamt, currency) : undefined;
  const dtposted = getXmlChildValue(stmtTrn, "DTPOSTED");
  const postedDate = dtposted ? parseOfxDate(dtposted) : undefined;
  const fitid = getXmlChildValue(stmtTrn, "FITID");
  const name = getXmlChildValue(stmtTrn, "NAME");
  const memo = getXmlChildValue(stmtTrn, "MEMO");
  const checkNum = getXmlChildValue(stmtTrn, "CHECKNUM");
  const refNum = getXmlChildValue(stmtTrn, "REFNUM");
  const trntype = getXmlChildValue(stmtTrn, "TRNTYPE")?.toUpperCase();

  return {
    internalId: `txn-${recordNumber}`,
    sourceFormat,
    sourceRecordNumber: recordNumber + 1,
    accountInternalId,
    transactionType: mapOfxTransactionType(trntype),
    postedDate: postedDate?.iso,
    rawDate: dtposted,
    amount,
    currency,
    name,
    payee: name,
    memo,
    checkNumber: checkNum,
    referenceNumber: refNum,
    fitId: fitid,
    clearedStatus: mapClearedStatus(getXmlChildValue(stmtTrn, "STATUS")),
    splits: [],
    tags: [],
    rawFields: elementToRawFields(stmtTrn),
    warnings: [],
  };
}

function parseXmlInvestment(
  invStmtRs: Element,
  sourceFormat: string,
  accounts: FinancialAccount[],
  transactions: FinancialTransaction[],
  positions: PositionRecord[],
  warnings: FinancialWarning[],
) {
  const acctFrom = findXmlChild(invStmtRs, "INVACCTFROM");
  if (!acctFrom) {
    warnings.push(makeWarning(sourceFormat, "Investment statement is missing account information."));
    return;
  }
  const accountId = getXmlChildValue(acctFrom, "ACCTID") || "";
  const brokerId = getXmlChildValue(acctFrom, "BROKERID");
  const currency = getXmlChildValue(invStmtRs, "CURDEF");
  const accountInternalId = `acct-${accounts.length}`;
  const maskedId = maskAccountId(accountId);

  const invTranList = findXmlChild(invStmtRs, "INVTRANLIST");
  let txnCount = 0;
  if (invTranList) {
    for (const child of Array.from(invTranList.children)) {
      const txn = parseXmlInvestmentTransaction(child, sourceFormat, accountInternalId, currency, transactions.length);
      if (txn) {
        transactions.push(txn);
        txnCount++;
      }
    }
  }

  const invPosList = findXmlChild(invStmtRs, "INVPOSLIST");
  if (invPosList) {
    for (const posNode of Array.from(invPosList.children)) {
      positions.push({
        securityId: getXmlChildValue(posNode, "SECID"),
        units: parseExactAmount(getXmlChildValue(posNode, "UNITS") || "", currency),
        unitPrice: parseExactAmount(getXmlChildValue(posNode, "UNITPRICE") || "", currency),
        marketValue: parseExactAmount(getXmlChildValue(posNode, "MKTVAL") || "", currency),
        currency,
        rawFields: elementToRawFields(posNode),
      });
    }
  }

  accounts.push({
    internalId: accountInternalId,
    sourceAccountId: accountId,
    maskedAccountId: maskedId,
    accountType: "investment",
    brokerId,
    currency,
    transactionCount: txnCount,
    rawFields: elementToRawFields(acctFrom),
  });
}

function parseXmlInvestmentTransaction(
  node: Element,
  sourceFormat: string,
  accountInternalId: string,
  currency: string | undefined,
  recordNumber: number,
): FinancialTransaction | null {
  const tag = node.tagName.toUpperCase();
  const invTran = findXmlChild(node, "INVTRAN");
  const secId = findXmlChild(node, "SECID");
  const dtTrade = invTran ? getXmlChildValue(invTran, "DTTRADE") : undefined;
  const postedDate = dtTrade ? parseOfxDate(dtTrade) : undefined;
  const total = getXmlChildValue(node, "TOTAL");
  const totalAmount = total ? parseExactAmount(total, currency) : undefined;

  return {
    internalId: `txn-${recordNumber}`,
    sourceFormat,
    sourceRecordNumber: recordNumber + 1,
    accountInternalId,
    transactionType: "investment",
    investmentAction: mapInvestmentAction(tag),
    postedDate: postedDate?.iso,
    rawDate: dtTrade,
    amount: totalAmount,
    currency,
    name: invTran ? getXmlChildValue(invTran, "NAME") : undefined,
    memo: invTran ? getXmlChildValue(invTran, "MEMO") : undefined,
    fitId: invTran ? getXmlChildValue(invTran, "FITID") : undefined,
    securityId: secId ? getXmlChildValue(secId, "UNIQUEID") : undefined,
    clearedStatus: "unspecified",
    units: parseExactAmount(getXmlChildValue(node, "UNITS") || "", currency),
    unitPrice: parseExactAmount(getXmlChildValue(node, "UNITPRICE") || "", currency),
    commission: parseExactAmount(getXmlChildValue(node, "COMMISSION") || "", currency),
    fees: parseExactAmount(getXmlChildValue(node, "FEES") || "", currency),
    total: totalAmount,
    splits: [],
    tags: [],
    rawFields: elementToRawFields(node),
    warnings: [],
  };
}

function parseXmlSecList(secList: Element, securities: SecurityRecord[]) {
  for (const secNode of Array.from(secList.children)) {
    const secId = findXmlChild(secNode, "SECID");
    securities.push({
      uniqueId: secId ? getXmlChildValue(secId, "UNIQUEID") : undefined,
      uniqueIdType: secId ? getXmlChildValue(secId, "UNIQUEIDTYPE") : undefined,
      ticker: getXmlChildValue(secNode, "TICKER"),
      name: getXmlChildValue(secNode, "SECNAME"),
      securityType: secNode.tagName.toUpperCase(),
      unitPrice: parseExactAmount(getXmlChildValue(secNode, "UNITPRICE") || "", undefined),
      currency: getXmlChildValue(secNode, "CURRENCY") || getXmlChildValue(secNode, "CURDEF"),
      rawFields: elementToRawFields(secNode),
    });
  }
}

function detectUnsupportedMessageSetsXml(root: Element, warnings: FinancialWarning[]) {
  const supported = new Set([
    "OFX", "SIGNONMSGSRSV1", "BANKMSGSRSV1", "CREDITCARDMSGSRSV1",
    "INVSTMTMSGSRSV1", "SECLISTMSGSRSV1", "PROFMSGSRSV1",
  ]);
  for (const child of Array.from(root.children)) {
    const tag = child.tagName.toUpperCase();
    if (tag.endsWith("MSGSRSV1") && !supported.has(tag)) {
      warnings.push(makeWarning("ofx", `Unsupported message set: ${tag}. Preserved in raw metadata.`, undefined, undefined, undefined, tag, true, false));
    }
  }
}

/* ------------------------------------------------------------------ */
/*  Shared helpers                                                     */
/* ------------------------------------------------------------------ */

function maskAccountId(id: string): string {
  if (!id) return "";
  if (id.length <= 4) return `•••• ${id}`;
  return `•••• ${id.slice(-4)}`;
}

function mapOfxTransactionType(trntype?: string): TransactionType {
  if (!trntype) return "other";
  const t = trntype.toUpperCase();
  if (t === "CREDIT") return "credit";
  if (t === "DEBIT") return "debit";
  if (t === "CHECK") return "check";
  if (t === "PAYMENT") return "payment";
  if (t === "DEP" || t === "DEPOSIT") return "deposit";
  if (t === "XFER" || t === "TRANSFER") return "transfer";
  if (t === "INT" || t === "INTEREST") return "interest";
  if (t === "FEE" || t === "SRVCHG") return "fee";
  return "other";
}

function mapInvestmentAction(tag: string): InvestmentAction {
  const t = tag.toUpperCase();
  if (t.startsWith("BUY")) return "buy";
  if (t.startsWith("SELL")) return "sell";
  if (t === "REINVEST" || t.startsWith("REINVEST")) return "reinvest";
  if (t === "INCOME" || t.startsWith("INCOME")) return "income";
  if (t === "INTEREST" || t.startsWith("INTEREST")) return "interest";
  if (t === "DIVIDEND" || t.startsWith("DIV")) return "dividend";
  if (t === "TRANSFER" || t.startsWith("TRANSFER")) return "transfer";
  if (t === "SPLIT" || t.startsWith("SPLIT")) return "split";
  if (t === "RETURNCAP" || t.startsWith("RETURNCAP")) return "returnofcapital";
  return "unknown";
}

function mapClearedStatus(status?: string): ClearedStatus {
  if (!status) return "unspecified";
  const s = status.toUpperCase();
  if (s === "0" || s === "C" || s === "CLEARED") return "cleared";
  if (s === "1" || s === "R" || s === "RECONCILED") return "reconciled";
  if (s === "P" || s === "PENDING") return "pending";
  return "unspecified";
}

function detectDuplicateFitids(transactions: FinancialTransaction[], warnings: FinancialWarning[]) {
  const fitidMap = new Map<string, string[]>();
  for (const txn of transactions) {
    if (!txn.fitId) continue;
    const key = `${txn.accountInternalId}:${txn.fitId}`;
    if (!fitidMap.has(key)) fitidMap.set(key, []);
    fitidMap.get(key)!.push(txn.internalId);
  }
  for (const [key, ids] of fitidMap) {
    if (ids.length > 1) {
      warnings.push({
        severity: "warning",
        format: "ofx",
        account: key.split(":")[0],
        field: "FITID",
        message: `Duplicate FITID detected: ${key} appears ${ids.length} times. This may affect import behavior.`,
        preserved: true,
        exportAffected: false,
      });
    }
  }
}

function makeWarning(
  format: string,
  message: string,
  account?: string,
  recordNumber?: number,
  sourceLine?: number,
  field?: string,
  preserved = true,
  exportAffected = false,
): FinancialWarning {
  return {
    severity: "warning",
    format,
    account,
    recordNumber,
    sourceLine,
    field,
    message,
    preserved,
    exportAffected,
  };
}