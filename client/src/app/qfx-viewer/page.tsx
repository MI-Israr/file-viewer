import FinancialViewerClient from "@/components/viewers/FinancialViewerClient";
import { StepItem, FaqItem } from "@/components/shared/ViewerPageLayout";
import QuickFacts from "@/components/shared/QuickFacts";
import FeaturesList from "@/components/shared/FeaturesList";
import ProgramsList from "@/components/shared/ProgramsList";
import SecurityNote from "@/components/shared/SecurityNote";

import { MdAccountBalance, MdSearch, MdShield } from "react-icons/md";

export const metadata = {
  title: {
    absolute:
      "Free QFX Viewer – Open Quicken Web Connect Files | FileViewerHub",
  },
  description:
    "Open QFX files online. Inspect Quicken Web Connect accounts and transactions privately without importing the file into Quicken.",
  alternates: {
    canonical: "https://fileviewerhub.com/qfx-viewer",
  },
  openGraph: {
    title: "Free QFX Viewer – Open Quicken Web Connect Files | FileViewerHub",
    description:
      "Open QFX files online. Inspect Quicken Web Connect accounts and transactions privately without importing the file into Quicken.",
    url: "https://fileviewerhub.com/qfx-viewer",
    siteName: "FileViewerHub",
    type: "website",
    images: [
      {
        url: "https://fileviewerhub.com/default-social-preview-dark.webp",
        width: 1200,
        height: 630,
        alt: "Online QFX viewer displaying Quicken Web Connect transactions in the browser",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Free QFX Viewer – Open Quicken Web Connect Files | FileViewerHub",
    description:
      "Open QFX files online. Inspect Quicken Web Connect accounts and transactions privately without importing the file into Quicken.",
    images: ["https://fileviewerhub.com/default-social-preview-dark.webp"],
  },
};

const steps: StepItem[] = [
  {
    num: 1,
    title: "Drop your QFX file",
    body: "Drag and drop a .qfx file into the upload area, or choose a file from your device. Your file is processed locally in your browser.",
    icon: (
      <svg
        width="26"
        height="26"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
        <polyline points="17 8 12 3 7 8" />
        <line x1="12" y1="3" x2="12" y2="15" />
      </svg>
    ),
  },
  {
    num: 2,
    title: "Inspect accounts and transactions",
    body: "Review banking, credit-card and investment account details, statement periods, balances and a searchable transaction table - all without installing Quicken.",
    icon: (
      <svg
        width="26"
        height="26"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <polyline points="4 17 10 11 4 5" />
        <line x1="12" y1="19" x2="20" y2="19" />
      </svg>
    ),
  },
  {
    num: 3,
    title: "Export or move on",
    body: "Filter transactions and export selected records as CSV, JSON or JSONL with privacy options. Your financial data never leaves your browser.",
    icon: (
      <svg
        width="26"
        height="26"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
        <polyline points="7 10 12 15 17 10" />
        <line x1="12" y1="15" x2="12" y2="3" />
      </svg>
    ),
  },
];

const faqs: FaqItem[] = [
  {
    question: "What is a QFX file?",
    answer:
      "A QFX file is a Quicken Web Connect financial transaction file. It contains bank, credit-card or investment account information and transaction data in an OFX-family structure with Quicken application-specific fields. It is used to import downloaded transactions into Quicken.",
  },
  {
    question: "How can I open a QFX file without Quicken?",
    answer:
      "Upload your .qfx file to FileViewerHub's QFX Viewer. The file is parsed entirely in your browser - no Quicken installation is required. You can inspect account details, statement periods, balances and transactions, then export selected records as CSV or JSON.",
  },
  {
    question: "Does FileViewerHub upload my QFX file?",
    answer:
      "No. All parsing happens locally inside your browser using a Web Worker. Your QFX file, account numbers, transactions, payees and memos are never sent to a server.",
  },
  {
    question: "Can the viewer show investment transactions?",
    answer:
      "Yes, where implemented. The viewer supports investment statements (INVSTMTMSGSRSV1) including buy, sell, reinvest, income and dividend actions. Security lists and position data are also displayed where the file provides them.",
  },
  {
    question: "Can it display account balances?",
    answer:
      "Yes. The viewer displays ledger balances and available balances where the file provides them, along with the balance date. These are values supplied by the file, not calculated by FileViewerHub.",
  },
  {
    question: "Why are account identifiers hidden?",
    answer:
      "Account numbers are masked by default (for example, •••• 4821) to protect sensitive financial identifiers. You can reveal a full account ID by clicking the reveal button next to a specific account. Reveal state is session-only and is not stored.",
  },
  {
    question: "Can I convert QFX transactions to CSV?",
    answer:
      "Yes. Use the Export menu to download filtered or all transactions as CSV. The export preserves exact decimal amounts, currency codes and protects against spreadsheet formula injection. Privacy options let you mask or remove account numbers, payees and memos.",
  },
  {
    question: "Is QFX the same as OFX?",
    answer:
      "No. QFX is a Quicken Web Connect file with application-specific fields, while OFX is the general Open Financial Exchange standard. Both use the OFX-family structure but target different applications.",
  },
  {
    question: "Is QFX the same as QBO?",
    answer:
      "No. QFX is for Quicken Web Connect import, while QBO is for QuickBooks Web Connect import. Both use the OFX-family structure but target different applications.",
  },
  {
    question: "Is QFX the same as QXF?",
    answer:
      "No. QFX is a Quicken Web Connect transaction file, while QXF is a different Quicken data transfer format. FileViewerHub does not support .qxf files. Do not confuse the two extensions.",
  },
  {
    question: "What is a FITID?",
    answer:
      "A FITID (Financial Institution Transaction ID) is a unique identifier assigned to each transaction by the financial institution. It is used to detect duplicate transactions during import.",
  },
  {
    question: "Why are duplicate transactions flagged?",
    answer:
      "The viewer detects exact identifier duplicates (the same FITID within the same account) and potential duplicates (a heuristic based on date, amount, payee and memo). This helps you review data before importing into Quicken. No records are deleted or modified.",
  },
  {
    question: "Why does my QFX file not open?",
    answer:
      "A QFX file may fail to open if it is missing the OFX header, has a malformed structure, uses an unsupported encoding, or is actually a .qxf file that was renamed to .qfx. The viewer shows a clear error message explaining the problem.",
  },
  {
    question: "Can I edit the QFX file?",
    answer:
      "No. FileViewerHub is a read-only viewer. It does not modify the original file. You can export selected data as CSV, JSON or JSONL, but the viewer does not rewrite or export modified QFX source files.",
  },
  {
    question: "Can I open a large QFX file on mobile?",
    answer:
      "Yes. The viewer uses a Web Worker for parsing and a virtualized transaction table, so large files remain responsive on mobile devices. If a file exceeds available browser memory, the viewer shows a clear message instead of crashing.",
  },
];

const stickySections = [
  { id: "how-to-open", label: "How to open" },
  { id: "what-is-qfx", label: "What is QFX" },
  { id: "features", label: "Features" },
  { id: "what-data", label: "What data" },
  { id: "qfx-vs-ofx", label: "QFX vs OFX" },
  { id: "view-sample", label: "Sample file" },
  { id: "programs", label: "Programs" },
  { id: "is-safe", label: "Is it safe" },
  { id: "faq", label: "FAQ" },
];

const qfxFacts = [
  { dt: "Extension", dd: ".qfx" },
  { dt: "Full name", dd: "Quicken Web Connect File" },
  { dt: "Category", dd: "Financial Transaction Data" },
  {
    dt: "Structure",
    dd: "OFX-family financial data with application-specific fields",
  },
  {
    dt: "Common data",
    dd: "Account information, transactions, balances and optional investments",
  },
  { dt: "Related", dd: "OFX, QBO, QIF, QXF" },
];

const whatYouCanViewItems = [
  "Banking, credit-card and investment account details",
  "Account identifiers with masked display by default",
  "Statement date ranges and balances",
  "Individual transactions with exact decimal amounts",
  "Payee names, memos, check numbers and FITIDs",
  "Quicken application-specific metadata",
  "Duplicate FITID detection",
  "Currency codes where provided by the file",
];

const programs = [
  "Quicken (Desktop import)",
  "FileViewerHub (online, no install)",
  "Text editors (raw OFX/SGML inspection)",
  "Spreadsheet applications (after CSV export)",
];

export default function QfxViewerPage() {
  return (
    <FinancialViewerClient
      viewerName="QFX Viewer"
      fileExtension=".qfx"
      fileFormatName="Quicken Web Connect"
      heroTitle="Free Online QFX Viewer"
      description="Open Quicken Web Connect .qfx files directly in your browser. Review accounts, balances, transactions and supported investment data without installing Quicken or uploading your file."
      trustBadges={[
        "No signup",
        "Local browser processing",
        "Account numbers masked",
        "No Quicken installation required",
      ]}
      dropZoneAcceptText="Drop your QFX file here"
      dropZoneSubText="Choose a Quicken Web Connect .qfx file to inspect its account and transaction information locally."
      dropZoneIcon="account_balance"
      formatsTags={[".QFX", "Quicken Web Connect", "Finance & Accounting"]}
      howItWorksSteps={steps}
      faqs={faqs}
      ctaText="Drop your .qfx file above to inspect accounts, balances and transactions privately in your browser."
      ctaButtonText="Choose QFX File"
      stickySections={stickySections}
      sampleFile={{
        label: "Try Sample QFX",
        url: "/samples/qfx/sample-quicken-web-connect.qfx",
        filename: "sample-quicken-web-connect.qfx",
        mimeType: "application/vnd.intu.qfx",
      }}
    >
      <section
        id="what-is-qfx"
        className="py-[36px] md:py-12 bg-surface border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            What is a QFX file?
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-start">
            <div className="md:col-span-2 space-y-6">
              <div className="bg-primary/5 border-l-4 border-primary rounded-r-xl p-5 md:p-6">
                <p className="text-on-surface font-medium text-base md:text-lg leading-relaxed m-0">
                  A QFX file is a Quicken Web Connect financial transaction file
                  used to import downloaded bank, credit-card or investment
                  transactions into Quicken.
                </p>
              </div>
              <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
                QFX files use the OFX-family structure with Quicken
                application-specific fields. They contain account information,
                statement date ranges, transaction lists and balances.
              </p>
              <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-4">
                <p className="text-sm text-on-surface-variant">
                  <strong>Important:</strong> Do not confuse .qfx with .qxf. QFX
                  is a Quicken Web Connect transaction file; QXF is a different
                  Quicken data transfer format that FileViewerHub does not
                  support. A QFX file does not contain an entire Quicken data
                  file.
                </p>
              </div>
            </div>
            <QuickFacts title="QFX QUICK FACTS" facts={qfxFacts} />
          </div>
        </div>
      </section>

      <section
        id="features"
        className="py-[36px] md:py-12 bg-surface-container-low border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            QFX Viewer features
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 md:gap-6">
            <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-2xl p-6">
              <span className="inline-grid place-items-center w-[52px] h-[52px] rounded-xl bg-primary/10 text-primary mb-4">
                <MdAccountBalance className="text-2xl" />
              </span>
              <h3 className="text-lg font-semibold mb-2">
                Account and Transaction Explorer
              </h3>
              <p className="text-sm text-on-surface-variant">
                Inspect account details, statement periods, balances, payees,
                memos and financial transactions in a searchable table.
              </p>
            </div>
            <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-2xl p-6">
              <span className="inline-grid place-items-center w-[52px] h-[52px] rounded-xl bg-primary/10 text-primary mb-4">
                <MdSearch className="text-2xl" />
              </span>
              <h3 className="text-lg font-semibold mb-2">
                Exact Financial Values
              </h3>
              <p className="text-sm text-on-surface-variant">
                Preserve decimal precision, currencies, raw dates and
                source-specific identifiers without silently rounding amounts.
              </p>
            </div>
            <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-2xl p-6">
              <span className="inline-grid place-items-center w-[52px] h-[52px] rounded-xl bg-primary/10 text-primary mb-4">
                <MdShield className="text-2xl" />
              </span>
              <h3 className="text-lg font-semibold mb-2">
                Private Browser-Based Export
              </h3>
              <p className="text-sm text-on-surface-variant">
                Filter and export selected financial records to CSV, JSON or
                JSONL without uploading the source file.
              </p>
            </div>
            <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-2xl p-6">
              <span className="inline-grid place-items-center w-[52px] h-[52px] rounded-xl bg-primary/10 text-primary mb-4">
                <MdAccountBalance className="text-2xl" />
              </span>
              <h3 className="text-lg font-semibold mb-2">
                Quicken Web Connect inspection
              </h3>
              <p className="text-sm text-on-surface-variant">
                Review QFX-specific metadata, institution identifiers and
                duplicate FITID values before importing into Quicken.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section
        id="what-data"
        className="py-[36px] md:py-12 bg-surface border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            What QFX files can contain
          </h2>
          <FeaturesList items={whatYouCanViewItems} />
        </div>
      </section>

      <section
        id="qfx-vs-ofx"
        className="py-[36px] md:py-12 bg-surface-container-low border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            QFX vs OFX
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm border border-outline-variant rounded-xl overflow-hidden">
              <thead className="bg-surface-container">
                <tr>
                  <th className="px-4 py-3 text-left">Feature</th>
                  <th className="px-4 py-3 text-left">QFX</th>
                  <th className="px-4 py-3 text-left">OFX</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-t border-outline-variant">
                  <td className="px-4 py-2">Target application</td>
                  <td className="px-4 py-2">Quicken</td>
                  <td className="px-4 py-2">General OFX clients</td>
                </tr>
                <tr className="border-t border-outline-variant bg-surface-container-low">
                  <td className="px-4 py-2">Structure</td>
                  <td className="px-4 py-2">OFX-family</td>
                  <td className="px-4 py-2">OFX-family</td>
                </tr>
                <tr className="border-t border-outline-variant">
                  <td className="px-4 py-2">Application-specific fields</td>
                  <td className="px-4 py-2">Quicken extensions</td>
                  <td className="px-4 py-2">May vary</td>
                </tr>
                <tr className="border-t border-outline-variant bg-surface-container-low">
                  <td className="px-4 py-2">Banking statements</td>
                  <td className="px-4 py-2">Yes</td>
                  <td className="px-4 py-2">Yes</td>
                </tr>
                <tr className="border-t border-outline-variant">
                  <td className="px-4 py-2">Investment statements</td>
                  <td className="px-4 py-2">Yes</td>
                  <td className="px-4 py-2">Yes</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section
        id="programs"
        className="py-[36px] md:py-12 bg-surface border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            Programs that open QFX files
          </h2>
          <ProgramsList programs={programs} />
        </div>
      </section>

      <section
        id="is-safe"
        className="py-[36px] md:py-12 bg-surface-container-low border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            QFX privacy and safety
          </h2>
          <SecurityNote text="FileViewerHub processes your QFX file entirely in your browser. Account numbers, balances, payees, memos and transaction amounts are never uploaded to a server. The viewer does not connect to Quicken, does not import transactions and does not modify the original file." />
          <p className="text-xs text-on-surface-variant">
            FileViewerHub is an independent file-viewing service and is not
            affiliated with or endorsed by the financial-software vendors
            referenced on this page.
          </p>
        </div>
      </section>
    </FinancialViewerClient>
  );
}
