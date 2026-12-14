import TopNavBar from "@/components/layout/TopNavBar";
import Footer from "@/components/layout/Footer";
import JsonLd from "@/components/seo/JsonLd";

export const metadata = {
  title: "Privacy & Compliance",
  description:
    "Learn how FileViewerHub handles local browser processing, technical diagnostics, privacy safeguards, and compliance-related data practices.",
  alternates: {
    canonical: "https://fileviewerhub.com/compliance",
  },
  openGraph: {
    title: "Privacy & Compliance | FileViewerHub",
    description:
      "Learn how FileViewerHub handles local browser processing, technical diagnostics, privacy safeguards, and compliance-related data practices.",
    url: "https://fileviewerhub.com/compliance",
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
    title: "Privacy & Compliance | FileViewerHub",
    description:
      "Learn how FileViewerHub handles local browser processing, technical diagnostics, privacy safeguards, and compliance-related data practices.",
    images: ["https://fileviewerhub.com/default-social-preview-dark.webp"]
  }
};

const complianceSchema = {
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
      "@id": "https://fileviewerhub.com/compliance#webpage",
      "url": "https://fileviewerhub.com/compliance",
      "name": "Privacy & Compliance | FileViewerHub",
      "description": "Learn how FileViewerHub supports privacy-focused file viewing with local browser processing, no file uploads, and a compliance-conscious approach to user data protection.",
      "isPartOf": {
        "@id": "https://fileviewerhub.com/#website"
      },
      "publisher": {
        "@id": "https://fileviewerhub.com/#organization"
      }
    }
  ]
};

export default function CompliancePage() {
  return (
    <>
      <JsonLd schema={complianceSchema} />
      <TopNavBar />
      <main className="flex-grow max-w-4xl mx-auto px-margin-mobile md:px-margin-desktop py-12 md:py-20 text-on-surface">
        <div className="space-y-8 md:space-y-12">
          {/* Header */}
          <div className="border-b border-outline-variant/30 pb-6">
            <h1 className="font-sans text-3xl md:text-5xl font-bold tracking-tight text-on-surface mb-2">
              Privacy & Compliance
            </h1>
            <p className="text-on-surface-variant text-sm font-mono">
              Last updated: June 30, 2026
            </p>
          </div>

          <section className="space-y-4">
            <p className="text-on-surface-variant leading-relaxed">
              FileViewerHub is built to provide a secure and privacy-focused way to open supported files online. Our tools help users view supported file formats directly in the browser without installing extra software.
            </p>
            <p className="text-on-surface-variant leading-relaxed">
              This page explains FileViewerHub’s compliance-focused approach to privacy, data minimization, browser-based file processing, and user data protection.
            </p>
          </section>

          <section className="space-y-4">
            <h2 className="text-xl md:text-2xl font-bold text-primary">
              1. Our Compliance Approach
            </h2>
            <p className="text-on-surface-variant leading-relaxed">
              FileViewerHub follows a privacy-first and data-minimization approach. Instead of requiring users to upload files to a remote server for processing, our viewer tools are designed to process supported files locally in the user’s browser.
            </p>
            <p className="text-on-surface-variant leading-relaxed">
              This helps reduce privacy risk because sensitive file contents remain on the user’s device.
            </p>
            <p className="text-on-surface-variant leading-relaxed">
              Our approach is based on the following principles:
            </p>
            <ul className="list-disc pl-6 space-y-2 text-on-surface-variant leading-relaxed">
              <li>Process files locally where possible</li>
              <li>Avoid unnecessary collection of personal data</li>
              <li>Do not store user file contents</li>
              <li>Do not require account registration to use core viewer tools</li>
              <li>Keep file viewing simple, transparent, and privacy-conscious</li>
            </ul>
          </section>

          <section className="space-y-4">
            <h2 className="text-xl md:text-2xl font-bold text-primary">
              2. Local Browser-Based File Processing
            </h2>
            <p className="text-on-surface-variant leading-relaxed">
              FileViewerHub uses client-side browser technology to open and read supported files. When a user selects a file, the browser reads the file locally and displays the content inside the webpage.
            </p>
            <p className="text-on-surface-variant leading-relaxed">
              This means:
            </p>
            <ul className="list-disc pl-6 space-y-2 text-on-surface-variant leading-relaxed">
              <li>Files are not uploaded to FileViewerHub servers for viewing</li>
              <li>File contents are not saved in our databases</li>
              <li>Email messages, contact lists, database records, and attachments remain on the user’s device</li>
              <li>Processing happens inside the browser environment</li>
            </ul>
            <p className="text-on-surface-variant leading-relaxed">
              This client-side model is especially important for sensitive file types such as saved emails, contact cards, mailbox archives, and database files.
            </p>
          </section>

          <section className="space-y-4">
            <h2 className="text-xl md:text-2xl font-bold text-primary">
              3. Supported Privacy-Focused Tools
            </h2>
            <p className="text-on-surface-variant leading-relaxed">
              FileViewerHub provides tools for viewing different file formats while keeping privacy in mind.
            </p>
            <p className="text-on-surface-variant leading-relaxed">
              Examples include:
            </p>
            <ul className="list-disc pl-6 space-y-2 text-on-surface-variant leading-relaxed">
              <li>EML Viewer for saved email message files</li>
              <li>MSG Viewer for Microsoft Outlook message files</li>
              <li>MBOX Viewer for mailbox archive files</li>
              <li>VCF Viewer for vCard contact files</li>
              <li>SQLite Viewer for SQLite, DB, and SQLite3 database files</li>
              <li>HEIC Viewer for Apple HEIC and HEIF photos</li>
              <li>CSV Viewer for CSV and TSV spreadsheets</li>
            </ul>
            <p className="text-on-surface-variant leading-relaxed">
              Each tool is designed to help users inspect file contents without sending the file to a server for standard viewing.
            </p>
          </section>

          <section className="space-y-4">
            <h2 className="text-xl md:text-2xl font-bold text-primary">
              4. Data Minimization
            </h2>
            <p className="text-on-surface-variant leading-relaxed">
              Data minimization means collecting only what is necessary. FileViewerHub is designed to minimize data collection by avoiding server-side file uploads for viewer functionality.
            </p>
            <p className="text-on-surface-variant leading-relaxed">
              We do not intentionally collect or store:
            </p>
            <ul className="list-disc pl-6 space-y-2 text-on-surface-variant leading-relaxed">
              <li>Email body contents from EML, MSG, or MBOX files</li>
              <li>Contact details from VCF files</li>
              <li>SQLite database records</li>
              <li>HEIC image/photo data</li>
              <li>CSV and TSV spreadsheet records</li>
              <li>File attachments opened in the viewer</li>
              <li>Personal file content processed in the browser</li>
            </ul>
            <p className="text-on-surface-variant leading-relaxed">
              Basic technical information may be processed by hosting or security systems, such as request logs, IP address, user agent, request path, and timestamps. These logs are used for security, performance, and abuse prevention, not for reading user files.
            </p>
          </section>

          <section className="space-y-4">
            <h2 className="text-xl md:text-2xl font-bold text-primary">
              5. GDPR Considerations
            </h2>
            <p className="text-on-surface-variant leading-relaxed">
              The General Data Protection Regulation, or GDPR, focuses on protecting personal data and giving individuals greater control over how their data is processed.
            </p>
            <p className="text-on-surface-variant leading-relaxed">
              FileViewerHub supports GDPR-friendly privacy principles by:
            </p>
            <ul className="list-disc pl-6 space-y-2 text-on-surface-variant leading-relaxed">
              <li>Reducing unnecessary personal data collection</li>
              <li>Avoiding server-side storage of user file contents</li>
              <li>Processing supported files locally in the browser</li>
              <li>Providing clear privacy and cookie information</li>
              <li>Allowing users to control their own files on their own device</li>
            </ul>
            <p className="text-on-surface-variant leading-relaxed">
              If a file contains personal data, FileViewerHub’s local-processing approach helps keep that file content under the user’s control during viewing.
            </p>
          </section>

          <section className="space-y-4">
            <h2 className="text-xl md:text-2xl font-bold text-primary">
              6. CCPA/CPRA Considerations
            </h2>
            <p className="text-on-surface-variant leading-relaxed">
              The California Consumer Privacy Act and California Privacy Rights Act provide privacy rights for California residents.
            </p>
            <p className="text-on-surface-variant leading-relaxed">
              FileViewerHub does not sell personal information and does not use opened file contents for advertising, profiling, or resale.
            </p>
            <p className="text-on-surface-variant leading-relaxed">
              Our privacy-conscious approach supports the following principles:
            </p>
            <ul className="list-disc pl-6 space-y-2 text-on-surface-variant leading-relaxed">
              <li>No sale of user file contents</li>
              <li>No storage of opened files for viewer use</li>
              <li>No account required for basic file viewing</li>
              <li>No intentional collection of sensitive file contents</li>
            </ul>
          </section>

          <section className="space-y-4">
            <h2 className="text-xl md:text-2xl font-bold text-primary">
              7. Children’s Privacy
            </h2>
            <p className="text-on-surface-variant leading-relaxed">
              FileViewerHub is not designed to knowingly collect personal information from children. Our file viewer tools do not require users to create an account or submit personal details for basic viewing.
            </p>
            <p className="text-on-surface-variant leading-relaxed">
              If you believe that a child has provided personal information through contact forms or other communication channels, please contact us so the issue can be reviewed.
            </p>
          </section>

          <section className="space-y-4">
            <h2 className="text-xl md:text-2xl font-bold text-primary">
              8. Security and Infrastructure
            </h2>
            <p className="text-on-surface-variant leading-relaxed">
              FileViewerHub is served over HTTPS to help protect connections between the user’s browser and the website.
            </p>
            <p className="text-on-surface-variant leading-relaxed">
              The website may rely on hosting, security, and infrastructure providers to operate reliably. These systems may process standard technical logs for security, debugging, performance, and abuse prevention.
            </p>
            <p className="text-on-surface-variant leading-relaxed">
              These infrastructure logs do not include the contents of files opened locally in the browser viewer.
            </p>
          </section>

          <section className="space-y-4">
            <h2 className="text-xl md:text-2xl font-bold text-primary">
              9. No Server-Side File Storage for Viewing
            </h2>
            <p className="text-on-surface-variant leading-relaxed">
              FileViewerHub’s core viewer functionality is designed around local browser processing. For supported viewer tools, files are read directly by the browser and displayed locally.
            </p>
            <p className="text-on-surface-variant leading-relaxed">
              We do not use server-side storage to save:
            </p>
            <ul className="list-disc pl-6 space-y-2 text-on-surface-variant leading-relaxed">
              <li>Uploaded email files</li>
              <li>Contact lists</li>
              <li>Mailbox archives</li>
              <li>SQLite database contents</li>
              <li>HEIC image/photo data</li>
              <li>CSV and TSV spreadsheet records</li>
              <li>Attachments extracted from local files</li>
            </ul>
            <p className="text-on-surface-variant leading-relaxed">
              This helps users inspect files with a lower privacy risk compared to traditional upload-based online viewers.
            </p>
          </section>

          <section className="space-y-4">
            <h2 className="text-xl md:text-2xl font-bold text-primary">
              10. User Responsibility
            </h2>
            <p className="text-on-surface-variant leading-relaxed">
              Users are responsible for ensuring they have the right to open, view, export, or process any files they use with FileViewerHub.
            </p>
            <p className="text-on-surface-variant leading-relaxed">
              Users should avoid opening files they do not trust and should be careful when handling files that may contain sensitive, confidential, business, legal, financial, or personal information.
            </p>
          </section>

          <section className="space-y-4">
            <h2 className="text-xl md:text-2xl font-bold text-primary">
              11. Limitations
            </h2>
            <p className="text-on-surface-variant leading-relaxed">
              FileViewerHub provides privacy-focused file viewing tools, but no website can guarantee complete security in every situation.
            </p>
            <p className="text-on-surface-variant leading-relaxed">
              User privacy may also depend on:
            </p>
            <ul className="list-disc pl-6 space-y-2 text-on-surface-variant leading-relaxed">
              <li>Browser security</li>
              <li>Device security</li>
              <li>Installed extensions</li>
              <li>Network environment</li>
              <li>Hosting provider logs</li>
              <li>Third-party scripts, if used</li>
              <li>User behavior and file source</li>
            </ul>
            <p className="text-on-surface-variant leading-relaxed">
              We recommend using an updated browser, avoiding suspicious files, and keeping your device protected.
            </p>
          </section>

          <section className="space-y-4">
            <h2 className="text-xl md:text-2xl font-bold text-primary">
              12. Policy Updates
            </h2>
            <p className="text-on-surface-variant leading-relaxed">
              We may update this Compliance page as our website, tools, or legal requirements change. Any updates will be posted on this page with a revised “Last updated” date.
            </p>
          </section>

          <section className="space-y-4">
            <h2 className="text-xl md:text-2xl font-bold text-primary">
              13. Contact
            </h2>
            <p className="text-on-surface-variant leading-relaxed">
              For privacy, compliance, or security-related questions, contact:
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
