"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import {
  MdClose,
  MdSend,
  MdAttachFile,
  MdMic,
  MdMicOff,
  MdVolumeUp,
  MdStop,
  MdImage,
  MdDeleteOutline,
  MdChatBubbleOutline,
  MdRefresh,
  MdErrorOutline,
  MdSupportAgent,
} from "react-icons/md";
import { useAuth } from "@/context/AuthContext";
import { buildPageContext } from "./supportContext";
import ChatMarkdown from "./ChatMarkdown";
import HumanHandoff, { type TicketTracking } from "./HumanHandoff";
import { useSpeakAloud, useSpeechInput } from "./useSpeechInput";
import { wantsHuman } from "./wantsHuman";
import FileOpenOffer, { type DetectedFile } from "./FileOpenOffer";
import { resolveGlobalViewerForFile } from "@/config/viewerRegistry";
import {
  clearLocalThread,
  loadLocalThread,
  saveLocalThread,
  type StoredChatTurn,
} from "@/lib/support/localChatStore";
import {
  MAX_IMAGES_PER_MESSAGE,
  MAX_IMAGE_CHARS,
  MAX_TURNS,
} from "@/lib/support/config";

/**
 * The support assistant.
 *
 * Replaces the third-party chat widget. Three things make it worth owning:
 * it answers from FileViewerHub's actual viewer registry rather than generic
 * canned text, it can raise a ticket that lands in this app's own admin area,
 * and an anonymous visitor's conversation never leaves their browser.
 */

interface Attachment {
  id: string;
  dataUrl: string;
  name: string;
}

interface Turn {
  id: string;
  role: "user" | "assistant";
  content: string;
  /** Attachments on a user turn, kept only for the current session. */
  images?: Attachment[];
  /** Count restored from storage, where the images themselves are gone. */
  imageCount?: number;
  /** A system note rather than something the model said. */
  note?: boolean;
  /** Still being streamed. */
  streaming?: boolean;
}

const TRACKED_TICKETS_KEY = "fvh:support:tickets";

const GREETING =
  "Hi. I can help with which formats are supported, privacy, saving and embedding. You can also pick a file with the paperclip and I will open it in the right viewer, without uploading it anywhere.";

function newId(): string {
  return Math.random().toString(36).slice(2, 10);
}

function readTrackedTickets(): TicketTracking[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(TRACKED_TICKETS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (t) =>
          t && typeof t.ticketId === "string" && typeof t.accessKey === "string",
      )
      .slice(-3);
  } catch {
    return [];
  }
}

function writeTrackedTickets(tickets: TicketTracking[]): void {
  try {
    window.localStorage.setItem(
      TRACKED_TICKETS_KEY,
      JSON.stringify(tickets.slice(-3)),
    );
  } catch {
    // Storage can be blocked; the ticket still exists, it just cannot be
    // polled from this browser.
  }
}

/** Only what survives a reload. Images cannot, so they become a count. */
function toStored(turns: Turn[]): StoredChatTurn[] {
  return turns
    .filter((t) => !t.streaming)
    .map((t) => ({
      role: t.role,
      content: t.content,
      images: t.images?.length ?? t.imageCount ?? undefined,
      note: t.note || undefined,
    }));
}

function fromStored(stored: StoredChatTurn[]): Turn[] {
  return stored.map((t) => ({
    id: newId(),
    role: t.role,
    content: t.content,
    imageCount: t.images,
    note: t.note,
  }));
}

export default function SupportWidget() {
  const pathname = usePathname();
  const { user, profile } = useAuth();

  const [open, setOpen] = useState(false);
  const [available, setAvailable] = useState<boolean | null>(null);
  const [visionAvailable, setVisionAvailable] = useState(false);

  const [turns, setTurns] = useState<Turn[]>([]);
  const [input, setInput] = useState("");
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showHandoff, setShowHandoff] = useState(false);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [unreadReplies, setUnreadReplies] = useState(0);
  const [detectedFile, setDetectedFile] = useState<DetectedFile | null>(null);

  const scrollRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const anyFileInputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const historyLoadedRef = useRef(false);

  const { speakSupported, speakingId, speak, stop: stopSpeaking } =
    useSpeakAloud();

  const appendDictation = useCallback((text: string) => {
    setInput((current) => (current ? `${current} ${text}` : text));
  }, []);
  const speech = useSpeechInput(appendDictation);

  /* ----------------------------------------------------------- capabilities */

  useEffect(() => {
    let active = true;
    fetch("/api/support/capabilities")
      .then((r) => (r.ok ? r.json() : null))
      .then((body) => {
        if (!active || !body) return;
        setAvailable(Boolean(body.chat));
        setVisionAvailable(Boolean(body.vision));
      })
      .catch(() => {
        if (active) setAvailable(false);
      });
    return () => {
      active = false;
    };
  }, []);

  /* --------------------------------------------------------------- history */

  // Signed-in users get the server-side thread; anonymous visitors get the
  // one in their own browser. Loaded on first open rather than on mount, so
  // a visitor who never opens the widget pays for none of it.
  useEffect(() => {
    if (!open || historyLoadedRef.current) return;
    historyLoadedRef.current = true;

    const restore = async () => {
      try {
        if (user) {
          const response = await fetch("/api/support/history");
          if (response.ok) {
            const body = await response.json();
            const stored = Array.isArray(body.messages) ? body.messages : [];
            if (stored.length) {
              setTurns(fromStored(stored));
              return;
            }
          }
        } else {
          const stored = await loadLocalThread();
          if (stored.length) {
            setTurns(fromStored(stored));
            return;
          }
        }
      } catch {
        // A failed restore is not worth a message; start fresh.
      }
      setTurns([
        { id: newId(), role: "assistant", content: GREETING, note: true },
      ]);
    };

    void restore();
  }, [open, user]);

  // Persist after every settled change, to whichever store applies.
  useEffect(() => {
    if (!open || turns.length === 0) return;
    if (turns.some((t) => t.streaming)) return;

    const stored = toStored(turns);
    // A thread that is only the greeting is not worth storing.
    if (stored.length <= 1) return;

    if (user) {
      void fetch("/api/support/history", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: stored }),
      }).catch(() => {});
    } else {
      void saveLocalThread(stored);
    }
  }, [turns, open, user]);

  /* ----------------------------------------------------------- ticket polls */

  // Poll for replies while the widget is open, which is what makes an admin
  // answer appear without the visitor reloading.
  useEffect(() => {
    if (!open) return;

    let active = true;

    const poll = async () => {
      try {
        if (user) {
          const response = await fetch("/api/support/tickets");
          if (!response.ok) return;
          const body = await response.json();
          const unread = (body.tickets ?? []).reduce(
            (sum: number, t: { unread?: number }) => sum + (t.unread ?? 0),
            0,
          );
          if (active) setUnreadReplies(unread);
          return;
        }

        const tracked = readTrackedTickets();
        if (tracked.length === 0) return;
        const response = await fetch("/api/support/tickets/tracked", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ tickets: tracked }),
        });
        if (!response.ok) return;
        const body = await response.json();
        const unread = (body.tickets ?? []).reduce(
          (sum: number, t: { unread?: number }) => sum + (t.unread ?? 0),
          0,
        );
        if (active) setUnreadReplies(unread);
      } catch {
        // Polling is a convenience; failures stay silent.
      }
    };

    void poll();
    const timer = setInterval(poll, 30_000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [open, user]);

  /* ------------------------------------------------------------ scrolling */

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [turns, showHandoff, suggestions, detectedFile]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  // Abort an in-flight answer if the widget unmounts.
  useEffect(() => {
    return () => abortRef.current?.abort();
  }, []);

  /* --------------------------------------------------------------- actions */

  const pageContext = useMemo(
    () => buildPageContext({ pathname }),
    [pathname],
  );

  const addAttachments = async (files: FileList | null) => {
    if (!files?.length) return;
    const room = MAX_IMAGES_PER_MESSAGE - attachments.length;
    if (room <= 0) {
      setError(`You can attach at most ${MAX_IMAGES_PER_MESSAGE} images.`);
      return;
    }

    const accepted: Attachment[] = [];
    for (const file of Array.from(files).slice(0, room)) {
      if (!/^image\/(png|jpe?g|webp|gif)$/.test(file.type)) {
        setError("Only PNG, JPEG, WebP or GIF screenshots can be attached.");
        continue;
      }
      const dataUrl = await new Promise<string | null>((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => resolve(null);
        reader.readAsDataURL(file);
      });
      if (!dataUrl) continue;
      if (dataUrl.length > MAX_IMAGE_CHARS) {
        setError("That screenshot is too large. Crop it or scale it down.");
        continue;
      }
      accepted.push({ id: newId(), dataUrl, name: file.name });
    }

    if (accepted.length) {
      setAttachments((current) => [...current, ...accepted]);
      setError(null);
    }
  };

  /**
   * Work out which viewer a dropped file belongs to.
   *
   * Entirely local: the same content-sniffing resolver the site's global
   * dropzone uses. The file is never uploaded and never shown to the model,
   * which is both the privacy promise and the only thing that would actually
   * work — a language model cannot parse a PSD or a SQLite page.
   */
  const detectFile = async (file: File) => {
    setError(null);
    const extension = file.name.includes(".")
      ? (file.name.split(".").pop() ?? "").toLowerCase()
      : "";

    const units = ["B", "KB", "MB", "GB"];
    const index = file.size
      ? Math.min(Math.floor(Math.log(file.size) / Math.log(1024)), 3)
      : 0;
    const sizeLabel = file.size
      ? `${parseFloat((file.size / Math.pow(1024, index)).toFixed(1))} ${units[index]}`
      : "";

    try {
      const viewer = await resolveGlobalViewerForFile(file);
      setDetectedFile({
        file,
        viewer,
        extension,
        sizeLabel,
        tooLarge: Boolean(
          viewer?.limits?.maxSizeBytes && file.size > viewer.limits.maxSizeBytes,
        ),
      });
    } catch {
      setDetectedFile({
        file,
        viewer: null,
        extension,
        sizeLabel,
        tooLarge: false,
      });
    }
  };

  const send = async (text: string) => {
    const trimmed = text.trim();
    if ((!trimmed && attachments.length === 0) || sending) return;

    setError(null);
    setSuggestions([]);
    setShowHandoff(false);
    setInput("");

    /*
     * Asked for a person: offer the form straight away rather than letting
     * the model have a go at a question it cannot answer.
     *
     * This is deterministic and runs before any request, because leaving it
     * to the model failed exactly where it mattered: "is there any way to
     * contact support" came back as "that is outside what I cover", which is
     * the worst possible answer to someone asking for help. It also costs no
     * tokens and shows the form instantly.
     */
    if (trimmed && wantsHuman(trimmed)) {
      setTurns((current) => [
        ...current,
        { id: newId(), role: "user", content: trimmed },
        {
          id: newId(),
          role: "assistant",
          content:
            "Of course. Fill this in and a person will pick it up, and your conversation so far goes with it.",
          note: true,
        },
      ]);
      setShowHandoff(true);
      return;
    }

    const userTurn: Turn = {
      id: newId(),
      role: "user",
      content: trimmed,
      images: attachments.length ? attachments : undefined,
    };
    const assistantId = newId();

    setTurns((current) => [
      ...current,
      userTurn,
      { id: assistantId, role: "assistant", content: "", streaming: true },
    ]);
    const sentAttachments = attachments;
    setAttachments([]);
    setSending(true);

    // Only real turns go upstream; system notes are for the reader.
    const history = [...turns, userTurn]
      .filter((t) => !t.note && !t.streaming)
      .slice(-MAX_TURNS)
      .map((t) => ({
        role: t.role,
        content: t.content,
        images: t.images?.map((a) => a.dataUrl),
      }));

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const response = await fetch("/api/support/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({ messages: history, pageContext }),
      });

      if (!response.ok || !response.body) {
        const body = await response.json().catch(() => ({}));
        throw new Error(
          typeof body.error === "string"
            ? body.error
            : "The assistant is unavailable right now.",
        );
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let settled = false;

      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        for (const line of lines) {
          const trimmedLine = line.trim();
          if (!trimmedLine) continue;

          let event: Record<string, unknown>;
          try {
            event = JSON.parse(trimmedLine);
          } catch {
            continue;
          }

          if (event.type === "delta" && typeof event.text === "string") {
            const delta = event.text;
            setTurns((current) =>
              current.map((t) =>
                t.id === assistantId
                  ? { ...t, content: t.content + delta }
                  : t,
              ),
            );
          } else if (event.type === "done") {
            settled = true;
            const reply =
              typeof event.reply === "string" ? event.reply : undefined;
            setTurns((current) =>
              current.map((t) =>
                t.id === assistantId
                  ? { ...t, content: reply ?? t.content, streaming: false }
                  : t,
              ),
            );
            if (event.needHuman === true) setShowHandoff(true);
            if (Array.isArray(event.suggestions)) {
              setSuggestions(event.suggestions as string[]);
            }
          } else if (event.type === "error") {
            settled = true;
            throw new Error(
              typeof event.message === "string"
                ? event.message
                : "The assistant failed to answer.",
            );
          }
        }
      }

      if (!settled) {
        // The stream ended without a done event: keep whatever arrived
        // rather than discarding a partial answer.
        setTurns((current) =>
          current.map((t) =>
            t.id === assistantId ? { ...t, streaming: false } : t,
          ),
        );
      }
    } catch (err) {
      const aborted = err instanceof DOMException && err.name === "AbortError";
      if (!aborted) {
        setError(
          err instanceof Error
            ? err.message
            : "The assistant is unavailable right now.",
        );
        // Restore the attachments so the visitor does not have to re-pick them.
        setAttachments(sentAttachments);
      }
      setTurns((current) =>
        current.filter((t) => !(t.id === assistantId && !t.content)),
      );
    } finally {
      abortRef.current = null;
      setSending(false);
    }
  };

  const resetConversation = async () => {
    abortRef.current?.abort();
    stopSpeaking();
    setTurns([{ id: newId(), role: "assistant", content: GREETING, note: true }]);
    setSuggestions([]);
    setShowHandoff(false);
    setError(null);
    setAttachments([]);
    setDetectedFile(null);

    if (user) {
      await fetch("/api/support/history", { method: "POST" }).catch(() => {});
    } else {
      await clearLocalThread();
    }
  };

  /* ----------------------------------------------------------------- render */

  // Nothing is rendered until capabilities confirm an assistant exists, so a
  // deployment with no LLM configured shows no launcher rather than a button
  // that apologises when pressed.
  if (available !== true) return null;

  const transcriptForTicket = turns
    .filter((t) => !t.note && t.content)
    .slice(-40)
    .map((t) => ({ role: t.role, content: t.content }));

  const suggestedSubject =
    turns.filter((t) => t.role === "user" && t.content)[0]?.content.slice(0, 90) ??
    "";

  return (
    <>
      {/* Launcher */}
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open support chat"
          className="fixed bottom-4 right-4 z-[4000] inline-flex items-center gap-2 pl-3 pr-4 py-3 rounded-full bg-primary text-on-primary font-bold shadow-xl hover:brightness-110 active:scale-95 transition-all cursor-pointer border-0 print:hidden"
        >
          <MdSupportAgent className="text-xl" />
          <span className="hidden sm:inline text-sm">Help</span>
          {unreadReplies > 0 && (
            <span className="absolute -top-1 -right-1 min-w-5 h-5 px-1 inline-flex items-center justify-center rounded-full bg-error text-white text-[11px] font-bold">
              {unreadReplies}
            </span>
          )}
        </button>
      )}

      {/* Panel */}
      {open && (
        <div
          className="fixed inset-x-0 bottom-0 sm:inset-x-auto sm:right-4 sm:bottom-4 z-[4000] w-full sm:w-[400px] h-[85vh] sm:h-[640px] max-h-[calc(100vh-1rem)] flex flex-col bg-surface border border-outline-variant/40 rounded-t-2xl sm:rounded-2xl shadow-2xl overflow-hidden print:hidden"
          role="dialog"
          aria-label="Support chat"
        >
          {/* Header */}
          <div className="flex-none flex items-center justify-between gap-2 px-3 py-2.5 border-b border-outline-variant/30 bg-surface-bright">
            <div className="flex items-center gap-2 min-w-0">
              <MdSupportAgent className="text-xl text-primary shrink-0" />
              <div className="min-w-0">
                <p className="text-sm font-bold text-on-surface truncate">
                  FileViewerHub help
                </p>
                <p className="text-[11px] text-on-surface-variant truncate">
                  {user
                    ? `Signed in as ${profile?.displayName || user.email}`
                    : "Answers about formats, privacy and saving"}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-0.5 shrink-0">
              <button
                type="button"
                onClick={resetConversation}
                title="Start a new chat"
                aria-label="Start a new chat"
                className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-on-surface-variant hover:bg-surface-container transition-colors cursor-pointer border-0 bg-transparent"
              >
                <MdRefresh className="text-lg" />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                title="Close"
                aria-label="Close support chat"
                className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-on-surface-variant hover:bg-surface-container transition-colors cursor-pointer border-0 bg-transparent"
              >
                <MdClose className="text-lg" />
              </button>
            </div>
          </div>

          {/* Transcript */}
          <div
            ref={scrollRef}
            className="flex-1 min-h-0 overflow-y-auto custom-scrollbar px-3 py-3 space-y-3"
          >
            {unreadReplies > 0 && (
              <div className="p-2.5 rounded-xl bg-primary/10 border border-primary/20 text-xs text-on-surface">
                You have {unreadReplies} repl{unreadReplies === 1 ? "y" : "ies"}{" "}
                from a person.{" "}
                {user ? (
                  <a href="/account" className="text-primary font-semibold">
                    Open your account
                  </a>
                ) : (
                  "Check the email you gave us."
                )}
              </div>
            )}

            {turns.map((turn) => (
              <div
                key={turn.id}
                className={
                  turn.role === "user" ? "flex justify-end" : "flex justify-start"
                }
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm ${
                    turn.role === "user"
                      ? "bg-primary text-on-primary rounded-br-sm"
                      : "bg-surface-container text-on-surface rounded-bl-sm"
                  }`}
                >
                  {turn.images?.length ? (
                    <div className="flex flex-wrap gap-1.5 mb-1.5">
                      {turn.images.map((image) => (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          key={image.id}
                          src={image.dataUrl}
                          alt={image.name}
                          className="w-16 h-16 object-cover rounded-lg border border-white/20"
                        />
                      ))}
                    </div>
                  ) : turn.imageCount ? (
                    <p className="text-[11px] opacity-75 mb-1">
                      {turn.imageCount} image
                      {turn.imageCount === 1 ? "" : "s"} attached
                    </p>
                  ) : null}

                  {turn.role === "assistant" ? (
                    <>
                      {turn.content ? (
                        <ChatMarkdown text={turn.content} />
                      ) : (
                        <span className="inline-flex gap-1 py-1" aria-label="Thinking">
                          <span className="w-1.5 h-1.5 rounded-full bg-on-surface-variant/60 animate-bounce [animation-delay:0ms]" />
                          <span className="w-1.5 h-1.5 rounded-full bg-on-surface-variant/60 animate-bounce [animation-delay:150ms]" />
                          <span className="w-1.5 h-1.5 rounded-full bg-on-surface-variant/60 animate-bounce [animation-delay:300ms]" />
                        </span>
                      )}
                      {speakSupported && turn.content && !turn.streaming && (
                        <button
                          type="button"
                          onClick={() => speak(turn.id, turn.content)}
                          title={
                            speakingId === turn.id ? "Stop reading" : "Read aloud"
                          }
                          aria-label={
                            speakingId === turn.id ? "Stop reading" : "Read aloud"
                          }
                          className="mt-1 inline-flex items-center gap-1 text-[11px] text-on-surface-variant hover:text-primary transition-colors bg-transparent border-0 p-0 cursor-pointer"
                        >
                          {speakingId === turn.id ? (
                            <MdStop className="text-sm" />
                          ) : (
                            <MdVolumeUp className="text-sm" />
                          )}
                          {speakingId === turn.id ? "Stop" : "Read aloud"}
                        </button>
                      )}
                    </>
                  ) : (
                    <p className="whitespace-pre-wrap">{turn.content}</p>
                  )}
                </div>
              </div>
            ))}

            {suggestions.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-[11px] text-on-surface-variant">
                  Things I can help with:
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {suggestions.map((suggestion) => (
                    <button
                      key={suggestion}
                      type="button"
                      onClick={() => void send(suggestion)}
                      className="px-2.5 py-1.5 rounded-full border border-outline-variant text-xs text-on-surface hover:bg-surface-container transition-colors cursor-pointer bg-transparent"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {detectedFile && (
              <FileOpenOffer
                detected={detectedFile}
                onDismiss={() => setDetectedFile(null)}
              />
            )}

            {showHandoff && (
              <HumanHandoff
                defaultEmail={user?.email ?? ""}
                defaultName={profile?.displayName ?? ""}
                defaultSubject={suggestedSubject}
                transcript={transcriptForTicket}
                onRaised={(tracking, message) => {
                  if (tracking) {
                    writeTrackedTickets([...readTrackedTickets(), tracking]);
                  }
                  if (message) {
                    setTurns((current) => [
                      ...current,
                      {
                        id: newId(),
                        role: "assistant",
                        content: message,
                        note: true,
                      },
                    ]);
                  }
                }}
              />
            )}

            {error && (
              <div
                className="flex items-start gap-2 p-2.5 rounded-xl bg-error-container text-on-surface text-xs"
                role="alert"
              >
                <MdErrorOutline className="text-base text-error shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {speech.error && (
              <p className="text-xs text-on-surface-variant">{speech.error}</p>
            )}
          </div>

          {/* Composer */}
          <div className="flex-none border-t border-outline-variant/30 p-2 bg-surface-bright space-y-2">
            {attachments.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {attachments.map((attachment) => (
                  <div key={attachment.id} className="relative">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={attachment.dataUrl}
                      alt={attachment.name}
                      className="w-12 h-12 object-cover rounded-lg border border-outline-variant"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setAttachments((current) =>
                          current.filter((a) => a.id !== attachment.id),
                        )
                      }
                      aria-label={`Remove ${attachment.name}`}
                      className="absolute -top-1 -right-1 w-4 h-4 inline-flex items-center justify-center rounded-full bg-error text-white cursor-pointer border-0"
                    >
                      <MdDeleteOutline className="text-[10px]" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {speech.listening && (
              <p className="text-[11px] text-primary">
                Listening{speech.interim ? `: ${speech.interim}` : "..."}
              </p>
            )}

            <form
              onSubmit={(event) => {
                event.preventDefault();
                void send(input);
              }}
              className="flex items-end gap-1.5"
            >
              <textarea
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey) {
                    event.preventDefault();
                    void send(input);
                  }
                }}
                rows={1}
                placeholder="Ask about a file format, privacy, saving..."
                className="flex-1 min-h-9 max-h-28 px-3 py-2 bg-surface-container border border-outline-variant rounded-xl text-sm text-on-surface placeholder:text-on-surface-variant/60 focus:outline-none focus:border-primary resize-y"
              />

              {visionAvailable && (
                <>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    multiple
                    className="hidden"
                    onChange={(event) => {
                      void addAttachments(event.target.files);
                      event.target.value = "";
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    title="Attach a screenshot"
                    aria-label="Attach a screenshot"
                    className="w-9 h-9 shrink-0 inline-flex items-center justify-center rounded-xl text-on-surface-variant hover:bg-surface-container transition-colors cursor-pointer border-0 bg-transparent"
                  >
                    <MdImage className="text-lg" />
                  </button>
                </>
              )}

              <input
                ref={anyFileInputRef}
                type="file"
                className="hidden"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) void detectFile(file);
                  event.target.value = "";
                }}
              />
              <button
                type="button"
                onClick={() => anyFileInputRef.current?.click()}
                title="Pick a file and I will open it in the right viewer"
                aria-label="Pick a file to open in a viewer"
                className="w-9 h-9 shrink-0 inline-flex items-center justify-center rounded-xl text-on-surface-variant hover:bg-surface-container transition-colors cursor-pointer border-0 bg-transparent"
              >
                <MdAttachFile className="text-lg" />
              </button>

              {speech.dictationSupported && (
                <button
                  type="button"
                  onClick={speech.listening ? speech.stop : speech.start}
                  title={speech.listening ? "Stop dictation" : "Dictate"}
                  aria-label={speech.listening ? "Stop dictation" : "Dictate"}
                  className={`w-9 h-9 shrink-0 inline-flex items-center justify-center rounded-xl transition-colors cursor-pointer border-0 ${
                    speech.listening
                      ? "bg-error text-white"
                      : "bg-transparent text-on-surface-variant hover:bg-surface-container"
                  }`}
                >
                  {speech.listening ? (
                    <MdMicOff className="text-lg" />
                  ) : (
                    <MdMic className="text-lg" />
                  )}
                </button>
              )}

              <button
                type="submit"
                disabled={sending || (!input.trim() && attachments.length === 0)}
                aria-label="Send"
                className="w-9 h-9 shrink-0 inline-flex items-center justify-center rounded-xl bg-primary text-on-primary hover:brightness-110 active:scale-95 transition-all cursor-pointer border-0 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <MdSend className="text-lg" />
              </button>
            </form>

            <div className="flex items-center justify-between gap-2">
              <p className="text-[10px] text-on-surface-variant leading-tight">
                {user
                  ? "Your chat is saved to your account for 90 days."
                  : "This chat stays in your browser and is not uploaded."}
              </p>
              {!showHandoff && (
                <button
                  type="button"
                  onClick={() => setShowHandoff(true)}
                  className="shrink-0 inline-flex items-center gap-1 text-[11px] font-semibold text-on-surface-variant hover:text-primary transition-colors bg-transparent border-0 cursor-pointer p-0"
                >
                  <MdChatBubbleOutline className="text-xs" />
                  Talk to a person
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
