"use client";

import React from "react";
import { useScrollAnimation } from "@/hooks/useScrollAnimation";

interface FinalCtaSectionProps {
  title?: string;
  subtitle?: string;
  buttonText?: string;
  onButtonClick?: () => void;
}

export default function FinalCtaSection({
  title = "Stop the Software Struggle.",
  subtitle = "Open a supported file without installing another app.",
  buttonText = "Open a File",
  onButtonClick,
}: FinalCtaSectionProps) {
  const section = useScrollAnimation<HTMLElement>();

  const handleButtonClick = () => {
    if (onButtonClick) {
      onButtonClick();
    } else {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  return (
    <section
      ref={section.ref}
      className="max-w-7xl mx-auto px-4 sm:px-6 md:px-8 py-[48px]"
    >
      <div
        className={`bg-gradient-to-br from-[#00c9a7] to-[#009179] rounded-3xl md:rounded-2xl py-10 px-6 md:p-14 text-on-primary-container text-center space-y-5 md:space-y-6 relative overflow-hidden scroll-scale-in ${
          section.isVisible ? "scroll-visible glow-pulse" : ""
        }`}
      >
        <div className="hidden md:block absolute top-0 right-0 w-64 h-64 bg-white/20 blur-3xl rounded-full -mr-32 -mt-32 pointer-events-none"></div>

        <h2 className="font-display-lg text-[28px] sm:text-[34px] md:text-display-lg font-bold relative z-10 max-w-2xl md:max-w-3xl mx-auto leading-tight text-on-primary-container [html.light_&]:text-[#f5f7f6]">
          {title}
        </h2>

        <p className="font-sans text-sm md:text-lg font-medium text-on-primary-container/90 leading-relaxed max-w-xl mx-auto relative z-10 [html.light_&]:text-[#f5f7f6]/90">
          {subtitle}
        </p>

        <div className="pt-2 relative z-10">
          <button
            onClick={handleButtonClick}
            className="bg-on-primary-container hover:bg-[#00382d]/90 text-primary-container py-3 px-7 md:py-3.5 md:px-8 rounded-xl font-button-text text-sm md:text-base font-bold active:scale-[0.98] transition-all shadow-lg cursor-pointer inline-block border-none [html.light_&]:bg-[#f5f7f6] [html.light_&]:hover:bg-[#f5f7f6]/95 [html.light_&]:text-[#004e40]"
          >
            {buttonText}
          </button>
        </div>
      </div>
    </section>
  );
}
