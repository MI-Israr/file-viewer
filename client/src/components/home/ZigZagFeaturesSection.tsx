"use client";

import Image from "next/image";
import { useScrollAnimation } from "@/hooks/useScrollAnimation";

const features = [
  {
    label: "Cross-Platform",
    labelColor: "text-primary",
    titleDesktop: "Open Outlook files on Mac without Office",
    titleMobile: "Your boss sends a .msg file and you are on a Mac",
    descriptionDesktop:
      "Received an .msg file and can't open it? Just drop it into FileViewerHub. Our engine extracts the body, metadata, and attachments instantly for native viewing on any device.",
    descriptionMobile:
      "Don't let legacy formats slow you down. Preview Microsoft Outlook messages instantly without needing an Outlook license or a Windows machine. Perfect for fast-paced agencies.",
    darkImgSrc: "/eml-viewer-online-browser-preview-dark.webp",
    lightImgSrc: "/eml-viewer-online-browser-preview-light.webp",
    imgAlt: "Online MSG viewer displaying Outlook email content and attachments in the browser",
    badge: ".MSG",
    imgFirst: true,
  },

  {
    label: "Mail & Archive",
    labelColor: "text-primary",
    titleDesktop: "Read .mbox archives and .eml messages easily",
    titleMobile: "Open large email archives and contact lists instantly",
    descriptionDesktop:
      "Scan and index large mailboxes, view email bodies in clean sandboxed frames, and extract attachments. Also supports vCard (.vcf) contacts parser with smart filters.",
    descriptionMobile:
      "Browse email folders and contact address books directly in your browser. Zero server lag, fast client-side indexing, and automatic attachments download.",
    darkImgSrc: "/mbox-email-archive-viewer-dark.webp",
    lightImgSrc: "/mbox-email-archive-viewer-light.webp",
    imgAlt: "MBOX email archive viewer showing searchable mailbox messages in FileViewerHub",
    badge: ".MBOX / .EML / .VCF",
    imgFirst: false,
  },
  {
    label: "Database Explorer",
    labelColor: "text-primary",
    titleDesktop: "Open SQLite database files instantly in your browser",
    titleMobile: "Open and read database files instantly",
    descriptionDesktop:
      "Inspect tables, browse records using virtualized grids, and execute custom SQL statements locally. Your database is mounted client-side via WebAssembly for enhanced privacy.",
    descriptionMobile:
      "Browse SQLite tables and run queries client-side with zero setup. No server uploads, no data leaks, pure in-browser performance.",
    darkImgSrc: "/sqlite-database-viewer-online-dark.webp",
    lightImgSrc: "/sqlite-database-viewer-online-light.webp",
    imgAlt: "SQLite database viewer showing tables and SQL query results in the browser",
    badge: ".SQLITE / .DB",
    imgFirst: true,
  },
];

function FeatureRow({
  feature,
  index,
}: {
  feature: (typeof features)[0];
  index: number;
}) {
  const anim = useScrollAnimation<HTMLDivElement>();
  const imgAnim = feature.imgFirst ? "scroll-fade-left" : "scroll-fade-right";
  const textAnim = feature.imgFirst ? "scroll-fade-right" : "scroll-fade-left";

  return (
    <div ref={anim.ref} className="w-full">
      {/* Mobile Layout (centered text on top, square image card on bottom, visible on mobile) */}
      <div className="md:hidden max-w-7xl mx-auto px-margin-mobile grid grid-cols-1 gap-12 items-center reveal animate-fade-up">
        {/* Text Container */}
        <div className="space-y-4">
          <h2 className="font-headline-md text-headline-md text-on-surface">
            {feature.titleMobile}
          </h2>
          <p className="font-body-md text-body-md text-on-surface-variant">
            {feature.descriptionMobile}
          </p>
        </div>

        {/* Image Container (Aspect Square) */}
        <div>
          <div className="bg-surface-container rounded-2xl border border-outline-variant/30 w-full aspect-square relative overflow-hidden">
            {/* Light Mode Image */}
            <Image
              src={feature.lightImgSrc}
              alt={feature.imgAlt}
              fill
              sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
              priority={true}
              className="rounded-xl object-cover opacity-60 grayscale hover:grayscale-0 transition-all duration-700 select-none theme-light-img"
            />
            {/* Dark Mode Image */}
            <Image
              src={feature.darkImgSrc}
              alt={feature.imgAlt}
              fill
              sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
              priority={true}
              className="rounded-xl object-cover opacity-60 grayscale hover:grayscale-0 transition-all duration-700 select-none theme-dark-img"
            />
            <div className="absolute top-4 right-4 bg-primary text-on-primary px-3 py-1 rounded font-label-mono text-label-mono select-none">
              {feature.badge}
            </div>
          </div>
        </div>
      </div>

      <div className="hidden md:grid max-w-7xl mx-auto px-margin-desktop grid-cols-2 gap-2xl items-center">
        {feature.imgFirst ? (
          <>

            <div
              className={`order-2 md:order-1 ${imgAnim} ${anim.isVisible ? "scroll-visible" : ""
                }`}
            >
              <div className="relative rounded-xl overflow-hidden glass-card border border-outline-variant p-2">

                <Image
                  src={feature.lightImgSrc}
                  alt={feature.imgAlt}
                  width={640}
                  height={360}
                  sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                  priority={true}
                  className="rounded-lg w-full h-auto object-cover theme-light-img"
                />
                <Image
                  src={feature.darkImgSrc}
                  alt={feature.imgAlt}
                  width={640}
                  height={360}
                  sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                  priority={true}
                  className="rounded-lg w-full h-auto object-cover theme-dark-img"
                />
              </div>
            </div>
            <div
              className={`order-1 md:order-2 space-y-md ${textAnim} ${anim.isVisible ? "scroll-visible" : ""
                }`}
            >
              <span
                className={`${feature.labelColor} font-label-mono text-label-mono uppercase tracking-widest`}
              >
                {feature.label}
              </span>
              <h2 className="font-headline-md text-headline-md text-on-surface">
                {feature.titleDesktop}
              </h2>
              <p className="font-body-lg text-on-surface-variant">
                {feature.descriptionDesktop}
              </p>
            </div>
          </>
        ) : (
          <>
            <div
              className={`space-y-md ${textAnim} ${anim.isVisible ? "scroll-visible" : ""
                }`}
            >
              <span
                className={`${feature.labelColor} font-label-mono text-label-mono uppercase tracking-widest`}
              >
                {feature.label}
              </span>
              <h2 className="font-headline-md text-headline-md text-on-surface">
                {feature.titleDesktop}
              </h2>
              <p className="font-body-lg text-on-surface-variant">
                {feature.descriptionDesktop}
              </p>
            </div>
            <div
              className={`${imgAnim} ${anim.isVisible ? "scroll-visible" : ""}`}
            >
              <div className="relative rounded-xl overflow-hidden glass-card border border-outline-variant p-2">

                <Image
                  src={feature.lightImgSrc}
                  alt={feature.imgAlt}
                  width={640}
                  height={360}
                  sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                  priority={true}
                  className="rounded-lg w-full h-auto object-cover theme-light-img"
                />
                <Image
                  src={feature.darkImgSrc}
                  alt={feature.imgAlt}
                  width={640}
                  height={360}
                  sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                  priority={true}
                  className="rounded-lg w-full h-auto object-cover theme-dark-img"
                />
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default function ZigZagFeaturesSection() {
  return (
    <section className="py-[36px] md:py-12 space-y-24 md:space-y-2xl">
      {features.map((feature, i) => (
        <FeatureRow key={feature.titleDesktop} feature={feature} index={i} />
      ))}
    </section>
  );
}
