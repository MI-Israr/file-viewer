/**
 * Privacy scanner for financial files.
 *
 * Identifies sensitive values in financial files:
 *  - Full account numbers
 *  - Routing or bank identifiers
 *  - Broker identifiers
 *  - User IDs
 *  - Financial institution IDs
 *  - Tax identifiers
 *  - Payee names
 *  - Addresses
 *  - Phone numbers
 *  - Email addresses
 *  - Memos
 *  - Check numbers
 *  - Transaction identifiers
 *  - Balances
 *  - Investment holdings
 *  - Authentication-like values
 *  - Institution-specific tokens
 *
 * Automated privacy scanning is heuristic. Does not claim guaranteed anonymization.
 */

import type {
  FinancialDocument,
  PrivacyFinding,
  PrivacyCategory,
} from "./finTypes";

const EMAIL_RE = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/;
const PHONE_RE = /(?:\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3,4}[-.\s]?\d{4}/;
const ACCOUNT_ID_RE = /\b\d{8,17}\b/;
const ROUTING_RE = /\b\d{9}\b/;
const TOKEN_RE = /\b[A-Za-z0-9]{20,}\b/;

/**
 * Scan a financial document for privacy-sensitive values.
 */
export function scanFinancialPrivacy(doc: FinancialDocument): PrivacyFinding[] {
  const findings: PrivacyFinding[] = [];

  // Account numbers
  for (const acct of doc.accounts) {
    if (acct.sourceAccountId && acct.sourceAccountId.length >= 4) {
      findings.push({
        category: "sensitive financial identifier",
        field: "Account ID",
        value: maskValue(acct.sourceAccountId),
        accountInternalId: acct.internalId,
      });
    }
    if (acct.bankId) {
      findings.push({
        category: "sensitive financial identifier",
        field: "Bank ID / Routing",
        value: maskValue(acct.bankId),
        accountInternalId: acct.internalId,
      });
    }
    if (acct.brokerId) {
      findings.push({
        category: "sensitive financial identifier",
        field: "Broker ID",
        value: maskValue(acct.brokerId),
        accountInternalId: acct.internalId,
      });
    }
    if (acct.ledgerBalance) {
      findings.push({
        category: "transaction detail",
        field: "Ledger Balance",
        value: "[balance]",
        accountInternalId: acct.internalId,
      });
    }
  }

  // Institutions
  for (const inst of doc.institutions) {
    if (inst.id) {
      findings.push({
        category: "sensitive financial identifier",
        field: "Institution ID",
        value: maskValue(inst.id),
      });
    }
    if (inst.name) {
      findings.push({
        category: "personal information",
        field: "Institution Name",
        value: inst.name,
      });
    }
  }

  // Transactions
  for (const txn of doc.transactions) {
    if (txn.payee) {
      findings.push({
        category: "personal information",
        field: "Payee",
        value: txn.payee,
        accountInternalId: txn.accountInternalId,
        recordNumber: txn.sourceRecordNumber,
      });
    }
    if (txn.memo) {
      findings.push({
        category: "transaction detail",
        field: "Memo",
        value: txn.memo,
        accountInternalId: txn.accountInternalId,
        recordNumber: txn.sourceRecordNumber,
      });
    }
    if (txn.checkNumber) {
      findings.push({
        category: "transaction detail",
        field: "Check Number",
        value: txn.checkNumber,
        accountInternalId: txn.accountInternalId,
        recordNumber: txn.sourceRecordNumber,
      });
    }
    if (txn.fitId) {
      findings.push({
        category: "transaction detail",
        field: "FITID",
        value: maskValue(txn.fitId),
        accountInternalId: txn.accountInternalId,
        recordNumber: txn.sourceRecordNumber,
      });
    }
    if (txn.amount) {
      findings.push({
        category: "transaction detail",
        field: "Amount",
        value: "[amount]",
        accountInternalId: txn.accountInternalId,
        recordNumber: txn.sourceRecordNumber,
      });
    }
    if (txn.address) {
      findings.push({
        category: "personal information",
        field: "Address",
        value: txn.address,
        accountInternalId: txn.accountInternalId,
        recordNumber: txn.sourceRecordNumber,
      });
    }
    // Check for email/phone in memo or payee
    const textFields = [txn.memo, txn.payee, txn.name]
      .filter(Boolean)
      .join(" ");
    if (textFields) {
      if (EMAIL_RE.test(textFields)) {
        findings.push({
          category: "personal information",
          field: "Email",
          value: "[email detected]",
          accountInternalId: txn.accountInternalId,
          recordNumber: txn.sourceRecordNumber,
        });
      }
      if (PHONE_RE.test(textFields)) {
        findings.push({
          category: "personal information",
          field: "Phone",
          value: "[phone detected]",
          accountInternalId: txn.accountInternalId,
          recordNumber: txn.sourceRecordNumber,
        });
      }
    }
  }

  // Securities / holdings
  for (const sec of doc.securities) {
    if (sec.uniqueId) {
      findings.push({
        category: "sensitive financial identifier",
        field: "Security ID",
        value: maskValue(sec.uniqueId),
      });
    }
  }

  // Headers — authentication-like values
  for (const [key, value] of Object.entries(doc.headers)) {
    if (
      key.toUpperCase().includes("UID") ||
      key.toUpperCase().includes("TOKEN") ||
      key.toUpperCase().includes("AUTH")
    ) {
      findings.push({
        category: "authentication-like value",
        field: key,
        value: maskValue(value),
      });
    }
    if (TOKEN_RE.test(value) && value.length > 20) {
      findings.push({
        category: "authentication-like value",
        field: key,
        value: maskValue(value),
      });
    }
  }

  return findings;
}

function maskValue(value: string): string {
  if (value.length <= 4) return "••••";
  return `••••${value.slice(-4)}`;
}

export const PRIVACY_DISCLAIMER =
  "Financial files can contain account numbers, balances, payees and private transaction descriptions. Review all exported data before sharing it.";
