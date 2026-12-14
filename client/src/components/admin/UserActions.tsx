"use client";

import { useState } from "react";
import {
  MdBlock,
  MdRestore,
  MdDelete,
  MdAdminPanelSettings,
  MdPersonSearch,
  MdClose,
  MdWarningAmber,
} from "react-icons/md";

/**
 * Suspend, restore, promote, delete, impersonate.
 *
 * Every destructive or privileged action goes through a confirmation that
 * requires typing the account's email. That is not security — the caller is
 * already an admin — it is protection against the realistic failure, which
 * is acting on the wrong row in a table of similar-looking accounts.
 */

export interface AdminUserRow {
  id: string;
  email: string | null;
  role: string;
  suspended: boolean;
  filesUploaded: number;
  storageBytes: number;
}

type Action = "suspend" | "restore" | "delete" | "promote" | "demote" | "impersonate";

const DESTRUCTIVE: Action[] = ["delete", "impersonate"];

function describe(action: Action, email: string): {
  title: string;
  body: string;
  confirmLabel: string;
} {
  switch (action) {
    case "suspend":
      return {
        title: "Suspend this account?",
        body: `${email} will be signed out everywhere immediately and will not be able to sign in again until you restore them. Their files and history are untouched.`,
        confirmLabel: "Suspend",
      };
    case "restore":
      return {
        title: "Restore this account?",
        body: `${email} will be able to sign in again.`,
        confirmLabel: "Restore",
      };
    case "promote":
      return {
        title: "Make this user an admin?",
        body: `${email} will get full access to this dashboard, including every other user's account details, support tickets and the ability to delete accounts.`,
        confirmLabel: "Promote to admin",
      };
    case "demote":
      return {
        title: "Remove admin access?",
        body: `${email} will lose access to this dashboard.`,
        confirmLabel: "Demote to user",
      };
    case "delete":
      return {
        title: "Delete this account permanently?",
        body: `This cannot be undone. ${email}'s account, file history, saved files and any files they uploaded will be deleted. Their support tickets are kept, without the link to the account.`,
        confirmLabel: "Delete permanently",
      };
    case "impersonate":
      return {
        title: "Sign in as this user?",
        body: `You will get a full session as ${email}: their saved files, their history, their account. Anything you do will be done as them. Your own admin session is replaced, so you will need to sign in again afterwards. This is recorded in the audit log.`,
        confirmLabel: "Create sign-in link",
      };
  }
}

export default function UserActions({
  user,
  isSelf,
  impersonationEnabled,
  onChanged,
}: {
  user: AdminUserRow;
  isSelf: boolean;
  impersonationEnabled: boolean;
  onChanged: () => void;
}) {
  const [action, setAction] = useState<Action | null>(null);
  const [confirmText, setConfirmText] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [link, setLink] = useState<string | null>(null);

  const email = user.email ?? "";
  const isAdmin = user.role === "admin";

  const close = () => {
    setAction(null);
    setConfirmText("");
    setReason("");
    setError(null);
    setLink(null);
  };

  const run = async () => {
    if (!action) return;
    setBusy(true);
    setError(null);

    try {
      let response: Response;

      if (action === "delete") {
        response = await fetch(
          `/api/admin/users/${user.id}?confirm=${encodeURIComponent(confirmText)}`,
          { method: "DELETE" },
        );
      } else if (action === "impersonate") {
        response = await fetch(`/api/admin/users/${user.id}/impersonate`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ confirm: confirmText, reason }),
        });
      } else {
        const body =
          action === "promote"
            ? { action: "set_role", role: "admin" }
            : action === "demote"
              ? { action: "set_role", role: "user" }
              : { action };
        response = await fetch(`/api/admin/users/${user.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
      }

      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(
          typeof payload.error === "string" ? payload.error : "That did not work.",
        );
        return;
      }

      if (action === "impersonate" && payload.url) {
        // Shown rather than auto-opened: the admin should decide when to
        // give up their own session, and in which window.
        setLink(payload.url);
        return;
      }

      close();
      onChanged();
    } catch {
      setError("Could not reach the server.");
    } finally {
      setBusy(false);
    }
  };

  const info = action ? describe(action, email || "this account") : null;
  const needsTypedConfirm = action ? DESTRUCTIVE.includes(action) : false;
  const confirmed = !needsTypedConfirm || confirmText.toLowerCase() === email.toLowerCase();
  const reasonOk = action !== "impersonate" || reason.trim().length >= 5;

  return (
    <>
      <div className="flex flex-wrap items-center gap-1">
        {!isSelf && (
          <>
            <button
              type="button"
              onClick={() => setAction(user.suspended ? "restore" : "suspend")}
              title={user.suspended ? "Restore access" : "Suspend account"}
              className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-on-surface-variant hover:bg-surface-container cursor-pointer border-0 bg-transparent"
            >
              {user.suspended ? (
                <MdRestore className="text-base text-primary" />
              ) : (
                <MdBlock className="text-base" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setAction(isAdmin ? "demote" : "promote")}
              title={isAdmin ? "Remove admin access" : "Make admin"}
              className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-on-surface-variant hover:bg-surface-container cursor-pointer border-0 bg-transparent"
            >
              <MdAdminPanelSettings
                className={`text-base ${isAdmin ? "text-primary" : ""}`}
              />
            </button>

            {impersonationEnabled && !isAdmin && (
              <button
                type="button"
                onClick={() => setAction("impersonate")}
                title="Sign in as this user"
                className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-on-surface-variant hover:bg-surface-container cursor-pointer border-0 bg-transparent"
              >
                <MdPersonSearch className="text-base" />
              </button>
            )}

            {!isAdmin && (
              <button
                type="button"
                onClick={() => setAction("delete")}
                title="Delete account"
                className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-on-surface-variant hover:bg-error-container hover:text-error cursor-pointer border-0 bg-transparent"
              >
                <MdDelete className="text-base" />
              </button>
            )}
          </>
        )}
        {isSelf && (
          <span className="text-[11px] text-on-surface-variant">you</span>
        )}
      </div>

      {action && info && (
        <div
          className="fixed inset-0 z-[5000] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          onClick={(event) => {
            if (event.target === event.currentTarget && !busy) close();
          }}
        >
          <div className="w-full max-w-md bg-surface border border-outline-variant/40 rounded-2xl shadow-2xl p-5 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <h2 className="text-lg font-bold text-on-surface">{info.title}</h2>
              <button
                type="button"
                onClick={close}
                disabled={busy}
                aria-label="Cancel"
                className="w-8 h-8 shrink-0 inline-flex items-center justify-center rounded-lg text-on-surface-variant hover:bg-surface-container cursor-pointer border-0 bg-transparent"
              >
                <MdClose className="text-xl" />
              </button>
            </div>

            {link ? (
              <>
                <div className="flex gap-2 p-3 rounded-xl bg-error-container">
                  <MdWarningAmber className="text-lg text-error shrink-0 mt-0.5" />
                  <p className="text-sm text-on-surface leading-relaxed">
                    Opening this replaces your admin session with theirs. It
                    works once, and it expires.
                  </p>
                </div>
                <input
                  readOnly
                  value={link}
                  onFocus={(event) => event.currentTarget.select()}
                  className="w-full px-3 py-2 bg-surface-container border border-outline-variant rounded-lg text-xs font-mono"
                />
                <div className="flex flex-wrap gap-2">
                  <a
                    href={link}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-error text-white text-sm font-bold no-underline"
                  >
                    Open and sign in as them
                  </a>
                  <button
                    type="button"
                    onClick={close}
                    className="px-3 py-2 rounded-lg border border-outline-variant text-sm font-semibold cursor-pointer bg-transparent"
                  >
                    Done
                  </button>
                </div>
              </>
            ) : (
              <>
                <p className="text-sm text-on-surface-variant leading-relaxed">
                  {info.body}
                </p>

                {user.filesUploaded > 0 && action === "delete" && (
                  <p className="text-xs text-on-surface-variant">
                    {user.filesUploaded} uploaded file
                    {user.filesUploaded === 1 ? "" : "s"} will be removed from
                    storage.
                  </p>
                )}

                {action === "impersonate" && (
                  <input
                    value={reason}
                    onChange={(event) => setReason(event.target.value)}
                    placeholder="Reason (recorded in the audit log)"
                    className="w-full px-3 py-2 bg-surface-container border border-outline-variant rounded-lg text-sm focus:outline-none focus:border-primary"
                  />
                )}

                {needsTypedConfirm && (
                  <label className="block space-y-1">
                    <span className="text-xs text-on-surface-variant">
                      Type <span className="font-mono">{email}</span> to confirm
                    </span>
                    <input
                      value={confirmText}
                      onChange={(event) => setConfirmText(event.target.value)}
                      autoComplete="off"
                      className="w-full px-3 py-2 bg-surface-container border border-outline-variant rounded-lg text-sm focus:outline-none focus:border-primary"
                    />
                  </label>
                )}

                {error && (
                  <p className="text-sm text-error" role="alert">
                    {error}
                  </p>
                )}

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => void run()}
                    disabled={busy || !confirmed || !reasonOk}
                    className={`px-4 py-2 rounded-lg text-sm font-bold cursor-pointer border-0 disabled:opacity-40 disabled:cursor-not-allowed ${
                      action === "delete" || action === "impersonate"
                        ? "bg-error text-white"
                        : "bg-primary text-on-primary"
                    }`}
                  >
                    {busy ? "Working..." : info.confirmLabel}
                  </button>
                  <button
                    type="button"
                    onClick={close}
                    disabled={busy}
                    className="px-4 py-2 rounded-lg border border-outline-variant text-sm font-semibold cursor-pointer bg-transparent"
                  >
                    Cancel
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
