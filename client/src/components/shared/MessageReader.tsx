"use client";

import { useState, useEffect, useRef } from "react";
import DOMPurify from "dompurify";
import { MdAttachment, MdDownload } from "react-icons/md";

export interface AttachmentItem {
  id: string;
  filename: string;
  mimeType: string;
  size: number;
  content: ArrayBuffer;
}

export interface MessageData {
  from: string;
  to: string[];
  cc?: string[];
  bcc?: string[];
  subject: string;
  date: string;
  text?: string;
  html?: string;
  attachments?: AttachmentItem[];
  isMsg?: boolean;
}

interface MessageReaderProps {
  message: MessageData;
  sourceBadge?: string; // e.g. "Outlook MSG", "MBOX Archive"
  containerRef?: React.RefObject<HTMLDivElement | null>;
}

export default function MessageReader({
  message,
  sourceBadge,
  containerRef,
}: MessageReaderProps) {
  const [viewMode, setViewMode] = useState<"html" | "text">("html");
  const iframeRef = useRef<HTMLIFrameElement>(null);

  // Set default view mode based on what's available
  useEffect(() => {
    if (!message.html && message.text) {
      setViewMode("text");
    } else {
      setViewMode("html");
    }
  }, [message]);

  // Adjust iframe content and height
  useEffect(() => {
    if (viewMode === "html" && iframeRef.current && message.html) {
      const iframe = iframeRef.current;
      const sanitized = typeof window !== "undefined" ? DOMPurify.sanitize(message.html) : message.html;

      const doc = iframe.contentWindow?.document || iframe.contentDocument;
      if (doc) {
        doc.open();
        // Insert custom base styles to match light/dark modes of the parent frame
        const isDark = document.documentElement.classList.contains("dark");
        const bodyBg = isDark ? "#1a211f" : "#ffffff";
        const textColor = isDark ? "#dde4e0" : "#1a211f";
        const linkColor = "#00c9a7";

        doc.write(`
          <!DOCTYPE html>
          <html>
            <head>
              <meta charset="utf-8">
              <style>
                body {
                  font-family: ui-sans-serif, system-ui, -apple-system, sans-serif;
                  font-size: 15px;
                  line-height: 1.6;
                  color: ${textColor};
                  background-color: ${bodyBg};
                  margin: 0;
                  padding: 10px;
                  word-break: break-word;
                }
                a {
                  color: ${linkColor};
                  text-decoration: none;
                }
                a:hover {
                  text-decoration: underline;
                }
                img {
                  max-width: 100%;
                  height: auto;
                }
                /* Custom scrollbar inside iframe */
                ::-webkit-scrollbar,
                .custom-scrollbar::-webkit-scrollbar {
                  width: 8px;
                  height: 8px;
                }
                @media (max-width: 768px) {
                  ::-webkit-scrollbar,
                  .custom-scrollbar::-webkit-scrollbar {
                    width: 4px;
                    height: 4px;
                  }
                }
                ::-webkit-scrollbar-track,
                .custom-scrollbar::-webkit-scrollbar-track {
                  background: ${bodyBg};
                }
                ::-webkit-scrollbar-thumb,
                .custom-scrollbar::-webkit-scrollbar-thumb {
                  background: ${isDark ? "#2d3245" : "#bfcec7"};
                  border-radius: 4px;
                }
                ::-webkit-scrollbar-thumb:hover,
                .custom-scrollbar::-webkit-scrollbar-thumb:hover {
                  background: ${isDark ? "#3c4a45" : "#a0b0a9"};
                }
              </style>
            </head>
            <body class="custom-scrollbar">
              ${sanitized}
            </body>
          </html>
        `);
        doc.close();

        // Let the document render and then compute the scroll height
        setTimeout(() => {
          if (iframe.contentWindow?.document?.body) {
            iframe.style.height = iframe.contentWindow.document.body.scrollHeight + 40 + "px";
          }
        }, 150);
      }
    }
  }, [viewMode, message.html]);

  const formatSize = (bytes: number): string => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
  };

  const handleDownloadAttachment = (att: AttachmentItem) => {
    const blob = new Blob([att.content], { type: att.mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = att.filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const formatDate = (dateStr: string): string => {
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return dateStr;
      return d.toLocaleDateString(undefined, {
        weekday: "short",
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch (e) {
      return dateStr;
    }
  };

  return (
    <div ref={containerRef} className="bg-surface-container-low border border-outline-variant/30 rounded-2xl p-4 md:p-6 space-y-6">
      {/* Header Panel */}
      <div className="space-y-4 pb-4 border-b border-outline-variant/20">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <h2 className="text-xl md:text-2xl font-bold text-on-surface leading-tight max-w-3xl">
            {message.subject}
          </h2>
          {sourceBadge && (
            <span className="flex-none bg-primary/10 text-primary text-xs font-semibold px-2.5 py-1 rounded-full uppercase select-none tracking-wider">
              {sourceBadge}
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-2 gap-x-4 text-sm text-on-surface-variant">
          <div>
            <span className="font-semibold text-on-surface mr-2">From:</span>
            <span className="font-mono">{message.from}</span>
          </div>
          <div>
            <span className="font-semibold text-on-surface mr-2">Date:</span>
            <span>{formatDate(message.date)}</span>
          </div>
          {message.to && message.to.length > 0 && (
            <div className="sm:col-span-2">
              <span className="font-semibold text-on-surface mr-2">To:</span>
              <span className="font-mono text-xs">{message.to.join(", ")}</span>
            </div>
          )}
          {message.cc && message.cc.length > 0 && (
            <div className="sm:col-span-2">
              <span className="font-semibold text-on-surface mr-2">Cc:</span>
              <span className="font-mono text-xs">{message.cc.join(", ")}</span>
            </div>
          )}
        </div>
      </div>

      {/* Body View Mode Selector */}
      {message.html && message.text && (
        <div className="flex justify-start gap-1 p-0.5 bg-surface-container-high rounded-lg w-fit">
          <button
            onClick={() => setViewMode("html")}
            className={`px-3 py-1 text-xs font-bold rounded-md cursor-pointer border-0 transition-all ${viewMode === "html"
                ? "bg-primary text-on-primary shadow-sm"
                : "text-on-surface-variant hover:text-on-surface bg-transparent"
              }`}
          >
            HTML View
          </button>
          <button
            onClick={() => setViewMode("text")}
            className={`px-3 py-1 text-xs font-bold rounded-md cursor-pointer border-0 transition-all ${viewMode === "text"
                ? "bg-primary text-on-primary shadow-sm"
                : "text-on-surface-variant hover:text-on-surface bg-transparent"
              }`}
          >
            Plain Text
          </button>
        </div>
      )}

      {/* Body content */}
      <div className="w-full">
        {viewMode === "html" && message.html ? (
          <iframe
            ref={iframeRef}
            sandbox="allow-same-origin"
            className="w-full border-0 min-h-[300px] rounded-lg transition-all overflow-hidden"
            title="Sanitized Email Content"
          />
        ) : (
          <pre className="whitespace-pre-wrap font-mono text-sm leading-relaxed text-on-surface bg-surface-container border border-outline-variant/30 p-4 rounded-xl overflow-x-auto max-w-full custom-scrollbar">
            {message.text || "(No Body Content)"}
          </pre>
        )}
      </div>

      {/* Attachments Section */}
      {message.attachments && message.attachments.length > 0 && (
        <div className="pt-6 border-t border-outline-variant/20 space-y-3 page-break-inside-avoid">
          <h3 className="text-xs font-bold text-on-surface-variant uppercase tracking-wider font-label-mono">
            Attachments ({message.attachments.length})
          </h3>
          <div className="flex flex-wrap gap-3">
            {message.attachments.map((att) => (
              <div
                key={att.id}
                onClick={() => handleDownloadAttachment(att)}
                className="flex items-center gap-3 p-3 bg-surface-container-low border border-outline-variant/20 rounded-xl hover:border-primary/50 hover:bg-primary/[0.02] cursor-pointer transition-all max-w-[280px]"
                title={`Click to download ${att.filename}`}
              >
                <MdAttachment className="text-primary text-2xl select-none" />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-on-surface truncate">
                    {att.filename}
                  </p>
                  <p className="text-[10px] text-on-surface-variant/80 font-mono mt-0.5">
                    {formatSize(att.size)}
                  </p>
                </div>
                <MdDownload className="text-on-surface-variant hover:text-primary text-lg select-none" />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
