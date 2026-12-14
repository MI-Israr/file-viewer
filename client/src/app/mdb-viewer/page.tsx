import MdbViewerClient from "@/components/viewers/MdbViewerClient";
import {
  type StepItem,
  type FaqItem,
} from "@/components/shared/ViewerPageLayout";
import QuickFacts from "@/components/shared/QuickFacts";
import FeaturesList from "@/components/shared/FeaturesList";
import ProgramsList from "@/components/shared/ProgramsList";
import SecurityNote from "@/components/shared/SecurityNote";
import Link from "next/link";

import { MdLayers, MdSearch, MdShield } from "react-icons/md";

export const metadata = {
  title: {
    absolute: "Free MDB Viewer – Open MDB & ACCDB Files Online | FileViewerHub",
  },
  description:
    "Open MDB and ACCDB files online. Browse Microsoft Access tables, fields, records, queries and database metadata without installing Access.",
  alternates: {
    canonical: "https://fileviewerhub.com/mdb-viewer",
  },
  openGraph: {
    title: "Free MDB & ACCDB Viewer",
    description:
      "Open Microsoft Access database files and inspect supported tables, schema and records directly in your browser.",
    url: "https://fileviewerhub.com/mdb-viewer",
    siteName: "FileViewerHub",
    type: "website",
    images: [
      {
        url: "https://fileviewerhub.com/default-social-preview-dark.webp",
        width: 1200,
        height: 630,
        alt: "Online MDB and ACCDB database viewer displaying Access tables and records in the browser",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Free MDB Viewer – Open MDB & ACCDB Files Online | FileViewerHub",
    description:
      "Open MDB and ACCDB files online. Browse Microsoft Access tables, fields, records, queries and database metadata without installing Access.",
    images: ["https://fileviewerhub.com/default-social-preview-dark.webp"],
  },
};

const steps: StepItem[] = [
  {
    num: 1,
    title: "Drop your file",
    body: "Upload your .mdb or .accdb Microsoft Access database file. The file is read locally in your browser - it is not uploaded to any server.",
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
    title: "Inspect the database",
    body: "FileViewerHub reads the database catalog locally and lists supported tables, fields and records in a searchable browser-based grid.",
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
        <ellipse cx="12" cy="5" rx="9" ry="3" />
        <path d="M3 5v14c0 1.66 4.03 3 9 3s9-1.34 9-3V5" />
        <path d="M3 12c0 1.66 4.03 3 9 3s9-1.34 9-3" />
      </svg>
    ),
  },
  {
    num: 3,
    title: "Export or move on",
    body: "Preview records in bounded batches and export selected table data to CSV, JSON or JSONL without modifying or uploading the original database.",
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
    question: "What is an MDB file?",
    answer:
      "An MDB file is a Microsoft Access database file associated with older Access database formats (commonly Access 97 through Access 2003, using the Jet database engine). It may contain relational tables, fields, records, indexes, relationships, saved queries and other Access database objects. The MDB format family may also be used by other software, so not every MDB file was necessarily created by Microsoft Access.",
  },
  {
    question: "What is an ACCDB file?",
    answer:
      "An ACCDB file is the newer Microsoft Access database format introduced with Access 2007 and used by Access 2010 and later (using the ACE database engine). It supports the same core relational objects as MDB plus newer field types such as attachments and multi-valued fields. FileViewerHub opens ACCDB files on the same MDB & ACCDB Viewer page.",
  },
  {
    question: "How can I open an MDB file without Microsoft Access?",
    answer:
      "You can open supported MDB files directly in your browser with FileViewerHub. Drop your .mdb file onto the upload area and inspect supported tables, fields and records without installing Microsoft Access, Office or database conversion software.",
  },
  {
    question: "Can FileViewerHub open ACCDB files?",
    answer:
      "Yes. The MDB & ACCDB Viewer opens both .mdb and .accdb files on the same page. ACCDB support depends on parser compatibility, and unsupported or newer ACCDB features are reported clearly rather than being silently ignored.",
  },
  {
    question: "What is the difference between MDB and ACCDB?",
    answer:
      "MDB is the older Microsoft Access database format associated with the Jet engine (Access 97-2003). ACCDB is the newer format associated with the ACE engine (Access 2007 and later) and adds capabilities such as attachments and multi-valued fields. Both are handled by the same viewer, with MDB as the primary search target.",
  },
  {
    question: "Does FileViewerHub upload my database?",
    answer:
      "No. Supported MDB and ACCDB files are parsed locally inside your browser using a Web Worker. The database contents are not uploaded to FileViewerHub servers for standard viewing, and nothing is sent over the network while the database is being inspected.",
  },
  {
    question: "Can the viewer display Access tables?",
    answer:
      "Yes. The viewer reads the database catalog and lists supported user, system and linked tables. Select a table to preview its records in bounded batches through a virtualized data grid.",
  },
  {
    question: "Can it show fields and data types?",
    answer:
      "Yes. The Schema tab displays column names, source types, normalized types, sizes, precision, scale, nullability and auto-increment flags for the selected table.",
  },
  {
    question: "Can it show saved queries?",
    answer:
      "Saved query definitions are listed where the parser exposes them. Saved queries are never executed. They are rendered as escaped text only, and action queries, parameter queries and external references are not run.",
  },
  {
    question: "Does the viewer execute Access macros or VBA?",
    answer:
      "No. The viewer is strictly read-only. Macros, VBA modules, form events and report events are never executed. The viewer inspects supported database structure and data only.",
  },
  {
    question: "Can it render Access forms and reports?",
    answer:
      "No. Forms and reports are not rendered. The viewer does not attempt to reproduce the Microsoft Access user interface. Forms, reports, macros and modules are listed as detected objects where the parser exposes them, but they are not executed or rendered.",
  },
  {
    question: "Can it open password-protected Access databases?",
    answer:
      "No. When a database appears to be password protected or encrypted, the viewer detects the protection, explains that credentials are required, and does not attempt to guess passwords or remove protection. The file is not uploaded and encryption information is not sent to external services.",
  },
  {
    question: "Can I export Access tables to CSV?",
    answer:
      "Yes. Use the Export menu to download the current table preview or filtered rows as CSV. Exports use UTF-8 output, escape delimiters and quotes correctly, preserve exact numeric values, and protect against spreadsheet formula injection. The original database is never overwritten.",
  },
  {
    question: "Does the viewer modify the original database?",
    answer:
      "No. The viewer is read-only. It never writes to, modifies, or overwrites the uploaded MDB or ACCDB file. Exports produce new files only.",
  },
  {
    question: "Why does my MDB file not open?",
    answer:
      "An MDB file may not open if it is corrupted, truncated, uses an unsupported Jet version, is password protected or encrypted, or is not actually an Access database (for example, a different file renamed with a .mdb extension). The viewer performs content-based format detection and shows a clear message explaining why a file could not be opened.",
  },
  {
    question: "Why does my ACCDB file not open?",
    answer:
      "An ACCDB file may not open if it uses an unsupported ACE version, is password protected or encrypted, is corrupted or truncated, or is not actually an Access database. The viewer reports the detected format and a clear reason when an ACCDB file cannot be opened.",
  },
  {
    question: "Can linked tables connect to external sources?",
    answer:
      "No. Linked tables are detected and listed, but the viewer never connects to external databases, network shares, SQL Server, SharePoint, ODBC sources or any URL. Connection strings and credentials are masked, and a clear “connection blocked” status is shown.",
  },
  {
    question: "Can I open a large MDB file on mobile?",
    answer:
      "The viewer uses a Web Worker and a virtualized data grid so large tables can be browsed without freezing the page. Browser memory and device capabilities vary, so very large databases may not open on every mobile device. When available memory is insufficient, the viewer stops safely and shows a helpful message.",
  },
  {
    question: "Does the viewer repair corrupted databases?",
    answer:
      "No. FileViewerHub does not repair, recover or rebuild corrupted databases. It is a read-only inspection tool. When a database appears corrupted or truncated, the viewer reports the problem and does not attempt repair.",
  },
  {
    question: "Is FileViewerHub affiliated with Microsoft?",
    answer:
      "No. FileViewerHub is an independent file-viewing service and is not affiliated with or endorsed by Microsoft. Product and format names are used only to identify relevant files and compatibility.",
  },
];

const stickySections = [
  { id: "how-to-open", label: "How to open" },
  { id: "what-is-mdb", label: "What is MDB" },
  { id: "what-is-accdb", label: "What is ACCDB" },
  { id: "features", label: "Features" },
  { id: "tables-schema", label: "Tables and schema" },
  { id: "mdb-vs-accdb", label: "MDB vs ACCDB" },
  { id: "without-access", label: "Without Access" },
  { id: "safety", label: "Safety" },
  { id: "samples", label: "Samples" },
  { id: "faq", label: "FAQ" },
];

const mdbFacts = [
  { dt: "Extensions", dd: ".mdb and .accdb" },
  { dt: "Category", dd: "Microsoft Access Database" },
  {
    dt: "Primary purpose",
    dd: "Store relational data and Microsoft Access database objects",
  },
  {
    dt: "Common content",
    dd: "Tables, fields, records, indexes, relationships and saved queries",
  },
  { dt: "Viewer mode", dd: "Read-only browser inspection" },
  { dt: "Executable content", dd: "Macros and VBA are not executed" },
  { dt: "Related formats", dd: "SQLite, DBF, CSV and Parquet" },
];

const whatYouCanViewItems = [
  "Database catalog and table list",
  "User, system and linked table detection",
  "Table names, row counts and column counts",
  "Column names, source types and normalized types",
  "Column sizes, precision, scale and nullability",
  "Record previews in bounded batches",
  "Boolean, numeric, currency, date and text values",
  "Exact decimal and currency preservation",
  "Memo and long-text field previews",
  "Binary and OLE value inspection (metadata only)",
  "Password and encryption detection",
  "Parsing warnings and database metadata",
];

const programs = [
  "Microsoft Access",
  "Microsoft 365 (Access web app workflows)",
  "LibreOffice Base",
  "Apache OpenOffice Base",
  "MDB Tools (command line)",
  "Database conversion utilities",
  "FileViewerHub (online, no install)",
];

export default function MdbViewerPage() {
  return (
    <MdbViewerClient
      viewerName="MDB & ACCDB Viewer"
      fileExtension=".mdb / .accdb"
      fileFormatName="Microsoft Access Database"
      heroTitle="Free Online MDB & ACCDB Viewer"
      description="Open Microsoft Access MDB and ACCDB database files directly in your browser. Browse supported tables, fields, records, saved queries and database metadata without installing Microsoft Access or uploading your file."
      trustBadges={[
        "No signup",
        "Local browser processing",
        "Read-only database inspection",
        "Macros and VBA are not executed",
      ]}
      dropZoneAcceptText="Drop your MDB or ACCDB file here"
      dropZoneSubText="Choose a Microsoft Access .mdb or .accdb database to inspect supported tables, fields and records locally in your browser."
      dropZoneIcon="database"
      formatsTags={[".MDB", ".ACCDB"]}
      howItWorksSteps={steps}
      faqs={faqs}
      ctaText="Drop your .mdb or .accdb file above to inspect supported tables, schema and records privately in your browser."
      ctaButtonText="Open MDB or ACCDB File"
      stickySections={stickySections}
      sampleFile={{
        label: "Try Sample MDB",
        url: "/samples/mdb/sample-access-database.mdb",
        filename: "sample-access-database.mdb",
        mimeType: "application/octet-stream",
      }}
    >
      {/* What is an MDB file? */}
      <section
        id="what-is-mdb"
        className="py-[36px] md:py-12 bg-surface border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            What is an MDB file?
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-start">
            <div className="md:col-span-2 space-y-6">
              <div className="bg-primary/5 border-l-4 border-primary rounded-r-xl p-5 md:p-6">
                <p className="text-on-surface font-medium text-base md:text-lg leading-relaxed m-0">
                  An MDB file is a Microsoft Access database file associated
                  with older Access database formats. It commonly uses the Jet
                  database engine and may contain relational tables, fields,
                  records, indexes, relationships, saved queries and other
                  Access database objects.
                </p>
              </div>
              <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
                MDB files are often found in older business, accounting and
                inventory workflows. The format family may also be used by other
                software, so not every MDB file was necessarily created by
                Microsoft Access. An MDB viewer or MDB file viewer can help you
                inspect these files without installing Access.
              </p>
              <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
                If you need to open an MDB file without Access, a browser-based
                MDB file viewer lets you inspect supported tables and records
                locally. Learning how to open an MDB file is straightforward:
                drop the file onto the upload area and the viewer reads its
                structure in your browser.
              </p>
            </div>
            <QuickFacts title="MDB & ACCDB - QUICK FACTS" facts={mdbFacts} />
          </div>
        </div>
      </section>

      {/* What is an ACCDB file? */}
      <section
        id="what-is-accdb"
        className="py-[36px] md:py-12 bg-surface-container-low border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-4">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            What is an ACCDB file?
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            An ACCDB file is the newer Microsoft Access database format
            introduced with Access 2007 and used by Access 2010 and later. It
            uses the ACE database engine and supports the same core relational
            objects as MDB, plus newer field capabilities such as attachments
            and multi-valued fields. An ACCDB viewer or ACCDB file viewer can
            help you inspect these files without installing Access.
          </p>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            FileViewerHub opens ACCDB files on the same MDB &amp; ACCDB Viewer
            page. To open an ACCDB file without Access, drop the .accdb file
            onto the upload area. ACCDB support depends on parser compatibility,
            and the viewer does not claim complete support for every ACCDB
            feature.
          </p>
        </div>
      </section>

      {/* Feature Highlights */}
      <section
        id="features"
        className="py-[36px] md:py-12 bg-surface border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            Powerful client-side Access database tools
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            FileViewerHub processes your Access databases inside your browser
            for instant table inspection, record search and private export
            without compromising your privacy.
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
                Table and Schema Inspector
              </h3>
              <p className="mt-2 text-sm text-on-surface-variant leading-relaxed">
                Browse the database catalog, inspect table names, row counts,
                column types, sizes, precision and nullability. Unsupported
                field types are labelled clearly instead of being silently
                converted.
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
                Virtualized Record Grid
              </h3>
              <p className="mt-2 text-sm text-on-surface-variant leading-relaxed">
                Preview records in bounded batches through a virtualized data
                grid. Search loaded rows, toggle column visibility, expand long
                text and inspect binary values without loading an entire large
                table into memory.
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
                Export selected table data to CSV, JSON or JSONL without sending
                the database to a server. Exports use UTF-8 output, preserve
                exact numeric values and are protected from spreadsheet formula
                injection.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Tables, schema and records */}
      <section
        id="tables-schema"
        className="py-[36px] md:py-12 bg-surface-container-low border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            Tables, schema and records
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            The viewer reads the database catalog and lists supported user,
            system and linked tables. Select a table to preview its records in
            bounded batches, then switch to the Schema tab to inspect column
            definitions and data types.
          </p>
          <FeaturesList items={whatYouCanViewItems} />
          <p className="text-on-surface-variant text-xs mt-6 opacity-80 italic">
            Only functionality that has been implemented is listed above.
            Records are loaded in bounded batches; very large tables are not
            loaded in full.
          </p>
        </div>
      </section>

      {/* MDB vs ACCDB */}
      <section
        id="mdb-vs-accdb"
        className="py-[36px] md:py-12 bg-surface border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-4">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            MDB vs ACCDB
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            MDB and ACCDB are both Microsoft Access database formats, but they
            use different database engines and support different field
            capabilities. The table below summarises the key differences.
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-sm border border-outline-variant/30 rounded-lg overflow-hidden">
              <thead className="bg-surface-container-high/40">
                <tr>
                  <th className="text-left px-4 py-3 font-semibold text-on-surface border-b border-outline-variant/30">
                    Property
                  </th>
                  <th className="text-left px-4 py-3 font-semibold text-on-surface border-b border-outline-variant/30">
                    MDB
                  </th>
                  <th className="text-left px-4 py-3 font-semibold text-on-surface border-b border-outline-variant/30">
                    ACCDB
                  </th>
                </tr>
              </thead>
              <tbody>
                <CompareRow property="Extension" mdb=".mdb" accdb=".accdb" />
                <CompareRow
                  property="Commonly associated with"
                  mdb="Access 97-2003"
                  accdb="Access 2007 and later"
                />
                <CompareRow
                  property="Database engine family"
                  mdb="Jet (Jet 3 / Jet 4)"
                  accdb="ACE (ACE 14-17)"
                />
                <CompareRow
                  property="Newer field capabilities"
                  mdb="Not available"
                  accdb="May contain attachments and multi-valued fields"
                />
                <CompareRow
                  property="Attachments or complex fields"
                  mdb="Not supported"
                  accdb="May be present; preview is limited"
                />
                <CompareRow
                  property="FileViewerHub processing"
                  mdb="Read-only browser inspection"
                  accdb="Read-only browser inspection"
                />
                <CompareRow
                  property="Macro / VBA execution"
                  mdb="Never executed"
                  accdb="Never executed"
                />
                <CompareRow
                  property="Original-file modification"
                  mdb="Never modified"
                  accdb="Never modified"
                />
              </tbody>
            </table>
          </div>
          <p className="text-on-surface-variant text-xs mt-2 opacity-80 italic">
            Support depends on parser compatibility. The viewer does not imply
            support for every feature of either format.
          </p>
        </div>
      </section>

      {/* Open Access databases without Microsoft Access */}
      <section
        id="without-access"
        className="py-[36px] md:py-12 bg-surface-container-low border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-4">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            Open Access databases without Microsoft Access
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            You can inspect supported MDB and ACCDB databases without installing
            Microsoft Access, Office, LibreOffice Base or database conversion
            software. FileViewerHub reads the database structure locally in your
            browser.
          </p>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            FileViewerHub is intended for quick, private inspection and export,
            not as a complete replacement for Microsoft Access or professional
            database-management software.
          </p>
        </div>
      </section>

      {/* Privacy and safety */}
      <section
        id="safety"
        className="py-[36px] md:py-12 bg-surface border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-4">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            Privacy and safety
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            Supported MDB and ACCDB files are parsed inside browser memory and
            are not uploaded to FileViewerHub servers for standard viewing. The
            database is read on your device and processed inside your browser
            using a Web Worker.
          </p>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            Macros, VBA modules, form events and report events are never
            executed. Linked tables are detected but never connected to external
            sources. OLE and binary values are treated as untrusted and are not
            executed or rendered as active content.
          </p>
          <SecurityNote text="Access databases may contain private business, financial, employee, customer or inventory data. Only open files from sources you trust, and review exported records before sharing them." />
          <p className="text-on-surface-variant text-xs mt-2 opacity-80 italic">
            FileViewerHub is an independent file-viewing service and is not
            affiliated with or endorsed by Microsoft. Product and format names
            are used only to identify relevant files and compatibility.
          </p>
        </div>
      </section>

      {/* Programs that open MDB and ACCDB files */}
      <section
        id="programs"
        className="py-[36px] md:py-12 bg-surface-container-low border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            Programs that open MDB and ACCDB files
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            MDB and ACCDB files can be opened by several desktop applications
            depending on the Access version and database features. Compatibility
            varies between programs and format versions.
          </p>
          <ProgramsList programs={programs} />
        </div>
      </section>
    </MdbViewerClient>
  );
}

function CompareRow({
  property,
  mdb,
  accdb,
}: {
  property: string;
  mdb: string;
  accdb: string;
}) {
  return (
    <tr className="border-b border-outline-variant/10 last:border-0">
      <td className="px-4 py-3 font-medium text-on-surface">{property}</td>
      <td className="px-4 py-3 text-on-surface-variant">{mdb}</td>
      <td className="px-4 py-3 text-on-surface-variant">{accdb}</td>
    </tr>
  );
}
