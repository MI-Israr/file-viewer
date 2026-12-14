import TopNavBar from "@/components/layout/TopNavBar";
import Footer from "@/components/layout/Footer";
import JsonLd from "@/components/seo/JsonLd";

export const metadata = {
  title: "Cookie Policy",
  description:
    "Learn how FileViewerHub uses cookies, browser storage, and related technologies across its website and file viewer tools.",
  alternates: {
    canonical: "https://fileviewerhub.com/cookie-policy",
  },
  openGraph: {
    title: "Cookie Policy | FileViewerHub",
    description:
      "Learn how FileViewerHub uses cookies, browser storage, and related technologies across its website and file viewer tools.",
    url: "https://fileviewerhub.com/cookie-policy",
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
    title: "Cookie Policy | FileViewerHub",
    description:
      "Learn how FileViewerHub uses cookies, browser storage, and related technologies across its website and file viewer tools.",
    images: ["https://fileviewerhub.com/default-social-preview-dark.webp"]
  }
};

const cookieSchema = {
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
      "description": "FileViewerHub is a private online file viewer for supported file formats with zero server uploads.",
      "publisher": {
        "@id": "https://fileviewerhub.com/#organization"
      }
    },
    {
      "@type": "WebPage",
      "@id": "https://fileviewerhub.com/cookie-policy#webpage",
      "url": "https://fileviewerhub.com/cookie-policy",
      "name": "Cookie Policy | FileViewerHub",
      "description": "FileViewerHub does not use tracking, advertising, or profiling cookies. Learn how our privacy-first online file viewer handles browser storage and local file processing.",
      "isPartOf": {
        "@id": "https://fileviewerhub.com/#website"
      },
      "publisher": {
        "@id": "https://fileviewerhub.com/#organization"
      }
    }
  ]
};

export default function CookiePolicyPage() {
  return (
    <>
      <JsonLd schema={cookieSchema} />
      <TopNavBar />
      <main className="flex-grow max-w-4xl mx-auto px-margin-mobile md:px-margin-desktop py-12 md:py-20 text-on-surface">
        <div className="space-y-8 md:space-y-12">
          {/* Header */}
          <div className="border-b border-outline-variant/30 pb-6">
            <h1 className="font-sans text-3xl md:text-5xl font-bold tracking-tight text-on-surface mb-2">
              Cookie Policy
            </h1>
            <p className="text-on-surface-variant text-sm font-mono">
              Last updated: June 30, 2026
            </p>
          </div>

          <section className="space-y-4">
            <p className="text-on-surface-variant leading-relaxed">
              FileViewerHub is a privacy-first online file viewer. Our tools allow users to open supported file formats directly inside the browser.
            </p>
            <p className="text-on-surface-variant leading-relaxed">
              This Cookie Policy explains how FileViewerHub handles cookies, local browser storage, and similar technologies.
            </p>
            <p className="text-on-surface-variant leading-relaxed font-bold">
              Our main privacy principle is simple: your files are processed locally in your browser and are not uploaded to our servers for viewing.
            </p>
          </section>

          <section className="space-y-4">
            <h2 className="text-xl md:text-2xl font-bold text-primary">
              1. We Do Not Use Cookies
            </h2>
            <p className="text-on-surface-variant leading-relaxed">
              FileViewerHub does not currently use cookies on its website.
            </p>
            <p className="text-on-surface-variant leading-relaxed">
              This means we do not use cookies for:
            </p>
            <ul className="list-disc pl-6 space-y-2 text-on-surface-variant leading-relaxed">
              <li>Advertising</li>
              <li>Retargeting</li>
              <li>User profiling</li>
              <li>Cross-site tracking</li>
              <li>Storing opened file contents</li>
              <li>Tracking personal file activity</li>
            </ul>
            <p className="text-on-surface-variant leading-relaxed">
              We do not use cookies to collect, store, or analyze the contents of files opened with FileViewerHub.
            </p>
          </section>

          <section className="space-y-4">
            <h2 className="text-xl md:text-2xl font-bold text-primary">
              2. No Tracking or Advertising Cookies
            </h2>
            <p className="text-on-surface-variant leading-relaxed">
              FileViewerHub does not use advertising cookies, marketing cookies, or third-party tracking cookies to build user profiles or target visitors with personalized ads.
            </p>
            <p className="text-on-surface-variant leading-relaxed">
              Your activity inside the file viewer is not used for advertising or retargeting.
            </p>
          </section>

          <section className="space-y-4">
            <h2 className="text-xl md:text-2xl font-bold text-primary">
              3. Local Browser Processing
            </h2>
            <p className="text-on-surface-variant leading-relaxed">
              When you open a file with FileViewerHub, the file is processed locally inside your browser.
            </p>
            <p className="text-on-surface-variant leading-relaxed">
              This means:
            </p>
            <ul className="list-disc pl-6 space-y-2 text-on-surface-variant leading-relaxed">
              <li>Your file contents are not uploaded to our servers for viewing</li>
              <li>We do not store your email files, contact files, database files, or attachments</li>
              <li>We do not use cookies to collect or save file data</li>
              <li>Your files remain on your own device during processing</li>
            </ul>
            {/* HUMAN REVIEW: Scalable wording across all supported viewer tools */}
            <p className="text-on-surface-variant leading-relaxed">
              This applies to all supported viewer tools across FileViewerHub.
            </p>
          </section>

          {/* Section 4 */}
          <section className="space-y-4">
            <h2 className="text-xl md:text-2xl font-bold text-primary">
              4. Local Storage
            </h2>
            <p className="text-on-surface-variant leading-relaxed">
              FileViewerHub may use local browser storage only for simple website functionality or interface preferences, such as remembering a light mode or dark mode selection.
            </p>
            <p className="text-on-surface-variant leading-relaxed">
              Local storage is different from cookies. It stays inside your browser on your own device unless you clear it.
            </p>
            <p className="text-on-surface-variant leading-relaxed">
              Local storage is not used to:
            </p>
            <ul className="list-disc pl-6 space-y-2 text-on-surface-variant leading-relaxed">
              <li>Store opened file contents</li>
              <li>Store email messages</li>
              <li>Store contact details</li>
              <li>Store SQLite database records</li>
              <li>Store attachments</li>
              <li>Track users across websites</li>
            </ul>
          </section>

          {/* Section 5 */}
          <section className="space-y-4">
            <h2 className="text-xl md:text-2xl font-bold text-primary">
              5. No File Content Tracking
            </h2>
            <p className="text-on-surface-variant leading-relaxed">
              FileViewerHub does not use cookies or browser storage to track:
            </p>
            <ul className="list-disc pl-6 space-y-2 text-on-surface-variant leading-relaxed">
              <li>EML email contents</li>
              <li>MSG email contents</li>
              <li>MBOX mailbox archives</li>
              <li>VCF contact details</li>
              <li>SQLite database records</li>
              <li>HEIC image/photo data</li>
              <li>CSV and TSV spreadsheet records</li>
              <li>File attachments</li>
              <li>Personal file data opened in the browser</li>
            </ul>
            <p className="text-on-surface-variant leading-relaxed">
              Our viewer tools are built around client-side processing to help protect user privacy.
            </p>
          </section>

          {/* Section 6 */}
          <section className="space-y-4">
            <h2 className="text-xl md:text-2xl font-bold text-primary">
              6. Website Security and Infrastructure
            </h2>
            <p className="text-on-surface-variant leading-relaxed">
              FileViewerHub may be hosted on modern cloud infrastructure, such as Vercel or similar providers. These systems may process standard technical logs for security, performance, and abuse prevention.
            </p>
            <p className="text-on-surface-variant leading-relaxed">
              These technical logs may include basic request information such as:
            </p>
            <ul className="list-disc pl-6 space-y-2 text-on-surface-variant leading-relaxed">
              <li>Request time</li>
              <li>Requested page URL</li>
              <li>Browser or device type</li>
              <li>IP address</li>
              <li>User agent</li>
            </ul>
            <p className="text-on-surface-variant leading-relaxed">
              These logs do not include the contents of files opened with FileViewerHub.
            </p>
          </section>

          {/* Section 7 */}
          <section className="space-y-4">
            <h2 className="text-xl md:text-2xl font-bold text-primary">
              7. Managing Browser Data
            </h2>
            <p className="text-on-surface-variant leading-relaxed">
              Because FileViewerHub does not currently use cookies, there may be no FileViewerHub cookies to remove.
            </p>
            <p className="text-on-surface-variant leading-relaxed">
              However, you can still manage browser data through your browser settings. Most browsers allow you to:
            </p>
            <ul className="list-disc pl-6 space-y-2 text-on-surface-variant leading-relaxed">
              <li>Clear cookies and site data</li>
              <li>Clear local storage</li>
              <li>Clear cached files</li>
              <li>Block third-party cookies</li>
              <li>Manage site permissions</li>
            </ul>
            <p className="text-on-surface-variant leading-relaxed font-bold">
              Please note that clearing local storage may reset simple interface preferences, such as light mode or dark mode.
            </p>
          </section>

          {/* Section 8 */}
          <section className="space-y-4">
            <h2 className="text-xl md:text-2xl font-bold text-primary">
              8. Future Cookie Use
            </h2>
            <p className="text-on-surface-variant leading-relaxed">
              If FileViewerHub adds cookies in the future, this page will be updated to explain:
            </p>
            <ul className="list-disc pl-6 space-y-2 text-on-surface-variant leading-relaxed">
              <li>What cookies are used</li>
              <li>Why they are used</li>
              <li>Whether they are essential or optional</li>
              <li>How users can manage or disable them</li>
            </ul>
            <p className="text-on-surface-variant leading-relaxed">
              FileViewerHub will continue to avoid using cookies to collect or store the contents of files opened in the viewer.
            </p>
          </section>

          {/* Section 9 */}
          <section className="space-y-4">
            <h2 className="text-xl md:text-2xl font-bold text-primary">
              9. Updates to This Cookie Policy
            </h2>
            <p className="text-on-surface-variant leading-relaxed">
              We may update this Cookie Policy from time to time to reflect changes in website functionality, technology, or legal requirements.
            </p>
            <p className="text-on-surface-variant leading-relaxed">
              Any updates will be posted on this page with a revised “Last updated” date.
            </p>
          </section>

          {/* Section 10 */}
          <section className="space-y-4">
            <h2 className="text-xl md:text-2xl font-bold text-primary">
              10. Contact Us
            </h2>
            <p className="text-on-surface-variant leading-relaxed">
              If you have questions about this Cookie Policy or how FileViewerHub handles browser storage, please contact us at:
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
