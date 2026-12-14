"use client";

import { useState } from "react";
import {
  MdBugReport,
  MdLightbulbOutline,
  MdExtension,
  MdCheckCircle,
  MdErrorOutline,
  MdSend,
} from "react-icons/md";

/**
 * Leave feedback, request a format, report a bug.
 *
 * Separate from the support ticket form because the expectations differ: a
 * ticket is a question somebody is waiting on an answer to, this is a note
 * for the backlog. Conflating them meant either promising replies we do not
 * send, or burying real support requests behind feature ideas.
 *
 * No reply is promised, because none is sent. An email address is optional
 * and only used if we need more detail.
 */

type Kind = "bug" | "feature" | "viewer_request" | "other";

const KINDS: Array<{ id: Kind; label: string; icon: React.ReactNode }> = [
  { id: "viewer_request", label: "Request a format", icon: <MdExtension /> },
  { id: "bug", label: "Report a problem", icon: <MdBugReport /> },
  { id: "feature", label: "Suggest something", icon: <MdLightbulbOutline /> },
];

export default function FeedbackForm({
  defaultKind = "viewer_request",
  defaultEmail = "",
  defaultExtension = "",
  onDone,
}: {
  defaultKind?: Kind;
  defaultEmail?: string;
  /** Pre-filled when the visitor's file just failed to open. */
  defaultExtension?: string;
  onDone?: () => void;
}) {
  const [kind, setKind] = useState<Kind>(defaultKind);
  const [message, setMessage] = useState("");
  const [extension, setExtension] = useState(defaultExtension);
  const [email, setEmail] = useState(defaultEmail);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError(null);

    try {
      const response = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind,
          message,
          email: email || undefined,
          extension: kind === "viewer_request" ? extension : undefined,
          pageUrl:
            typeof window !== "undefined" ? window.location.href : undefined,
        }),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(
          typeof body.error === "string"
            ? body.error
            : "That could not be sent. Please try again.",
        );
        return;
      }
      setDone(body.message ?? "Thanks.");
      onDone?.();
    } catch {
      setError("That could not be sent. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    return (
      <div className="flex items-start gap-2 p-3 rounded-xl bg-primary/10 border border-primary/20 text-sm text-on-surface">
        <MdCheckCircle className="text-lg text-primary shrink-0 mt-0.5" />
        <span>{done}</span>
      </div>
    );
  }

  const inputClass =
    "w-full px-3 py-2 bg-surface-container border border-outline-variant rounded-lg text-sm text-on-surface placeholder:text-on-surface-variant/60 focus:outline-none focus:border-primary transition-colors";

  return (
    <form
      onSubmit={submit}
      className="space-y-2 p-3 rounded-xl bg-surface-container-low border border-outline-variant/40"
    >
      <div className="flex flex-wrap gap-1.5">
        {KINDS.map((option) => (
          <button
            key={option.id}
            type="button"
            onClick={() => setKind(option.id)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer border ${
              kind === option.id
                ? "bg-primary/10 text-primary border-primary/30"
                : "bg-transparent text-on-surface-variant border-outline-variant hover:bg-surface-container"
            }`}
          >
            {option.icon}
            {option.label}
          </button>
        ))}
      </div>

      {kind === "viewer_request" && (
        <input
          type="text"
          value={extension}
          onChange={(event) => setExtension(event.target.value)}
          placeholder="File extension, e.g. .ods"
          maxLength={12}
          className={inputClass}
        />
      )}

      <textarea
        required
        minLength={5}
        maxLength={4000}
        rows={3}
        value={message}
        onChange={(event) => setMessage(event.target.value)}
        placeholder={
          kind === "viewer_request"
            ? "What do you need to open, and what would you do with it?"
            : kind === "bug"
              ? "What happened, and what did you expect instead?"
              : "What would make this more useful?"
        }
        className={`${inputClass} resize-y`}
      />

      <input
        type="email"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        placeholder="Email (optional, only if we need to ask)"
        autoComplete="email"
        className={inputClass}
      />

      {error && (
        <p className="flex items-start gap-1.5 text-xs text-error" role="alert">
          <MdErrorOutline className="text-sm shrink-0 mt-0.5" />
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={busy}
        className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-primary text-on-primary text-sm font-bold hover:brightness-110 active:scale-[0.98] transition-all cursor-pointer border-0 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        <MdSend className="text-base" />
        {busy ? "Sending..." : "Send feedback"}
      </button>

      <p className="text-[11px] text-on-surface-variant leading-tight">
        This goes to our backlog. We read everything, but we do not reply to
        every note &mdash; use &ldquo;Talk to a person&rdquo; if you need an
        answer.
      </p>
    </form>
  );
}
