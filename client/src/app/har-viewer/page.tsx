import HarViewerClient from "@/components/viewers/HarViewerClient";
import { StepItem, FaqItem } from "@/components/shared/ViewerPageLayout";
import QuickFacts from "@/components/shared/QuickFacts";
import FeaturesList from "@/components/shared/FeaturesList";
import ProgramsList from "@/components/shared/ProgramsList";
import SecurityNote from "@/components/shared/SecurityNote";

import { MdNetworkCheck, MdShield, MdDownload } from "react-icons/md";

export const metadata = {
  title: {
    absolute:
      "Free HAR Viewer & Sanitizer – Analyze HAR Files Online | FileViewerHub",
  },
  description:
    "Open HAR files online. Analyze network requests, inspect waterfall timings and redact cookies, tokens and sensitive data privately in your browser.",
  alternates: {
    canonical: "https://fileviewerhub.com/har-viewer",
  },
  openGraph: {
    title:
      "Free HAR Viewer & Sanitizer – Analyze HAR Files Online | FileViewerHub",
    description:
      "Open HAR files online. Analyze network requests, inspect waterfall timings and redact cookies, tokens and sensitive data privately in your browser.",
    url: "https://fileviewerhub.com/har-viewer",
    siteName: "FileViewerHub",
    type: "website",
    images: [
      {
        url: "https://fileviewerhub.com/default-social-preview-dark.webp",
        width: 1200,
        height: 630,
        alt: "Online HAR Viewer and Sanitizer displaying network requests and privacy findings in the browser",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title:
      "Free HAR Viewer & Sanitizer – Analyze HAR Files Online | FileViewerHub",
    description:
      "Open HAR files online. Analyze network requests, inspect waterfall timings and redact cookies, tokens and sensitive data privately in your browser.",
    images: ["https://fileviewerhub.com/default-social-preview-dark.webp"],
  },
};

const steps: StepItem[] = [
  {
    num: 1,
    title: "Drop your HAR file",
    body: "Drag and drop a .har file into the upload area or choose one from your device.",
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
    title: "Inspect the network log",
    body: "Review requests, status codes, domains, headers, response details and timing information in a searchable browser-based workspace.",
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
    title: "Sanitize before sharing",
    body: "Scan for cookies, authorization data, tokens and other potentially sensitive values, then export a reviewed sanitized HAR copy.",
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
    question: "What is a HAR file?",
    answer:
      "A HAR (HTTP Archive) file is a JSON-based record of browser network activity. It contains captured HTTP requests and responses, including URLs, methods, status codes, headers, cookies, body data and timing information. Browsers and developer tools use HAR files for troubleshooting and performance analysis.",
  },
  {
    question: "How can I open a HAR file online?",
    answer:
      'Drop your .har file into the FileViewerHub upload area or click "Choose HAR File". The viewer parses the file locally in your browser and displays requests, a waterfall, headers, cookies, timings and privacy findings. You can also try a sample HAR file without uploading anything.',
  },
  {
    question: "Does FileViewerHub upload my HAR file?",
    answer:
      "No. All parsing and sanitization happens locally inside your browser using a Web Worker. Your HAR file contents are never sent to a server, never stored in analytics, never written to the console, and are cleared from memory when you reset the viewer or leave the page.",
  },
  {
    question: "Can HAR files contain passwords or authentication tokens?",
    answer:
      "Yes. HAR files can contain Authorization headers, cookies, API keys, access tokens, refresh tokens, submitted form data and other sensitive values. The privacy scanner identifies potentially sensitive content and lets you redact it before exporting a sanitized copy.",
  },
  {
    question: "What information can a HAR file contain?",
    answer:
      "A HAR file can contain URLs, HTTP methods, status codes, request and response headers, cookies, query parameters, request bodies, response bodies, MIME types, redirects, cache information, DNS timing, connection timing, SSL timing, send time, wait time, receive time, server IP addresses and creator metadata.",
  },
  {
    question: "How does the HAR sanitizer work?",
    answer:
      "The sanitizer scans the HAR file locally for known sensitive header names, query parameters, cookie values, authentication schemes, JWT-like tokens, API-key patterns and sensitive JSON fields. You review the findings, select which ones to redact, preview the changes and export a new sanitized HAR file. The original file is never modified.",
  },
  {
    question: "Does the sanitizer remove cookies and authorization headers?",
    answer:
      "Yes. The recommended preset automatically selects high-confidence findings including Cookie headers, Set-Cookie headers, Authorization headers and cookie values for redaction. You can also choose the Maximum Privacy preset to remove all cookies, authentication headers, request bodies and response bodies.",
  },
  {
    question: "Can the scanner guarantee that every secret is found?",
    answer:
      "No. Automated scanning uses heuristics and may miss sensitive information or flag harmless values. Always review the sanitized HAR before sharing it. The viewer displays a permanent warning reminding you that automated redaction cannot guarantee complete secret removal.",
  },
  {
    question: "Can I remove request and response bodies?",
    answer:
      "Yes. You can remove individual request or response bodies, or use the Maximum Privacy preset to remove all request and response bodies at once. Removing bodies may reduce troubleshooting usefulness but increases privacy.",
  },
  {
    question: "Can I export a sanitized HAR file?",
    answer:
      "Yes. After reviewing and selecting redactions, click Export to download a sanitized HAR file. The exported file is valid JSON with the same structure as the original, with sensitive values replaced by [REDACTED] or removed according to your chosen strategy. The original file is never overwritten.",
  },
  {
    question: "Does FileViewerHub replay the captured network requests?",
    answer:
      "No. The viewer is read-only except for generating a sanitized copy. It never replays, sends, executes or fetches any captured request, URL or response body. Captured URLs are treated as data, not as active links.",
  },
  {
    question: "Can the viewer display a request waterfall?",
    answer:
      "Yes. The Waterfall tab shows requests in chronological order with relative start positions, total duration and a timing-segment breakdown for blocked, DNS, connect, SSL, send, wait and receive phases. You can zoom and click a bar to inspect the request.",
  },
  {
    question: "Why is a response body missing?",
    answer:
      'Some HAR files do not include response body text, especially for binary content or when the browser did not capture it. The viewer shows "No response body" when the content text is absent. It never fetches missing content from the captured URL.',
  },
  {
    question: "Can I open large HAR files on mobile?",
    answer:
      "The viewer uses a Web Worker and virtualized rendering to handle large files, but browser memory limits apply on all devices. If a file is too large for available memory, the viewer shows a helpful message instead of crashing. Very large files may be better suited to desktop developer tools.",
  },
  {
    question: "Is a HAR file the same as a PCAP file?",
    answer:
      "No. A HAR file is a JSON-based record of HTTP-level browser activity. A PCAP file is a packet-level network capture that can include lower-level protocols. FileViewerHub's HAR Viewer does not support PCAP files.",
  },
  {
    question: "Can I inspect HAR files from Chrome, Edge and Firefox?",
    answer:
      "Yes. The viewer targets commonly generated HAR 1.2-style files from Chrome, Edge, Firefox and other developer tools. Browser-specific and vendor-specific extension fields are preserved unless you explicitly remove them. The viewer does not claim perfect compatibility with every proprietary HAR variation.",
  },
];

const stickySections = [
  { id: "how-to-open", label: "How to open" },
  { id: "what-is-har", label: "What is HAR" },
  { id: "features", label: "Features" },
  { id: "what-you-can-inspect", label: "What you can inspect" },
  { id: "sanitizer", label: "Sanitizer" },
  { id: "har-vs-network-log", label: "HAR vs Network Log" },
  { id: "without-devtools", label: "Without DevTools" },
  { id: "view-sample", label: "Sample file" },
  { id: "programs", label: "Programs" },
  { id: "is-safe", label: "Is it safe" },
  { id: "faq", label: "FAQ" },
];

const harFacts = [
  { dt: "Extension", dd: ".har" },
  { dt: "Full name", dd: "HTTP Archive" },
  { dt: "Category", dd: "Developer & Network" },
  {
    dt: "Structure",
    dd: "JSON document containing captured HTTP request and response entries",
  },
  {
    dt: "Common data",
    dd: "URLs, methods, status codes, headers, cookies, bodies and timings",
  },
  {
    dt: "Common uses",
    dd: "Website troubleshooting, performance analysis and support diagnostics",
  },
  {
    dt: "Privacy risk",
    dd: "May contain authentication data, cookies, tokens and private request content",
  },
  {
    dt: "Related formats",
    dd: "JSON, NetLog, PCAP and browser network exports",
  },
  {
    dt: "Processing",
    dd: "Read-only local inspection and sanitization in FileViewerHub",
  },
];

const whatYouCanInspectItems = [
  "Request URLs",
  "HTTP methods",
  "Status codes",
  "Status text",
  "Domains",
  "Query parameters",
  "Request headers",
  "Response headers",
  "Cookies",
  "Request bodies",
  "Response bodies",
  "MIME types",
  "Redirects",
  "Cache information",
  "DNS timing",
  "Connection timing",
  "SSL timing",
  "Send time",
  "Wait time",
  "Receive time",
  "Server IP addresses",
  "HAR creator metadata",
  "Page timing information",
  "Privacy findings",
  "Sanitization changes",
];

const programs = [
  "Chrome DevTools (Windows, macOS, Linux)",
  "Microsoft Edge DevTools (Windows, macOS, Linux)",
  "Firefox Network Monitor (Windows, macOS, Linux)",
  "Browser developer tools (Safari, Opera, Brave)",
  "Performance-analysis tools (WebPageTest, Lighthouse)",
  "Support diagnostic tools (Fiddler, Charles Proxy)",
  "FileViewerHub (online, no install)",
];

export default function HarViewerPage() {
  return (
    <HarViewerClient
      viewerName="HAR Viewer"
      fileExtension=".har,application/json"
      fileFormatName="HAR HTTP Archive"
      heroTitle="Free Online HAR Viewer and Sanitizer"
      description="Open and inspect HAR network logs privately in your browser. Analyze requests, response timings, headers and bodies, then redact cookies, tokens and other sensitive information before sharing the file."
      trustBadges={[
        "No signup",
        "Local browser processing",
        "HAR files stay on your device",
        "Sensitive-data scanner and sanitizer",
      ]}
      dropZoneAcceptText="Drop your HAR file here"
      dropZoneSubText="Choose a .har network log from your device to inspect requests, analyze timings and scan for sensitive information locally in your browser."
      dropZoneIcon="upload_file"
      formatsTags={[".HAR", "HTTP Archive", "Developer & Network"]}
      howItWorksSteps={steps}
      faqs={faqs}
      ctaText="Drop your .har file above to analyze network requests, identify sensitive information and export a reviewed sanitized copy privately in your browser."
      ctaButtonText="Open HAR File"
      stickySections={stickySections}
      sampleFile={{
        label: "Try Sample HAR",
        url: "/samples/har/sample-network-session.har",
        filename: "sample-network-session.har",
        mimeType: "application/json",
      }}
    >
      {/* What is a HAR file? */}
      <section
        id="what-is-har"
        className="py-[36px] md:py-12 bg-surface border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            What is a HAR file?
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-start">
            <div className="md:col-span-2 space-y-6">
              <div className="bg-primary/5 border-l-4 border-primary rounded-r-xl p-5 md:p-6">
                <p className="text-on-surface font-medium text-base md:text-lg leading-relaxed m-0">
                  HAR stands for HTTP Archive. A HAR file is a JSON-based record
                  of browser network activity that can contain HTTP requests and
                  responses.
                </p>
              </div>
              <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
                A HAR file may contain URLs, headers, cookies, body data, status
                codes and timing information. Browsers and developer tools use
                HAR files for troubleshooting and performance analysis. Because
                HAR files capture real network activity, they may contain
                sensitive or private data such as authentication tokens and
                session cookies.
              </p>
              <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
                Viewing a HAR file does not require replaying its requests. A
                HAR file is different from a PCAP packet capture - it records
                HTTP-level browser activity, not low-level network packets.
              </p>
              <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
                Originally proposed by the Web Performance Working Group, the HAR
                format has become the industry standard for exporting HTTP
                transaction data. Support for generating HAR files is built
                directly into all major web browsers, including Google Chrome,
                Mozilla Firefox, Microsoft Edge, and Apple Safari.
              </p>
              <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
                When troubleshooting complex web application issues, sharing a HAR
                file allows support teams or developers to see exactly what
                happened on the user's side, down to the millisecond. This makes
                it an invaluable tool for diagnosing slow page loads, failed API
                calls, rendering bottlenecks, and tricky edge-case bugs that are
                difficult to reproduce.
              </p>
            </div>
            <QuickFacts title="HAR QUICK FACTS" facts={harFacts} />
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
            Powerful client-side HAR tools
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            FileViewerHub processes your HAR files inside your browser for
            instant request inspection, waterfall analysis and safe sanitization
            without compromising your privacy.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 md:gap-6">
            <div className="relative py-8 px-6 bg-surface-container-lowest border border-outline-variant/30 rounded-2xl shadow-sm">
              <span className="absolute top-6 right-6 text-[2.2rem] font-bold leading-none text-on-surface-variant/10 select-none pointer-events-none">
                1
              </span>
              <span className="inline-grid place-items-center w-[52px] h-[52px] rounded-xl bg-primary/10 text-primary mb-4">
                <MdNetworkCheck className="text-2xl select-none" />
              </span>
              <h3 className="text-lg md:text-[1.125rem] font-semibold tracking-tight text-on-surface leading-snug">
                Request and Waterfall Analysis
              </h3>
              <p className="mt-2 text-sm text-on-surface-variant leading-relaxed">
                Inspect requests, status codes, domains, resource sizes and
                detailed timing segments in a searchable workspace with a visual
                network waterfall.
              </p>
            </div>
            <div className="relative py-8 px-6 bg-surface-container-lowest border border-outline-variant/30 rounded-2xl shadow-sm">
              <span className="absolute top-6 right-6 text-[2.2rem] font-bold leading-none text-on-surface-variant/10 select-none pointer-events-none">
                2
              </span>
              <span className="inline-grid place-items-center w-[52px] h-[52px] rounded-xl bg-primary/10 text-primary mb-4">
                <MdShield className="text-2xl select-none" />
              </span>
              <h3 className="text-lg md:text-[1.125rem] font-semibold tracking-tight text-on-surface leading-snug">
                Sensitive-Data Detection
              </h3>
              <p className="mt-2 text-sm text-on-surface-variant leading-relaxed">
                Find authorization headers, cookies, tokens and other values
                that may be unsafe to share. Findings are categorized by
                confidence and masked by default.
              </p>
            </div>
            <div className="relative py-8 px-6 bg-surface-container-lowest border border-outline-variant/30 rounded-2xl shadow-sm">
              <span className="absolute top-6 right-6 text-[2.2rem] font-bold leading-none text-on-surface-variant/10 select-none pointer-events-none">
                3
              </span>
              <span className="inline-grid place-items-center w-[52px] h-[52px] rounded-xl bg-primary/10 text-primary mb-4">
                <MdDownload className="text-2xl select-none" />
              </span>
              <h3 className="text-lg md:text-[1.125rem] font-semibold tracking-tight text-on-surface leading-snug">
                Private HAR Sanitization
              </h3>
              <p className="mt-2 text-sm text-on-surface-variant leading-relaxed">
                Review proposed redactions and export a sanitized HAR copy
                without uploading the original network log. The original file is
                never modified.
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
            What you can inspect in a HAR file
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            FileViewerHub lets you safely inspect supported HAR content without
            executing scripts, replaying requests or loading remote resources.
            Not every value is present in every HAR file.
          </p>
          <FeaturesList items={whatYouCanInspectItems} />
        </div>
      </section>

      {/* Sanitizer explanation */}
      <section
        id="sanitizer"
        className="py-[36px] md:py-12 bg-surface-container-low border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            Sanitize sensitive HAR data before sharing
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            HAR files may contain login cookies, session identifiers,
            authorization headers, API keys, access tokens, refresh tokens,
            query parameters, form submissions, JSON request bodies, response
            bodies, email addresses, user identifiers, internal hostnames and
            server IP addresses.
          </p>
          <div className="bg-surface-container border border-outline-variant/30 rounded-xl p-5 md:p-6 space-y-4">
            <h3 className="text-base md:text-lg font-semibold text-on-surface">
              Sanitization workflow
            </h3>
            <ol className="space-y-2 text-sm text-on-surface-variant">
              <li>
                <span className="font-semibold text-on-surface">
                  1. Scan the HAR locally
                </span>{" "}
                - The privacy scanner identifies potentially sensitive content
                in headers, cookies, query parameters and bodies.
              </li>
              <li>
                <span className="font-semibold text-on-surface">
                  2. Review detected findings
                </span>{" "}
                - Findings are categorized by confidence and masked by default.
                You can reveal individual values explicitly.
              </li>
              <li>
                <span className="font-semibold text-on-surface">
                  3. Select redaction rules
                </span>{" "}
                - Choose which findings to redact, or apply a recommended or
                maximum-privacy preset.
              </li>
              <li>
                <span className="font-semibold text-on-surface">
                  4. Preview the sanitized result
                </span>{" "}
                - See a summary of changes before exporting.
              </li>
              <li>
                <span className="font-semibold text-on-surface">
                  5. Export a new HAR copy
                </span>{" "}
                - Download a sanitized HAR file with sensitive values replaced
                or removed.
              </li>
            </ol>
          </div>
          <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-4">
            <p className="text-xs text-on-surface-variant">
              <MdShield className="inline text-yellow-400 mr-1" />
              Automated detection cannot guarantee that every sensitive value
              will be found. Always review the sanitized HAR before sending it
              to another person or organization.
            </p>
          </div>
        </div>
      </section>

      {/* HAR vs browser network logs */}
      <section
        id="har-vs-network-log"
        className="py-[36px] md:py-12 bg-surface border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            HAR versus live browser network logs and PCAP
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 md:gap-6">
            <div className="bg-surface-container border border-outline-variant/30 rounded-xl p-5">
              <h3 className="text-base font-semibold text-on-surface mb-2">
                HAR
              </h3>
              <ul className="text-sm text-on-surface-variant space-y-1 list-disc list-inside">
                <li>Portable JSON file</li>
                <li>Contains exported request and response details</li>
                <li>Can be imported into compatible developer tools</li>
                <li>May contain sensitive information</li>
                <li>Does not contain every low-level network detail</li>
              </ul>
            </div>
            <div className="bg-surface-container border border-outline-variant/30 rounded-xl p-5">
              <h3 className="text-base font-semibold text-on-surface mb-2">
                Live browser network log
              </h3>
              <ul className="text-sm text-on-surface-variant space-y-1 list-disc list-inside">
                <li>Captured inside browser developer tools</li>
                <li>Can update while browsing</li>
                <li>May include browser-specific information</li>
                <li>Can be exported as HAR</li>
              </ul>
            </div>
            <div className="bg-surface-container border border-outline-variant/30 rounded-xl p-5">
              <h3 className="text-base font-semibold text-on-surface mb-2">
                PCAP
              </h3>
              <ul className="text-sm text-on-surface-variant space-y-1 list-disc list-inside">
                <li>Packet-level network capture</li>
                <li>Can include lower-level network protocols</li>
                <li>Requires substantially different parsing and analysis</li>
                <li>Is not supported by this HAR Viewer</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Without DevTools */}
      <section
        id="without-devtools"
        className="py-[36px] md:py-12 bg-surface-container-low border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            Open HAR files without Chrome DevTools
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            You can inspect supported HAR files without installing or opening
            Chrome DevTools, Microsoft Edge DevTools, Firefox Network Monitor,
            specialized HAR desktop software, a JSON editor or a network proxy.
            FileViewerHub provides a safe read-only inspection and sanitization
            workflow. It does not capture live network traffic or replay
            requests.
          </p>
        </div>
      </section>

      {/* Programs */}
      <section
        id="programs"
        className="py-[36px] md:py-12 bg-surface border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            Programs that open HAR files
          </h2>
          <ProgramsList programs={programs} />
        </div>
      </section>

      {/* Is it safe */}
      <section
        id="is-safe"
        className="py-[36px] md:py-12 bg-surface-container-low border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            Is it safe to open a HAR file online?
          </h2>
          <SecurityNote
            title="HAR safety"
            text="The HAR file is processed in browser memory. The file is not uploaded for standard viewing. Captured requests are never replayed. URLs are not opened automatically. Scripts and response bodies are not executed. Remote resources are not loaded automatically. Sensitive values are masked where appropriate. A sanitized copy can be generated locally."
          />
          <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-4">
            <p className="text-xs text-on-surface-variant">
              <MdShield className="inline text-yellow-400 mr-1" />
              HAR files may contain private account activity, cookies,
              authentication tokens, submitted form data, API requests and
              internal network details. Only open files from sources you trust,
              and review the sanitized result before sharing.
            </p>
          </div>
        </div>
      </section>
    </HarViewerClient>
  );
}
