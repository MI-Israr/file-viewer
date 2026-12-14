"use client";

import { useEffect, useState } from "react";
import {
  MdRefresh,
  MdPerson,
  MdPublic,
  MdSend,
  MdExpandMore,
} from "react-icons/md";

/**
 * The support queue.
 *
 * Replying here is the other half of the assistant: the bot raises a ticket
 * when it cannot answer, and the reply typed in this screen appears in the
 * visitor's chat widget. For an anonymous visitor that is the only channel
 * they have, since no email is sent from this deployment.
 */

interface Reply {
  from: "admin" | "customer";
  content: string;
  at: string;
  by?: string;
}

interface Ticket {
  id: string;
  email: string;
  name: string | null;
  subject: string;
  message: string;
  transcript: Array<{ role: string; content: string }>;
  pageUrl: string | null;
  accountSummary: string | null;
  userAgent: string | null;
  status: "open" | "in_progress" | "waiting" | "resolved";
  replies: Reply[];
  internalNote: string | null;
  unreadForCustomer: number;
  signedIn: boolean;
  createdAt: string;
  updatedAt: string;
}

const STATUS_LABEL: Record<Ticket["status"], string> = {
  open: "Open",
  in_progress: "In progress",
  waiting: "Waiting",
  resolved: "Resolved",
};

const STATUS_CLASS: Record<Ticket["status"], string> = {
  open: "bg-error-container text-on-surface",
  in_progress: "bg-primary/15 text-primary",
  waiting: "bg-surface-container-high text-on-surface-variant",
  resolved: "bg-surface-container text-on-surface-variant",
};

function when(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? "" : date.toLocaleString();
}

function TicketCard({
  ticket,
  onChanged,
}: {
  ticket: Ticket;
  onChanged: () => void;
}) {
  const [expanded, setExpanded] = useState(ticket.status !== "resolved");
  const [reply, setReply] = useState("");
  const [note, setNote] = useState(ticket.internalNote ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const patch = async (payload: Record<string, unknown>) => {
    setBusy(true);
    setError(null);
    try {
      const response = await fetch(`/api/admin/tickets/${ticket.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(typeof body.error === "string" ? body.error : "Failed.");
        return false;
      }
      onChanged();
      return true;
    } catch {
      setError("Could not reach the server.");
      return false;
    } finally {
      setBusy(false);
    }
  };

  return (
    <li className="rounded-xl border border-outline-variant/30 bg-surface-container-low overflow-hidden">
      <div className="flex flex-wrap items-start gap-3 p-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${STATUS_CLASS[ticket.status]}`}
            >
              {STATUS_LABEL[ticket.status]}
            </span>
            <span className="inline-flex items-center gap-1 text-[11px] text-on-surface-variant">
              {ticket.signedIn ? (
                <>
                  <MdPerson className="text-xs" /> account
                </>
              ) : (
                <>
                  <MdPublic className="text-xs" /> anonymous
                </>
              )}
            </span>
            {ticket.unreadForCustomer > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-primary/15 text-primary text-[11px] font-bold">
                {ticket.unreadForCustomer} unread for customer
              </span>
            )}
          </div>
          <p className="mt-1 font-semibold text-on-surface">{ticket.subject}</p>
          <p className="text-xs text-on-surface-variant">
            {ticket.name ? `${ticket.name} · ` : ""}
            {ticket.email} · {when(ticket.createdAt)}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          aria-label={expanded ? "Collapse" : "Expand"}
          className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-on-surface-variant hover:bg-surface-container cursor-pointer border-0 bg-transparent"
        >
          <MdExpandMore
            className={`text-lg transition-transform ${expanded ? "rotate-180" : ""}`}
          />
        </button>
      </div>

      {expanded && (
        <div className="px-3 pb-3 space-y-3 border-t border-outline-variant/20 pt-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-on-surface-variant">
              Their message
            </p>
            <p className="mt-1 text-sm whitespace-pre-wrap">{ticket.message}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-on-surface-variant">
            {ticket.accountSummary && (
              <p>
                <span className="font-semibold">Account:</span>{" "}
                {ticket.accountSummary}
              </p>
            )}
            {ticket.pageUrl && (
              <p className="truncate">
                <span className="font-semibold">Page:</span> {ticket.pageUrl}
              </p>
            )}
            {ticket.userAgent && (
              <p className="truncate sm:col-span-2">
                <span className="font-semibold">Browser:</span>{" "}
                {ticket.userAgent}
              </p>
            )}
          </div>

          {ticket.transcript.length > 0 && (
            <details className="rounded-lg bg-surface-container p-2">
              <summary className="text-xs font-semibold cursor-pointer text-on-surface-variant">
                Chat before the ticket ({ticket.transcript.length} messages)
              </summary>
              <div className="mt-2 space-y-1.5">
                {ticket.transcript.map((turn, i) => (
                  <p key={i} className="text-xs">
                    <span className="font-bold">
                      {turn.role === "user" ? "Visitor" : "Assistant"}:
                    </span>{" "}
                    <span className="text-on-surface-variant whitespace-pre-wrap">
                      {turn.content}
                    </span>
                  </p>
                ))}
              </div>
            </details>
          )}

          {ticket.replies.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-xs font-bold uppercase tracking-wider text-on-surface-variant">
                Conversation
              </p>
              {ticket.replies.map((entry, i) => (
                <div
                  key={i}
                  className={`p-2 rounded-lg text-sm ${
                    entry.from === "admin"
                      ? "bg-primary/10"
                      : "bg-surface-container"
                  }`}
                >
                  <p className="text-[11px] text-on-surface-variant">
                    {entry.from === "admin"
                      ? `You${entry.by ? ` (${entry.by})` : ""}`
                      : "Visitor"}{" "}
                    · {when(entry.at)}
                  </p>
                  <p className="whitespace-pre-wrap">{entry.content}</p>
                </div>
              ))}
            </div>
          )}

          <div className="space-y-2">
            <textarea
              value={reply}
              onChange={(event) => setReply(event.target.value)}
              rows={3}
              placeholder="Reply to the visitor. This appears in their chat widget."
              className="w-full px-3 py-2 bg-surface-container border border-outline-variant rounded-lg text-sm resize-y focus:outline-none focus:border-primary"
            />
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={busy || !reply.trim()}
                onClick={async () => {
                  if (await patch({ reply })) setReply("");
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-primary text-on-primary text-sm font-bold hover:brightness-110 cursor-pointer border-0 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <MdSend className="text-base" />
                {busy ? "Sending..." : "Send reply"}
              </button>

              <select
                value={ticket.status}
                disabled={busy}
                onChange={(event) => void patch({ status: event.target.value })}
                className="px-2 py-2 bg-surface-container border border-outline-variant rounded-lg text-sm cursor-pointer"
              >
                {Object.entries(STATUS_LABEL).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <details className="text-xs">
              <summary className="cursor-pointer text-on-surface-variant font-semibold">
                Internal note (never shown to the visitor)
              </summary>
              <div className="mt-2 flex gap-2">
                <input
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                  className="flex-1 px-2 py-1.5 bg-surface-container border border-outline-variant rounded-lg text-xs focus:outline-none focus:border-primary"
                />
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void patch({ internalNote: note })}
                  className="px-2.5 py-1.5 rounded-lg border border-outline-variant text-xs font-semibold cursor-pointer bg-transparent hover:bg-surface-container"
                >
                  Save
                </button>
              </div>
            </details>

            {error && (
              <p className="text-xs text-error" role="alert">
                {error}
              </p>
            )}
          </div>
        </div>
      )}
    </li>
  );
}

export default function TicketQueue() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [status, setStatus] = useState("unresolved");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async (which = status) => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`/api/admin/tickets?status=${which}`, {
        cache: "no-store",
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(typeof body.error === "string" ? body.error : "Could not load.");
        return;
      }
      setTickets(body.tickets ?? []);
    } catch {
      setError("Could not reach the server.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load(status);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Support tickets</h1>
        <div className="flex items-center gap-2">
          <select
            value={status}
            onChange={(event) => setStatus(event.target.value)}
            className="px-2 py-2 bg-surface-container border border-outline-variant rounded-xl text-sm cursor-pointer"
          >
            <option value="unresolved">Unresolved</option>
            <option value="open">Open</option>
            <option value="in_progress">In progress</option>
            <option value="waiting">Waiting</option>
            <option value="resolved">Resolved</option>
            <option value="all">All</option>
          </select>
          <button
            type="button"
            onClick={() => void load()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-outline-variant text-sm font-semibold hover:bg-surface-container cursor-pointer bg-transparent"
          >
            <MdRefresh className="text-base" />
            Refresh
          </button>
        </div>
      </div>

      {error && (
        <p className="px-4 py-3 rounded-xl bg-error-container text-sm" role="alert">
          {error}
        </p>
      )}

      {loading ? (
        <p className="text-sm text-on-surface-variant">Loading...</p>
      ) : tickets.length === 0 ? (
        <p className="text-sm text-on-surface-variant">
          Nothing here. Tickets appear when the assistant cannot answer, or
          when a visitor asks for a person.
        </p>
      ) : (
        <ul className="space-y-3 list-none p-0 m-0">
          {tickets.map((ticket) => (
            <TicketCard
              key={ticket.id}
              ticket={ticket}
              onChanged={() => void load()}
            />
          ))}
        </ul>
      )}
    </div>
  );
}
