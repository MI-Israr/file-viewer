import CsvViewerClient from "@/components/viewers/CsvViewerClient";
import { StepItem, FaqItem } from "@/components/shared/ViewerPageLayout";
import QuickFacts from "@/components/shared/QuickFacts";
import FeaturesList from "@/components/shared/FeaturesList";
import ProgramsList from "@/components/shared/ProgramsList";
import SecurityNote from "@/components/shared/SecurityNote";

import { MdLayers, MdSearch, MdShield } from "react-icons/md";

export const metadata = {
  title: { absolute: "Free CSV Viewer - Search CSV & TSV Files | FileViewerHub" },
  description:
    "Open, search, and filter CSV or TSV spreadsheet files privately in your browser. Automatic delimiter detection and fast data grid previews with no lag.",
  alternates: {
    canonical: "https://fileviewerhub.com/csv-viewer",
  },
  openGraph: {
    title: "Free CSV Viewer - Search CSV & TSV Files | FileViewerHub",
    description:
      "Open, search, and filter CSV or TSV spreadsheet files privately in your browser. Automatic delimiter detection and fast data grid previews with no lag.",
    url: "https://fileviewerhub.com/csv-viewer",
    siteName: "FileViewerHub",
    type: "website",
    images: [
      {
        url: "https://fileviewerhub.com/csv-viewer-online-browser-preview-dark.webp",
        width: 1200,
        height: 630,
        alt: "Online CSV/TSV viewer displaying spreadsheet content in the browser",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Free CSV Viewer – Search CSV & TSV Files | FileViewerHub",
    description:
      "Open, search, and filter CSV or TSV spreadsheet files privately in your browser. Automatic delimiter detection and fast data grid previews with no lag.",
    images: ["https://fileviewerhub.com/csv-viewer-online-browser-preview-dark.webp"],
  },
};

const steps: StepItem[] = [
  {
    num: 1,
    title: "Drop your file",
    body: "Drag and drop your .csv or .tsv data file into the upload zone to initialize browser-side parsing.",
    icon: (
      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
        <polyline points="14 2 14 8 20 8" />
        <line x1="9" y1="15" x2="15" y2="15" />
        <line x1="9" y1="11" x2="15" y2="11" />
        <line x1="9" y1="19" x2="13" y2="19" />
      </svg>
    ),
  },
  {
    num: 2,
    title: "See it instantly",
    body: "Inspect your structured data grid, sort column records, and search fields instantly with zero lag.",
    icon: (
      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
        <line x1="9" y1="3" x2="9" y2="21" />
        <line x1="15" y1="3" x2="15" y2="21" />
        <line x1="3" y1="9" x2="21" y2="9" />
        <line x1="3" y1="15" x2="21" y2="15" />
      </svg>
    ),
  },
  {
    num: 3,
    title: "Export or move on",
    body: "Apply filters, download clean row selections as a fresh CSV, or close the page safely.",
    icon: (
      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
        <polyline points="7 10 12 15 17 10" />
        <line x1="12" y1="15" x2="12" y2="3" />
      </svg>
    ),
  },
];

const faqs: FaqItem[] = [
  {
    question: "What is the difference between CSV and TSV spreadsheet formats?",
    answer: "CSV (Comma Separated Values) separates columns using commas (,), while TSV (Tab Separated Values) uses tab characters. TSV is often preferred for programming and database exports because tab characters rarely appear in natural text fields.",
  },
  {
    question: "Why does my CSV file look messy or have misaligned columns?",
    answer: "This usually happens when the file uses a non-standard column delimiter (such as semicolons or pipes) or contains unescaped commas inside text fields. Our viewer automatically detects common separators to align your columns correctly.",
  },
  {
    question: "How can I open large CSV files without freezing my computer?",
    answer: "Heavy spreadsheet apps like Excel can lag when loading large files. FileViewerHub uses optimized, client-side virtualized rendering grids that only render the rows visible on screen, loading massive datasets up to 200MB smoothly.",
  },
  {
    question: "Can I sort, search, and filter data columns using this online viewer?",
    answer: "Yes. You can search the entire spreadsheet from the search bar, filter rows dynamically based on cell values, and sort records by clicking column headers. All processing runs inside your local browser memory.",
  },
  {
    question: "How does this viewer handle malformed rows or mismatched column counts?",
    answer: "The parser inspects the schema based on the top header row. If a row contains extra or missing fields, it is padded or split safely to ensure the visual grid structure remains aligned without breaking.",
  },
  {
    question: "Is it safe to open confidential business spreadsheet files on this site?",
    answer: "Yes. Unlike cloud converters that upload spreadsheets to remote servers, FileViewerHub parses everything client-side using JavaScript. Your sensitive customer records, logs, and financial tables never leave your local machine.",
  },
  {
    question: "Can I save my filtered data back to a CSV file?",
    answer: "Yes. After applying search terms or row filters, you can select the clean rows and click the export button to download the filtered table back to your device as a standard, comma-delimited spreadsheet.",
  },
  {
    question: "Why should I use this viewer instead of Google Sheets or Microsoft Excel?",
    answer: "Our viewer requires no account registrations, license installations, or file uploads. It offers a fast, zero-delay way to inspect spreadsheet tables on any operating system, including mobile phones.",
  },
];

const stickySections = [
  { id: "how-to-open", label: "How to open" },
  { id: "what-is-csv", label: "What is CSV" },
  { id: "features", label: "Features" },
  { id: "what-you-can-view", label: "What you can view" },
  { id: "without-excel", label: "Without Excel" },
  { id: "view-sample", label: "Sample file" },
  { id: "programs", label: "Programs" },
  { id: "csv-vs-tsv", label: "Compare" },
  { id: "is-safe", label: "Is it safe" },
  { id: "faq", label: "FAQ" }
];

const csvFacts = [
  { dt: "Extension", dd: ".csv, .tsv" },
  { dt: "Full name", dd: "Comma / Tab Separated Values" },
  { dt: "Category", dd: "Structured Tabular Data" },
  { dt: "Delimiter", dd: "Commas, Tabs, Semicolons" },
  { dt: "Mime type", dd: "text/csv, text/tab-separated-values" },
  { dt: "Encoding", dd: "UTF-8, ASCII" },
  { dt: "Related", dd: "JSON, XML, Excel, SQLite" }
];

const whatYouCanViewItems = [
  "Handles large datasets easily inside browser memory",
  "Automatic delimiter detection (commas, tabs, semicolons)",
  "Fully scrollable, responsive column header grid matching standard database layouts",
  "Instant local record search and text filters"
];

const programs = [
  "Microsoft Excel (Windows & macOS)",
  "Google Sheets (Online)",
  "LibreOffice Calc (Cross-platform)",
  "Notepad / Text Editors (for raw inspection)",
  "FileViewerHub (online, no install)"
];

export default function CsvViewerPage() {
  return (
    <CsvViewerClient
      viewerName="CSV Viewer"
      fileExtension=".csv,.tsv"
      fileFormatName="CSV Spreadsheet"
      heroTitle="Free Online CSV Viewer"
      description="Open, search, and filter CSV or TSV spreadsheet files privately in your browser. Automatic delimiter detection and fast data grid previews with no lag."
      trustBadges={["No signup", "Local processing", "Files stay local", "Opens without Excel"]}
      dropZoneAcceptText="Drop your CSV or TSV spreadsheet here"
      dropZoneSubText="or choose a .csv/.tsv file from your device"
      dropZoneIcon="table"
      formatsTags={[".CSV", ".TSV", "Spreadsheet"]}
      howItWorksSteps={steps}
      faqs={faqs}
      ctaText="Drop your .csv or .tsv file above to inspect, search, and filter spreadsheet data privately in your browser."
      ctaButtonText="Open Spreadsheet"
      stickySections={stickySections}
      sampleFile={{
        label: "Try Sample CSV",
        url: "/samples/csv/sample-spreadsheet.csv",
        filename: "sample-spreadsheet.csv",
        mimeType: "text/csv"
      }}
    >
      <section id="what-is-csv" className="py-[36px] md:py-12 bg-surface border-b border-outline-variant/10">
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            What is a CSV or TSV file?
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-start">
            <div className="md:col-span-2 space-y-6">
              <div className="bg-primary/5 border-l-4 border-primary rounded-r-xl p-5 md:p-6">
                <p className="text-on-surface font-medium text-base md:text-lg leading-relaxed m-0">
                  CSV (Comma Separated Values) and TSV (Tab Separated Values) are light text-based file formats widely used for sharing databases and tabular datasets between different systems.
                </p>
              </div>
              <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
                Because they store tables as plain text lines, they are highly compatible and can be parsed by virtually any program. However, opening huge CSV datasets in standard text editors can result in freeze-ups or broken layout formatting.
              </p>
              <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
                Our online spreadsheet viewer resolves this by parsing the files locally in your browser memory and displaying them inside an optimized virtualized data grid similar to a SQL database.
              </p>
            </div>
            <QuickFacts title="SPREADSHEET QUICK FACTS" facts={csvFacts} />
          </div>
        </div>
      </section>

      <section id="features" className="py-[36px] md:py-12 bg-surface-container-low border-b border-outline-variant/10">
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            Powerful Client-Side CSV Tools
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            FileViewerHub processes your spreadsheet files inside your browser for instant viewing, multi-column search, and safe CSV/TSV data filter without compromising your privacy.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 md:gap-6">
            <div className="relative py-8 px-6 bg-surface-container-lowest border border-outline-variant/30 rounded-2xl shadow-sm">
              <span className="absolute top-6 right-6 text-[2.2rem] font-bold leading-none text-on-surface-variant/10 select-none pointer-events-none">
                1
              </span>
              <span className="inline-grid place-items-center w-[52px] h-[52px] rounded-xl bg-primary/10 text-primary mb-4">
                <MdLayers className="text-2xl select-none" />
              </span>
              <h3 className="text-lg md:text-[1.125rem] font-semibold tracking-tight text-on-surface leading-snug">
                Automatic Delimiter Auto-Detection
              </h3>
              <p className="mt-2 text-sm text-on-surface-variant leading-relaxed">
                Spreadsheets use various separating characters depending on their source. Our smart parser auto-detects commas, tabs, semicolons, and pipes on the fly, rendering structured tables correctly without manual format configurations.
              </p>
            </div>
            <div className="relative py-8 px-6 bg-surface-container-lowest border border-outline-variant/30 rounded-2xl shadow-sm">
              <span className="absolute top-6 right-6 text-[2.2rem] font-bold leading-none text-on-surface-variant/10 select-none pointer-events-none">
                2
              </span>
              <span className="inline-grid place-items-center w-[52px] h-[52px] rounded-xl bg-primary/10 text-primary mb-4">
                <MdSearch className="text-2xl select-none" />
              </span>
              <h3 className="text-lg md:text-[1.125rem] font-semibold tracking-tight text-on-surface leading-snug">
                Zero-Lag Virtualized Rendering
              </h3>
              <p className="mt-2 text-sm text-on-surface-variant leading-relaxed">
                Avoid the slow launch times of traditional office suites. By implementing virtualized rendering grids, only the rows currently visible on your screen are rendered. This allows you to scroll through databases with thousands of rows without system lag.
              </p>
            </div>

            {/* Feature 3 */}
            <div className="relative py-8 px-6 bg-surface-container-lowest border border-outline-variant/30 rounded-2xl shadow-sm">
              <span className="absolute top-6 right-6 text-[2.2rem] font-bold leading-none text-on-surface-variant/10 select-none pointer-events-none">
                3
              </span>
              <span className="inline-grid place-items-center w-[52px] h-[52px] rounded-xl bg-primary/10 text-primary mb-4">
                <MdShield className="text-2xl select-none" />
              </span>
              <h3 className="text-lg md:text-[1.125rem] font-semibold tracking-tight text-on-surface leading-snug">
                Browser-Based Search and Filter
              </h3>
              <p className="mt-2 text-sm text-on-surface-variant leading-relaxed">
                Perform complex operations in real time. Use the top query bar to scan all columns, sort rows alphabetically or numerically, and filter out mismatched records. All filtering executes inside your browser, protecting business data privacy.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section id="what-you-can-view" className="py-[36px] md:py-12 bg-surface border-b border-outline-variant/10">
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            What you can view inside a CSV / TSV file
          </h2>
          <FeaturesList items={whatYouCanViewItems} />
          <p className="text-on-surface-variant text-xs mt-6 opacity-80 italic">
            FileViewerHub's viewer loads rows in batches to maintain high performance. Columns are automatically mapped based on the top header row.
          </p>
        </div>
      </section>

      <section id="without-excel" className="py-[36px] md:py-12 bg-surface-container-low border-b border-outline-variant/10">
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-4">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            Open CSV files without Microsoft Excel
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            You do not need Excel, Office, or Google Sheets to inspect raw data tables. FileViewerHub parses and displays tables instantly on any PC, Mac, Linux machine, or mobile browser without requiring software licenses.
          </p>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            This is helpful when you receive quick export reports and need to check contents, values, or header alignments instantly.
          </p>
        </div>
      </section>

      <section id="programs" className="py-[36px] md:py-12 bg-surface border-b border-outline-variant/10">
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            What programs open CSV & TSV files?
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            CSV and TSV files are universally recognized and can be imported or viewed by:
          </p>
          <ProgramsList programs={programs} />
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            If you need advanced chart plotting, complete workbook formulas, or pivot table summaries, dedicated tools like Google Sheets or Microsoft Excel are ideal. FileViewerHub is optimized for quick, private, lightweight reading.
          </p>
        </div>
      </section>

      <section id="csv-vs-tsv" className="py-[36px] md:py-12 bg-surface-container-low border-b border-outline-variant/10">
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-4">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            CSV vs TSV: what’s the difference?
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            CSV and TSV are highly related formats but use different field separators.
          </p>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            <strong>CSV:</strong> Uses a comma (,) as the column separator. Because commas are also frequently used inside text sentences, cells with text values often need to be quoted (e.g. \"Doe, John\") to prevent columns from splitting incorrectly.
          </p>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            <strong>TSV:</strong> Uses a tab character (\\t) to separate columns. Since tab characters are rarely present inside standard text fields, TSV files are less prone to column split bugs and are generally cleaner to parse.
          </p>
        </div>
      </section>

      <section id="is-safe" className="py-[36px] md:py-12 bg-surface border-b border-outline-variant/10">
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-4">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            Is it safe to open CSV spreadsheet files online?
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            Spreadsheets frequently store highly sensitive employee data, financial balances, passwords, or customer databases. Uploading these to cloud converters is a significant privacy risk.
          </p>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            FileViewerHub ensures absolute privacy by processing all spreadsheet calculations locally inside browser sandbox memory. Your data never leaves your computer.
          </p>
          <SecurityNote
            text="Avoid uploading or viewing files from untrusted sources. Some CSV files can contain formulas designed to trigger macros when exported to Microsoft Excel."
          />
        </div>
      </section>
    </CsvViewerClient>
  );
}
