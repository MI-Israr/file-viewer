"use client";

import { useState } from "react";
import { MdCheckCircle, MdErrorOutline, MdSend } from "react-icons/md";

/**
 * The form the assistant opens when a person is needed.
 *
 * Appears inline in the conversation rather than as a separate page, because
 * the visitor is already mid-sentence about their problem and sending them
 * elsewhere loses both their place and their patience. The transcript goes
 * with it, so whoever picks it up can see what the assistant already tried.
 */

export interface TicketTracking {
  ticketId: string;
  accessKey: string;
}

interface HumanHandoffProps {
  /** Prefilled when the visitor is signed in. */
  defaultEmail?: string;
  defaultName?: string;
  /** Seeded from the conversation so they do not retype the problem. */
  defaultSubject?: string;
  /** Text-only snapshot of the chat. */
  transcript: Array<{ role: "user" | "assistant"; content: string }>;
  /** Anonymous tickets return a key the widget must remember. */
  onRaised: (tracking: TicketTracking | null, message: string) => void;
}

export default function HumanHandoff({
  defaultEmail = "",
  defaultName = "",
  defaultSubject = "",
  transcript,
  onRaised,
}: HumanHandoffProps) {
  const [email, setEmail] = useState(defaultEmail);
  const [name, setName] = useState(defaultName);
  const [subject, setSubject] = useState(defaultSubject);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError(null);

    try {
      const response = await fetch("/api/support/tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          name: name || undefined,
          subject,
          message,
          transcript,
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

      setSent(true);
      onRaised(body.tracking ?? null, body.message ?? "");
    } catch {
      setError("That could not be sent. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  };

  if (sent) {
    return (
      <div className="flex items-start gap-2 p-3 rounded-xl bg-primary/10 border border-primary/20 text-sm text-on-surface">
        <MdCheckCircle className="text-lg text-primary shrink-0 mt-0.5" />
        <span>
          Sent. A person will reply right here in this chat, so keep an eye on
          it.
        </span>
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
      <p className="text-xs text-on-surface-variant leading-relaxed">
        Fill this in and a real person will pick it up. Your chat so far is
        included, so you do not need to repeat yourself.
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Your email"
          autoComplete="email"
          className={inputClass}
        />
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Your name (optional)"
          autoComplete="name"
          className={inputClass}
        />
      </div>

      <input
        type="text"
        required
        minLength={3}
        maxLength={200}
        value={subject}
        onChange={(e) => setSubject(e.target.value)}
        placeholder="Subject"
        className={inputClass}
      />

      <textarea
        required
        minLength={10}
        maxLength={4000}
        rows={3}
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        placeholder="What do you need help with?"
        className={`${inputClass} resize-y`}
      />

      {error && (
        <p
          className="flex items-start gap-1.5 text-xs text-error"
          role="alert"
        >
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
        {busy ? "Sending..." : "Send to a person"}
      </button>
    </form>
  );
}
