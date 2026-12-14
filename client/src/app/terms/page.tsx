import TopNavBar from "@/components/layout/TopNavBar";
import Footer from "@/components/layout/Footer";
import JsonLd from "@/components/seo/JsonLd";

export const metadata = {
  title: "Terms of Service",
  description:
    "Read the FileViewerHub Terms of Service covering permitted use, limitations, responsibilities, and use of online file viewers.",
  alternates: {
    canonical: "https://fileviewerhub.com/terms",
  },
  openGraph: {
    title: "Terms of Service | FileViewerHub",
    description:
      "Read the FileViewerHub Terms of Service covering permitted use, limitations, responsibilities, and use of online file viewers.",
    url: "https://fileviewerhub.com/terms",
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
    title: "Terms of Service | FileViewerHub",
    description:
      "Read the FileViewerHub Terms of Service covering permitted use, limitations, responsibilities, and use of online file viewers.",
    images: ["https://fileviewerhub.com/default-social-preview-dark.webp"]
  }
};

const termsSchema = {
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
      "@id": "https://fileviewerhub.com/terms#webpage",
      "url": "https://fileviewerhub.com/terms",
      "name": "Terms of Service | FileViewerHub",
      "description": "Read the FileViewerHub Terms of Service for our free online file viewer tools with private local browser processing.",
      "isPartOf": {
        "@id": "https://fileviewerhub.com/#website"
      },
      "publisher": {
        "@id": "https://fileviewerhub.com/#organization"
      }
    }
  ]
};

export default function TermsPage() {
  return (
    <>
      <JsonLd schema={termsSchema} />
      <TopNavBar />
      <main className="flex-grow max-w-4xl mx-auto px-margin-mobile md:px-margin-desktop py-12 md:py-20 text-on-surface">
        <div className="space-y-8 md:space-y-12">
          {/* Header */}
          <div className="border-b border-outline-variant/30 pb-6">
            <h1 className="font-sans text-3xl md:text-5xl font-bold tracking-tight text-on-surface mb-2">
              Terms of Service
            </h1>
            <p className="text-on-surface-variant text-sm font-mono">
              Last updated: June 30, 2026
            </p>
          </div>

          {/* Intro Section */}
          <section className="space-y-4">
            {/* HUMAN REVIEW: Updated stale fixed-count format list to scalable wording to reflect the expanded viewer suite. */}
            <p className="text-on-surface-variant leading-relaxed">
              These Terms of Service govern your access to and use of FileViewerHub, a privacy-first online file viewer for supported file formats available on the website.
            </p>
            <p className="text-on-surface-variant leading-relaxed font-bold">
              By accessing or using FileViewerHub, you agree to these Terms. If you do not agree, please do not use the website.
            </p>
          </section>

          {/* Section 1 */}
          <section className="space-y-4">
            <h2 className="text-xl md:text-2xl font-bold text-primary">
              1. Description of Service
            </h2>
            <p className="text-on-surface-variant leading-relaxed">
              FileViewerHub provides browser-based tools that allow users to open and inspect supported file formats online without installing additional software.
            </p>
            <p className="text-on-surface-variant leading-relaxed">
              The Service may include tools such as:
            </p>
            <ul className="list-disc pl-6 space-y-2 text-on-surface-variant leading-relaxed">
              <li>EML Viewer</li>
              <li>MSG Viewer</li>
              <li>MBOX Viewer</li>
              <li>VCF Viewer</li>
              <li>SQLite Viewer</li>
              <li>HEIC Viewer</li>
              <li>CSV Viewer</li>
              <li>Related file viewing or export utilities</li>
            </ul>
            <p className="text-on-surface-variant leading-relaxed">
              Core viewer tools are designed to process supported files locally inside your browser.
            </p>
          </section>

          {/* Section 2 */}
          <section className="space-y-4">
            <h2 className="text-xl md:text-2xl font-bold text-primary">
              2. Local File Processing
            </h2>
            <p className="text-on-surface-variant leading-relaxed">
              FileViewerHub is built around client-side file processing. This means supported files are read and displayed locally in your browser whenever possible.
            </p>
            <p className="text-on-surface-variant leading-relaxed">
              For standard viewer use:
            </p>
            <ul className="list-disc pl-6 space-y-2 text-on-surface-variant leading-relaxed">
              <li>Files are not uploaded to FileViewerHub servers for viewing</li>
              <li>File contents are not stored in FileViewerHub databases</li>
              <li>Email contents, contact details, database records, and attachments remain on your device</li>
              <li>Processing happens inside your browser environment</li>
            </ul>
            <p className="text-on-surface-variant leading-relaxed font-bold">
              You are responsible for using a secure device, updated browser, and trusted files.
            </p>
          </section>

          {/* Section 3 */}
          <section className="space-y-4">
            <h2 className="text-xl md:text-2xl font-bold text-primary">
              3. Free Access and Availability
            </h2>
            <p className="text-on-surface-variant leading-relaxed">
              FileViewerHub currently provides core viewer tools free of charge.
            </p>
            <p className="text-on-surface-variant leading-relaxed">
              We may update, modify, limit, suspend, or discontinue any part of the Service at any time. We may also introduce optional features, account tools, paid features, or usage limits in the future.
            </p>
            <p className="text-on-surface-variant leading-relaxed">
              We do not guarantee that the Service will always be available, error-free, or compatible with every file.
            </p>
          </section>

          {/* Section 4 */}
          <section className="space-y-4">
            <h2 className="text-xl md:text-2xl font-bold text-primary">
              4. No Account Required for Core Viewer Tools
            </h2>
            <p className="text-on-surface-variant leading-relaxed">
              Core file viewer tools do not require account registration.
            </p>
            <p className="text-on-surface-variant leading-relaxed">
              If optional login, account, or saved-feature functionality is provided in the future, additional terms or privacy information may apply to those features.
            </p>
          </section>

          {/* Section 5 */}
          <section className="space-y-4">
            <h2 className="text-xl md:text-2xl font-bold text-primary">
              5. Acceptable Use
            </h2>
            <p className="text-on-surface-variant leading-relaxed">
              You agree to use FileViewerHub only for lawful purposes.
            </p>
            <p className="text-on-surface-variant leading-relaxed">
              You must not use the Service to:
            </p>
            <ul className="list-disc pl-6 space-y-2 text-on-surface-variant leading-relaxed">
              <li>Violate any law or regulation</li>
              <li>Upload, open, or process files you do not have permission to use</li>
              <li>Attempt to attack, disrupt, overload, or reverse-engineer the website</li>
              <li>Use automated scraping or abusive bot activity</li>
              <li>Interfere with website security or infrastructure</li>
              <li>Attempt to access systems, data, or files that do not belong to you</li>
              <li>Use the Service to distribute malware, harmful code, or illegal content</li>
            </ul>
          </section>

          {/* Section 6 */}
          <section className="space-y-4">
            <h2 className="text-xl md:text-2xl font-bold text-primary">
              6. User Files and Responsibility
            </h2>
            <p className="text-on-surface-variant leading-relaxed">
              You are solely responsible for the files you choose to open, view, export, modify, or process using FileViewerHub.
            </p>
            <p className="text-on-surface-variant leading-relaxed">
              FileViewerHub does not verify that you have permission to access a file. You are responsible for ensuring that your use of any file complies with applicable laws, agreements, workplace policies, and privacy obligations.
            </p>
            <p className="text-on-surface-variant leading-relaxed font-bold">
              You should avoid opening files from unknown or untrusted sources.
            </p>
          </section>

          {/* Section 7 */}
          <section className="space-y-4">
            <h2 className="text-xl md:text-2xl font-bold text-primary">
              7. File Accuracy and Compatibility
            </h2>
            <p className="text-on-surface-variant leading-relaxed">
              FileViewerHub attempts to display supported file formats accurately, but file parsing may not be perfect in every case.
            </p>
            <p className="text-on-surface-variant leading-relaxed">
              Some files may fail to open or display correctly because of:
            </p>
            <ul className="list-disc pl-6 space-y-2 text-on-surface-variant leading-relaxed">
              <li>Corruption</li>
              <li>Unsupported formatting</li>
              <li>Large file size</li>
              <li>Non-standard file structure</li>
              <li>Password protection or encryption</li>
              <li>Browser memory limits</li>
              <li>Device limitations</li>
            </ul>
            <p className="text-on-surface-variant leading-relaxed font-bold">
              You should verify important information before relying on exported or displayed file data.
            </p>
          </section>

          {/* Section 8 */}
          <section className="space-y-4">
            <h2 className="text-xl md:text-2xl font-bold text-primary">
              8. No Professional Advice
            </h2>
            <p className="text-on-surface-variant leading-relaxed">
              FileViewerHub is a file viewing utility. It does not provide legal, financial, medical, compliance, forensic, accounting, or professional advice.
            </p>
            <p className="text-on-surface-variant leading-relaxed">
              Any information displayed from a file is based on the file contents and browser-side parsing. You are responsible for how you interpret or use that information.
            </p>
          </section>

          {/* Section 9 */}
          <section className="space-y-4">
            <h2 className="text-xl md:text-2xl font-bold text-primary">
              9. Intellectual Property
            </h2>
            <p className="text-on-surface-variant leading-relaxed">
              FileViewerHub’s website design, branding, interface, text, layout, and original software elements are owned by FileViewerHub or its licensors.
            </p>
            <p className="text-on-surface-variant leading-relaxed">
              You may use the Service for its intended purpose, but you may not copy, reproduce, redistribute, sell, reverse-engineer, or create derivative works from FileViewerHub’s proprietary code, design, or interface without permission, except where allowed by applicable law or open-source licenses.
            </p>
            <p className="text-on-surface-variant leading-relaxed">
              Third-party libraries used by the website remain subject to their respective licenses.
            </p>
          </section>

          {/* Section 10 */}
          <section className="space-y-4">
            <h2 className="text-xl md:text-2xl font-bold text-primary">
              10. Third-Party Services and Infrastructure
            </h2>
            <p className="text-on-surface-variant leading-relaxed">
              FileViewerHub may rely on third-party providers for hosting, security, analytics, performance monitoring, or infrastructure.
            </p>
            <p className="text-on-surface-variant leading-relaxed">
              These providers may process standard technical information required to deliver and protect the website, such as request logs or security signals.
            </p>
            <p className="text-on-surface-variant leading-relaxed">
              FileViewerHub does not intentionally send opened file contents to third-party services for standard viewer use.
            </p>
          </section>

          {/* Section 11 */}
          <section className="space-y-4">
            <h2 className="text-xl md:text-2xl font-bold text-primary">
              11. Disclaimer of Warranties
            </h2>
            <p className="text-on-surface-variant leading-relaxed font-bold">
              FileViewerHub is provided on an “as is” and “as available” basis.
            </p>
            <p className="text-on-surface-variant leading-relaxed">
              We do not guarantee that:
            </p>
            <ul className="list-disc pl-6 space-y-2 text-on-surface-variant leading-relaxed">
              <li>The Service will be uninterrupted</li>
              <li>The Service will be error-free</li>
              <li>Every file will open correctly</li>
              <li>Parsed data will always be complete or accurate</li>
              <li>The Service will meet your specific requirements</li>
              <li>The website will be free from bugs, vulnerabilities, or compatibility issues</li>
            </ul>
            <p className="text-on-surface-variant leading-relaxed">
              You use FileViewerHub at your own risk.
            </p>
          </section>

          {/* Section 12 */}
          <section className="space-y-4">
            <h2 className="text-xl md:text-2xl font-bold text-primary">
              12. Limitation of Liability
            </h2>
            <p className="text-on-surface-variant leading-relaxed font-bold">
              To the maximum extent permitted by applicable law, FileViewerHub, its owners, developers, contributors, service providers, and hosting partners will not be liable for any indirect, incidental, special, consequential, exemplary, or punitive damages.
            </p>
            <p className="text-on-surface-variant leading-relaxed">
              This includes damages related to:
            </p>
            <ul className="list-disc pl-6 space-y-2 text-on-surface-variant leading-relaxed">
              <li>Loss of data</li>
              <li>File corruption</li>
              <li>Device issues</li>
              <li>Browser errors</li>
              <li>Incorrect file parsing</li>
              <li>Lost profits</li>
              <li>Business interruption</li>
              <li>Security incidents outside our reasonable control</li>
              <li>Inability to access or use the Service</li>
            </ul>
            <p className="text-on-surface-variant leading-relaxed font-bold">
              Because file operations are designed to run locally on your device, you are responsible for maintaining backups and verifying important data.
            </p>
          </section>

          {/* Section 13 */}
          <section className="space-y-4">
            <h2 className="text-xl md:text-2xl font-bold text-primary">
              13. Changes to the Service
            </h2>
            <p className="text-on-surface-variant leading-relaxed">
              We may improve, update, redesign, add, remove, or discontinue features at any time.
            </p>
            <p className="text-on-surface-variant leading-relaxed">
              We may also change supported file formats, file size limits, export options, or viewer functionality without prior notice.
            </p>
          </section>

          {/* Section 14 */}
          <section className="space-y-4">
            <h2 className="text-xl md:text-2xl font-bold text-primary">
              14. Changes to These Terms
            </h2>
            <p className="text-on-surface-variant leading-relaxed">
              We may update these Terms of Service from time to time.
            </p>
            <p className="text-on-surface-variant leading-relaxed">
              Any updates will be posted on this page with a revised “Last updated” date. Continued use of FileViewerHub after changes means you accept the updated Terms.
            </p>
          </section>

          {/* Section 15 */}
          <section className="space-y-4">
            <h2 className="text-xl md:text-2xl font-bold text-primary">
              15. Governing Law
            </h2>
            <p className="text-on-surface-variant leading-relaxed font-bold">
              These Terms are governed by the laws applicable in the jurisdiction where FileViewerHub is operated, unless a different rule is required by applicable law.
            </p>
          </section>

          {/* Section 16 */}
          <section className="space-y-4">
            <h2 className="text-xl md:text-2xl font-bold text-primary">
              16. Contact
            </h2>
            <p className="text-on-surface-variant leading-relaxed">
              If you have questions about these Terms of Service, contact us at:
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
