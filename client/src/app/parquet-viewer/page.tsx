import ParquetViewerClient from "@/components/viewers/ParquetViewerClient";
import { StepItem, FaqItem } from "@/components/shared/ViewerPageLayout";
import QuickFacts from "@/components/shared/QuickFacts";
import FeaturesList from "@/components/shared/FeaturesList";
import ProgramsList from "@/components/shared/ProgramsList";
import SecurityNote from "@/components/shared/SecurityNote";

import { MdLayers, MdSearch, MdShield } from "react-icons/md";

export const metadata = {
  title: {
    absolute: "Free Parquet Viewer – Query Parquet Online | FileViewerHub",
  },
  description:
    "Open Parquet files online. Inspect schema and row groups, query records with SQL and export selected data privately in your browser.",
  alternates: {
    canonical: "https://fileviewerhub.com/parquet-viewer",
  },
  openGraph: {
    title: "Free Parquet Viewer – Query Parquet Online | FileViewerHub",
    description:
      "Open Parquet files online. Inspect schema and row groups, query records with SQL and export selected data privately in your browser.",
    url: "https://fileviewerhub.com/parquet-viewer",
    siteName: "FileViewerHub",
    type: "website",
    images: [
      {
        url: "https://fileviewerhub.com/parquet-viewer-online-dark.webp",
        width: 1200,
        height: 630,
        alt: "Apache Parquet viewer showing schema, row groups and SQL query results in the browser",
      },
    ],
  },
  twitter: {
    card: "summary_large_image" as const,
    title: "Free Parquet Viewer – Query Parquet Online | FileViewerHub",
    description:
      "Open Parquet files online. Inspect schema and row groups, query records with SQL and export selected data privately in your browser.",
  },
  robots: { index: true, follow: true },
};

const steps: StepItem[] = [
  {
    num: 1,
    title: "Drop your Parquet file",
    body: "Choose a .parquet file from your device or drag it into the upload area.",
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
    title: "Inspect the data",
    body: "FileViewerHub reads the schema and metadata locally, then displays a limited record preview in a searchable, virtualized table.",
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
        <rect width="18" height="18" x="3" y="3" rx="2" />
        <path d="M21 9H3" />
        <path d="M21 15H3" />
        <path d="M12 3v18" />
      </svg>
    ),
  },
  {
    num: 3,
    title: "Query or export",
    body: "Use read-only SQL, filters or column selection, then export the required records without modifying the source file.",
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
        <path d="M12 22c5.523 0 10-2.239 10-5V7c0-2.761-4.477-5-10-5S2 4.239 2 7v10c0 2.761 4.477 5 10 5z" />
        <path d="M22 7c0 2.761-4.477 5-10 5S2 9.761 2 7" />
        <path d="M6 17v-4" />
        <path d="M12 17v-4" />
        <path d="M18 17v-4" />
      </svg>
    ),
  },
];

const faqs: FaqItem[] = [
  {
    question: "What is a Parquet file?",
    answer:
      "Apache Parquet is a column-oriented binary file format designed for efficient analytics. It stores values by column rather than as plain-text rows, and commonly includes compression, encoding, schema metadata and row-group statistics.",
  },
  {
    question: "How can I open a Parquet file online?",
    answer:
      "Drop your .parquet file into the upload area on this page. FileViewerHub reads the schema and metadata locally in your browser using DuckDB-Wasm, then displays a record preview you can search, filter and query.",
  },
  {
    question: "Does FileViewerHub upload my Parquet file?",
    answer:
      "No. Your Parquet file is registered in a browser-local DuckDB-Wasm session. File contents, SQL queries and query results are not uploaded for standard viewing. All processing happens in your browser.",
  },
  {
    question: "Can I view Parquet records without Python or pandas?",
    answer:
      "Yes. FileViewerHub opens Parquet files directly in your browser without requiring Python, pandas, PyArrow, Apache Spark, Java or any command-line tools.",
  },
  {
    question: "Can the viewer show the Parquet schema?",
    answer:
      "Yes. The Schema tab displays field names, DuckDB types and nullability. Where available, raw Parquet schema metadata from the file footer is also shown.",
  },
  {
    question: "What is a Parquet row group?",
    answer:
      "A row group is an independently readable horizontal partition of a Parquet file. Each row group contains one column chunk for every column, and column chunks contain data pages. Row groups allow query engines to skip irrelevant data.",
  },
  {
    question: "Can I run SQL on a Parquet file?",
    answer:
      "Yes. The SQL tab provides a read-only SQL workspace powered by DuckDB-Wasm. You can filter, group and aggregate records against the parquet_data view. INSERT, UPDATE, DELETE, COPY, ATTACH and extension loading are blocked.",
  },
  {
    question: "Can SQL modify the original Parquet file?",
    answer:
      "No. The SQL workspace is strictly read-only. It queries an in-memory view of your file and cannot modify, overwrite or delete the original Parquet file on your device.",
  },
  {
    question: "Can I convert Parquet to CSV?",
    answer:
      "Yes. Use the Export menu to export the current filtered view or query results as CSV. The export is generated locally in your browser and downloaded to your device.",
  },
  {
    question: "Can I export query results as Parquet?",
    answer:
      "Yes. The Export menu includes an option to export query results as a new Parquet file using Snappy compression. The exported file is a new file and may differ in metadata and row-group layout from the original.",
  },
  {
    question: "Does the viewer support nested lists and structs?",
    answer:
      "Yes. Nested values such as lists, structs and maps are displayed as JSON-style text in the data grid. The viewer preserves the structure without interpreting it as HTML.",
  },
  {
    question: "Why are some large integers displayed as text?",
    answer:
      "Values outside JavaScript's safe integer range (2^53 - 1) are displayed as text to preserve exact precision. This applies to 64-bit and unsigned 64-bit integers. The exact value is preserved for copying and export.",
  },
  {
    question: "Why are some column statistics missing?",
    answer:
      "Parquet column statistics are optional. Some files omit statistics, distinct counts or min/max values entirely. When statistics are not included in the file, the viewer shows 'Not available' rather than fabricating values.",
  },
  {
    question: "Why can't my encrypted Parquet file be opened?",
    answer:
      "If your file uses Parquet modular encryption, FileViewerHub cannot open encrypted columns or encrypted footers without the required key. The viewer detects the encryption indicator and displays a message explaining that a decryption key is required.",
  },
  {
    question: "Can I view a very large Parquet file on mobile?",
    answer:
      "Large-file support depends on the file's schema, row groups, selected columns, query and available browser memory. On mobile, we recommend selecting fewer columns, using a filter or SQL with a LIMIT to reduce memory usage.",
  },
  {
    question: "Is Parquet the same as CSV?",
    answer:
      "No. Parquet is a columnar binary format with embedded schema, compression and row-group metadata. CSV is a plain-text row format. Parquet is more efficient for analytics; CSV is more human-readable and widely used for spreadsheet exchange.",
  },
  {
    question: "What compression codecs are supported?",
    answer:
      "Support depends on the DuckDB-Wasm build. Common codecs such as Snappy and GZIP are typically supported. If a file uses an unsupported codec, the viewer displays a message explaining the limitation.",
  },
  {
    question: "Why does a binary column show hexadecimal data?",
    answer:
      "Binary and BLOB values are treated as untrusted binary data. The viewer shows the byte length and a short hexadecimal preview rather than interpreting the bytes as text or an image. This prevents accidental execution or misinterpretation.",
  },
];

const stickySections = [
  { id: "how-to-open", label: "How to open" },
  { id: "what-is-parquet", label: "What is Parquet" },
  { id: "features", label: "Features" },
  { id: "what-you-can-inspect", label: "What you can inspect" },
  { id: "schema-rowgroups", label: "Schema & Row Groups" },
  { id: "sql-queries", label: "SQL queries" },
  { id: "parquet-vs-csv", label: "Parquet vs CSV" },
  { id: "without-python", label: "Without Python" },
  { id: "programs", label: "Programs" },
  { id: "is-safe", label: "Is it safe" },
  { id: "view-sample", label: "Sample file" },
  { id: "faq", label: "FAQ" },
];

const parquetFacts = [
  { dt: "Extension", dd: ".parquet" },
  { dt: "Optional alias", dd: ".parq" },
  { dt: "Full name", dd: "Apache Parquet" },
  { dt: "Category", dd: "Columnar Data" },
  {
    dt: "Structure",
    dd: "Columns organized into row groups, column chunks and pages",
  },
  {
    dt: "Common uses",
    dd: "Analytics, data engineering, machine learning and data lakes",
  },
  {
    dt: "Common data",
    dd: "Numbers, text, dates, timestamps, decimals, lists, structs and maps",
  },
  { dt: "Compression", dd: "Varies by file and writer" },
  {
    dt: "Metadata",
    dd: "Schema, row groups, column statistics and optional custom key-value data",
  },
  { dt: "Related formats", dd: "CSV, JSONL, Apache Arrow, ORC and Avro" },
];

const features = [
  "Open Apache Parquet files locally",
  "Inspect Parquet schema and field types",
  "View row groups and column chunks",
  "Preview records in a virtualized data grid",
  "Run read-only SQL queries with DuckDB-Wasm",
  "Search, filter and sort columnar data",
  "Select and project specific columns",
  "Export to CSV, JSON, JSONL or Parquet",
  "Inspect nested lists, structs and maps",
  "View binary values as hexadecimal previews",
  "Preserve exact 64-bit integer and Decimal precision",
  "No signup, no upload, files stay on your device",
];

const programs = [
  "DuckDB",
  "Python with pandas or PyArrow",
  "Apache Spark",
  "R data tools",
  "Data-engineering platforms",
  "SQL analytics tools",
  "Compatible editor extensions",
  "FileViewerHub (online, no install)",
];

export default function ParquetViewerPage() {
  return (
    <ParquetViewerClient
      viewerName="Parquet Viewer"
      fileExtension=".parquet,.parq"
      fileFormatName="Apache Parquet"
      heroTitle="Free Online Parquet Viewer"
      description="Open and inspect Apache Parquet files directly in your browser. Preview records, explore the schema and row groups, run read-only SQL queries and export selected data without uploading your file."
      trustBadges={[
        "No signup",
        "Local browser processing",
        "Schema and row-group inspection",
        "Read-only SQL queries",
      ]}
      dropZoneAcceptText="Drop your Parquet file here"
      dropZoneSubText="Choose a .parquet file from your device to inspect its schema, preview records and query the data locally in your browser."
      dropZoneIcon="database"
      formatsTags={[".PARQUET", ".PARQ", "Columnar Data"]}
      howItWorksSteps={steps}
      faqs={faqs}
      ctaText="Drop your .parquet file above to explore its schema, preview records and run read-only SQL queries privately in your browser."
      ctaButtonText="Open Parquet File"
      stickySections={stickySections}
      sampleFile={{
        label: "Try Sample Parquet",
        url: "/samples/parquet/sample-analytics.parquet",
        filename: "sample-analytics.parquet",
        mimeType: "application/vnd.apache.parquet",
      }}
    >
      {/* What is a Parquet file? */}
      <section
        id="what-is-parquet"
        className="py-[36px] md:py-12 bg-surface border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            What is a Parquet file?
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-start">
            <div className="md:col-span-2 space-y-6">
              <div className="bg-primary/5 border-l-4 border-primary rounded-r-xl p-5 md:p-6">
                <p className="text-on-surface font-medium text-base md:text-lg leading-relaxed m-0">
                  Apache Parquet is a column-oriented data file format designed
                  for efficient analytics. It stores values by column rather
                  than as plain-text rows, enabling fast column selection and
                  built-in compression.
                </p>
              </div>
              <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
                A Parquet file can be divided into row groups. Each row group
                contains column chunks, and each column chunk contains pages.
                The file metadata describes the schema, data locations and
                optional statistics.
              </p>
              <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
                Parquet can store primitive types (integers, floats, strings,
                dates) and nested types (lists, structs, maps). It is commonly
                used in analytics, data engineering, machine learning and
                data-lake workflows. Parquet is not a normal spreadsheet file
                and differs from CSV and JSONL.
              </p>
              <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
                Because of its columnar layout, Parquet is highly optimized for queries that process large volumes of data but only need a subset of columns. Analytical engines can read only the specific columns requested, which dramatically reduces disk I/O and accelerates query execution times compared to row-based formats.
              </p>
              <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
                Furthermore, Parquet applies advanced encoding and compression schemes on a per-column basis. Since data within a single column often shares the same type and has high repetition, algorithms like Snappy or Zstd achieve exceptional compression ratios, significantly reducing storage costs and network bandwidth usage.
              </p>
            </div>
            <QuickFacts
              title="PARQUET FILE – QUICK FACTS"
              facts={parquetFacts}
            />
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
            Powerful client-side Parquet tools
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            FileViewerHub processes your Parquet files inside your browser using
            DuckDB-Wasm for schema inspection, record preview and restricted
            local SQL queries without compromising your privacy.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 md:gap-6">
            {/* Feature 1 */}
            <div className="relative py-8 px-6 bg-surface-container-lowest border border-outline-variant/30 rounded-2xl shadow-sm">
              <span className="absolute top-6 right-6 text-[2.2rem] font-bold leading-none text-on-surface-variant/10 select-none pointer-events-none">
                1
              </span>
              <span className="inline-grid place-items-center w-[52px] h-[52px] rounded-xl bg-primary/10 text-primary mb-4">
                <MdLayers className="text-2xl select-none" />
              </span>
              <h3 className="text-lg md:text-[1.125rem] font-semibold tracking-tight text-on-surface leading-snug">
                Schema and Metadata Explorer
              </h3>
              <p className="mt-2 text-sm text-on-surface-variant leading-relaxed">
                Inspect field names, logical types, physical types, nullability,
                row groups, compression and column statistics. Explore the full
                Parquet schema tree and row-group layout.
              </p>
            </div>

            {/* Feature 2 */}
            <div className="relative py-8 px-6 bg-surface-container-lowest border border-outline-variant/30 rounded-2xl shadow-sm">
              <span className="absolute top-6 right-6 text-[2.2rem] font-bold leading-none text-on-surface-variant/10 select-none pointer-events-none">
                2
              </span>
              <span className="inline-grid place-items-center w-[52px] h-[52px] rounded-xl bg-primary/10 text-primary mb-4">
                <MdSearch className="text-2xl select-none" />
              </span>
              <h3 className="text-lg md:text-[1.125rem] font-semibold tracking-tight text-on-surface leading-snug">
                Read-Only SQL Queries
              </h3>
              <p className="mt-2 text-sm text-on-surface-variant leading-relaxed">
                Filter, group and aggregate Parquet records using a restricted
                local DuckDB-Wasm query workspace. External access, extension
                installation and data modification are blocked.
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
                Private Data Export
              </h3>
              <p className="mt-2 text-sm text-on-surface-variant leading-relaxed">
                Export filtered records or query results to CSV, JSON, JSONL or
                a new Parquet file without uploading the source dataset. All
                export processing happens locally in your browser.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* What you can inspect */}
      <section
        id="what-you-can-inspect"
        className="py-[36px] md:py-12 bg-surface border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            What you can inspect
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            The Parquet Viewer exposes file-level metadata, schema, row groups
            and column statistics. Availability depends on the uploaded file -
            some files omit optional statistics, indexes or key-value metadata.
          </p>
          <FeaturesList items={features} />
        </div>
      </section>

      {/* Schema and row groups */}
      <section
        id="schema-rowgroups"
        className="py-[36px] md:py-12 bg-surface-container-low border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            Explore Parquet schema and row groups
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-4">
              <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
                The schema identifies columns and nested fields. Physical and
                logical types may differ - for example, a physical INT32 can
                carry a logical DATE.
              </p>
              <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
                Row groups divide rows into independently readable sections.
                Each row group contains one column chunk for each column.
                Compression and statistics can differ by column chunk.
              </p>
              <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
                Metadata can help query engines avoid reading irrelevant data.
                Some files omit optional statistics and indexes.
              </p>
            </div>
            <div className="bg-surface rounded-2xl border border-outline-variant/30 p-5 md:p-6">
              <pre className="text-xs font-mono text-on-surface-variant leading-relaxed overflow-x-auto">
                {`Parquet file
├── File metadata
├── Row group 1
│   ├── Column chunk A
│   ├── Column chunk B
│   └── Column chunk C
└── Row group 2
    ├── Column chunk A
    ├── Column chunk B
    └── Column chunk C`}
              </pre>
            </div>
          </div>
        </div>
      </section>

      {/* SQL queries */}
      <section
        id="sql-queries"
        className="py-[36px] md:py-12 bg-surface border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            Query Parquet files with SQL in your browser
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            The SQL workspace runs locally through DuckDB-Wasm. It is read-only,
            queries the application-owned{" "}
            <code className="font-mono text-primary">parquet_data</code> view,
            supports filtering, projection, grouping and aggregation, applies
            result limits, and blocks file access, extension installation and
            data modification. Queries and results are not sent to a server.
          </p>
          <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-2xl p-5 md:p-6 space-y-3">
            <pre className="text-xs font-mono text-on-surface leading-relaxed overflow-x-auto">{`SELECT * FROM parquet_data LIMIT 100;`}</pre>
            <pre className="text-xs font-mono text-on-surface leading-relaxed overflow-x-auto">{`SELECT category, COUNT(*) AS rows
FROM parquet_data
GROUP BY category
ORDER BY rows DESC;`}</pre>
            <pre className="text-xs font-mono text-on-surface leading-relaxed overflow-x-auto">{`SELECT * FROM parquet_data
WHERE amount > 100
LIMIT 500;`}</pre>
          </div>
          <p className="text-on-surface-variant text-xs leading-relaxed">
            SQL cannot modify the uploaded Parquet file. The workspace accepts
            one read-only statement at a time.
          </p>
        </div>
      </section>

      {/* Parquet vs CSV and JSONL */}
      <section
        id="parquet-vs-csv"
        className="py-[36px] md:py-12 bg-surface-container-low border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            Parquet versus CSV and JSONL
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            The best format depends on your workflow. Parquet is efficient for
            analytics; CSV is human-readable and widely exchanged; JSONL is
            common for logs and streaming data.
          </p>
          <div className="overflow-x-auto custom-scrollbar">
            <table className="w-full text-sm border border-outline-variant/30 rounded-xl overflow-hidden">
              <thead>
                <tr className="bg-surface-container-high border-b border-outline-variant">
                  <th className="px-4 py-3 text-left font-bold text-on-surface">
                    Feature
                  </th>
                  <th className="px-4 py-3 text-left font-bold text-on-surface">
                    Parquet
                  </th>
                  <th className="px-4 py-3 text-left font-bold text-on-surface">
                    CSV
                  </th>
                  <th className="px-4 py-3 text-left font-bold text-on-surface">
                    JSONL
                  </th>
                </tr>
              </thead>
              <tbody className="text-on-surface-variant">
                <tr className="border-b border-outline-variant/15">
                  <td className="px-4 py-2.5 font-semibold text-on-surface">
                    Storage
                  </td>
                  <td className="px-4 py-2.5">Columnar binary</td>
                  <td className="px-4 py-2.5">Plain text rows</td>
                  <td className="px-4 py-2.5">One JSON value per line</td>
                </tr>
                <tr className="border-b border-outline-variant/15">
                  <td className="px-4 py-2.5 font-semibold text-on-surface">
                    Schema
                  </td>
                  <td className="px-4 py-2.5">Embedded</td>
                  <td className="px-4 py-2.5">Usually inferred</td>
                  <td className="px-4 py-2.5">Usually inferred</td>
                </tr>
                <tr className="border-b border-outline-variant/15">
                  <td className="px-4 py-2.5 font-semibold text-on-surface">
                    Nested data
                  </td>
                  <td className="px-4 py-2.5">Supported</td>
                  <td className="px-4 py-2.5">Limited</td>
                  <td className="px-4 py-2.5">Supported</td>
                </tr>
                <tr className="border-b border-outline-variant/15">
                  <td className="px-4 py-2.5 font-semibold text-on-surface">
                    Compression
                  </td>
                  <td className="px-4 py-2.5">Built into column chunks</td>
                  <td className="px-4 py-2.5">External or none</td>
                  <td className="px-4 py-2.5">External or none</td>
                </tr>
                <tr className="border-b border-outline-variant/15">
                  <td className="px-4 py-2.5 font-semibold text-on-surface">
                    Human-readable
                  </td>
                  <td className="px-4 py-2.5">No</td>
                  <td className="px-4 py-2.5">Yes</td>
                  <td className="px-4 py-2.5">Yes</td>
                </tr>
                <tr className="border-b border-outline-variant/15">
                  <td className="px-4 py-2.5 font-semibold text-on-surface">
                    Analytics
                  </td>
                  <td className="px-4 py-2.5">Efficient column selection</td>
                  <td className="px-4 py-2.5">Often requires row scanning</td>
                  <td className="px-4 py-2.5">Often requires line parsing</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-semibold text-on-surface">
                    Typical use
                  </td>
                  <td className="px-4 py-2.5">Analytics and data pipelines</td>
                  <td className="px-4 py-2.5">Spreadsheet exchange</td>
                  <td className="px-4 py-2.5">Logs and streaming data</td>
                </tr>
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap gap-3">
            <a
              href="/csv-viewer"
              className="text-primary hover:text-primary-container text-sm font-semibold transition-colors"
            >
              CSV Viewer →
            </a>
            <span className="text-on-surface-variant/30">|</span>
            <a
              href="/jsonl-viewer"
              className="text-primary hover:text-primary-container text-sm font-semibold transition-colors"
            >
              JSONL Viewer →
            </a>
          </div>
        </div>
      </section>

      {/* Without Python */}
      <section
        id="without-python"
        className="py-[36px] md:py-12 bg-surface border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-4">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            Open Parquet files without Python, pandas or Spark
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            You can inspect supported Parquet files without installing Python,
            pandas, PyArrow, Apache Spark, Java, command-line tools, desktop
            database software or a cloud data warehouse.
          </p>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            FileViewerHub is designed for private inspection, light profiling,
            filtering and export. It is not a replacement for distributed
            processing systems when working with extremely large datasets or
            multi-file data lakes.
          </p>
        </div>
      </section>

      {/* Programs */}
      <section
        id="programs"
        className="py-[36px] md:py-12 bg-surface-container-low border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            Programs that open Parquet files
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            Several tools can open and process Parquet files depending on your
            environment. Not every tool supports every Parquet feature.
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
            Is it safe to open a Parquet file online?
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            The file is processed in browser memory. The file content is not
            uploaded for standard viewing. DuckDB-Wasm runs locally, SQL access
            is restricted to read-only queries, external file access is
            disabled, remote URL queries are blocked, arbitrary extensions are
            blocked, values are rendered as text, and binary content is not
            executed.
          </p>
          <SecurityNote text="Parquet files may contain customer records, financial information, analytics events, internal identifiers, model features or other confidential data. Only open files from sources you trust and review exported records before sharing them." />
        </div>
      </section>
    </ParquetViewerClient>
  );
}
