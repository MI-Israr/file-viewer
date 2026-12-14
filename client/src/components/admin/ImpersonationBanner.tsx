"use client";

import { useEffect, useState } from "react";
import { MdWarningAmber, MdLogout } from "react-icons/md";

/**
 * The banner shown while an admin is signed in as somebody else.
 *
 * Deliberately loud, fixed to the top of every page, and not dismissible.
 * The failure mode this prevents is the whole reason it exists: an admin
 * forgetting they are impersonating, then saving a file, deleting something,
 * or replying to support as that person. An impersonated session that looks
 * identical to a real one is how that happens.
 *
 * It reads a non-httpOnly cookie set by /auth/impersonate. That cookie
 * carries no authority — it is a label, not a credential — so making it
 * readable costs nothing. Deleting it hides the warning but changes no
 * permission, and the session underneath is still an ordinary user session.
 */

const COOKIE = "fvh_impersonating";

function readCookie(): string | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${COOKIE}=`));
  if (!match) return null;
  try {
    return decodeURIComponent(match.slice(COOKIE.length + 1)) || null;
  } catch {
    return null;
  }
}

export default function ImpersonationBanner() {
  const [who, setWho] = useState<string | null>(null);

  useEffect(() => {
    setWho(readCookie());
  }, []);

  if (!who) return null;

  return (
    <div
      role="alert"
      className="sticky top-0 z-[5000] w-full bg-error text-white print:hidden"
    >
      <div className="max-w-7xl mx-auto px-4 py-2 flex flex-wrap items-center gap-x-3 gap-y-1">
        <MdWarningAmber className="text-lg shrink-0" />
        <p className="text-sm font-bold min-w-0">
          You are signed in as{" "}
          <span className="font-mono break-all">{who}</span>. Anything you do
          here is done as them.
        </p>
        <form
          method="POST"
          action="/auth/end-impersonation"
          className="ml-auto shrink-0"
        >
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white text-xs font-bold transition-colors cursor-pointer border-0"
          >
            <MdLogout className="text-sm" />
            End session
          </button>
        </form>
      </div>
    </div>
  );
}
