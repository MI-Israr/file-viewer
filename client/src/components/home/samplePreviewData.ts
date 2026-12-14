export interface SamplePreviewConfig {
  id: "eml" | "sqlite" | "gpx" | "csv" | "har" | "vcf";
  label: string;
  extension: string;
  filename: string;
  viewerRoute: string;
  ctaText: string;
  tabs: string[];
}

export const HOMEPAGE_SAMPLE_PREVIEWS: SamplePreviewConfig[] = [
  {
    id: "eml",
    label: "EML",
    extension: ".eml",
    filename: "sample-email.eml",
    viewerRoute: "/eml-viewer",
    ctaText: "Open EML Viewer",
    tabs: ["Message", "Headers", "Attachments"],
  },
  {
    id: "sqlite",
    label: "SQLite",
    extension: ".sqlite",
    filename: "sample-database.sqlite",
    viewerRoute: "/sqlite-viewer",
    ctaText: "Open SQLite Viewer",
    tabs: ["Data", "Schema", "Info"],
  },
  {
    id: "gpx",
    label: "GPX",
    extension: ".gpx",
    filename: "sample-route.gpx",
    viewerRoute: "/gpx-viewer",
    ctaText: "Open GPX Viewer",
    tabs: ["Map", "Track Data", "Info"],
  },
  {
    id: "csv",
    label: "CSV",
    extension: ".csv",
    filename: "sample-orders.csv",
    viewerRoute: "/csv-viewer",
    ctaText: "Open CSV Viewer",
    tabs: ["Table", "Columns", "Info"],
  },
  {
    id: "har",
    label: "HAR",
    extension: ".har",
    filename: "sample-session.har",
    viewerRoute: "/har-viewer",
    ctaText: "Open HAR Viewer",
    tabs: ["Requests", "Summary", "Sanitizer"],
  },
  {
    id: "vcf",
    label: "VCF",
    extension: ".vcf",
    filename: "sample-contacts.vcf",
    viewerRoute: "/vcf-viewer",
    ctaText: "Open VCF Viewer",
    tabs: ["Contacts", "Fields", "Info"],
  },
];
