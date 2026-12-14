import type { Metadata } from "next";

const ogTitle =
  "Maps & GPS File Viewers – GPX, KML & GeoJSON | FileViewerHub";
const ogDescription =
  "Explore free online Maps & GPS file viewers. Open GPX tracks, KML/KMZ Google Earth files, and GeoJSON data directly on an interactive map in your browser.";
const ogUrl = "https://fileviewerhub.com/map-and-gps-file-viewers";
const ogImage =
  "https://fileviewerhub.com/gpx-viewer-online-browser-preview-dark.webp";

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
