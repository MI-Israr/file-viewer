"use client";

import { useState, useMemo, useRef, useEffect, useCallback } from "react";
// @ts-ignore - react-window ships its own types
import { FixedSizeList as List } from "react-window";
import ViewerShell from "./ViewerShell";
import {
  MdDownload,
  MdExpandMore,
  MdExpandLess,
  MdContentCopy,
  MdFilterList,
  MdFilterAltOff,
  MdChevronLeft,
  MdChevronRight,
  MdClose,
  MdWarning,
  MdCheckCircle,
  MdShield,
  MdInfo,
  MdVisibility,
  MdVisibilityOff,
} from "react-icons/md";
import type { HarParseResult } from "@/workers/har.worker";
import {
  type NormalizedEntry,
  type PrivacyFinding,
  type HarStatistics,
  type HarFile,
  type SanitizationRule,
  type SanitizationPreset,
  type FindingConfidence,
  type ResourceCategory,
  type HarWarning,
  entryMatchesSearch,
  formatBytes,
  formatDuration,
  statusClass,
  escapeHtml,
  copyToClipboard,
  maskValue,
  sanitizeHAR,
  validateSanitizedHAR,
  exportSanitizedHAR,
  exportFindingsReportCSV,
  exportFindingsReportJSON,
  createRecommendedPreset,
  createMaximumPreset,
  createCustomPreset,
  HAR_LIMITS,
} from "@/utils/harUtils";

interface HarViewerDashboardProps {
  data: HarParseResult;
  filename: string;
  filesize: number;
  fileObject: File | null;
  onBack: () => void;
  viewingSample?: boolean;
}

type MainTab =
  | "overview"
  | "requests"
  | "waterfall"
  | "privacy"
  | "metadata"
  | "raw";
type DetailTab =
  | "summary"
  | "headers"
  | "query"
  | "cookies"
  | "requestBody"
  | "response"
  | "timing"
  | "cache"
  | "privacy"
  | "raw";

const STATUS_COLORS: Record<string, string> = {
  info: "text-blue-400",
  success: "text-green-400",
  redirect: "text-yellow-400",
  "client-error": "text-orange-400",
  "server-error": "text-red-400",
  missing: "text-gray-400",
};

const CONFIDENCE_COLORS: Record<FindingConfidence, string> = {
  high: "text-red-400",
  medium: "text-yellow-400",
  review: "text-blue-400",
};

const CONFIDENCE_LABELS: Record<FindingConfidence, string> = {
  high: "High confidence",
  medium: "Medium confidence",
  review: "Review recommended",
};

const RESOURCE_TYPES: ResourceCategory[] = [
  "Document",
  "Script",
  "Stylesheet",
  "Image",
  "Font",
  "XHR/Fetch",
  "JSON/API",
  "Media",
  "WebSocket",
  "Other",
];

export default function HarViewerDashboard({
  data,
  filename,
  filesize,
  fileObject,
  onBack,
  viewingSample = false,
}: HarViewerDashboardProps) {
  const { har, entries, statistics, findings, warnings } = data;

  const [activeTab, setActiveTab] = useState<MainTab>("overview");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedEntryIndex, setSelectedEntryIndex] = useState<number | null>(
    null,
  );
  const [detailTab, setDetailTab] = useState<DetailTab>("summary");
  const [filterMethod, setFilterMethod] = useState<string>("");
  const [filterStatus, setFilterStatus] = useState<string>("");
  const [filterDomain, setFilterDomain] = useState<string>("");
  const [filterType, setFilterType] = useState<string>("");
  const [filterPrivacy, setFilterPrivacy] = useState<string>("");
  const [sortField, setSortField] = useState<string>("index");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [revealedValues, setRevealedValues] = useState<Set<string>>(new Set());
  const [sanitizationRule, setSanitizationRule] = useState<SanitizationRule>(
    () => createRecommendedPreset(findings),
  );
  const [sanitizationPreset, setSanitizationPreset] =
    useState<SanitizationPreset>("recommended");
  const [sanitizedPreview, setSanitizedPreview] = useState<HarFile | null>(
    null,
  );
  const [exportStatus, setExportStatus] = useState<string>("");
  const [showExportMenu, setShowExportMenu] = useState(false);
  const exportMenuRef = useRef<HTMLDivElement>(null);

  // Clear revealed values when selection changes
  useEffect(() => {
    setRevealedValues(new Set());
  }, [selectedEntryIndex]);

  // Close export menu on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (
        exportMenuRef.current &&
        !exportMenuRef.current.contains(e.target as Node)
      ) {
        setShowExportMenu(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  // Domains list
  const domains = useMemo(() => {
    const set = new Set<string>();
    entries.forEach((e) => {
      if (e.domain) set.add(e.domain);
    });
    return Array.from(set).sort();
  }, [entries]);

  // Filtered + sorted entries
  const filteredEntries = useMemo(() => {
    let result = entries;

    // Search
    if (searchQuery) {
      result = result.filter((e) => entryMatchesSearch(e, searchQuery));
    }

    // Method filter
    if (filterMethod) {
      result = result.filter((e) => e.method === filterMethod);
    }

    // Status filter
    if (filterStatus) {
      result = result.filter((e) => {
        switch (filterStatus) {
          case "success":
            return e.status >= 200 && e.status < 300;
          case "redirect":
            return e.status >= 300 && e.status < 400;
          case "client-error":
            return e.status >= 400 && e.status < 500;
          case "server-error":
            return e.status >= 500;
          case "failed":
            return e.status === 0 || e.status >= 400;
          default:
            return true;
        }
      });
    }

    // Domain filter
    if (filterDomain) {
      result = result.filter((e) => e.domain === filterDomain);
    }

    // Resource type filter
    if (filterType) {
      result = result.filter((e) => e.resourceType === filterType);
    }

    // Privacy filter
    if (filterPrivacy) {
      result = result.filter((e) => {
        const entryFindings = findings.filter((f) => f.entryIndex === e.index);
        switch (filterPrivacy) {
          case "has-findings":
            return entryFindings.length > 0;
          case "no-findings":
            return entryFindings.length === 0;
          case "high":
            return entryFindings.some((f) => f.confidence === "high");
          case "cookies":
            return entryFindings.some((f) => f.location.includes("cookie"));
          case "auth":
            return entryFindings.some(
              (f) =>
                f.category.includes("header") ||
                f.category.includes("token") ||
                f.category.includes("auth"),
            );
          default:
            return true;
        }
      });
    }

    // Sort
    const sorted = [...result].sort((a, b) => {
      let cmp = 0;
      switch (sortField) {
        case "index":
          cmp = a.index - b.index;
          break;
        case "startedMs":
          cmp = a.startedMs - b.startedMs;
          break;
        case "method":
          cmp = a.method.localeCompare(b.method);
          break;
        case "status":
          cmp = a.status - b.status;
          break;
        case "domain":
          cmp = a.domain.localeCompare(b.domain);
          break;
        case "path":
          cmp = a.path.localeCompare(b.path);
          break;
        case "time":
          cmp = a.time - b.time;
          break;
        case "responseBodySize":
          cmp = a.responseBodySize - b.responseBodySize;
          break;
        default:
          cmp = a.index - b.index;
      }
      return sortDir === "asc" ? cmp : -cmp;
    });

    return sorted;
  }, [
    entries,
    searchQuery,
    filterMethod,
    filterStatus,
    filterDomain,
    filterType,
    filterPrivacy,
    sortField,
    sortDir,
    findings,
  ]);

  const selectedEntry =
    selectedEntryIndex !== null ? entries[selectedEntryIndex] : null;
  const selectedFindings = selectedEntry
    ? findings.filter((f) => f.entryIndex === selectedEntry.index)
    : [];

  const handleSort = (field: string) => {
    if (sortField === field) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      setSortDir("asc");
    }
  };

  const clearFilters = () => {
    setFilterMethod("");
    setFilterStatus("");
    setFilterDomain("");
    setFilterType("");
    setFilterPrivacy("");
    setSearchQuery("");
  };

  const hasActiveFilters = !!(
    filterMethod ||
    filterStatus ||
    filterDomain ||
    filterType ||
    filterPrivacy ||
    searchQuery
  );

  const toggleReveal = (id: string) => {
    setRevealedValues((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleFindingSelection = (id: string) => {
    setSanitizationRule((prev) => {
      const next = {
        ...prev,
        selectedFindingIds: new Set(prev.selectedFindingIds),
      };
      if (next.selectedFindingIds.has(id)) next.selectedFindingIds.delete(id);
      else next.selectedFindingIds.add(id);
      return next;
    });
    setSanitizationPreset("custom");
  };

  const applyPreset = (preset: SanitizationPreset) => {
    setSanitizationPreset(preset);
    if (preset === "recommended")
      setSanitizationRule(createRecommendedPreset(findings));
    else if (preset === "maximum")
      setSanitizationRule(createMaximumPreset(findings));
    else setSanitizationRule(createCustomPreset());
  };

  const generatePreview = useCallback(() => {
    const sanitized = sanitizeHAR(har, sanitizationRule, findings);
    const validation = validateSanitizedHAR(sanitized);
    if (!validation.valid) {
      setExportStatus(`Validation error: ${validation.error}`);
      return;
    }
    setSanitizedPreview(sanitized);
    setExportStatus("");
  }, [har, sanitizationRule, findings]);

  const handleExportSanitized = () => {
    const sanitized =
      sanitizedPreview ?? sanitizeHAR(har, sanitizationRule, findings);
    const validation = validateSanitizedHAR(sanitized);
    if (!validation.valid) {
      setExportStatus(`Validation error: ${validation.error}`);
      return;
    }
    const blob = exportSanitizedHAR(sanitized);
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    const baseName = filename.replace(/\.har$/i, "");
    a.download = `${baseName}-sanitized.har`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setExportStatus("Sanitized HAR exported successfully.");
    setShowExportMenu(false);
  };

  const handleExportFindingsCSV = () => {
    const blob = exportFindingsReportCSV(findings, entries, sanitizationRule);
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    const baseName = filename.replace(/\.har$/i, "");
    a.download = `${baseName}-privacy-report.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setShowExportMenu(false);
  };

  const handleExportFindingsJSON = () => {
    const blob = exportFindingsReportJSON(findings, entries, sanitizationRule);
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    const baseName = filename.replace(/\.har$/i, "");
    a.download = `${baseName}-privacy-report.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setShowExportMenu(false);
  };

  const handleCopyValue = async (value: string, label: string) => {
    try {
      await copyToClipboard(value);
      setExportStatus(`Copied ${label} to clipboard.`);
    } catch {
      setExportStatus("Failed to copy to clipboard.");
    }
  };

  const statsText = `${entries.length} requests · ${domains.length} domains · ${findings.length} findings`;

  return (
    <ViewerShell
      filename={filename}
      filesize={filesize}
      onBack={onBack}
      fileObject={fileObject}
      sidebarTitle="HAR Viewer"
      statsText={statsText}
      searchPlaceholder="Search requests, headers, URLs..."
      searchValue={searchQuery}
      onSearchChange={setSearchQuery}
      viewingSample={viewingSample}
      exportLabel="Export"
      exportMenuOpen={showExportMenu}
      exportMenuRef={exportMenuRef}
      exportMenuContent={
        <div className="flex flex-col">
          <button
            onClick={handleExportSanitized}
            className="w-full text-left px-4 py-2 text-sm hover:bg-surface-container-high flex items-center gap-2"
          >
            <MdDownload className="text-lg" /> Sanitized HAR
          </button>
          <button
            onClick={handleExportFindingsCSV}
            className="w-full text-left px-4 py-2 text-sm hover:bg-surface-container-high flex items-center gap-2"
          >
            <MdDownload className="text-lg" /> Privacy Report (CSV)
          </button>
          <button
            onClick={handleExportFindingsJSON}
            className="w-full text-left px-4 py-2 text-sm hover:bg-surface-container-high flex items-center gap-2"
          >
            <MdDownload className="text-lg" /> Privacy Report (JSON)
          </button>
        </div>
      }
    >
      <div className="flex flex-col flex-1 min-h-0 overflow-hidden relative">
        {/* Main tabs */}
        <div className="flex-none border-b border-outline-variant/30 bg-surface-bright overflow-x-auto custom-scrollbar">
          <div className="flex gap-1 px-3 md:px-6 min-w-max">
            {(
              [
                { key: "overview", label: "Overview" },
                { key: "requests", label: "Requests" },
                { key: "waterfall", label: "Waterfall" },
                { key: "privacy", label: "Privacy Scan" },
                { key: "metadata", label: "HAR Metadata" },
                { key: "raw", label: "Raw HAR" },
              ] as { key: MainTab; label: string }[]
            ).map((tab) => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`px-3 py-2.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${activeTab === tab.key
                    ? "border-primary text-primary"
                    : "border-transparent text-on-surface-variant hover:text-on-surface"
                  }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Content area */}
        <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar bg-background">
          {activeTab === "overview" && (
            <OverviewPanel
              statistics={statistics}
              warnings={warnings}
              findings={findings}
            />
          )}
          {activeTab === "requests" && (
            <RequestsPanel
              entries={filteredEntries}
              allEntries={entries}
              findings={findings}
              selectedEntryIndex={selectedEntryIndex}
              onSelectEntry={setSelectedEntryIndex}
              sortField={sortField}
              sortDir={sortDir}
              onSort={handleSort}
              filterMethod={filterMethod}
              setFilterMethod={setFilterMethod}
              filterStatus={filterStatus}
              setFilterStatus={setFilterStatus}
              filterDomain={filterDomain}
              setFilterDomain={setFilterDomain}
              filterType={filterType}
              setFilterType={setFilterType}
              filterPrivacy={filterPrivacy}
              setFilterPrivacy={setFilterPrivacy}
              domains={domains}
              hasActiveFilters={hasActiveFilters}
              onClearFilters={clearFilters}
            />
          )}
          {activeTab === "waterfall" && (
            <WaterfallView
              entries={filteredEntries}
              selectedEntryIndex={selectedEntryIndex}
              onSelectEntry={setSelectedEntryIndex}
            />
          )}
          {activeTab === "privacy" && (
            <PrivacyScanPanel
              findings={findings}
              entries={entries}
              sanitizationRule={sanitizationRule}
              sanitizationPreset={sanitizationPreset}
              onApplyPreset={applyPreset}
              onToggleFinding={toggleFindingSelection}
              onGeneratePreview={generatePreview}
              sanitizedPreview={sanitizedPreview}
              onExportSanitized={handleExportSanitized}
              exportStatus={exportStatus}
              revealedValues={revealedValues}
              onToggleReveal={toggleReveal}
            />
          )}
          {activeTab === "metadata" && <MetadataPanel har={har} />}
          {activeTab === "raw" && (
            <RawHarView har={har} sanitizedPreview={sanitizedPreview} />
          )}
        </div>

        {/* Request details drawer */}
        {selectedEntry && (
          <RequestDetailsDrawer
            entry={selectedEntry}
            findings={selectedFindings}
            detailTab={detailTab}
            setDetailTab={setDetailTab}
            onClose={() => setSelectedEntryIndex(null)}
            onPrev={() => {
              if (selectedEntryIndex !== null && selectedEntryIndex > 0)
                setSelectedEntryIndex(selectedEntryIndex - 1);
            }}
            onNext={() => {
              if (
                selectedEntryIndex !== null &&
                selectedEntryIndex < entries.length - 1
              )
                setSelectedEntryIndex(selectedEntryIndex + 1);
            }}
            hasPrev={selectedEntryIndex !== null && selectedEntryIndex > 0}
            hasNext={
              selectedEntryIndex !== null &&
              selectedEntryIndex < entries.length - 1
            }
            revealedValues={revealedValues}
            onToggleReveal={toggleReveal}
            onCopyValue={handleCopyValue}
            sanitizationRule={sanitizationRule}
            onToggleFinding={toggleFindingSelection}
          />
        )}
      </div>
    </ViewerShell>
  );
}

/* ============================================================= *
 *  Overview Panel
 * ============================================================= */

function OverviewPanel({
  statistics,
  warnings,
  findings,
}: {
  statistics: HarStatistics;
  warnings: HarWarning[];
  findings: PrivacyFinding[];
}) {
  const highCount = findings.filter((f) => f.confidence === "high").length;
  const reviewCount = findings.filter((f) => f.confidence === "review").length;

  const statCards: { label: string; value: string }[] = [
    { label: "File name", value: statistics.fileName },
    { label: "File size", value: formatBytes(statistics.fileSize) },
    { label: "HAR version", value: statistics.harVersion },
    {
      label: "Creator",
      value: `${statistics.creatorName} ${statistics.creatorVersion}`.trim(),
    },
    {
      label: "Browser",
      value:
        statistics.browserName === "Not included"
          ? "Not included"
          : `${statistics.browserName} ${statistics.browserVersion}`.trim(),
    },
    { label: "Pages", value: String(statistics.pageCount) },
    { label: "Requests", value: String(statistics.requestCount) },
    { label: "Unique domains", value: String(statistics.uniqueDomains.length) },
    { label: "Start time", value: statistics.startTime },
    { label: "End time", value: statistics.endTime },
    {
      label: "Total duration",
      value: formatDuration(statistics.totalDuration),
    },
    {
      label: "Total transferred",
      value: formatBytes(statistics.totalTransferredSize),
    },
    { label: "Failed requests", value: String(statistics.failedRequestCount) },
    { label: "Redirects", value: String(statistics.redirectCount) },
    { label: "Cached requests", value: String(statistics.cachedCount) },
    { label: "Slow requests", value: String(statistics.slowRequestCount) },
    {
      label: "Requests with bodies",
      value: String(statistics.requestsWithBodies),
    },
    {
      label: "Responses with bodies",
      value: String(statistics.responsesWithBodies),
    },
    {
      label: "Privacy findings",
      value: String(statistics.privacyFindingCount),
    },
    { label: "High-confidence findings", value: String(highCount) },
  ];

  return (
    <div className="p-3 md:p-6 max-w-[1120px] mx-auto">
      <h2 className="text-xl font-bold text-on-surface mb-4">Overview</h2>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 mb-6">
        {statCards.map((s, i) => (
          <div
            key={i}
            className="bg-surface-container border border-outline-variant/30 rounded-lg p-3"
          >
            <div className="text-xs text-on-surface-variant mb-1">
              {s.label}
            </div>
            <div
              className="text-sm font-semibold text-on-surface truncate"
              title={s.value}
            >
              {s.value}
            </div>
          </div>
        ))}
      </div>

      {warnings.length > 0 && (
        <div className="mb-6">
          <h3 className="text-sm font-semibold text-on-surface mb-2 flex items-center gap-1">
            <MdWarning className="text-yellow-400" /> Parsing warnings (
            {warnings.length})
          </h3>
          <div className="space-y-1 max-h-40 overflow- custom-scrollbar">
            {warnings.map((w, i) => (
              <div
                key={i}
                className="text-xs text-on-surface-variant bg-surface-container border border-outline-variant/20 rounded p-2"
              >
                {w.entryIndex !== null && (
                  <span className="font-mono">Entry {w.entryIndex + 1}: </span>
                )}
                {w.message}
              </div>
            ))}
          </div>
        </div>
      )}

      {findings.length > 0 && (
        <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-4 mb-6">
          <div className="flex items-start gap-2">
            <MdShield className="text-red-400 text-xl mt-0.5 shrink-0" />
            <div>
              <h3 className="text-sm font-semibold text-on-surface mb-1">
                Privacy findings detected
              </h3>
              <p className="text-xs text-on-surface-variant">
                {highCount} high-confidence, {reviewCount} review recommended.
                Go to the Privacy Scan tab to review and sanitize.
              </p>
            </div>
          </div>
        </div>
      )}

      <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-4">
        <p className="text-xs text-on-surface-variant">
          <MdInfo className="inline text-yellow-400 mr-1" />
          Automated scanning may miss sensitive information or flag harmless
          values. Review the sanitized file before sharing it.
        </p>
      </div>
    </div>
  );
}

/* ============================================================= *
 *  Requests Panel
 * ============================================================= */

interface RequestsPanelProps {
  entries: NormalizedEntry[];
  allEntries: NormalizedEntry[];
  findings: PrivacyFinding[];
  selectedEntryIndex: number | null;
  onSelectEntry: (i: number) => void;
  sortField: string;
  sortDir: "asc" | "desc";
  onSort: (field: string) => void;
  filterMethod: string;
  setFilterMethod: (v: string) => void;
  filterStatus: string;
  setFilterStatus: (v: string) => void;
  filterDomain: string;
  setFilterDomain: (v: string) => void;
  filterType: string;
  setFilterType: (v: string) => void;
  filterPrivacy: string;
  setFilterPrivacy: (v: string) => void;
  domains: string[];
  hasActiveFilters: boolean;
  onClearFilters: () => void;
}

function SortHeader({
  field,
  label,
  className,
  sortField,
  sortDir,
  onSort,
}: {
  field: string;
  label: string;
  className?: string;
  sortField: string;
  sortDir: "asc" | "desc";
  onSort: (field: string) => void;
}) {
  return (
    <div
      onClick={() => onSort(field)}
      className={`px-2 py-2 text-xs font-semibold text-on-surface-variant cursor-pointer hover:text-on-surface select-none whitespace-nowrap ${className ?? ""}`}
    >
      <span className="inline-flex items-center gap-0.5">
        {label}
        {sortField === field &&
          (sortDir === "asc" ? <MdExpandLess /> : <MdExpandMore />)}
      </span>
    </div>
  );
}

function RequestsPanel(props: RequestsPanelProps) {
  const {
    entries,
    findings,
    selectedEntryIndex,
    onSelectEntry,
    sortField,
    sortDir,
    onSort,
    filterMethod,
    setFilterMethod,
    filterStatus,
    setFilterStatus,
    filterDomain,
    setFilterDomain,
    filterType,
    setFilterType,
    filterPrivacy,
    setFilterPrivacy,
    domains,
    hasActiveFilters,
    onClearFilters,
  } = props;

  const [showFilters, setShowFilters] = useState(false);
  const listRef = useRef<List>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [containerHeight, setContainerHeight] = useState(400);

  useEffect(() => {
    const updateHeight = () => {
      if (containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        setContainerHeight(Math.max(200, rect.height - 40));
      }
    };
    updateHeight();
    window.addEventListener("resize", updateHeight);
    return () => window.removeEventListener("resize", updateHeight);
  }, []);

  const findingsByEntry = useMemo(() => {
    const map = new Map<number, PrivacyFinding[]>();
    for (const f of findings) {
      if (!map.has(f.entryIndex)) map.set(f.entryIndex, []);
      map.get(f.entryIndex)!.push(f);
    }
    return map;
  }, [findings]);

  const Row = useCallback(
    ({ index, style }: { index: number; style: React.CSSProperties }) => {
      const entry = entries[index];
      if (!entry) return null;
      const entryFindings = findingsByEntry.get(entry.index) ?? [];
      const isSelected = selectedEntryIndex === entry.index;
      const hasHigh = entryFindings.some((f) => f.confidence === "high");
      const hasReview = entryFindings.some((f) => f.confidence === "review");

      return (
        <div
          style={style}
          onClick={() => onSelectEntry(entry.index)}
          onKeyDown={(e) => {
            if (e.key === "Enter") onSelectEntry(entry.index);
          }}
          tabIndex={0}
          role="row"
          aria-label={`${entry.method} request to ${entry.domain}, status ${entry.status}, duration ${Math.round(entry.time)} milliseconds${entryFindings.length ? `, ${entryFindings.length} privacy findings` : ""}`}
          className={`flex items-center border-b border-outline-variant/10 cursor-pointer transition-colors text-xs ${isSelected ? "bg-primary/15" : "hover:bg-surface-container"
            }`}
        >
          <div className="px-2 py-1 w-16 shrink-0 text-on-surface-variant font-mono truncate">
            {entry.index + 1}
          </div>
          <div className="px-2 py-1 w-16 shrink-0 font-semibold text-on-surface truncate">
            {entry.method}
          </div>
          <div
            className={`px-2 py-1 w-16 shrink-0 font-semibold ${STATUS_COLORS[statusClass(entry.status)]}`}
          >
            {entry.status || "—"}
          </div>
          <div
            className="px-2 py-1 w-32 shrink-0 text-on-surface-variant truncate"
            title={entry.domain}
          >
            {entry.domain}
          </div>
          <div
            className="pl-2 pr-6 py-1 flex-1 min-w-0 text-on-surface truncate"
            title={entry.path}
          >
            {entry.path}
          </div>
          <div className="px-2 py-1 w-24 shrink-0 text-on-surface-variant truncate">
            {entry.resourceType}
          </div>
          <div className="px-2 py-1 w-20 shrink-0 text-on-surface-variant text-right">
            {formatBytes(entry.responseBodySize)}
          </div>
          <div className="px-2 py-1 w-20 shrink-0 text-on-surface-variant text-right">
            {formatDuration(entry.time)}
          </div>
          <div className="px-2 py-1 w-16 shrink-0 flex items-center justify-center">
            {hasHigh && (
              <MdShield
                className="text-red-400"
                title={`${entryFindings.length} findings`}
              />
            )}
            {hasReview && !hasHigh && (
              <MdInfo
                className="text-blue-400"
                title={`${entryFindings.length} findings`}
              />
            )}
            {!hasHigh && !hasReview && entryFindings.length > 0 && (
              <MdInfo className="text-yellow-400" />
            )}
          </div>
        </div>
      );
    },
    [entries, findingsByEntry, selectedEntryIndex, onSelectEntry],
  );

  return (
    <div ref={containerRef} className="flex flex-col h-full overflow-hidden">
      {/* Filter bar */}
      <div className="flex-none px-3 md:px-6 py-2 border-b border-outline-variant/20 bg-surface-bright flex items-center gap-2 flex-wrap">
        <button
          onClick={() => setShowFilters((v) => !v)}
          className="flex items-center gap-1 px-2 py-1 text-xs rounded border border-outline-variant/40 hover:bg-surface-container"
        >
          <MdFilterList /> Filters
          {hasActiveFilters && (
            <span className="w-2 h-2 rounded-full bg-primary" />
          )}
        </button>
        {hasActiveFilters && (
          <button
            onClick={onClearFilters}
            className="flex items-center gap-1 px-2 py-1 text-xs rounded hover:bg-surface-container text-on-surface-variant"
          >
            <MdFilterAltOff /> Clear all
          </button>
        )}
        <span className="text-xs text-on-surface-variant ml-auto">
          {entries.length} results
        </span>
      </div>

      {showFilters && (
        <div className="flex-none px-3 md:px-6 py-3 border-b border-outline-variant/20 bg-surface-container grid grid-cols-2 md:grid-cols-5 gap-2">
          <select
            value={filterMethod}
            onChange={(e) => setFilterMethod(e.target.value)}
            className="text-xs bg-surface border border-outline-variant/40 rounded px-2 py-1"
          >
            <option value="">All methods</option>
            {["GET", "POST", "PUT", "PATCH", "DELETE", "HEAD", "OPTIONS"].map(
              (m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ),
            )}
          </select>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="text-xs bg-surface border border-outline-variant/40 rounded px-2 py-1"
          >
            <option value="">All statuses</option>
            <option value="success">Success (2xx)</option>
            <option value="redirect">Redirects (3xx)</option>
            <option value="client-error">Client errors (4xx)</option>
            <option value="server-error">Server errors (5xx)</option>
            <option value="failed">Failed or missing</option>
          </select>
          <select
            value={filterDomain}
            onChange={(e) => setFilterDomain(e.target.value)}
            className="text-xs bg-surface border border-outline-variant/40 rounded px-2 py-1"
          >
            <option value="">All domains</option>
            {domains.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="text-xs bg-surface border border-outline-variant/40 rounded px-2 py-1"
          >
            <option value="">All types</option>
            {RESOURCE_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
          <select
            value={filterPrivacy}
            onChange={(e) => setFilterPrivacy(e.target.value)}
            className="text-xs bg-surface border border-outline-variant/40 rounded px-2 py-1"
          >
            <option value="">All privacy</option>
            <option value="has-findings">Has findings</option>
            <option value="no-findings">No findings</option>
            <option value="high">High confidence</option>
            <option value="cookies">Contains cookies</option>
            <option value="auth">Contains auth data</option>
          </select>
        </div>
      )}

      {/* Scrollable table container */}
      <div className="flex-1 min-h-0 overflow-x-auto overflow-y-hidden custom-scrollbar flex flex-col">
        <div className="min-w-[800px] flex flex-col h-full">
          {/* Table header */}
          <div className="flex-none flex items-center border-b border-outline-variant/30 bg-surface-container-low text-xs font-semibold">
            <SortHeader
              field="index"
              label="#"
              className="w-16 shrink-0"
              sortField={sortField}
              sortDir={sortDir}
              onSort={onSort}
            />
            <SortHeader
              field="method"
              label="Method"
              className="w-16 shrink-0"
              sortField={sortField}
              sortDir={sortDir}
              onSort={onSort}
            />
            <SortHeader
              field="status"
              label="Status"
              className="w-16 shrink-0"
              sortField={sortField}
              sortDir={sortDir}
              onSort={onSort}
            />
            <SortHeader
              field="domain"
              label="Domain"
              className="w-32 shrink-0"
              sortField={sortField}
              sortDir={sortDir}
              onSort={onSort}
            />
            <SortHeader
              field="path"
              label="Path / Name"
              className="flex-1 min-w-0 truncate pr-6"
              sortField={sortField}
              sortDir={sortDir}
              onSort={onSort}
            />
            <SortHeader
              field="resourceType"
              label="Type"
              className="w-24 shrink-0"
              sortField={sortField}
              sortDir={sortDir}
              onSort={onSort}
            />
            <SortHeader
              field="responseBodySize"
              label="Size"
              className="w-20 shrink-0 text-right"
              sortField={sortField}
              sortDir={sortDir}
              onSort={onSort}
            />
            <SortHeader
              field="time"
              label="Time"
              className="w-20 shrink-0 text-right"
              sortField={sortField}
              sortDir={sortDir}
              onSort={onSort}
            />
            <div className="px-2 py-2 w-16 shrink-0 text-on-surface-variant">
              Privacy
            </div>
          </div>

          {/* Virtualized rows */}
          <div className="flex-1 min-h-0 overflow-hidden">
            {entries.length === 0 ? (
              <div className="flex items-center justify-center h-full text-sm text-on-surface-variant">
                No requests match the current filters.
              </div>
            ) : (
              <List
                ref={listRef}
                height={containerHeight}
                itemCount={entries.length}
                itemSize={36}
                width="100%"
                className="custom-scrollbar"
              >
                {Row}
              </List>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ============================================================= *
 *  Waterfall View
 * ============================================================= */

function WaterfallView({
  entries,
  selectedEntryIndex,
  onSelectEntry,
}: {
  entries: NormalizedEntry[];
  selectedEntryIndex: number | null;
  onSelectEntry: (i: number) => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [containerHeight, setContainerHeight] = useState(400);
  const [zoom, setZoom] = useState(1);

  useEffect(() => {
    const updateHeight = () => {
      if (containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        setContainerHeight(Math.max(200, rect.height - 40));
      }
    };
    updateHeight();
    window.addEventListener("resize", updateHeight);
    return () => window.removeEventListener("resize", updateHeight);
  }, []);

  const minStart =
    entries.length > 0 ? Math.min(...entries.map((e) => e.startedMs)) : 0;
  const maxEnd =
    entries.length > 0
      ? Math.max(...entries.map((e) => e.startedMs + e.time))
      : 0;
  const totalSpan = Math.max(1, maxEnd - minStart);

  const TIMING_SEGMENTS = useMemo(
    () => [
      { key: "blocked" as const, color: "#9E9E9E", label: "Blocked" },
      { key: "dns" as const, color: "#4CAF50", label: "DNS" },
      { key: "connect" as const, color: "#2196F3", label: "Connect" },
      { key: "ssl" as const, color: "#9C27B0", label: "SSL" },
      { key: "send" as const, color: "#FF9800", label: "Send" },
      { key: "wait" as const, color: "#FF5722", label: "Wait" },
      { key: "receive" as const, color: "#00BCD4", label: "Receive" },
    ],
    [],
  );

  const Row = useCallback(
    ({ index, style }: { index: number; style: React.CSSProperties }) => {
      const entry = entries[index];
      if (!entry) return null;
      const isSelected = selectedEntryIndex === entry.index;
      const startOffset = ((entry.startedMs - minStart) / totalSpan) * 100;

      const segments: {
        color: string;
        width: number;
        label: string;
        value?: number;
      }[] = [];
      for (const seg of TIMING_SEGMENTS) {
        const val = entry.timings[seg.key];
        if (val === undefined || val < 0) continue;
        const segWidth = (val / totalSpan) * 100 * zoom;
        segments.push({
          color: seg.color,
          width: segWidth,
          label: seg.label,
          value: val,
        });
      }

      return (
        <div
          style={style}
          onClick={() => onSelectEntry(entry.index)}
          className={`flex items-center border-b border-outline-variant/10 cursor-pointer transition-colors ${isSelected ? "bg-primary/15" : "hover:bg-surface-container"
            }`}
        >
          <div className="px-2 py-1 w-12 shrink-0 text-xs text-on-surface-variant font-mono">
            {entry.index + 1}
          </div>
          <div
            className="px-2 py-1 w-32 shrink-0 text-xs text-on-surface-variant truncate"
            title={entry.domain}
          >
            {entry.domain}
          </div>
          <div className="px-2 py-1 w-16 shrink-0 text-xs font-semibold text-on-surface">
            {entry.method}
          </div>
          <div
            className={`px-2 py-1 w-12 shrink-0 text-xs ${STATUS_COLORS[statusClass(entry.status)]}`}
          >
            {entry.status || "—"}
          </div>
          <div className="flex-1 min-w-0 relative h-5 bg-surface-container-low/50 rounded">
            <div
              className="absolute top-0 bottom-0 flex"
              style={{ left: `${startOffset}%` }}
            >
              {segments.map((seg, i) => (
                <div
                  key={i}
                  className="h-full"
                  style={{ width: `${seg.width}%`, backgroundColor: seg.color }}
                  title={`${seg.label}: ${seg.value !== undefined ? formatDuration(seg.value) : "Not available"}`}
                />
              ))}
            </div>
          </div>
          <div className="px-2 py-1 w-20 shrink-0 text-xs text-on-surface-variant text-right">
            {formatDuration(entry.time)}
          </div>
        </div>
      );
    },
    [
      entries,
      selectedEntryIndex,
      onSelectEntry,
      minStart,
      totalSpan,
      zoom,
      TIMING_SEGMENTS,
    ],
  );

  if (entries.length === 0) {
    return (
      <div className="flex items-center justify-center h-full text-sm text-on-surface-variant">
        No requests to display.
      </div>
    );
  }

  return (
    <div ref={containerRef} className="flex flex-col h-full overflow-hidden">
      {/* Controls */}
      <div className="flex-none px-3 md:px-6 py-2 border-b border-outline-variant/20 bg-surface-bright flex items-center gap-2">
        <span className="text-xs text-on-surface-variant">Zoom:</span>
        <button
          onClick={() => setZoom((z) => Math.max(0.5, z - 0.5))}
          className="px-2 py-0.5 text-xs rounded border border-outline-variant/40 hover:bg-surface-container"
        >
          −
        </button>
        <span className="text-xs font-mono w-10">
          {(zoom * 100).toFixed(0)}%
        </span>
        <button
          onClick={() => setZoom((z) => Math.min(10, z + 0.5))}
          className="px-2 py-0.5 text-xs rounded border border-outline-variant/40 hover:bg-surface-container"
        >
          +
        </button>
        <button
          onClick={() => setZoom(1)}
          className="px-2 py-0.5 text-xs rounded border border-outline-variant/40 hover:bg-surface-container"
        >
          Fit
        </button>
        <div className="ml-auto flex items-center gap-2 flex-wrap">
          {TIMING_SEGMENTS.map((seg) => (
            <span
              key={seg.key}
              className="flex items-center gap-1 text-xs text-on-surface-variant"
            >
              <span
                className="w-2.5 h-2.5 rounded-sm"
                style={{ backgroundColor: seg.color }}
              />
              {seg.label}
            </span>
          ))}
        </div>
      </div>

      {/* Header */}
      <div className="flex-none flex items-center border-b border-outline-variant/30 bg-surface-container-low text-xs font-semibold overflow-x-auto custom-scrollbar">
        <div className="px-2 py-2 w-12 shrink-0">#</div>
        <div className="px-2 py-2 w-32 shrink-0">Domain</div>
        <div className="px-2 py-2 w-16 shrink-0">Method</div>
        <div className="px-2 py-2 w-12 shrink-0">Status</div>
        <div className="px-2 py-2 flex-1 min-w-0">Timeline</div>
        <div className="px-2 py-2 w-20 shrink-0 text-right">Duration</div>
      </div>

      <div className="flex-1 min-h-0 overflow-hidden">
        <List
          height={containerHeight}
          itemCount={entries.length}
          itemSize={28}
          width="100%"
          className="custom-scrollbar"
        >
          {Row}
        </List>
      </div>
    </div>
  );
}

/* ============================================================= *
 *  Privacy Scan Panel
 * ============================================================= */

function PrivacyScanPanel({
  findings,
  entries,
  sanitizationRule,
  sanitizationPreset,
  onApplyPreset,
  onToggleFinding,
  onGeneratePreview,
  sanitizedPreview,
  onExportSanitized,
  exportStatus,
  revealedValues,
  onToggleReveal,
}: {
  findings: PrivacyFinding[];
  entries: NormalizedEntry[];
  sanitizationRule: SanitizationRule;
  sanitizationPreset: SanitizationPreset;
  onApplyPreset: (p: SanitizationPreset) => void;
  onToggleFinding: (id: string) => void;
  onGeneratePreview: () => void;
  sanitizedPreview: HarFile | null;
  onExportSanitized: () => void;
  exportStatus: string;
  revealedValues: Set<string>;
  onToggleReveal: (id: string) => void;
}) {
  const [showPreview, setShowPreview] = useState(false);

  const highCount = findings.filter((f) => f.confidence === "high").length;
  const reviewCount = findings.filter((f) => f.confidence === "review").length;
  const selectedCount = sanitizationRule.selectedFindingIds.size;

  return (
    <div className="p-3 md:p-6 max-w-[1120px] mx-auto">
      {/* Warning */}
      <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-4 mb-4">
        <p className="text-xs text-on-surface-variant">
          <MdWarning className="inline text-yellow-400 mr-1" />
          Automated scanning may miss sensitive information or flag harmless
          values. Review the sanitized file before sharing it.
        </p>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-3 gap-3 mb-4">
        <div className="bg-surface-container border border-outline-variant/30 rounded-lg p-3 text-center">
          <div className="text-2xl font-bold text-on-surface">
            {findings.length}
          </div>
          <div className="text-xs text-on-surface-variant">Total findings</div>
        </div>
        <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-3 text-center">
          <div className="text-2xl font-bold text-red-400">{highCount}</div>
          <div className="text-xs text-on-surface-variant">High confidence</div>
        </div>
        <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-3 text-center">
          <div className="text-2xl font-bold text-blue-400">{reviewCount}</div>
          <div className="text-xs text-on-surface-variant">
            Review recommended
          </div>
        </div>
      </div>

      {/* Preset selector */}
      <div className="mb-4">
        <h3 className="text-sm font-semibold text-on-surface mb-2">
          Sanitization preset
        </h3>
        <div className="flex gap-2 flex-wrap">
          {(
            [
              { key: "recommended", label: "Safe to Share - Recommended" },
              { key: "maximum", label: "Maximum Privacy" },
              { key: "custom", label: "Custom" },
            ] as { key: SanitizationPreset; label: string }[]
          ).map((p) => (
            <button
              key={p.key}
              onClick={() => onApplyPreset(p.key)}
              className={`px-3 py-1.5 text-xs rounded-lg border transition-colors ${sanitizationPreset === p.key
                  ? "bg-primary text-on-primary border-primary"
                  : "bg-surface border-outline-variant/40 text-on-surface-variant hover:bg-surface-container"
                }`}
            >
              {p.label}
            </button>
          ))}
        </div>
        <p className="text-xs text-on-surface-variant mt-1">
          {selectedCount} findings selected for redaction.
        </p>
      </div>

      {/* Findings list */}
      <div className="space-y-2 mb-4">
        {findings.length === 0 ? (
          <div className="flex items-center gap-2 text-sm text-green-400 bg-green-500/10 border border-green-500/30 rounded-lg p-4">
            <MdCheckCircle /> No privacy findings detected. The scanner may
            still have missed sensitive values.
          </div>
        ) : (
          findings.map((f) => {
            const entry = entries[f.entryIndex];
            const isSelected = sanitizationRule.selectedFindingIds.has(f.id);
            const isRevealed = revealedValues.has(f.id);
            return (
              <div
                key={f.id}
                className="bg-surface-container border border-outline-variant/30 rounded-lg p-3"
              >
                <div className="flex items-start gap-2">
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={() => onToggleFinding(f.id)}
                    className="mt-1 w-4 h-4 shrink-0"
                    aria-label={`Select finding for redaction: ${f.category} in ${f.fieldName}`}
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className={`text-xs font-semibold ${CONFIDENCE_COLORS[f.confidence]}`}
                      >
                        {CONFIDENCE_LABELS[f.confidence]}
                      </span>
                      <span className="text-xs text-on-surface-variant">·</span>
                      <span className="text-xs text-on-surface-variant">
                        {f.category}
                      </span>
                      <span className="text-xs text-on-surface-variant">·</span>
                      <span className="text-xs text-on-surface-variant">
                        Entry {f.entryIndex + 1}
                      </span>
                      {entry && (
                        <span className="text-xs text-on-surface-variant truncate">
                          · {entry.method} {entry.domain}
                        </span>
                      )}
                    </div>
                    <div className="text-sm font-mono text-on-surface mt-1">
                      <span className="text-on-surface-variant">
                        {f.location}:
                      </span>{" "}
                      {f.fieldName}
                    </div>
                    <div className="text-xs text-on-surface-variant mt-1 flex items-center gap-2">
                      <span className="font-mono">
                        {isRevealed ? f.originalValue : f.maskedValue}
                      </span>
                      <button
                        onClick={() => onToggleReveal(f.id)}
                        className="text-xs text-primary hover:underline flex items-center gap-0.5"
                        aria-label={
                          isRevealed
                            ? "Hide original value"
                            : "Reveal original value"
                        }
                      >
                        {isRevealed ? <MdVisibilityOff /> : <MdVisibility />}
                        {isRevealed ? "Hide" : "Reveal"}
                      </button>
                      {isRevealed && (
                        <span className="text-xs text-yellow-400">
                          ⚠ Revealed - do not share this value
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Preview & Export */}
      <div className="border-t border-outline-variant/30 pt-4">
        <div className="flex gap-2 flex-wrap mb-2">
          <button
            onClick={() => {
              onGeneratePreview();
              setShowPreview(true);
            }}
            className="px-3 py-1.5 text-xs rounded-lg bg-surface border border-outline-variant/40 hover:bg-surface-container"
          >
            Generate sanitized preview
          </button>
          <button
            onClick={onExportSanitized}
            disabled={!sanitizedPreview}
            className="px-3 py-1.5 text-xs rounded-lg bg-primary text-on-primary disabled:opacity-50 flex items-center gap-1"
          >
            <MdDownload /> Export sanitized HAR
          </button>
        </div>
        {exportStatus && (
          <p className="text-xs text-on-surface-variant">{exportStatus}</p>
        )}
        {sanitizedPreview && showPreview && (
          <div className="mt-2 bg-surface-container border border-outline-variant/30 rounded-lg p-3">
            <div className="text-xs font-semibold text-on-surface mb-1">
              Sanitization preview
            </div>
            <p className="text-xs text-on-surface-variant">
              {selectedCount} findings will be redacted using the &ldquo;
              {sanitizationRule.strategy}&rdquo; strategy.
              {sanitizationRule.removeAllRequestBodies &&
                " All request bodies will be removed."}
              {sanitizationRule.removeAllResponseBodies &&
                " All response bodies will be removed."}
              {sanitizationRule.removeAllCookies &&
                " All cookies will be removed."}
              {sanitizationRule.removeServerIPs &&
                " Server IP addresses will be removed."}
            </p>
          </div>
        )}
        <p className="text-xs text-yellow-400 mt-2">
          ⚠ Review the sanitized HAR before sharing. Automated redaction cannot
          guarantee that every sensitive value was found.
        </p>
      </div>
    </div>
  );
}

/* ============================================================= *
 *  Metadata Panel
 * ============================================================= */

function MetadataPanel({ har }: { har: HarFile }) {
  const [search, setSearch] = useState("");
  const jsonText = useMemo(() => {
    const meta = {
      version: har.log.version,
      creator: har.log.creator,
      browser: har.log.browser,
      pages: har.log.pages,
      comment: har.log.comment,
    };
    return JSON.stringify(meta, null, 2);
  }, [har]);

  const filteredLines = search
    ? jsonText
      .split("\n")
      .filter((l) => l.toLowerCase().includes(search.toLowerCase()))
    : jsonText.split("\n");

  return (
    <div className="p-3 md:p-6 max-w-[1120px] mx-auto">
      <h2 className="text-xl font-bold text-on-surface mb-4">HAR Metadata</h2>
      <input
        type="text"
        placeholder="Search metadata..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="w-full mb-3 px-3 py-1.5 text-sm bg-surface border border-outline-variant/40 rounded-lg"
      />
      <pre className="bg-surface-container border border-outline-variant/30 rounded-lg p-3 text-xs font-mono overflow-auto custom-scrollbar max-h-[60vh]">
        {filteredLines.map((line, i) => (
          <div key={i} className="hover:bg-surface-container-high px-1 w-max min-w-full">
            <span className="text-on-surface-variant select-none mr-3">
              {i + 1}
            </span>
            <span className="text-on-surface">{line}</span>
          </div>
        ))}
      </pre>
    </div>
  );
}

/* ============================================================= *
 *  Raw HAR View
 * ============================================================= */

function RawHarView({
  har,
  sanitizedPreview,
}: {
  har: HarFile;
  sanitizedPreview: HarFile | null;
}) {
  const [showSanitized, setShowSanitized] = useState(false);
  const [search, setSearch] = useState("");
  const [revealed, setRevealed] = useState(false);

  const source = showSanitized && sanitizedPreview ? sanitizedPreview : har;
  const jsonText = useMemo(() => {
    if (!revealed) {
      // Mask sensitive values in raw view
      return JSON.stringify(
        source,
        (key, value) => {
          if (typeof value === "string" && value.length > 12) {
            const lower = key.toLowerCase();
            if (
              [
                "authorization",
                "cookie",
                "set-cookie",
                "password",
                "token",
                "secret",
                "api_key",
                "apikey",
              ].some((s) => lower.includes(s))
            ) {
              return maskValue(value);
            }
          }
          return value;
        },
        2,
      );
    }
    return JSON.stringify(source, null, 2);
  }, [source, revealed]);

  const filteredLines = search
    ? jsonText
      .split("\n")
      .filter((l) => l.toLowerCase().includes(search.toLowerCase()))
    : jsonText.split("\n");

  const truncated = jsonText.length > HAR_LIMITS.maxRawViewSize;
  const displayText = truncated ? filteredLines.slice(0, 5000) : filteredLines;

  return (
    <div className="p-3 md:p-6 max-w-[1120px] mx-auto">
      <div className="flex items-center gap-2 mb-3 flex-wrap">
        <h2 className="text-xl font-bold text-on-surface">Raw HAR</h2>
        {sanitizedPreview && (
          <button
            onClick={() => setShowSanitized((v) => !v)}
            className="px-2 py-1 text-xs rounded border border-outline-variant/40 hover:bg-surface-container"
          >
            {showSanitized ? "Show original" : "Show sanitized"}
          </button>
        )}
        <button
          onClick={() => setRevealed((v) => !v)}
          className="px-2 py-1 text-xs rounded border border-outline-variant/40 hover:bg-surface-container flex items-center gap-1"
        >
          {revealed ? <MdVisibilityOff /> : <MdVisibility />}
          {revealed ? "Mask values" : "Reveal values"}
        </button>
        {revealed && (
          <span className="text-xs text-yellow-400">
            ⚠ Full values are visible - do not share
          </span>
        )}
      </div>
      <input
        type="text"
        placeholder="Search raw JSON..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="w-full mb-3 px-3 py-1.5 text-sm bg-surface border border-outline-variant/40 rounded-lg"
      />
      {truncated && (
        <div className="text-xs text-yellow-400 mb-2">
          ⚠ Output truncated for performance. Use export to get the full file.
        </div>
      )}
      <pre className="bg-surface-container border border-outline-variant/30 rounded-lg p-3 text-xs font-mono overflow-auto custom-scrollbar max-h-[60vh]">
        {displayText.map((line, i) => (
          <div key={i} className="hover:bg-surface-container-high px-1 w-max min-w-full">
            <span className="text-on-surface-variant select-none mr-3">
              {i + 1}
            </span>
            <span className="text-on-surface">{line}</span>
          </div>
        ))}
      </pre>
    </div>
  );
}

/* ============================================================= *
 *  Request Details Drawer
 * ============================================================= */

function RequestDetailsDrawer({
  entry,
  findings,
  detailTab,
  setDetailTab,
  onClose,
  onPrev,
  onNext,
  hasPrev,
  hasNext,
  revealedValues,
  onToggleReveal,
  onCopyValue,
  sanitizationRule,
  onToggleFinding,
}: {
  entry: NormalizedEntry;
  findings: PrivacyFinding[];
  detailTab: DetailTab;
  setDetailTab: (t: DetailTab) => void;
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
  hasPrev: boolean;
  hasNext: boolean;
  revealedValues: Set<string>;
  onToggleReveal: (id: string) => void;
  onCopyValue: (value: string, label: string) => void;
  sanitizationRule: SanitizationRule;
  onToggleFinding: (id: string) => void;
}) {
  const detailTabs: { key: DetailTab; label: string }[] = [
    { key: "summary", label: "Summary" },
    { key: "headers", label: "Headers" },
    { key: "query", label: "Query" },
    { key: "cookies", label: "Cookies" },
    { key: "requestBody", label: "Request Body" },
    { key: "response", label: "Response" },
    { key: "timing", label: "Timing" },
    { key: "cache", label: "Cache" },
    { key: "privacy", label: "Privacy" },
    { key: "raw", label: "Raw Entry" },
  ];

  return (
    <div
      className="absolute inset-0 z-40 flex justify-end"
      role="dialog"
      aria-label="Request details"
    >
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative w-full md:w-[640px] lg:w-[720px] bg-surface border-l border-outline-variant/30 flex flex-col h-full shadow-2xl">
        {/* Header */}
        <div className="flex-none px-3 md:px-4 py-2 border-b border-outline-variant/30 bg-surface-bright flex items-center gap-2">
          <button
            onClick={onPrev}
            disabled={!hasPrev}
            className="p-2 -ml-1 rounded hover:bg-surface-container disabled:opacity-30 shrink-0"
            aria-label="Previous request"
          >
            <MdChevronLeft className="text-xl" />
          </button>
          <button
            onClick={onNext}
            disabled={!hasNext}
            className="p-2 rounded hover:bg-surface-container disabled:opacity-30 shrink-0"
            aria-label="Next request"
          >
            <MdChevronRight className="text-xl" />
          </button>
          <span className="text-sm font-semibold text-on-surface truncate flex-1 min-w-0">
            {entry.method} {entry.domain}
            {entry.path}
          </span>
          <button
            onClick={onClose}
            className="p-2 -mr-1 rounded hover:bg-surface-container shrink-0 text-on-surface-variant hover:text-on-surface"
            aria-label="Close details"
          >
            <MdClose className="text-xl" />
          </button>
        </div>

        {/* Detail tabs */}
        <div className="flex-none border-b border-outline-variant/30 bg-surface-bright overflow-x-auto custom-scrollbar">
          <div className="flex gap-1 px-2 min-w-max">
            {detailTabs.map((t) => (
              <button
                key={t.key}
                onClick={() => setDetailTab(t.key)}
                className={`px-2 py-1.5 text-xs font-medium border-b-2 transition-colors whitespace-nowrap ${detailTab === t.key
                    ? "border-primary text-primary"
                    : "border-transparent text-on-surface-variant hover:text-on-surface"
                  }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar p-3 md:p-4">
          {detailTab === "summary" && (
            <SummaryTab
              entry={entry}
              findings={findings}
              onCopyValue={onCopyValue}
            />
          )}
          {detailTab === "headers" && (
            <HeadersTab
              entry={entry}
              findings={findings}
              revealedValues={revealedValues}
              onToggleReveal={onToggleReveal}
              onCopyValue={onCopyValue}
              sanitizationRule={sanitizationRule}
              onToggleFinding={onToggleFinding}
            />
          )}
          {detailTab === "query" && (
            <QueryTab
              entry={entry}
              findings={findings}
              revealedValues={revealedValues}
              onToggleReveal={onToggleReveal}
              onCopyValue={onCopyValue}
              sanitizationRule={sanitizationRule}
              onToggleFinding={onToggleFinding}
            />
          )}
          {detailTab === "cookies" && (
            <CookiesTab
              entry={entry}
              findings={findings}
              revealedValues={revealedValues}
              onToggleReveal={onToggleReveal}
              onCopyValue={onCopyValue}
            />
          )}
          {detailTab === "requestBody" && (
            <RequestBodyTab entry={entry} onCopyValue={onCopyValue} />
          )}
          {detailTab === "response" && (
            <ResponseTab entry={entry} onCopyValue={onCopyValue} />
          )}
          {detailTab === "timing" && <TimingTab entry={entry} />}
          {detailTab === "cache" && <CacheTab entry={entry} />}
          {detailTab === "privacy" && (
            <PrivacyTab
              findings={findings}
              revealedValues={revealedValues}
              onToggleReveal={onToggleReveal}
              sanitizationRule={sanitizationRule}
              onToggleFinding={onToggleFinding}
            />
          )}
          {detailTab === "raw" && <RawEntryTab entry={entry} />}
        </div>
      </div>
    </div>
  );
}

/* ----- Detail tabs ----- */

function SummaryTab({
  entry,
  findings,
  onCopyValue,
}: {
  entry: NormalizedEntry;
  findings: PrivacyFinding[];
  onCopyValue: (v: string, l: string) => void;
}) {
  const rows: { label: string; value: string; copyKey?: string }[] = [
    { label: "Full URL", value: entry.url, copyKey: "URL" },
    { label: "Method", value: entry.method },
    { label: "Status", value: `${entry.status} ${entry.statusText}`.trim() },
    { label: "HTTP version", value: entry.httpVersion || "Not available" },
    { label: "Start time", value: entry.startedDateTime || "Not available" },
    { label: "Duration", value: formatDuration(entry.time) },
    { label: "Domain", value: entry.domain },
    { label: "Path", value: entry.path },
    { label: "Query parameters", value: String(entry.queryCount) },
    { label: "Request headers", value: String(entry.requestHeaderCount) },
    { label: "Response headers", value: String(entry.responseHeaderCount) },
    {
      label: "Request body size",
      value:
        entry.requestBodySize >= 0
          ? formatBytes(entry.requestBodySize)
          : "Not available",
    },
    {
      label: "Response body size",
      value:
        entry.responseBodySize >= 0
          ? formatBytes(entry.responseBodySize)
          : "Not available",
    },
    { label: "MIME type", value: entry.mimeType || "Not available" },
    { label: "Redirect URL", value: entry.redirectURL || "None" },
    { label: "Server IP", value: entry.serverIPAddress || "Not available" },
    { label: "Connection ID", value: entry.connection || "Not available" },
    { label: "Cache state", value: entry.cacheState },
    { label: "Privacy findings", value: String(findings.length) },
  ];

  return (
    <div className="space-y-1">
      {rows.map((r, i) => (
        <div
          key={i}
          className="flex items-start gap-2 text-xs border-b border-outline-variant/10 py-1.5"
        >
          <span className="text-on-surface-variant w-32 shrink-0">
            {r.label}
          </span>
          <span className="text-on-surface flex-1 break-all font-mono">
            {r.value}
          </span>
          {r.copyKey && (
            <button
              onClick={() => onCopyValue(r.value, r.copyKey!)}
              className="text-on-surface-variant hover:text-primary shrink-0"
              aria-label={`Copy ${r.copyKey}`}
            >
              <MdContentCopy />
            </button>
          )}
        </div>
      ))}
    </div>
  );
}

function HeadersTab({
  entry,
  findings,
  revealedValues,
  onToggleReveal,
  onCopyValue,
  sanitizationRule,
  onToggleFinding,
}: {
  entry: NormalizedEntry;
  findings: PrivacyFinding[];
  revealedValues: Set<string>;
  onToggleReveal: (id: string) => void;
  onCopyValue: (v: string, l: string) => void;
  sanitizationRule: SanitizationRule;
  onToggleFinding: (id: string) => void;
}) {
  const req = entry.raw.request ?? {};
  const res = entry.raw.response ?? {};
  const reqHeaders = (req.headers ?? []) as { name: string; value: string }[];
  const resHeaders = (res.headers ?? []) as { name: string; value: string }[];
  const entryFindings = findings.filter(
    (f) => f.location === "request-header" || f.location === "response-header",
  );

  const renderHeader = (
    h: { name: string; value: string },
    location: string,
    idx: number,
  ) => {
    const finding = entryFindings.find(
      (f) => f.fieldName === h.name && f.location === location,
    );
    const isRevealed = finding && revealedValues.has(finding.id);
    const isSensitive = !!finding;
    const displayValue =
      isSensitive && !isRevealed ? maskValue(h.value) : h.value;

    return (
      <div
        key={`${location}-${idx}`}
        className="flex items-start gap-2 text-xs border-b border-outline-variant/10 py-1.5"
      >
        {finding && (
          <input
            type="checkbox"
            checked={sanitizationRule.selectedFindingIds.has(finding.id)}
            onChange={() => onToggleFinding(finding.id)}
            className="mt-0.5 w-3.5 h-3.5 shrink-0"
            aria-label={`Select ${h.name} for redaction`}
          />
        )}
        <span
          className="text-on-surface font-mono w-40 shrink-0 truncate"
          title={h.name}
        >
          {h.name}
        </span>
        <span
          className={`flex-1 break-all font-mono ${isSensitive ? "text-yellow-400" : "text-on-surface-variant"}`}
        >
          {escapeHtml(displayValue)}
        </span>
        {isSensitive && (
          <button
            onClick={() => onToggleReveal(finding!.id)}
            className="text-on-surface-variant hover:text-primary shrink-0"
            aria-label={isRevealed ? "Hide value" : "Reveal value"}
          >
            {isRevealed ? <MdVisibilityOff /> : <MdVisibility />}
          </button>
        )}
        <button
          onClick={() => onCopyValue(h.value, h.name)}
          className="text-on-surface-variant hover:text-primary shrink-0"
          aria-label={`Copy ${h.name}`}
        >
          <MdContentCopy />
        </button>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      <div>
        <div className="text-xs font-semibold text-on-surface mb-1">
          Request headers ({reqHeaders.length})
        </div>
        {reqHeaders.map((h, i) => renderHeader(h, "request-header", i))}
      </div>
      <div>
        <div className="text-xs font-semibold text-on-surface mb-1">
          Response headers ({resHeaders.length})
        </div>
        {resHeaders.map((h, i) => renderHeader(h, "response-header", i))}
      </div>
    </div>
  );
}

function QueryTab({
  entry,
  findings,
  revealedValues,
  onToggleReveal,
  onCopyValue,
  sanitizationRule,
  onToggleFinding,
}: {
  entry: NormalizedEntry;
  findings: PrivacyFinding[];
  revealedValues: Set<string>;
  onToggleReveal: (id: string) => void;
  onCopyValue: (v: string, l: string) => void;
  sanitizationRule: SanitizationRule;
  onToggleFinding: (id: string) => void;
}) {
  const params = (entry.raw.request?.queryString ?? []) as {
    name: string;
    value: string;
  }[];
  const entryFindings = findings.filter((f) => f.location === "query-param");

  if (params.length === 0)
    return (
      <p className="text-xs text-on-surface-variant">No query parameters.</p>
    );

  return (
    <div className="space-y-1">
      {params.map((p, i) => {
        const finding = entryFindings.find((f) => f.fieldName === p.name);
        const isRevealed = finding && revealedValues.has(finding.id);
        const isSensitive = !!finding;
        const displayValue =
          isSensitive && !isRevealed ? maskValue(p.value) : p.value;
        return (
          <div
            key={i}
            className="flex items-start gap-2 text-xs border-b border-outline-variant/10 py-1.5"
          >
            {finding && (
              <input
                type="checkbox"
                checked={sanitizationRule.selectedFindingIds.has(finding.id)}
                onChange={() => onToggleFinding(finding.id)}
                className="mt-0.5 w-3.5 h-3.5 shrink-0"
              />
            )}
            <span
              className="text-on-surface font-mono w-32 shrink-0 truncate"
              title={p.name}
            >
              {p.name}
            </span>
            <span
              className={`flex-1 break-all font-mono ${isSensitive ? "text-yellow-400" : "text-on-surface-variant"}`}
            >
              {escapeHtml(displayValue)}
            </span>
            {isSensitive && (
              <button
                onClick={() => onToggleReveal(finding!.id)}
                className="text-on-surface-variant hover:text-primary shrink-0"
              >
                {isRevealed ? <MdVisibilityOff /> : <MdVisibility />}
              </button>
            )}
            <button
              onClick={() => onCopyValue(p.value, p.name)}
              className="text-on-surface-variant hover:text-primary shrink-0"
            >
              <MdContentCopy />
            </button>
          </div>
        );
      })}
    </div>
  );
}

function CookiesTab({
  entry,
  findings,
  revealedValues,
  onToggleReveal,
  onCopyValue,
}: {
  entry: NormalizedEntry;
  findings: PrivacyFinding[];
  revealedValues: Set<string>;
  onToggleReveal: (id: string) => void;
  onCopyValue: (v: string, l: string) => void;
}) {
  const reqCookies = (entry.raw.request?.cookies ?? []) as {
    name: string;
    value: string;
    domain?: string;
    path?: string;
    expires?: string;
    httpOnly?: boolean;
    secure?: boolean;
    sameSite?: string;
  }[];
  const resCookies = (entry.raw.response?.cookies ?? []) as {
    name: string;
    value: string;
    domain?: string;
    path?: string;
    expires?: string;
    httpOnly?: boolean;
    secure?: boolean;
    sameSite?: string;
  }[];
  const entryFindings = findings.filter(
    (f) => f.location === "request-cookie" || f.location === "response-cookie",
  );

  const renderCookie = (
    c: (typeof reqCookies)[0],
    location: string,
    idx: number,
  ) => {
    const finding = entryFindings.find(
      (f) => f.fieldName === c.name && f.location === location,
    );
    const isRevealed = finding && revealedValues.has(finding.id);
    const displayValue = finding && !isRevealed ? maskValue(c.value) : c.value;
    return (
      <div
        key={`${location}-${idx}`}
        className="text-xs border-b border-outline-variant/10 py-2"
      >
        <div className="flex items-center gap-2">
          <span className="font-mono font-semibold text-on-surface">
            {c.name}
          </span>
          {finding && <MdShield className="text-red-400" />}
        </div>
        <div className="text-on-surface-variant font-mono mt-0.5 break-all">
          {escapeHtml(displayValue)}
        </div>
        <div className="text-on-surface-variant mt-0.5 text-[10px]">
          {c.domain && <span>Domain: {c.domain} </span>}
          {c.path && <span>Path: {c.path} </span>}
          {c.expires && <span>Expires: {c.expires} </span>}
          {c.httpOnly && <span>HttpOnly </span>}
          {c.secure && <span>Secure </span>}
          {c.sameSite && <span>SameSite: {c.sameSite} </span>}
        </div>
        <div className="flex gap-2 mt-1">
          {finding && (
            <button
              onClick={() => onToggleReveal(finding.id)}
              className="text-[10px] text-primary hover:underline flex items-center gap-0.5"
            >
              {isRevealed ? <MdVisibilityOff /> : <MdVisibility />}
              {isRevealed ? "Hide" : "Reveal"}
            </button>
          )}
          <button
            onClick={() => onCopyValue(c.value, c.name)}
            className="text-[10px] text-on-surface-variant hover:text-primary flex items-center gap-0.5"
          >
            <MdContentCopy /> Copy
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      <div>
        <div className="text-xs font-semibold text-on-surface mb-1">
          Request cookies ({reqCookies.length})
        </div>
        {reqCookies.length === 0 ? (
          <p className="text-xs text-on-surface-variant">None</p>
        ) : (
          reqCookies.map((c, i) => renderCookie(c, "request-cookie", i))
        )}
      </div>
      <div>
        <div className="text-xs font-semibold text-on-surface mb-1">
          Response cookies ({resCookies.length})
        </div>
        {resCookies.length === 0 ? (
          <p className="text-xs text-on-surface-variant">None</p>
        ) : (
          resCookies.map((c, i) => renderCookie(c, "response-cookie", i))
        )}
      </div>
    </div>
  );
}

function RequestBodyTab({
  entry,
  onCopyValue,
}: {
  entry: NormalizedEntry;
  onCopyValue: (v: string, l: string) => void;
}) {
  const postData = entry.raw.request?.postData;
  if (!postData || (!postData.text && !postData.params?.length)) {
    return <p className="text-xs text-on-surface-variant">No request body.</p>;
  }

  let displayText = "";
  let isJson = false;
  if (postData.text) {
    try {
      const parsed = JSON.parse(postData.text);
      displayText = JSON.stringify(parsed, null, 2);
      isJson = true;
    } catch {
      displayText = postData.text;
    }
  }

  return (
    <div className="space-y-2">
      {postData.mimeType && (
        <p className="text-xs text-on-surface-variant">
          MIME type: {postData.mimeType}
        </p>
      )}
      {postData.params && postData.params.length > 0 && (
        <div>
          <div className="text-xs font-semibold text-on-surface mb-1">
            Form parameters ({postData.params.length})
          </div>
          {postData.params.map((p, i) => (
            <div
              key={i}
              className="text-xs border-b border-outline-variant/10 py-1.5 flex items-start gap-2"
            >
              <span className="font-mono text-on-surface w-32 shrink-0 truncate">
                {p.name}
              </span>
              <span className="font-mono text-on-surface-variant flex-1 break-all">
                {escapeHtml(String(p.value ?? ""))}
              </span>
            </div>
          ))}
        </div>
      )}
      {displayText && (
        <div>
          <div className="flex items-center gap-2 mb-1">
            <div className="text-xs font-semibold text-on-surface">
              {isJson ? "Formatted JSON" : "Raw text"}
            </div>
            <button
              onClick={() => onCopyValue(displayText, "request body")}
              className="text-xs text-on-surface-variant hover:text-primary flex items-center gap-0.5"
            >
              <MdContentCopy /> Copy
            </button>
          </div>
          <pre className="bg-surface-container border border-outline-variant/30 rounded p-2 text-xs font-mono overflow- custom-scrollbar max-h-[40vh]">
            {escapeHtml(
              displayText.slice(0, HAR_LIMITS.maxDisplayedRequestBody),
            )}
            {displayText.length > HAR_LIMITS.maxDisplayedRequestBody && (
              <span className="text-yellow-400">{"\n… (truncated)"}</span>
            )}
          </pre>
        </div>
      )}
    </div>
  );
}

function ResponseTab({
  entry,
  onCopyValue,
}: {
  entry: NormalizedEntry;
  onCopyValue: (v: string, l: string) => void;
}) {
  const content = entry.raw.response?.content;
  if (!content || !content.text) {
    return <p className="text-xs text-on-surface-variant">No response body.</p>;
  }

  const mimeType = content.mimeType ?? "";
  const isJson = /json/i.test(mimeType);
  const isHtml = /html/i.test(mimeType);
  const isJs = /javascript|ecmascript/i.test(mimeType);
  const isCss = /css/i.test(mimeType);
  const isXml = /xml/i.test(mimeType);
  const isBase64Image =
    content.encoding === "base64" && /^image\//i.test(mimeType);

  let displayText = content.text;
  if (isJson) {
    try {
      displayText = JSON.stringify(JSON.parse(content.text), null, 2);
    } catch {
      // keep raw
    }
  }

  const truncated = displayText.length > HAR_LIMITS.maxDisplayedResponseBody;
  const shown = truncated
    ? displayText.slice(0, HAR_LIMITS.maxDisplayedResponseBody)
    : displayText;

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2 flex-wrap">
        <p className="text-xs text-on-surface-variant">
          MIME type: {mimeType || "Not available"}
        </p>
        <p className="text-xs text-on-surface-variant">
          Size: {formatBytes(content.size ?? 0)}
        </p>
        <button
          onClick={() => onCopyValue(displayText, "response body")}
          className="text-xs text-on-surface-variant hover:text-primary flex items-center gap-0.5"
        >
          <MdContentCopy /> Copy
        </button>
      </div>
      {(isHtml || isJs || isCss || isXml) && (
        <div className="text-xs text-yellow-400 bg-yellow-500/10 border border-yellow-500/30 rounded p-2">
          ⚠ Content is displayed as source code only. It is not executed or
          rendered.
        </div>
      )}
      {isBase64Image && (
        <div className="text-xs text-on-surface-variant bg-surface-container border border-outline-variant/30 rounded p-2">
          Base64-encoded image ({mimeType}). Not rendered for safety.
        </div>
      )}
      <pre className="bg-surface-container border border-outline-variant/30 rounded p-2 text-xs font-mono overflow- custom-scrollbar max-h-[40vh]">
        {escapeHtml(shown)}
        {truncated && (
          <span className="text-yellow-400">{"\n… (truncated)"}</span>
        )}
      </pre>
    </div>
  );
}

function TimingTab({ entry }: { entry: NormalizedEntry }) {
  const segments: { label: string; value?: number }[] = [
    { label: "Blocked", value: entry.timings.blocked },
    { label: "DNS", value: entry.timings.dns },
    { label: "Connect", value: entry.timings.connect },
    { label: "SSL", value: entry.timings.ssl },
    { label: "Send", value: entry.timings.send },
    { label: "Wait", value: entry.timings.wait },
    { label: "Receive", value: entry.timings.receive },
  ];
  const total = entry.time;
  const maxSeg = Math.max(1, ...segments.map((s) => s.value ?? 0));

  return (
    <div className="space-y-3">
      <div className="text-xs">
        <span className="text-on-surface-variant">Total duration: </span>
        <span className="font-semibold text-on-surface">
          {formatDuration(total)}
        </span>
      </div>
      {segments.map((s, i) => (
        <div key={i}>
          <div className="flex items-center justify-between text-xs mb-0.5">
            <span className="text-on-surface-variant">{s.label}</span>
            <span className="text-on-surface font-mono">
              {s.value !== undefined && s.value >= 0
                ? formatDuration(s.value)
                : "Not available"}
            </span>
          </div>
          {s.value !== undefined && s.value >= 0 && (
            <div className="h-2 bg-surface-container rounded overflow-hidden">
              <div
                className="h-full bg-primary"
                style={{ width: `${(s.value / maxSeg) * 100}%` }}
              />
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

function CacheTab({ entry }: { entry: NormalizedEntry }) {
  const cache = entry.raw.cache;
  if (!cache || Object.keys(cache).length === 0) {
    return (
      <p className="text-xs text-on-surface-variant">
        No cache information available.
      </p>
    );
  }
  return (
    <pre className="bg-surface-container border border-outline-variant/30 rounded p-2 text-xs font-mono overflow- custom-scrollbar">
      {escapeHtml(JSON.stringify(cache, null, 2))}
    </pre>
  );
}

function PrivacyTab({
  findings,
  revealedValues,
  onToggleReveal,
  sanitizationRule,
  onToggleFinding,
}: {
  findings: PrivacyFinding[];
  revealedValues: Set<string>;
  onToggleReveal: (id: string) => void;
  sanitizationRule: SanitizationRule;
  onToggleFinding: (id: string) => void;
}) {
  if (findings.length === 0) {
    return (
      <p className="text-xs text-green-400 flex items-center gap-1">
        <MdCheckCircle /> No privacy findings for this request.
      </p>
    );
  }
  return (
    <div className="space-y-2">
      {findings.map((f) => {
        const isRevealed = revealedValues.has(f.id);
        const isSelected = sanitizationRule.selectedFindingIds.has(f.id);
        return (
          <div
            key={f.id}
            className="bg-surface-container border border-outline-variant/30 rounded p-2"
          >
            <div className="flex items-start gap-2">
              <input
                type="checkbox"
                checked={isSelected}
                onChange={() => onToggleFinding(f.id)}
                className="mt-0.5 w-3.5 h-3.5 shrink-0"
              />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span
                    className={`text-xs font-semibold ${CONFIDENCE_COLORS[f.confidence]}`}
                  >
                    {CONFIDENCE_LABELS[f.confidence]}
                  </span>
                  <span className="text-xs text-on-surface-variant">
                    {f.category}
                  </span>
                </div>
                <div className="text-xs font-mono text-on-surface mt-0.5">
                  {f.location}: {f.fieldName}
                </div>
                <div className="text-xs text-on-surface-variant mt-0.5 flex items-center gap-2">
                  <span className="font-mono">
                    {isRevealed ? f.originalValue : f.maskedValue}
                  </span>
                  <button
                    onClick={() => onToggleReveal(f.id)}
                    className="text-xs text-primary hover:underline flex items-center gap-0.5"
                  >
                    {isRevealed ? <MdVisibilityOff /> : <MdVisibility />}
                    {isRevealed ? "Hide" : "Reveal"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function RawEntryTab({ entry }: { entry: NormalizedEntry }) {
  const jsonText = useMemo(() => JSON.stringify(entry.raw, null, 2), [entry]);
  const lines = jsonText.split("\n");
  return (
    <pre className="bg-surface-container border border-outline-variant/30 rounded p-2 text-xs font-mono overflow- custom-scrollbar max-h-[60vh]">
      {lines.slice(0, 2000).map((line, i) => (
        <div key={i} className="hover:bg-surface-container-high px-1">
          <span className="text-on-surface-variant select-none mr-3">
            {i + 1}
          </span>
          <span className="text-on-surface">{escapeHtml(line)}</span>
        </div>
      ))}
      {lines.length > 2000 && (
        <div className="text-yellow-400 px-1">… (truncated)</div>
      )}
    </pre>
  );
}
