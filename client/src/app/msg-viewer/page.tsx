import MsgViewerClient from "@/components/viewers/MsgViewerClient";
import { StepItem, FaqItem } from "@/components/shared/ViewerPageLayout";
import Link from "next/link";
import QuickFacts from "@/components/shared/QuickFacts";
import FeaturesList from "@/components/shared/FeaturesList";
import ProgramsList from "@/components/shared/ProgramsList";
import SecurityNote from "@/components/shared/SecurityNote";

import { MdLayers, MdSearch, MdShield } from "react-icons/md";

export const metadata = {
  title: { absolute: "Free MSG Viewer - Open Outlook Files Online | FileViewerHub" },
  description:
    "Open, view, and read Outlook MSG files privately in your browser. Extract attachments, headers, and body without Outlook. Processed locally in your browser.",
  alternates: {
    canonical: "https://fileviewerhub.com/msg-viewer",
  },
  openGraph: {
    title: "Free MSG Viewer - Open Outlook Files Online | FileViewerHub",
    description:
      "Open, view, and read Outlook MSG files privately in your browser. Extract attachments, headers, and body without Outlook. Processed locally in your browser.",
    url: "https://fileviewerhub.com/msg-viewer",
    siteName: "FileViewerHub",
    type: "website",
    images: [
      {
        url: "https://fileviewerhub.com/msg-viewer-online-browser-preview-dark.webp",
        width: 1200,
        height: 630,
        alt: "Online MSG viewer displaying Outlook email content and attachments in the browser",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Free MSG Viewer – Open Outlook Files Online | FileViewerHub",
    description:
      "Open, view, and read Outlook MSG files privately in your browser. Extract attachments, headers, and body without Outlook. Processed locally in your browser.",
    images: ["https://fileviewerhub.com/msg-viewer-online-browser-preview-dark.webp"],
  },
};

const steps: StepItem[] = [
  {
    num: 1,
    title: "Drop your file",
    body: "Drag and drop your .msg file into the upload zone, or click to browse files from your computer or mobile device.",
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
    body: "Our client-side parser reads and formats the Outlook MSG file directly on your device in milliseconds. No data is sent to external servers.",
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
    body: "Read email text, inspect headers, download attachments, or export the message to a PDF document before closing the tab.",
    icon: (
      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48" />
      </svg>
    ),
  },
];

const faqs: FaqItem[] = [
  {
    question: "What is an MSG file and how does Outlook use it?",
    answer: "An MSG file is a proprietary message file format developed by Microsoft Outlook. It is created when you drag an email, contact, task, or appointment out of Outlook onto your desktop or save a message via the Save As menu.",
  },
  {
    question: "Can I open MSG files on a Mac without Outlook?",
    answer: "Yes. Since MSG is Outlook's proprietary format, macOS users cannot open them natively. FileViewerHub runs inside your browser, allowing Mac users to view the entire email message, metadata, and attachments without Outlook.",
  },
  {
    question: "How can I view a MSG file sent by a client or vendor?",
    answer: "Instead of asking for a resend in a different format, drag and drop the .msg file into our viewer. The email content, sender headers, recipient lists, and embedded files are extracted and displayed instantly.",
  },
  {
    question: "Does this online MSG viewer require a paid license?",
    answer: "No. FileViewerHub is free and does not require Microsoft Outlook, a Microsoft 365 subscription, or Windows. It runs directly inside any modern web browser on any device.",
  },
  {
    question: "Is it safe to open confidential corporate MSG files here?",
    answer: "Yes, completely. Unlike server-side converters, our viewer uses local browser-based JavaScript parsing. Your email messages, corporate attachments, and business communications are never uploaded or sent to external servers.",
  },
  {
    question: "Can I extract and download attachments from an MSG file?",
    answer: "Yes. If the MSG file contains attachments, our local parser lists them clearly with their file names and sizes. You can click to download them directly to your local storage without network transmission.",
  },
  {
    question: "What is the difference between EML and MSG formats?",
    answer: "EML is an open standard MIME format used by most email clients like Thunderbird and Apple Mail, whereas MSG is a proprietary binary format exclusive to Microsoft Outlook. Use this viewer for .msg files.",
  },
];

const stickySections = [
  { id: "how-to-open", label: "How to open" },
  { id: "what-is-msg", label: "What is MSG" },
  { id: "features", label: "Features" },
  { id: "what-you-can-view", label: "What you can view" },
  { id: "without-outlook", label: "Without Outlook" },
  { id: "on-mac", label: "On Mac" },
  { id: "view-sample", label: "Sample file" },
  { id: "programs", label: "Programs" },
  { id: "convert", label: "Convert" },
  { id: "msg-vs-eml", label: "Compare" },
  { id: "is-safe", label: "Is it safe" },
  { id: "faq", label: "FAQ" }
];

const msgFacts = [
  { dt: "Extension", dd: ".msg" },
  { dt: "Full name", dd: "Outlook Message" },
  { dt: "Category", dd: "Email" },
  { dt: "Developer", dd: "Microsoft" },
  { dt: "Mime type", dd: "application/vnd.ms-outlook" },
  { dt: "Encoding", dd: "Compound File Binary" },
  { dt: "Related", dd: "EML, MBOX, PST, OST" }
];

const whatYouCanViewItems = [
  "Sender name and email address",
  "Recipients, plus CC/BCC where available",
  "Subject line",
  "Sent date and time",
  "Plain-text email body",
  "HTML email body where supported",
  "Headers and metadata",
  "Attachment names and sizes",
  "Downloadable attachments where supported"
];

const programs = [
  "Microsoft Outlook",
  "Microsoft 365",
  "Outlook for Mac",
  "Mozilla Thunderbird with add-ons",
  "Email conversion tools",
  "FileViewerHub (online, no install)"
];

export default function MsgViewerPage() {
  return (
    <MsgViewerClient
      viewerName="MSG Viewer"
      fileExtension=".msg"
      fileFormatName="Outlook Message"
      heroTitle="Free Online MSG Viewer"
      description="Open, view, and read Outlook MSG files privately in your browser. Extract attachments, headers, and body without Outlook. Processed locally in your browser."
      trustBadges={["No signup", "Local processing", "Files stay local", "Opens without Outlook"]}
      dropZoneAcceptText="Drop your MSG file here"
      dropZoneSubText="or choose a .msg file from your device"
      dropZoneIcon="mail"
      formatsTags={[".MSG", "Outlook Message", "E-mail"]}
      howItWorksSteps={steps}
      faqs={faqs}
      ctaText="Drop your .msg file above to view the email privately in your browser no Outlook, no upload."
      ctaButtonText="Open MSG file"
      stickySections={stickySections}
      sampleFile={{
        label: "Try Sample MSG",
        url: "/samples/msg/sample-outlook-message.msg",
        filename: "sample-outlook-message.msg",
        mimeType: "application/vnd.ms-outlook"
      }}
    >
      {/* What is a MSG file? */}
      <section id="what-is-msg" className="py-[36px] md:py-12 bg-surface border-b border-outline-variant/10">
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            What is a MSG file?
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-start">
            <div className="md:col-span-2 space-y-6">
              <div className="bg-primary/5 border-l-4 border-primary rounded-r-xl p-5 md:p-6">
                <p className="text-on-surface font-medium text-base md:text-lg leading-relaxed m-0">
                  An MSG file is a Microsoft Outlook message file that stores a single email, including the sender, recipients, subject, body, date, formatting, metadata, and any attachments.
                </p>
              </div>
              <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
                MSG files are commonly created when users save or export individual Outlook emails for archiving, sharing, compliance review, or record keeping.
              </p>
              <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
                Because MSG is an Outlook message format, it can be difficult to open on devices that do not have Microsoft Outlook installed. FileViewerHub helps you inspect supported MSG files directly in your browser.
              </p>
            </div>
            <QuickFacts title="MSG FILE – QUICK FACTS" facts={msgFacts} />
          </div>
        </div>
      </section>

      {/* Feature Highlights Section */}
      <section id="features" className="py-[36px] md:py-12 bg-surface-container-low border-b border-outline-variant/10">
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            Powerful Client-Side MSG Tools
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            FileViewerHub processes your Outlook MSG files inside your browser for instant viewing, metadata inspection, and attachment saving without compromising your privacy.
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
                Outlook License Not Required
              </h3>
              <p className="mt-2 text-sm text-on-surface-variant leading-relaxed">
                Opening Microsoft's proprietary MSG email files typically requires a paid Microsoft Outlook subscription or a Windows environment. Our free viewer eliminates this barrier, allowing macOS, Linux, and mobile users to access and read saved Outlook files instantly within their browser.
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
                Full Attachment Extraction
              </h3>
              <p className="mt-2 text-sm text-on-surface-variant leading-relaxed">
                Outlook emails often house critical file attachments, images, and embedded objects. Our parser parses the underlying Compound File Binary format of the MSG file on your device, extracting attachments so you can download them with a single click.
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
                Private & Sandboxed Previews
              </h3>
              <p className="mt-2 text-sm text-on-surface-variant leading-relaxed">
                Protect yourself from malicious tracking pixels or active scripts embedded inside saved messages. Our client-side parser opens MSG structures in a secure browser sandbox, stripping executable elements while rendering rich text formats and metadata details.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* What you can view inside a MSG file */}
      <section id="what-you-can-view" className="py-[36px] md:py-12 bg-surface border-b border-outline-variant/10">
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            What you can view inside a MSG file
          </h2>
          <FeaturesList items={whatYouCanViewItems} />
          <p className="text-on-surface-variant text-xs mt-6 opacity-80 italic">
            Some MSG files may contain non-standard formatting, embedded objects, encrypted content, or unsupported attachment structures. FileViewerHub displays supported fields where they can be safely parsed in the browser.
          </p>
        </div>
      </section>

      {/* Open MSG files without Outlook */}
      <section id="without-outlook" className="py-[36px] md:py-12 bg-surface-container-low border-b border-outline-variant/10">
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-4">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            Open MSG files without Outlook
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            You do not need Microsoft Outlook or Microsoft Office installed to open a supported MSG file. FileViewerHub works directly in a modern browser, which makes it useful on Windows, macOS, Linux, Chromebooks, and other devices.
          </p>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            This is helpful when someone sends you a saved Outlook message and you only need to inspect the email content, headers, or attachments without importing it into a mail client.
          </p>
        </div>
      </section>

      {/* Open MSG files on Mac */}
      <section id="on-mac" className="py-[36px] md:py-12 bg-surface border-b border-outline-variant/10">
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-4">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            Open MSG files on Mac
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            MSG files are associated with Microsoft Outlook, so they can be difficult to open on macOS without Outlook. FileViewerHub helps Mac users inspect supported MSG files directly in the browser without converting or importing the email first.
          </p>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            You can select a .msg file, view the message details, and check attachments where supported.
          </p>
        </div>
      </section>

      {/* What programs open MSG files? */}
      <section id="programs" className="py-[36px] md:py-12 bg-surface-container-low border-b border-outline-variant/10">
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            What programs open MSG files?
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            MSG files are mainly used by Microsoft Outlook, but there are several ways to inspect them depending on your device and workflow.
          </p>
          <ProgramsList programs={programs} />
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            Desktop email clients may be useful when you need full mailbox management. FileViewerHub is designed for quick viewing and inspection of supported MSG files without installing Outlook.
          </p>
        </div>
      </section>

      {/* Convert or export a MSG file */}
      <section id="convert" className="py-[36px] md:py-12 bg-surface border-b border-outline-variant/10">
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            Convert or export a MSG file
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            Where supported, FileViewerHub can help you export the email message as a clean PDF document for easier sharing or record keeping.
          </p>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            If your file uses the standard .eml format instead, use the{" "}
            <Link href="/eml-viewer" className="text-primary hover:underline font-semibold">
              EML Viewer
            </Link>
            .
          </p>
        </div>
      </section>

      {/* MSG vs EML */}
      <section id="msg-vs-eml" className="py-[36px] md:py-12 bg-surface-container-low border-b border-outline-variant/10">
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-4">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            MSG vs EML: what’s the difference?
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            MSG and EML are both email file formats, but they are not the same.
          </p>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            An MSG file is a Microsoft Outlook message format that may include Outlook-specific metadata, formatting, and attachment structures.
          </p>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            An EML file is a more standard email message format used by many email clients, including Thunderbird, Apple Mail, Windows Mail, and Outlook.
          </p>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            If your file ends in .msg, use this MSG Viewer. If your file ends in .eml, use the{" "}
            <Link href="/eml-viewer" className="text-primary hover:underline font-semibold">
              EML Viewer
            </Link>{" "}
            instead.
          </p>
        </div>
      </section>

      {/* Is it safe */}
      <section id="is-safe" className="py-[36px] md:py-12 bg-surface border-b border-outline-variant/10">
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-4">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            Is it safe to open MSG files online?
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            MSG files can contain private messages, business records, links, tracking pixels, and attachments. FileViewerHub is designed to reduce privacy risk by processing supported MSG files locally in your browser for standard viewing.
          </p>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            Your MSG file is not uploaded to FileViewerHub servers to display the email. The message is read on your device and shown inside your browser.
          </p>
          <SecurityNote
            title="Security note"
            text="Only open files from sources you trust. Be careful with links and attachments inside email files, especially if the sender is unknown."
          />
        </div>
      </section>
    </MsgViewerClient>
  );
}
