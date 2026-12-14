import DbfViewerClient from "@/components/viewers/DbfViewerClient";
import { StepItem, FaqItem } from "@/components/shared/ViewerPageLayout";
import QuickFacts from "@/components/shared/QuickFacts";
import FeaturesList from "@/components/shared/FeaturesList";
import ProgramsList from "@/components/shared/ProgramsList";
import SecurityNote from "@/components/shared/SecurityNote";
import Link from "next/link";

import { MdLayers, MdSearch, MdShield } from "react-icons/md";

export const metadata = {
  title: {
    absolute:
      "Free DBF Viewer – Open & Export DBF Files Online | FileViewerHub",
  },
  description:
    "Open DBF files online. Inspect fields, search records, view deleted entries and export DBF data to CSV privately in your browser.",
  alternates: {
    canonical: "https://fileviewerhub.com/dbf-viewer",
  },
  openGraph: {
    title: "Free DBF Viewer – Open & Export DBF Files Online | FileViewerHub",
    description:
      "Open DBF files online. Inspect fields, search records, view deleted entries and export DBF data to CSV privately in your browser.",
    url: "https://fileviewerhub.com/dbf-viewer",
    siteName: "FileViewerHub",
    type: "website",
    images: [
      {
        url: "https://fileviewerhub.com/default-social-preview-dark.webp",
        width: 1200,
        height: 630,
        alt: "Online DBF database table viewer displaying fields and records in the browser",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Free DBF Viewer – Open & Export DBF Files Online | FileViewerHub",
    description:
      "Open DBF files online. Inspect fields, search records, view deleted entries and export DBF data to CSV privately in your browser.",
    images: ["https://fileviewerhub.com/default-social-preview-dark.webp"],
  },
};

const steps: StepItem[] = [
  {
    num: 1,
    title: "Drop your file",
    body: "Upload your .dbf table file. Add matching memo or encoding companion files when the database requires them.",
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
    title: "Inspect the records",
    body: "FileViewerHub reads the table structure locally and displays its fields and records in a searchable browser-based grid.",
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
    body: "Filter the records and export the data to CSV or JSON without modifying or uploading the original DBF file.",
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
    question: "What is a DBF file?",
    answer:
      "A DBF file is a database table file associated with dBASE and related xBase systems. It stores structured fields and fixed-format records in a binary layout. DBF files are often found in older business, accounting, inventory and GIS workflows, and some memo values are stored in separate companion files.",
  },
  {
    question: "How can I open a DBF file without dBASE or FoxPro?",
    answer:
      "You can open supported DBF files directly in your browser with FileViewerHub. Drop your .dbf file onto the upload area, add matching companion files when required, and inspect the fields and records without installing dBASE, Visual FoxPro or database conversion software.",
  },
  {
    question: "Does FileViewerHub upload my DBF file?",
    answer:
      "No. Supported DBF files are parsed locally inside your browser using a Web Worker. The file contents are not uploaded to FileViewerHub servers for standard viewing, and nothing is sent over the network while the table is being inspected.",
  },
  {
    question: "Which DBF versions are supported?",
    answer:
      "FileViewerHub supports common dBASE III and dBASE IV table variants, and supported FoxPro / Visual FoxPro tables where the field types are handled by the parser. The viewer detects the DBF version byte and displays it. When an unsupported or partially supported version is detected, a warning is shown and safe metadata is still read where possible.",
  },
  {
    question: "Why do some characters appear incorrectly?",
    answer:
      "DBF character encoding varies between old systems and is not always self-explanatory. The viewer resolves encoding from a matching .cpg file, the DBF language-driver byte, or a safe default, and you can override it manually with the encoding selector. When replacement characters appear, try switching the encoding to Windows-1252, CP437 or CP850.",
  },
  {
    question: "What are DBT, FPT and CPG companion files?",
    answer:
      "DBT and FPT files are memo companion files that hold long text values referenced by memo fields in the DBF table. A CPG file contains the character encoding name used by the table. Companion files are optional unless the table contains memo fields, in which case the matching memo file is required to resolve those values.",
  },
  {
    question: "Can the viewer show deleted DBF records?",
    answer:
      "Yes. DBF records can be marked as deleted while remaining physically present in the table. The viewer excludes deleted records from the default view, shows the number of deleted records in the file summary, and provides a “Show deleted records” toggle and a status filter so you can inspect them. Deleted records are visually labelled and never restored or modified in the original file.",
  },
  {
    question: "Can I convert a DBF file to CSV?",
    answer:
      "Yes. After parsing, use the Export menu to download active, filtered or all parsed records as a CSV file. The export uses UTF-8 output, escapes commas, quotes and line breaks correctly, and protects the CSV from spreadsheet formula injection. The original DBF file is never overwritten.",
  },
  {
    question: "Can I export DBF records to JSON?",
    answer:
      "Yes. The Export menu includes options to download active or filtered records as a JSON file. Values are flattened consistently and unsupported values are labelled clearly rather than being silently converted.",
  },
  {
    question: "Why are some memo fields unavailable?",
    answer:
      "Memo values are stored in a separate .dbt or .fpt companion file. When a memo field exists but the required companion file is missing, the viewer shows “Memo file required” for those values and displays a warning. Add the matching companion file to resolve the memo text.",
  },
  {
    question: "Is a DBF file the same as a SQLite or DB file?",
    answer:
      "No. DBF is a flat binary table format associated with dBASE and xBase systems. SQLite is a full relational database file that can contain multiple tables, indexes and SQL structures. Files with a .db extension are handled by the SQLite Viewer when they contain valid SQLite databases, while .dbf files are handled separately by the DBF Viewer.",
  },
  {
    question: "Can I open large DBF files on a mobile device?",
    answer:
      "The viewer uses a Web Worker and a virtualized data grid so large tables can be browsed without freezing the page. Browser memory and device capabilities vary, so very large files may not open on every mobile device. When available memory is insufficient, the viewer stops safely and shows a helpful message.",
  },
];

const stickySections = [
  { id: "how-to-open", label: "How to open" },
  { id: "what-is-dbf", label: "What is DBF" },
  { id: "features", label: "Features" },
  { id: "what-you-can-view", label: "What you can view" },
  { id: "dbf-vs-csv", label: "DBF vs CSV" },
  { id: "without-dbase", label: "Without dBASE" },
  { id: "view-sample", label: "Sample file" },
  { id: "programs", label: "Programs" },
  { id: "is-safe", label: "Is it safe" },
  { id: "faq", label: "FAQ" },
];

const dbfFacts = [
  { dt: "Extension", dd: ".dbf" },
  { dt: "Full name", dd: "dBASE Database File" },
  { dt: "Category", dd: "Database Table" },
  { dt: "Structure", dd: "Header, field descriptors and fixed-length records" },
  { dt: "Common companion files", dd: ".dbt, .fpt, .cpg" },
  {
    dt: "Common data",
    dd: "Text, numbers, dates, logical values and memo references",
  },
  { dt: "Related formats", dd: "CSV, SQLite, Shapefile, FoxPro tables" },
  { dt: "Encoding", dd: "Varies by source and DBF version" },
];

const whatYouCanViewItems = [
  "DBF version information",
  "Last-update metadata from the header",
  "Field names, types, lengths and decimal definitions",
  "Active and deleted records",
  "Text, numeric, date and logical field values",
  "Memo values when a companion file is available",
  "Parsing warnings and encoding information",
  "Record counts and table summary",
];

const programs = [
  "dBASE",
  "Microsoft Visual FoxPro (legacy)",
  "LibreOffice Calc",
  "Microsoft Access (supported import workflows)",
  "GIS applications",
  "Database conversion utilities",
  "FileViewerHub (online, no install)",
];

export default function DbfViewerPage() {
  return (
    <DbfViewerClient
      viewerName="DBF Viewer"
      fileExtension=".dbf"
      fileFormatName="DBF Database Table"
      heroTitle="Free Online DBF Viewer"
      description="Open and inspect DBF database files privately in your browser. View table fields, search legacy records, identify deleted entries and export clean data to CSV without uploading your file."
      trustBadges={[
        "No signup",
        "Local processing",
        "Files stay on your device",
        "Opens without dBASE",
      ]}
      dropZoneAcceptText="Drop your DBF database file here"
      dropZoneSubText="Choose a .dbf file from your device. You can also add matching .dbt, .fpt or .cpg companion files when required."
      dropZoneIcon="database"
      formatsTags={[".DBF", ".DBT", ".FPT", ".CPG"]}
      howItWorksSteps={steps}
      faqs={faqs}
      ctaText="Drop your .dbf file above to inspect its fields, search records and export clean data privately in your browser."
      ctaButtonText="Open DBF File"
      stickySections={stickySections}
      sampleFile={{
        label: "Try Sample DBF",
        url: "/samples/dbf/sample-legacy-records.dbf",
        filename: "sample-legacy-records.dbf",
        mimeType: "application/octet-stream",
      }}
    >
      {/* What is a DBF file? */}
      <section
        id="what-is-dbf"
        className="py-[36px] md:py-12 bg-surface border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            What is a DBF file?
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-start">
            <div className="md:col-span-2 space-y-6">
              <div className="bg-primary/5 border-l-4 border-primary rounded-r-xl p-5 md:p-6">
                <p className="text-on-surface font-medium text-base md:text-lg leading-relaxed m-0">
                  A DBF file is a database table file associated with dBASE and
                  related xBase systems. It stores structured fields and
                  fixed-format records in a binary layout that includes a
                  header, field descriptors and one row per record.
                </p>
              </div>
              <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
                DBF files are often found in older business, accounting,
                inventory and GIS workflows. Different DBF versions may support
                different field types, and some memo values are stored in
                separate companion files (.dbt or .fpt). Character encoding may
                vary between old systems.
              </p>
              <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
                DBF is different from SQLite even though both can store
                structured data. SQLite is a full relational database file that
                can contain multiple tables, indexes and SQL structures, while a
                DBF file is a flat table.
              </p>
            </div>
            <QuickFacts title="DBF FILE – QUICK FACTS" facts={dbfFacts} />
          </div>
        </div>
      </section>

      {/* Feature Highlights */}
      <section
        id="features"
        className="py-[36px] md:py-12 bg-surface-container-low border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            Powerful client-side DBF tools
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            FileViewerHub processes your DBF tables inside your browser for
            instant field inspection, record search and private export without
            compromising your privacy.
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
                Schema and Field Inspector
              </h3>
              <p className="mt-2 text-sm text-on-surface-variant leading-relaxed">
                Inspect field names, types, lengths, decimal settings and table
                metadata before exporting records. Unsupported field types are
                labelled clearly instead of being silently converted.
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
                Encoding and Deleted-Record Controls
              </h3>
              <p className="mt-2 text-sm text-on-surface-variant leading-relaxed">
                Change the text encoding when legacy characters appear
                incorrectly and inspect records marked as deleted. The viewer
                detects active and deleted record markers and labels them
                clearly.
              </p>
            </div>

            <div className="relative py-8 px-6 bg-surface-container-lowest border border-outline-variant/30 rounded-2xl shadow-sm">
              <span className="absolute top-6 right-6 text-[2.2rem] font-bold leading-none text-on-surface-variant/10 select-none pointer-events-none">
                3
              </span>
              <span className="inline-grid place-items-center w-[52px] h-[52px] rounded-xl bg-primary/10 text-primary mb-4">
                <MdShield className="text-2xl select-none" />
              </span>
              <h3 className="text-lg md:text-[1.125rem] font-semibold tracking-tight text-on-surface leading-snug">
                Private Browser-Based Export
              </h3>
              <p className="mt-2 text-sm text-on-surface-variant leading-relaxed">
                Search, filter and export DBF records to CSV or JSON without
                sending the database to a server. Exports use UTF-8 output and
                are protected from spreadsheet formula injection.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* What you can view */}
      <section
        id="what-you-can-view"
        className="py-[36px] md:py-12 bg-surface border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            What you can view inside a DBF file
          </h2>
          <FeaturesList items={whatYouCanViewItems} />
          <p className="text-on-surface-variant text-xs mt-6 opacity-80 italic">
            Only functionality that has been implemented is listed above. Memo
            values require the matching companion file.
          </p>
        </div>
      </section>

      {/* DBF vs CSV and SQLite */}
      <section
        id="dbf-vs-csv"
        className="py-[36px] md:py-12 bg-surface-container-low border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-4">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            DBF versus CSV and SQLite
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            <strong>DBF</strong> is a binary table format that contains field
            definitions and fixed-length records. It may use legacy encodings,
            may depend on memo companion files, and is common in legacy systems
            and GIS datasets.
          </p>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            <strong>CSV</strong> is a plain-text tabular format. It does not
            reliably preserve database field types and is easier to exchange
            between modern applications. See the{" "}
            <Link
              href="/csv-viewer"
              className="text-primary hover:text-primary-container no-underline font-semibold"
            >
              CSV Viewer
            </Link>
            .
          </p>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            <strong>SQLite</strong> is a full relational database file that can
            contain multiple tables, indexes and SQL structures, and is
            different from a flat DBF table. See the{" "}
            <Link
              href="/sqlite-viewer"
              className="text-primary hover:text-primary-container no-underline font-semibold"
            >
              SQLite Viewer
            </Link>
            .
          </p>
        </div>
      </section>

      {/* Open without dBASE */}
      <section
        id="without-dbase"
        className="py-[36px] md:py-12 bg-surface border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-4">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            Open DBF files without installing dBASE or FoxPro
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            You can inspect supported DBF tables without installing dBASE,
            Visual FoxPro, Microsoft Access, LibreOffice, GIS software or
            database conversion software. FileViewerHub reads the table
            structure locally in your browser.
          </p>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            FileViewerHub is intended for quick, private inspection and export,
            not as a complete replacement for professional DBF editing or
            database-management software.
          </p>
        </div>
      </section>

      {/* Programs that open DBF files */}
      <section
        id="programs"
        className="py-[36px] md:py-12 bg-surface-container-low border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            Programs that open DBF files
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            DBF files can be opened by several desktop applications depending on
            the DBF version and field types. Compatibility varies between
            programs and DBF variants.
          </p>
          <ProgramsList programs={programs} />
        </div>
      </section>

      {/* Is it safe */}
      <section
        id="is-safe"
        className="py-[36px] md:py-12 bg-surface border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-4">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            Is it safe to open a DBF file online?
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            Supported DBF files are parsed inside browser memory and are not
            uploaded to FileViewerHub servers for standard viewing. The file is
            read on your device and processed inside your browser using a Web
            Worker.
          </p>
          <SecurityNote text="DBF files may contain private business, financial, employee, customer, inventory or location data. Only open files from sources you trust, and review exported records before sharing them." />
        </div>
      </section>
    </DbfViewerClient>
  );
}
