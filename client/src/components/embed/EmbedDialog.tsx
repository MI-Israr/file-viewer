"use client";

import { useEffect, useMemo, useState } from "react";
import {
  MdClose,
  MdContentCopy,
  MdCheck,
  MdOpenInNew,
  MdLock,
  MdPublic,
  MdLink,
} from "react-icons/md";
import {
  DEFAULT_EMBED_HEIGHT,
  buildFileEmbedUrl,
  buildIframeSnippet,
  buildSharePageUrl,
  buildWidgetEmbedUrl,
} from "@/lib/embed/snippet";
import type { FileRecord, ShareVisibility } from "@/lib/account/types";

type Tab = "widget" | "file";

interface EmbedDialogProps {
  open: boolean;
  onClose: () => void;
  /** Viewer being embedded, for the blank-widget tab. */
  viewerSlug: string;
  viewerName: string;
  /** Present when a specific saved file can also be embedded. */
  record?: FileRecord | null;
  /** Enable sharing for the record; resolves to the updated record. */
  onUpdateShare?: (patch: {
    shareVisibility?: ShareVisibility;
    embedEnabled?: boolean;
    rotateToken?: boolean;
  }) => Promise<FileRecord | null>;
  /** Shown when the file has no uploaded copy to serve. */
  fileEmbedBlockedReason?: string | null;
}

function CopyButton({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <button
      type="button"
      onClick={copy}
      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-primary text-on-primary text-sm font-bold hover:brightness-110 active:scale-[0.98] transition-all cursor-pointer border-0 shrink-0"
    >
      {copied ? (
        <MdCheck className="text-base" />
      ) : (
        <MdContentCopy className="text-base" />
      )}
      {copied ? "Copied" : label}
    </button>
  );
}

export default function EmbedDialog({
  open,
  onClose,
  viewerSlug,
  viewerName,
  record = null,
  onUpdateShare,
  fileEmbedBlockedReason = null,
}: EmbedDialogProps) {
  const [tab, setTab] = useState<Tab>("widget");
  const [height, setHeight] = useState(DEFAULT_EMBED_HEIGHT);
  const [theme, setTheme] = useState<"auto" | "light" | "dark">("auto");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  const widgetUrl = useMemo(
    () => buildWidgetEmbedUrl(viewerSlug, { theme }),
    [viewerSlug, theme],
  );
  const widgetSnippet = useMemo(
    () =>
      buildIframeSnippet(widgetUrl, {
        height,
        title: viewerName + " - FileViewerHub",
      }),
    [widgetUrl, height, viewerName],
  );

  const fileUrl = record?.shareToken
    ? buildFileEmbedUrl(record.shareToken, { theme })
    : null;
  const fileSnippet = fileUrl
    ? buildIframeSnippet(fileUrl, {
        height,
        title: (record?.filename ?? "File") + " - FileViewerHub",
      })
    : null;

  if (!open) return null;

  const enableFileEmbed = async () => {
    if (!onUpdateShare) return;
    setBusy(true);
    setError(null);
    try {
      await onUpdateShare({ shareVisibility: "unlisted", embedEnabled: true });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not enable embedding.",
      );
    } finally {
      setBusy(false);
    }
  };

  const disableFileEmbed = async () => {
    if (!onUpdateShare) return;
    setBusy(true);
    setError(null);
    try {
      await onUpdateShare({ shareVisibility: "private", embedEnabled: false });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not disable embedding.",
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[5000] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Embed this viewer"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto custom-scrollbar bg-surface border border-outline-variant/40 rounded-2xl shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-outline-variant/30 sticky top-0 bg-surface z-10">
          <div>
            <h2 className="text-lg font-bold text-on-surface">Embed</h2>
            <p className="text-xs text-on-surface-variant mt-0.5">
              Put this viewer on your own site.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-on-surface-variant hover:bg-surface-container-high/60 transition-colors cursor-pointer border-0 bg-transparent"
          >
            <MdClose className="text-xl" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 px-5 pt-4">
          <button
            type="button"
            onClick={() => setTab("widget")}
            className={`px-3 py-2 text-sm font-semibold rounded-lg transition-colors cursor-pointer border-0 ${
              tab === "widget"
                ? "bg-primary/10 text-primary"
                : "bg-transparent text-on-surface-variant hover:bg-surface-container-high/60"
            }`}
          >
            Blank viewer
          </button>
          <button
            type="button"
            onClick={() => setTab("file")}
            className={`px-3 py-2 text-sm font-semibold rounded-lg transition-colors cursor-pointer border-0 ${
              tab === "file"
                ? "bg-primary/10 text-primary"
                : "bg-transparent text-on-surface-variant hover:bg-surface-container-high/60"
            }`}
          >
            This file
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* Shared appearance controls */}
          <div className="flex flex-wrap gap-4">
            <label className="flex items-center gap-2 text-sm text-on-surface">
              <span className="font-medium">Height</span>
              <input
                type="number"
                min={320}
                max={2000}
                step={20}
                value={height}
                onChange={(event) => setHeight(Number(event.target.value))}
                className="w-24 px-2 py-1.5 bg-surface-container border border-outline-variant rounded-lg text-sm text-on-surface focus:outline-none focus:border-primary"
              />
              <span className="text-on-surface-variant text-xs">px</span>
            </label>
            <label className="flex items-center gap-2 text-sm text-on-surface">
              <span className="font-medium">Theme</span>
              <select
                value={theme}
                onChange={(event) =>
                  setTheme(event.target.value as "auto" | "light" | "dark")
                }
                className="px-2 py-1.5 bg-surface-container border border-outline-variant rounded-lg text-sm text-on-surface focus:outline-none focus:border-primary cursor-pointer"
              >
                <option value="auto">Match visitor</option>
                <option value="light">Light</option>
                <option value="dark">Dark</option>
              </select>
            </label>
          </div>

          {tab === "widget" && (
            <div className="space-y-3">
              <p className="text-sm text-on-surface-variant leading-relaxed">
                Anyone on your page can drop their own file into this embedded{" "}
                {viewerName}. Their file is parsed in their own browser and is
                never uploaded &mdash; not to your site, and not to ours.
              </p>

              <div className="space-y-2">
                <div className="text-xs font-bold uppercase tracking-wider text-on-surface-variant">
                  Embed code
                </div>
                <pre className="p-3 bg-surface-container-low border border-outline-variant/40 rounded-xl text-xs text-on-surface font-mono overflow-x-auto whitespace-pre">
                  {widgetSnippet}
                </pre>
                <div className="flex flex-wrap gap-2">
                  <CopyButton value={widgetSnippet} label="Copy embed code" />
                  <a
                    href={widgetUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-outline-variant text-sm font-semibold text-on-surface hover:bg-surface-container-high/60 transition-colors no-underline"
                  >
                    <MdOpenInNew className="text-base" />
                    Preview
                  </a>
                </div>
              </div>
            </div>
          )}

          {tab === "file" && (
            <div className="space-y-3">
              {fileEmbedBlockedReason ? (
                <div className="p-4 rounded-xl bg-surface-container-low border border-outline-variant/40 text-sm text-on-surface-variant leading-relaxed">
                  {fileEmbedBlockedReason}
                </div>
              ) : !record ? (
                <div className="p-4 rounded-xl bg-surface-container-low border border-outline-variant/40 text-sm text-on-surface-variant">
                  Save this file to your account first, then you can embed it.
                </div>
              ) : !record.embedEnabled || !record.shareToken ? (
                <div className="space-y-3">
                  <div className="flex gap-3 p-4 rounded-xl bg-surface-container-low border border-outline-variant/40">
                    <MdLock className="text-xl text-on-surface-variant shrink-0 mt-0.5" />
                    <div className="text-sm text-on-surface-variant leading-relaxed">
                      <strong className="text-on-surface">
                        This file is private.
                      </strong>{" "}
                      Turning on embedding creates an unlisted link. Anyone who
                      has that link can view{" "}
                      <span className="font-mono text-xs">
                        {record.filename}
                      </span>{" "}
                      without signing in.
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={enableFileEmbed}
                    disabled={busy}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-primary text-on-primary text-sm font-bold hover:brightness-110 active:scale-[0.98] transition-all cursor-pointer border-0 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <MdPublic className="text-base" />
                    {busy ? "Enabling..." : "Enable embedding"}
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-sm text-on-surface-variant">
                    <MdLink className="text-base text-primary" />
                    Embedding is on. Anyone with the link can view this file.
                  </div>

                  <div className="space-y-2">
                    <div className="text-xs font-bold uppercase tracking-wider text-on-surface-variant">
                      Embed code
                    </div>
                    <pre className="p-3 bg-surface-container-low border border-outline-variant/40 rounded-xl text-xs text-on-surface font-mono overflow-x-auto whitespace-pre">
                      {fileSnippet}
                    </pre>
                    <div className="flex flex-wrap gap-2">
                      {fileSnippet && (
                        <CopyButton
                          value={fileSnippet}
                          label="Copy embed code"
                        />
                      )}
                      <CopyButton
                        value={buildSharePageUrl(record.shareToken)}
                        label="Copy share link"
                      />
                      {fileUrl && (
                        <a
                          href={fileUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-outline-variant text-sm font-semibold text-on-surface hover:bg-surface-container-high/60 transition-colors no-underline"
                        >
                          <MdOpenInNew className="text-base" />
                          Preview
                        </a>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={disableFileEmbed}
                    disabled={busy}
                    className="text-sm font-semibold text-error hover:underline bg-transparent border-0 cursor-pointer p-0 disabled:opacity-50"
                  >
                    {busy ? "Working..." : "Turn off embedding and make private"}
                  </button>
                </div>
              )}
            </div>
          )}

          {error && (
            <p className="text-sm text-error" role="alert">
              {error}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
