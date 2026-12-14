import EmlViewerClient from "@/components/viewers/EmlViewerClient";
import { StepItem, FaqItem } from "@/components/shared/ViewerPageLayout";
import Link from "next/link";
import QuickFacts from "@/components/shared/QuickFacts";
import FeaturesList from "@/components/shared/FeaturesList";
import ProgramsList from "@/components/shared/ProgramsList";
import SecurityNote from "@/components/shared/SecurityNote";
import { MdLayers, MdSearch, MdShield } from "react-icons/md";

export const metadata = {
  title: { absolute: "Free EML Viewer - Open Email Files Online | FileViewerHub" },
  description:
    "Open, view, and read EML files privately in your browser. Preview sender headers, HTML emails, and download attachments. Processed locally in your browser.",
  alternates: {
    canonical: "https://fileviewerhub.com/eml-viewer",
  },
  openGraph: {
    title: "Free EML Viewer - Open Email Files Online | FileViewerHub",
    description:
      "Open, view, and read EML files privately in your browser. Preview sender headers, HTML emails, and download attachments. Processed locally in your browser.",
    url: "https://fileviewerhub.com/eml-viewer",
    siteName: "FileViewerHub",
    type: "website",
    images: [
      {
        url: "https://fileviewerhub.com/eml-viewer-online-browser-preview-dark.webp",
        width: 1200,
        height: 630,
        alt: "FileViewerHub EML viewer showing an email file opened privately in the browser",
      },
    ],
  },
};

const steps: StepItem[] = [
  {
    num: 1,
    title: "Drop your file",
    body: "Drag and drop your .eml file into the upload zone, or click to browse files from your computer or mobile device.",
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
    body: "Our client-side parser reads and formats the EML email message directly on your device in milliseconds. No data is sent to external servers.",
    icon: (
      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
        <circle cx="12" cy="12" r="3" />
      </svg>
    ),
  },
  {
    num: 3,
    title: "Export or move on",
    body: "Read formatted email text, inspect headers, download attachments, or export the message to a PDF document before closing the tab.",
    icon: (
      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48" />
      </svg>
    ),
  },
];

const faqs: FaqItem[] = [
  {
    question: "What is an EML file and how is it generated?",
    answer: "An EML file is an email message saved in the standard MIME format. It is created when you export or save an email from programs like Outlook, Apple Mail, Thunderbird, or when you download a message from a webmail service.",
  },
  {
    question: "Can I open EML files on a Mac without Outlook or Mail installed?",
    answer: "Yes, completely. FileViewerHub operates entirely in your web browser, allowing macOS users to view the email body, metadata, and files within any modern browser without needing to open native desktop applications.",
  },
  {
    question: "How can I view raw email headers in an EML file?",
    answer: "After dragging and dropping your EML file into our client-side viewer, you can select the headers tab to inspect the full list of metadata, including the detailed routing hops, authentication parameters, and server details.",
  },
  {
    question: "Does this online EML viewer support downloading email attachments?",
    answer: "Yes. When you load an EML message that contains files, our parser extracts the inline attachments locally and lists them with their respective file names and sizes. You can download them directly to your device.",
  },
  {
    question: "Is it safe to open confidential EML messages here?",
    answer: "Yes. Unlike other online converters that upload your emails to their servers, our tool processes the EML contents locally inside your browser. Your private communication remains on your device.",
  },
  {
    question: "Can I preview EML files without importing them into my mailbox?",
    answer: "Yes. This tool acts as a sandboxed previewer, allowing you to read sender details and content without registering an email account or polluting your local mailbox with new import entries.",
  },
  {
    question: "How does the parser handle HTML email formatting and styling?",
    answer: "Our viewer parses the HTML content inside the EML structure, renders rich styles safely, and sanitizes dangerous scripts or tracking elements to protect your browser sandbox while preserving visual layout.",
  },
];

const stickySections = [
  { id: "how-to-open", label: "How to open" },
  { id: "what-is-eml", label: "What is EML" },
  { id: "features", label: "Features" },
  { id: "what-you-can-view", label: "What you can view" },
  { id: "without-outlook", label: "Without Outlook" },
  { id: "view-sample", label: "Sample file" },
  { id: "programs", label: "Programs" },
  { id: "eml-vs-msg", label: "Compare" },
  { id: "is-safe", label: "Is it safe" },
  { id: "faq", label: "FAQ" }
];

const emlFacts = [
  { dt: "Extension", dd: ".eml" },
  { dt: "Full name", dd: "Email Message" },
  { dt: "Category", dd: "Email" },
  { dt: "Developer", dd: "MIME Standard" },
  { dt: "Mime type", dd: "message/rfc822" },
  { dt: "Encoding", dd: "Plain Text / MIME" },
  { dt: "Related", dd: "MSG, MBOX, PST, OST" }
];

const whatYouCanViewItems = [
  "Sender and recipient details",
  "Subject line",
  "Email date and time",
  "Plain text message body",
  "HTML email content",
  "Technical email headers",
  "File attachments",
  "Message formatting where supported"
];

const programs = [
  "Microsoft Outlook",
  "Mozilla Thunderbird",
  "Apple Mail",
  "Windows Mail",
  "Google Chrome / Firefox",
  "FileViewerHub (online, no install)"
];

export default function EmlViewerPage() {
  return (
    <EmlViewerClient
      viewerName="EML Viewer"
      fileExtension=".eml"
      fileFormatName="EML E-mail"
      heroTitle="Free Online EML Viewer"
      description="Open, view, and read EML files privately in your browser. Preview sender headers, HTML emails, and download attachments. Processed locally in your browser."
      trustBadges={["No signup", "Local processing", "Files stay local", "Opens without Outlook"]}
      dropZoneAcceptText="Drop your EML file here"
      dropZoneSubText="or click to select from your device"
      dropZoneIcon="mail"
      formatsTags={[".EML", "E-mail", "MIME message"]}
      howItWorksSteps={steps}
      faqs={faqs}
      ctaText="Select your EML file above to view the email message privately in your browser."
      ctaButtonText="Open EML File"
      stickySections={stickySections}
      sampleFile={{
        label: "Try Sample EML",
        url: "/samples/eml/sample-email.eml",
        filename: "sample-email.eml",
        mimeType: "message/rfc822"
      }}
    >
      {/* What Is an EML File? */}
      <section id="what-is-eml" className="py-[36px] md:py-12 bg-surface border-b border-outline-variant/10">
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            What Is an EML File?
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-start">
            <div className="md:col-span-2 space-y-6">
              <div className="bg-primary/5 border-l-4 border-primary rounded-r-xl p-5 md:p-6">
                <p className="text-on-surface font-medium text-base md:text-lg leading-relaxed m-0">
                  An EML file is a saved email message file used by email clients such as Microsoft Outlook, Mozilla Thunderbird, Apple Mail, Windows Mail, and other mail applications. It usually contains the sender, recipients, subject line, message date, email body, HTML formatting, plain text content, headers, and file attachments.
                </p>
              </div>
              <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
                To open an EML file with FileViewerHub, select your .eml file from your device or drag it into the viewer. The file is read locally inside your browser and displayed in a clean email preview.
              </p>
              <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
                You can view the message body, inspect email headers, check sender and recipient details, and download attachments if the email contains any.
              </p>
            </div>
            <QuickFacts title="EML FILE – QUICK FACTS" facts={emlFacts} />
          </div>
        </div>
      </section>

      {/* Feature Highlights Section */}
      <section id="features" className="py-[36px] md:py-12 bg-surface-container-low border-b border-outline-variant/10">
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            Powerful Client-Side EML Tools
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            FileViewerHub processes your email message files inside your browser for instant viewing, header inspection, and attachment saving without compromising your privacy.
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
                Sandboxed HTML & Rich Text
              </h3>
              <p className="mt-2 text-sm text-on-surface-variant leading-relaxed">
                Email files can contain tracking pixels, tracking links, or malicious scripts. Our client-side viewer parses EML structures in a secure sandbox, stripping active scripts while preserving rich text, inline styling, and core email components so you can read in-browser without risk.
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
                Inspect Raw Technical Headers
              </h3>
              <p className="mt-2 text-sm text-on-surface-variant leading-relaxed">
                Need to verify an email's source or check for spam indicators? Switch to the header view to inspect the full, raw MIME headers. Analyze sending servers, DKIM signatures, SPF results, and email routing history without cluttering your desktop email program.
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
                Extract Attachments Locally
              </h3>
              <p className="mt-2 text-sm text-on-surface-variant leading-relaxed">
                If your EML file contains attachments, our viewer lists them clearly with their file names, sizes, and formats. You can download any attachment directly to your device with a single click. The extraction happens locally, ensuring your files never travel over the network.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* What You Can View */}
      <section id="what-you-can-view" className="py-[36px] md:py-12 bg-surface border-b border-outline-variant/10">
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            What You Can View in an EML File
          </h2>
          <FeaturesList items={whatYouCanViewItems} />
          <p className="text-on-surface-variant text-xs mt-6 opacity-80 italic">
            Some EML files may contain non-standard formatting, external images, encrypted content, or unsupported attachment structures. FileViewerHub displays supported fields where they can be safely parsed in the browser.
          </p>
        </div>
      </section>

      {/* Open EML Files Without Outlook or Thunderbird */}
      <section id="without-outlook" className="py-[36px] md:py-12 bg-surface-container-low border-b border-outline-variant/10">
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-4">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            Open EML Files Without Outlook or Thunderbird
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            You do not need Microsoft Outlook, Mozilla Thunderbird, Apple Mail, or any desktop email client to open an EML file. FileViewerHub works directly in your browser, which makes it useful on Windows, macOS, Linux, Chromebooks, and mobile devices.
          </p>
        </div>
      </section>

      {/* What programs open EML files? */}
      <section id="programs" className="py-[36px] md:py-12 bg-surface border-b border-outline-variant/10">
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            What programs open EML files?
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            EML files are supported by most modern email systems, but can be viewed instantly without mail accounts using web utilities.
          </p>
          <ProgramsList programs={programs} />
        </div>
      </section>

      {/* EML vs MSG */}
      <section id="eml-vs-msg" className="py-[36px] md:py-12 bg-surface-container-low border-b border-outline-variant/10">
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-4">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            EML vs MSG: What Is the Difference?
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            EML and MSG are both email file formats, but they are different.
          </p>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            An EML file is a standard email message format used by many mail clients, including Thunderbird, Apple Mail, Windows Mail, and Outlook.
          </p>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            A MSG file is a Microsoft Outlook message format that may include Outlook-specific metadata and formatting.
          </p>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            If your file ends in .eml, use this EML Viewer. If your file ends in .msg, use the MSG Viewer instead.
          </p>
        </div>
      </section>

      {/* Is it safe */}
      <section id="is-safe" className="py-[36px] md:py-12 bg-surface border-b border-outline-variant/10">
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-4">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            Is It Safe to Open EML Files Online?
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            Many email message files can contain hidden web beacons, tracking pixels, or dynamic scripts that violate your privacy. Our EML viewer runs entirely inside your browser sandbox and strips executable scripts from HTML emails. Since the file is processed locally in your browser and is not uploaded to our servers for standard viewing, your email content stays on your device during processing.
          </p>
          <SecurityNote
            text="Only open EML files from sources you trust. Be careful with links and attachments inside email files, especially if the sender is unknown."
          />
        </div>
      </section>
    </EmlViewerClient>
  );
}

