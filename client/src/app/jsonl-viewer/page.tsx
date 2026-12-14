import JsonlViewerClient from "@/components/viewers/JsonlViewerClient";
import { StepItem, FaqItem } from "@/components/shared/ViewerPageLayout";
import QuickFacts from "@/components/shared/QuickFacts";
import FeaturesList from "@/components/shared/FeaturesList";
import ProgramsList from "@/components/shared/ProgramsList";
import SecurityNote from "@/components/shared/SecurityNote";

import { MdLayers, MdSearch, MdShield } from "react-icons/md";

export const metadata = {
  title: {
    absolute: "Free JSONL Viewer – Open & Search NDJSON Files | FileViewerHub",
  },
  description:
    "Open JSONL and NDJSON files online. Search records, detect malformed lines, flatten nested data and export to CSV privately in your browser.",
  alternates: {
    canonical: "https://fileviewerhub.com/jsonl-viewer",
  },
  openGraph: {
    title: "Free JSONL Viewer – Open & Search NDJSON Files | FileViewerHub",
    description:
      "Open JSONL and NDJSON files online. Search records, detect malformed lines, flatten nested data and export to CSV privately in your browser.",
    url: "https://fileviewerhub.com/jsonl-viewer",
    siteName: "FileViewerHub",
    type: "website",
    images: [
      {
        url: "https://fileviewerhub.com/default-social-preview-dark.webp",
        width: 1200,
        height: 630,
        alt: "Online JSONL / NDJSON viewer displaying records and malformed-line detection in the browser",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Free JSONL Viewer – Open & Search NDJSON Files | FileViewerHub",
    description:
      "Open JSONL and NDJSON files online. Search records, detect malformed lines, flatten nested data and export to CSV privately in your browser.",
    images: ["https://fileviewerhub.com/default-social-preview-dark.webp"],
  },
};

const steps: StepItem[] = [
  {
    num: 1,
    title: "Drop your file",
    body: "Drag and drop a .jsonl or .ndjson file into the upload area, choose a file from your device, or paste JSONL text directly into the viewer.",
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
    title: "See it instantly",
    body: "Inspect valid records in a searchable table, card or raw-text view. Malformed records are identified with their original line numbers.",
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
    body: "Filter the data and export clean records as JSONL or CSV without uploading the original file.",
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
    question: "What is a JSONL or NDJSON file?",
    answer:
      "JSONL (JSON Lines) and NDJSON (Newline Delimited JSON) are text formats where each line contains one complete, independent JSON value. They are commonly used for logs, API exports, machine-learning datasets and data pipelines because records can be appended and read one at a time without parsing the whole file.",
  },
  {
    question: "What is the difference between JSONL and normal JSON?",
    answer:
      "A standard JSON file usually contains one complete object or one array. JSONL instead stores a separate JSON value on every line. This means a single damaged line does not need to prevent other valid lines from being processed, which makes JSONL well suited to streaming and large datasets.",
  },
  {
    question: "Can I open large JSONL files without freezing my browser?",
    answer:
      "Yes. FileViewerHub streams the file in chunks inside a Web Worker, parses each line independently and renders rows with a virtualized grid that only paints the visible rows. This keeps the main thread responsive while you scroll through large files. If a file is too large for available browser memory, the viewer shows a helpful message instead of crashing.",
  },
  {
    question: "How does the viewer detect malformed JSON lines?",
    answer:
      "Every non-empty line is parsed with JSON.parse independently. If a line fails to parse, the original line number, the parser error message, an approximate error position when available, and the raw line text are kept in an Errors view. Parsing continues after malformed lines, so one bad record never fails the whole file.",
  },
  {
    question: "Can I search and filter JSONL records?",
    answer:
      "Yes. The global search bar scans all visible record values and column names case-insensitively, with a debounce so large datasets stay responsive. You can also add per-column filters for text, numbers, booleans and null or missing values, sort any column ascending or descending, and clear all filters at once.",
  },
  {
    question: "Can I convert JSONL or NDJSON to CSV?",
    answer:
      "Yes. Use the Export menu to download the filtered or all valid records as CSV. Nested objects can be flattened into dot-notation columns (for example user.address.city), and the export escapes commas, quotes and line breaks correctly while protecting against spreadsheet formula injection.",
  },
  {
    question: "Does FileViewerHub upload my JSONL file?",
    answer:
      "No. All parsing happens locally inside your browser using a Web Worker. Your file contents are never sent to a server, never stored in analytics, never written to the console, and are cleared from memory when you reset the viewer or leave the page.",
  },
  {
    question: "Can the viewer handle nested objects and arrays?",
    answer:
      "Yes. By default the table view flattens nested objects into dot-notation columns up to a safe depth limit, and displays arrays as compact JSON values to avoid creating thousands of unusable columns. You can disable flattening to see nested objects and arrays as formatted JSON instead.",
  },
  {
    question: "Why are some JSONL records missing columns?",
    answer:
      'JSONL does not require every record to share the same schema. The viewer builds a combined column list from all valid object records, so fields that appear in only some records are shown as empty for the records that lack them, rather than as the text "undefined". You can hide or show any column.',
  },
  {
    question: "Can I export only valid records?",
    answer:
      'Yes. The Export menu offers "All valid records as JSONL" and "Filtered records as JSONL", both of which exclude malformed lines. You can also download a separate error report as CSV or text listing every invalid line with its line number and parser error.',
  },
];

const stickySections = [
  { id: "how-to-open", label: "How to open" },
  { id: "what-is-jsonl", label: "What is JSONL" },
  { id: "features", label: "Features" },
  { id: "what-you-can-view", label: "What you can view" },
  { id: "jsonl-vs-json", label: "JSONL vs JSON" },
  { id: "view-sample", label: "Sample file" },
  { id: "programs", label: "Programs" },
  { id: "is-safe", label: "Is it safe" },
  { id: "faq", label: "FAQ" },
];

const jsonlFacts = [
  { dt: "Extension", dd: ".jsonl, .ndjson" },
  { dt: "Full name", dd: "JSON Lines / Newline Delimited JSON" },
  { dt: "Category", dd: "Structured Data" },
  { dt: "Structure", dd: "One JSON value per line" },
  { dt: "MIME types", dd: "application/x-ndjson, application/json" },
  { dt: "Encoding", dd: "Usually UTF-8" },
  { dt: "Related", dd: "JSON, CSV, Parquet, log files" },
];

const whatYouCanViewItems = [
  "JSON objects with mixed record schemas",
  "Primitive JSON values (strings, numbers, booleans, null)",
  "Nested properties flattened into dot-notation columns",
  "Arrays displayed safely as compact JSON",
  'Null and missing fields shown clearly, never as "undefined"',
  "Original source line numbers for every record",
  "Parsing errors with line numbers and error positions",
  "Valid and invalid record counts at a glance",
];

const programs = [
  "Visual Studio Code (Windows, macOS, Linux)",
  "Python (json / jsonlines libraries)",
  "Command-line tools (jq, xargs, awk)",
  "Data-processing applications (Pandas, DuckDB)",
  "FileViewerHub (online, no install)",
];

export default function JsonlViewerPage() {
  return (
    <JsonlViewerClient
      viewerName="JSONL Viewer"
      fileExtension=".jsonl,.ndjson,application/x-ndjson,application/json,text/plain"
      fileFormatName="JSONL / NDJSON"
      heroTitle="Free Online JSONL Viewer"
      description="Open, search and inspect JSONL or NDJSON files privately in your browser. Find malformed records, explore structured data and export clean results without uploading your file."
      trustBadges={[
        "No registration required",
        "100% client-side parsing",
        "Files never leave your device",
      ]}
      dropZoneAcceptText="Drop your JSONL or NDJSON file here"
      dropZoneSubText="Or choose a .jsonl or .ndjson file from your device"
      dropZoneIcon="upload_file"
      formatsTags={[".JSONL", ".NDJSON", "Structured Data"]}
      howItWorksSteps={steps}
      faqs={faqs}
      ctaText="Drop your .jsonl or .ndjson file above to inspect records, find malformed lines and export clean data privately in your browser."
      ctaButtonText="Open JSONL File"
      stickySections={stickySections}
      enablePaste={true}
      pasteLabel="Paste JSONL"
      pastePlaceholder={
        'Paste one JSON value per line...\n{"id": 1, "name": "Ada"}\n{"id": 2, "name": "Grace"}'
      }
      sampleFile={{
        label: "Try Sample JSONL",
        url: "/samples/jsonl/sample-data.jsonl",
        filename: "sample-data.jsonl",
        mimeType: "application/x-ndjson",
      }}
    >
      {/* What is a JSONL or NDJSON file? */}
      <section
        id="what-is-jsonl"
        className="py-[36px] md:py-12 bg-surface border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            What is a JSONL or NDJSON file?
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-start">
            <div className="md:col-span-2 space-y-6">
              <div className="bg-primary/5 border-l-4 border-primary rounded-r-xl p-5 md:p-6">
                <p className="text-on-surface font-medium text-base md:text-lg leading-relaxed m-0">
                  JSONL (JSON Lines) and NDJSON (Newline Delimited JSON) are
                  plain-text formats where every line holds one complete,
                  independent JSON value.
                </p>
              </div>
              <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
                Because each line is self-contained, records can be appended,
                streamed and parsed one at a time. This makes the format popular
                for application logs, API exports, machine-learning datasets and
                data pipelines that grow over time.
              </p>
              <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
                JSONL differs from a standard JSON array, which wraps many
                elements inside a single pair of square brackets. With JSONL
                there is no outer array - each line is its own JSON value, so
                one damaged line does not need to prevent other valid lines from
                being processed.
              </p>
            </div>
            <QuickFacts title="JSONL / NDJSON QUICK FACTS" facts={jsonlFacts} />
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
            Powerful client-side JSONL tools
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            FileViewerHub processes your JSONL and NDJSON files inside your
            browser for instant record inspection, malformed-line detection and
            safe export without compromising your privacy.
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
                Malformed-Line Detection
              </h3>
              <p className="mt-2 text-sm text-on-surface-variant leading-relaxed">
                Every line is parsed independently. When a line fails, the
                viewer keeps its original line number, the parser error message,
                an approximate error position and the raw text - and continues
                parsing the rest of the file. The Errors view lists every
                invalid line so you can fix the source quickly.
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
                Virtualized Record Explorer
              </h3>
              <p className="mt-2 text-sm text-on-surface-variant leading-relaxed">
                Large JSONL files are streamed in chunks inside a Web Worker and
                rendered with a virtualized grid that only paints the visible
                rows. Search, sort and filter run without re-parsing the file,
                so you can explore thousands of records without freezing your
                browser.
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
                Private Browser-Based Processing
              </h3>
              <p className="mt-2 text-sm text-on-surface-variant leading-relaxed">
                Your file is read on your device and parsed inside your browser
                sandbox. File contents are never uploaded to a server, never
                sent to an API, never stored in analytics and never written to
                the console. Values are rendered as untrusted text and HTML is
                escaped.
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
            What you can view inside a JSONL / NDJSON file
          </h2>
          <FeaturesList items={whatYouCanViewItems} />
          <p className="text-on-surface-variant text-xs mt-6 opacity-80 italic">
            The viewer builds a combined schema from all valid object records,
            so fields that appear in only some records are shown as empty rather
            than as the text &quot;undefined&quot;.
          </p>
        </div>
      </section>

      {/* JSONL vs JSON */}
      <section
        id="jsonl-vs-json"
        className="py-[36px] md:py-12 bg-surface-container-low border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-4">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            JSONL vs JSON: what&apos;s the difference?
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            Standard JSON commonly stores one complete object or one array in a
            single file. JSONL instead stores a separate JSON value on every
            line, with no outer array wrapping them together.
          </p>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            Because each JSONL line is independent, one damaged line does not
            need to prevent other valid lines from being processed. This makes
            JSONL useful for streaming and large datasets where records arrive
            incrementally.
          </p>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            Not every JSON file can be opened as JSONL. If you upload a standard
            JSON array, the viewer will explain that JSONL expects one complete
            JSON value per line rather than a single multi-line array.
          </p>
        </div>
      </section>

      {/* Open JSONL without installing software */}
      <section
        id="without-software"
        className="py-[36px] md:py-12 bg-surface border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-4">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            Open JSONL without installing software
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            You do not need a code editor, Python, command-line tools, database
            software or a cloud conversion service to inspect a JSONL file.
            FileViewerHub parses and displays records instantly on any PC, Mac,
            Linux machine or mobile browser.
          </p>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            This is helpful when you receive a log export or dataset and need to
            check its contents, find malformed lines or filter records quickly
            before loading them into another tool.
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
            Programs that open JSONL files
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            JSONL and NDJSON files are plain text, so they can be opened by many
            tools:
          </p>
          <ProgramsList programs={programs} />
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            For heavy data-engineering work such as large-scale transformations,
            schema validation or pipeline orchestration, dedicated tools like
            Python with Pandas or DuckDB are ideal. FileViewerHub is optimized
            for quick, private, lightweight inspection and malformed-line
            detection.
          </p>
        </div>
      </section>

      {/* Is it safe */}
      <section
        id="is-safe"
        className="py-[36px] md:py-12 bg-surface border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-4">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            Is it safe to open JSONL files online?
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            FileViewerHub processes the supported file locally in your browser
            memory. Your JSONL or NDJSON contents are not uploaded to
            FileViewerHub servers for standard viewing - the file is read on
            your device and parsed inside your browser sandbox.
          </p>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            The viewer never executes code found inside records. All displayed
            values are treated as untrusted text and rendered HTML is escaped,
            so script content inside a record cannot run.
          </p>
          <SecurityNote text="Only inspect files from sources you trust. JSONL files can contain large or unexpected payloads - review records from untrusted sources with care." />
        </div>
      </section>
    </JsonlViewerClient>
  );
}
