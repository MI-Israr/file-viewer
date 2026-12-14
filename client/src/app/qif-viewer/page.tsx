import FinancialViewerClient from "@/components/viewers/FinancialViewerClient";
import { StepItem, FaqItem } from "@/components/shared/ViewerPageLayout";
import QuickFacts from "@/components/shared/QuickFacts";
import FeaturesList from "@/components/shared/FeaturesList";
import ProgramsList from "@/components/shared/ProgramsList";
import SecurityNote from "@/components/shared/SecurityNote";

import { MdAccountBalance, MdSearch, MdShield } from "react-icons/md";

export const metadata = {
  title: {
    absolute: "Free QIF Viewer – Open QIF Files Online | FileViewerHub",
  },
  description:
    "Open QIF files online. Inspect accounts, transactions, categories and investment records privately with date and encoding controls.",
  alternates: {
    canonical: "https://fileviewerhub.com/qif-viewer",
  },
  openGraph: {
    title: "Free QIF Viewer – Open QIF Files Online | FileViewerHub",
    description:
      "Open QIF files online. Inspect accounts, transactions, categories and investment records privately with date and encoding controls.",
    url: "https://fileviewerhub.com/qif-viewer",
    siteName: "FileViewerHub",
    type: "website",
    images: [
      {
        url: "https://fileviewerhub.com/default-social-preview-dark.webp",
        width: 1200,
        height: 630,
        alt: "Online QIF viewer displaying Quicken Interchange Format transactions in the browser",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Free QIF Viewer – Open QIF Files Online | FileViewerHub",
    description:
      "Open QIF files online. Inspect accounts, transactions, categories and investment records privately with date and encoding controls.",
    images: ["https://fileviewerhub.com/default-social-preview-dark.webp"],
  },
};

const steps: StepItem[] = [
  {
    num: 1,
    title: "Drop your QIF file",
    body: "Drag and drop a .qif file into the upload area, or choose a file from your device. Your file is processed locally in your browser.",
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
    body: "Review accounts, transactions, categories, split entries and supported investment records. Choose the correct date format if dates are ambiguous.",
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
    question: "What is a QIF file?",
    answer:
      "A QIF file is a Quicken Interchange Format file. It is a plain-text format with one-character field codes and ^ record terminators. QIF files can contain accounts, transactions, categories, classes, split transactions, security lists, price lists and investment records.",
  },
  {
    question: "How can I open a QIF file without Quicken?",
    answer:
      "Upload your .qif file to FileViewerHub's QIF Viewer. The file is parsed entirely in your browser - no Quicken installation is required. You can inspect accounts, transactions, categories and splits, then export selected records as CSV or JSON.",
  },
  {
    question: "Does FileViewerHub upload my QIF file?",
    answer:
      "No. All parsing happens locally inside your browser using a Web Worker. Your QIF file, account numbers, transactions, payees and memos are never sent to a server.",
  },
  {
    question: "Why are some QIF dates ambiguous?",
    answer:
      "QIF dates are often written as MM/DD/YYYY or DD/MM/YYYY, but the format is not always specified in the file. A date like 03/04/2026 could mean March 4 or 3 April. The viewer does not silently assume one universal date order - it provides a manual date-format selector and warns when dates are ambiguous.",
  },
  {
    question: "How do I choose the correct QIF date format?",
    answer:
      "The viewer offers a date-format selector with options: Auto detect, Month/Day/Year, Day/Month/Year, and Year/Month/Day. When you change the format, the viewer immediately reparses the dates. The raw date is always displayed alongside the parsed date where ambiguity remains.",
  },
  {
    question: "Can the viewer display split transactions?",
    answer:
      "Yes. The viewer supports QIF split transactions, including split category, split memo and split amount. It checks whether split totals equal the parent amount and shows a warning when they do not match.",
  },
  {
    question: "Can it show category lists?",
    answer:
      "Yes. The viewer parses !Category list blocks and displays categories with their descriptions, expense/income flags and tax-related status.",
  },
  {
    question: "Can it show investment records?",
    answer:
      "Yes, where tested. The viewer supports investment record types including buy, sell, reinvest, income, dividend and transfer actions. Security names, quantities, prices and commissions are displayed where present.",
  },
  {
    question: "Why are some QIF field codes unknown?",
    answer:
      "Not every QIF producer uses identical field conventions. Unknown field codes are preserved in the raw view and produce a warning rather than crashing the parser. The viewer does not silently assign an unknown field to an unrelated property.",
  },
  {
    question: "Can I convert QIF transactions to CSV?",
    answer:
      "Yes. Use the Export menu to download filtered or all transactions as CSV. The export preserves exact decimal amounts, currency codes and protects against spreadsheet formula injection. Privacy options let you mask or remove account numbers, payees and memos.",
  },
  {
    question: "Is QIF the same as QFX?",
    answer:
      "No. QIF (Quicken Interchange Format) is a plain-text format with one-character field codes. QFX (Quicken Web Connect) uses the OFX-family structure. They are completely different formats.",
  },
  {
    question: "Is QIF the same as OFX?",
    answer:
      "No. QIF is a plain-text format with one-character field codes and ^ record terminators. OFX uses SGML-style or XML-style tags. They are completely different formats.",
  },
  {
    question: "Is QIF the same as QXF?",
    answer:
      "No. QIF is a legacy Quicken Interchange Format. QXF is a different Quicken data transfer format. FileViewerHub does not support .qxf files.",
  },
  {
    question: "Why are characters displayed incorrectly?",
    answer:
      "QIF files may use different character encodings (UTF-8, Windows-1252, ISO-8859-1, etc.). The viewer detects encoding from the BOM and valid UTF-8 checks, with a configurable fallback. If characters appear as replacement symbols (�), try changing the encoding override.",
  },
  {
    question: "Can I edit the QIF file?",
    answer:
      "No. FileViewerHub is a read-only viewer. It does not modify the original file. You can export selected data as CSV, JSON or JSONL, but the viewer does not rewrite or export modified QIF source files.",
  },
  {
    question: "Can I open a large QIF file on mobile?",
    answer:
      "Yes. The viewer uses a Web Worker for parsing and a virtualized transaction table, so large files remain responsive on mobile devices. If a file exceeds available browser memory, the viewer shows a clear message instead of crashing.",
  },
];

const stickySections = [
  { id: "how-to-open", label: "How to open" },
  { id: "what-is-qif", label: "What is QIF" },
  { id: "features", label: "Features" },
  { id: "record-types", label: "Record types" },
  { id: "date-problems", label: "Date problems" },
  { id: "view-sample", label: "Sample file" },
  { id: "programs", label: "Programs" },
  { id: "is-safe", label: "Is it safe" },
  { id: "faq", label: "FAQ" },
];

const qifFacts = [
  { dt: "Extension", dd: ".qif" },
  { dt: "Full name", dd: "Quicken Interchange Format" },
  { dt: "Category", dd: "Legacy Financial Data Exchange" },
  {
    dt: "Structure",
    dd: "Plain-text records with one-character field codes and ^ terminators",
  },
  {
    dt: "Common data",
    dd: "Accounts, transactions, categories, splits and investment information",
  },
  { dt: "Related", dd: "OFX, QFX, QBO, CSV" },
];

const whatYouCanViewItems = [
  "Bank, cash, credit-card, asset and liability transactions",
  "Account blocks with names and types",
  "Category lists with expense, income and tax flags",
  "Class lists for Quicken class tracking",
  "Split transactions with category, memo and amount",
  "Investment records with action, security, quantity and price",
  "Security and price lists",
  "Original field codes preserved in raw view",
];

const programs = [
  "Quicken (legacy import)",
  "GnuCash (open-source accounting)",
  "FileViewerHub (online, no install)",
  "Text editors (plain-text inspection)",
  "Spreadsheet applications (after CSV export)",
];

export default function QifViewerPage() {
  return (
    <FinancialViewerClient
      viewerName="QIF Viewer"
      fileExtension=".qif"
      fileFormatName="Quicken Interchange Format"
      heroTitle="Free Online QIF Viewer"
      description="Open legacy Quicken Interchange Format files directly in your browser. Inspect accounts, transactions, categories, split entries and supported investment records without importing the file into finance software."
      trustBadges={[
        "No signup",
        "Local browser processing",
        "Date-format controls",
        "Account numbers masked",
      ]}
      dropZoneAcceptText="Drop your QIF file here"
      dropZoneSubText="Choose a .qif file to inspect its accounts, transactions, categories and supported investment records locally."
      dropZoneIcon="account_balance"
      formatsTags={[
        ".QIF",
        "Quicken Interchange Format",
        "Finance & Accounting",
      ]}
      howItWorksSteps={steps}
      faqs={faqs}
      ctaText="Drop your .qif file above to inspect accounts, transactions and categories privately in your browser."
      ctaButtonText="Choose QIF File"
      stickySections={stickySections}
      sampleFile={{
        label: "Try Sample QIF",
        url: "/samples/qif/sample-quicken-transactions.qif",
        filename: "sample-quicken-transactions.qif",
        mimeType: "application/quicken",
      }}
    >
      <section
        id="what-is-qif"
        className="py-[36px] md:py-12 bg-surface border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            What is a QIF file?
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-start">
            <div className="md:col-span-2 space-y-6">
              <div className="bg-primary/5 border-l-4 border-primary rounded-r-xl p-5 md:p-6">
                <p className="text-on-surface font-medium text-base md:text-lg leading-relaxed m-0">
                  A QIF file is a Quicken Interchange Format file - a legacy
                  plain-text format that uses one-character field codes and ^
                  record terminators.
                </p>
              </div>
              <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
                QIF files can contain accounts, transactions, categories,
                classes, split transactions, security lists, price lists and
                investment records. The format is line-oriented, with each field
                on its own line and each record terminated by a caret (^).
              </p>
              <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-4">
                <p className="text-sm text-on-surface-variant">
                  <strong>Important:</strong> Do not confuse QIF with QuickTime
                  Image Format, which also uses the .qif extension.
                  FileViewerHub's QIF Viewer is for Quicken Interchange Format
                  financial files only.
                </p>
              </div>
            </div>
            <QuickFacts title="QIF QUICK FACTS" facts={qifFacts} />
          </div>
        </div>
      </section>

      <section
        id="features"
        className="py-[36px] md:py-12 bg-surface-container-low border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            QIF Viewer features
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
                Inspect accounts, transactions, categories, splits and
                investment records in a searchable table.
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
                Date-format and encoding controls
              </h3>
              <p className="text-sm text-on-surface-variant">
                Choose the correct QIF date format (MDY, DMY, YMD) and character
                encoding to resolve ambiguous dates and garbled text.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section
        id="record-types"
        className="py-[36px] md:py-12 bg-surface border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            QIF record types and field codes
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            The viewer supports commonly encountered QIF record types including
            bank, cash, credit card, asset, liability, investment, account
            lists, category lists, class lists, security lists, price lists and
            memorized transactions.
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-sm border border-outline-variant rounded-xl overflow-hidden">
              <thead className="bg-surface-container">
                <tr>
                  <th className="px-4 py-3 text-left">Field code</th>
                  <th className="px-4 py-3 text-left">Meaning</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-t border-outline-variant">
                  <td className="px-4 py-2 font-mono">D</td>
                  <td className="px-4 py-2">Date</td>
                </tr>
                <tr className="border-t border-outline-variant bg-surface-container-low">
                  <td className="px-4 py-2 font-mono">T</td>
                  <td className="px-4 py-2">Amount</td>
                </tr>
                <tr className="border-t border-outline-variant">
                  <td className="px-4 py-2 font-mono">P</td>
                  <td className="px-4 py-2">Payee</td>
                </tr>
                <tr className="border-t border-outline-variant bg-surface-container-low">
                  <td className="px-4 py-2 font-mono">M</td>
                  <td className="px-4 py-2">Memo</td>
                </tr>
                <tr className="border-t border-outline-variant">
                  <td className="px-4 py-2 font-mono">L</td>
                  <td className="px-4 py-2">Category or transfer</td>
                </tr>
                <tr className="border-t border-outline-variant bg-surface-container-low">
                  <td className="px-4 py-2 font-mono">N</td>
                  <td className="px-4 py-2">Check or reference number</td>
                </tr>
                <tr className="border-t border-outline-variant">
                  <td className="px-4 py-2 font-mono">C</td>
                  <td className="px-4 py-2">Cleared status</td>
                </tr>
                <tr className="border-t border-outline-variant bg-surface-container-low">
                  <td className="px-4 py-2 font-mono">S</td>
                  <td className="px-4 py-2">Split category</td>
                </tr>
                <tr className="border-t border-outline-variant">
                  <td className="px-4 py-2 font-mono">E</td>
                  <td className="px-4 py-2">Split memo</td>
                </tr>
                <tr className="border-t border-outline-variant bg-surface-container-low">
                  <td className="px-4 py-2 font-mono">$</td>
                  <td className="px-4 py-2">Split amount</td>
                </tr>
                <tr className="border-t border-outline-variant">
                  <td className="px-4 py-2 font-mono">^</td>
                  <td className="px-4 py-2">Record terminator</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section
        id="date-problems"
        className="py-[36px] md:py-12 bg-surface-container-low border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            QIF date-format problems
          </h2>
          <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-5">
            <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
              QIF dates may be ambiguous. A date like{" "}
              <code className="font-mono">03/04/2026</code> could mean March 4
              or 3 April. The viewer does not silently assume one universal date
              order. It provides automatic date-pattern analysis, a confidence
              indicator, and a manual date-format selector with immediate
              reparsing when the format changes.
            </p>
          </div>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            The raw date is always displayed alongside the parsed date where
            ambiguity remains. If you see a warning about ambiguous dates,
            review the selected date format before exporting transactions.
          </p>
        </div>
      </section>

      <section
        id="what-data"
        className="py-[36px] md:py-12 bg-surface border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            QIF accounts, categories and transactions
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
            Programs that open QIF files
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
            QIF privacy and safety
          </h2>
          <SecurityNote text="FileViewerHub processes your QIF file entirely in your browser. Account numbers, payees, memos and transaction amounts are never uploaded to a server. The viewer never executes field content and treats all file content as untrusted." />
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
