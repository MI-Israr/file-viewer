"use client";

import React from "react";

interface SecurityNoteProps {
  title?: string;
  text: string;
}

export default function SecurityNote({ title = "Security note", text }: SecurityNoteProps) {
  return (
    <div className="bg-orange-500/10 border-l-4 border-orange-500 rounded-r-xl p-5 md:p-6 mt-4">
      <div className="text-orange-500 font-bold text-sm uppercase tracking-wider mb-2 m-0 font-sans">
        {title}
      </div>
      <p className="text-on-surface-variant text-sm md:text-base leading-relaxed m-0">
        {text}
      </p>
    </div>
  );
}
