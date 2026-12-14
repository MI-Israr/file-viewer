import VcfViewerClient from "@/components/viewers/VcfViewerClient";
import { StepItem, FaqItem } from "@/components/shared/ViewerPageLayout";
import { MdDesktopWindows, MdDesktopMac, MdPhoneIphone, MdPhoneAndroid, MdSearch, MdLayers, MdShield } from "react-icons/md";
import QuickFacts from "@/components/shared/QuickFacts";
import FeaturesList from "@/components/shared/FeaturesList";
import ProgramsList from "@/components/shared/ProgramsList";
import SecurityNote from "@/components/shared/SecurityNote";

export const metadata = {
  title: { absolute: "Free VCF Viewer - Open vCard Files Online | FileViewerHub" },
  description:
    "Open, view, and preview VCF (vCard) files privately in your browser. Search contacts, extract photos, and export to CSV. Processed locally in your browser.",
  alternates: {
    canonical: "https://fileviewerhub.com/vcf-viewer",
  },
  openGraph: {
    title: "Free VCF Viewer - Open vCard Files Online | FileViewerHub",
    description:
      "Open, view, and preview VCF (vCard) files privately in your browser. Search contacts, extract photos, and export to CSV. Processed locally in your browser.",
    url: "https://fileviewerhub.com/vcf-viewer",
    siteName: "FileViewerHub",
    type: "website",
    images: [
      {
        url: "https://fileviewerhub.com/vcf-viewer-online-browser-preview-dark.webp",
        width: 1200,
        height: 630,
        alt: "VCF contact file viewer showing vCard contact details in the browser",
      },
    ],
  },
};

const steps: StepItem[] = [
  {
    num: 1,
    title: "Drop your file",
    body: "Drag and drop your .vcf file into the upload zone, or click to browse files from your computer or mobile device.",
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
    body: "Our client-side parser reads and formats the vCard contact details directly on your device in milliseconds. No data is sent to external servers.",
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
    body: "Browse, search, or filter contacts, copy fields, or download the entire list as a CSV file before closing the tab.",
    icon: (
      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
        <polyline points="17 21 17 13 7 13 7 21" />
        <polyline points="7 3 7 8 15 8" />
      </svg>
    ),
  },
];

const faqs: FaqItem[] = [
  {
    question: "What is a VCF file and how is it created?",
    answer: "A VCF (Virtual Contact File) or vCard is a standard format for saving contact card details. It is generated when exporting contacts from services like Google Contacts, iCloud/Apple Contacts, Microsoft Outlook, or sharing a contact from an Android or iPhone device.",
  },
  {
    question: "Which vCard versions does this VCF viewer support?",
    answer: "Our online viewer supports all major vCard specifications, including vCard 2.1, vCard 3.0, and vCard 4.0. It parses standard fields and encoded properties across different legacy and modern formats.",
  },
  {
    question: "What contact fields can I preview with this tool?",
    answer: "You can view all primary contact data stored inside the vCard, including full name, phone numbers (mobile, home, work), email addresses, physical addresses, job titles, companies, birthdays, notes, and even embedded profile photos.",
  },
  {
    question: "Can I open a VCF file that contains multiple contacts?",
    answer: "Yes, our client-side parser fully supports multi-contact VCF files. If your file contains dozens or hundreds of contact cards, the viewer lists them in a searchable table so you can inspect each profile individually.",
  },
  {
    question: "Why should I preview a VCF file here instead of opening it directly?",
    answer: "Opening a VCF file on your phone or computer often automatically imports the contacts, which can clutter your address book with duplicate entries or unwanted contacts. Our viewer lets you inspect and filter the data before deciding to import it.",
  },
  {
    question: "How do I export my vCard contacts to an Excel or CSV file?",
    answer: "After loading your VCF file into the viewer, click the export button to convert the entire contact list into a standard CSV spreadsheet file, which you can open in Excel, Numbers, or Google Sheets.",
  },
  {
    question: "Does my contact information get uploaded to any servers?",
    answer: "No. The parsing is done entirely on your device using JavaScript. Your contact names, phone numbers, and photos stay secure within your browser and are never sent or stored on our servers.",
  },
];

const stickySections = [
  { id: "how-to-open", label: "How to open" },
  { id: "what-is-vcf", label: "What is VCF" },
  { id: "features", label: "Features" },
  { id: "what-you-can-view", label: "What you can view" },
  { id: "platforms", label: "Platforms" },
  { id: "view-sample", label: "Sample file" },
  { id: "programs", label: "Programs" },
  { id: "is-safe", label: "Is it safe" },
  { id: "faq", label: "FAQ" }
];

const vcfFacts = [
  { dt: "Extension", dd: ".vcf" },
  { dt: "Full name", dd: "vCard File" },
  { dt: "Category", dd: "Contact Card" },
  { dt: "Developer", dd: "Internet Engineering Task Force" },
  { dt: "Mime type", dd: "text/vcard" },
  { dt: "Encoding", dd: "Plain Text (UTF-8)" },
  { dt: "Related", dd: "vCard, CSV" }
];

const features = [
  "Contact names and profile titles",
  "Multiple phone numbers (Mobile, Home, Work, etc.)",
  "Email addresses & social media tags",
  "Physical mailing addresses & zip codes",
  "Organization details, job titles, and departments",
  "Birthdays, anniversary dates, and URLs",
  "Embedded contact photos and avatars",
  "Multi-contact list parsing (all contacts extracted separately)"
];

const programs = [
  "Microsoft Outlook",
  "Apple Contacts (Mac / iOS)",
  "Google Contacts (Android / Web)",
  "Mozilla Thunderbird",
  "Windows Contacts",
  "FileViewerHub (online, no install)"
];

export default function VcfViewerPage() {
  return (
    <VcfViewerClient
      viewerName="VCF Viewer"
      fileExtension=".vcf"
      fileFormatName="vCard Contact"
      heroTitle="Free Online VCF Viewer"
      description="Open, view, and preview VCF (vCard) files privately in your browser. Search contacts, extract photos, and export to CSV. Processed locally in your browser."
      trustBadges={["No signup", "Local processing", "Files stay local", "Opens without Contacts"]}
      dropZoneAcceptText="Drop .vcf files here"
      dropZoneSubText="or click to browse your contacts list"
      dropZoneIcon="contacts"
      formatsTags={["vcf", "vcard"]}
      howItWorksSteps={steps}
      faqs={faqs}
      ctaText="Select your VCF file above to view contacts privately in your browser."
      ctaButtonText="Open VCF File"
      stickySections={stickySections}
      sampleFile={{
        label: "Try Sample VCF",
        url: "/samples/vcf/sample-contacts.vcf",
        filename: "sample-contacts.vcf",
        mimeType: "text/vcard"
      }}
    >
      {/* What Is a VCF File? */}
      <section id="what-is-vcf" className="py-[36px] md:py-12 bg-surface border-b border-outline-variant/10">
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            What Is a VCF File?
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-start">
            <div className="md:col-span-2 space-y-6">
              <div className="bg-primary/5 border-l-4 border-primary rounded-r-xl p-5 md:p-6">
                <p className="text-on-surface font-medium text-base md:text-lg leading-relaxed m-0">
                  A VCF (Virtual Contact File) or vCard is a standard format for saving contact card details. It is generated when exporting contacts from Gmail, iCloud/Apple Contacts, Microsoft Outlook, or sharing contacts via iPhone and Android.
                </p>
              </div>
              <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
                A single .vcf file can package one or hundreds of contacts. Each card contains key fields like name, phone numbers, email addresses, organizations, birthdays, notes, and profile photos.
              </p>
              <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
                FileViewerHub lets you preview and filter these contacts privately in your web browser. You can inspect contact details before deciding to import them into your address book, avoiding duplicates and clutter.
              </p>
            </div>
            <QuickFacts title="VCF FILE – QUICK FACTS" facts={vcfFacts} />
          </div>
        </div>
      </section>

      {/* Feature Highlights Section */}
      <section id="features" className="py-[36px] md:py-12 bg-surface-container-low border-b border-outline-variant/10">
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            Powerful Client-Side VCF Tools
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            FileViewerHub processes your vCard files inside your browser for instant viewing, searching, and exporting without compromising your privacy.
          </p>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 md:gap-6">
            {/* Feature 1 */}
            <div className="relative py-8 px-6 bg-surface-container-lowest border border-outline-variant/30 rounded-2xl shadow-sm">
              <span className="absolute top-6 right-6 text-[2.2rem] font-bold leading-none text-on-surface-variant/10 select-none pointer-events-none">
                1
              </span>
              <span className="inline-grid place-items-center w-[52px] h-[52px] rounded-xl bg-primary/10 text-primary mb-4">
                <MdSearch className="text-2xl select-none" />
              </span>
              <h3 className="text-lg md:text-[1.125rem] font-semibold tracking-tight text-on-surface leading-snug">
                Search & Filter Contacts
              </h3>
              <p className="mt-2 text-sm text-on-surface-variant leading-relaxed">
                VCF files exported from Google Contacts or iCloud often package your entire address book into a single file. Our viewer parses multi-contact vCard archives instantly, presenting them in a clean, scrollable interface. You can search by name, filter by phone number or organization, and locate specific contacts in milliseconds without importing anything to your local address book.
              </p>
            </div>

            {/* Feature 2 */}
            <div className="relative py-8 px-6 bg-surface-container-lowest border border-outline-variant/30 rounded-2xl shadow-sm">
              <span className="absolute top-6 right-6 text-[2.2rem] font-bold leading-none text-on-surface-variant/10 select-none pointer-events-none">
                2
              </span>
              <span className="inline-grid place-items-center w-[52px] h-[52px] rounded-xl bg-primary/10 text-primary mb-4">
                <MdLayers className="text-2xl select-none" />
              </span>
              <h3 className="text-lg md:text-[1.125rem] font-semibold tracking-tight text-on-surface leading-snug">
                Deep vCard Field Support
              </h3>
              <p className="mt-2 text-sm text-on-surface-variant leading-relaxed">
                Whether you have a legacy vCard 2.1 file from an old flip phone or a modern vCard 4.0 contact list, our parser reads all embedded data. Inspect names, multiple phone numbers, personal or work emails, physical mailing addresses, organization details, birthdays, notes, and even profile photos and avatars.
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
                Privacy-First CSV Export
              </h3>
              <p className="mt-2 text-sm text-on-surface-variant leading-relaxed">
                Need to import your contacts into Excel or Google Sheets? Convert your entire VCF contact list into a standard CSV spreadsheet with a single click. Because the parsing and conversion happen entirely in client-side JavaScript within your browser sandbox, your contact phone numbers and personal emails are never transmitted over the internet.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* What You Can View */}
      <section id="what-you-can-view" className="py-[36px] md:py-12 bg-surface border-b border-outline-variant/10">
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            What You Can View in a VCF File
          </h2>
          <FeaturesList items={features} />
        </div>
      </section>

      {/* Platform Guides */}
      <section id="platforms" className="py-[36px] md:py-12 bg-surface-container-low border-b border-outline-variant/10">
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-8">
          {/* Header */}
          <div className="space-y-4">
            <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
              Platform Guides: How to Open VCF Files on Any Device
            </h2>
            <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
              VCF files (vCards) are standard contact storage structures, but different operating systems handle them in unique ways. Use these step-by-step platform instructions to view and merge them natively.
            </p>
          </div>

          {/* Grid of Platforms */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-8">
            {/* Windows */}
            <div className="glass-card rounded-2xl border border-outline-variant/40 p-6 md:p-8 space-y-4 hover:border-primary/30 transition-all duration-300 bg-surface">
              <div className="flex items-center gap-3">
                <MdDesktopWindows className="text-primary text-3xl select-none" />
                <h3 className="text-lg font-bold text-on-surface">Opening VCF Files on Windows</h3>
              </div>
              <p className="text-on-surface-variant text-sm leading-relaxed">
                By default, double-clicking a .vcf file on Windows often only opens the first contact, ignoring the rest. FileViewerHub instantly parses and displays all contacts in bulk without polluting your Outlook or Windows Contacts app.
              </p>
            </div>

            {/* macOS */}
            <div className="glass-card rounded-2xl border border-outline-variant/40 p-6 md:p-8 space-y-4 hover:border-primary/30 transition-all duration-300 bg-surface">
              <div className="flex items-center gap-3">
                <MdDesktopMac className="text-primary text-3xl select-none" />
                <h3 className="text-lg font-bold text-on-surface">Opening VCF Files on macOS</h3>
              </div>
              <p className="text-on-surface-variant text-sm leading-relaxed">
                Mac users can double-click a .vcf file to automatically import it into the native macOS <strong>Contacts</strong> application. You can view all cards, organize them into groups, or search. Alternatively, use FileViewerHub to inspect file contents immediately without polluting your local address book.
              </p>
            </div>

            {/* iPhone/iOS */}
            <div className="glass-card rounded-2xl border border-outline-variant/40 p-6 md:p-8 space-y-4 hover:border-primary/30 transition-all duration-300 bg-surface">
              <div className="flex items-center gap-3">
                <MdPhoneIphone className="text-primary text-3xl select-none" />
                <h3 className="text-lg font-bold text-on-surface">Opening VCF Files on iPhone / iPad</h3>
              </div>
              <p className="text-on-surface-variant text-sm leading-relaxed">
                When you receive a .vcf attachment in Mail or Messages on iOS, tap the attachment. iOS will open a share/view dialog showing a list of all contacts. Tap "Add All Contacts" to merge them into your iCloud or local Apple Contacts, or tap individual cards to view them.
              </p>
            </div>

            {/* Android */}
            <div className="glass-card rounded-2xl border border-outline-variant/40 p-6 md:p-8 space-y-4 hover:border-primary/30 transition-all duration-300 bg-surface">
              <div className="flex items-center gap-3">
                <MdPhoneAndroid className="text-primary text-3xl select-none" />
                <h3 className="text-lg font-bold text-on-surface">Opening VCF Files on Android</h3>
              </div>
              <p className="text-on-surface-variant text-sm leading-relaxed">
                Open the native <strong>Contacts</strong> application, open the settings drawer, and look for "Import" or "Manage Contacts". Select Import from .vcf file, locate the downloaded card, and import the list to your Google Account or local storage database.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* What programs open VCF files? */}
      <section id="programs" className="py-[36px] md:py-12 bg-surface border-b border-outline-variant/10">
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            What programs open VCF files?
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            vCard files are compatible with standard operating system directories and email software.
          </p>
          <ProgramsList programs={programs} />
        </div>
      </section>

      {/* Is it safe */}
      <section id="is-safe" className="py-[36px] md:py-12 bg-surface-container-low border-b border-outline-variant/10">
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-4">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            Is It Safe to Open Contact Files Online?
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            Contact cards store personal names, phone numbers, addresses, and email connections. Our VCF viewer operates completely client-side in your web browser. When you select a file, it is read and parsed locally using JavaScript. Your contact data is never uploaded to our servers, assuring complete confidentiality and security.
          </p>
          <SecurityNote
            text="Contact lists can contain phone numbers and private emails. Process files only locally in sandboxed environments like FileViewerHub."
          />
        </div>
      </section>
    </VcfViewerClient>
  );
}
