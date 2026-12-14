"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  MdBookmarkAdded,
  MdBookmarkBorder,
  MdCloudUpload,
  MdCode,
  MdDevices,
  MdErrorOutline,
  MdKeyboardArrowDown,
} from "react-icons/md";
import { useViewerSession, type SaveTarget } from "@/context/ViewerSessionContext";

/**
 * Save + Embed controls for an open file.
 *
 * `toolbar` sits in the viewer's top bar next to Download, which is where
 * these belong — the earlier floating dock overlapped the support chat
 * bubble in the bottom-right corner.
 *
 * `floating` is the fallback for the few dashboards that do not use
 * ViewerShell (comic, XPS, notebook). It renders only when no toolbar has
 * registered, and sits bottom-left to stay clear of the chat widget.
 */
export default function ViewerActions({
  variant = "toolbar",
}: {
  variant?: "toolbar" | "floating";
}) {
  const session = useViewerSession();
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const isToolbar = variant === "toolbar";
  const registerToolbar = session?.registerToolbar;

  // Let the provider know a toolbar exists, so the fallback stands down.
  useEffect(() => {
    if (!isToolbar || !registerToolbar) return;
    return registerToolbar();
  }, [isToolbar, registerToolbar]);

  // The toolbar registers in an effect, which runs after paint. Without a
  // short grace period the fallback would flash on screen for one frame on
  // every viewer that does have a toolbar.
  const [fallbackReady, setFallbackReady] = useState(false);
  useEffect(() => {
    if (isToolbar) return;
    const timer = setTimeout(() => setFallbackReady(true), 400);
    return () => clearTimeout(timer);
  }, [isToolbar]);

  useEffect(() => {
    if (!menuOpen) return;
    const onClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, [menuOpen]);

  // No provider (embed surface), or the fallback is redundant.
  if (!session) return null;
  if (!isToolbar && (session.toolbarMounted || !fallbackReady)) return null;

  const {
    saveState,
    savedTo,
    message,
    canSave,
    signedOut,
    tooLargeToUpload,
    save,
    openEmbed,
  } = session;

  const runSave = (target: SaveTarget) => {
    setMenuOpen(false);
    void save(target);
  };

  const saving = saveState === "saving";
  const saved = saveState === "saved";

  const saveLabel = saving
    ? "Saving..."
    : saved
      ? savedTo === "account"
        ? "In account"
        : "Saved"
      : "Save";

  const wrapperClass = isToolbar
    ? "flex items-center gap-1.5"
    : "fixed bottom-4 left-4 z-[1500] flex flex-col items-start gap-2 max-w-[calc(100vw-2rem)] print:hidden";

  const controlsClass = isToolbar
    ? "flex items-center gap-1.5"
    : "flex items-center gap-1.5 p-1.5 bg-surface-bright/95 backdrop-blur-md border border-outline-variant/40 rounded-2xl shadow-xl";

  return (
    <div className={wrapperClass}>
      {/* Status message. In the toolbar it floats beneath so it cannot
          stretch the fixed-height header. */}
      {message && (
        <div
          role="status"
          className={
            isToolbar
              ? `absolute top-full right-2 mt-1.5 z-[60] flex items-start gap-1.5 max-w-xs px-3 py-2 rounded-xl border text-xs leading-relaxed shadow-lg ${
                  saveState === "error"
                    ? "bg-error-container border-error/30 text-on-surface"
                    : "bg-surface-container border-outline-variant/40 text-on-surface"
                }`
              : `flex items-start gap-1.5 max-w-xs px-3 py-2 rounded-xl border text-xs leading-relaxed shadow-lg ${
                  saveState === "error"
                    ? "bg-error-container border-error/30 text-on-surface"
                    : "bg-surface-container border-outline-variant/40 text-on-surface"
                }`
          }
        >
          {saveState === "error" && (
            <MdErrorOutline className="text-base shrink-0 mt-0.5 text-error" />
          )}
          <span>{message}</span>
        </div>
      )}

      <div className={controlsClass}>
        {signedOut ? (
          <Link
            href={`/login?next=${encodeURIComponent(pathname)}`}
            title="Sign in to save this file to your account"
            className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-sm font-semibold text-on-surface hover:bg-surface-container transition-colors no-underline"
          >
            <MdBookmarkBorder className="text-base" />
            <span className="hidden lg:inline">Sign in to save</span>
            <span className="lg:hidden sr-only">Sign in to save</span>
          </Link>
        ) : canSave ? (
          <div className="relative" ref={menuRef}>
            <div className="flex items-stretch">
              <button
                type="button"
                onClick={() => runSave("device")}
                disabled={saving || saved}
                title="Save this file in this browser"
                className="inline-flex items-center gap-1.5 pl-2.5 pr-2 py-2 rounded-l-lg text-sm font-bold bg-primary text-on-primary hover:brightness-110 active:scale-[0.98] transition-all cursor-pointer border-0 disabled:opacity-60 disabled:cursor-default"
              >
                {saved ? (
                  <MdBookmarkAdded className="text-base" />
                ) : (
                  <MdBookmarkBorder className="text-base" />
                )}
                <span className="hidden sm:inline">{saveLabel}</span>
              </button>
              <button
                type="button"
                onClick={() => setMenuOpen((open) => !open)}
                aria-expanded={menuOpen}
                aria-label="Saving options"
                className="inline-flex items-center px-1 rounded-r-lg bg-primary text-on-primary hover:brightness-110 transition-all cursor-pointer border-0 border-l border-on-primary/20"
              >
                <MdKeyboardArrowDown
                  className={`text-lg transition-transform duration-200 ${menuOpen ? "rotate-180" : ""}`}
                />
              </button>
            </div>

            {menuOpen && (
              <div
                className={`absolute ${isToolbar ? "right-0 top-full mt-1.5" : "left-0 bottom-full mb-1.5"} z-[60] w-64 bg-surface border border-outline-variant/40 rounded-xl shadow-xl py-1.5`}
              >
                <button
                  type="button"
                  onClick={() => runSave("device")}
                  className="w-full text-left flex items-start gap-2 px-3 py-2 hover:bg-surface-container-high/60 transition-colors border-0 bg-transparent cursor-pointer"
                >
                  <MdDevices className="text-base text-on-surface-variant shrink-0 mt-0.5" />
                  <span>
                    <span className="block text-sm font-semibold text-on-surface">
                      Save on this device
                    </span>
                    <span className="block text-xs text-on-surface-variant leading-snug">
                      Stays in this browser. Nothing is uploaded.
                    </span>
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => runSave("account")}
                  disabled={tooLargeToUpload}
                  className="w-full text-left flex items-start gap-2 px-3 py-2 hover:bg-surface-container-high/60 transition-colors border-0 bg-transparent cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <MdCloudUpload className="text-base text-on-surface-variant shrink-0 mt-0.5" />
                  <span>
                    <span className="block text-sm font-semibold text-on-surface">
                      Save to my account
                    </span>
                    <span className="block text-xs text-on-surface-variant leading-snug">
                      {tooLargeToUpload
                        ? "This file is too large to upload."
                        : "Uploads a copy so you can open it anywhere, or embed it."}
                    </span>
                  </span>
                </button>
              </div>
            )}
          </div>
        ) : null}

        <button
          type="button"
          onClick={openEmbed}
          title="Embed this viewer on your site"
          className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-sm font-semibold text-on-surface hover:bg-surface-container transition-colors cursor-pointer border-0 bg-transparent"
        >
          <MdCode className="text-base" />
          <span className="hidden lg:inline">Embed</span>
        </button>
      </div>
    </div>
  );
}
