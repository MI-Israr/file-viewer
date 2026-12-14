import TopNavBar from "@/components/layout/TopNavBar";
import Footer from "@/components/layout/Footer";
import Link from "next/link";
import JsonLd from "@/components/seo/JsonLd";

export const metadata = {
  title: "Privacy Policy",
  description:
    "Read how FileViewerHub handles file processing, browser storage, diagnostics, analytics, and other privacy-related data practices.",
  alternates: {
    canonical: "https://fileviewerhub.com/privacy",
  },
  openGraph: {
    title: "Privacy Policy | FileViewerHub",
    description:
      "Read how FileViewerHub handles file processing, browser storage, diagnostics, analytics, and other privacy-related data practices.",
    url: "https://fileviewerhub.com/privacy",
    siteName: "FileViewerHub",
    type: "website",
    images: [
      {
        url: "https://fileviewerhub.com/default-social-preview-dark.webp",
        width: 1200,
        height: 630,
        alt: "FileViewerHub"
      }
    ]
  },
  twitter: {
    card: "summary_large_image",
    title: "Privacy Policy | FileViewerHub",
    description:
      "Read how FileViewerHub handles file processing, browser storage, diagnostics, analytics, and other privacy-related data practices.",
    images: ["https://fileviewerhub.com/default-social-preview-dark.webp"]
  }
};

const privacySchema = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": "https://fileviewerhub.com/#organization",
      "name": "FileViewerHub",
      "url": "https://fileviewerhub.com/",
      "logo": "https://fileviewerhub.com/icon.svg",
      "description": "FileViewerHub provides privacy-first browser-based file viewers for supported file formats."
    },
    {
      "@type": "WebSite",
      "@id": "https://fileviewerhub.com/#website",
      "name": "FileViewerHub",
      "alternateName": "File Viewer Hub",
      "url": "https://fileviewerhub.com/",
      "description": "FileViewerHub is a private online file viewer for supported file formats.",
      "publisher": {
        "@id": "https://fileviewerhub.com/#organization"
      }
    },
    {
      "@type": "WebPage",
      "@id": "https://fileviewerhub.com/privacy#webpage",
      "url": "https://fileviewerhub.com/privacy",
      "name": "Privacy Policy | FileViewerHub",
      "description": "Read the FileViewerHub Privacy Policy to learn how our private online file viewer processes supported files locally in your browser.",
      "isPartOf": {
        "@id": "https://fileviewerhub.com/#website"
      },
      "publisher": {
        "@id": "https://fileviewerhub.com/#organization"
      }
    }
  ]
};

export default function PrivacyPage() {
  return (
    <>
      <JsonLd schema={privacySchema} />
      <TopNavBar />
      <main className="flex-grow max-w-4xl mx-auto px-margin-mobile md:px-margin-desktop py-12 md:py-20 text-on-surface">
        <div className="space-y-8 md:space-y-12">
          {/* Header */}
          <div className="border-b border-outline-variant/30 pb-6">
            <h1 className="font-sans text-3xl md:text-5xl font-bold tracking-tight text-on-surface mb-2">
              Privacy Policy
            </h1>
            <p className="text-on-surface-variant text-sm font-mono">
              Last updated: June 30, 2026
            </p>
          </div>

          {/* Intro Section */}
          <section className="space-y-4">
            <p className="text-on-surface-variant leading-relaxed">
              FileViewerHub is a privacy-first online file viewer designed to help users open supported file formats directly in the browser without requiring software installation for basic viewing.
            </p>
            <p className="text-on-surface-variant leading-relaxed">
              Our main privacy principle is simple: your files are processed locally in your browser and are not uploaded to our servers for viewing. The only exception is a file you deliberately choose to save to an account, which is described in section 6.
            </p>
            <p className="text-on-surface-variant leading-relaxed">
              This Privacy Policy explains how FileViewerHub handles file processing, technical data, browser storage, and user privacy.
            </p>
          </section>

          {/* Section 1 */}
          <section className="space-y-4">
            <h2 className="text-xl md:text-2xl font-bold text-primary">
              1. Our Privacy Commitment
            </h2>
            <p className="text-on-surface-variant leading-relaxed">
              At FileViewerHub, we believe your files should stay under your control.
            </p>
            <p className="text-on-surface-variant leading-relaxed">
              Many online file viewers require users to upload sensitive files to a remote server before they can be opened. These files may include saved emails, mailbox archives, contact lists, database files, and attachments.
            </p>
            <p className="text-on-surface-variant leading-relaxed">
              FileViewerHub uses a different approach. Supported files are opened and processed locally inside your browser whenever possible. This helps reduce privacy risk because your file contents remain on your own device.
            </p>
          </section>

          {/* Section 2 */}
          <section className="space-y-4">
            <h2 className="text-xl md:text-2xl font-bold text-primary">
              2. How We Process Your Files
            </h2>
            <p className="text-on-surface-variant leading-relaxed">
              When you select, drag, or drop a file into FileViewerHub, the browser reads the file locally using browser-based technologies such as the HTML5 File Reader API.
            </p>
            <p className="text-on-surface-variant leading-relaxed">
              Depending on the file type, FileViewerHub may use JavaScript parsers or WebAssembly-based tools to display file contents inside your browser.
            </p>
            <p className="text-on-surface-variant leading-relaxed">
              This means:
            </p>
            <ul className="list-disc pl-6 space-y-2 text-on-surface-variant leading-relaxed">
              <li>Your supported files are processed locally in your browser</li>
              <li>File contents are not uploaded to FileViewerHub servers for viewing</li>
              <li>We do not store opened file contents in our databases, unless you are signed in and explicitly choose to save a file to your account (see section 6)</li>
              <li>We do record which viewer you used, whether it worked, and your file&rsquo;s extension and rough size band, but never its name or contents (see section 4b)</li>
              <li>Email bodies, contact details, database records, and attachments remain on your device during normal viewer use</li>
            </ul>
            <p className="text-on-surface-variant leading-relaxed">
              This local-processing model applies across all supported viewer tools on FileViewerHub.
            </p>
          </section>

          {/* Section 3 */}
          <section className="space-y-4">
            <h2 className="text-xl md:text-2xl font-bold text-primary">
              3. File Content We Do Not Collect
            </h2>
            <p className="text-on-surface-variant leading-relaxed">
              FileViewerHub does not collect, view, store, sell, or share the contents of files opened through our browser-based viewer tools.
            </p>
            <p className="text-on-surface-variant leading-relaxed">
              We do not intentionally collect or store:
            </p>
            <ul className="list-disc pl-6 space-y-2 text-on-surface-variant leading-relaxed">
              <li>Email message and mailbox archive contents</li>
              <li>Contact cards and address book details</li>
              <li>Database tables, schemas, and records</li>
              <li>Spreadsheet rows, data tables, and dataset records</li>
              <li>Developer logs, notebook code, and network traces</li>
              <li>Financial statements and transaction ledgers</li>
              <li>Image, photo, and document contents</li>
              <li>GPS, route, and geospatial coordinates</li>
              <li>File attachments</li>
              <li>Personal file data opened in the viewer</li>
            </ul>
            <p className="text-on-surface-variant leading-relaxed">
              File viewing is designed to happen locally in your browser.
            </p>
          </section>

          {/* Section 4 */}
          <section className="space-y-4">
            <h2 className="text-xl md:text-2xl font-bold text-primary">
              4. Technical Data and Infrastructure Logs
            </h2>
            <p className="text-on-surface-variant leading-relaxed">
              FileViewerHub may be hosted on modern cloud infrastructure, such as Vercel or similar providers. These systems may process standard technical logs to keep the website secure, reliable, and functional.
            </p>
            <p className="text-on-surface-variant leading-relaxed">
              Technical logs may include information such as:
            </p>
            <ul className="list-disc pl-6 space-y-2 text-on-surface-variant leading-relaxed">
              <li>Request time</li>
              <li>Requested page URL</li>
              <li>IP address</li>
              <li>User agent</li>
              <li>Browser or device type</li>
              <li>Error or diagnostic information</li>
            </ul>
            <p className="text-on-surface-variant leading-relaxed">
              These logs are used for security, performance monitoring, debugging, and abuse prevention.
            </p>
            <p className="text-on-surface-variant leading-relaxed font-bold">
              Most importantly, these logs do not include the contents of files opened with FileViewerHub.
            </p>
          </section>

          {/* Section 4b - usage analytics */}
          <section className="space-y-4">
            <h2 className="text-xl md:text-2xl font-bold text-primary">
              4b. Usage Analytics We Collect Ourselves
            </h2>
            <p className="text-on-surface-variant leading-relaxed">
              In addition to the third-party analytics described above, FileViewerHub records a small amount of usage data in its own database. This is what tells us which viewers people use, which ones fail, and which file formats we should support next.
            </p>
            <p className="text-on-surface-variant leading-relaxed">
              What we record when a viewer is used:
            </p>
            <ul className="list-disc pl-6 space-y-2 text-on-surface-variant leading-relaxed">
              <li>Which viewer was opened, and whether the file opened successfully or failed</li>
              <li>The file&rsquo;s extension and a rough size band (for example &ldquo;1-10MB&rdquo;)</li>
              <li>Our own error code and processing stage when something fails</li>
              <li>How long the file took to open</li>
              <li>Browser family, operating system family and device type (for example &ldquo;Firefox, Windows, desktop&rdquo;)</li>
              <li>The page path you were on, without any query string</li>
              <li>Terms typed into the site search, and how many results they returned</li>
              <li>Which blog articles are read</li>
              <li>File extensions we could not open, so we can decide which viewer to build next</li>
            </ul>
            <p className="text-on-surface-variant leading-relaxed">
              What we never record: your file names, your file paths, any part of your file&rsquo;s contents, your IP address, or the raw text of a parser error. Your IP address is used momentarily to rate-limit abusive requests and is not stored.
            </p>
            <h3 className="text-lg font-bold text-on-surface pt-2">
              Session identifier
            </h3>
            <p className="text-on-surface-variant leading-relaxed">
              So we can tell how many people used a viewer rather than only how many times it was used, each browser tab is given a random identifier. It is stored in your browser&rsquo;s session storage, not in a cookie, and it is deleted when you close the tab. It cannot be used to link two separate visits, to identify you, or to follow you to another website.
            </p>
            <p className="text-on-surface-variant leading-relaxed">
              If you are signed in, usage events are additionally linked to your account, consistent with the file history described in section 6.
            </p>
            <h3 className="text-lg font-bold text-on-surface pt-2">
              Retention
            </h3>
            <p className="text-on-surface-variant leading-relaxed">
              Individual usage records are deleted automatically after 180 days. Aggregated counts derived from them may be kept longer, as they no longer relate to an individual visit.
            </p>
          </section>

          {/* Section 5 */}
          <section className="space-y-4">
            <h2 className="text-xl md:text-2xl font-bold text-primary">
              5. Cookies and Local Storage
            </h2>
            <p className="text-on-surface-variant leading-relaxed">
              FileViewerHub does not currently use tracking, advertising, or profiling cookies.
            </p>
            <p className="text-on-surface-variant leading-relaxed">
              We may use local browser storage only for simple website functionality or interface preferences, such as remembering light mode or dark mode.
            </p>
            <p className="text-on-surface-variant leading-relaxed">
              Local storage is not used to:
            </p>
            <ul className="list-disc pl-6 space-y-2 text-on-surface-variant leading-relaxed">
              <li>Store opened file contents</li>
              <li>Track file activity</li>
              <li>Store email contents</li>
              <li>Store contact details</li>
              <li>Store database records</li>
              <li>Store attachments</li>
              <li>Track users across other websites</li>
            </ul>
            <p className="text-on-surface-variant leading-relaxed">
              For more details, please read our{" "}
              <Link href="/cookie-policy" className="text-primary hover:underline font-bold">
                Cookie Policy
              </Link>
              .
            </p>
          </section>

          {/* Section 6 */}
          <section className="space-y-4">
            <h2 className="text-xl md:text-2xl font-bold text-primary">
              6. Accounts and Registration
            </h2>
            <p className="text-on-surface-variant leading-relaxed">
              FileViewerHub does not require account registration to use core file viewer tools. Every viewer works fully signed out, and signing in never changes how a file is parsed: it is still read locally in your browser.
            </p>
            <p className="text-on-surface-variant leading-relaxed">
              If you choose to create an account, we store your email address and, optionally, a display name. Authentication is handled by Supabase, our authentication and database provider, acting as a data processor on our behalf.
            </p>
            <h3 className="text-lg font-bold text-on-surface pt-2">
              File history
            </h3>
            <p className="text-on-surface-variant leading-relaxed">
              While you are signed in, we record a history entry for each file you open so you can find it again. An entry holds only the file name, extension, size, MIME type, which viewer was used, and the time. It never holds the file&rsquo;s contents. You can turn history off, or clear it, at any time from your account settings.
            </p>
            <h3 className="text-lg font-bold text-on-surface pt-2">
              Saved files
            </h3>
            <p className="text-on-surface-variant leading-relaxed">
              Saving a file stores it in your own browser (IndexedDB) by default. Those bytes stay on your device and are not transmitted to us.
            </p>
            <p className="text-on-surface-variant leading-relaxed">
              A file is only uploaded to our storage if you explicitly tick the &ldquo;To my account&rdquo; option when saving it. Uploaded files are held in a private storage bucket, are readable only by your account, and are deleted from storage as soon as you remove the file from your account. This is the one case in which file contents leave your device, and it never happens without that explicit action.
            </p>
            <h3 className="text-lg font-bold text-on-surface pt-2">
              Sharing and embedding
            </h3>
            <p className="text-on-surface-variant leading-relaxed">
              Uploaded files are private until you turn on sharing for a specific file. Doing so creates an unlisted link, and anyone holding that link can view that file without signing in. You may protect a link with a password, set an expiry date, rotate the link to invalidate old copies, or switch sharing off again. We record a view count for shared files.
            </p>
          </section>

          {/* Section 6b - staff access */}
          <section className="space-y-4">
            <h2 className="text-xl md:text-2xl font-bold text-primary">
              6b. Staff Access to Accounts
            </h2>
            <p className="text-on-surface-variant leading-relaxed">
              A small number of FileViewerHub administrators can see account information in an internal dashboard. This covers your email address, when you signed up, when you last signed in, how many files you have opened or saved, and how much storage you use. It does not include the contents of files kept on your own device, which never reach us at all.
            </p>
            <h3 className="text-lg font-bold text-on-surface pt-2">
              Signing in as a user
            </h3>
            <p className="text-on-surface-variant leading-relaxed">
              To investigate a problem that cannot be reproduced any other way, an administrator can be granted a temporary session as your account. During such a session they can see what you would see, including files you chose to upload to your account and your saved support conversations.
            </p>
            <p className="text-on-surface-variant leading-relaxed">
              Controls on this:
            </p>
            <ul className="list-disc pl-6 space-y-2 text-on-surface-variant leading-relaxed">
              <li>It is switched off unless explicitly enabled for the deployment</li>
              <li>Every use is recorded in an append-only audit log, with the administrator&rsquo;s identity, the account, the time and a stated reason</li>
              <li>The session uses a single-use link that expires, and administrators cannot use it on each other&rsquo;s accounts</li>
              <li>Files kept only on your own device are never visible, because they are not on our servers</li>
            </ul>
            <p className="text-on-surface-variant leading-relaxed">
              If you would like to know whether your account has ever been accessed this way, contact us and we will check the audit log.
            </p>
            <h3 className="text-lg font-bold text-on-surface pt-2">
              Suspension and deletion
            </h3>
            <p className="text-on-surface-variant leading-relaxed">
              An administrator can suspend an account, which prevents sign-in but leaves your data intact, or delete it. Deleting an account permanently removes your profile, your file history, your saved-file records and any files you uploaded to our storage. Support tickets you raised are kept without the link to your account, so that a support history is not destroyed. Deletion cannot be undone.
            </p>
          </section>

          {/* Section 7 */}
          <section className="space-y-4">
            <h2 className="text-xl md:text-2xl font-bold text-primary">
              7. Third-Party Services & Analytics
            </h2>
            {/* HUMAN REVIEW: Clarified that third-party analytics and error monitoring operate with strict privacy safeguards: filenames and file contents are scrubbed client-side before transmission. */}
            <p className="text-on-surface-variant leading-relaxed">
              FileViewerHub may use trusted third-party services for hosting, security, anonymous performance analytics, and diagnostic error monitoring.
            </p>
            <p className="text-on-surface-variant leading-relaxed">
              These diagnostic tools process aggregated technical metrics (such as standardized error codes, file extensions, and size ranges). FileViewerHub explicitly scrubs and excludes user filenames and opened file contents before any telemetry or error reports are transmitted.
            </p>
          </section>

          {/* Section 8 */}
          <section className="space-y-4">
            <h2 className="text-xl md:text-2xl font-bold text-primary">
              8. Privacy and Compliance Approach
            </h2>
            <p className="text-on-surface-variant leading-relaxed">
              FileViewerHub is designed around privacy-first and data-minimization principles.
            </p>
            <p className="text-on-surface-variant leading-relaxed">
              Our approach includes:
            </p>
            <ul className="list-disc pl-6 space-y-2 text-on-surface-variant leading-relaxed">
              <li>Processing supported files locally where possible</li>
              <li>Avoiding server-side storage of opened file contents</li>
              <li>Not selling personal information</li>
              <li>Not using opened file contents for advertising</li>
              <li>Not requiring accounts for core viewer tools</li>
              <li>Keeping privacy information clear and accessible</li>
            </ul>
            <p className="text-on-surface-variant leading-relaxed">
              For more details, please read our{" "}
              <Link href="/compliance" className="text-primary hover:underline font-bold">
                Privacy & Compliance
              </Link>{" "}
              page.
            </p>
          </section>

          {/* Section 9 */}
          <section className="space-y-4">
            <h2 className="text-xl md:text-2xl font-bold text-primary">
              9. Children’s Privacy
            </h2>
            <p className="text-on-surface-variant leading-relaxed">
              FileViewerHub is not designed to knowingly collect personal information from children.
            </p>
            <p className="text-on-surface-variant leading-relaxed">
              Core viewer tools do not require users to create an account or provide personal details for basic file viewing. If you believe a child has provided personal information through another communication channel, please contact us so the issue can be reviewed.
            </p>
          </section>

          {/* Section 10 */}
          <section className="space-y-4">
            <h2 className="text-xl md:text-2xl font-bold text-primary">
              10. User Responsibility
            </h2>
            <p className="text-on-surface-variant leading-relaxed">
              Users are responsible for ensuring they have the right to open, view, export, or process any files they use with FileViewerHub.
            </p>
            <p className="text-on-surface-variant leading-relaxed">
              Users should be careful when handling files that may contain sensitive, confidential, legal, business, financial, medical, or personal information.
            </p>
          </section>

          {/* Section 11 */}
          <section className="space-y-4">
            <h2 className="text-xl md:text-2xl font-bold text-primary">
              11. Policy Updates
            </h2>
            <p className="text-on-surface-variant leading-relaxed">
              We may update this Privacy Policy from time to time to reflect changes in website functionality, technology, hosting, security practices, or legal requirements.
            </p>
            <p className="text-on-surface-variant leading-relaxed">
              Any updates will be posted on this page with a revised “Last updated” date.
            </p>
          </section>

          {/* Section 12 */}
          <section className="space-y-4">
            <h2 className="text-xl md:text-2xl font-bold text-primary">
              12. Contact Us
            </h2>
            <p className="text-on-surface-variant leading-relaxed">
              If you have questions about this Privacy Policy or FileViewerHub’s privacy practices, contact us at:
            </p>
            <p className="text-on-surface-variant font-bold">
              <a href="mailto:support@fileviewerhub.com" className="text-primary hover:underline">
                support@fileviewerhub.com
              </a>
            </p>
          </section>
        </div>
      </main>
      <Footer />
    </>
  );
}
