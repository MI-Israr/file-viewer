"use client";

import { useState, useMemo, useRef, useEffect } from "react";
import { FixedSizeList as List } from "react-window";
import ViewerShell from "@/components/shared/ViewerShell";
import {
  MdSearch,
  MdDownload,
  MdExpandMore,
  MdFilterList,
  MdFilterAltOff,
  MdKeyboardArrowDown,
  MdWarning,
  MdError,
  MdVisibility,
  MdVisibilityOff,
  MdShield,
} from "react-icons/md";
import type {
  FinancialParseResult,
  FinancialTransaction,
  FinancialAccount,
  FinancialWarning,
  DuplicateFinding,
  PrivacyFinding,
} from "@/utils/financial/finTypes";
import {
  detectAllDuplicates,
  isDuplicate,
} from "@/utils/financial/detectDuplicates";
import { scanFinancialPrivacy, PRIVACY_DISCLAIMER } from "@/utils/financial/scanFinancialPrivacy";
import {
  exportTransactionsCsv,
  exportTransactionsJson,
  exportTransactionsJsonl,
  exportAccountsCsv,
  exportDuplicatesCsv,
  exportPrivacyReportCsv,
  exportWarningsReportTxt,
  exportSecuritiesCsv,
  exportInvestmentTransactionsCsv,
  downloadBlob,
  type ExportPrivacyOptions,
  DEFAULT_PRIVACY_OPTIONS,
} from "@/utils/financial/exportFinancialData";
import { formatExact, addExact } from "@/utils/financial/parseExactAmount";
import { INVALID_DATE_LABEL } from "@/utils/financial/parseFinancialDate";

interface FinancialViewerDashboardProps {
  data: FinancialParseResult;
  filename: string;
  filesize: number;
  fileObject: File | null;
  onBack: () => void;
  viewingSample?: boolean;
  workerRef?: React.RefObject<Worker | null>;
}

type MainTab =
  | "overview"
  | "accounts"
  | "transactions"
  | "investments"
  | "statistics"
  | "duplicates"
  | "privacy"
  | "raw"
  | "warnings";

type SortDir = "asc" | "desc";

export default function FinancialViewerDashboard({
  data,
  filename,
  filesize,
  fileObject,
  onBack,
  viewingSample,
}: FinancialViewerDashboardProps) {
  const doc = data.document;
  const [activeTab, setActiveTab] = useState<MainTab>("overview");
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [sortColumn, setSortColumn] = useState<string>("postedDate");
  const [sortDir, setSortDir] = useState<SortDir>("asc");
  const [selectedTxnId, setSelectedTxnId] = useState<string | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [filterAccount, setFilterAccount] = useState<string>("");
  const [filterType, setFilterType] = useState<string>("");
  const [filterDuplicate, setFilterDuplicate] = useState<string>("");
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [revealAccountIds, setRevealAccountIds] = useState<Set<string>>(new Set());
  const [showPrivacyOptions, setShowPrivacyOptions] = useState(false);
  const [privacyOptions, setPrivacyOptions] = useState<ExportPrivacyOptions>(DEFAULT_PRIVACY_OPTIONS);
  const exportMenuRef = useRef<HTMLDivElement>(null);
  const tableContainerRef = useRef<HTMLDivElement>(null);
  const [tableHeight, setTableHeight] = useState(500);

  const duplicates = useMemo(() => detectAllDuplicates(doc.transactions), [doc.transactions]);
  const privacyFindings = useMemo(() => scanFinancialPrivacy(doc), [doc]);
  const hasInvestments = useMemo(
    () => doc.transactions.some((t) => t.transactionType === "investment") || doc.accounts.some((a) => a.accountType === "investment"),
    [doc],
  );

  // Debounce search
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(searchQuery), 200);
    return () => clearTimeout(t);
  }, [searchQuery]);

  // Reset on file change
  useEffect(() => {
    setActiveTab("overview");
    setSearchQuery("");
    setSelectedTxnId(null);
    setFilterAccount("");
    setFilterType("");
    setFilterDuplicate("");
    setRevealAccountIds(new Set());
  }, [filename, filesize]);

  // Close export menu on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (exportMenuRef.current && !exportMenuRef.current.contains(e.target as Node)) {
        setExportMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  // Measure table height
  useEffect(() => {
    const update = () => {
      if (tableContainerRef.current) {
        const rect = tableContainerRef.current.getBoundingClientRect();
        setTableHeight(Math.max(300, rect.height - 40));
      }
    };
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, [activeTab]);

  // Filtered + searched + sorted transactions
  const filteredTxns = useMemo(() => {
    let r = doc.transactions;
    if (debouncedSearch) {
      const q = debouncedSearch.toLowerCase();
      r = r.filter((t) => {
        const fields = [t.payee, t.name, t.memo, t.category, t.checkNumber, t.referenceNumber, t.fitId, t.securityName, t.currency, t.rawDate, t.postedDate].filter(Boolean).join(" ").toLowerCase();
        return fields.includes(q);
      });
    }
    if (filterAccount) r = r.filter((t) => t.accountInternalId === filterAccount);
    if (filterType) r = r.filter((t) => t.transactionType === filterType);
    if (filterDuplicate === "exact") {
      const exact = duplicates.filter((d) => d.kind === "exact");
      const ids = new Set(exact.flatMap((d) => d.transactionIds));
      r = r.filter((t) => ids.has(t.internalId));
    } else if (filterDuplicate === "potential") {
      const pot = duplicates.filter((d) => d.kind === "potential");
      const ids = new Set(pot.flatMap((d) => d.transactionIds));
      r = r.filter((t) => ids.has(t.internalId));
    } else if (filterDuplicate === "none") {
      const allIds = new Set(duplicates.flatMap((d) => d.transactionIds));
      r = r.filter((t) => !allIds.has(t.internalId));
    }
    if (sortColumn) {
      r = [...r].sort((a, b) => {
        let av: string | number = "";
        let bv: string | number = "";
        if (sortColumn === "postedDate") { av = a.postedDate || ""; bv = b.postedDate || ""; }
        else if (sortColumn === "amount") { av = a.amount?.value || ""; bv = b.amount?.value || ""; }
        else if (sortColumn === "payee") { av = a.payee || ""; bv = b.payee || ""; }
        else if (sortColumn === "type") { av = a.transactionType; bv = b.transactionType; }
        else if (sortColumn === "record") { av = a.sourceRecordNumber; bv = b.sourceRecordNumber; }
        if (av < bv) return sortDir === "asc" ? -1 : 1;
        if (av > bv) return sortDir === "asc" ? 1 : -1;
        return 0;
      });
    }
    return r;
  }, [doc.transactions, debouncedSearch, filterAccount, filterType, filterDuplicate, duplicates, sortColumn, sortDir]);

  // Statistics
  const stats = useMemo(() => {
    let inflow = undefined as any;
    let outflow = undefined as any;
    const count = doc.transactions.length;
    for (const t of doc.transactions) {
      if (!t.amount) continue;
      if (t.amount.negative) {
        outflow = addExact(outflow, t.amount);
      } else {
        inflow = addExact(inflow, t.amount);
      }
    }
    const net = addExact(inflow, outflow);
    return { count, inflow, outflow, net };
  }, [doc.transactions]);

  const accountName = (acctId: string) => {
    const acct = doc.accounts.find((a) => a.internalId === acctId);
    return acct?.accountName || acct?.maskedAccountId || acctId;
  };

  const handleSort = (col: string) => {
    if (sortColumn === col) {
      setSortDir(sortDir === "asc" ? "desc" : "asc");
    } else {
      setSortColumn(col);
      setSortDir("asc");
    }
  };

  const handleRevealAccount = (acctId: string) => {
    setRevealAccountIds((prev) => {
      const next = new Set(prev);
      if (next.has(acctId)) next.delete(acctId);
      else next.add(acctId);
      return next;
    });
  };

  // Export handlers
  const handleExportFilteredCsv = () => {
    const csv = exportTransactionsCsv(doc, filteredTxns, privacyOptions);
    downloadBlob(csv, "text/csv;charset=utf-8", "bank-transactions-filtered.csv");
    setExportMenuOpen(false);
  };
  const handleExportAllCsv = () => {
    const csv = exportTransactionsCsv(doc, doc.transactions, privacyOptions);
    downloadBlob(csv, "text/csv;charset=utf-8", "bank-transactions.csv");
    setExportMenuOpen(false);
  };
  const handleExportFilteredJson = () => {
    const json = exportTransactionsJson(filteredTxns, doc, privacyOptions);
    downloadBlob(json, "application/json", "bank-transactions-filtered.json");
    setExportMenuOpen(false);
  };
  const handleExportAllJson = () => {
    const json = exportTransactionsJson(doc.transactions, doc, privacyOptions);
    downloadBlob(json, "application/json", "bank-transactions.json");
    setExportMenuOpen(false);
  };
  const handleExportFilteredJsonl = () => {
    const jsonl = exportTransactionsJsonl(filteredTxns, doc, privacyOptions);
    downloadBlob(jsonl, "application/x-ndjson", "bank-transactions-filtered.jsonl");
    setExportMenuOpen(false);
  };
  const handleExportAccounts = () => {
    const csv = exportAccountsCsv(doc, privacyOptions);
    downloadBlob(csv, "text/csv;charset=utf-8", "financial-accounts.csv");
    setExportMenuOpen(false);
  };
  const handleExportDuplicates = () => {
    const csv = exportDuplicatesCsv(duplicates);
    downloadBlob(csv, "text/csv;charset=utf-8", "financial-duplicates.csv");
    setExportMenuOpen(false);
  };
  const handleExportPrivacy = () => {
    const csv = exportPrivacyReportCsv(privacyFindings);
    downloadBlob(csv, "text/csv;charset=utf-8", "financial-privacy-report.csv");
    setExportMenuOpen(false);
  };
  const handleExportWarnings = () => {
    const txt = exportWarningsReportTxt(doc.warnings);
    downloadBlob(txt, "text/plain", "financial-validation-report.txt");
    setExportMenuOpen(false);
  };
  const handleExportSecurities = () => {
    const csv = exportSecuritiesCsv(doc);
    downloadBlob(csv, "text/csv;charset=utf-8", "financial-securities.csv");
    setExportMenuOpen(false);
  };
  const handleExportInvestments = () => {
    const csv = exportInvestmentTransactionsCsv(doc, privacyOptions);
    downloadBlob(csv, "text/csv;charset=utf-8", "investment-transactions.csv");
    setExportMenuOpen(false);
  };

  const sidebarContent = (
    <div className="space-y-4">
      <div className="bg-surface-container rounded-xl p-4">
        <h3 className="font-semibold text-sm mb-2">File Summary</h3>
        <dl className="space-y-1 text-xs">
          <SummaryRow label="Format" value={doc.sourceFormat.toUpperCase()} />
          <SummaryRow label="Structure" value={doc.detection.version ? `OFX ${doc.detection.version}` : "QIF"} />
          <SummaryRow label="Encoding" value={doc.encoding} />
          <SummaryRow label="Accounts" value={String(doc.accounts.length)} />
          <SummaryRow label="Transactions" value={String(doc.transactions.length)} />
          <SummaryRow label="Securities" value={String(doc.securities.length)} />
          <SummaryRow label="Warnings" value={String(doc.warnings.length)} />
          <SummaryRow label="Parse time" value={`${data.parseTimeMs.toFixed(0)}ms`} />
        </dl>
      </div>
      {doc.warnings.length > 0 && (
        <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-4">
          <div className="flex items-center gap-2 mb-1">
            <MdWarning className="text-amber-500" />
            <h3 className="font-semibold text-sm">Warnings</h3>
          </div>
          <p className="text-xs text-on-surface-variant">{doc.warnings.length} parsing warning(s) detected. See the Warnings tab.</p>
        </div>
      )}
      <div className="bg-surface-container rounded-xl p-4">
        <h3 className="font-semibold text-sm mb-2">Privacy</h3>
        <p className="text-xs text-on-surface-variant">{PRIVACY_DISCLAIMER}</p>
      </div>
    </div>
  );

  const tabs: { id: MainTab; label: string; show: boolean }[] = [
    { id: "overview", label: "Overview", show: true },
    { id: "accounts", label: "Accounts", show: true },
    { id: "transactions", label: "Transactions", show: true },
    { id: "investments", label: "Investments", show: hasInvestments },
    { id: "statistics", label: "Statistics", show: true },
    { id: "duplicates", label: "Duplicates", show: duplicates.length > 0 },
    { id: "privacy", label: "Privacy", show: true },
    { id: "raw", label: "Raw Data", show: true },
    { id: "warnings", label: "Warnings", show: doc.warnings.length > 0 },
  ];

  return (
    <ViewerShell
      filename={filename}
      filesize={filesize}
      fileObject={fileObject}
      onBack={onBack}
      viewingSample={viewingSample}
      sidebarTitle={doc.sourceFormat.toUpperCase()}
      statsText={`${doc.transactions.length} Transactions`}
      sidebarContent={sidebarContent}
      searchValue={searchQuery}
      onSearchChange={setSearchQuery}
      searchPlaceholder="Search payee, memo, amount, FITID…"
      exportLabel="Export"
      onExport={handleExportFilteredCsv}
      exportIcon={<MdDownload />}
      exportMenuOpen={exportMenuOpen}
      exportMenuRef={exportMenuRef}
      exportMenuContent={
        <div className="absolute right-0 top-full mt-1 bg-surface-container rounded-lg shadow-lg border border-outline z-50 min-w-[220px]">
          <div className="p-2 text-xs font-semibold text-on-surface-variant border-b border-outline-variant">Transactions</div>
          <ExportButton label="Filtered as CSV" onClick={handleExportFilteredCsv} />
          <ExportButton label="All as CSV" onClick={handleExportAllCsv} />
          <ExportButton label="Filtered as JSON" onClick={handleExportFilteredJson} />
          <ExportButton label="All as JSON" onClick={handleExportAllJson} />
          <ExportButton label="Filtered as JSONL" onClick={handleExportFilteredJsonl} />
          <div className="p-2 text-xs font-semibold text-on-surface-variant border-b border-outline-variant border-t">Summaries</div>
          <ExportButton label="Accounts CSV" onClick={handleExportAccounts} />
          {duplicates.length > 0 && <ExportButton label="Duplicates CSV" onClick={handleExportDuplicates} />}
          <ExportButton label="Privacy Report CSV" onClick={handleExportPrivacy} />
          <ExportButton label="Validation Report TXT" onClick={handleExportWarnings} />
          {doc.securities.length > 0 && <ExportButton label="Securities CSV" onClick={handleExportSecurities} />}
          {hasInvestments && <ExportButton label="Investments CSV" onClick={handleExportInvestments} />}
        </div>
      }
    >
      {/* Tab bar */}
      <div className="flex items-center gap-1 px-4 border-b border-outline-variant overflow-x-auto">
        {tabs.filter((t) => t.show).map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-3 py-2.5 text-sm font-semibold whitespace-nowrap border-b-2 transition-colors cursor-pointer border-0 bg-transparent ${
              activeTab === tab.id
                ? "border-primary text-primary"
                : "border-transparent text-on-surface-variant hover:text-on-surface"
            }`}
          >
            {tab.label}
            {tab.id === "warnings" && doc.warnings.length > 0 && (
              <span className="ml-1.5 text-xs bg-amber-500/20 text-amber-600 dark:text-amber-400 px-1.5 py-0.5 rounded-full">
                {doc.warnings.length}
              </span>
            )}
            {tab.id === "duplicates" && duplicates.length > 0 && (
              <span className="ml-1.5 text-xs bg-red-500/20 text-red-600 dark:text-red-400 px-1.5 py-0.5 rounded-full">
                {duplicates.length}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <div ref={tableContainerRef} className="flex-1 overflow-hidden">
        {activeTab === "overview" && <OverviewTab doc={doc} stats={stats} duplicates={duplicates} privacyFindings={privacyFindings} />}
        {activeTab === "accounts" && (
          <AccountsTab
            doc={doc}
            revealAccountIds={revealAccountIds}
            onReveal={handleRevealAccount}
            onExport={handleExportAccounts}
          />
        )}
        {activeTab === "transactions" && (
          <TransactionsTab
            txns={filteredTxns}
            doc={doc}
            sortColumn={sortColumn}
            sortDir={sortDir}
            onSort={handleSort}
            selectedTxnId={selectedTxnId}
            onSelect={setSelectedTxnId}
            tableHeight={tableHeight}
            duplicates={duplicates}
            showFilters={showFilters}
            onToggleFilters={() => setShowFilters(!showFilters)}
            filterAccount={filterAccount}
            setFilterAccount={setFilterAccount}
            filterType={filterType}
            setFilterType={setFilterType}
            filterDuplicate={filterDuplicate}
            setFilterDuplicate={setFilterDuplicate}
            onClearFilters={() => { setFilterAccount(""); setFilterType(""); setFilterDuplicate(""); }}
          />
        )}
        {activeTab === "investments" && <InvestmentsTab doc={doc} />}
        {activeTab === "statistics" && <StatisticsTab doc={doc} stats={stats} />}
        {activeTab === "duplicates" && <DuplicatesTab duplicates={duplicates} doc={doc} onExport={handleExportDuplicates} />}
        {activeTab === "privacy" && <PrivacyTab findings={privacyFindings} onExport={handleExportPrivacy} />}
        {activeTab === "raw" && <RawTab rawText={data.rawText} doc={doc} />}
        {activeTab === "warnings" && <WarningsTab warnings={doc.warnings} onExport={handleExportWarnings} />}
      </div>
    </ViewerShell>
  );
}

/* ------------------------------------------------------------------ */
/*  Sub-components                                                     */
/* ------------------------------------------------------------------ */

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-2">
      <dt className="text-on-surface-variant">{label}</dt>
      <dd className="font-medium text-right truncate">{value}</dd>
    </div>
  );
}

function OverviewTab({ doc, stats, duplicates, privacyFindings }: { doc: any; stats: any; duplicates: DuplicateFinding[]; privacyFindings: PrivacyFinding[] }) {
  return (
    <div className="h-full overflow-y-auto custom-scrollbar p-4 space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Accounts" value={String(doc.accounts.length)} />
        <StatCard label="Transactions" value={String(doc.transactions.length)} />
        <StatCard label="Securities" value={String(doc.securities.length)} />
        <StatCard label="Warnings" value={String(doc.warnings.length)} />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard label="Total Inflow" value={formatExact(stats.inflow) || "0"} />
        <StatCard label="Total Outflow" value={formatExact(stats.outflow) || "0"} />
        <StatCard label="Net Movement" value={formatExact(stats.net) || "0"} />
      </div>
      <div className="bg-surface-container rounded-xl p-4">
        <h3 className="font-semibold text-sm mb-2">Detected Format</h3>
        <dl className="space-y-1 text-sm">
          <SummaryRow label="Source format" value={doc.sourceFormat.toUpperCase()} />
          <SummaryRow label="Version" value={doc.sourceVersion || "—"} />
          <SummaryRow label="Encoding" value={doc.encoding} />
          <SummaryRow label="Confidence" value={doc.detection.confidence} />
          {doc.detection.applicationSpecific && <SummaryRow label="Application" value={doc.detection.applicationSpecific} />}
          {doc.qifDateFormat && <SummaryRow label="QIF date format" value={doc.qifDateFormat.toUpperCase()} />}
        </dl>
      </div>
      {doc.headers && Object.keys(doc.headers).length > 0 && (
        <div className="bg-surface-container rounded-xl p-4">
          <h3 className="font-semibold text-sm mb-2">Headers</h3>
          <dl className="space-y-1 text-sm">
            {Object.entries(doc.headers).map(([k, v]) => (
              <SummaryRow key={k} label={k} value={String(v)} />
            ))}
          </dl>
        </div>
      )}
      {duplicates.length > 0 && (
        <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4">
          <div className="flex items-center gap-2 mb-1">
            <MdError className="text-red-500" />
            <h3 className="font-semibold text-sm">Duplicate Detection</h3>
          </div>
          <p className="text-xs text-on-surface-variant">{duplicates.length} duplicate finding(s). See the Duplicates tab.</p>
        </div>
      )}
      <div className="bg-surface-container rounded-xl p-4">
        <div className="flex items-center gap-2 mb-1">
          <MdShield className="text-primary" />
          <h3 className="font-semibold text-sm">Privacy Scan</h3>
        </div>
        <p className="text-xs text-on-surface-variant">{privacyFindings.length} sensitive value(s) detected. See the Privacy tab.</p>
      </div>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-surface-container rounded-xl p-4">
      <div className="text-xs text-on-surface-variant mb-1">{label}</div>
      <div className="text-lg font-semibold truncate">{value}</div>
    </div>
  );
}

function AccountsTab({ doc, revealAccountIds, onReveal, onExport }: { doc: any; revealAccountIds: Set<string>; onReveal: (id: string) => void; onExport: () => void }) {
  return (
    <div className="h-full overflow-y-auto custom-scrollbar p-4 space-y-4">
      <div className="flex justify-between items-center">
        <h3 className="font-semibold">Accounts ({doc.accounts.length})</h3>
        <button onClick={onExport} className="text-sm flex items-center gap-1 px-3 py-1.5 rounded-lg bg-primary-container text-on-primary-container hover:opacity-80">
          <MdDownload className="w-4 h-4" /> Export
        </button>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {doc.accounts.map((acct: FinancialAccount) => (
          <div key={acct.internalId} className="bg-surface-container rounded-xl p-4 space-y-2">
            <div className="flex justify-between items-start">
              <div>
                <div className="font-semibold">{acct.accountName || acct.maskedAccountId || "Unnamed account"}</div>
                <div className="text-xs text-on-surface-variant">{acct.accountType}</div>
              </div>
              <button
                onClick={() => onReveal(acct.internalId)}
                className="text-xs flex items-center gap-1 px-2 py-1 rounded bg-surface-container-highest hover:opacity-80"
                aria-label={revealAccountIds.has(acct.internalId) ? "Hide account ID" : "Reveal account ID"}
              >
                {revealAccountIds.has(acct.internalId) ? <MdVisibilityOff className="w-3 h-3" /> : <MdVisibility className="w-3 h-3" />}
                {revealAccountIds.has(acct.internalId) ? "Hide" : "Reveal"}
              </button>
            </div>
            <dl className="space-y-1 text-sm">
              <SummaryRow label="Account ID" value={revealAccountIds.has(acct.internalId) ? acct.sourceAccountId : acct.maskedAccountId || "—"} />
              {acct.bankId && <SummaryRow label="Bank ID" value={acct.bankId} />}
              {acct.brokerId && <SummaryRow label="Broker ID" value={acct.brokerId} />}
              {acct.currency && <SummaryRow label="Currency" value={acct.currency} />}
              {acct.statementStart && <SummaryRow label="Statement start" value={acct.statementStart} />}
              {acct.statementEnd && <SummaryRow label="Statement end" value={acct.statementEnd} />}
              <SummaryRow label="Transactions" value={String(acct.transactionCount)} />
              {acct.ledgerBalance && <SummaryRow label="Ledger balance" value={formatExact(acct.ledgerBalance)} />}
              {acct.availableBalance && <SummaryRow label="Available balance" value={formatExact(acct.availableBalance)} />}
              {acct.balanceDate && <SummaryRow label="Balance date" value={acct.balanceDate} />}
            </dl>
          </div>
        ))}
      </div>
    </div>
  );
}

function TransactionsTab({
  txns, doc, sortColumn, sortDir, onSort, selectedTxnId, onSelect, tableHeight, duplicates, showFilters, onToggleFilters, filterAccount, setFilterAccount, filterType, setFilterType, filterDuplicate, setFilterDuplicate, onClearFilters,
}: any) {
  const columns = [
    { key: "postedDate", label: "Date", width: 100 },
    { key: "payee", label: "Payee / Name", width: 180 },
    { key: "memo", label: "Memo", width: 200 },
    { key: "amount", label: "Amount", width: 120 },
    { key: "type", label: "Type", width: 90 },
    { key: "record", label: "Rec #", width: 60 },
  ];

  const Row = ({ index, style }: { index: number; style: React.CSSProperties }) => {
    const txn = txns[index];
    const dup = isDuplicate(txn, duplicates);
    return (
      <div
        style={style}
        onClick={() => onSelect(txn.internalId)}
        className={`flex items-center border-b border-outline-variant cursor-pointer hover:bg-surface-container text-xs ${
          selectedTxnId === txn.internalId ? "bg-primary-container/30" : ""
        }`}
      >
        <div className="px-2 py-1 truncate" style={{ width: 100 }}>{txn.postedDate || INVALID_DATE_LABEL}</div>
        <div className="px-2 py-1 truncate" style={{ width: 180 }}>{txn.payee || txn.name || "—"}</div>
        <div className="px-2 py-1 truncate" style={{ width: 200 }}>{txn.memo || "—"}</div>
        <div className={`px-2 py-1 truncate font-mono ${txn.amount?.negative ? "text-red-600 dark:text-red-400" : "text-green-600 dark:text-green-400"}`} style={{ width: 120 }}>
          {formatExact(txn.amount) || "—"}
        </div>
        <div className="px-2 py-1 truncate" style={{ width: 90 }}>{txn.transactionType}</div>
        <div className="px-2 py-1 truncate" style={{ width: 60 }}>{txn.sourceRecordNumber}</div>
        {dup && (
          <div className="px-2 py-1" style={{ width: 80 }}>
            <span className={`text-xs px-1.5 py-0.5 rounded ${dup.kind === "exact" ? "bg-red-500/20 text-red-600" : "bg-amber-500/20 text-amber-600"}`}>
              {dup.kind === "exact" ? "Exact" : "Potential"}
            </span>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="h-full flex flex-col">
      {/* Filter bar */}
      <div className="flex items-center gap-2 px-4 py-2 border-b border-outline-variant flex-wrap">
        <button onClick={onToggleFilters} className="text-sm flex items-center gap-1 px-2 py-1 rounded hover:bg-surface-container">
          <MdFilterList className="w-4 h-4" /> Filters
        </button>
        <span className="text-xs text-on-surface-variant">{txns.length} of {doc.transactions.length} transactions</span>
        {(filterAccount || filterType || filterDuplicate) && (
          <button onClick={onClearFilters} className="text-xs flex items-center gap-1 px-2 py-1 rounded text-red-500 hover:bg-red-500/10">
            <MdFilterAltOff className="w-3 h-3" /> Clear filters
          </button>
        )}
      </div>
      {showFilters && (
        <div className="flex items-center gap-3 px-4 py-2 border-b border-outline-variant flex-wrap bg-surface-container/50">
          <select value={filterAccount} onChange={(e) => setFilterAccount(e.target.value)} className="text-xs px-2 py-1 rounded border border-outline bg-surface-container" aria-label="Filter by account">
            <option value="">All accounts</option>
            {doc.accounts.map((a: FinancialAccount) => (
              <option key={a.internalId} value={a.internalId}>{a.accountName || a.maskedAccountId || a.internalId}</option>
            ))}
          </select>
          <select value={filterType} onChange={(e) => setFilterType(e.target.value)} className="text-xs px-2 py-1 rounded border border-outline bg-surface-container" aria-label="Filter by type">
            <option value="">All types</option>
            <option value="credit">Credit</option>
            <option value="debit">Debit</option>
            <option value="check">Check</option>
            <option value="payment">Payment</option>
            <option value="deposit">Deposit</option>
            <option value="transfer">Transfer</option>
            <option value="interest">Interest</option>
            <option value="fee">Fee</option>
            <option value="investment">Investment</option>
            <option value="other">Other</option>
          </select>
          <select value={filterDuplicate} onChange={(e) => setFilterDuplicate(e.target.value)} className="text-xs px-2 py-1 rounded border border-outline bg-surface-container" aria-label="Filter by duplicate status">
            <option value="">All transactions</option>
            <option value="exact">Exact duplicates</option>
            <option value="potential">Potential duplicates</option>
            <option value="none">No duplicate warning</option>
          </select>
        </div>
      )}
      {/* Table header */}
      <div className="flex items-center border-b border-outline-variant bg-surface-container text-xs font-semibold">
        {columns.map((col) => (
          <button
            key={col.key}
            onClick={() => onSort(col.key)}
            className="px-2 py-2 text-left hover:bg-surface-container-highest flex items-center gap-1"
            style={{ width: col.width }}
          >
            {col.label}
            {sortColumn === col.key && <MdKeyboardArrowDown className={`w-3 h-3 transition-transform ${sortDir === "desc" ? "rotate-180" : ""}`} />}
          </button>
        ))}
      </div>
      {/* Virtualized rows */}
      <div className="flex-1 overflow-hidden">
        {txns.length === 0 ? (
          <div className="h-full flex items-center justify-center text-on-surface-variant text-sm">
            <MdSearch className="w-5 h-5 mr-2" /> No transactions match the current filters.
          </div>
        ) : (
          <List height={tableHeight} itemCount={txns.length} itemSize={32} width="100%">
            {Row}
          </List>
        )}
      </div>
      {/* Transaction details drawer */}
      {selectedTxnId && (
        <TransactionDetails
          txn={txns.find((t: FinancialTransaction) => t.internalId === selectedTxnId)}
          doc={doc}
          onClose={() => onSelect(null)}
        />
      )}
    </div>
  );
}

function TransactionDetails({ txn, doc, onClose }: { txn: FinancialTransaction; doc: any; onClose: () => void }) {
  if (!txn) return null;
  const acct = doc.accounts.find((a: FinancialAccount) => a.internalId === txn.accountInternalId);
  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="relative w-full max-w-md bg-surface h-full overflow-y-auto custom-scrollbar p-4 shadow-xl">
        <div className="flex justify-between items-center mb-4">
          <h3 className="font-semibold">Transaction Details</h3>
          <button onClick={onClose} className="p-1 rounded hover:bg-surface-container" aria-label="Close details">
            <MdExpandMore className="w-5 h-5 rotate-90" />
          </button>
        </div>
        <dl className="space-y-2 text-sm">
          <SummaryRow label="Account" value={acct?.accountName || acct?.maskedAccountId || "—"} />
          <SummaryRow label="Type" value={txn.transactionType} />
          {txn.investmentAction && <SummaryRow label="Investment action" value={txn.investmentAction} />}
          <SummaryRow label="Posted date" value={txn.postedDate || INVALID_DATE_LABEL} />
          <SummaryRow label="Raw date" value={txn.rawDate || "—"} />
          <SummaryRow label="Amount" value={formatExact(txn.amount) || "—"} />
          <SummaryRow label="Currency" value={txn.currency || "Currency not specified"} />
          <SummaryRow label="Payee" value={txn.payee || "—"} />
          <SummaryRow label="Name" value={txn.name || "—"} />
          <SummaryRow label="Memo" value={txn.memo || "—"} />
          <SummaryRow label="Category" value={txn.category || "—"} />
          {txn.subcategory && <SummaryRow label="Subcategory" value={txn.subcategory} />}
          <SummaryRow label="Check / Ref" value={txn.checkNumber || "—"} />
          <SummaryRow label="Reference" value={txn.referenceNumber || "—"} />
          <SummaryRow label="FITID" value={txn.fitId || "—"} />
          <SummaryRow label="Status" value={txn.clearedStatus} />
          {txn.securityName && <SummaryRow label="Security" value={txn.securityName} />}
          {txn.units && <SummaryRow label="Units" value={formatExact(txn.units)} />}
          {txn.unitPrice && <SummaryRow label="Unit price" value={formatExact(txn.unitPrice)} />}
          {txn.commission && <SummaryRow label="Commission" value={formatExact(txn.commission)} />}
          {txn.fees && <SummaryRow label="Fees" value={formatExact(txn.fees)} />}
          {txn.total && <SummaryRow label="Total" value={formatExact(txn.total)} />}
          {txn.address && <SummaryRow label="Address" value={txn.address} />}
          {txn.splits.length > 0 && (
            <div className="pt-2 border-t border-outline-variant">
              <div className="font-semibold mb-1">Splits ({txn.splits.length})</div>
              {txn.splits.map((s, i) => (
                <div key={i} className="text-xs space-y-0.5 pl-2 border-l-2 border-outline-variant mb-1">
                  <SummaryRow label="Category" value={s.category || "—"} />
                  <SummaryRow label="Memo" value={s.memo || "—"} />
                  <SummaryRow label="Amount" value={formatExact(s.amountExact) || "—"} />
                </div>
              ))}
            </div>
          )}
        </dl>
        {Object.keys(txn.rawFields).length > 0 && (
          <div className="mt-4 pt-2 border-t border-outline-variant">
            <div className="font-semibold mb-1 text-sm">Raw Fields</div>
            <dl className="space-y-1 text-xs">
              {Object.entries(txn.rawFields).map(([k, v]) => (
                <SummaryRow key={k} label={k} value={String(v)} />
              ))}
            </dl>
          </div>
        )}
      </div>
    </div>
  );
}

function InvestmentsTab({ doc }: { doc: any }) {
  const invTxns = doc.transactions.filter((t: FinancialTransaction) => t.transactionType === "investment");
  return (
    <div className="h-full overflow-y-auto custom-scrollbar p-4 space-y-4">
      <h3 className="font-semibold">Investment Transactions ({invTxns.length})</h3>
      {invTxns.length === 0 ? (
        <p className="text-sm text-on-surface-variant">No investment transactions found.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-surface-container">
              <tr>
                <th className="px-2 py-2 text-left">Date</th>
                <th className="px-2 py-2 text-left">Action</th>
                <th className="px-2 py-2 text-left">Security</th>
                <th className="px-2 py-2 text-right">Units</th>
                <th className="px-2 py-2 text-right">Price</th>
                <th className="px-2 py-2 text-right">Commission</th>
                <th className="px-2 py-2 text-right">Total</th>
              </tr>
            </thead>
            <tbody>
              {invTxns.map((t: FinancialTransaction) => (
                <tr key={t.internalId} className="border-b border-outline-variant">
                  <td className="px-2 py-1">{t.postedDate || INVALID_DATE_LABEL}</td>
                  <td className="px-2 py-1">{t.investmentAction || "—"}</td>
                  <td className="px-2 py-1">{t.securityName || "—"}</td>
                  <td className="px-2 py-1 text-right font-mono">{formatExact(t.units) || "—"}</td>
                  <td className="px-2 py-1 text-right font-mono">{formatExact(t.unitPrice) || "—"}</td>
                  <td className="px-2 py-1 text-right font-mono">{formatExact(t.commission) || "—"}</td>
                  <td className="px-2 py-1 text-right font-mono">{formatExact(t.total) || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {doc.securities.length > 0 && (
        <div>
          <h3 className="font-semibold mb-2">Securities ({doc.securities.length})</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-surface-container">
                <tr>
                  <th className="px-2 py-2 text-left">Ticker</th>
                  <th className="px-2 py-2 text-left">Name</th>
                  <th className="px-2 py-2 text-left">Type</th>
                  <th className="px-2 py-2 text-right">Price</th>
                </tr>
              </thead>
              <tbody>
                {doc.securities.map((s: any, i: number) => (
                  <tr key={i} className="border-b border-outline-variant">
                    <td className="px-2 py-1">{s.ticker || "—"}</td>
                    <td className="px-2 py-1">{s.name || "—"}</td>
                    <td className="px-2 py-1">{s.securityType || "—"}</td>
                    <td className="px-2 py-1 text-right font-mono">{formatExact(s.unitPrice) || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

function StatisticsTab({ doc, stats }: { doc: any; stats: any }) {
  const byType = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const t of doc.transactions) {
      counts[t.transactionType] = (counts[t.transactionType] || 0) + 1;
    }
    return counts;
  }, [doc.transactions]);

  const byMonth = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const t of doc.transactions) {
      if (!t.postedDate) continue;
      const month = t.postedDate.slice(0, 7);
      counts[month] = (counts[month] || 0) + 1;
    }
    return counts;
  }, [doc.transactions]);

  const topPayees = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const t of doc.transactions) {
      const name = t.payee || t.name || "—";
      counts[name] = (counts[name] || 0) + 1;
    }
    return Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 10);
  }, [doc.transactions]);

  if (doc.transactions.length === 0) {
    return <div className="h-full flex items-center justify-center text-on-surface-variant text-sm">No transactions to analyze.</div>;
  }

  return (
    <div className="h-full overflow-y-auto custom-scrollbar p-4 space-y-4">
      <div className="text-xs text-on-surface-variant">Calculated from transactions in this file.</div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard label="Total Inflow" value={formatExact(stats.inflow) || "0"} />
        <StatCard label="Total Outflow" value={formatExact(stats.outflow) || "0"} />
        <StatCard label="Net Movement" value={formatExact(stats.net) || "0"} />
      </div>
      <div className="bg-surface-container rounded-xl p-4">
        <h3 className="font-semibold text-sm mb-2">Transactions by Type</h3>
        <div className="space-y-1 text-sm">
          {Object.entries(byType).map(([type, count]) => (
            <SummaryRow key={type} label={type} value={String(count)} />
          ))}
        </div>
      </div>
      <div className="bg-surface-container rounded-xl p-4">
        <h3 className="font-semibold text-sm mb-2">Transactions by Month</h3>
        <div className="space-y-1 text-sm">
          {Object.entries(byMonth).sort().map(([month, count]) => (
            <SummaryRow key={month} label={month} value={String(count)} />
          ))}
        </div>
      </div>
      <div className="bg-surface-container rounded-xl p-4">
        <h3 className="font-semibold text-sm mb-2">Top Payees</h3>
        <div className="space-y-1 text-sm">
          {topPayees.map(([name, count]) => (
            <SummaryRow key={name} label={name} value={String(count)} />
          ))}
        </div>
      </div>
    </div>
  );
}

function DuplicatesTab({ duplicates, doc, onExport }: { duplicates: DuplicateFinding[]; doc: any; onExport: () => void }) {
  return (
    <div className="h-full overflow-y-auto custom-scrollbar p-4 space-y-4">
      <div className="flex justify-between items-center">
        <h3 className="font-semibold">Duplicate Findings ({duplicates.length})</h3>
        <button onClick={onExport} className="text-sm flex items-center gap-1 px-3 py-1.5 rounded-lg bg-primary-container text-on-primary-container hover:opacity-80">
          <MdDownload className="w-4 h-4" /> Export
        </button>
      </div>
      <div className="text-xs text-on-surface-variant">
        Exact identifier duplicates are repeated FITIDs within the same account. Potential duplicates are heuristic matches — review required. No records are deleted or modified.
      </div>
      {duplicates.map((d, i) => (
        <div key={i} className={`rounded-xl p-4 border ${d.kind === "exact" ? "bg-red-500/10 border-red-500/30" : "bg-amber-500/10 border-amber-500/30"}`}>
          <div className="flex items-center gap-2 mb-1">
            {d.kind === "exact" ? <MdError className="text-red-500" /> : <MdWarning className="text-amber-500" />}
            <span className="font-semibold text-sm">
              {d.kind === "exact" ? "Exact identifier duplicate" : "Potential duplicate — review required"}
            </span>
          </div>
          <p className="text-xs text-on-surface-variant">{d.reason}</p>
          <p className="text-xs mt-1">Account: {doc.accounts.find((a: FinancialAccount) => a.internalId === d.accountInternalId)?.accountName || d.accountInternalId}</p>
          <p className="text-xs">Transactions: {d.transactionIds.join(", ")}</p>
        </div>
      ))}
    </div>
  );
}

function PrivacyTab({ findings, onExport }: { findings: PrivacyFinding[]; onExport: () => void }) {
  return (
    <div className="h-full overflow-y-auto custom-scrollbar p-4 space-y-4">
      <div className="flex justify-between items-center">
        <h3 className="font-semibold">Privacy Scan ({findings.length})</h3>
        <button onClick={onExport} className="text-sm flex items-center gap-1 px-3 py-1.5 rounded-lg bg-primary-container text-on-primary-container hover:opacity-80">
          <MdDownload className="w-4 h-4" /> Export
        </button>
      </div>
      <div className="bg-surface-container rounded-xl p-4 text-xs text-on-surface-variant">
        {PRIVACY_DISCLAIMER}
        <br /><br />
        Automated privacy scanning is heuristic. This is not guaranteed anonymization.
      </div>
      <div className="space-y-2">
        {findings.map((f, i) => (
          <div key={i} className="bg-surface-container rounded-lg p-3 text-sm">
            <div className="flex justify-between">
              <span className="font-medium">{f.field}</span>
              <span className="text-xs px-2 py-0.5 rounded bg-surface-container-highest">{f.category}</span>
            </div>
            <div className="text-xs text-on-surface-variant mt-1">{f.value}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

function RawTab({ rawText, doc }: { rawText: string; doc: any }) {
  const [showRaw, setShowRaw] = useState(false);
  return (
    <div className="h-full overflow-y-auto custom-scrollbar p-4 space-y-4">
      <div className="flex items-center gap-2">
        <button onClick={() => setShowRaw(!showRaw)} className="text-sm flex items-center gap-1 px-3 py-1.5 rounded-lg bg-surface-container hover:opacity-80">
          {showRaw ? <MdVisibilityOff className="w-4 h-4" /> : <MdVisibility className="w-4 h-4" />}
          {showRaw ? "Mask sensitive values" : "Reveal original source"}
        </button>
      </div>
      {!showRaw && (
        <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-4 text-xs text-on-surface-variant">
          <MdWarning className="inline w-4 h-4 mr-1" />
          Raw source data may contain account numbers, payees and other sensitive information. Click reveal to view.
        </div>
      )}
      {showRaw && (
        <pre className="text-xs font-mono text-on-surface-variant whitespace-pre-wrap break-all bg-surface-container rounded-xl p-4">
          {rawText}
        </pre>
      )}
      {doc.headers && Object.keys(doc.headers).length > 0 && (
        <div className="bg-surface-container rounded-xl p-4">
          <h3 className="font-semibold text-sm mb-2">Headers</h3>
          <dl className="space-y-1 text-sm">
            {Object.entries(doc.headers).map(([k, v]) => (
              <SummaryRow key={k} label={k} value={String(v)} />
            ))}
          </dl>
        </div>
      )}
    </div>
  );
}

function WarningsTab({ warnings, onExport }: { warnings: FinancialWarning[]; onExport: () => void }) {
  return (
    <div className="h-full overflow-y-auto custom-scrollbar p-4 space-y-4">
      <div className="flex justify-between items-center">
        <h3 className="font-semibold">Warnings ({warnings.length})</h3>
        <button onClick={onExport} className="text-sm flex items-center gap-1 px-3 py-1.5 rounded-lg bg-primary-container text-on-primary-container hover:opacity-80">
          <MdDownload className="w-4 h-4" /> Export
        </button>
      </div>
      <div className="space-y-2">
        {warnings.map((w, i) => (
          <div key={i} className={`rounded-xl p-4 border ${w.severity === "error" ? "bg-red-500/10 border-red-500/30" : "bg-amber-500/10 border-amber-500/30"}`}>
            <div className="flex items-center gap-2 mb-1">
              {w.severity === "error" ? <MdError className="text-red-500" /> : <MdWarning className="text-amber-500" />}
              <span className="font-semibold text-sm">[{w.severity.toUpperCase()}] {w.format.toUpperCase()}</span>
            </div>
            <p className="text-sm">{w.message}</p>
            <div className="text-xs text-on-surface-variant mt-1 space-x-3">
              {w.account && <span>Account: {w.account}</span>}
              {w.recordNumber && <span>Record: {w.recordNumber}</span>}
              {w.sourceLine && <span>Line: {w.sourceLine}</span>}
              {w.field && <span>Field: {w.field}</span>}
              {w.preserved && <span className="text-green-600">Preserved</span>}
              {w.exportAffected && <span className="text-amber-600">Export affected</span>}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function ExportButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button onClick={onClick} className="w-full text-left px-3 py-2 text-sm hover:bg-surface-container-highest transition-colors">
      {label}
    </button>
  );
}