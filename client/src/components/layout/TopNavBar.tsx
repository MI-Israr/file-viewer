"use client";

import { useState, useRef, useEffect, useMemo } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useFileContext } from "@/context/FileContext";
import FileViewerLogo from "../shared/FileViewerLogo";
import ThemeToggle from "../shared/ThemeToggle";
import ViewerMegaMenu from "./ViewerMegaMenu";
import MobileDrawerMenu from "./MobileDrawerMenu";
import AccountNavButton from "./AccountNavButton";
import {
  getViewerByHref,
  getGlobalRoutingExtensions,
  resolveGlobalViewerForFile,
  VIEWER_ICONS,
} from "@/config/viewerRegistry";
import { reportUnsupportedFormat } from "@/lib/support/reportFormat";
import { trackAppEvent } from "@/lib/analytics/events";

function useDropdown() {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLLIElement>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const enter = () => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    setOpen(true);
  };

  const leave = () => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => {
      setOpen(false);
    }, 200);
  };

  return { open, setOpen, enter, leave, containerRef };
}

export default function TopNavBar() {
  const pathname = usePathname();
  const router = useRouter();
  const { setPendingFile } = useFileContext();

  const viewersDD = useDropdown();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const viewersBtnRef = useRef<HTMLButtonElement>(null);

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const currentConfig = useMemo(() => {
    if (!mounted) {
      return { text: "Open File", accept: getGlobalRoutingExtensions().join(",") };
    }

    const currentViewer = getViewerByHref(pathname);
    if (currentViewer) {
      let label = currentViewer.name
        .replace(" & ACCDB Viewer", "")
        .replace(" & CBZ Viewer", "")
        .replace(" & OXPS Viewer", "")
        .replace(" Viewer", "")
        .trim();

      if (currentViewer.id === "sqlite") label = "Database";
      if (currentViewer.id === "csv") label = "Spreadsheet";
      if (currentViewer.id === "ipynb") label = "Notebook";
      if (currentViewer.id === "mdb") label = "Access DB";
      if (currentViewer.id === "cbr") label = "Comic Archive";
      if (currentViewer.id === "xps") label = "XPS / OXPS";

      const acceptList = [
        ...currentViewer.routingExtensions,
        ...(currentViewer.mimeTypes || []),
      ].join(",");

      return {
        text: `Open ${label}`,
        accept: acceptList,
      };
    }

    return {
      text: "Open File",
      accept: getGlobalRoutingExtensions().join(","),
    };
  }, [pathname, mounted]);

  const handleTriggerUpload = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const matchedViewer = await resolveGlobalViewerForFile(file);

    if (matchedViewer) {
      trackAppEvent({
        name: "viewer_click",
        viewerId: matchedViewer.id,
        source: "nav",
      });
      setPendingFile(file);
      if (pathname !== matchedViewer.slug) {
        router.push(matchedViewer.slug);
      }
    } else {
      // Record what they wanted before telling them we cannot open it: this
      // is the clearest signal available for which viewer to build next.
      reportUnsupportedFormat(file, "nav");
      const allowed = getGlobalRoutingExtensions().join(", ");
      alert(`Unsupported file format. Please open a supported file: ${allowed}`);
    }

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  return (
    <header className="sticky top-0 w-full z-3000 bg-surface/86 backdrop-blur-md backdrop-saturate-[1.8] border-b border-outline-variant/30 shadow-sm transition-all duration-200">
      <nav className="max-w-7xl mx-auto px-margin-mobile md:px-margin-desktop flex items-center h-16 gap-6">
        {/* ─── Brand ─── */}
        <Link href="/" className="flex-none select-none no-underline">
          <FileViewerLogo />
        </Link>

        {/* ─── Desktop nav ─── */}
        <ul className="hidden md:flex items-center gap-1 ml-auto list-none">
          {/* Viewers dropdown */}
          <li
            className="relative"
            onMouseEnter={viewersDD.enter}
            onMouseLeave={viewersDD.leave}
          >
            <button
              ref={viewersBtnRef}
              onClick={() => viewersDD.setOpen((v) => !v)}
              aria-expanded={viewersDD.open}
              className="inline-flex items-center gap-1 px-3 py-2 text-sm font-semibold text-on-surface bg-transparent border-0 rounded-lg cursor-pointer transition-colors duration-150 hover:bg-surface-container-high/60"
            >
              Viewers
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className={`text-on-surface-variant transition-transform duration-200 ${viewersDD.open ? "rotate-180" : ""}`}
              >
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </button>
          </li>

          {/* Categories */}
          <li>
            <Link
              href="/categories"
              className="px-3 py-2 text-sm font-semibold text-on-surface hover:text-primary transition-colors no-underline block rounded-lg hover:bg-surface-container-high/60"
            >
              Categories
            </Link>
          </li>

          {/* Blog */}
          <li>
            <Link
              href="/blog"
              className="px-3 py-2 text-sm font-semibold text-on-surface hover:text-primary transition-colors no-underline block rounded-lg hover:bg-surface-container-high/60"
            >
              Blog
            </Link>
          </li>

          {/* About */}
          <li>
            <Link
              href="/about"
              className="px-3 py-2 text-sm font-semibold text-on-surface hover:text-primary transition-colors no-underline block rounded-lg hover:bg-surface-container-high/60"
            >
              About
            </Link>
          </li>

          {/* Contact */}
          <li>
            <Link
              href="/contact"
              className="px-3 py-2 text-sm font-semibold text-on-surface hover:text-primary transition-colors no-underline block rounded-lg hover:bg-surface-container-high/60"
            >
              Contact
            </Link>
          </li>
        </ul>

        {/* ─── Actions ─── */}
        <div className="flex items-center gap-2 ml-auto md:ml-0">
          {/* Account: sign-in link or avatar menu */}
          <AccountNavButton />

          {/* Theme toggle */}
          <ThemeToggle />

          {/* Hidden file input */}
          <input
            ref={fileInputRef}
            type="file"
            className="hidden"
            accept={currentConfig.accept}
            onChange={handleFileChange}
          />

          {/* Dynamic Open Button */}
          <button
            onClick={handleTriggerUpload}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 md:px-4 md:py-2 text-xs md:text-sm font-bold text-on-primary bg-primary rounded-xl cursor-pointer transition-all duration-150 hover:bg-primary/90 active:scale-95 shadow-xs whitespace-nowrap"
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="flex-none"
            >
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="17 8 12 3 7 8" />
              <line x1="12" y1="3" x2="12" y2="15" />
            </svg>
            <span>{currentConfig.text}</span>
          </button>

          {/* Mobile hamburger button */}
          <button
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            className="md:hidden inline-flex items-center justify-center w-9 h-9 text-on-surface-variant bg-transparent border border-outline-variant/50 rounded-lg cursor-pointer transition-colors duration-150 hover:bg-surface-container-high/60 hover:text-on-surface"
          >
            {mobileMenuOpen ? (
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            ) : (
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <line x1="3" y1="12" x2="21" y2="12" />
                <line x1="3" y1="6" x2="21" y2="6" />
                <line x1="3" y1="18" x2="21" y2="18" />
              </svg>
            )}
          </button>
        </div>
      </nav>

      {/* ─── Mega Menu Portal for Desktop ─── */}
      <ViewerMegaMenu
        open={viewersDD.open}
        onClose={() => viewersDD.setOpen(false)}
        triggerRef={viewersBtnRef}
        onMouseEnter={viewersDD.enter}
        onMouseLeave={viewersDD.leave}
      />

      {/* ─── Mobile Drawer Menu ─── */}
      <MobileDrawerMenu
        isOpen={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
      />
    </header>
  );
}
