"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { useScrollAnimation } from "@/hooks/useScrollAnimation";
import { MdArrowForward } from "react-icons/md";

const showcases = [
  {
    label: "Email & Mailboxes",
    title: "Open Email Files Without Outlook",
    description:
      "Read supported Outlook and mailbox formats, inspect message details, search email archives, and work with attachments directly in your browser.",
    darkImgSrc: "/eml-viewer-online-browser-preview-dark.webp",
    lightImgSrc: "/eml-viewer-online-browser-preview-light.webp",
    imgAlt: "Online email viewer displaying message headers, body, and attachments in browser",
    badge: ".MSG · .EML · .MBOX",
    linkHref: "/email-file-viewers",
    linkLabel: "Explore Email Viewers",
    imgFirst: true,
  },
  {
    label: "Database & Structured Data",
    title: "Explore Databases in Your Browser",
    description:
      "Browse supported database tables, schemas, records, and structured data without installing dedicated database software.",
    darkImgSrc: "/sqlite-database-viewer-online-dark.webp",
    lightImgSrc: "/sqlite-database-viewer-online-light.webp",
    imgAlt: "SQLite and database viewer showing tables, schema, and interactive SQL queries",
    badge: ".SQLITE · .MDB · .DBF · .PARQUET · .CSV",
    linkHref: "/database-file-viewers",
    linkLabel: "Browse Database Viewers",
    imgFirst: false,
  },
  {
    label: "Maps & GPS",
    title: "Preview Maps and GPS Data",
    description:
      "View supported GPS routes, tracks, geographic layers, and map data directly in your browser.",
    darkImgSrc: "/viewers-categories-pages-dark.webp",
    lightImgSrc: "/viewers-categories-pages.webp",
    imgAlt: "Technical file viewer hub for inspecting maps, GPS tracks, and diagnostic files",
    badge: ".GPX · .KML · .KMZ · .GEOJSON",
    linkHref: "/map-and-gps-file-viewers",
    linkLabel: "Explore Map & GPS Viewers",
    imgFirst: true,
  },
];

function ShowcaseRow({
  showcase,
}: {
  showcase: (typeof showcases)[0];
  index: number;
}) {
  const anim = useScrollAnimation<HTMLDivElement>();
  const imgAnim = showcase.imgFirst ? "scroll-fade-left" : "scroll-fade-right";
  const textAnim = showcase.imgFirst ? "scroll-fade-right" : "scroll-fade-left";

  return (
    <div ref={anim.ref} className="w-full">
      {/* Mobile Layout - Consistently Image First, Text Second */}
      <div className="md:hidden space-y-5">
        <div className="bg-surface-container rounded-2xl border border-outline-variant/30 w-full aspect-[16/10] relative overflow-hidden shadow-xs">
          <Image
            src={showcase.lightImgSrc}
            alt={showcase.imgAlt}
            fill
            sizes="(max-width: 768px) 100vw, 50vw"
            className="rounded-xl object-cover theme-light-img"
          />
          <Image
            src={showcase.darkImgSrc}
            alt={showcase.imgAlt}
            fill
            sizes="(max-width: 768px) 100vw, 50vw"
            className="rounded-xl object-cover theme-dark-img"
          />
          <div className="absolute top-3 right-3 bg-surface-container-highest/90 backdrop-blur-xs text-primary border border-outline-variant/40 px-2.5 py-1 rounded-md font-mono text-[11px] font-semibold select-none">
            {showcase.badge}
          </div>
        </div>

        <div className="space-y-2.5">
          <span className="text-xs font-bold tracking-wider uppercase text-primary font-mono">
            {showcase.label}
          </span>
          <h3 className="text-xl font-bold text-on-surface leading-snug">
            {showcase.title}
          </h3>
          <p className="text-sm text-on-surface-variant leading-relaxed">
            {showcase.description}
          </p>
          <div className="pt-1">
            <Link
              href={showcase.linkHref}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline group/link"
            >
              <span>{showcase.linkLabel}</span>
              <MdArrowForward className="w-4 h-4 transition-transform group-hover/link:translate-x-1" />
            </Link>
          </div>
        </div>
      </div>

      {/* Desktop / Tablet Layout - Alternating */}
      <div className="hidden md:grid grid-cols-2 gap-8 lg:gap-14 items-center">
        {showcase.imgFirst ? (
          <>
            <div
              className={`order-1 ${imgAnim} ${
                anim.isVisible ? "scroll-visible" : ""
              }`}
            >
              <div className="relative rounded-2xl overflow-hidden glass-card border border-outline-variant/40 p-2 shadow-xs group">
                <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl bg-surface-container">
                  <Image
                    src={showcase.lightImgSrc}
                    alt={showcase.imgAlt}
                    fill
                    sizes="50vw"
                    className="rounded-lg object-cover theme-light-img transition-transform duration-500 group-hover:scale-[1.02]"
                  />
                  <Image
                    src={showcase.darkImgSrc}
                    alt={showcase.imgAlt}
                    fill
                    sizes="50vw"
                    className="rounded-lg object-cover theme-dark-img transition-transform duration-500 group-hover:scale-[1.02]"
                  />
                </div>
                <div className="absolute top-4 right-4 bg-surface-container-highest/90 backdrop-blur-xs text-primary border border-outline-variant/40 px-2.5 py-1 rounded-md font-mono text-xs font-semibold select-none">
                  {showcase.badge}
                </div>
              </div>
            </div>

            <div
              className={`order-2 space-y-4 ${textAnim} ${
                anim.isVisible ? "scroll-visible" : ""
              }`}
            >
              <span className="text-xs font-bold tracking-wider uppercase text-primary font-mono">
                {showcase.label}
              </span>
              <h3 className="text-2xl lg:text-3xl font-bold text-on-surface leading-snug">
                {showcase.title}
              </h3>
              <p className="text-sm lg:text-base text-on-surface-variant leading-relaxed">
                {showcase.description}
              </p>
              <div className="pt-2">
                <Link
                  href={showcase.linkHref}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline group/link"
                >
                  <span>{showcase.linkLabel}</span>
                  <MdArrowForward className="w-4 h-4 transition-transform group-hover/link:translate-x-1" />
                </Link>
              </div>
            </div>
          </>
        ) : (
          <>
            <div
              className={`space-y-4 ${textAnim} ${
                anim.isVisible ? "scroll-visible" : ""
              }`}
            >
              <span className="text-xs font-bold tracking-wider uppercase text-primary font-mono">
                {showcase.label}
              </span>
              <h3 className="text-2xl lg:text-3xl font-bold text-on-surface leading-snug">
                {showcase.title}
              </h3>
              <p className="text-sm lg:text-base text-on-surface-variant leading-relaxed">
                {showcase.description}
              </p>
              <div className="pt-2">
                <Link
                  href={showcase.linkHref}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline group/link"
                >
                  <span>{showcase.linkLabel}</span>
                  <MdArrowForward className="w-4 h-4 transition-transform group-hover/link:translate-x-1" />
                </Link>
              </div>
            </div>

            <div
              className={`${imgAnim} ${
                anim.isVisible ? "scroll-visible" : ""
              }`}
            >
              <div className="relative rounded-2xl overflow-hidden glass-card border border-outline-variant/40 p-2 shadow-xs group">
                <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl bg-surface-container">
                  <Image
                    src={showcase.lightImgSrc}
                    alt={showcase.imgAlt}
                    fill
                    sizes="50vw"
                    className="rounded-lg object-cover theme-light-img transition-transform duration-500 group-hover:scale-[1.02]"
                  />
                  <Image
                    src={showcase.darkImgSrc}
                    alt={showcase.imgAlt}
                    fill
                    sizes="50vw"
                    className="rounded-lg object-cover theme-dark-img transition-transform duration-500 group-hover:scale-[1.02]"
                  />
                </div>
                <div className="absolute top-4 right-4 bg-surface-container-highest/90 backdrop-blur-xs text-primary border border-outline-variant/40 px-2.5 py-1 rounded-md font-mono text-xs font-semibold select-none">
                  {showcase.badge}
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default function BuiltForDifficultFilesSection() {
  const headerAnim = useScrollAnimation<HTMLDivElement>();

  return (
    <section
      id="difficult-formats"
      className="py-[48px] bg-surface transition-colors duration-300 border-t border-outline-variant/20"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-8">
        {/* Centered Section Intro (No Eyebrow) */}
        <div
          ref={headerAnim.ref}
          className={`text-center max-w-2xl mx-auto mb-12 md:mb-16 scroll-fade-up ${
            headerAnim.isVisible ? "scroll-visible" : ""
          }`}
        >
          <h2 className="font-display-lg text-[clamp(1.85rem,1.4rem+2vw,2.5rem)] font-bold tracking-tight text-on-surface leading-tight">
            Built for Difficult File Formats
          </h2>
          <p className="mt-3 text-sm md:text-base text-on-surface-variant leading-relaxed">
            Open specialized files without installing the software normally required
            to work with them.
          </p>
        </div>

        {/* Showcases List */}
        <div className="space-y-12 md:space-y-16">
          {showcases.map((showcase, i) => (
            <ShowcaseRow key={showcase.title} showcase={showcase} index={i} />
          ))}
        </div>
      </div>
    </section>
  );
}
