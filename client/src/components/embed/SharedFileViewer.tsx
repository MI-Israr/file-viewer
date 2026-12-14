"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  MdLock,
  MdErrorOutline,
  MdRefresh,
  MdOpenInNew,
} from "react-icons/md";
import { useFileContext } from "@/context/FileContext";
import EmbedViewerHost from "@/components/embed/EmbedViewerHost";
import type { ViewerRegistryItem } from "@/config/viewerRegistryData";

interface SharedFileViewerProps {
  token: string;
  viewer: ViewerRegistryItem;
  filename: string;
  mimeType: string | null;
  /** Signed URL, when the share is not password protected. */
  initialUrl: string | null;
  /** True when rendering inside an iframe embed. */
  forEmbed: boolean;
}

type Phase = "password" | "loading" | "ready" | "error";

function formatBytes(bytes: number): string {
  if (!bytes) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const index = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    units.length - 1,
  );
  return `${parseFloat((bytes / Math.pow(1024, index)).toFixed(1))} ${units[index]}`;
}

/**
 * Loads a shared file and hands it to its viewer.
 *
 * The bytes are fetched from a short-lived signed URL and pushed through
 * FileContext, which is the same path a locally chosen file takes — so the
 * viewer itself needs no notion of sharing.
 */
export default function SharedFileViewer({
  token,
  viewer,
  filename,
  mimeType,
  initialUrl,
  forEmbed,
}: SharedFileViewerProps) {
  const { setPendingFile } = useFileContext();
  const [phase, setPhase] = useState<Phase>(
    initialUrl ? "loading" : "password",
  );
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  // Downloaded bytes and total, so a large file reads as progress rather
  // than a spinner that looks stuck.
  const [progress, setProgress] = useState<{ loaded: number; total: number }>({
    loaded: 0,
    total: 0,
  });
  const loadedRef = useRef(false);
  const lastUrlRef = useRef<string | null>(initialUrl);

  const loadFrom = useCallback(
    async (url: string) => {
      lastUrlRef.current = url;
      setPhase("loading");
      setError(null);
      setProgress({ loaded: 0, total: 0 });

      // Abort if the transfer makes no progress for this long. Without it a
      // stalled connection leaves the spinner up forever with no clue why —
      // which is exactly what a blocked third-party request looks like.
      const STALL_MS = 30000;
      const controller = new AbortController();
      let stallTimer = setTimeout(() => controller.abort(), STALL_MS);
      const resetStallTimer = () => {
        clearTimeout(stallTimer);
        stallTimer = setTimeout(() => controller.abort(), STALL_MS);
      };

      try {
        const response = await fetch(url, { signal: controller.signal });
        if (!response.ok) {
          throw new Error(
            `The file could not be downloaded (HTTP ${response.status}). The link may have expired.`,
          );
        }

        const total = Number(response.headers.get("content-length")) || 0;
        let blob: Blob;

        if (response.body) {
          // Stream so progress can be reported and stalls detected.
          const reader = response.body.getReader();
          const chunks: BlobPart[] = [];
          let loaded = 0;
          for (;;) {
            const { done, value } = await reader.read();
            if (done) break;
            if (value) {
              chunks.push(value as BlobPart);
              loaded += value.byteLength;
              setProgress({ loaded, total });
              resetStallTimer();
            }
          }
          blob = new Blob(chunks);
        } else {
          blob = await response.blob();
        }

        clearTimeout(stallTimer);
        setPendingFile(
          new File([blob], filename, {
            type: mimeType || blob.type || "application/octet-stream",
          }),
        );
        setPhase("ready");
      } catch (err) {
        clearTimeout(stallTimer);
        const aborted =
          err instanceof DOMException && err.name === "AbortError";
        setPhase("error");
        setError(
          aborted
            ? "The download stalled and was cancelled. Your browser may be blocking this request inside an embedded frame — try opening the file in a new tab."
            : err instanceof Error
              ? err.message
              : "The file could not be loaded.",
        );
      }
    },
    [filename, mimeType, setPendingFile],
  );

  useEffect(() => {
    if (!initialUrl || loadedRef.current) return;
    loadedRef.current = true;
    void loadFrom(initialUrl);
  }, [initialUrl, loadFrom]);

  const submitPassword = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    try {
      const response = await fetch(`/api/files/shared/${token}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password, forEmbed }),
      });
      if (!response.ok) {
        const body = await response.json().catch(() => ({}));
        setError(
          body.error === "wrong-password"
            ? "That password is not right."
            : "This file is not available.",
        );
        return;
      }
      const body = await response.json();
      await loadFrom(body.url);
    } catch {
      setError("Could not reach the server. Try again.");
    }
  };

  if (phase === "ready") {
    return <EmbedViewerHost viewer={viewer} />;
  }

  return (
    <div className="h-screen w-full flex items-center justify-center p-6 bg-background text-on-surface">
      <div className="w-full max-w-sm text-center space-y-4">
        {phase === "loading" ? (
          <>
            <div className="mx-auto animate-spin rounded-full h-9 w-9 border-4 border-primary border-t-transparent" />
            <p className="text-sm text-on-surface-variant">
              Opening{" "}
              <span className="font-semibold text-on-surface">{filename}</span>
              ...
            </p>
            {progress.loaded > 0 && (
              <>
                {progress.total > 0 && (
                  <div className="h-1.5 w-full rounded-full bg-surface-container-high overflow-hidden">
                    <div
                      className="h-full rounded-full bg-primary transition-all"
                      style={{
                        width: `${Math.min(100, Math.round((progress.loaded / progress.total) * 100))}%`,
                      }}
                    />
                  </div>
                )}
                <p className="text-xs text-on-surface-variant font-mono">
                  {formatBytes(progress.loaded)}
                  {progress.total > 0 ? ` of ${formatBytes(progress.total)}` : " downloaded"}
                </p>
              </>
            )}
          </>
        ) : phase === "error" ? (
          <>
            <MdErrorOutline className="mx-auto text-3xl text-error" />
            <p className="text-sm text-on-surface-variant leading-relaxed">
              {error}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  const url = lastUrlRef.current;
                  if (url) void loadFrom(url);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-primary text-on-primary text-sm font-bold hover:brightness-110 transition-all cursor-pointer border-0"
              >
                <MdRefresh className="text-base" />
                Try again
              </button>
              {forEmbed && (
                <a
                  href={`/s/${token}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-outline-variant text-sm font-semibold text-on-surface hover:bg-surface-container-high/60 transition-colors no-underline"
                >
                  <MdOpenInNew className="text-base" />
                  Open in a new tab
                </a>
              )}
            </div>
          </>
        ) : (
          <form onSubmit={submitPassword} className="space-y-3">
            <MdLock className="mx-auto text-3xl text-on-surface-variant" />
            <div>
              <p className="text-sm font-semibold text-on-surface">
                This file is password protected
              </p>
              <p className="text-xs text-on-surface-variant mt-1 truncate">
                {filename}
              </p>
            </div>
            <input
              type="password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Password"
              autoComplete="off"
              className="w-full px-3 py-2 bg-surface-container border border-outline-variant rounded-xl text-sm text-on-surface focus:outline-none focus:border-primary"
            />
            {error && (
              <p className="text-xs text-error" role="alert">
                {error}
              </p>
            )}
            <button
              type="submit"
              className="w-full px-4 py-2.5 rounded-xl bg-primary text-on-primary text-sm font-bold hover:brightness-110 active:scale-[0.98] transition-all cursor-pointer border-0"
            >
              Open file
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
