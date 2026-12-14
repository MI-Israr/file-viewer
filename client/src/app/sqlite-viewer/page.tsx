import SqliteViewerClient from "@/components/viewers/SqliteViewerClient";
import { StepItem, FaqItem } from "@/components/shared/ViewerPageLayout";
import QuickFacts from "@/components/shared/QuickFacts";
import FeaturesList from "@/components/shared/FeaturesList";
import ProgramsList from "@/components/shared/ProgramsList";
import SecurityNote from "@/components/shared/SecurityNote";

import { MdLayers, MdSearch, MdShield } from "react-icons/md";

export const metadata = {
  title: { absolute: "Free SQLite Viewer - Open & Query .db Files | FileViewerHub" },
  description:
    "Open, view, and edit SQLite database files privately in your browser. Browse tables and run custom SQL queries in WASM. Processed locally in your browser.",
  alternates: {
    canonical: "https://fileviewerhub.com/sqlite-viewer",
  },
  openGraph: {
    title: "Free SQLite Viewer - Open & Query .db Files | FileViewerHub",
    description:
      "Open, view, and edit SQLite database files privately in your browser. Browse tables and run custom SQL queries in WASM. Processed locally in your browser.",
    url: "https://fileviewerhub.com/sqlite-viewer",
    siteName: "FileViewerHub",
    type: "website",
    images: [
      {
        url: "https://fileviewerhub.com/sqlite-database-viewer-online-dark.webp",
        width: 1200,
        height: 630,
        alt: "SQLite database viewer showing tables and SQL query results in the browser",
      },
    ],
  },
};

const steps: StepItem[] = [
  {
    num: 1,
    title: "Drop your file",
    body: "Drag and drop your .db, .sqlite, or .sqlite3 database file into the upload zone to mount it in the browser database engine.",
    icon: (
      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
        <polyline points="17 8 12 3 7 8" />
        <line x1="12" y1="3" x2="12" y2="15" />
      </svg>
    ),
  },
  {
    num: 2,
    title: "See it instantly",
    body: "Select a table from the sidebar to inspect records in a fast grid layout, or switch to the SQL console to compile custom queries.",
    icon: (
      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect width="18" height="18" x="3" y="3" rx="2" />
        <path d="M21 9H3" />
        <path d="M21 15H3" />
        <path d="M12 3v18" />
      </svg>
    ),
  },
  {
    num: 3,
    title: "Export or move on",
    body: "Run modifications, test queries, export results to CSV, or download your updated database file before closing the tab.",
    icon: (
      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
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
    question: "What is a SQLite .db database file and where is it used?",
    answer: "A SQLite database file (.db, .sqlite, or .sqlite3) is a complete, self-contained relational database stored in a single file. It is commonly used as embedded storage in mobile apps, web browsers, local configuration setups, and desktop clients.",
  },
  {
    question: "Can I run custom SQL queries on my database file online?",
    answer: "Yes! This is the only viewer on FileViewerHub with full write capability. You can use the built-in query console to write, format, and execute SELECT, INSERT, UPDATE, or CREATE TABLE statements directly on the loaded database.",
  },
  {
    question: "How does the database engine run in the browser without server uploads?",
    answer: "We use sql.js, a WebAssembly (WASM) port of SQLite. When you load a database file, the WASM virtual machine mounts it entirely in your local browser sandbox memory, enabling native SQL compile-time execution offline.",
  },
  {
    question: "Can I save and download my modified database?",
    answer: "Yes. Since all query modifications (like INSERT, UPDATE, or table creation) occur in a secure in-memory database copy, you can click the export button to download the updated binary file back to your device.",
  },
  {
    question: "Is there a file size limit for browsing tables?",
    answer: "Our viewer uses virtualized data grids to render database records. This means you can browse large database tables with thousands of rows smoothly without lagging or freezing your browser environment.",
  },
  {
    question: "How does the viewer verify that my .db file is a SQLite database?",
    answer: "Because .db is a generic extension used by many database engines, FileViewerHub performs a binary magic header check to verify the file starts with the SQLite format marker before attempting to initialize it.",
  },
  {
    question: "Can I use this as an alternative to DB Browser for SQLite?",
    answer: "Yes, completely. If you need to quickly inspect local databases, run queries, or check application data, this browser-based editor serves as a lightweight alternative with no installation required.",
  },
];

const stickySections = [
  { id: "how-to-open", label: "How to open" },
  { id: "what-is-sqlite", label: "What is SQLite" },
  { id: "features", label: "Features" },
  { id: "what-you-can-do", label: "What you can do" },
  { id: "db-sqlite-sqlite3", label: "Extensions" },
  { id: "view-sample", label: "Sample file" },
  { id: "programs", label: "Programs" },
  { id: "viewer-vs-dbbrowser", label: "Compare" },
  { id: "is-safe", label: "Is it safe" },
  { id: "faq", label: "FAQ" }
];

const sqliteFacts = [
  { dt: "Extension", dd: ".db, .sqlite, .sqlite3" },
  { dt: "Full name", dd: "SQLite Database" },
  { dt: "Category", dd: "Database File" },
  { dt: "Developer", dd: "D. Richard Hipp" },
  { dt: "Mime type", dd: "application/x-sqlite3" },
  { dt: "Encoding", dd: "Binary (SQLite format)" },
  { dt: "Related", dd: "SQL, DB, SQLITE" }
];

const features = [
  "Open SQLite database files",
  "Browse database tables",
  "Inspect rows and columns",
  "Run custom SQL queries in WebAssembly",
  "View database structure & schema",
  "Work with .db, .sqlite, and .sqlite3 files",
  "Process supported database files locally"
];

const programs = [
  "DB Browser for SQLite",
  "DBeaver",
  "SQLite CLI / Command Line",
  "SQLiteStudio",
  "FileViewerHub (online, no install)"
];

export default function SqliteViewerPage() {
  return (
    <SqliteViewerClient
      viewerName="SQLite Viewer"
      fileExtension=".db,.sqlite,.sqlite3"
      fileFormatName="SQLite Database"
      heroTitle="Free Online SQLite Viewer"
      description="Open, view, and edit SQLite database files privately in your browser. Browse tables and run custom SQL queries in WASM. Processed locally in your browser."
      trustBadges={["No signup", "Local processing", "Files stay local", "Opens without DB Browser"]}
      dropZoneAcceptText="Drop your SQLite database file here"
      dropZoneSubText="Accepts .db, .sqlite, or .sqlite3 files"
      dropZoneIcon="database"
      formatsTags={[".DB", ".SQLITE", "SQL Database"]}
      howItWorksSteps={steps}
      faqs={faqs}
      ctaText="Select your SQLite database file above to inspect tables and run queries privately in your browser."
      ctaButtonText="Open SQLite Database"
      stickySections={stickySections}
      sampleFile={{
        label: "Try Sample SQLite DB",
        url: "/samples/sqlite/sample-database.sqlite",
        filename: "sample-database.sqlite",
        mimeType: "application/vnd.sqlite3"
      }}
    >
      {/* What Is a SQLite Database File? */}
      <section id="what-is-sqlite" className="py-[36px] md:py-12 bg-surface border-b border-outline-variant/10">
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            What Is a SQLite Database File?
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-start">
            <div className="md:col-span-2 space-y-6">
              <div className="bg-primary/5 border-l-4 border-primary rounded-r-xl p-5 md:p-6">
                <p className="text-on-surface font-medium text-base md:text-lg leading-relaxed m-0">
                  A SQLite database file is a self-contained database stored in a single file. It is commonly used by apps, browsers, mobile devices, desktop software, and development projects to store structured data without running a separate database server.
                </p>
              </div>
              <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
                SQLite files often use extensions such as .db, .sqlite, or .sqlite3.
              </p>
              <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
                To open a SQLite file with FileViewerHub, select your .db, .sqlite, or .sqlite3 file from your device or drag it into the viewer. The database is loaded locally in your browser so you can browse tables, inspect rows, and run SQL queries where supported.
              </p>
            </div>
            <QuickFacts title="SQLITE FILE – QUICK FACTS" facts={sqliteFacts} />
          </div>
        </div>
      </section>

      {/* Feature Highlights Section */}
      <section id="features" className="py-[36px] md:py-12 bg-surface-container-low border-b border-outline-variant/10">
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            Powerful Client-Side SQLite Tools
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            FileViewerHub processes your database files inside your browser for instant viewing, custom query execution, and database modification without compromising your privacy.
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
                Virtualized Data Grid Browsing
              </h3>
              <p className="mt-2 text-sm text-on-surface-variant leading-relaxed">
                Database tables can hold hundreds of thousands of rows. Our viewer utilizes virtualized rendering grids, loading only the visible segment of data as you scroll. This allows you to explore heavy tables and search records instantly without consuming your device's memory.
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
                Interactive WASM SQL Console
              </h3>
              <p className="mt-2 text-sm text-on-surface-variant leading-relaxed">
                Need to write custom queries or manipulate records? Our in-browser editor features a fully interactive SQL console powered by WebAssembly (WASM). You can compose standard SQL statements, build new tables, or edit values in memory and download the modified database.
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
                WASM-Powered Offline Sandbox
              </h3>
              <p className="mt-2 text-sm text-on-surface-variant leading-relaxed">
                File security is critical for proprietary business databases. By mounting the database using sql.js in WebAssembly, all queries compile and execute strictly inside your local browser memory space. Your database records never travel over the internet.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* What You Can Do With the SQLite Viewer */}
      <section id="what-you-can-do" className="py-[36px] md:py-12 bg-surface border-b border-outline-variant/10">
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            What You Can Do With the SQLite Viewer
          </h2>
          <FeaturesList items={features} />
        </div>
      </section>

      {/* Open .db, .sqlite, and .sqlite3 Files */}
      <section id="db-sqlite-sqlite3" className="py-[36px] md:py-12 bg-surface-container-low border-b border-outline-variant/10">
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-4">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            Open .db, .sqlite, and .sqlite3 Files
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            Many SQLite databases use different file extensions. FileViewerHub supports common SQLite database extensions including .db, .sqlite, and .sqlite3.
          </p>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            Because .db is a generic extension, some .db files may not be SQLite databases. FileViewerHub checks the file format before opening it.
          </p>
        </div>
      </section>

      {/* What programs open SQLite files? */}
      <section id="programs" className="py-[36px] md:py-12 bg-surface border-b border-outline-variant/10">
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            What programs open SQLite database files?
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            You can use several desktop administration clients to inspect databases depending on your work environment.
          </p>
          <ProgramsList programs={programs} />
        </div>
      </section>

      {/* Online SQLite Viewer vs DB Browser for SQLite */}
      <section id="viewer-vs-dbbrowser" className="py-[36px] md:py-12 bg-surface-container-low border-b border-outline-variant/10">
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-4">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            Online SQLite Viewer vs DB Browser for SQLite
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            DB Browser for SQLite is a popular desktop tool for opening and editing SQLite databases. FileViewerHub provides a browser-based option for quick inspection, simple querying, and private local viewing without installing desktop software.
          </p>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            For advanced database administration, a desktop SQLite tool may still be better. For quick viewing and lightweight inspection, FileViewerHub is a convenient online option.
          </p>
        </div>
      </section>

      {/* Is it safe */}
      <section id="is-safe" className="py-[36px] md:py-12 bg-surface border-b border-outline-variant/10">
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-4">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            Is It Safe to Open SQLite Files Online?
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            SQLite databases may contain private app data, business records, logs, user information, or configuration data. FileViewerHub is designed to reduce privacy risk by processing supported SQLite files locally in your browser. Your database contents are not uploaded to FileViewerHub servers for standard viewing. The file is read on your device and processed inside your browser.
          </p>
          <SecurityNote
            text="Database files can contain sensitive configuration, app data, or credentials. Only inspect files from trusted systems."
          />
        </div>
      </section>
    </SqliteViewerClient>
  );
}

