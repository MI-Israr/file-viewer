"use client";

import Link from "next/link";
import { useState, useRef, useEffect, useMemo, useCallback } from "react";
import { usePathname } from "next/navigation";
import TopNavBar from "../layout/TopNavBar";
import Footer from "../layout/Footer";
import DropZone from "./DropZone";
import JsonLd from "../seo/JsonLd";
import SampleFileCard from "./SampleFileCard";
import RelatedTools from "../seo/RelatedTools";
import ViewerGuidesSection from "@/components/blog/ViewerGuidesSection";
import { resolveCategoryHub } from "@/lib/blog/blogRelationships";
import FinalCtaSection from "../home/FinalCtaSection";
import { useScrollAnimation } from "@/hooks/useScrollAnimation";
import { useFileContext } from "@/context/FileContext";
import { trackFileParseSuccess, trackFileParseError } from "@/utils/analytics";
import { markParseStart, trackAppEvent } from "@/lib/analytics/events";
import * as Sentry from "@sentry/nextjs";
import {
  reportViewerFailure,
  addViewerBreadcrumb,
  getFileSizeBucket,
  getSafeExtension,
  ViewerKey,
} from "@/utils/viewerTelemetry";
import { getViewerByHref, getViewerById } from "@/config/viewerRegistry";
import * as errorCodes from "@/utils/viewerErrorCodes";
import { ViewerErrorBoundary } from "@/components/shared/ViewerErrorBoundary";
import { ViewerSessionProvider } from "@/context/ViewerSessionContext";
import ViewerActions from "@/components/account/ViewerActions";
import EmbedFrame from "@/components/embed/EmbedFrame";
import EmbedViewerCta from "@/components/embed/EmbedViewerCta";
import type {
  RawInspectionResult,
  RawPreviewResult,
  RawRenderResult,
  RawWorkerRequest,
  RawWorkerResponse,
} from "@/lib/raw/rawTypes";
import { validateRawHeader } from "@/lib/raw/rawValidation";
import { concealPixelBuffer } from "@/lib/raw/rawUtils";
import type {
  PhotoshopLayerPreviewResult,
  PhotoshopParseResult,
  PhotoshopWorkerRequest,
  PhotoshopWorkerResponse,
} from "@/lib/photoshop/photoshopTypes";
import { validatePhotoshopHeader } from "@/lib/photoshop/photoshopValidation";

import {
  MdChevronRight,
  MdCheckCircle,
  MdAutorenew,
  MdError,
  MdExpandMore,
  MdClose,
} from "react-icons/md";

export interface StepItem {
  num: number;
  title: string;
  body: string;
  icon: React.ReactNode;
}

export interface FaqItem {
  question: string;
  answer: string;
}

export interface StickySectionItem {
  id: string;
  label: string;
}

export interface CategoryHubInfo {
  name: string;
  href: string;
}

/** Map RAW worker error codes to clean user-facing messages. */
const RAW_ERROR_MESSAGES: Record<string, string> = {
  RAW_INVALID_SIGNATURE: "This file does not appear to be a valid RAW image.",
  RAW_UNSUPPORTED_VARIANT:
    "This RAW file uses a variant that is not supported by the viewer.",
  RAW_DECODE_FAILED:
    "This RAW file could not be decoded. It may be corrupt or use an unsupported compression.",
  RAW_PREVIEW_UNAVAILABLE:
    "This file does not contain an embedded preview image.",
  RAW_MEMORY_LIMIT:
    "Your browser does not have enough available memory to process this file safely.",
  RAW_FILE_TOO_LARGE: "This file exceeds the maximum supported size.",
  RAW_WORKER_FAILED:
    "The RAW processing worker failed to start. Your browser may not support Web Workers.",
};

/** Map Photoshop worker error codes to clean user-facing messages. */
const PHOTOSHOP_ERROR_MESSAGES: Record<string, string> = {
  PHOTOSHOP_INVALID_SIGNATURE:
    "This file does not appear to be a valid Photoshop document.",
  PHOTOSHOP_UNSUPPORTED_VERSION:
    "This Photoshop file uses a version that is not supported by the viewer.",
  PHOTOSHOP_CORRUPT_FILE:
    "This Photoshop file could not be parsed. It may be corrupt or use an unsupported feature.",
  PHOTOSHOP_UNSUPPORTED_COLOR_MODE:
    "This Photoshop file uses a color mode that is not supported by the viewer.",
  PHOTOSHOP_MEMORY_LIMIT:
    "Your browser does not have enough available memory to process this file safely.",
  PHOTOSHOP_FILE_TOO_LARGE: "This file exceeds the maximum supported size.",
  PHOTOSHOP_LAYER_DECODE_FAILED:
    "This layer's pixels could not be decoded. It may use an unsupported compression or be too large to preview safely.",
  PHOTOSHOP_WORKER_FAILED:
    "The Photoshop processing worker failed to start. Your browser may not support Web Workers.",
};

/**
 * RAW-family helpers: the shared RAW engine serves both CR2 and DNG. The
 * active format is derived from the viewer key so the same worker pipeline,
 * error mapping and telemetry paths serve the whole family.
 */
const isRawViewerKey = (fmtKey: string): boolean =>
  fmtKey === "CR2" || fmtKey === "DNG";

const getRawFormat = (fmtKey: string): "cr2" | "dng" =>
  fmtKey === "DNG" ? "dng" : "cr2";

/**
 * Photoshop-family helpers: the shared Photoshop engine serves both PSD and
 * PSB. The active format is derived from the viewer key so the same worker
 * pipeline, error mapping and telemetry paths serve the whole family.
 */
const isPhotoshopViewerKey = (fmtKey: string): boolean =>
  fmtKey === "PSD" || fmtKey === "PSB";

const getPhotoshopFormat = (fmtKey: string): "psd" | "psb" =>
  fmtKey === "PSB" ? "psb" : "psd";

interface ViewerPageLayoutProps {
  viewerName: string;
  fileExtension: string;
  fileFormatName: string;
  description: string;
  trustBadges?: string[];
  dropZoneAcceptText: string;
  dropZoneSubText: string;
  dropZoneIcon: string;
  formatsTags: string[];
  howItWorksSteps?: StepItem[];
  faqs: FaqItem[];
  children?: React.ReactNode;
  preChildren?: React.ReactNode;
  heroTitle?: string;
  ctaText?: string;
  sampleFile?: {
    label: string;
    url: string;
    filename: string;
    mimeType?: string;
  };
  ctaButtonText?: string;
  stickySections?: StickySectionItem[];
  categoryHub?: CategoryHubInfo;
  guides?: any[];
  /** When true, shows a "Paste JSONL" option below the dropzone. */
  enablePaste?: boolean;
  pasteLabel?: string;
  pastePlaceholder?: string;
  /**
   * Chrome-less mode for /embed routes: renders only the upload widget and
   * the dashboard, with no nav, marketing sections, footer or JSON-LD.
   */
  embedded?: boolean;
  /**
   * Registry viewer id to use instead of resolving it from the pathname.
   * Embed routes live under /embed/..., where the pathname no longer
   * matches a viewer slug.
   */
  viewerKeyOverride?: string;
  /** When true, shows a companion-file picker for .dbt/.fpt/.cpg files. */
  enableCompanions?: boolean;
  /** Ref to store companion files across idle/ready state transitions. */
  companionsRef?: React.MutableRefObject<{
    dbt: File | null;
    fpt: File | null;
    cpg: File | null;
  }>;
  renderDashboard?: (props: {
    data: any;
    filename: string;
    filesize: number;
    fileObject: File | null;
    onBack: () => void;
    viewingSample: boolean;
    workerRef: React.RefObject<Worker | null>;
  }) => React.ReactNode;
}

type ParseStatus =
  | "idle"
  | "detecting"
  | "reading"
  | "mounting"
  | "parsing"
  | "ready"
  | "error";

export default function ViewerPageLayout({
  viewerName,
  fileExtension,
  fileFormatName,
  description,
  trustBadges = ["No registration", "Private", "Upload files up to 10MB"],
  dropZoneAcceptText,
  dropZoneSubText,
  dropZoneIcon,
  formatsTags,
  howItWorksSteps,
  faqs,
  children,
  preChildren,
  heroTitle,
  ctaText = "Drag your file to the file viewer above for instant browser parsing.",
  sampleFile,
  ctaButtonText,
  stickySections,
  categoryHub,
  guides,
  enablePaste = false,
  pasteLabel = "Paste data",
  pastePlaceholder = "Paste one JSON value per line...",
  enableCompanions = false,
  companionsRef,
  renderDashboard,
  embedded = false,
  viewerKeyOverride,
}: ViewerPageLayoutProps) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const [viewingSample, setViewingSample] = useState<boolean>(false);

  const pathname = usePathname();
  const canonicalUrl = `https://fileviewerhub.com${pathname}`;

  const registryItem = viewerKeyOverride
    ? getViewerById(viewerKeyOverride)
    : getViewerByHref(pathname);
  const currentKey = (registryItem?.id ||
    viewerName.toLowerCase().replace(/[^a-z0-9]/g, "")) as ViewerKey;
  const appDescription = registryItem?.description || description;
  const schemas = useMemo(() => {
    const fileFormat =
      viewerName === "SQLite Viewer"
        ? [".db", ".sqlite", ".sqlite3"]
        : fileExtension;

    const appFeatures: Record<string, string[]> = {
      "VCF Viewer": [
        "Read contact card records locally",
        "Inspect phone numbers, emails, addresses and profile pictures",
        "Search and filter contacts client-side",
        "Export contact list to CSV file",
      ],
      "EML Viewer": [
        "Open and view EML email messages",
        "Inspect sender and recipient details, timestamps, headers and subject lines",
        "Render rich HTML contents in a secure sandbox frame",
        "Download email attachments locally",
      ],
      "MSG Viewer": [
        "Open and view Outlook MSG message files",
        "Read message details, sender headers and body layout",
        "Render HTML and text content securely",
        "Download Outlook email attachments locally",
      ],
      "MBOX Viewer": [
        "Browse large MBOX mailbox backup archives",
        "Filter and search email threads by sender, recipient or date",
        "Read individual messages and view sender headers",
        "Extract email message text and attachments",
      ],
      "SQLite Viewer": [
        "Open and inspect SQLite database files",
        "Browse database tables, column schemas and rows",
        "Run custom database queries (SELECT, INSERT, UPDATE, CREATE TABLE) using SQL console",
        "Export and download updated database file",
      ],
      "CSV Viewer": [
        "Open and inspect CSV and TSV spreadsheets",
        "Auto-detect delimiters and parse columns",
        "Search, sort and filter spreadsheet rows dynamically",
        "View large datasets with virtualized data grid",
      ],
      "HEIC Viewer": [
        "Open HEIC and HEIF photos in the browser",
        "Preview Apple iPhone photographs",
        "Inspect camera EXIF metadata details (resolution, timestamp, camera model)",
        "Convert and save HEIC as JPG or PNG files",
      ],
      "JSONL Viewer": [
        "Open and inspect JSONL and NDJSON files",
        "Detect malformed JSON lines with original line numbers",
        "Search, sort and filter records with virtualized rendering",
        "Flatten nested objects and export clean records as JSONL or CSV",
      ],
      "DBF Viewer": [
        "Open and inspect DBF database table files",
        "View field definitions, types, lengths and decimal counts",
        "Search, sort and filter records with virtualized rendering",
        "Identify deleted records and export supported data to CSV or JSON",
      ],
      "IPYNB Viewer": [
        "Open and safely preview Jupyter Notebook files",
        "Read Markdown cells, inspect code and view supported saved outputs",
        "Search notebook content and browse a Markdown outline",
        "Export a safe static HTML preview or Markdown without executing code",
      ],
      "HAR Viewer": [
        "Open and inspect HAR network logs locally",
        "Analyze requests, waterfall timings, headers and response bodies",
        "Scan for cookies, authorization headers, tokens and sensitive values",
        "Export a sanitized HAR copy with sensitive data redacted",
      ],
      "GPX Viewer": [
        "Open and view GPX tracks, routes and waypoints locally",
        "Display distance, elevation and timing statistics on an interactive map",
        "Search and filter features with a virtualized feature table",
        "Export to GeoJSON, KML and CSV without uploading the file",
      ],
      "KML Viewer": [
        "Open and view KML placemarks, paths and polygons locally",
        "Inspect folder hierarchy, ExtendedData and styles",
        "Block external resources and NetworkLinks by default",
        "Export to GeoJSON, GPX and CSV without uploading the file",
      ],
      "KMZ Viewer": [
        "Safely extract compressed KMZ archives locally in the browser",
        "View placemarks, paths, polygons and supported embedded resources",
        "Block ZIP bombs, path traversal and unsafe file types",
        "Export to GeoJSON and CSV without uploading the file",
      ],
      "GeoJSON Viewer": [
        "Open, view and validate GeoJSON files locally",
        "Inspect all standard geometry types and feature properties",
        "Validate coordinate ranges, polygon rings and null geometry",
        "Export to KML, GPX and CSV without uploading the file",
      ],
      "Parquet Viewer": [
        "Open and inspect Apache Parquet columnar data files",
        "Explore schema, row groups, column chunks and metadata",
        "Run read-only SQL queries with DuckDB-Wasm",
        "Export to CSV, JSON, JSONL or Parquet without uploading the file",
      ],
      "QBO Viewer": [
        "Open and inspect QuickBooks Web Connect .qbo files",
        "Review account details, statement periods, balances and transactions",
        "Detect duplicate FITID values and potential duplicate transactions",
        "Export filtered transactions to CSV, JSON or JSONL with privacy options",
      ],
      "OFX Viewer": [
        "Open and inspect OFX 1.x SGML-style and OFX 2.x XML-style files",
        "Review banking, credit-card and investment statements",
        "Detect duplicate FITID values and potential duplicate transactions",
        "Export filtered transactions to CSV, JSON or JSONL with privacy options",
      ],
      "QFX Viewer": [
        "Open and inspect Quicken Web Connect .qfx files",
        "Review account details, statement periods, balances and transactions",
        "Detect duplicate FITID values and potential duplicate transactions",
        "Export filtered transactions to CSV, JSON or JSONL with privacy options",
      ],
      "QIF Viewer": [
        "Open and inspect legacy Quicken Interchange Format .qif files",
        "Review accounts, transactions, categories, splits and investment records",
        "Resolve ambiguous dates with manual date-format controls",
        "Export filtered transactions to CSV, JSON or JSONL with privacy options",
      ],
      "MDB & ACCDB Viewer": [
        "Open Microsoft Access .mdb and .accdb database files locally",
        "Browse supported user, system and linked tables",
        "Inspect column schema, data types, sizes and nullability",
        "Preview records in bounded batches through a virtualized grid",
        "Export selected table data to CSV, JSON or JSONL",
      ],
      "CBR & CBZ Viewer": [
        "Open CBR and CBZ comic archives locally in the browser",
        "Single-page and two-page spread reading layouts",
        "Right-to-left (RTL) and Manga reading direction support",
        "Remember reading position and bookmark favorite pages",
        "Sanitize comic archives and export clean CBZ packages",
      ],
      "XPS & OXPS Viewer": [
        "Open XPS and OXPS fixed-layout documents locally in the browser",
        "Render fixed-layout pages with scalable vector paths and glyphs",
        "Index and search document text across all pages",
        "Extract embedded images and inspect package resources",
        "Export multi-page documents directly to PDF without server uploads",
      ],
      "CR2 Viewer": [
        "Open Canon CR2 RAW image files locally in the browser",
        "View fast embedded photo previews extracted from the camera file",
        "Render full RAW images decoded from the sensor data",
        "Inspect camera, lens, exposure and capture metadata",
        "Export JPG files without uploading your photos",
      ],
      "DNG Viewer": [
        "Open Digital Negative (DNG) RAW image files locally in the browser",
        "View fast embedded photo previews extracted from the DNG file",
        "Render full RAW images decoded from the sensor data",
        "Inspect camera, lens, exposure and DNG version metadata",
        "Export JPG files without uploading your photos",
      ],
      "PSD Viewer": [
        "Open Adobe Photoshop PSD document files locally in the browser",
        "Inspect the layer tree including groups, blend modes and opacity",
        "Preview the document's composite (merged) image",
        "Decode individual layer pixels on demand",
        "Review document metadata such as resolution and creator information",
      ],
      "PSB Viewer": [
        "Open Adobe Photoshop Large Document (PSB) files locally in the browser",
        "Inspect the layer tree including groups, blend modes and opacity",
        "Preview the composite (merged) image of very large documents",
        "Decode individual layer pixels on demand with bounded previews",
        "Review document metadata such as resolution and creator information",
      ],
      "FIT Viewer": [
        "Open Garmin FIT activity files locally in the browser",
        "Inspect sessions, laps and individual records (track points)",
        "View GPS route on a local SVG map without uploading coordinates",
        "Generate elevation, heart rate, speed, cadence, power and temperature charts",
        "Review device information and developer-defined custom fields",
      ],
      "FITS Viewer": [
        "Open astronomy and scientific FITS files locally in the browser",
        "Navigate multi-HDU files with header card inspection and search",
        "Render image data with Linear, Log, Sqrt and Asinh stretch controls",
        "Inspect binary tables, ASCII tables, histograms and data cube slices",
        "View WCS metadata, BSCALE/BZERO scaling and observation details",
      ],
    };

    const graph: any[] = [
      {
        "@type": "Organization",
        "@id": "https://fileviewerhub.com/#organization",
        name: "FileViewerHub",
        url: "https://fileviewerhub.com/",
        logo: "https://fileviewerhub.com/icon.svg",
        description:
          "FileViewerHub provides privacy-first browser-based file viewers for supported file formats.",
      },
      {
        "@type": "WebSite",
        "@id": "https://fileviewerhub.com/#website",
        name: "FileViewerHub",
        alternateName: "File Viewer Hub",
        url: "https://fileviewerhub.com/",
        description:
          "FileViewerHub is a private online file viewer for supported file formats with zero server uploads.",
        publisher: {
          "@id": "https://fileviewerhub.com/#organization",
        },
      },
      {
        "@type": "WebPage",
        "@id": `${canonicalUrl}#webpage`,
        url: canonicalUrl,
        name: `${viewerName} - Open Files Online | FileViewerHub`,
        description: appDescription,
        isPartOf: {
          "@id": "https://fileviewerhub.com/#website",
        },
        breadcrumb: {
          "@id": `${canonicalUrl}#breadcrumb`,
        },
      },

      {
        "@type": "BreadcrumbList",
        "@id": `${canonicalUrl}#breadcrumb`,
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "Home",
            item: "https://fileviewerhub.com/",
          },
          {
            "@type": "ListItem",
            position: 2,
            name: (categoryHub || resolveCategoryHub("", currentKey)).name,
            item: `https://fileviewerhub.com${(categoryHub || resolveCategoryHub("", currentKey)).href}`,
          },
          {
            "@type": "ListItem",
            position: 3,
            name: viewerName,
            item: canonicalUrl,
          },
        ],
      },
    ];

    if (faqs && faqs.length > 0) {
      graph.push({
        "@type": "FAQPage",
        "@id": `${canonicalUrl}#faq`,
        isPartOf: {
          "@id": `${canonicalUrl}#webpage`,
        },
        mainEntity: faqs.map((faq) => ({
          "@type": "Question",
          name: faq.question.replace(/^###\s+/, ""),
          acceptedAnswer: {
            "@type": "Answer",
            text: faq.answer,
          },
        })),
      });
    }

    return {
      "@context": "https://schema.org",
      "@graph": graph,
    };
  }, [viewerName, canonicalUrl, appDescription, fileExtension, faqs]);

  // Parsing & State toggle variables
  const [status, setStatus] = useState<ParseStatus>("idle");
  const [fileMeta, setFileMeta] = useState<{
    name: string;
    size: number;
  } | null>(null);
  const [parsedData, setParsedData] = useState<any | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [progress, setProgress] = useState<number>(0);
  const [fileObject, setFileObject] = useState<File | null>(null);

  // Paste-mode state (only used when enablePaste is true)
  const [pasteMode, setPasteMode] = useState(false);
  const [pasteText, setPasteText] = useState("");

  // RAW-family state (CR2 today; shared by future RAW formats).
  // The RAW pipeline runs its own dedicated worker and posts inspection,
  // preview and render results that the RawViewerDashboard consumes. The
  // dashboard payload is assembled from these values; the render progress
  // state is read through refs inside worker callbacks.
  const [rawInspection, setRawInspection] =
    useState<RawInspectionResult | null>(null);
  const [, setRawPreview] = useState<RawPreviewResult | null>(null);
  const [, setRawRender] = useState<RawRenderResult | null>(null);
  const [, setRawRendering] = useState(false);
  const [, setRawRenderProgress] = useState(0);
  const [, setRawRenderStage] = useState<string | undefined>(undefined);
  const [, setRawRenderError] = useState<string | null>(null);
  const rawFileRef = useRef<File | null>(null);
  // Mirror of rawInspection for use inside worker message callbacks without
  // re-creating the worker handler on every state change.
  const rawInspectionRef = useRef<RawInspectionResult | null>(null);

  useEffect(() => {
    rawInspectionRef.current = rawInspection;
  }, [rawInspection]);

  // Photoshop-family state (PSD + PSB share one runtime).
  // The Photoshop pipeline runs its own dedicated worker and posts a
  // normalized parse result (document + layers + bounded composite
  // preview). Layer pixels are decoded lazily on demand.
  const [, setPhotoshopLayerPreview] =
    useState<PhotoshopLayerPreviewResult | null>(null);
  const [, setPhotoshopLayerPreviewLoading] = useState(false);
  const [, setPhotoshopLayerPreviewError] = useState<string | null>(null);
  const photoshopFileRef = useRef<File | null>(null);
  const photoshopFormatRef = useRef<"psd" | "psb">("psd");
  const photoshopLayerLoadingRef = useRef(false);

  /**
   * Request lazy decoding of a single layer's pixels for the active
   * Photoshop-family file (PSD or PSB). Runs in the same Photoshop worker;
   * only one layer is decoded at a time and nothing is retained between
   * requests.
   */
  const handlePhotoshopLayerPreview = useCallback(async (layerId: string) => {
    const file = photoshopFileRef.current;
    if (!file || photoshopLayerLoadingRef.current) return;
    photoshopLayerLoadingRef.current = true;
    setPhotoshopLayerPreviewLoading(true);
    setPhotoshopLayerPreviewError(null);

    const format = photoshopFormatRef.current;

    try {
      const buffer = await file.arrayBuffer();
      if (!workerRef.current) {
        workerRef.current = new Worker(
          new URL("../../workers/photoshop.worker.ts", import.meta.url),
        );
      }
      workerRef.current.onmessage = (
        e: MessageEvent<PhotoshopWorkerResponse>,
      ) => {
        const msg = e.data;
        if (msg.type === "layer-preview") {
          photoshopLayerLoadingRef.current = false;
          setPhotoshopLayerPreview(msg.result);
          setPhotoshopLayerPreviewLoading(false);
          setPhotoshopLayerPreviewError(null);
          // Refresh the dashboard payload with the decoded layer preview.
          setParsedData((prev: any) =>
            prev
              ? {
                  ...prev,
                  layerPreview: msg.result,
                  layerPreviewLoading: false,
                  layerPreviewError: null,
                }
              : prev,
          );
        } else if (msg.type === "error") {
          photoshopLayerLoadingRef.current = false;
          const userMsg =
            PHOTOSHOP_ERROR_MESSAGES[msg.errorCode] ??
            "This layer could not be previewed.";
          setPhotoshopLayerPreviewLoading(false);
          setPhotoshopLayerPreviewError(userMsg);
          setParsedData((prev: any) =>
            prev
              ? {
                  ...prev,
                  layerPreview: null,
                  layerPreviewLoading: false,
                  layerPreviewError: userMsg,
                }
              : prev,
          );
          trackFileParseError({
            viewerId: format,
            errorCode: msg.errorCode,
            category: "render-error",
            phase: "rendering",
            extension: getSafeExtension(file.name),
            fileSizeBucket: getFileSizeBucket(file.size),
          });
        }
      };
      workerRef.current.onerror = () => {
        photoshopLayerLoadingRef.current = false;
        setPhotoshopLayerPreviewLoading(false);
        setPhotoshopLayerPreviewError(
          "The Photoshop processing worker failed. Your browser may not support Web Workers.",
        );
      };
      const req: PhotoshopWorkerRequest = {
        type: "decode-layer",
        format,
        buffer,
        layerId,
      };
      workerRef.current.postMessage(req, [buffer]);
    } catch {
      photoshopLayerLoadingRef.current = false;
      setPhotoshopLayerPreviewLoading(false);
      setPhotoshopLayerPreviewError(
        "Failed to read the file for layer preview.",
      );
    }
  }, []);

  /**
   * Request a full RAW render for the active RAW-family file (CR2 or DNG).
   * Runs in the same RAW worker; the dashboard shows progress until the
   * rendered image arrives.
   */
  const rawRenderingRef = useRef(false);
  const rawRenderedRef = useRef(false);

  const handleRawRender = useCallback(async () => {
    const file = rawFileRef.current;
    if (!file || rawRenderingRef.current || rawRenderedRef.current) return;
    rawRenderingRef.current = true;
    setRawRendering(true);
    setRawRenderError(null);
    setRawRenderProgress(5);

    const rawFormat = getRawFormat(currentKey.toUpperCase());

    try {
      const buffer = await file.arrayBuffer();
      if (!workerRef.current) {
        workerRef.current = new Worker(
          new URL("../../workers/raw.worker.ts", import.meta.url),
        );
      }
      workerRef.current.onmessage = (e: MessageEvent<RawWorkerResponse>) => {
        const msg = e.data;
        if (msg.type === "progress") {
          setRawRenderStage(msg.stage);
          if (typeof msg.percent === "number")
            setRawRenderProgress(msg.percent);
        } else if (msg.type === "rendered") {
          rawRenderingRef.current = false;
          rawRenderedRef.current = true;
          // Conceal the pixel buffer from React's dev prop logger —
          // for...in over a huge typed array throws RangeError in V8.
          const rendered = concealPixelBuffer(msg.result);
          setRawRender(rendered);
          setRawRendering(false);
          setRawRenderProgress(100);
          setRawRenderStage(undefined);
          // Refresh the dashboard payload with the rendered image.
          setParsedData((prev: any) =>
            prev
              ? {
                  ...prev,
                  render: rendered,
                  rendering: false,
                  renderProgress: 100,
                  renderError: null,
                }
              : prev,
          );
        } else if (msg.type === "error") {
          rawRenderingRef.current = false;
          const userMsg =
            RAW_ERROR_MESSAGES[msg.errorCode] ??
            "This RAW file could not be fully rendered.";
          setRawRendering(false);
          setRawRenderError(userMsg);
          setParsedData((prev: any) =>
            prev
              ? {
                  ...prev,
                  rendering: false,
                  renderError: userMsg,
                }
              : prev,
          );
          trackFileParseError({
            viewerId: rawFormat,
            errorCode: msg.errorCode,
            category: "render-error",
            phase: "rendering",
            extension: getSafeExtension(file.name),
            fileSizeBucket: getFileSizeBucket(file.size),
          });
        }
      };
      workerRef.current.onerror = () => {
        rawRenderingRef.current = false;
        setRawRendering(false);
        setRawRenderError(
          "The RAW processing worker failed. Your browser may not support Web Workers.",
        );
      };
      const req: RawWorkerRequest = {
        type: "render",
        format: rawFormat,
        buffer,
      };
      workerRef.current.postMessage(req, [buffer]);
    } catch {
      rawRenderingRef.current = false;
      setRawRendering(false);
      setRawRenderError("Failed to read the file for RAW rendering.");
    }
    // currentKey is read once per render callback; the format is captured in
    // rawFormat above so the closure stays stable.
  }, [currentKey]);

  const workerRef = useRef<Worker | null>(null);

  // Terminate worker on unmount
  useEffect(() => {
    return () => {
      if (workerRef.current) {
        const fmtKey = currentKey.toUpperCase();
        if (
          fmtKey === "SQLITE" ||
          fmtKey === "PARQUET" ||
          fmtKey === "MDB" ||
          fmtKey === "CBR" ||
          fmtKey === "XPS" ||
          isRawViewerKey(fmtKey) ||
          isPhotoshopViewerKey(fmtKey)
        ) {
          try {
            workerRef.current.postMessage({ type: "close" });
          } catch (e) {
            // ignore
          }
        }
        workerRef.current.terminate();
      }
    };
  }, [currentKey]);

  // Reset RAW-family state when the viewer key changes (route navigation).
  useEffect(() => {
    setRawInspection(null);
    setRawPreview(null);
    setRawRender(null);
    setRawRendering(false);
    setRawRenderProgress(0);
    setRawRenderStage(undefined);
    setRawRenderError(null);
    rawFileRef.current = null;
    rawInspectionRef.current = null;
    rawRenderingRef.current = false;
    rawRenderedRef.current = false;
  }, [currentKey]);

  // Reset Photoshop-family state when the viewer key changes (route
  // navigation) or when a new file replaces the previous one.
  useEffect(() => {
    setPhotoshopLayerPreview(null);
    setPhotoshopLayerPreviewLoading(false);
    setPhotoshopLayerPreviewError(null);
    photoshopFileRef.current = null;
    photoshopLayerLoadingRef.current = false;
  }, [currentKey]);

  // Set body/html overflow to hidden when dashboard is active to prevent outer scrollbar
  useEffect(() => {
    if (status === "ready") {
      document.body.classList.add("overflow-hidden", "h-screen");
      document.documentElement.classList.add("overflow-hidden", "h-screen");
    } else {
      document.body.classList.remove("overflow-hidden", "h-screen");
      document.documentElement.classList.remove("overflow-hidden", "h-screen");
    }
    return () => {
      document.body.classList.remove("overflow-hidden", "h-screen");
      document.documentElement.classList.remove("overflow-hidden", "h-screen");
    };
  }, [status]);

  const logParseError = (
    viewerKey: string,
    errMsg: string,
    phase: any = "parsing",
    category: any = "parser-error",
    errorCode: string = errorCodes.VIEWER_PARSER_FAILED,
    expected: boolean = false,
  ) => {
    // Determine context dynamically
    if (errMsg.includes("worker") || errMsg.includes("Worker")) {
      phase = "worker-start";
      category = "worker-error";
      errorCode = errorCodes.VIEWER_WORKER_RUNTIME_FAILED;
    } else if (errMsg.includes("Wasm") || errMsg.includes("wasm")) {
      phase = "wasm-init";
      category = "wasm-init-error";
      errorCode = errorCodes.VIEWER_WASM_INIT_FAILED;
    } else if (
      errMsg.includes("load spreadsheet parser") ||
      errMsg.includes("corrupt") ||
      errMsg.includes("decode")
    ) {
      expected = true;
    }

    trackFileParseError({
      viewerId: viewerKey,
      errorCode,
      category,
      phase,
      extension: fileObject ? getSafeExtension(fileObject.name) : undefined,
      fileSizeBucket: fileObject
        ? getFileSizeBucket(fileObject.size)
        : undefined,
    });

    const safeCleanMessage = errMsg.replace(/"[^"]*"/g, "File");

    reportViewerFailure({
      safeMessage: safeCleanMessage,
      context: {
        viewer: viewerKey.toLowerCase() as ViewerKey,
        route: window.location.pathname,
        phase,
        category,
        errorCode,
        expected,
        isSample: viewingSample,
        extension: fileObject ? getSafeExtension(fileObject.name) : undefined,
        fileSizeBucket: fileObject
          ? getFileSizeBucket(fileObject.size)
          : undefined,
      },
      level: expected ? "warning" : "error",
    });
  };

  const logValidationErrorToSentry = (
    errMsg: string,
    file: File,
    feature = "contact_upload",
  ) => {
    const ext = getSafeExtension(file.name);
    const safeMsg = errMsg.replace(/"[^"]*"/g, "File");
    Sentry.captureMessage(safeMsg, {
      level: "warning",
      tags: {
        feature,
        file_extension: ext,
      },
      extra: {
        fileSizeBucket: getFileSizeBucket(file.size),
      },
    });
  };

  useEffect(() => {
    const oldData = parsedData;
    return () => {
      if (
        oldData &&
        typeof oldData === "string" &&
        oldData.startsWith("blob:")
      ) {
        URL.revokeObjectURL(oldData);
      }
    };
  }, [parsedData]);

  const handleFileSelect = async (file: File, isSample = false) => {
    const fmtKey = currentKey.toUpperCase();

    /*
     * The one place every file load passes through: a drop, the file picker,
     * a sample, or a file handed over from another page. Recording here is
     * what finally makes viewer usage measurable for ALL visitors rather
     * than only the signed-in minority that file_records covers.
     */
    markParseStart();
    trackAppEvent({
      name: "viewer_open",
      viewerId: registryItem?.id ?? currentKey,
      extension: file.name.includes(".")
        ? (file.name.split(".").pop() ?? "").toLowerCase()
        : null,
      sizeBucket: getFileSizeBucket(file.size),
      source: isSample ? "home" : null,
    });

    setViewingSample(isSample);
    setFileMeta({ name: file.name, size: file.size });
    setFileObject(file);
    setErrorMessage(null);

    if (fmtKey === "VCF") {
      const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
      if (ext !== "vcf") {
        setStatus("error");
        const errMsg = `"${file.name}" is not a valid VCF contact file. Please upload a file with .vcf extension.`;
        setErrorMessage(errMsg);
        logParseError("VCF", errMsg);
        logValidationErrorToSentry(errMsg, file);
        return;
      }
    }

    if (fmtKey === "EML") {
      const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
      if (ext !== "eml") {
        setStatus("error");
        const errMsg = `"${file.name}" is not a valid EML email file. Please upload a file with .eml extension.`;
        setErrorMessage(errMsg);
        logParseError("EML", errMsg);
        logValidationErrorToSentry(errMsg, file);
        return;
      }
    }

    if (fmtKey === "MSG") {
      const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
      if (ext !== "msg") {
        setStatus("error");
        const errMsg = `"${file.name}" is not a valid MSG email file. Please upload a file with .msg extension.`;
        setErrorMessage(errMsg);
        logParseError("MSG", errMsg);
        logValidationErrorToSentry(errMsg, file);
        return;
      }
    }

    if (fmtKey === "MBOX") {
      const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
      if (ext !== "mbox") {
        setStatus("error");
        const errMsg = `"${file.name}" is not a valid MBOX mailbox archive file. Please upload a file with .mbox extension.`;
        setErrorMessage(errMsg);
        logParseError("MBOX", errMsg);
        logValidationErrorToSentry(errMsg, file);
        return;
      }
    }

    if (fmtKey === "HEIC") {
      const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
      if (ext !== "heic" && ext !== "heif") {
        setStatus("error");
        const errMsg = `"${file.name}" is not a valid HEIC/HEIF image file. Please upload a file with .heic or .heif extension.`;
        setErrorMessage(errMsg);
        logParseError("HEIC", errMsg);
        logValidationErrorToSentry(errMsg, file);
        return;
      }
    }

    if (fmtKey === "CSV") {
      const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
      if (ext !== "csv" && ext !== "tsv") {
        setStatus("error");
        const errMsg = `"${file.name}" is not a valid CSV/TSV spreadsheet file. Please upload a file with .csv or .tsv extension.`;
        setErrorMessage(errMsg);
        logParseError("CSV", errMsg);
        logValidationErrorToSentry(errMsg, file, "csv_viewer");
        return;
      }
    }

    if (fmtKey === "JSONL") {
      // JSONL/NDJSON: accept .jsonl, .ndjson, and plain-text files that may
      // contain one JSON value per line. We do not reject extensionless files
      // outright because some logs use .log or no extension.
      const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
      const allowed = ["jsonl", "ndjson", "json", "txt", "log", ""];
      if (!allowed.includes(ext)) {
        setStatus("error");
        const errMsg = `"${file.name}" does not appear to be a JSONL or NDJSON file. Please upload a .jsonl or .ndjson file.`;
        setErrorMessage(errMsg);
        logParseError("JSONL", errMsg);
        logValidationErrorToSentry(errMsg, file, "jsonl_viewer");
        return;
      }
    }

    if (fmtKey === "DBF") {
      const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
      if (ext !== "dbf") {
        setStatus("error");
        const errMsg = `"${file.name}" is not a valid DBF database table file. Please upload a file with .dbf extension.`;
        setErrorMessage(errMsg);
        logParseError("DBF", errMsg);
        logValidationErrorToSentry(errMsg, file, "dbf_viewer");
        return;
      }
    }

    if (fmtKey === "IPYNB") {
      const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
      if (ext !== "ipynb") {
        setStatus("error");
        const errMsg = `"${file.name}" does not appear to be a Jupyter Notebook file. Please upload a .ipynb file.`;
        setErrorMessage(errMsg);
        logParseError("IPYNB", errMsg);
        logValidationErrorToSentry(errMsg, file, "ipynb_viewer");
        return;
      }
    }

    if (fmtKey === "HAR") {
      // HAR: accept .har and .json files. We validate the internal JSON
      // structure in the worker — extension alone is not sufficient.
      const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
      const allowed = ["har", "json"];
      if (!allowed.includes(ext)) {
        setStatus("error");
        const errMsg = `"${file.name}" does not appear to be a HAR file. Please upload a .har file.`;
        setErrorMessage(errMsg);
        logParseError("HAR", errMsg);
        logValidationErrorToSentry(errMsg, file, "har_viewer");
        return;
      }
    }

    if (fmtKey === "GPX") {
      const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
      if (ext !== "gpx") {
        setStatus("error");
        const errMsg = `"${file.name}" does not appear to be a GPX file. Please upload a .gpx file.`;
        setErrorMessage(errMsg);
        logParseError("GPX", errMsg);
        logValidationErrorToSentry(errMsg, file, "gpx_viewer");
        return;
      }
    }

    if (fmtKey === "KML") {
      const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
      if (ext !== "kml") {
        setStatus("error");
        const errMsg = `"${file.name}" does not appear to be a KML file. Please upload a .kml file.`;
        setErrorMessage(errMsg);
        logParseError("KML", errMsg);
        logValidationErrorToSentry(errMsg, file, "kml_viewer");
        return;
      }
    }

    if (fmtKey === "KMZ") {
      const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
      if (ext !== "kmz") {
        setStatus("error");
        const errMsg = `"${file.name}" does not appear to be a KMZ file. Please upload a .kmz file.`;
        setErrorMessage(errMsg);
        logParseError("KMZ", errMsg);
        logValidationErrorToSentry(errMsg, file, "kmz_viewer");
        return;
      }
    }

    if (fmtKey === "GEOJSON") {
      // GeoJSON: accept .geojson and .json files. We validate the internal
      // JSON structure in the worker — extension alone is not sufficient.
      const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
      const allowed = ["geojson", "json"];
      if (!allowed.includes(ext)) {
        setStatus("error");
        const errMsg = `"${file.name}" does not appear to be a GeoJSON file. Please upload a .geojson or .json file.`;
        setErrorMessage(errMsg);
        logParseError("GEOJSON", errMsg);
        logValidationErrorToSentry(errMsg, file, "geojson_viewer");
        return;
      }
    }

    if (fmtKey === "PARQUET") {
      // Parquet: accept .parquet and .parq files. We validate the Parquet
      // magic bytes (PAR1) in the worker — extension alone is not sufficient.
      const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
      const allowed = ["parquet", "parq"];
      if (!allowed.includes(ext)) {
        setStatus("error");
        const errMsg = `"${file.name}" does not appear to be a Parquet file. Please upload a .parquet or .parq file.`;
        setErrorMessage(errMsg);
        logParseError("PARQUET", errMsg);
        logValidationErrorToSentry(errMsg, file, "parquet_viewer");
        return;
      }
    }

    if (
      fmtKey === "QBO" ||
      fmtKey === "OFX" ||
      fmtKey === "QFX" ||
      fmtKey === "QIF"
    ) {
      // Financial formats: validate extension, then parse in a Web Worker.
      // Content-based format detection happens in the worker.
      const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
      const expected =
        fmtKey === "QBO"
          ? "qbo"
          : fmtKey === "OFX"
            ? "ofx"
            : fmtKey === "QFX"
              ? "qfx"
              : "qif";
      if (ext !== expected) {
        setStatus("error");
        const errMsg = `"${file.name}" does not appear to be a ${fmtKey} file. Please upload a .${expected} file.`;
        setErrorMessage(errMsg);
        logParseError(fmtKey, errMsg);
        logValidationErrorToSentry(errMsg, file, `${expected}_viewer`);
        return;
      }
    }

    if (fmtKey === "MDB") {
      // MDB / ACCDB: accept .mdb and .accdb files. Content-based format
      // detection (MDB vs ACCDB, password/encryption) happens in the worker.
      const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
      const allowed = ["mdb", "accdb"];
      if (!allowed.includes(ext)) {
        setStatus("error");
        const errMsg = `"${file.name}" does not appear to be a Microsoft Access database file. Please upload a .mdb or .accdb file.`;
        setErrorMessage(errMsg);
        logParseError("MDB", errMsg);
        logValidationErrorToSentry(errMsg, file, "mdb_viewer");
        return;
      }
    }

    if (fmtKey === "CBR") {
      // CBR / CBZ: accept .cbr and .cbz files. Actual container detection
      // (ZIP vs RAR) happens in the worker via magic bytes — the extension
      // alone is not trusted.
      const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
      const allowed = ["cbr", "cbz", "cdr"];
      if (!allowed.includes(ext)) {
        setStatus("error");
        const errMsg = `"${file.name}" does not appear to be a comic archive file. Please upload a .cbr, .cbz, or .cdr file.`;
        setErrorMessage(errMsg);
        logParseError("CBR", errMsg);
        logValidationErrorToSentry(errMsg, file, "cbr_viewer");
        return;
      }
    }

    if (fmtKey === "XPS") {
      // XPS / OXPS: accept .xps and .oxps files. Actual format detection
      // (legacy XPS vs OpenXPS) happens in the worker via XML namespaces.
      const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
      const allowed = ["xps", "oxps"];
      if (!allowed.includes(ext)) {
        setStatus("error");
        const errMsg = `"${file.name}" does not appear to be an XPS or OXPS document. Please upload a .xps or .oxps file.`;
        setErrorMessage(errMsg);
        logParseError("XPS", errMsg);
        logValidationErrorToSentry(errMsg, file, "xps_viewer");
        return;
      }
    }

    if (fmtKey === "FIT") {
      // FIT: accept .fit files. Binary signature validation (the ".FIT"
      // header signature) happens in the worker — the extension alone is
      // not sufficient to confirm a valid FIT file.
      const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
      if (ext !== "fit") {
        setStatus("error");
        const errMsg = `"${file.name}" does not appear to be a FIT file. Please upload a .fit file.`;
        setErrorMessage(errMsg);
        logParseError("FIT", errMsg);
        logValidationErrorToSentry(errMsg, file, "fit_viewer");
        return;
      }
    }

    if (fmtKey === "FITS") {
      // FITS: accept .fits, .fts, and .fit (astronomy) files. Binary
      // signature validation (SIMPLE = T header) happens in the worker.
      // The .fit extension is ambiguous (Garmin FIT vs astronomy FITS)
      // — the worker validates the FITS header before parsing.
      const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
      if (ext !== "fits" && ext !== "fts" && ext !== "fit") {
        setStatus("error");
        const errMsg = `"${file.name}" does not appear to be a FITS file. Please upload a .fits, .fts, or astronomy .fit file.`;
        setErrorMessage(errMsg);
        logParseError("FITS", errMsg);
        logValidationErrorToSentry(errMsg, file, "fits_viewer");
        return;
      }
    }

    if (isRawViewerKey(fmtKey)) {
      // RAW family (CR2 / DNG): accept the matching extension. Structural
      // signature validation (TIFF-based CR2 header or TIFF + DNGVersion tag)
      // happens here on the first bytes only; the RAW worker remains the
      // final authority for deeper validation.
      const rawFormat = getRawFormat(fmtKey);
      const expectedExt = rawFormat === "dng" ? "dng" : "cr2";
      const formatLabel =
        rawFormat === "dng"
          ? "a Digital Negative (DNG) RAW image"
          : "a Canon CR2 RAW image";
      const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
      if (ext !== expectedExt) {
        setStatus("error");
        const errMsg = `"${file.name}" does not appear to be ${formatLabel}. Please upload a .${expectedExt} file.`;
        setErrorMessage(errMsg);
        logParseError(fmtKey, errMsg);
        logValidationErrorToSentry(errMsg, file, `${expectedExt}_viewer`);
        return;
      }
      try {
        // DNG IFD0 headers can sit deeper than CR2's fixed 16-byte
        // signature; read a small bounded chunk that covers both. 2KB is
        // enough for any realistic IFD0 entry count while staying tiny
        // relative to the file size.
        const headerBuf = await file.slice(0, 2048).arrayBuffer();
        const validation = validateRawHeader(headerBuf, rawFormat);
        if (!validation.ok) {
          setStatus("error");
          const errMsg =
            validation.reason ??
            `This file does not appear to be a valid ${expectedExt.toUpperCase()} image.`;
          setErrorMessage(errMsg);
          logParseError(fmtKey, errMsg);
          logValidationErrorToSentry(errMsg, file, `${expectedExt}_viewer`);
          return;
        }
      } catch {
        setStatus("error");
        const errMsg =
          "Failed to check the file format. The file may be corrupt or inaccessible.";
        setErrorMessage(errMsg);
        logParseError(fmtKey, errMsg);
        logValidationErrorToSentry(errMsg, file, `${expectedExt}_viewer`);
        return;
      }
    }

    if (isPhotoshopViewerKey(fmtKey)) {
      // Photoshop family (PSD / PSB): accept the matching extension.
      // Structural signature validation (8BPS + version 1 for PSD, version 2
      // for PSB) happens here on the first bytes only; the Photoshop worker
      // remains the final authority for deeper validation.
      const psFormat = getPhotoshopFormat(fmtKey);
      const expectedExt = psFormat;
      const formatLabel =
        psFormat === "psb"
          ? "a Photoshop Large Document (PSB) file"
          : "a Photoshop document (PSD) file";
      const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
      if (ext !== expectedExt) {
        setStatus("error");
        const errMsg = `"${file.name}" does not appear to be ${formatLabel}. Please upload a .${expectedExt} file.`;
        setErrorMessage(errMsg);
        logParseError(fmtKey, errMsg);
        logValidationErrorToSentry(errMsg, file, `${expectedExt}_viewer`);
        return;
      }
      try {
        // The PSD/PSB file header is a fixed 26-byte block.
        const headerBuf = await file.slice(0, 26).arrayBuffer();
        const validation = validatePhotoshopHeader(headerBuf, psFormat);
        if (!validation.ok) {
          setStatus("error");
          const errMsg =
            validation.reason ??
            `This file does not appear to be a valid ${expectedExt.toUpperCase()} document.`;
          setErrorMessage(errMsg);
          logParseError(fmtKey, errMsg);
          logValidationErrorToSentry(errMsg, file, `${expectedExt}_viewer`);
          return;
        }
      } catch {
        setStatus("error");
        const errMsg =
          "Failed to check the file format. The file may be corrupt or inaccessible.";
        setErrorMessage(errMsg);
        logParseError(fmtKey, errMsg);
        logValidationErrorToSentry(errMsg, file, `${expectedExt}_viewer`);
        return;
      }
    }

    if (fmtKey === "SQLITE") {
      setStatus("detecting");

      const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
      const allowedExtensions = ["db", "sqlite", "sqlite3"];

      if (!allowedExtensions.includes(ext)) {
        setStatus("error");
        const errMsg = `"${file.name}" doesn't look like a SQLite database file. Supported extensions: .db, .sqlite, .sqlite3.`;
        setErrorMessage(errMsg);
        logParseError("sqlite", errMsg);
        logValidationErrorToSentry(errMsg, file);
        return;
      }

      try {
        const headerBuf = await file.slice(0, 16).arrayBuffer();
        const headerBytes = new Uint8Array(headerBuf);
        const headerStr = new TextDecoder("ascii").decode(headerBytes);
        const magicHeader = "SQLite format 3\u0000";

        if (headerStr !== magicHeader) {
          setStatus("error");
          const errMsg =
            ext === "db"
              ? "This .db file isn't a SQLite database (its content doesn't match the SQLite format). FileViewerHub's database viewer only supports SQLite files."
              : `This .${ext} file isn't a SQLite database (its content doesn't match the SQLite format). FileViewerHub's database viewer only supports SQLite files.`;
          setErrorMessage(errMsg);
          logParseError("sqlite", errMsg);
          logValidationErrorToSentry(errMsg, file);
          return;
        }
      } catch (err: any) {
        setStatus("error");
        const errMsg =
          "Failed to check file format. The file may be corrupt or inaccessible.";
        setErrorMessage(errMsg);
        logParseError("sqlite", errMsg);
        logValidationErrorToSentry(errMsg, file);
        return;
      }
    }

    const maxSize = registryItem?.limits?.maxSizeBytes || 10 * 1024 * 1024;

    if (file.size > maxSize) {
      setStatus("error");
      const fmtMb = (bytes: number) =>
        (bytes / (1024 * 1024)).toFixed(0) + "MB";
      const errMsg = `File is too large (${(file.size / (1024 * 1024)).toFixed(1)}MB). The maximum size limit for ${fileFormatName} is ${fmtMb(maxSize)}.`;
      setErrorMessage(errMsg);
      logParseError(fmtKey, errMsg);
      logValidationErrorToSentry(
        errMsg,
        file,
        fmtKey === "CSV" ? "csv_viewer" : "contact_upload",
      );
      return;
    }

    if (workerRef.current) {
      workerRef.current.terminate();
    }

    setStatus("reading");
    setProgress(0);

    try {
      if (fmtKey === "CSV") {
        setStatus("parsing");
        setProgress(20);
        try {
          const Papa = (await import("papaparse")).default;
          setProgress(50);
          Papa.parse(file, {
            header: true,
            dynamicTyping: true,
            skipEmptyLines: true,
            complete: (results) => {
              setProgress(85);
              const columns = results.meta.fields || [];
              const rows = results.data.map((row: any) =>
                columns.map((col) => row[col]),
              );
              setParsedData({
                columns,
                rows,
                delimiter: results.meta.delimiter,
              });
              setStatus("ready");
              setProgress(100);
              trackFileParseSuccess("CSV", file.size);
            },
            error: (err: any) => {
              setStatus("error");
              const errMsg = `Failed to parse CSV/TSV spreadsheet file: ${err.message || "Unknown error"}`;
              setErrorMessage(errMsg);
              logParseError("CSV", errMsg);
              logValidationErrorToSentry(errMsg, file, "csv_viewer");
            },
          });
        } catch (err: any) {
          setStatus("error");
          const errMsg = `Failed to load spreadsheet parser library. The file may be corrupt or unsupported.`;
          setErrorMessage(errMsg);
          logParseError("CSV", errMsg);
          logValidationErrorToSentry(errMsg, file, "csv_viewer");
          return;
        }
      } else if (fmtKey === "JSONL") {
        // JSONL / NDJSON: stream-parse in a Web Worker so the main thread
        // stays responsive. The worker posts progress updates and a final
        // JsonlParseResult containing valid records, invalid line metadata,
        // and summary counts. File contents never leave the browser.
        setStatus("parsing");
        setProgress(10);
        try {
          workerRef.current = new Worker(
            new URL("../../workers/jsonl.worker.ts", import.meta.url),
          );

          workerRef.current.onmessage = (e: MessageEvent) => {
            const {
              phase,
              percent,
              status: wStatus,
              data: wData,
              reason,
            } = e.data;
            if (phase === "reading" || phase === "parsing") {
              setStatus("parsing");
              if (typeof percent === "number") setProgress(percent);
            } else if (wStatus === "ready") {
              setParsedData(wData);
              setStatus("ready");
              setProgress(100);
              trackFileParseSuccess("JSONL", file.size);
            } else if (wStatus === "error") {
              setStatus("error");
              const errMsg =
                reason || "An error occurred while parsing the JSONL file.";
              setErrorMessage(errMsg);
              logParseError("JSONL", errMsg);
              logValidationErrorToSentry(errMsg, file, "jsonl_viewer");
            }
          };

          workerRef.current.onerror = () => {
            setStatus("error");
            const errMsg =
              "Your browser does not have enough available memory to process this file safely, or the worker failed to start.";
            setErrorMessage(errMsg);
            logParseError("JSONL", errMsg);
            logValidationErrorToSentry(errMsg, file, "jsonl_viewer");
          };

          // Transfer the File to the worker; the worker reads it via stream()
          // or slice() and never posts raw file bytes back.
          workerRef.current.postMessage({ type: "parse", file });
        } catch (err: any) {
          setStatus("error");
          const errMsg =
            "Failed to start the JSONL parsing worker. Your browser may not support Web Workers.";
          setErrorMessage(errMsg);
          logParseError("JSONL", errMsg);
          logValidationErrorToSentry(errMsg, file, "jsonl_viewer");
          return;
        }
      } else if (fmtKey === "DBF") {
        // DBF: parse in a Web Worker with optional companion files
        // (.dbt / .fpt memo, .cpg encoding). File contents never leave
        // the browser. The worker posts a DbfParseResult back.
        setStatus("parsing");
        setProgress(10);
        try {
          workerRef.current = new Worker(
            new URL("../../workers/dbf.worker.ts", import.meta.url),
          );

          workerRef.current.onmessage = (e: MessageEvent) => {
            const {
              phase,
              percent,
              status: wStatus,
              data: wData,
              reason,
            } = e.data || {};
            if (phase === "reading" || phase === "parsing") {
              setStatus("parsing");
              if (typeof percent === "number") setProgress(percent);
            } else if (wStatus === "ready" && wData) {
              setParsedData(wData);
              setStatus("ready");
              setProgress(100);
              trackFileParseSuccess("DBF", file.size);
            } else if (wStatus === "error") {
              setStatus("error");
              const errMsg =
                reason || "An error occurred while parsing the DBF file.";
              setErrorMessage(errMsg);
              logParseError("DBF", errMsg);
              logValidationErrorToSentry(errMsg, file, "dbf_viewer");
            }
          };

          workerRef.current.onerror = () => {
            setStatus("error");
            const errMsg =
              "Your browser does not have enough available memory to process this file safely, or the worker failed to start.";
            setErrorMessage(errMsg);
            logParseError("DBF", errMsg);
            logValidationErrorToSentry(errMsg, file, "dbf_viewer");
          };

          const companions = companionsRef?.current || {
            dbt: null,
            fpt: null,
            cpg: null,
          };
          workerRef.current.postMessage({
            type: "parse",
            dbf: file,
            dbt: companions.dbt,
            fpt: companions.fpt,
            cpg: companions.cpg,
            encoding: "auto",
          });
        } catch (err: any) {
          setStatus("error");
          const errMsg =
            "Failed to start the DBF parsing worker. Your browser may not support Web Workers.";
          setErrorMessage(errMsg);
          logParseError("DBF", errMsg);
          logValidationErrorToSentry(errMsg, file, "dbf_viewer");
          return;
        }
      } else if (fmtKey === "MDB") {
        // MDB / ACCDB: parse Microsoft Access database files in a Web Worker
        // using the mdb-reader library. File contents never leave the browser.
        // The worker posts a MdbParseResult back containing the normalized
        // database document and serves on-demand table row batches.
        setStatus("parsing");
        setProgress(10);
        try {
          workerRef.current = new Worker(
            new URL("../../workers/mdb.worker.ts", import.meta.url),
          );

          workerRef.current.onmessage = (e: MessageEvent) => {
            const {
              phase,
              percent,
              status: wStatus,
              data: wData,
              reason,
            } = e.data || {};
            if (
              phase === "reading" ||
              phase === "detecting" ||
              phase === "parsing" ||
              phase === "catalog"
            ) {
              setStatus("parsing");
              if (typeof percent === "number") setProgress(percent);
            } else if (wStatus === "ready" && wData) {
              setParsedData(wData);
              setStatus("ready");
              setProgress(100);
              trackFileParseSuccess("MDB", file.size);
            } else if (wStatus === "error") {
              setStatus("error");
              const errMsg =
                reason ||
                "An error occurred while parsing the Access database.";
              setErrorMessage(errMsg);
              logParseError("MDB", errMsg);
              logValidationErrorToSentry(errMsg, file, "mdb_viewer");
            }
          };

          workerRef.current.onerror = () => {
            setStatus("error");
            const errMsg =
              "Your browser does not have enough available memory to process this database safely, or the worker failed to start.";
            setErrorMessage(errMsg);
            logParseError("MDB", errMsg);
            logValidationErrorToSentry(errMsg, file, "mdb_viewer");
          };

          workerRef.current.postMessage({ type: "open-database", file });
        } catch (err: any) {
          setStatus("error");
          const errMsg =
            "Failed to start the Access database parsing worker. Your browser may not support Web Workers.";
          setErrorMessage(errMsg);
          logParseError("MDB", errMsg);
          logValidationErrorToSentry(errMsg, file, "mdb_viewer");
          return;
        }
      } else if (fmtKey === "CBR") {
        // CBR / CBZ: parse comic book archives in a Web Worker.
        // The worker handles ZIP (CBZ) and RAR (CBR) parsing, page extraction,
        // thumbnail generation, and sanitization. File contents never leave
        // the browser. The worker posts an ArchiveInfo back.
        setStatus("parsing");
        setProgress(10);
        try {
          workerRef.current = new Worker(
            new URL("../../workers/comicArchive.worker.ts", import.meta.url),
          );

          workerRef.current.onmessage = (e: MessageEvent) => {
            const msg = e.data;
            if (msg.type === "PROGRESS") {
              setStatus("parsing");
              if (typeof msg.percent === "number") setProgress(msg.percent);
            } else if (msg.type === "ARCHIVE_INFO") {
              setParsedData(msg.archiveInfo);
              setStatus("ready");
              setProgress(100);
              trackFileParseSuccess("CBR", file.size);
            } else if (msg.type === "PASSWORD_REQUIRED") {
              // The dashboard handles the password prompt
            } else if (msg.type === "ERROR") {
              setStatus("error");
              const errMsg =
                msg.message ||
                "An error occurred while parsing the comic archive.";
              setErrorMessage(errMsg);
              logParseError("CBR", errMsg);
              logValidationErrorToSentry(errMsg, file, "cbr_viewer");
            }
          };

          workerRef.current.onerror = () => {
            setStatus("error");
            const errMsg =
              "Your browser does not have enough available memory to process this comic archive safely, or the worker failed to start.";
            setErrorMessage(errMsg);
            logParseError("CBR", errMsg);
            logValidationErrorToSentry(errMsg, file, "cbr_viewer");
          };

          workerRef.current.postMessage({ type: "INIT_ARCHIVE", file });
        } catch (err: any) {
          setStatus("error");
          const errMsg =
            "Failed to start the comic archive parsing worker. Your browser may not support Web Workers.";
          setErrorMessage(errMsg);
          logParseError("CBR", errMsg);
          logValidationErrorToSentry(errMsg, file, "cbr_viewer");
          return;
        }
      } else if (fmtKey === "XPS") {
        // XPS / OXPS: parse fixed-layout document packages in a Web Worker.
        // The worker handles ZIP/OPC package parsing, document structure
        // parsing, page rendering to SVG, text search, image extraction,
        // and sanitization. File contents never leave the browser.
        setStatus("parsing");
        setProgress(10);
        try {
          workerRef.current = new Worker(
            new URL("../../workers/xps.worker.ts", import.meta.url),
          );

          workerRef.current.onmessage = (e: MessageEvent) => {
            const msg = e.data;
            if (msg.type === "PROGRESS") {
              setStatus("parsing");
              if (typeof msg.percent === "number") setProgress(msg.percent);
            } else if (msg.type === "DOCUMENT_INFO") {
              setParsedData(msg.document);
              setStatus("ready");
              setProgress(100);
              trackFileParseSuccess("XPS", file.size);
            } else if (msg.type === "ERROR") {
              setStatus("error");
              const errMsg =
                msg.message ||
                "An error occurred while parsing the XPS document.";
              setErrorMessage(errMsg);
              logParseError("XPS", errMsg);
              logValidationErrorToSentry(errMsg, file, "xps_viewer");
            }
          };

          workerRef.current.onerror = () => {
            setStatus("error");
            const errMsg =
              "Your browser does not have enough available memory to process this document safely, or the worker failed to start.";
            setErrorMessage(errMsg);
            logParseError("XPS", errMsg);
            logValidationErrorToSentry(errMsg, file, "xps_viewer");
          };

          workerRef.current.postMessage({ type: "OPEN_DOCUMENT", file });
        } catch (err: any) {
          setStatus("error");
          const errMsg =
            "Failed to start the XPS document parsing worker. Your browser may not support Web Workers.";
          setErrorMessage(errMsg);
          logParseError("XPS", errMsg);
          logValidationErrorToSentry(errMsg, file, "xps_viewer");
          return;
        }
      } else if (fmtKey === "HAR") {
        // HAR: parse HTTP Archive JSON in a Web Worker.
        // File contents never leave the browser. The worker posts a
        // HarParseResult back containing normalized entries, statistics
        // and masked privacy findings.
        setStatus("parsing");
        setProgress(10);
        try {
          workerRef.current = new Worker(
            new URL("../../workers/har.worker.ts", import.meta.url),
          );

          workerRef.current.onmessage = (e: MessageEvent) => {
            const {
              phase,
              percent,
              status: wStatus,
              data: wData,
              reason,
            } = e.data || {};
            if (
              phase === "reading" ||
              phase === "parsing" ||
              phase === "validating" ||
              phase === "normalizing" ||
              phase === "scanning" ||
              phase === "analyzing" ||
              phase === "finalizing"
            ) {
              setStatus("parsing");
              if (typeof percent === "number") setProgress(percent);
            } else if (wStatus === "ready" && wData) {
              setParsedData(wData);
              setStatus("ready");
              setProgress(100);
              trackFileParseSuccess("HAR", file.size);
            } else if (wStatus === "error") {
              setStatus("error");
              const errMsg =
                reason || "An error occurred while parsing the HAR file.";
              setErrorMessage(errMsg);
              logParseError("HAR", errMsg);
              logValidationErrorToSentry(errMsg, file, "har_viewer");
            }
          };

          workerRef.current.onerror = () => {
            setStatus("error");
            const errMsg =
              "Your browser does not have enough available memory to process this HAR file safely, or the worker failed to start.";
            setErrorMessage(errMsg);
            logParseError("HAR", errMsg);
            logValidationErrorToSentry(errMsg, file, "har_viewer");
          };

          workerRef.current.postMessage({ type: "parse", file });
        } catch (err: any) {
          setStatus("error");
          const errMsg =
            "Failed to start the HAR parsing worker. Your browser may not support Web Workers.";
          setErrorMessage(errMsg);
          logParseError("HAR", errMsg);
          logValidationErrorToSentry(errMsg, file, "har_viewer");
          return;
        }
      } else if (
        fmtKey === "GPX" ||
        fmtKey === "KML" ||
        fmtKey === "KMZ" ||
        fmtKey === "GEOJSON"
      ) {
        // Geospatial formats: parse in a Web Worker.
        // File contents never leave the browser. The worker posts a
        // GeoParseResult back containing the normalized dataset.
        setStatus("parsing");
        setProgress(10);
        try {
          workerRef.current = new Worker(
            new URL("../../workers/geo.worker.ts", import.meta.url),
          );

          workerRef.current.onmessage = (e: MessageEvent) => {
            const {
              phase,
              percent,
              status: wStatus,
              data: wData,
              reason,
            } = e.data || {};
            if (
              phase === "reading" ||
              phase === "extracting" ||
              phase === "parsing" ||
              phase === "validating" ||
              phase === "normalizing" ||
              phase === "finalizing"
            ) {
              setStatus("parsing");
              if (typeof percent === "number") setProgress(percent);
            } else if (wStatus === "ready" && wData) {
              setParsedData(wData);
              setStatus("ready");
              setProgress(100);
              trackFileParseSuccess(fmtKey, file.size);
            } else if (wStatus === "error") {
              setStatus("error");
              const errMsg =
                reason || "An error occurred while parsing the file.";
              setErrorMessage(errMsg);
              logParseError(fmtKey, errMsg);
              logValidationErrorToSentry(
                errMsg,
                file,
                `${fmtKey.toLowerCase()}_viewer`,
              );
            }
          };

          workerRef.current.onerror = () => {
            setStatus("error");
            const errMsg =
              "Your browser does not have enough available memory to process this file safely, or the worker failed to start.";
            setErrorMessage(errMsg);
            logParseError(fmtKey, errMsg);
            logValidationErrorToSentry(
              errMsg,
              file,
              `${fmtKey.toLowerCase()}_viewer`,
            );
          };

          const geoFormat = fmtKey.toLowerCase() as
            | "gpx"
            | "kml"
            | "kmz"
            | "geojson";
          workerRef.current.postMessage({
            type: "parse",
            file,
            format: geoFormat,
          });
        } catch (err: any) {
          setStatus("error");
          const errMsg =
            "Failed to start the parsing worker. Your browser may not support Web Workers.";
          setErrorMessage(errMsg);
          logParseError(fmtKey, errMsg);
          logValidationErrorToSentry(
            errMsg,
            file,
            `${fmtKey.toLowerCase()}_viewer`,
          );
          return;
        }
      } else if (
        fmtKey === "QBO" ||
        fmtKey === "OFX" ||
        fmtKey === "QFX" ||
        fmtKey === "QIF"
      ) {
        // Financial formats: parse in a Web Worker.
        // File contents never leave the browser. The worker posts a
        // FinancialParseResult back containing the normalized document.
        setStatus("parsing");
        setProgress(10);
        try {
          workerRef.current = new Worker(
            new URL("../../workers/financial.worker.ts", import.meta.url),
          );

          workerRef.current.onmessage = (e: MessageEvent) => {
            const {
              phase,
              percent,
              status: wStatus,
              data: wData,
              reason,
            } = e.data || {};
            if (
              phase === "reading" ||
              phase === "detecting" ||
              phase === "parsing" ||
              phase === "normalizing" ||
              phase === "scanning" ||
              phase === "finalizing"
            ) {
              setStatus("parsing");
              if (typeof percent === "number") setProgress(percent);
            } else if (wStatus === "ready" && wData) {
              setParsedData(wData);
              setStatus("ready");
              setProgress(100);
              trackFileParseSuccess(fmtKey, file.size);
            } else if (wStatus === "error") {
              setStatus("error");
              const errMsg =
                reason || "An error occurred while parsing the financial file.";
              setErrorMessage(errMsg);
              logParseError(fmtKey, errMsg);
              logValidationErrorToSentry(
                errMsg,
                file,
                `${fmtKey.toLowerCase()}_viewer`,
              );
            }
          };

          workerRef.current.onerror = () => {
            setStatus("error");
            const errMsg =
              "Your browser does not have enough available memory to process this file safely, or the worker failed to start.";
            setErrorMessage(errMsg);
            logParseError(fmtKey, errMsg);
            logValidationErrorToSentry(
              errMsg,
              file,
              `${fmtKey.toLowerCase()}_viewer`,
            );
          };

          const finFormat = fmtKey.toLowerCase() as
            | "qbo"
            | "ofx"
            | "qfx"
            | "qif";
          workerRef.current.postMessage({
            type: "parse",
            file,
            format: finFormat,
          });
        } catch (err: any) {
          setStatus("error");
          const errMsg =
            "Failed to start the parsing worker. Your browser may not support Web Workers.";
          setErrorMessage(errMsg);
          logParseError(fmtKey, errMsg);
          logValidationErrorToSentry(
            errMsg,
            file,
            `${fmtKey.toLowerCase()}_viewer`,
          );
          return;
        }
      } else if (fmtKey === "IPYNB") {
        // IPYNB: parse notebook JSON in a Web Worker.
        // File contents never leave the browser. The worker posts an
        // IpynbParseResult back containing the normalized notebook and summary.
        setStatus("parsing");
        setProgress(10);
        try {
          workerRef.current = new Worker(
            new URL(
              "../../app/ipynb-viewer/workers/ipynbParser.worker.ts",
              import.meta.url,
            ),
          );

          workerRef.current.onmessage = (e: MessageEvent) => {
            const {
              phase,
              percent,
              status: wStatus,
              data: wData,
              reason,
            } = e.data || {};
            if (
              phase === "reading" ||
              phase === "parsing" ||
              phase === "validating" ||
              phase === "normalizing"
            ) {
              setStatus("parsing");
              if (typeof percent === "number") setProgress(percent);
            } else if (wStatus === "ready" && wData) {
              setParsedData(wData);
              setStatus("ready");
              setProgress(100);
              trackFileParseSuccess("IPYNB", file.size);
            } else if (wStatus === "error") {
              setStatus("error");
              const errMsg =
                reason || "An error occurred while parsing the notebook.";
              setErrorMessage(errMsg);
              logParseError("IPYNB", errMsg);
              logValidationErrorToSentry(errMsg, file, "ipynb_viewer");
            }
          };

          workerRef.current.onerror = () => {
            setStatus("error");
            const errMsg =
              "Your browser does not have enough available memory to process this notebook safely, or the worker failed to start.";
            setErrorMessage(errMsg);
            logParseError("IPYNB", errMsg);
            logValidationErrorToSentry(errMsg, file, "ipynb_viewer");
          };

          workerRef.current.postMessage({
            type: "parse",
            file,
            fileName: file.name,
          });
        } catch (err: any) {
          setStatus("error");
          const errMsg =
            "Failed to start the notebook parsing worker. Your browser may not support Web Workers.";
          setErrorMessage(errMsg);
          logParseError("IPYNB", errMsg);
          logValidationErrorToSentry(errMsg, file, "ipynb_viewer");
          return;
        }
      } else if (fmtKey === "FIT") {
        // FIT: parse Garmin/ANT+ FIT activity files in a Web Worker.
        // File contents never leave the browser. The worker posts a
        // FitDocument back containing normalized activity, sessions, laps,
        // records, events, devices and developer fields.
        setStatus("parsing");
        setProgress(10);
        try {
          workerRef.current = new Worker(
            new URL("../../workers/fit.worker.ts", import.meta.url),
          );

          workerRef.current.onmessage = (e: MessageEvent) => {
            const {
              phase,
              percent,
              status: wStatus,
              data: wData,
              reason,
            } = e.data || {};
            if (
              phase === "reading" ||
              phase === "detecting" ||
              phase === "parsing" ||
              phase === "normalizing" ||
              phase === "finalizing"
            ) {
              setStatus("parsing");
              if (typeof percent === "number") setProgress(percent);
            } else if (wStatus === "ready" && wData) {
              setParsedData(wData);
              setStatus("ready");
              setProgress(100);
              trackFileParseSuccess("FIT", file.size);
            } else if (wStatus === "error") {
              setStatus("error");
              const errMsg =
                reason || "An error occurred while parsing the FIT file.";
              setErrorMessage(errMsg);
              logParseError("FIT", errMsg);
              logValidationErrorToSentry(errMsg, file, "fit_viewer");
            }
          };

          workerRef.current.onerror = () => {
            setStatus("error");
            const errMsg =
              "Your browser does not have enough available memory to process this FIT file safely, or the worker failed to start.";
            setErrorMessage(errMsg);
            logParseError("FIT", errMsg);
            logValidationErrorToSentry(errMsg, file, "fit_viewer");
          };

          workerRef.current.postMessage({ type: "parse", file });
        } catch (err: any) {
          setStatus("error");
          const errMsg =
            "Failed to start the FIT parsing worker. Your browser may not support Web Workers.";
          setErrorMessage(errMsg);
          logParseError("FIT", errMsg);
          logValidationErrorToSentry(errMsg, file, "fit_viewer");
          return;
        }
      } else if (fmtKey === "FITS") {
        // FITS: parse astronomy/scientific FITS files in a Web Worker.
        // File contents never leave the browser. The worker posts a
        // FitsDocument back containing HDU metadata, headers, and overview.
        // Image/table data is decoded on demand via separate worker messages.
        setStatus("parsing");
        setProgress(10);
        try {
          workerRef.current = new Worker(
            new URL("../../workers/fits.worker.ts", import.meta.url),
          );

          workerRef.current.onmessage = (e: MessageEvent) => {
            const {
              phase,
              percent,
              status: wStatus,
              data: wData,
              reason,
            } = e.data || {};
            if (
              phase === "reading" ||
              phase === "detecting" ||
              phase === "parsing" ||
              phase === "normalizing" ||
              phase === "finalizing"
            ) {
              setStatus("parsing");
              if (typeof percent === "number") setProgress(percent);
            } else if (wStatus === "ready" && wData) {
              setParsedData(wData);
              setStatus("ready");
              setProgress(100);
              trackFileParseSuccess("FITS", file.size);
            } else if (wStatus === "error") {
              setStatus("error");
              const errMsg =
                reason || "An error occurred while parsing the FITS file.";
              setErrorMessage(errMsg);
              logParseError("FITS", errMsg);
              logValidationErrorToSentry(errMsg, file, "fits_viewer");
            }
          };

          workerRef.current.onerror = () => {
            setStatus("error");
            const errMsg =
              "Your browser does not have enough available memory to process this FITS file safely, or the worker failed to start.";
            setErrorMessage(errMsg);
            logParseError("FITS", errMsg);
            logValidationErrorToSentry(errMsg, file, "fits_viewer");
          };

          workerRef.current.postMessage({ type: "parse", file });
        } catch (err: any) {
          setStatus("error");
          const errMsg =
            "Failed to start the FITS parsing worker. Your browser may not support Web Workers.";
          setErrorMessage(errMsg);
          logParseError("FITS", errMsg);
          logValidationErrorToSentry(errMsg, file, "fits_viewer");
          return;
        }
      } else if (fmtKey === "HEIC") {
        setStatus("parsing");
        setProgress(20);
        try {
          const heic2any = (await import("heic2any")).default;
          setProgress(50);
          let converted: any;
          try {
            converted = await heic2any({
              blob: file,
              toType: "image/jpeg",
              quality: 0.8,
              multiple: true,
            });
          } catch (mErr) {
            converted = await heic2any({
              blob: file,
              toType: "image/jpeg",
              quality: 0.8,
            });
          }
          setProgress(85);
          const blob = Array.isArray(converted) ? converted[0] : converted;
          const url = URL.createObjectURL(blob);
          setParsedData(url);
          setStatus("ready");
          setProgress(100);
          trackFileParseSuccess("HEIC", file.size);
        } catch (err: any) {
          setStatus("error");
          const errMsg = `Failed to convert HEIC/HEIF image. The file may be corrupt or unsupported.`;
          setErrorMessage(errMsg);
          logParseError("HEIC", errMsg);
          logValidationErrorToSentry(errMsg, file);
          return;
        }
      } else if (isRawViewerKey(fmtKey)) {
        // RAW family (CR2 / DNG): inspect metadata + extract the embedded
        // preview in a dedicated RAW worker. Full RAW rendering happens on
        // demand from the dashboard. File contents never leave the browser.
        const rawFormat = getRawFormat(fmtKey);
        setStatus("parsing");
        setProgress(10);
        try {
          // Reset any previous RAW state before starting a new file.
          setRawInspection(null);
          setRawPreview(null);
          setRawRender(null);
          setRawRendering(false);
          setRawRenderProgress(0);
          setRawRenderStage(undefined);
          setRawRenderError(null);
          rawInspectionRef.current = null;
          rawRenderingRef.current = false;
          rawRenderedRef.current = false;
          rawFileRef.current = file;

          workerRef.current = new Worker(
            new URL("../../workers/raw.worker.ts", import.meta.url),
          );

          workerRef.current.onmessage = (
            e: MessageEvent<RawWorkerResponse>,
          ) => {
            const msg = e.data;
            if (msg.type === "progress") {
              if (typeof msg.percent === "number") setProgress(msg.percent);
            } else if (msg.type === "metadata") {
              // Set the ref synchronously so later handlers always see the
              // inspection regardless of React re-render timing.
              rawInspectionRef.current = msg.result;
              setRawInspection(msg.result);
              setProgress(40);
              trackFileParseSuccess(fmtKey, file.size);
              // Serialize the pipeline: request the embedded preview only
              // AFTER inspection completes. The worker handles messages
              // concurrently, and the fast preview could otherwise overtake
              // the slower metadata pass. Fresh read — the inspect buffer
              // was transferred to the worker and is now detached.
              file
                .arrayBuffer()
                .then((previewBuffer) => {
                  const previewReq: RawWorkerRequest = {
                    type: "preview",
                    format: rawFormat,
                    buffer: previewBuffer,
                  };
                  workerRef.current?.postMessage(previewReq, [previewBuffer]);
                })
                .catch(() => {
                  // Preview is optional — assemble the dashboard without it.
                  const inspection = rawInspectionRef.current;
                  if (inspection) {
                    setParsedData({
                      inspection,
                      preview: null,
                      render: null,
                      rendering: false,
                      renderProgress: 0,
                      renderStage: undefined,
                      renderError: null,
                      onRequestRender: handleRawRender,
                    });
                    setStatus("ready");
                    setProgress(100);
                  }
                });
            } else if (msg.type === "preview") {
              setRawPreview(msg.result);
              setProgress(90);
              // Conceal the pixel buffer from React's dev prop logger —
              // for...in over a huge typed array throws RangeError in V8.
              const preview = concealPixelBuffer(msg.result);
              // Show the dashboard as soon as inspection + preview are ready.
              // Inspection is guaranteed to exist (the preview request is
              // only posted after the metadata message arrived).
              const inspection = rawInspectionRef.current;
              if (inspection) {
                setParsedData({
                  inspection,
                  preview,
                  render: null,
                  rendering: false,
                  renderProgress: 0,
                  renderStage: undefined,
                  renderError: null,
                  onRequestRender: handleRawRender,
                });
                setStatus("ready");
                setProgress(100);
              }
            } else if (msg.type === "error") {
              if (!rawInspectionRef.current) {
                // Inspection itself failed — surface a hard error.
                setStatus("error");
                const errMsg =
                  RAW_ERROR_MESSAGES[msg.errorCode] ??
                  `This file does not appear to be a valid ${rawFormat.toUpperCase()} image.`;
                setErrorMessage(errMsg);
                logParseError(fmtKey, errMsg);
                logValidationErrorToSentry(errMsg, file, `${rawFormat}_viewer`);
              } else {
                // Inspection succeeded but the embedded preview is
                // unavailable — still show the dashboard without a preview.
                setParsedData({
                  inspection: rawInspectionRef.current,
                  preview: null,
                  render: null,
                  rendering: false,
                  renderProgress: 0,
                  renderStage: undefined,
                  renderError: null,
                  onRequestRender: handleRawRender,
                });
                setStatus("ready");
                setProgress(100);
              }
            }
          };

          workerRef.current.onerror = () => {
            setStatus("error");
            const errMsg =
              "The RAW processing worker failed to start. Your browser may not support Web Workers.";
            setErrorMessage(errMsg);
            logParseError(fmtKey, errMsg);
            logValidationErrorToSentry(errMsg, file, `${rawFormat}_viewer`);
          };

          const buffer = await file.arrayBuffer();
          const req: RawWorkerRequest = {
            type: "inspect",
            format: rawFormat,
            buffer,
          };
          workerRef.current.postMessage(req, [buffer]);
          // The embedded preview is requested from the "metadata" handler
          // above, once inspection completes (serialized pipeline).
        } catch (err: any) {
          setStatus("error");
          const errMsg = "Failed to start the RAW processing worker.";
          setErrorMessage(errMsg);
          logParseError(fmtKey, errMsg);
          logValidationErrorToSentry(errMsg, file, `${rawFormat}_viewer`);
          return;
        }
      } else if (isPhotoshopViewerKey(fmtKey)) {
        // Photoshop family (PSD / PSB): parse the document structure and
        // extract the bounded composite preview in a dedicated Photoshop
        // worker. Layer pixels are decoded lazily on demand from the
        // dashboard. File contents never leave the browser.
        const psFormat = getPhotoshopFormat(fmtKey);
        setStatus("parsing");
        setProgress(10);
        try {
          // Reset any previous Photoshop state before starting a new file.
          setPhotoshopLayerPreview(null);
          setPhotoshopLayerPreviewLoading(false);
          setPhotoshopLayerPreviewError(null);
          photoshopFileRef.current = file;
          photoshopFormatRef.current = psFormat;
          photoshopLayerLoadingRef.current = false;

          workerRef.current = new Worker(
            new URL("../../workers/photoshop.worker.ts", import.meta.url),
          );

          workerRef.current.onmessage = (
            e: MessageEvent<PhotoshopWorkerResponse>,
          ) => {
            const msg = e.data;
            if (msg.type === "progress") {
              if (typeof msg.percent === "number") setProgress(msg.percent);
            } else if (msg.type === "ready") {
              const result: PhotoshopParseResult = msg.result;
              setParsedData({
                result,
                layerPreview: null,
                layerPreviewLoading: false,
                layerPreviewError: null,
                onRequestLayerPreview: handlePhotoshopLayerPreview,
              });
              setStatus("ready");
              setProgress(100);
              trackFileParseSuccess(fmtKey, file.size);
            } else if (msg.type === "error") {
              setStatus("error");
              const errMsg =
                PHOTOSHOP_ERROR_MESSAGES[msg.errorCode] ??
                `This file does not appear to be a valid ${psFormat.toUpperCase()} document.`;
              setErrorMessage(errMsg);
              logParseError(fmtKey, errMsg);
              logValidationErrorToSentry(errMsg, file, `${psFormat}_viewer`);
            }
          };

          workerRef.current.onerror = () => {
            setStatus("error");
            const errMsg =
              "The Photoshop processing worker failed to start. Your browser may not support Web Workers.";
            setErrorMessage(errMsg);
            logParseError(fmtKey, errMsg);
            logValidationErrorToSentry(errMsg, file, `${psFormat}_viewer`);
          };

          const buffer = await file.arrayBuffer();
          const req: PhotoshopWorkerRequest = {
            type: "parse",
            format: psFormat,
            buffer,
          };
          workerRef.current.postMessage(req, [buffer]);
        } catch (err: any) {
          setStatus("error");
          const errMsg = "Failed to start the Photoshop processing worker.";
          setErrorMessage(errMsg);
          logParseError(fmtKey, errMsg);
          logValidationErrorToSentry(errMsg, file, `${psFormat}_viewer`);
          return;
        }
      } else if (fmtKey === "SQLITE") {
        workerRef.current = new Worker(
          new URL("../../workers/sqlite.worker.ts", import.meta.url),
        );

        workerRef.current.onmessage = (e: MessageEvent) => {
          const {
            phase,
            status: wStatus,
            tables: loadedTables,
            reason,
            queryId,
          } = e.data;

          // Skip post-load database query/export/close events in this wrapper listener
          if (
            queryId !== undefined ||
            wStatus === "exported" ||
            wStatus === "closed"
          ) {
            return;
          }

          if (phase) {
            setStatus(phase as ParseStatus);
            return;
          }

          if (wStatus === "ok" && loadedTables !== undefined) {
            setParsedData(loadedTables);
            setStatus("ready");
            trackFileParseSuccess("sqlite", file.size);
          } else if (wStatus === "error") {
            setStatus("error");
            const errMsg =
              reason || "An error occurred while loading the SQLite database.";
            setErrorMessage(errMsg);
            logParseError("sqlite", errMsg);
          }
        };

        workerRef.current.onerror = (err) => {
          setStatus("error");
          const errMsg =
            "Worker failed to open the database. It may be encrypted, corrupted, or unsupported.";
          setErrorMessage(errMsg);
          logParseError("sqlite", errMsg);
        };

        const fileBuffer = await file.arrayBuffer();
        workerRef.current.postMessage({ type: "load", fileBuffer }, [
          fileBuffer,
        ]);
      } else if (fmtKey === "PARQUET") {
        workerRef.current = new Worker(
          new URL("../../workers/parquet.worker.ts", import.meta.url),
        );

        workerRef.current.onmessage = (e: MessageEvent) => {
          const {
            phase,
            status: wStatus,
            columns: loadedColumns,
            totalRows: loadedTotalRows,
            metadata: loadedMetadata,
            fileName: loadedFileName,
            reason,
            queryId,
            url: exportUrl,
          } = e.data;

          // Skip post-load query/export/close events in this wrapper listener
          if (
            queryId !== undefined ||
            wStatus === "exported" ||
            wStatus === "exported_ok" ||
            wStatus === "closed"
          ) {
            return;
          }

          if (phase) {
            setStatus(phase as ParseStatus);
            return;
          }

          if (wStatus === "ok" && loadedColumns !== undefined) {
            setParsedData({
              columns: loadedColumns,
              totalRows: loadedTotalRows,
              metadata: loadedMetadata,
              fileName: loadedFileName,
            });
            setStatus("ready");
            trackFileParseSuccess("parquet", file.size);
          } else if (wStatus === "error") {
            setStatus("error");
            const errMsg =
              reason || "An error occurred while loading the Parquet file.";
            setErrorMessage(errMsg);
            logParseError("parquet", errMsg);
          }
        };

        workerRef.current.onerror = (err) => {
          setStatus("error");
          const errMsg =
            "Worker failed to open the Parquet file. It may be encrypted, corrupted, or use an unsupported feature.";
          setErrorMessage(errMsg);
          logParseError("parquet", errMsg);
        };

        const fileBuffer = await file.arrayBuffer();
        workerRef.current.postMessage(
          { type: "load", fileBuffer, fileName: file.name },
          [fileBuffer],
        );
      } else {
        workerRef.current = new Worker(
          new URL("../../workers/fileParser.worker.ts", import.meta.url),
        );

        workerRef.current.onmessage = (e: MessageEvent) => {
          const {
            status: wStatus,
            phase,
            percent,
            data,
            reason,
            index,
          } = e.data;

          if (index !== undefined) return;

          if (phase === "reading") {
            setStatus("reading");
            setProgress(percent);
          } else if (phase === "parsing") {
            setStatus("parsing");
            setProgress(percent);
          } else if (wStatus === "ready") {
            setParsedData(data);
            setStatus("ready");
            trackFileParseSuccess(fmtKey, file.size);
          } else if (wStatus === "error") {
            setStatus("error");
            const errMsg =
              reason || "An error occurred while parsing the file content.";
            setErrorMessage(errMsg);
            logParseError(fmtKey, errMsg);
          }
        };

        workerRef.current.onerror = (err) => {
          setStatus("error");
          const errMsg =
            "Worker failed to parse file. The file may be corrupt or formatted incorrectly.";
          setErrorMessage(errMsg);
          logParseError(fmtKey, errMsg);
        };

        workerRef.current.postMessage({
          file,
          format: fmtKey,
        });
      }
    } catch (err: any) {
      setStatus("error");
      setErrorMessage(
        err.message || "Failed to start the worker parsing pipeline.",
      );
    }
  };

  const { pendingFile, setPendingFile } = useFileContext();

  useEffect(() => {
    if (pendingFile) {
      const fileToLoad = pendingFile;
      setPendingFile(null);
      handleFileSelect(fileToLoad, false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingFile]);

  const handleBack = () => {
    if (workerRef.current) {
      const fmtKey = currentKey.toUpperCase();
      if (
        fmtKey === "SQLITE" ||
        fmtKey === "PARQUET" ||
        fmtKey === "MDB" ||
        fmtKey === "CBR" ||
        fmtKey === "XPS" ||
        isRawViewerKey(fmtKey) ||
        isPhotoshopViewerKey(fmtKey)
      ) {
        try {
          workerRef.current.postMessage({ type: "close" });
        } catch (e) {
          // ignore
        }
      }
      workerRef.current.terminate();
      workerRef.current = null;
    }
    // Reset RAW-family state (worker teardown + memory cleanup).
    setRawInspection(null);
    setRawPreview(null);
    setRawRender(null);
    setRawRendering(false);
    setRawRenderProgress(0);
    setRawRenderStage(undefined);
    setRawRenderError(null);
    rawFileRef.current = null;
    rawInspectionRef.current = null;
    rawRenderingRef.current = false;
    rawRenderedRef.current = false;
    // Reset Photoshop-family state (worker teardown + memory cleanup).
    setPhotoshopLayerPreview(null);
    setPhotoshopLayerPreviewLoading(false);
    setPhotoshopLayerPreviewError(null);
    photoshopFileRef.current = null;
    photoshopLayerLoadingRef.current = false;
    setStatus("idle");
    setFileMeta(null);
    setParsedData(null);
    setErrorMessage(null);
    setFileObject(null);
    setProgress(0);
    setViewingSample(false);
    setPasteMode(false);
    setPasteText("");
  };

  const handleTrySample = async () => {
    if (!sampleFile) return;
    try {
      setStatus("reading");
      setProgress(20);
      const response = await fetch(sampleFile.url);
      if (!response.ok) {
        throw new Error(
          "Sample file is not available yet. Please choose your own file.",
        );
      }
      setProgress(60);
      const blob = await response.blob();
      setProgress(90);
      const file = new File([blob], sampleFile.filename, {
        type: sampleFile.mimeType || "application/octet-stream",
      });
      await handleFileSelect(file, true);
    } catch (err: any) {
      setStatus("error");
      setErrorMessage(
        "Sample file is not available yet. Please choose your own file.",
      );
    }
  };

  // Parse pasted JSONL/NDJSON text via the jsonl worker. The text is sent to
  // the worker only (never to a server) and cleared from state after parsing.
  const handleParsePaste = () => {
    const text = pasteText;
    if (!text || !text.trim()) {
      setStatus("error");
      setErrorMessage("Please paste some content first.");
      return;
    }

    setViewingSample(false);
    setFileMeta({ name: "pasted-data", size: new Blob([text]).size });
    setFileObject(null);
    setErrorMessage(null);

    if (workerRef.current) workerRef.current.terminate();

    setStatus("parsing");
    setProgress(20);

    const fmtKey = currentKey.toUpperCase();

    // GeoJSON paste: dispatch to the geo worker
    if (fmtKey === "GEOJSON") {
      setFileMeta({ name: "pasted-data.geojson", size: new Blob([text]).size });
      try {
        workerRef.current = new Worker(
          new URL("../../workers/geo.worker.ts", import.meta.url),
        );

        workerRef.current.onmessage = (e: MessageEvent) => {
          const {
            phase,
            percent,
            status: wStatus,
            data: wData,
            reason,
          } = e.data || {};
          if (
            phase === "parsing" ||
            phase === "validating" ||
            phase === "normalizing" ||
            phase === "finalizing"
          ) {
            setStatus("parsing");
            if (typeof percent === "number") setProgress(percent);
          } else if (wStatus === "ready" && wData) {
            setParsedData(wData);
            setStatus("ready");
            setProgress(100);
            trackFileParseSuccess("GEOJSON", new Blob([text]).size);
            setPasteText("");
            setPasteMode(false);
          } else if (wStatus === "error") {
            setStatus("error");
            setErrorMessage(
              reason ||
                "An error occurred while parsing the pasted GeoJSON data.",
            );
            logParseError("GEOJSON", reason || "parse error");
          }
        };

        workerRef.current.onerror = () => {
          setStatus("error");
          setErrorMessage(
            "Failed to parse the pasted data. The content may be too large for available browser memory.",
          );
          logParseError("GEOJSON", "worker error");
        };

        // Create a File from the pasted text for the geo worker
        const file = new File([text], "pasted-data.geojson", {
          type: "application/geo+json",
        });
        workerRef.current.postMessage({
          type: "parse",
          file,
          format: "geojson",
        });
      } catch (err: any) {
        setStatus("error");
        setErrorMessage(
          "Failed to start the parsing worker. Your browser may not support Web Workers.",
        );
        logParseError("GEOJSON", "worker unavailable");
      }
      return;
    }

    // JSONL / NDJSON paste: dispatch to the jsonl worker
    setFileMeta({ name: "pasted-data.jsonl", size: new Blob([text]).size });

    try {
      workerRef.current = new Worker(
        new URL("../../workers/jsonl.worker.ts", import.meta.url),
      );

      workerRef.current.onmessage = (e: MessageEvent) => {
        const { phase, percent, status: wStatus, data: wData, reason } = e.data;
        if (phase === "parsing") {
          setStatus("parsing");
          if (typeof percent === "number") setProgress(percent);
        } else if (wStatus === "ready") {
          setParsedData(wData);
          setStatus("ready");
          setProgress(100);
          trackFileParseSuccess("JSONL", new Blob([text]).size);
          // Clear pasted text from component state after successful parse
          setPasteText("");
          setPasteMode(false);
        } else if (wStatus === "error") {
          setStatus("error");
          setErrorMessage(
            reason || "An error occurred while parsing the pasted JSONL data.",
          );
          logParseError("JSONL", reason || "parse error");
        }
      };

      workerRef.current.onerror = () => {
        setStatus("error");
        setErrorMessage(
          "Failed to parse the pasted data. The content may be too large for available browser memory.",
        );
        logParseError("JSONL", "worker error");
      };

      workerRef.current.postMessage({ type: "parseText", text });
    } catch (err: any) {
      setStatus("error");
      setErrorMessage(
        "Failed to start the parsing worker. Your browser may not support Web Workers.",
      );
      logParseError("JSONL", "worker unavailable");
    }
  };

  const handleClearPaste = () => {
    setPasteText("");
  };

  const handleCtaClick = () => {
    const dropZoneEl = document.getElementById("file-viewer");
    if (dropZoneEl) {
      dropZoneEl.scrollIntoView({ behavior: "smooth" });
    } else {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
    setTimeout(() => {
      const fileInput = document.querySelector(
        'input[type="file"]',
      ) as HTMLInputElement;
      if (fileInput) {
        fileInput.click();
      }
    }, 500);
  };

  const handleScrollToSection = (
    e: React.MouseEvent<HTMLAnchorElement>,
    id: string,
  ) => {
    e.preventDefault();
    const element = document.getElementById(id);
    if (element) {
      const mainHeaderHeight = 64; // TopNavBar height
      const stickyNavbarHeight = window.innerWidth >= 768 ? 56 : 0; // Sticky sub-nav height
      const totalOffset = mainHeaderHeight + stickyNavbarHeight + 16; // Add extra padding (e.g. 16px) for aesthetics

      const elementPosition =
        element.getBoundingClientRect().top + window.scrollY;
      const offsetPosition = elementPosition - totalOffset;

      window.scrollTo({
        top: offsetPosition,
        behavior: "smooth",
      });

      window.history.pushState(null, "", `#${id}`);
    }
  };

  // Scroll animations not used in references

  const softwarePillMap: Record<string, string> = {
    "EML Viewer": "Opens without Outlook",
    "MSG Viewer": "Opens without Outlook",
    "MBOX Viewer": "Opens without Thunderbird",
    "VCF Viewer": "Opens without Contacts",
    "SQLite Viewer": "Opens without DB Browser",
    "CSV Viewer": "Opens without Excel",
    "HEIC Viewer": "HEIC support built in",
    "DBF Viewer": "Opens without dBASE",
    "IPYNB Viewer": "Opens without Jupyter",
    "HAR Viewer": "Opens without DevTools",
    "Parquet Viewer": "Opens without Pandas",
    "QBO Viewer": "Opens without QuickBooks",
    "OFX Viewer": "OFX 1.x and 2.x support",
    "QFX Viewer": "Opens without Quicken",
    "QIF Viewer": "Date and encoding controls",
    "MDB & ACCDB Viewer": "Opens without Microsoft Access",
    "CBR & CBZ Viewer": "Opens without comic reader",
    "XPS & OXPS Viewer": "Opens without XPS Viewer",
    "CR2 Viewer": "RAW decoding built in",
    "DNG Viewer": "RAW decoding built in",
    "PSD Viewer": "Opens without Photoshop",
    "PSB Viewer": "Opens without Photoshop",
    "FIT Viewer": "Garmin FIT parsing built in",
    "FITS Viewer": "Astronomy FITS parsing built in",
  };

  const finalTrustBadges = [
    "No signup",
    "Local processing",
    "Files stay local",
    softwarePillMap[viewerName] || "No install",
  ];

  /**
   * The upload widget: dropzone, paste/companion options, progress and
   * error states. Extracted so the chrome-less embed can render exactly
   * the same control without the surrounding marketing page.
   */
  const fileWidget = (
            <div id="file-viewer" className="w-full mt-4 md:mt-8 max-w-[840px]">
              <div className="glass-card rounded-xl p-md md:p-lg relative border border-outline-variant/40 bg-surface-container-low">
                {status === "idle" && (
                  <>
                    <DropZone
                      acceptText={dropZoneAcceptText}
                      subText={dropZoneSubText}
                      icon={dropZoneIcon}
                      acceptPattern={fileExtension}
                      onFileSelect={handleFileSelect}
                      sampleFile={sampleFile}
                      onTrySample={handleTrySample}
                    />

                    {enablePaste && (
                      <div className="mt-4 border-t border-outline-variant/30 pt-4">
                        {!pasteMode ? (
                          <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
                            <p className="text-xs text-on-surface-variant text-center sm:text-left">
                              Prefer to paste data? Load JSONL or NDJSON
                              directly from your clipboard.
                            </p>
                            <button
                              type="button"
                              onClick={() => setPasteMode(true)}
                              className="bg-transparent hover:bg-primary/10 text-primary border border-primary/30 font-bold px-4 py-2 rounded-lg text-sm active:scale-95 transition-all cursor-pointer whitespace-nowrap"
                            >
                              {pasteLabel}
                            </button>
                          </div>
                        ) : (
                          <div className="space-y-3">
                            <label className="block text-xs font-bold text-on-surface-variant uppercase tracking-wider font-label-mono">
                              {pasteLabel}
                            </label>
                            <textarea
                              value={pasteText}
                              onChange={(e) => setPasteText(e.target.value)}
                              placeholder={pastePlaceholder}
                              rows={8}
                              className="w-full bg-surface border border-outline-variant text-on-surface text-sm rounded-lg p-3 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all font-mono resize-y custom-scrollbar"
                              aria-label={pasteLabel}
                            />
                            <div className="flex flex-wrap items-center justify-end gap-2">
                              <button
                                type="button"
                                onClick={handleClearPaste}
                                className="bg-transparent hover:bg-surface-container-high/60 text-on-surface-variant border border-outline-variant font-semibold px-4 py-2 rounded-lg text-sm active:scale-95 transition-all cursor-pointer"
                              >
                                Clear
                              </button>
                              <button
                                type="button"
                                onClick={handleParsePaste}
                                className="bg-primary hover:brightness-110 text-on-primary font-bold px-5 py-2 rounded-lg text-sm active:scale-95 transition-all cursor-pointer border-0 shadow-[0_4px_12px_rgba(68,229,194,0.18)]"
                              >
                                Parse pasted data
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {enableCompanions && companionsRef && (
                      <CompanionFilesPicker companionsRef={companionsRef} />
                    )}
                  </>
                )}

                {(status === "detecting" ||
                  status === "reading" ||
                  status === "mounting" ||
                  status === "parsing") && (
                  <div className="flex flex-col items-center justify-center min-h-[280px] p-md">
                    <MdAutorenew className="text-primary text-5xl animate-spin mb-4 select-none" />
                    <h3 className="typo-headline-sm text-on-surface mb-2 capitalize select-none">
                      {status === "detecting"
                        ? "Checking file..."
                        : status === "reading"
                          ? "Reading file..."
                          : status === "mounting"
                            ? "Mounting database..."
                            : "Parsing contents..."}
                    </h3>
                    {(status === "reading" || status === "parsing") &&
                      progress > 0 && (
                        <>
                          <div className="w-full max-w-xs bg-surface-container-highest rounded-full h-2 mt-4 overflow-hidden">
                            <div
                              className="bg-primary h-full transition-all duration-200"
                              style={{ width: `${progress}%` }}
                            />
                          </div>
                          <span className="text-on-surface-variant text-xs font-mono mt-2 select-none">
                            {progress}%
                          </span>
                        </>
                      )}
                  </div>
                )}

                {status === "error" && (
                  <div className="flex flex-col items-center justify-center min-h-[280px] p-md border border-error/20 rounded-xl bg-error/5">
                    <MdError className="text-error text-5xl mb-4 select-none" />
                    <h3 className="typo-headline-sm text-on-surface mb-2 select-none">
                      Unable to open file
                    </h3>
                    <p className="text-on-surface-variant text-sm text-center max-w-md mb-6 leading-relaxed">
                      {errorMessage ||
                        "An unexpected error occurred while parsing the file."}
                    </p>
                    <button
                      onClick={handleBack}
                      className="bg-primary hover:brightness-110 text-on-primary font-bold px-6 py-2.5 rounded-lg active:scale-95 transition-all cursor-pointer border-0 shadow-[0_4px_12px_rgba(68,229,194,0.18)]"
                    >
                      Try another file
                    </button>
                  </div>
                )}

                <div className="mt-6 flex flex-wrap gap-2 justify-center select-none">
                  {formatsTags.map((tag, idx) => (
                    <span
                      key={idx}
                      className={`text-[11px] md:text-xs font-semibold px-3 py-1.5 md:px-4 md:py-2 rounded-full bg-surface-container-lowest [html.light_&]:bg-surface-container select-none uppercase ${
                        idx === 0 ? "text-primary" : "text-on-surface-variant"
                      }`}
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            </div>
  );

  if (embedded) {
    return (
      <EmbedFrame
        viewerName={viewerName}
        viewerSlug={registryItem?.slug ?? pathname}
        ready={status === "ready" && Boolean(fileMeta) && Boolean(parsedData)}
      >
        {status === "ready" && fileMeta && parsedData ? (
          renderDashboard ? (
            <ViewerErrorBoundary
              viewer={(currentKey || "UNKNOWN").toUpperCase() as ViewerKey}
              route={
                typeof window !== "undefined" ? window.location.pathname : ""
              }
              onReset={handleBack}
            >
              {renderDashboard({
                data: parsedData,
                filename: fileMeta.name,
                filesize: fileMeta.size,
                fileObject,
                onBack: handleBack,
                viewingSample,
                workerRef,
              })}
            </ViewerErrorBoundary>
          ) : null
        ) : (
          <div className="flex-1 overflow-y-auto p-4 md:p-6">
            <div className="max-w-[840px] mx-auto">{fileWidget}</div>
          </div>
        )}
      </EmbedFrame>
    );
  }

  if (status === "ready" && fileMeta && parsedData) {
    return (
      <div className="h-screen w-full flex flex-col overflow-hidden">
        <JsonLd schema={schemas} />
        <TopNavBar />
        {/* Records the view for signed-in users and backs the Save/Embed
            controls. The controls themselves render inside ViewerShell's
            top bar, next to Download; the floating fallback below only
            appears for the few dashboards that do not use ViewerShell. */}
        <ViewerSessionProvider
          filename={fileMeta.name}
          filesize={fileMeta.size}
          fileObject={fileObject}
          viewerId={registryItem?.id ?? currentKey}
          viewerSlug={registryItem?.slug ?? pathname}
          viewerName={viewerName}
          viewingSample={viewingSample}
        >
          {renderDashboard && (
            <ViewerErrorBoundary
              viewer={(currentKey || "UNKNOWN").toUpperCase() as ViewerKey}
              route={
                typeof window !== "undefined" ? window.location.pathname : ""
              }
              onReset={handleBack}
            >
              {renderDashboard({
                data: parsedData,
                filename: fileMeta.name,
                filesize: fileMeta.size,
                fileObject,
                onBack: handleBack,
                viewingSample,
                workerRef,
              })}
            </ViewerErrorBoundary>
          )}
          <ViewerActions variant="floating" />
        </ViewerSessionProvider>
      </div>
    );
  }

  // Idle, Reading, Parsing, and Error states render the Landing marketing layout
  return (
    <>
      <JsonLd schema={schemas} />
      <TopNavBar />

      <main className="flex-grow bg-background text-on-surface">
        {/* Breadcrumb List */}
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 pt-6">
          <div className="flex items-center justify-start w-full gap-2 text-xs md:text-sm text-on-surface-variant/80 select-none">
            <Link
              href="/"
              className="hover:text-primary transition-colors no-underline"
            >
              Home
            </Link>
            <MdChevronRight className="text-[14px] text-on-surface-variant/40 select-none" />
            <Link
              href={(categoryHub || resolveCategoryHub("", currentKey)).href}
              className="hover:text-primary transition-colors no-underline"
            >
              {(categoryHub || resolveCategoryHub("", currentKey)).name}
            </Link>
            <MdChevronRight className="text-[14px] text-on-surface-variant/40 select-none" />
            <span className="text-on-surface-variant font-medium">
              {viewerName}
            </span>
          </div>
        </div>

        {/* Hero Section */}
        <section className="py-6 md:py-12 bg-surface">
          <div className="max-w-[1120px] mx-auto px-3 md:px-8 flex flex-col items-center space-y-4 md:space-y-6">
            <div className="text-center space-y-2 md:space-y-4 max-w-3xl">
              <h1 className="font-sans text-[clamp(1.8rem,1.4rem+2.2vw,2.6rem)] lg:text-[42px] font-bold text-on-surface leading-tight tracking-tight">
                {heroTitle || `Free online ${viewerName}`}
              </h1>
              <p className="text-sm md:text-[15px] text-on-surface-variant max-w-2xl leading-relaxed mx-auto">
                {description}
              </p>
            </div>

            {/* Trust Badges */}
            <div className="grid grid-cols-2 md:flex md:flex-wrap justify-items-center justify-center items-center gap-2 md:gap-3 pt-0.5 md:pt-1 text-xs md:text-sm select-none w-full md:w-auto max-w-[340px] md:max-w-none">
              {finalTrustBadges.map((badge, idx) => {
                const text = badge.toLowerCase();
                let icon = (
                  <svg
                    className="w-3 h-3 md:w-3.5 md:h-3.5 text-primary flex-shrink-0"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                );

                if (
                  text.includes("uploaded") ||
                  text.includes("upload") ||
                  text.includes("device") ||
                  text.includes("private") ||
                  text.includes("secure") ||
                  text.includes("sandbox") ||
                  text.includes("confidential") ||
                  text.includes("stay")
                ) {
                  icon = (
                    <svg
                      className="w-3 h-3 md:w-3.5 md:h-3.5 text-primary flex-shrink-0"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                    </svg>
                  );
                } else if (
                  text.includes("signup") ||
                  text.includes("registration") ||
                  text.includes("register") ||
                  text.includes("sign up") ||
                  text.includes("no login") ||
                  text.includes("no registration")
                ) {
                  icon = (
                    <svg
                      className="w-3 h-3 md:w-3.5 md:h-3.5 text-primary flex-shrink-0"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
                    </svg>
                  );
                } else if (
                  text.includes("outlook") ||
                  text.includes("thunderbird") ||
                  text.includes("office") ||
                  text.includes("client") ||
                  text.includes("server") ||
                  text.includes("wasm") ||
                  text.includes("local") ||
                  text.includes("install") ||
                  text.includes("needed") ||
                  text.includes("excel") ||
                  text.includes("contacts") ||
                  text.includes("add-on") ||
                  text.includes("addon") ||
                  text.includes("db browser")
                ) {
                  icon = (
                    <svg
                      className="w-3 h-3 md:w-3.5 md:h-3.5 text-primary flex-shrink-0"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                      <polyline points="22,6 12,13 2,6" />
                    </svg>
                  );
                }

                return (
                  <div
                    key={idx}
                    className="inline-flex items-center justify-center gap-1 md:gap-1.5 text-[11px] md:text-[13px] font-medium text-on-surface bg-primary/10 border border-primary/20 px-2.5 md:px-3.5 py-1 md:py-1.5 rounded-full hover:bg-primary/20 hover:border-primary/40 transition-all whitespace-nowrap w-full md:w-auto"
                  >
                    {icon}
                    <span>{badge}</span>
                  </div>
                );
              })}
            </div>

            {/* Dropzone Widget */}
            {fileWidget}

            {!embedded && registryItem && (
              <div className="w-full max-w-[840px] flex justify-center mt-3">
                <EmbedViewerCta
                  viewerSlug={registryItem.slug}
                  viewerName={viewerName}
                />
              </div>
            )}
          </div>
        </section>

        {/* Sticky Pills Section */}
        {stickySections && stickySections.length > 0 && (
          <nav className="sticky top-[64px] z-30 bg-surface/95 backdrop-blur-md border-y border-outline-variant/30 hidden md:block select-none shadow-sm">
            <div className="max-w-[1120px] mx-auto px-8 py-3 flex justify-start lg:justify-center gap-2 overflow-x-auto no-scrollbar">
              {stickySections.map((sec) => (
                <a
                  key={sec.id}
                  href={`#${sec.id}`}
                  onClick={(e) => handleScrollToSection(e, sec.id)}
                  className="text-xs font-semibold px-4 py-2 rounded-full bg-surface-container hover:bg-primary/10 hover:text-primary transition-colors text-on-surface-variant no-underline shrink-0 cursor-pointer"
                >
                  {sec.label}
                </a>
              ))}
            </div>
          </nav>
        )}

        {/* How It Works Section */}
        {howItWorksSteps && howItWorksSteps.length > 0 && (
          <section
            id="how-to-open"
            className="py-[36px] md:py-12 bg-surface-container-low border-b border-outline-variant/10"
          >
            <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
              <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
                How to open a {fileFormatName} file online
              </h2>
              <p className="text-on-surface-variant text-sm md:text-base max-w-2xl leading-relaxed">
                No registration and no installation required. FileViewerHub
                processes supported {fileFormatName} files locally in your
                browser.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 md:gap-6">
                {howItWorksSteps.map((step) => (
                  <div
                    key={step.num}
                    className="relative py-8 px-6 bg-surface-container-lowest border border-outline-variant/30 rounded-2xl shadow-sm"
                  >
                    <span className="absolute top-6 right-6 text-[2.2rem] font-bold leading-none text-on-surface-variant/10 select-none pointer-events-none">
                      {step.num}
                    </span>
                    <span className="inline-grid place-items-center w-[52px] h-[52px] rounded-xl bg-primary/10 text-primary mb-4">
                      {step.icon}
                    </span>
                    <h3 className="text-lg md:text-[1.125rem] font-semibold tracking-tight text-on-surface leading-snug">
                      {step.title}
                    </h3>
                    <p className="mt-2 text-sm text-on-surface-variant leading-relaxed">
                      {step.body}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {preChildren}

        {children}

        {/* View a sample file */}
        {sampleFile && (
          <section
            id="view-sample"
            className="py-[36px] md:py-12 bg-surface border-b border-outline-variant/10"
          >
            <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
              <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
                View a sample {fileFormatName} file
              </h2>
              <SampleFileCard
                filename={sampleFile.filename}
                description={
                  fileFormatName.toLowerCase().includes("database") ||
                  fileFormatName.toLowerCase().includes("sqlite")
                    ? "Not sure what you'll see? Open our safe sample SQLite database file as an example to preview how the viewer displays database tables, headers, and rows."
                    : fileFormatName.toLowerCase().includes("contact") ||
                        fileFormatName.toLowerCase().includes("vcf")
                      ? "Not sure what you'll see? Open our safe sample VCF file as an example to preview how the contact card parser renders profiles, phone numbers, and addresses."
                      : fileFormatName.toLowerCase().includes("mbox") ||
                          fileFormatName.toLowerCase().includes("mailbox")
                        ? "Not sure what you'll see? Open our safe sample MBOX file as an example to preview how the viewer indexes, splits, and displays messages and attachments."
                        : fileFormatName.toLowerCase().includes("dng") ||
                            fileFormatName.toLowerCase().includes("cr2") ||
                            fileFormatName.toLowerCase().includes("raw")
                          ? `Not sure what you'll see? Open our safe sample ${fileFormatName} file as an example to preview how the viewer decodes the RAW photo, extracts the embedded preview, displays camera metadata, and renders the full sensor data.`
                          : fileFormatName.toLowerCase().includes("image") ||
                              fileFormatName.toLowerCase().includes("heic")
                            ? "Not sure what you'll see? Open our safe sample HEIC photo as an example to preview how the viewer decodes the image, displays its resolution and aspect ratio, and extracts EXIF metadata like camera model, timestamp, and GPS coordinates."
                            : fileFormatName.toLowerCase().includes("dbf")
                              ? "Not sure what you'll see? Open our safe sample DBF database file as an example to preview how the viewer displays field definitions, records, deleted entries and encoding controls."
                              : fileFormatName.toLowerCase().includes("jsonl")
                                ? "Not sure what you'll see? Open our safe sample JSONL file as an example to preview how the viewer parses line-delimited records, detects malformed lines, and flattens nested data."
                                : fileFormatName
                                      .toLowerCase()
                                      .includes("spreadsheet") ||
                                    fileFormatName.toLowerCase().includes("csv")
                                  ? "Not sure what you'll see? Open our safe sample CSV file as an example to preview how the viewer displays the data grid, parses columns with automatic delimiter detection, and supports instant search and filtering."
                                  : fileFormatName.toLowerCase().includes("msg")
                                    ? "Not sure what you'll see? Open our safe sample MSG email file as an example to preview how the viewer displays the email body, sender details, headers, and attachments."
                                    : fileFormatName
                                          .toLowerCase()
                                          .includes("gpx") ||
                                        fileFormatName
                                          .toLowerCase()
                                          .includes("kml") ||
                                        fileFormatName
                                          .toLowerCase()
                                          .includes("kmz") ||
                                        fileFormatName
                                          .toLowerCase()
                                          .includes("gps")
                                      ? `Not sure what you'll see? Open our safe sample ${fileFormatName} file as an example to preview how the viewer displays map tracks, routes, waypoints, and elevation data.`
                                      : fileFormatName
                                            .toLowerCase()
                                            .includes("cbr") ||
                                          fileFormatName
                                            .toLowerCase()
                                            .includes("cbz") ||
                                          fileFormatName
                                            .toLowerCase()
                                            .includes("comic")
                                        ? "Not sure what you'll see? Open our safe sample comic archive file as an example to preview how the reader displays pages, spreads, and controls."
                                        : fileFormatName
                                              .toLowerCase()
                                              .includes("xps") ||
                                            fileFormatName
                                              .toLowerCase()
                                              .includes("oxps")
                                          ? "Not sure what you'll see? Open our safe sample XPS document as an example to preview how the reader renders fixed-layout pages, vector graphics, and indexed text search."
                                          : "Not sure what you'll see? Open our safe sample file as an example to preview how the viewer displays its contents."
                }
                downloadUrl={sampleFile.url}
                onTrySample={handleTrySample}
              />
            </div>
          </section>
        )}

        <ViewerGuidesSection viewerId={currentKey} guides={guides} />

        <RelatedTools currentSlug={`${currentKey}-viewer`} />

        {/* FAQ Section */}
        {faqs && faqs.length > 0 && (
          <section
            id="faq"
            className="py-[36px] md:py-12 bg-surface border-b border-outline-variant/10"
          >
            <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
              <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
                Frequently asked questions
              </h2>
              <div className="space-y-4 w-full">
                {faqs.map((faq, index) => {
                  const isOpen = openIndex === index;
                  return (
                    <details
                      key={index}
                      open={isOpen}
                      className="glass-card rounded-xl border border-outline-variant/40 [html.light_&]:border-[#e6eaf0] p-5 md:p-6 group transition-all duration-300 bg-surface-container [html.light_&]:bg-white"
                    >
                      <summary
                        onClick={(e) => {
                          e.preventDefault();
                          setOpenIndex((prev) =>
                            prev === index ? null : index,
                          );
                        }}
                        className="flex justify-between items-center cursor-pointer font-sans text-base md:text-lg font-semibold select-none list-none [&::-webkit-details-marker]:hidden text-on-surface"
                      >
                        <h3 className="font-sans text-base md:text-lg font-semibold text-on-surface m-0 text-left flex-grow font-sans">
                          {faq.question.replace(/^###\s+/, "")}
                        </h3>
                        <MdExpandMore className="group-open:rotate-180 transition-transform duration-200 text-on-surface select-none text-xl" />
                      </summary>
                      <div className="mt-4 text-on-surface-variant font-body-md text-sm md:text-base leading-relaxed text-left">
                        {faq.answer}
                      </div>
                    </details>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {/* Bottom CTA Section */}
        <FinalCtaSection
          title="Ready to view your file?"
          subtitle={ctaText}
          buttonText={ctaButtonText || "Open Your First File"}
          onButtonClick={handleCtaClick}
        />
      </main>

      <Footer />
    </>
  );
}

/* ------------------------------------------------------------------ */
/*  Companion files picker (DBF)                                       */
/* ------------------------------------------------------------------ */

function CompanionFilesPicker({
  companionsRef,
}: {
  companionsRef: React.MutableRefObject<{
    dbt: File | null;
    fpt: File | null;
    cpg: File | null;
  }>;
}) {
  const dbtInputRef = useRef<HTMLInputElement>(null);
  const fptInputRef = useRef<HTMLInputElement>(null);
  const cpgInputRef = useRef<HTMLInputElement>(null);
  const [, force] = useState(0);
  const rerender = () => force((n) => n + 1);

  const handlePick = (
    key: "dbt" | "fpt" | "cpg",
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0] ?? null;
    companionsRef.current[key] = file;
    rerender();
    if (e.target) e.target.value = "";
  };

  const clear = (key: "dbt" | "fpt" | "cpg") => {
    companionsRef.current[key] = null;
    rerender();
  };

  const { dbt, fpt, cpg } = companionsRef.current;

  return (
    <div className="mt-4 border-t border-outline-variant/30 pt-4">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-3">
        <div>
          <p className="text-xs font-bold text-on-surface-variant uppercase tracking-wider font-label-mono">
            Optional companion files
          </p>
          <p className="text-[11px] text-on-surface-variant/80 mt-0.5">
            Add matching .dbt, .fpt or .cpg files when the database requires
            them.
          </p>
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <CompanionSlot
          label=".DBT memo"
          file={dbt}
          onPick={() => dbtInputRef.current?.click()}
          onClear={() => clear("dbt")}
        />
        <CompanionSlot
          label=".FPT memo"
          file={fpt}
          onPick={() => fptInputRef.current?.click()}
          onClear={() => clear("fpt")}
        />
        <CompanionSlot
          label=".CPG encoding"
          file={cpg}
          onPick={() => cpgInputRef.current?.click()}
          onClear={() => clear("cpg")}
        />
      </div>
      <input
        ref={dbtInputRef}
        type="file"
        accept=".dbt"
        onChange={(e) => handlePick("dbt", e)}
        className="hidden"
        aria-label="Choose DBT memo file"
      />
      <input
        ref={fptInputRef}
        type="file"
        accept=".fpt"
        onChange={(e) => handlePick("fpt", e)}
        className="hidden"
        aria-label="Choose FPT memo file"
      />
      <input
        ref={cpgInputRef}
        type="file"
        accept=".cpg"
        onChange={(e) => handlePick("cpg", e)}
        className="hidden"
        aria-label="Choose CPG encoding file"
      />
    </div>
  );
}

function CompanionSlot({
  label,
  file,
  onPick,
  onClear,
}: {
  label: string;
  file: File | null;
  onPick: () => void;
  onClear: () => void;
}) {
  return (
    <div className="flex items-center gap-2 bg-surface border border-outline-variant/40 rounded-lg px-3 py-2 min-w-0">
      <span className="text-[11px] font-mono font-semibold text-on-surface-variant shrink-0">
        {label}
      </span>
      {file ? (
        <>
          <span
            className="text-xs text-on-surface truncate flex-1 min-w-0"
            title={file.name}
          >
            {file.name}
          </span>
          <button
            type="button"
            onClick={onClear}
            className="text-on-surface-variant hover:text-error text-sm shrink-0 bg-transparent border-0 cursor-pointer"
            aria-label={`Remove ${label} file`}
          >
            <MdClose />
          </button>
        </>
      ) : (
        <button
          type="button"
          onClick={onPick}
          className="ml-auto text-xs font-semibold text-primary bg-transparent border border-primary/30 rounded-md px-2.5 py-1 hover:bg-primary/10 cursor-pointer shrink-0"
        >
          Add
        </button>
      )}
    </div>
  );
}
