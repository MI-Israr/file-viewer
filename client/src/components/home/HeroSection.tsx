"use client";

import { useRouter } from "next/navigation";
import { useFileContext } from "@/context/FileContext";
import DropZone from "../shared/DropZone";
import { useScrollAnimation } from "@/hooks/useScrollAnimation";
import {
  resolveGlobalViewerForFile,
  getHeroBadgeViewers,
  getGlobalRoutingExtensions,
} from "@/config/viewerRegistry";
import { reportUnsupportedFormat } from "@/lib/support/reportFormat";
import { trackAppEvent } from "@/lib/analytics/events";

export default function HeroSection() {
  const router = useRouter();
  const { setPendingFile } = useFileContext();
  const topAnim = useScrollAnimation<HTMLDivElement>();
  const cardAnim = useScrollAnimation<HTMLDivElement>();

  // Extract curated hero format badges with dedicated rank and primary highlights
  const heroViewers = getHeroBadgeViewers();
  const extensions = heroViewers.flatMap((v) => {
    return v.routingExtensions.map((ext, idx) => ({
      ext: ext.toUpperCase(),
      primary: Boolean(idx === 0 && v.heroBadgePrimary),
    }));
  });

  const handleFileSelect = async (file: File) => {
    const matchedViewer = await resolveGlobalViewerForFile(file);

    if (matchedViewer) {
      trackAppEvent({
        name: "viewer_click",
        viewerId: matchedViewer.id,
        source: "home",
      });
      setPendingFile(file);
      router.push(matchedViewer.slug);
    } else {
      // The homepage dropzone is the busiest place a visitor discovers a
      // format is missing, which makes it the best signal for what to build.
      reportUnsupportedFormat(file, "dropzone");
      const routingList = getGlobalRoutingExtensions().join(", ");
      alert(`Unsupported file format. Please drop a supported file: ${routingList}`);
    }
  };

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 md:px-8 py-10 md:py-16 lg:py-20">
      {/* Top Header Block */}
      <div
        ref={topAnim.ref}
        className={`space-y-4 max-w-3xl scroll-fade-up ${
          topAnim.isVisible ? "scroll-visible" : ""
        }`}
      >
        <div className="space-y-2">
          <p className="text-xs md:text-sm font-semibold tracking-[0.1em] uppercase text-primary font-mono">
            Free · Private · No Signup
          </p>
          <h1 className="font-sans text-[clamp(2.2rem,1.8rem+2.5vw,3.75rem)] font-bold text-on-surface leading-[1.1] tracking-tight">
            Open files, right in your browser
          </h1>
        </div>

        <p className="text-[18px] md:text-base text-on-surface-variant max-w-2xl leading-relaxed">
          Open and inspect difficult email, database, data, map, document, image,
          developer, finance, and 3D model files directly in your browser without
          installing desktop software.
        </p>
      </div>

      {/* Middle Drop Zone Card */}
      <div
        ref={cardAnim.ref}
        className={`relative group w-full mt-8 md:mt-10 scroll-scale-in ${
          cardAnim.isVisible ? "scroll-visible" : ""
        }`}
      >
        <div className="glass-card rounded-xl p-md md:p-lg relative border border-outline-variant/40 bg-surface-container-low">
          <DropZone
            acceptText="Drop a file"
            subText="Read on this device. Nothing is uploaded, logged, or stored on a server."
            icon="upload_file"
            desktopHint="or drag from your desktop"
            onFileSelect={handleFileSelect}
          />
        </div>
      </div>

      {/* Format Badges Row Below Card */}
      <div className="mt-6 flex flex-wrap gap-2 justify-center max-w-5xl mx-auto">
        {extensions.map((item) => (
          <span
            key={item.ext}
            className={`px-3 py-1 bg-surface-container-low [html.light_&]:bg-white rounded-lg font-mono text-xs border border-outline-variant/30 [html.light_&]:border-[#e6eaf0] shadow-2xs select-none transition-colors ${
              item.primary
                ? "text-primary font-bold"
                : "text-on-surface-variant font-medium"
            }`}
          >
            {item.ext}
          </span>
        ))}
      </div>
    </section>
  );
}
