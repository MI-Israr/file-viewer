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
      "Free OFX Viewer – Open Financial Statements Online | FileViewerHub",
  },
  description:
    "Open OFX files online. Inspect accounts, statements, balances and financial transactions privately in your browser.",
  alternates: {
    canonical: "https://fileviewerhub.com/ofx-viewer",
  },
  openGraph: {
    title: "Free OFX Viewer – Open Financial Statements Online | FileViewerHub",
    description:
      "Open OFX files online. Inspect accounts, statements, balances and financial transactions privately in your browser.",
    url: "https://fileviewerhub.com/ofx-viewer",
    siteName: "FileViewerHub",
    type: "website",
    images: [
      {
        url: "https://fileviewerhub.com/default-social-preview-dark.webp",
        width: 1200,
        height: 630,
        alt: "Online OFX viewer displaying financial statements and transactions in the browser",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Free OFX Viewer – Open Financial Statements Online | FileViewerHub",
    description:
      "Open OFX files online. Inspect accounts, statements, balances and financial transactions privately in your browser.",
    images: ["https://fileviewerhub.com/default-social-preview-dark.webp"],
  },
};

const steps: StepItem[] = [
  {
    num: 1,
    title: "Drop your OFX file",
    body: "Drag and drop an .ofx file into the upload area, or choose a file from your device. Your file is processed locally in your browser.",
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
    title: "Inspect statements and accounts",
    body: "Review banking, credit-card and investment statements, account details, balances and a searchable transaction table - all without uploading the file.",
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
    question: "What is an OFX file?",
    answer:
      "An OFX file is an Open Financial Exchange document. It is a standard format for exchanging financial data between institutions and personal-finance software. OFX files can contain banking statements, credit-card statements, investment statements, account balances and transaction data.",
  },
  {
    question: "How can I open an OFX file online?",
    answer:
      "Upload your .ofx file to FileViewerHub's OFX Viewer. The file is parsed entirely in your browser - no software installation is required. You can inspect accounts, statements, balances and transactions, then export selected records as CSV or JSON.",
  },
  {
    question: "Does FileViewerHub upload my OFX statement?",
    answer:
      "No. All parsing happens locally inside your browser using a Web Worker. Your OFX file, account numbers, transactions, payees and memos are never sent to a server.",
  },
  {
    question: "What is the difference between OFX 1.x and OFX 2.x?",
    answer:
      "OFX 1.x uses an SGML-style structure where closing tags are often omitted. OFX 2.x uses well-formed XML with explicit closing tags and an XML declaration. FileViewerHub's parser supports both styles and detects the format automatically from the file content.",
  },
  {
    question: "Can the viewer display multiple accounts?",
    answer:
      "Yes. The viewer supports multiple statement responses within a single OFX file. Each account is shown separately in the Accounts tab, and you can filter transactions by account.",
  },
  {
    question: "Can it show credit-card transactions?",
    answer:
      "Yes. The viewer supports credit-card statements (CREDITCARDMSGSRSV1 / CCSTMTTRNRS) alongside banking statements. Transactions from all account types appear in the shared transaction table.",
  },
  {
    question: "Can it show investment transactions?",
    answer:
      "Yes, where implemented. The viewer supports investment statements (INVSTMTMSGSRSV1) including buy, sell, reinvest, income and dividend actions. Security lists and position data are also displayed where the file provides them.",
  },
  {
    question: "Why are some OFX fields unsupported?",
    answer:
      "The OFX standard defines many message sets beyond banking, credit-card and investment statements (such as loan, tax, bill payment and email). Unsupported message sets are preserved in the raw metadata with a warning rather than being silently discarded.",
  },
  {
    question: "What is a FITID?",
    answer:
      "A FITID (Financial Institution Transaction ID) is a unique identifier assigned to each transaction by the financial institution. It is used to detect duplicate transactions. If the same FITID appears more than once in the same account, the viewer flags it as an exact identifier duplicate.",
  },
  {
    question: "Can I export OFX transactions to CSV?",
    answer:
      "Yes. Use the Export menu to download filtered or all transactions as CSV. The export preserves exact decimal amounts, currency codes and protects against spreadsheet formula injection. Privacy options let you mask or remove account numbers, payees and memos.",
  },
  {
    question: "Is OFX the same as QBO?",
    answer:
      "No. A QBO file is a QuickBooks Web Connect file with application-specific fields, while a general OFX file is a standard Open Financial Exchange document. Both use the OFX-family structure, but they target different applications.",
  },
  {
    question: "Is OFX the same as QFX?",
    answer:
      "No. QFX is a Quicken Web Connect file with application-specific fields. OFX is the general standard. Both use the OFX-family structure but target different applications.",
  },
  {
    question: "Is OFX the same as QIF?",
    answer:
      "No. QIF (Quicken Interchange Format) is a plain-text format with one-character field codes and ^ record terminators. OFX uses SGML-style or XML-style tags. They are completely different formats.",
  },
  {
    question: "Why is the file not valid XML?",
    answer:
      "OFX 1.x files use SGML-style tags where closing tags are often omitted, so they are not well-formed XML. FileViewerHub uses a tolerant SGML parser for these files. OFX 2.x files are well-formed XML and are parsed with a safe XML parser.",
  },
  {
    question: "Why is a currency not shown?",
    answer:
      "The viewer detects currency from the file's CURDEF field and per-transaction currency fields. When no currency is present in the file, the viewer displays 'Currency not specified' rather than assuming USD.",
  },
  {
    question: "Can I view a large OFX file on mobile?",
    answer:
      "Yes. The viewer uses a Web Worker for parsing and a virtualized transaction table, so large files remain responsive on mobile devices. If a file exceeds available browser memory, the viewer shows a clear message instead of crashing.",
  },
];

const stickySections = [
  { id: "how-to-open", label: "How to open" },
  { id: "what-is-ofx", label: "What is OFX" },
  { id: "features", label: "Features" },
  { id: "ofx-1-vs-2", label: "OFX 1.x vs 2.x" },
  { id: "view-sample", label: "Sample file" },
  { id: "programs", label: "Programs" },
  { id: "is-safe", label: "Is it safe" },
  { id: "faq", label: "FAQ" },
];

const ofxFacts = [
  { dt: "Extension", dd: ".ofx" },
  { dt: "Full name", dd: "Open Financial Exchange" },
  { dt: "Category", dd: "Financial Data Exchange" },
  { dt: "Structure", dd: "SGML-style or XML-style financial message document" },
  {
    dt: "Common data",
    dd: "Accounts, statements, balances, transactions and optional investment data",
  },
  { dt: "Related", dd: "QBO, QFX, QIF, CSV" },
];

const whatYouCanViewItems = [
  "Banking, credit-card and investment statements",
  "Multiple accounts and statement responses",
  "Account details with masked account IDs",
  "Statement date ranges and balances",
  "Individual transactions with exact decimal amounts",
  "Payee names, memos, check numbers and FITIDs",
  "Security lists and investment positions where provided",
  "OFX 1.x SGML-style and OFX 2.x XML-style files",
];

const programs = [
  "Quicken (import)",
  "QuickBooks (import via QBO)",
  "GnuCash (open-source accounting)",
  "FileViewerHub (online, no install)",
  "Text editors (raw inspection)",
];

export default function OfxViewerPage() {
  return (
    <FinancialViewerClient
      viewerName="OFX Viewer"
      fileExtension=".ofx"
      fileFormatName="Open Financial Exchange"
      heroTitle="Free Online OFX Viewer"
      description="Open Open Financial Exchange files directly in your browser. Inspect accounts, statement periods, balances, bank transactions and supported investment data without uploading the file."
      trustBadges={[
        "No signup",
        "Local browser processing",
        "OFX 1.x and 2.x inspection",
        "Account numbers masked",
      ]}
      dropZoneAcceptText="Drop your OFX file here"
      dropZoneSubText="Choose an .ofx file to inspect its statements, accounts and transactions locally in your browser."
      dropZoneIcon="account_balance"
      formatsTags={[".OFX", "Open Financial Exchange", "Finance & Accounting"]}
      howItWorksSteps={steps}
      faqs={faqs}
      ctaText="Drop your .ofx file above to inspect accounts, statements and transactions privately in your browser."
      ctaButtonText="Choose OFX File"
      stickySections={stickySections}
      sampleFile={{
        label: "Try Sample OFX",
        url: "/samples/ofx/sample-bank-statement.ofx",
        filename: "sample-bank-statement.ofx",
        mimeType: "application/ofx",
      }}
    >
      <section
        id="what-is-ofx"
        className="py-[36px] md:py-12 bg-surface border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            What is an OFX file?
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-start">
            <div className="md:col-span-2 space-y-6">
              <div className="bg-primary/5 border-l-4 border-primary rounded-r-xl p-5 md:p-6">
                <p className="text-on-surface font-medium text-base md:text-lg leading-relaxed m-0">
                  An OFX file is an Open Financial Exchange document - a
                  standard format for exchanging financial data between
                  institutions and personal-finance software.
                </p>
              </div>
              <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
                OFX files can contain banking statements, credit-card
                statements, investment statements, account balances and
                transaction data. The format supports both SGML-style (OFX 1.x)
                and XML-style (OFX 2.x) structures.
              </p>
              <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
                FileViewerHub does not describe every .ofx file as a Quicken or
                QuickBooks file. A general OFX file is a standard financial
                exchange document that may be used by many different
                applications.
              </p>
            </div>
            <QuickFacts title="OFX QUICK FACTS" facts={ofxFacts} />
          </div>
        </div>
      </section>

      <section
        id="features"
        className="py-[36px] md:py-12 bg-surface-container-low border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            OFX Viewer features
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
                OFX 1.x and XML structure support
              </h3>
              <p className="text-sm text-on-surface-variant">
                Parse both SGML-style OFX 1.x and XML-style OFX 2.x files with a
                tolerant tokenizer and safe XML parser.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section
        id="ofx-1-vs-2"
        className="py-[36px] md:py-12 bg-surface border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            OFX 1.x vs OFX 2.x
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm border border-outline-variant rounded-xl overflow-hidden">
              <thead className="bg-surface-container">
                <tr>
                  <th className="px-4 py-3 text-left">Feature</th>
                  <th className="px-4 py-3 text-left">OFX 1.x</th>
                  <th className="px-4 py-3 text-left">OFX 2.x</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-t border-outline-variant">
                  <td className="px-4 py-2">Structure</td>
                  <td className="px-4 py-2">SGML-style</td>
                  <td className="px-4 py-2">XML</td>
                </tr>
                <tr className="border-t border-outline-variant bg-surface-container-low">
                  <td className="px-4 py-2">Closing tags</td>
                  <td className="px-4 py-2">Often omitted</td>
                  <td className="px-4 py-2">Required</td>
                </tr>
                <tr className="border-t border-outline-variant">
                  <td className="px-4 py-2">XML declaration</td>
                  <td className="px-4 py-2">No</td>
                  <td className="px-4 py-2">Yes</td>
                </tr>
                <tr className="border-t border-outline-variant bg-surface-container-low">
                  <td className="px-4 py-2">Parser</td>
                  <td className="px-4 py-2">Tolerant SGML tokenizer</td>
                  <td className="px-4 py-2">Safe XML parser</td>
                </tr>
                <tr className="border-t border-outline-variant">
                  <td className="px-4 py-2">Banking statements</td>
                  <td className="px-4 py-2">Yes</td>
                  <td className="px-4 py-2">Yes</td>
                </tr>
                <tr className="border-t border-outline-variant bg-surface-container-low">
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
        id="what-data"
        className="py-[36px] md:py-12 bg-surface border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            Banking, credit-card and investment statements
          </h2>
          <FeaturesList items={whatYouCanViewItems} />
        </div>
      </section>

      <section
        id="programs"
        className="py-[36px] md:py-12 bg-surface border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            Programs that open OFX files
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
            OFX privacy and safety
          </h2>
          <SecurityNote text="FileViewerHub processes your OFX file entirely in your browser. Account numbers, balances, payees, memos and transaction amounts are never uploaded to a server. The viewer does not resolve XML external entities, does not fetch external schemas or stylesheets, and never executes embedded text." />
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
