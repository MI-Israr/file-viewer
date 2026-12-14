"use client";

import { useTheme } from "./ThemeProvider";

import { MdDarkMode, MdLightMode } from "react-icons/md";

export default function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();

  return (
    <button
      id="theme-toggle"
      onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
      className="relative p-2 rounded-lg text-on-surface-variant hover:text-primary hover:bg-surface-container-high/50 transition-all duration-200 cursor-pointer"
      title={resolvedTheme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
      aria-label={resolvedTheme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
    >
      {resolvedTheme === "dark" ? (
        <MdDarkMode className="text-xl" />
      ) : (
        <MdLightMode className="text-xl" />
      )}
    </button>
  );
}
