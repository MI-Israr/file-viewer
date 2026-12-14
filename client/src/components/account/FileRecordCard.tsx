"use client";

import { useState } from "react";
import {
  MdBookmark,
  MdBookmarkBorder,
  MdCode,
  MdDelete,
  MdDevices,
  MdCloudDone,
  MdLink,
  MdOpenInNew,
} from "react-icons/md";
import { VIEWER_ICONS, getViewerById } from "@/config/viewerRegistry";
import EmbedDialog from "@/components/embed/EmbedDialog";
import type { FileRecord } from "@/lib/account/types";
import { formatBytes, formatWhen } from "./AccountClient";

interface FileRecordCardProps {
  record: FileRecord;
  /** Whether this device holds a local copy of the bytes. */
  hasLocalCopy: boolean;
  busy: boolean;
  onOpen: () => void;
  onToggleSaved: () => void;
  onDelete: () => void;
  onUpdateShare: (
    patch: Parameters<
      NonNullable<React.ComponentProps<typeof EmbedDialog>["onUpdateShare"]>
    >[0],
  ) => Promise<FileRecord | null>;
}

function Badge({
  icon,
  label,
  tone = "neutral",
}: {
  icon: React.ReactNode;
  label: string;
  tone?: "neutral" | "accent";
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold ${
        tone === "accent"
          ? "bg-primary/10 text-primary"
          : "bg-surface-container-high text-on-surface-variant"
      }`}
    >
      {icon}
      {label}
    </span>
  );
}

export default function FileRecordCard({
  record,
  hasLocalCopy,
  busy,
  onOpen,
  onToggleSaved,
  onDelete,
  onUpdateShare,
}: FileRecordCardProps) {
  const [embedOpen, setEmbedOpen] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const viewer = getViewerById(record.viewerId);
  const icon = viewer ? VIEWER_ICONS[viewer.iconKey] : null;

  return (
    <li className="flex flex-wrap items-center gap-3 p-3 md:p-4 rounded-xl border border-outline-variant/30 bg-surface-container-low hover:border-outline-variant/60 transition-colors">
      {/* Icon */}
      <div className="w-10 h-10 shrink-0 rounded-lg bg-surface-container flex items-center justify-center text-primary text-xl">
        {icon ?? <span className="text-xs font-mono uppercase">
          {(record.extension || "?").slice(0, 4)}
        </span>}
      </div>

      {/* Identity */}
      <div className="min-w-0 flex-1">
        <p
          className="text-sm font-semibold text-on-surface truncate"
          title={record.filename}
        >
          {record.filename}
        </p>
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mt-1 text-xs text-on-surface-variant">
          <span>{viewer?.name ?? record.viewerId}</span>
          <span aria-hidden="true">&middot;</span>
          <span>{formatBytes(record.sizeBytes)}</span>
          <span aria-hidden="true">&middot;</span>
          <span>{formatWhen(record.viewedAt)}</span>
        </div>
        <div className="flex flex-wrap gap-1.5 mt-2">
          {hasLocalCopy && (
            <Badge
              icon={<MdDevices className="text-xs" />}
              label="On this device"
            />
          )}
          {record.storagePath && (
            <Badge
              icon={<MdCloudDone className="text-xs" />}
              label="In your account"
              tone="accent"
            />
          )}
          {record.embedEnabled && (
            <Badge
              icon={<MdLink className="text-xs" />}
              label={`Embedded${record.viewCount ? ` · ${record.viewCount} views` : ""}`}
              tone="accent"
            />
          )}
          {!hasLocalCopy && !record.storagePath && record.isSaved && (
            <Badge
              icon={<MdDevices className="text-xs" />}
              label="Saved on another device"
            />
          )}
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-1 ml-auto">
        <button
          type="button"
          onClick={onOpen}
          disabled={busy}
          title={
            hasLocalCopy || record.storagePath
              ? "Open this file"
              : "Open the viewer and pick this file again"
          }
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-primary text-on-primary text-sm font-bold hover:brightness-110 active:scale-[0.98] transition-all cursor-pointer border-0 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <MdOpenInNew className="text-base" />
          <span className="hidden sm:inline">{busy ? "Opening..." : "Open"}</span>
        </button>

        <button
          type="button"
          onClick={onToggleSaved}
          disabled={busy}
          aria-label={record.isSaved ? "Remove from saved" : "Save this file"}
          title={record.isSaved ? "Remove from saved" : "Save this file"}
          className="w-9 h-9 inline-flex items-center justify-center rounded-lg text-on-surface-variant hover:bg-surface-container-high/60 transition-colors cursor-pointer border-0 bg-transparent disabled:opacity-50"
        >
          {record.isSaved ? (
            <MdBookmark className="text-lg text-primary" />
          ) : (
            <MdBookmarkBorder className="text-lg" />
          )}
        </button>

        <button
          type="button"
          onClick={() => setEmbedOpen(true)}
          aria-label="Share or embed"
          title="Share or embed"
          className="w-9 h-9 inline-flex items-center justify-center rounded-lg text-on-surface-variant hover:bg-surface-container-high/60 transition-colors cursor-pointer border-0 bg-transparent"
        >
          <MdCode className="text-lg" />
        </button>

        {confirmingDelete ? (
          <span className="flex items-center gap-1">
            <button
              type="button"
              onClick={onDelete}
              disabled={busy}
              className="px-2.5 py-1.5 rounded-lg bg-error text-white text-xs font-bold cursor-pointer border-0 disabled:opacity-50"
            >
              {busy ? "Removing..." : "Confirm"}
            </button>
            <button
              type="button"
              onClick={() => setConfirmingDelete(false)}
              className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-on-surface-variant hover:bg-surface-container-high/60 cursor-pointer border-0 bg-transparent"
            >
              Cancel
            </button>
          </span>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmingDelete(true)}
            aria-label="Remove from history"
            title={
              record.storagePath
                ? "Remove — this also deletes the copy in your account"
                : "Remove from history"
            }
            className="w-9 h-9 inline-flex items-center justify-center rounded-lg text-on-surface-variant hover:bg-error-container hover:text-error transition-colors cursor-pointer border-0 bg-transparent"
          >
            <MdDelete className="text-lg" />
          </button>
        )}
      </div>

      <EmbedDialog
        open={embedOpen}
        onClose={() => setEmbedOpen(false)}
        viewerSlug={record.viewerSlug}
        viewerName={viewer?.name ?? "viewer"}
        record={record}
        onUpdateShare={onUpdateShare}
        fileEmbedBlockedReason={
          !record.storagePath
            ? "This file was kept on your device only, so there is nothing for us to serve to your visitors. Re-open it and save it again with “To my account” ticked to embed it."
            : null
        }
      />
    </li>
  );
}
