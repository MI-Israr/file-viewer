"use client";

/**
 * BlogSearch: accessible article search input. Filters are handled by the
 * parent BlogExplorer; this component only emits query changes.
 */

import SearchBar from "@/components/shared/SearchBar";

interface BlogSearchProps {
  value: string;
  onChange: (value: string) => void;
  resultCount?: number;
  totalCount?: number;
}

export default function BlogSearch({
  value,
  onChange,
}: BlogSearchProps) {
  return (
    <div className="w-full max-w-3xl relative mt-4 md:mt-8">
      <SearchBar
        id="blog-search"
        value={value}
        onChange={onChange}
        placeholder="Search file guides..."
        ariaLabel="Search file guides"
      />
    </div>
  );
}
