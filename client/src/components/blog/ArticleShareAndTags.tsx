"use client";

import React, { useState } from "react";
import Link from "next/link";
import { FaXTwitter, FaLinkedinIn, FaLink, FaCheck } from "react-icons/fa6";
import { resolveViewers } from "@/lib/blog/blogViewerResolver";

interface ArticleShareAndTagsProps {
  title: string;
  slug: string;
  viewerIds: readonly string[];
}

export default function ArticleShareAndTags({
  title,
  slug,
  viewerIds,
}: ArticleShareAndTagsProps) {
  const [copied, setCopied] = useState(false);
  const url = `https://fileviewerhub.com/blog/${slug}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error("Failed to copy url:", err);
    }
  };

  const xShareUrl = `https://twitter.com/intent/tweet?url=${encodeURIComponent(
    url
  )}&text=${encodeURIComponent(title)}`;
  const linkedInShareUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(
    url
  )}`;

  // Resolve viewer ids to actual viewers to create functional tags
  const tags = resolveViewers(viewerIds);

  return (
    <div className="flex flex-col sm:flex-row gap-6 sm:items-center justify-between border-t border-outline-variant/30 pt-6 mt-10">
      {/* Share Section */}
      <div className="flex items-center gap-4">
        <span className="text-sm font-semibold text-on-surface-variant font-sans">
          Share:
        </span>
        <div className="flex items-center gap-2">
          <a
            href={xShareUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Share on X (Twitter)"
            className="grid place-items-center w-9 h-9 rounded-full bg-surface-container hover:bg-surface-container-high text-on-surface-variant hover:text-on-surface transition-colors focus:outline-none focus:ring-2 focus:ring-primary/40"
          >
            <FaXTwitter size={16} />
          </a>
          <a
            href={linkedInShareUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Share on LinkedIn"
            className="grid place-items-center w-9 h-9 rounded-full bg-surface-container hover:bg-surface-container-high text-on-surface-variant hover:text-on-surface transition-colors focus:outline-none focus:ring-2 focus:ring-primary/40"
          >
            <FaLinkedinIn size={16} />
          </a>
          <button
            onClick={handleCopy}
            aria-label="Copy link"
            className="grid place-items-center w-9 h-9 rounded-full bg-surface-container hover:bg-surface-container-high text-on-surface-variant hover:text-on-surface transition-colors focus:outline-none focus:ring-2 focus:ring-primary/40"
          >
            {copied ? (
              <FaCheck size={16} className="text-primary" />
            ) : (
              <FaLink size={16} />
            )}
          </button>
        </div>
      </div>

      {/* Tags Section */}
      {tags.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          {tags.map((viewer) => (
            <Link
              key={viewer.id}
              href={viewer.route}
              className="inline-flex items-center px-3 py-1.5 text-xs font-semibold text-primary bg-primary/10 hover:bg-primary/20 rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-primary/40 no-underline"
              title={`Open ${viewer.name}`}
            >
              #{viewer.extension ? viewer.extension.replace(".", "") : viewer.id}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
