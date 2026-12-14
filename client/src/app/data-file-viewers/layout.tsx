import type { Metadata } from "next";

const ogTitle =
  "Data File Viewers – CSV, JSONL & Parquet | FileViewerHub";
const ogDescription =
  "Open CSV, JSONL, and Parquet files online with browser-based tools for inspecting structured tabular and columnar data.";
const ogUrl = "https://fileviewerhub.com/data-file-viewers";
const ogImage =
  "https://fileviewerhub.com/csv-viewer-online-browser-preview-dark.webp";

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
