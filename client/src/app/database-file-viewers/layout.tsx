import type { Metadata } from "next";

const ogTitle =
  "Database File Viewers – SQLite, DBF & Access | FileViewerHub";
const ogDescription =
  "Open SQLite, DBF, MDB, and ACCDB database files online to inspect tables, schemas, and records in your browser.";
const ogUrl = "https://fileviewerhub.com/database-file-viewers";
const ogImage =
  "https://fileviewerhub.com/sqlite-viewer-online-browser-preview-dark.webp";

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

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
