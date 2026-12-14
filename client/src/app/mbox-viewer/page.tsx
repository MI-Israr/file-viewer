import MboxViewerClient from "@/components/viewers/MboxViewerClient";
import { StepItem, FaqItem } from "@/components/shared/ViewerPageLayout";
import Link from "next/link";
import QuickFacts from "@/components/shared/QuickFacts";
import FeaturesList from "@/components/shared/FeaturesList";
import ProgramsList from "@/components/shared/ProgramsList";
import SecurityNote from "@/components/shared/SecurityNote";

import { MdLayers, MdSearch, MdShield } from "react-icons/md";

export const metadata = {
  title: { absolute: "Free MBOX Viewer - Open Google Takeout Files | FileViewerHub" },
  description:
    "Open, search, and inspect MBOX mailbox files in your browser, including Google Takeout archives, without installing email software.",
  alternates: {
    canonical: "https://fileviewerhub.com/mbox-viewer",
  },
  openGraph: {
    title: "Free MBOX Viewer - Open Google Takeout Files | FileViewerHub",
    description:
      "Open, search, and inspect MBOX mailbox files in your browser, including Google Takeout archives, without installing email software.",
    url: "https://fileviewerhub.com/mbox-viewer",
    siteName: "FileViewerHub",
    type: "website",
    images: [
      {
        url: "https://fileviewerhub.com/mbox-email-archive-viewer-dark.webp",
        width: 1200,
        height: 630,
        alt: "MBOX email archive viewer showing searchable mailbox messages in FileViewerHub",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Free MBOX Viewer - Open Google Takeout Files | FileViewerHub",
    description:
      "Open, search, and inspect MBOX mailbox files in your browser, including Google Takeout archives, without installing email software.",
    images: ["https://fileviewerhub.com/mbox-email-archive-viewer-dark.webp"],
  },
};

const steps: StepItem[] = [
  {
    num: 1,
    title: "Drop your file",
    body: "Drag and drop your .mbox file (like a Google Takeout export) into the secure browser sandbox.",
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
    body: "Our client-side parser reads and formats the MBOX mailbox database directly on your device in milliseconds. No data is sent to external servers.",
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
    body: "Browse the message index, search emails, view HTML formatting, and download attachments before closing the tab.",
    icon: (
      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="11" cy="11" r="8" />
        <line x1="21" y1="21" x2="16.65" y2="16.65" />
      </svg>
    ),
  },
];

const faqs: FaqItem[] = [
  {
    question: "What is an MBOX file and where does it come from?",
    answer: "An MBOX (Mailbox) file is a single text file containing a collection of concatenated email messages. They are commonly created when exporting emails from Google Takeout (Gmail backup), Apple Mail, Mozilla Thunderbird, or email archiving systems.",
  },
  {
    question: "Can I open MBOX files without Thunderbird or Outlook?",
    answer: "Yes. You do not need to install Thunderbird, configure email accounts, or run database setup converters. FileViewerHub loads, reads, and indexes the entire mailbox archive inside any modern web browser.",
  },
  {
    question: "How can I view a Google Takeout Gmail backup file?",
    answer: "After downloading your Google Takeout archive, extract the .mbox file from the ZIP archive and drop it directly into our browser-based MBOX viewer. You can immediately search, filter, and inspect all archived messages.",
  },
  {
    question: "Does this online MBOX viewer have mailbox file size limits?",
    answer: "The browser-based MBOX viewer supports mailbox files up to 25 MB. All parsing occurs entirely client-side within your browser without uploading your messages to any server.",
  },
  {
    question: "How can I search for specific emails inside a large MBOX file?",
    answer: "Our in-browser viewer builds a searchable message index. You can use the search bar to instantly query and filter emails by sender name, email address, subject line, or date range in real-time.",
  },
  {
    question: "Is my private email archive uploaded to any web servers?",
    answer: "No. FileViewerHub operates entirely client-side using JavaScript. Your email content, attachments, and routing details remain inside your browser sandbox and are never sent or stored on external servers.",
  },
  {
    question: "Can I extract individual email messages and download attachments?",
    answer: "Yes. When you select an email message from the sidebar index, the viewer renders the body text and parses attachments locally. You can download files or save individual messages directly to your computer.",
  },
];

const stickySections = [
  { id: "how-to-open", label: "How to open" },
  { id: "what-is-mbox", label: "What is MBOX" },
  { id: "features", label: "Features" },
  { id: "what-you-can-view", label: "What you can view" },
  { id: "google-takeout", label: "Google Takeout" },
  { id: "view-sample", label: "Sample file" },
  { id: "programs", label: "Programs" },
  { id: "mbox-vs-eml", label: "Compare" },
  { id: "is-safe", label: "Is it safe" },
  { id: "faq", label: "FAQ" }
];

const mboxFacts = [
  { dt: "Extension", dd: ".mbox" },
  { dt: "Full name", dd: "Mailbox Archive" },
  { dt: "Category", dd: "Email Archive" },
  { dt: "Developer", dd: "Various Standardizers" },
  { dt: "Mime type", dd: "application/mbox" },
  { dt: "Encoding", dd: "Concatenated Plain Text" },
  { dt: "Related", dd: "EML, MSG, PST, OST" }
];

const whatYouCanViewItems = [
  "Mailbox database structure & folders",
  "Sender, recipient, and date metadata",
  "Subject lines and email index",
  "Technical MIME headers",
  "Plain text email messages",
  "HTML rich body formatting",
  "Technical email headers",
  "Embedded images and downloadable attachments"
];

const programs = [
  "Microsoft Outlook (requires converter)",
  "Mozilla Thunderbird",
  "Apple Mail",
  "Google Takeout exports",
  "FileViewerHub (online, no install)"
];

export default function MboxViewerPage() {
  return (
    <MboxViewerClient
      viewerName="MBOX Viewer"
      fileExtension=".mbox"
      fileFormatName="MBOX Archive"
      heroTitle="Free Online MBOX Viewer"
      description="Open, view, and search MBOX mailbox archives privately in your browser. Perfect for Google Takeout Gmail backups. Processed locally in your browser with no size limits."
      trustBadges={["No signup", "Local processing", "Files stay local", "Opens without Thunderbird"]}
      dropZoneAcceptText="Drop your MBOX file here"
      dropZoneSubText="or click to select from your device"
      dropZoneIcon="mail_outline"
      formatsTags={[".MBOX", "Mailbox Archive", "Thunderbird"]}
      howItWorksSteps={steps}
      faqs={faqs}
      ctaText="Select your MBOX file above to browse mailbox messages privately in your browser."
      ctaButtonText="Open MBOX File"
      stickySections={stickySections}
      sampleFile={{
        label: "Try Sample MBOX",
        url: "/samples/mbox/sample-mailbox.mbox",
        filename: "sample-mailbox.mbox",
        mimeType: "application/mbox"
      }}
    >
      {/* What Is an MBOX File? */}
      <section id="what-is-mbox" className="py-[36px] md:py-12 bg-surface border-b border-outline-variant/10">
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            What Is an MBOX File?
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-start">
            <div className="md:col-span-2 space-y-6">
              <div className="bg-primary/5 border-l-4 border-primary rounded-r-xl p-5 md:p-6">
                <p className="text-on-surface font-medium text-base md:text-lg leading-relaxed m-0">
                  An MBOX file is a mailbox archive format used to store multiple email messages in a single file. It is commonly used by email clients and export tools such as Google Takeout, Mozilla Thunderbird, Apple Mail, and other mailbox backup systems.
                </p>
              </div>
              <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
                MBOX files are useful when you need to archive, move, inspect, or search large collections of email messages outside your regular inbox.
              </p>
              <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
                To open an MBOX file with FileViewerHub, select your .mbox file from your device or drag it into the viewer. The file is processed locally in your browser, and the mailbox is indexed so you can browse individual messages.
              </p>
            </div>
            <QuickFacts title="MBOX FILE – QUICK FACTS" facts={mboxFacts} />
          </div>
        </div>
      </section>

      {/* Feature Highlights Section */}
      <section id="features" className="py-[36px] md:py-12 bg-surface-container-low border-b border-outline-variant/10">
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            Powerful Client-Side MBOX Tools
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            FileViewerHub processes your email archive files inside your browser for instant viewing, search querying, and attachment downloading without compromising your privacy.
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
                Fast Local Mailbox Indexing
              </h3>
              <p className="mt-2 text-sm text-on-surface-variant leading-relaxed">
                MBOX files can package thousands of emails into a single heavy text file. Our client-side indexer parses the database structure directly on your device, creating a clean, scrollable message list. You can navigate between email folders, browse sender indexes, and preview contents in milliseconds without importing into an email client.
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
                Advanced Sender & Subject Search
              </h3>
              <p className="mt-2 text-sm text-on-surface-variant leading-relaxed">
                Searching through a massive Gmail backup is effortless with our built-in search. Filter messages instantly by sender, recipient, subject line, or date range. The search runs entirely in your browser's local memory, delivering lightning-fast results without sending queries to a server.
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
                Extract Attachments Privately
              </h3>
              <p className="mt-2 text-sm text-on-surface-variant leading-relaxed">
                Identify and download document, image, and PDF attachments from any email in the MBOX archive. Our parser decodes the attachments locally within your browser sandbox, keeping your private files, spreadsheets, and photos secure on your machine.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* What You Can View */}
      <section id="what-you-can-view" className="py-[36px] md:py-12 bg-surface border-b border-outline-variant/10">
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            What You Can View inside an MBOX Archive
          </h2>
          <FeaturesList items={whatYouCanViewItems} />
        </div>
      </section>

      {/* Open Google Takeout MBOX Files */}
      <section id="google-takeout" className="py-[36px] md:py-12 bg-surface-container-low border-b border-outline-variant/10">
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-8">
          <div className="space-y-4">
            <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
              Open Google Takeout MBOX Files
            </h2>
            <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
              Google Takeout exports Gmail messages as MBOX files. FileViewerHub helps you inspect these exported mailbox archives without importing them into another email client. After downloading your Google Takeout archive, extract the .mbox file and open it in the MBOX Viewer to browse your saved Gmail messages.
            </p>
          </div>

          <div className="space-y-4" id="thunderbird-and-apple">
            <h3 className="text-xl font-bold tracking-tight text-on-surface">
              Open Thunderbird and Apple Mail MBOX Archives
            </h3>
            <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
              Mozilla Thunderbird and Apple Mail also use MBOX-style mailbox files for storing email folders and archives. FileViewerHub can help you open supported MBOX archives directly in the browser, making it easier to inspect email backups without installing or configuring a mail client.
            </p>
          </div>
        </div>
      </section>

      {/* What programs open MBOX files? */}
      <section id="programs" className="py-[36px] md:py-12 bg-surface border-b border-outline-variant/10">
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            What programs open MBOX files?
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            Mailbox archives are standard and supported by several email client utilities.
          </p>
          <ProgramsList programs={programs} />
        </div>
      </section>

      {/* MBOX vs EML */}
      <section id="mbox-vs-eml" className="py-[36px] md:py-12 bg-surface-container-low border-b border-outline-variant/10">
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-4">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            MBOX vs EML: What Is the Difference?
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            An MBOX file usually contains many email messages inside one mailbox archive. An EML file usually stores one individual email message.
          </p>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            If you have a full mailbox export, use the MBOX Viewer. If you have a single saved email message, use the <Link href="/eml-viewer" className="text-primary hover:underline">EML Viewer</Link>.
          </p>
        </div>
      </section>

      {/* Is it safe */}
      <section id="is-safe" className="py-[36px] md:py-12 bg-surface border-b border-outline-variant/10">
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <div>
            <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
              Is It Safe to Open MBOX Files Online?
            </h2>
            <p className="text-on-surface-variant text-sm md:text-base leading-relaxed mt-3">
              MBOX files can contain years of private emails, attachments, business records, and personal information. FileViewerHub is designed to reduce privacy risk by processing supported MBOX files locally in your browser. Your MBOX file is not uploaded to FileViewerHub servers for standard viewing. The mailbox is read on your own device, and the email content remains inside your browser during processing.
            </p>
            <SecurityNote
              text="MBOX files can contain large personal email history. Keep files secure on your device and only view trusted archives."
            />
          </div>

          <div className="pt-6 border-t border-outline-variant/20" id="large-mbox-tips">
            <h3 className="text-xl font-bold tracking-tight text-on-surface">
              Tips for Large MBOX Archives
            </h3>
            <p className="text-on-surface-variant text-sm md:text-base leading-relaxed mt-2">
              Large MBOX files may take longer to open because they can contain thousands of email messages. For better performance, use a modern desktop browser, close unnecessary tabs, and work with smaller mailbox exports where possible.
            </p>
          </div>
        </div>
      </section>
    </MboxViewerClient>
  );
}
