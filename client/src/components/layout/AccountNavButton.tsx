"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  MdPersonOutline,
  MdBookmark,
  MdHistory,
  MdLogout,
  MdSettings,
} from "react-icons/md";
import { useAuth } from "@/context/AuthContext";

/** Initial shown in the avatar bubble. */
function initialFor(email: string, name?: string | null): string {
  const source = (name || email || "?").trim();
  return source.charAt(0).toUpperCase();
}

/**
 * Nav entry for accounts: a Sign in link when signed out, an avatar menu
 * when signed in. Renders nothing when the deployment has no auth backend,
 * so the nav is unchanged on installs without Supabase.
 */
export default function AccountNavButton() {
  const { user, profile, loading, enabled, signOut } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, [open]);

  if (!enabled) return null;

  if (loading) {
    return <div className="w-9 h-9 rounded-full bg-surface-container animate-pulse" />;
  }

  if (!user) {
    return (
      <Link
        href={`/login?next=${encodeURIComponent(pathname)}`}
        className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 text-sm font-semibold text-on-surface hover:bg-surface-container-high/60 rounded-lg transition-colors no-underline"
      >
        <MdPersonOutline className="text-base" />
        Sign in
      </Link>
    );
  }

  const label = profile?.displayName || user.email || "Account";

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-label={`Account menu for ${label}`}
        className="w-9 h-9 inline-flex items-center justify-center rounded-full bg-primary-container text-on-primary-container text-sm font-bold cursor-pointer border-0 hover:brightness-110 transition-all"
      >
        {initialFor(user.email ?? "", profile?.displayName)}
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-2 w-56 bg-surface border border-outline-variant/40 rounded-xl shadow-xl py-1.5 z-[3100]">
          <div className="px-3 py-2 border-b border-outline-variant/30">
            <p className="text-xs font-semibold text-on-surface truncate">
              {profile?.displayName || "Signed in"}
            </p>
            <p className="text-xs text-on-surface-variant truncate">
              {user.email}
            </p>
          </div>

          <Link
            href="/account"
            onClick={() => setOpen(false)}
            className="flex items-center gap-2 px-3 py-2 text-sm text-on-surface hover:bg-surface-container-high/60 transition-colors no-underline"
          >
            <MdHistory className="text-base text-on-surface-variant" />
            Recent files
          </Link>
          <Link
            href="/account"
            onClick={() => setOpen(false)}
            className="flex items-center gap-2 px-3 py-2 text-sm text-on-surface hover:bg-surface-container-high/60 transition-colors no-underline"
          >
            <MdBookmark className="text-base text-on-surface-variant" />
            Saved files
          </Link>
          <Link
            href="/account"
            onClick={() => setOpen(false)}
            className="flex items-center gap-2 px-3 py-2 text-sm text-on-surface hover:bg-surface-container-high/60 transition-colors no-underline"
          >
            <MdSettings className="text-base text-on-surface-variant" />
            Settings
          </Link>

          <div className="h-px bg-outline-variant/30 my-1" />

          <button
            type="button"
            onClick={async () => {
              setOpen(false);
              await signOut();
              router.push("/");
              router.refresh();
            }}
            className="w-full flex items-center gap-2 px-3 py-2 text-sm text-on-surface hover:bg-surface-container-high/60 transition-colors cursor-pointer border-0 bg-transparent text-left"
          >
            <MdLogout className="text-base text-on-surface-variant" />
            Sign out
          </button>
        </div>
      )}
    </div>
  );
}
