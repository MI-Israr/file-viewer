"use client";

import React, { forwardRef } from "react";
import { MdSearch, MdClose } from "react-icons/md";

export interface SearchBarProps {
  id?: string;
  name?: string;
  value: string;
  onChange: (value: string) => void;
  onClear?: () => void;
  placeholder?: string;
  ariaLabel?: string;
  autoFocus?: boolean;
  className?: string;
  containerClassName?: string;
}

/**
 * Reusable SearchBar component with clean pill styling, search icon,
 * clear button, and accessible keyboard/focus interactions.
 */
const SearchBar = forwardRef<HTMLInputElement, SearchBarProps>(function SearchBar(
  {
    id,
    name,
    value,
    onChange,
    onClear,
    placeholder = "Search...",
    ariaLabel = "Search",
    autoFocus,
    className = "",
    containerClassName = "w-full relative",
  },
  ref
) {
  const handleClear = () => {
    if (onClear) {
      onClear();
    } else {
      onChange("");
    }
  };

  return (
    <div className={`relative ${containerClassName}`.trim()}>
      {id && (
        <label htmlFor={id} className="sr-only">
          {ariaLabel}
        </label>
      )}
      <MdSearch
        className="absolute left-4 top-1/2 -translate-y-1/2 text-on-surface-variant text-xl pointer-events-none select-none"
        aria-hidden="true"
      />
      <input
        ref={ref}
        id={id}
        name={name}
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={ariaLabel}
        autoFocus={autoFocus}
        className={`w-full bg-surface-container [html.light_&]:bg-white border border-outline-variant/30 [html.light_&]:border-[#e6eaf0] text-on-surface placeholder:text-on-surface-variant/60 font-sans text-base rounded-2xl py-4 pl-12 pr-12 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary shadow-sm transition-all ${className}`.trim()}
      />
      {value && (
        <button
          type="button"
          onClick={handleClear}
          className="absolute right-4 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-primary transition-colors cursor-pointer border-0 bg-transparent flex p-1"
          aria-label="Clear search"
          title="Clear search"
        >
          <MdClose className="text-xl" aria-hidden="true" />
        </button>
      )}
    </div>
  );
});

export default SearchBar;
