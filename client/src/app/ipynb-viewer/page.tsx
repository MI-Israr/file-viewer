import IpynbViewerClient from "@/components/viewers/IpynbViewerClient";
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
      "Free IPYNB Viewer – Open Jupyter Notebooks Online | FileViewerHub",
  },
  description:
    "Open IPYNB files online. Read Markdown, inspect code cells and preview saved Jupyter Notebook outputs privately without executing code.",
  alternates: {
    canonical: "https://fileviewerhub.com/ipynb-viewer",
  },
  openGraph: {
    title: "Free IPYNB Viewer – Open Jupyter Notebooks Online | FileViewerHub",
    description:
      "Open IPYNB files online. Read Markdown, inspect code cells and preview saved Jupyter Notebook outputs privately without executing code.",
    url: "https://fileviewerhub.com/ipynb-viewer",
    siteName: "FileViewerHub",
    type: "website",
    images: [
      {
        url: "https://fileviewerhub.com/default-social-preview-dark.webp",
        width: 1200,
        height: 630,
        alt: "Online Jupyter Notebook viewer displaying Markdown and code cells in the browser",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Free IPYNB Viewer – Open Jupyter Notebooks Online | FileViewerHub",
    description:
      "Open IPYNB files online. Read Markdown, inspect code cells and preview saved Jupyter Notebook outputs privately without executing code.",
    images: ["https://fileviewerhub.com/default-social-preview-dark.webp"],
  },
};

const steps: StepItem[] = [
  {
    num: 1,
    title: "Drop your notebook",
    body: "Drag and drop an .ipynb file into the upload area or choose a notebook from your device.",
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
    title: "Preview it safely",
    body: "FileViewerHub reads the notebook locally and displays its Markdown, code cells, metadata and supported saved outputs without running the code.",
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
        <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
        <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
      </svg>
    ),
  },
  {
    num: 3,
    title: "Copy or export",
    body: "Search the notebook, copy individual cells or export a safe static version without modifying the original file.",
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
    question: "What is an IPYNB file?",
    answer:
      "IPYNB is the standard file extension for Jupyter Notebook documents. The file is stored as structured JSON and contains ordered cells that may hold Markdown, source code or raw text. Code cells may also include saved outputs from an earlier execution, and notebook metadata can identify the kernel and programming language. An IPYNB file may contain code from many languages, not only Python.",
  },
  {
    question: "How can I open an IPYNB file without Jupyter?",
    answer:
      "You can open an .ipynb file directly in the FileViewerHub IPYNB Viewer by dragging it into the upload area or choosing it from your device. The viewer reads the notebook locally in your browser and displays its Markdown, code cells, metadata and supported saved outputs without requiring Jupyter Notebook, JupyterLab, Anaconda, Python or a local kernel.",
  },
  {
    question: "Does FileViewerHub execute notebook code?",
    answer:
      "No. FileViewerHub provides a strictly read-only preview. Notebook code cells are displayed as text, and active JavaScript outputs are blocked. The viewer never starts a Python kernel, never connects to a Jupyter server and never executes any notebook code.",
  },
  {
    question: "Does FileViewerHub upload my notebook?",
    answer:
      "No. All parsing happens locally inside your browser using a Web Worker. Your notebook contents are never sent to a server, never stored in analytics, never written to the console and are cleared from memory when you reset the viewer or leave the page.",
  },
  {
    question: "Can the viewer display Markdown cells?",
    answer:
      "Yes. Markdown cells are rendered through a sanitized pipeline that supports headings, paragraphs, bold, italics, inline code, code blocks, ordered and unordered lists, blockquotes, tables, horizontal rules and safe links. Scripts, event handlers, iframes and remote images are stripped or blocked.",
  },
  {
    question: "Can the viewer display saved notebook outputs?",
    answer:
      "Yes. The viewer can display stream output (stdout and stderr), saved plain-text output, saved static images (PNG, JPEG, GIF, WebP), error tracebacks, structured JSON output, sanitized Markdown output and a sanitized static HTML preview. Interactive JavaScript outputs, widgets and visualization libraries that require JavaScript are blocked for safety.",
  },
  {
    question: "Why are some interactive notebook outputs blocked?",
    answer:
      "Interactive outputs such as Plotly, Bokeh, Vega, Vega-Lite and Jupyter widgets require JavaScript execution to render. FileViewerHub never executes notebook code or JavaScript outputs. When a safe static image or text fallback exists in the same MIME bundle, the viewer displays that instead. Otherwise a clear placeholder explains that the interactive output was blocked.",
  },
  {
    question: "Can the viewer display Jupyter widgets?",
    answer:
      "No. Jupyter widgets require JavaScript execution and a live kernel connection. FileViewerHub never executes widget JavaScript, never loads widget packages and never connects to a kernel. Widget output is shown as a clear placeholder, and safe plain-text or image fallbacks are displayed when included in the notebook.",
  },
  {
    question: "Can I view notebooks that use R, Julia or another language?",
    answer:
      "Yes. The viewer detects the programming language from notebook metadata and applies syntax highlighting accordingly. It supports Python, R, Julia, SQL, JavaScript, TypeScript, Scala, Bash and other kernel languages. If the language is unknown, code is displayed as plain text. The viewer never assumes every notebook contains Python.",
  },
  {
    question: "Can I export an IPYNB notebook to HTML or Markdown?",
    answer:
      "Yes. The Export menu offers a safe static HTML preview, a Markdown export, a code-only export (with the correct file extension for the detected language) and a metadata JSON export. All exports are generated locally in your browser. The HTML export is sanitized and never includes executable notebook code or active JavaScript outputs.",
  },
  {
    question: "Why does an embedded image not appear?",
    answer:
      "Embedded images may not appear if the base64 data is invalid, if the decoded size exceeds the safe limit, or if the image is a remote URL that has been blocked to protect your privacy. The viewer shows a clear placeholder in each case. Local notebook attachment images are rendered after validation.",
  },
  {
    question: "Can I open a large IPYNB file on a mobile device?",
    answer:
      "Moderate notebooks open normally on mobile devices. Very large notebooks with many embedded images or large text outputs may exceed available browser memory. The viewer progressively renders cells and lazy-loads images to stay responsive, and shows a clear message if a file is too large instead of crashing. For very large notebooks, a desktop notebook application may be more suitable.",
  },
  {
    question: "Is an IPYNB file the same as a Python file?",
    answer:
      "No. A Python file (.py) is a plain source-code file intended for execution by Python tools. An IPYNB file is a structured JSON notebook document that contains multiple ordered cells, which may include Markdown, source code, metadata and saved outputs. An IPYNB file may also contain code from languages other than Python, depending on the kernel used.",
  },
  {
    question: "Can I edit or run notebook cells in FileViewerHub?",
    answer:
      "No. FileViewerHub is a read-only viewer. You cannot edit cells, run code, install packages or connect to a kernel. The viewer is intended for safe preview and export. If you need to edit cells, install packages or execute code, use a full notebook environment such as JupyterLab or Google Colab.",
  },
];

const stickySections = [
  { id: "how-to-open", label: "How to open" },
  { id: "what-is-ipynb", label: "What is IPYNB" },
  { id: "features", label: "Features" },
  { id: "what-you-can-view", label: "What you can view" },
  { id: "ipynb-vs-python", label: "IPYNB vs Python" },
  { id: "without-jupyter", label: "Without Jupyter" },
  { id: "view-sample", label: "Sample file" },
  { id: "programs", label: "Programs" },
  { id: "is-safe", label: "Is it safe" },
  { id: "faq", label: "FAQ" },
];

const ipynbFacts = [
  { dt: "Extension", dd: ".ipynb" },
  { dt: "Full name", dd: "Jupyter Notebook Document" },
  { dt: "Category", dd: "Developer and Data" },
  {
    dt: "Structure",
    dd: "JSON document with cells, metadata and saved outputs",
  },
  { dt: "Cell types", dd: "Markdown, code and raw" },
  { dt: "Common uses", dd: "Data analysis, ML, research, education" },
  { dt: "Typical languages", dd: "Python, R, Julia, SQL and other kernels" },
  { dt: "Related formats", dd: "Python, Markdown, JSON, HTML, PDF" },
  {
    dt: "Execution",
    dd: "Requires a notebook environment; viewer is read-only",
  },
];

const whatYouCanViewItems = [
  "Markdown cells with sanitized rendering",
  "Code cells with syntax highlighting and line numbers",
  "Raw cells as read-only text",
  "Execution counts for code cells",
  "Stream output (stdout and stderr)",
  "Saved plain-text output",
  "Saved static images (PNG, JPEG, GIF, WebP)",
  "Error tracebacks as text",
  "Structured JSON output",
  "Sanitized Markdown output",
  "Sanitized static HTML output (collapsed by default)",
  "Notebook metadata and kernel information",
  "Language information and version",
  "Cell tags and cell metadata",
  "Notebook outline from Markdown headings",
  "Unsupported-output warnings and placeholders",
];

const programs = [
  "Jupyter Notebook (Web, local or hosted)",
  "JupyterLab (Web, local or hosted)",
  "Visual Studio Code (with Python or Jupyter extension)",
  "Google Colab (Online)",
  "GitHub notebook preview (Online)",
  "Data-science development environments (PyCharm, Spyder, etc.)",
  "FileViewerHub (online, no install, read-only)",
];

export default function IpynbViewerPage() {
  return (
    <IpynbViewerClient
      viewerName="IPYNB Viewer"
      fileExtension=".ipynb,application/x-ipynb+json,application/json"
      fileFormatName="Jupyter Notebook"
      heroTitle="Free Online IPYNB Viewer"
      description="Open and safely preview Jupyter Notebook files directly in your browser. Read Markdown, inspect code cells and view saved outputs without installing Jupyter, uploading your notebook or executing its code."
      trustBadges={[
        "No signup",
        "Local browser processing",
        "Files stay on your device",
        "Notebook code is never executed",
      ]}
      dropZoneAcceptText="Drop your Jupyter Notebook file here"
      dropZoneSubText="Choose an .ipynb file from your device to preview its Markdown, code cells, metadata and saved outputs safely in your browser."
      dropZoneIcon="upload_file"
      formatsTags={[".IPYNB", "Jupyter Notebook", "Developer & Data"]}
      howItWorksSteps={steps}
      faqs={faqs}
      ctaText="Drop your .ipynb file above to read Markdown, inspect code cells and preview supported saved outputs privately without executing the notebook."
      ctaButtonText="Open IPYNB File"
      stickySections={stickySections}
      sampleFile={{
        label: "Try Sample IPYNB",
        url: "/samples/ipynb/sample-data-analysis.ipynb",
        filename: "sample-data-analysis.ipynb",
        mimeType: "application/x-ipynb+json",
      }}
    >
      {/* What is an IPYNB file? */}
      <section
        id="what-is-ipynb"
        className="py-[36px] md:py-12 bg-surface border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            What is an IPYNB file?
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-start">
            <div className="md:col-span-2 space-y-6">
              <div className="bg-primary/5 border-l-4 border-primary rounded-r-xl p-5 md:p-6">
                <p className="text-on-surface font-medium text-base md:text-lg leading-relaxed m-0">
                  IPYNB is the standard file extension for Jupyter Notebook
                  documents. The file is stored as structured JSON and contains
                  ordered cells that may hold Markdown, source code or raw text.
                </p>
              </div>
              <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
                Code cells may include saved outputs from an earlier execution,
                and notebook metadata can identify the kernel and programming
                language. The file can also contain embedded images and
                formatted outputs.
              </p>
              <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
                Viewing a notebook is different from executing it. FileViewerHub
                provides a read-only preview that displays the notebook&apos;s
                content without running any code. An IPYNB file may contain code
                from many languages, not only Python.
              </p>
            </div>
            <QuickFacts title="IPYNB QUICK FACTS" facts={ipynbFacts} />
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
            Powerful client-side notebook tools
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            FileViewerHub processes your Jupyter Notebook files inside your
            browser for safe preview, search and export without compromising
            your privacy.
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
                Safe Notebook Preview
              </h3>
              <p className="mt-2 text-sm text-on-surface-variant leading-relaxed">
                Read Markdown, inspect code and view supported saved outputs
                without executing notebook cells. HTML and SVG outputs are
                sanitized, JavaScript outputs are blocked and remote resources
                are not loaded automatically.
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
                Cell Search and Navigation
              </h3>
              <p className="mt-2 text-sm text-on-surface-variant leading-relaxed">
                Search notebook content, browse a Markdown outline and collapse
                code or outputs for easier reading. Navigate between search
                matches, copy individual cells and inspect notebook metadata.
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
                Preview and export the notebook locally without uploading source
                code, outputs or metadata to a server. All parsing runs inside a
                Web Worker and file contents never leave your browser.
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
            What you can view inside an IPYNB file
          </h2>
          <FeaturesList items={whatYouCanViewItems} />
          <p className="text-on-surface-variant text-xs mt-6 opacity-80 italic">
            Only features that have been implemented are listed. Interactive
            JavaScript outputs, widgets and remote resources are blocked for
            safety.
          </p>
        </div>
      </section>

      {/* IPYNB vs Python, Markdown and HTML */}
      <section
        id="ipynb-vs-python"
        className="py-[36px] md:py-12 bg-surface-container-low border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-4">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            IPYNB versus Python, Markdown and HTML
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            IPYNB, Python, Markdown and HTML serve different purposes.
            Understanding the differences helps you choose the right tool.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
            <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-xl p-5">
              <h3 className="text-base font-semibold text-on-surface mb-2">
                IPYNB
              </h3>
              <ul className="text-sm text-on-surface-variant space-y-1.5 list-disc pl-5">
                <li>Structured JSON notebook document</li>
                <li>Contains multiple ordered cells</li>
                <li>
                  May contain source code, Markdown, metadata and saved outputs
                </li>
                <li>Usually opened in a notebook environment</li>
                <li>May contain code for different languages</li>
              </ul>
            </div>
            <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-xl p-5">
              <h3 className="text-base font-semibold text-on-surface mb-2">
                Python file
              </h3>
              <ul className="text-sm text-on-surface-variant space-y-1.5 list-disc pl-5">
                <li>Plain source-code file</li>
                <li>Usually uses the .py extension</li>
                <li>
                  Does not normally contain notebook cell metadata or saved
                  outputs
                </li>
                <li>Intended for execution by Python tools</li>
              </ul>
            </div>
            <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-xl p-5">
              <h3 className="text-base font-semibold text-on-surface mb-2">
                Markdown file
              </h3>
              <ul className="text-sm text-on-surface-variant space-y-1.5 list-disc pl-5">
                <li>Plain-text documentation format</li>
                <li>Does not normally contain executable notebook cells</li>
                <li>Does not include saved execution outputs</li>
              </ul>
            </div>
            <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-xl p-5">
              <h3 className="text-base font-semibold text-on-surface mb-2">
                HTML export
              </h3>
              <ul className="text-sm text-on-surface-variant space-y-1.5 list-disc pl-5">
                <li>Static rendered representation</li>
                <li>May not preserve all original notebook metadata</li>
                <li>
                  Interactive outputs may not work safely outside their original
                  environment
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Open without Jupyter */}
      <section
        id="without-jupyter"
        className="py-[36px] md:py-12 bg-surface border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-4">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            Open IPYNB files without installing Jupyter
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            The FileViewerHub IPYNB Viewer can provide a quick read-only preview
            without requiring any of the following:
          </p>
          <ul className="text-sm text-on-surface-variant space-y-1.5 list-disc pl-5">
            <li>Jupyter Notebook</li>
            <li>JupyterLab</li>
            <li>Anaconda</li>
            <li>Python</li>
            <li>A local kernel</li>
            <li>Visual Studio Code notebook extensions</li>
            <li>Package installation</li>
            <li>A command-line environment</li>
          </ul>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            FileViewerHub is intended for safe preview and export. It is not a
            replacement for JupyterLab when users need to edit cells, install
            packages or execute code.
          </p>
        </div>
      </section>

      {/* Programs that open IPYNB files */}
      <section
        id="programs"
        className="py-[36px] md:py-12 bg-surface-container-low border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            Programs that open IPYNB files
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            Jupyter Notebook files can be opened by several applications and
            services:
          </p>
          <ProgramsList programs={programs} />
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            FileViewerHub provides a read-only preview and does not execute
            notebooks like full notebook platforms. For editing, running code or
            installing packages, use JupyterLab, Jupyter Notebook or Google
            Colab.
          </p>
        </div>
      </section>

      {/* Is it safe to open an IPYNB file online? */}
      <section
        id="is-safe"
        className="py-[36px] md:py-12 bg-surface border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-4">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            Is it safe to open an IPYNB file online?
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            The notebook is parsed locally in browser memory and is not uploaded
            for standard viewing. Code cells are displayed as text and notebook
            code is never executed. Active JavaScript outputs are blocked, HTML
            and SVG outputs are sanitized or displayed as text, and remote
            resources are not loaded automatically.
          </p>
          <SecurityNote text="Jupyter notebooks may contain private source code, API keys, database queries, saved outputs, file paths or confidential research data. Only open notebooks from sources you trust and review exported content before sharing it." />
        </div>
      </section>
    </IpynbViewerClient>
  );
}
