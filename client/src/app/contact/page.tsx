import TopNavBar from "@/components/layout/TopNavBar";
import JsonLd from "@/components/seo/JsonLd";
import ContactForm from "./ContactForm";
import { MdEmail, MdAccessTime, MdSecurity, MdChevronRight } from "react-icons/md";
import Link from "next/link";
import Footer from "@/components/layout/Footer";

export const metadata = {
  title: "Contact Us | FileViewerHub",
  description:
    "Have questions, feedback, or need assistance? Contact the FileViewerHub team. We are here to help you view files privately and securely.",
  alternates: {
    canonical: "https://fileviewerhub.com/contact",
  },
  openGraph: {
    title: "Contact Us | FileViewerHub",
    description:
      "Get in touch with FileViewerHub. Send us your feedback, support requests, or general inquiries.",
    url: "https://fileviewerhub.com/contact",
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
    title: "Contact Us | FileViewerHub",
    description:
      "Get in touch with FileViewerHub. Send us your feedback, support requests, or general inquiries.",
    images: ["https://fileviewerhub.com/default-social-preview-dark.webp"]
  }
};

const contactSchema = {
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
      "publisher": {
        "@id": "https://fileviewerhub.com/#organization"
      }
    },
    {
      "@type": "ContactPage",
      "@id": "https://fileviewerhub.com/contact#webpage",
      "url": "https://fileviewerhub.com/contact",
      "name": "Contact Us | FileViewerHub",
      "description": "Get in touch with FileViewerHub for support, feedback, and inquiries.",
      "isPartOf": {
        "@id": "https://fileviewerhub.com/#website"
      },
      "publisher": {
        "@id": "https://fileviewerhub.com/#organization"
      }
    }
  ]
};

export default function ContactPage() {
  return (
    <>
      <JsonLd schema={contactSchema} />
      <TopNavBar />
      
      <main className="flex-grow bg-background text-on-surface font-sans">
        {/* Hero Section */}
        <section className="relative overflow-hidden border-b border-outline-variant/20 bg-surface-container-low pb-16 md:pb-24">
          <div className="absolute inset-0 bg-[linear-gradient(to_right,#3c4a4512_1px,transparent_1px),linear-gradient(to_bottom,#3c4a4512_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none" />
          <div className="absolute -top-40 left-1/2 -translate-x-1/2 w-[600px] h-[300px] bg-primary/5 rounded-full blur-[120px] pointer-events-none" />

          {/* Breadcrumb List */}
          <div className="max-w-[1120px] mx-auto px-3 md:px-8 pt-6 relative z-10">
            <div className="flex items-center justify-start w-full gap-2 text-xs md:text-sm text-on-surface-variant/80 select-none">
              <Link
                href="/"
                className="hover:text-primary transition-colors no-underline"
              >
                Home
              </Link>
              <MdChevronRight className="text-[14px] text-on-surface-variant/40 select-none" />
              <span className="text-on-surface-variant font-medium">
                Contact Us
              </span>
            </div>
          </div>

          <div className="max-w-[1120px] mx-auto px-3 md:px-8 flex flex-col items-center space-y-4 md:space-y-6 relative z-10 pt-10 md:pt-16">
            <div className="text-center space-y-2 md:space-y-4 max-w-3xl">
              <h1 className="font-sans text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight text-on-surface leading-tight">
                Contact Us
              </h1>
              <p className="text-base md:text-lg text-on-surface-variant max-w-2xl leading-relaxed mx-auto font-sans">
                Have questions about FileViewerHub, feedback on our viewer tools, or concerns about privacy and compliance? We'd love to hear from you.
              </p>
            </div>
          </div>
        </section>

        {/* Contact Form Section */}
        <section className="py-[36px] md:py-12 bg-surface">
          <div className="max-w-[1120px] mx-auto px-3 md:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 w-full items-start">
              
              {/* Left Column - Direct Channels */}
              <div className="lg:col-span-5 space-y-6 md:space-y-8 pt-2">
                <div className="space-y-4 font-sans">
                  <div className="flex gap-4 items-center p-4 bg-surface-container-low border border-outline-variant/20 rounded-2xl">
                    <div className="flex-none p-3 bg-surface-container border border-outline-variant/30 rounded-xl text-primary">
                      <MdEmail className="text-xl" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-on-surface">Email Directly</h3>
                      <a href="mailto:support@fileviewerhub.com" className="text-primary hover:underline text-sm font-semibold">
                        support@fileviewerhub.com
                      </a>
                    </div>
                  </div>

                  <div className="flex gap-4 items-center p-4 bg-surface-container-low border border-outline-variant/20 rounded-2xl">
                    <div className="flex-none p-3 bg-surface-container border border-outline-variant/30 rounded-xl text-primary">
                      <MdAccessTime className="text-xl" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-on-surface">Expected Response</h3>
                      <p className="text-on-surface-variant text-xs font-semibold">
                        Under 24 hours during business days.
                      </p>
                    </div>
                  </div>

                  <div className="flex gap-4 items-center p-4 bg-surface-container-low border border-outline-variant/20 rounded-2xl">
                    <div className="flex-none p-3 bg-surface-container border border-outline-variant/30 rounded-xl text-primary">
                      <MdSecurity className="text-xl" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-on-surface">Privacy & Security</h3>
                      <p className="text-on-surface-variant text-xs font-semibold">
                        Your contact information is strictly confidential.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Column - Form Card */}
              <div className="lg:col-span-7 bg-surface-container-low border border-outline-variant/20 rounded-[2rem] p-6 md:p-8 shadow-sm">
                <h2 className="font-sans text-xl font-bold text-on-surface mb-1">Send a Message</h2>
                <p className="text-on-surface-variant text-xs mb-6 font-sans">
                  Fill out the form below and our team will get back to you as soon as possible.
                </p>
                <ContactForm />
              </div>
              
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}
