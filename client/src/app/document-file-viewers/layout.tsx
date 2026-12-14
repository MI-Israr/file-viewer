import type { Metadata } from "next";

const ogTitle =
  "Document File Viewers – Open XPS & OXPS Documents Online | FileViewerHub";
const ogDescription =
  "Open supported document and fixed-layout files online to preview pages, inspect metadata, search text, and export to PDF directly in your browser.";
const ogUrl = "https://fileviewerhub.com/document-file-viewers";
const ogImage = "https://fileviewerhub.com/default-social-preview-dark.webp";

export const metadata: Metadata = {
  title: { absolute: ogTitle },
  description: ogDescription,
  alternates: {
    canonical: ogUrl,
  },
  openGraph: {
    title: ogTitle,
    description: ogDescription,
    url: ogUrl,
    siteName: "FileViewerHub",
    type: "website",
    images: [{ url: ogImage, width: 1200, height: 630, alt: ogTitle }],
  },
  twitter: {
    card: "summary_large_image",
    title: ogTitle,
    description: ogDescription,
    images: [ogImage],
  },
};

export default function DocumentFileViewersLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
