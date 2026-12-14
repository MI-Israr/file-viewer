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
      "Free QBO Viewer – Open QuickBooks Web Connect Files | FileViewerHub",
  },
  description:
    "Open QBO files online. Inspect QuickBooks Web Connect accounts, balances and transactions privately without importing the file into QuickBooks.",
  alternates: {
    canonical: "https://fileviewerhub.com/qbo-viewer",
  },
  openGraph: {
    title:
      "Free QBO Viewer – Open QuickBooks Web Connect Files | FileViewerHub",
    description:
      "Open QBO files online. Inspect QuickBooks Web Connect accounts, balances and transactions privately without importing the file into QuickBooks.",
    url: "https://fileviewerhub.com/qbo-viewer",
    siteName: "FileViewerHub",
    type: "website",
    images: [
      {
        url: "https://fileviewerhub.com/default-social-preview-dark.webp",
        width: 1200,
        height: 630,
        alt: "Online QBO viewer displaying QuickBooks Web Connect transactions in the browser",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title:
      "Free QBO Viewer – Open QuickBooks Web Connect Files | FileViewerHub",
    description:
      "Open QBO files online. Inspect QuickBooks Web Connect accounts, balances and transactions privately without importing the file into QuickBooks.",
    images: ["https://fileviewerhub.com/default-social-preview-dark.webp"],
  },
};

const steps: StepItem[] = [
  {
    num: 1,
    title: "Drop your QBO file",
    body: "Drag and drop a .qbo file into the upload area, or choose a file from your device. Your file is processed locally in your browser.",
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
    body: "Review bank or credit-card account details, statement periods, balances and a searchable transaction table - all without importing into QuickBooks.",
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
    question: "What is a QBO file?",
    answer:
      "A QBO file is a QuickBooks Web Connect financial transaction file. It contains bank or credit-card account information, statement periods and transaction data in an OFX-family structure with QuickBooks application-specific fields. It is used to import downloaded transactions into compatible QuickBooks products.",
  },
  {
    question: "Is a QBO file a complete QuickBooks company file?",
    answer:
      "No. A QBO file is not a complete QuickBooks company file. It does not contain invoices, customers, vendors, payroll or a full accounting database. It only contains transaction data for import. QuickBooks company files use different formats such as .qbw, .qbb and .qbm, which FileViewerHub does not support.",
  },
  {
    question: "How can I open a QBO file without QuickBooks?",
    answer:
      "Upload your .qbo file to FileViewerHub's QBO Viewer. The file is parsed entirely in your browser - no QuickBooks installation is required. You can inspect account details, statement periods, balances and individual transactions, then export selected records as CSV or JSON.",
  },
  {
    question: "Does FileViewerHub upload my QBO file?",
    answer:
      "No. All parsing happens locally inside your browser using a Web Worker. Your QBO file, account numbers, transactions, payees and memos are never sent to a server, never stored in analytics and never written to the console.",
  },
  {
    question: "Can the viewer show account balances?",
    answer:
      "Yes. The viewer displays ledger balances and available balances where the file provides them, along with the balance date. These are values supplied by the file, not calculated by FileViewerHub.",
  },
  {
    question: "Can it display bank and credit-card transactions?",
    answer:
      "Yes. The viewer supports both banking statements (BANKMSGSRSV1) and credit-card statements (CREDITCARDMSGSRSV1). Transactions from all accounts are shown in a searchable, filterable table.",
  },
  {
    question: "Why are account numbers masked?",
    answer:
      "Account numbers are masked by default (for example, •••• 4821) to protect sensitive financial identifiers. You can reveal a full account ID by clicking the reveal button next to a specific account. Reveal state is session-only and is not stored.",
  },
  {
    question: "What is a FITID?",
    answer:
      "A FITID (Financial Institution Transaction ID) is a unique identifier assigned to each transaction by the financial institution. It is used to detect duplicate transactions during import. If the same FITID appears more than once in the same account, the viewer flags it as an exact identifier duplicate.",
  },
  {
    question: "Why are duplicate transactions flagged?",
    answer:
      "The viewer detects two kinds of duplicates: exact identifier duplicates (the same FITID within the same account) and potential duplicates (a heuristic based on date, amount, payee and memo). Duplicate detection helps you review data before importing into QuickBooks. No records are deleted or modified.",
  },
  {
    question: "Can I convert QBO transactions to CSV?",
    answer:
      "Yes. Use the Export menu to download filtered or all transactions as CSV. The export preserves exact decimal amounts, currency codes and protects against spreadsheet formula injection. You can also apply privacy options to mask or remove account numbers, payees and memos.",
  },
  {
    question: "Is QBO the same as OFX?",
    answer:
      "QBO and OFX both use the OFX-family structure, but they are not identical. A QBO file is a QuickBooks Web Connect file with application-specific fields for QuickBooks import. A general OFX file may not contain the same application-specific extensions. FileViewerHub treats them as related but distinct formats.",
  },
  {
    question: "Is QBO the same as QFX?",
    answer:
      "No. QBO is for QuickBooks Web Connect import, while QFX is for Quicken Web Connect import. Both use the OFX-family structure but target different applications. FileViewerHub provides separate viewers for each format.",
  },
  {
    question: "Can FileViewerHub import the file into QuickBooks?",
    answer:
      "No. FileViewerHub is a read-only viewer. It does not connect to QuickBooks, does not import transactions and does not modify the original file. It only inspects and exports data locally.",
  },
  {
    question: "Why does a QBO file fail validation?",
    answer:
      "A QBO file may fail validation if it is missing the OFX header, has a malformed structure, uses an unsupported encoding, or is truncated. The viewer shows a clear error message explaining the problem without exposing internal stack traces.",
  },
  {
    question: "Can I open large QBO files on mobile?",
    answer:
      "Yes. The viewer uses a Web Worker for parsing and a virtualized transaction table, so large files remain responsive on mobile devices. If a file exceeds available browser memory, the viewer shows a clear message instead of crashing.",
  },
];

const stickySections = [
  { id: "how-to-open", label: "How to open" },
  { id: "what-is-qbo", label: "What is QBO" },
  { id: "features", label: "Features" },
  { id: "what-data", label: "What data" },
  { id: "qbo-vs-ofx", label: "QBO vs OFX" },
  { id: "view-sample", label: "Sample file" },
  { id: "programs", label: "Programs" },
  { id: "is-safe", label: "Is it safe" },
  { id: "faq", label: "FAQ" },
];

const qboFacts = [
  { dt: "Extension", dd: ".qbo" },
  { dt: "Full name", dd: "QuickBooks Web Connect File" },
  { dt: "Category", dd: "Financial Transaction Data" },
  {
    dt: "Structure",
    dd: "OFX-family financial statement data with application-specific fields",
  },
  {
    dt: "Common data",
    dd: "Account information, transactions, date ranges and balances",
  },
  {
    dt: "Common use",
    dd: "Importing downloaded bank transactions into compatible QuickBooks products",
  },
  { dt: "Related", dd: "OFX, QFX, QIF, CSV" },
];

const whatYouCanViewItems = [
  "Bank and credit-card account details with masked account IDs",
  "Statement start and end dates",
  "Ledger and available balances with balance dates",
  "Individual transactions with exact decimal amounts",
  "Payee names, memos, check numbers and reference numbers",
  "FITID transaction identifiers and duplicate detection",
  "Financial institution identifiers",
  "Currency codes where provided by the file",
];

const programs = [
  "Intuit QuickBooks (Desktop and Online import)",
  "FileViewerHub (online, no install)",
  "Text editors (raw OFX/SGML inspection)",
  "Spreadsheet applications (after CSV export)",
];

export default function QboViewerPage() {
  return (
    <FinancialViewerClient
      viewerName="QBO Viewer"
      fileExtension=".qbo"
      fileFormatName="QuickBooks Web Connect"
      heroTitle="Free Online QBO Viewer"
      description="Open QuickBooks Web Connect .qbo files directly in your browser. Review bank or credit-card transactions, account details and statement balances without importing the file into QuickBooks or uploading your financial data."
      trustBadges={[
        "No signup",
        "Local browser processing",
        "Account numbers masked",
        "No QuickBooks installation required",
      ]}
      dropZoneAcceptText="Drop your QBO file here"
      dropZoneSubText="Choose a QuickBooks Web Connect .qbo file to inspect its account, statement and transaction data locally."
      dropZoneIcon="account_balance"
      formatsTags={[".QBO", "QuickBooks Web Connect", "Finance & Accounting"]}
      howItWorksSteps={steps}
      faqs={faqs}
      ctaText="Drop your .qbo file above to inspect accounts, balances and transactions privately in your browser."
      ctaButtonText="Choose QBO File"
      stickySections={stickySections}
      sampleFile={{
        label: "Try Sample QBO",
        url: "/samples/qbo/sample-quickbooks-web-connect.qbo",
        filename: "sample-quickbooks-web-connect.qbo",
        mimeType: "application/vnd.intu.qbo",
      }}
    >
      {/* What is QBO */}
      <section
        id="what-is-qbo"
        className="py-[36px] md:py-12 bg-surface border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            What is a QBO file?
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-start">
            <div className="md:col-span-2 space-y-6">
              <div className="bg-primary/5 border-l-4 border-primary rounded-r-xl p-5 md:p-6">
                <p className="text-on-surface font-medium text-base md:text-lg leading-relaxed m-0">
                  A QBO file is a QuickBooks Web Connect financial transaction
                  file used to import downloaded bank or credit-card
                  transactions into compatible QuickBooks products.
                </p>
              </div>
              <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
                QBO files use the OFX-family structure with QuickBooks
                application-specific fields. They contain account information,
                statement date ranges, transaction lists and balances - but they
                are not complete QuickBooks company files.
              </p>
              <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-4">
                <p className="text-sm text-on-surface-variant">
                  <strong>Important:</strong> A QBO file is not a QuickBooks
                  company file (.qbw), backup (.qbb), portable company file
                  (.qbm) or IIF file. It only contains transaction data for
                  import.
                </p>
              </div>
            </div>
            <QuickFacts title="QBO QUICK FACTS" facts={qboFacts} />
          </div>
        </div>
      </section>

      {/* Features */}
      <section
        id="features"
        className="py-[36px] md:py-12 bg-surface-container-low border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            QBO Viewer features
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
                QuickBooks Web Connect inspection
              </h3>
              <p className="text-sm text-on-surface-variant">
                Review QBO-specific metadata, institution identifiers and
                duplicate FITID values before importing into QuickBooks.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* What data */}
      <section
        id="what-data"
        className="py-[36px] md:py-12 bg-surface border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            What data QBO files can contain
          </h2>
          <FeaturesList items={whatYouCanViewItems} />
        </div>
      </section>

      {/* QBO vs OFX */}
      <section
        id="qbo-vs-ofx"
        className="py-[36px] md:py-12 bg-surface-container-low border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            QBO vs OFX
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm border border-outline-variant rounded-xl overflow-hidden">
              <thead className="bg-surface-container">
                <tr>
                  <th className="px-4 py-3 text-left">Feature</th>
                  <th className="px-4 py-3 text-left">QBO</th>
                  <th className="px-4 py-3 text-left">OFX</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-t border-outline-variant">
                  <td className="px-4 py-2">Target application</td>
                  <td className="px-4 py-2">QuickBooks</td>
                  <td className="px-4 py-2">General OFX clients</td>
                </tr>
                <tr className="border-t border-outline-variant bg-surface-container-low">
                  <td className="px-4 py-2">Structure</td>
                  <td className="px-4 py-2">OFX-family</td>
                  <td className="px-4 py-2">OFX-family</td>
                </tr>
                <tr className="border-t border-outline-variant">
                  <td className="px-4 py-2">Application-specific fields</td>
                  <td className="px-4 py-2">QuickBooks extensions</td>
                  <td className="px-4 py-2">May vary</td>
                </tr>
                <tr className="border-t border-outline-variant bg-surface-container-low">
                  <td className="px-4 py-2">Banking statements</td>
                  <td className="px-4 py-2">Yes</td>
                  <td className="px-4 py-2">Yes</td>
                </tr>
                <tr className="border-t border-outline-variant">
                  <td className="px-4 py-2">Credit-card statements</td>
                  <td className="px-4 py-2">Yes</td>
                  <td className="px-4 py-2">Yes</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Programs */}
      <section
        id="programs"
        className="py-[36px] md:py-12 bg-surface border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            Programs that open QBO files
          </h2>
          <ProgramsList programs={programs} />
        </div>
      </section>

      {/* Safety */}
      <section
        id="is-safe"
        className="py-[36px] md:py-12 bg-surface-container-low border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            QBO privacy and financial-data safety
          </h2>
          <SecurityNote text="FileViewerHub processes your QBO file entirely in your browser. Account numbers, balances, payees, memos and transaction amounts are never uploaded to a server. Account identifiers are masked by default and can only be revealed through an explicit, session-only action. The viewer does not connect to QuickBooks, does not import transactions and does not modify the original file." />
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
