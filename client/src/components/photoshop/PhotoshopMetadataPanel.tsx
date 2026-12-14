"use client";

/**
 * Metadata panel for the shared Photoshop viewer family.
 * Displays only fields the parser reliably exposes — never invented data.
 */

import type {
  PhotoshopDocumentInfo,
  PhotoshopMetadata,
} from "@/lib/photoshop/photoshopTypes";
import { MdInfo, MdImage, MdLayers, MdStraighten } from "react-icons/md";

export interface PhotoshopMetadataPanelProps {
  document: PhotoshopDocumentInfo;
  metadata: PhotoshopMetadata;
  filename: string;
  filesize: number;
}

type MetadataRow = { label: string; value: string };

function MetadataTable({ rows }: { rows: MetadataRow[] }) {
  return (
    <div className="divide-y divide-outline-variant/20">
      {rows.map((row) => (
        <div
          key={row.label}
          className="flex items-start justify-between gap-3 px-4 py-2.5"
        >
          <span className="text-xs font-semibold text-on-surface-variant/80 shrink-0">
            {row.label}
          </span>
          <span className="text-xs font-mono text-on-surface text-right break-all min-w-0">
            {row.value}
          </span>
        </div>
      ))}
    </div>
  );
}

function MetadataCard({
  title,
  icon,
  rows,
}: {
  title: string;
  icon: React.ReactNode;
  rows: MetadataRow[];
}) {
  return (
    <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-xl overflow-hidden">
      <div className="flex items-center gap-2 px-4 py-3 border-b border-outline-variant/20 bg-surface-container-low/50">
        <span className="text-primary">{icon}</span>
        <h3 className="text-xs font-bold text-on-surface uppercase tracking-wider">
          {title}
        </h3>
      </div>
      <MetadataTable rows={rows} />
    </div>
  );
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024)
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

export default function PhotoshopMetadataPanel({
  document,
  metadata,
  filename,
  filesize,
}: PhotoshopMetadataPanelProps) {
  const formatLabel =
    document.format === "psb"
      ? "Photoshop Large Document (PSB)"
      : "Photoshop Document (PSD)";

  const fileInfoRows: MetadataRow[] = [
    { label: "Filename", value: filename },
    { label: "File size", value: formatFileSize(filesize) },
    { label: "Format", value: formatLabel },
  ];

  const documentRows: MetadataRow[] = [
    {
      label: "Dimensions",
      value: `${document.width}×${document.height}`,
    },
    { label: "Channels", value: String(document.channels) },
    { label: "Bit depth", value: `${document.bitDepth}-bit` },
    { label: "Color mode", value: document.colorMode },
    {
      label: "Composite preview",
      value: document.compositeAvailable ? "Available" : "Not available",
    },
  ];

  const layerRows: MetadataRow[] = [
    { label: "Total layers", value: String(document.layerCount) },
    ...(metadata.guides?.length
      ? [
          {
            label: "Guides",
            value: String(metadata.guides.length),
          },
        ]
      : []),
  ];

  const technicalRows: MetadataRow[] = [
    ...(metadata.horizontalResolution
      ? [
          {
            label: "Resolution",
            value: `${metadata.horizontalResolution} PPI`,
          },
        ]
      : []),
    ...(metadata.writerName
      ? [{ label: "Written by", value: metadata.writerName }]
      : []),
    ...(metadata.readerName && metadata.readerName !== metadata.writerName
      ? [{ label: "Reader", value: metadata.readerName }]
      : []),
    ...(metadata.creatorTool
      ? [{ label: "Creator tool", value: metadata.creatorTool }]
      : []),
    ...(metadata.thumbnailWidth && metadata.thumbnailHeight
      ? [
          {
            label: "Embedded thumbnail",
            value: `${metadata.thumbnailWidth}×${metadata.thumbnailHeight}`,
          },
        ]
      : []),
    ...(metadata.hasRealMergedData !== undefined
      ? [
          {
            label: "Merged data",
            value: metadata.hasRealMergedData ? "Real" : "Estimated",
          },
        ]
      : []),
  ];

  return (
    <div className="p-3 space-y-3 overflow-y-auto custom-scrollbar h-full">
      <MetadataCard
        title="File Information"
        icon={<MdInfo />}
        rows={fileInfoRows}
      />
      <MetadataCard title="Document" icon={<MdImage />} rows={documentRows} />
      <MetadataCard title="Layers" icon={<MdLayers />} rows={layerRows} />
      {technicalRows.length > 0 && (
        <MetadataCard
          title="Document Metadata"
          icon={<MdStraighten />}
          rows={technicalRows}
        />
      )}
    </div>
  );
}
