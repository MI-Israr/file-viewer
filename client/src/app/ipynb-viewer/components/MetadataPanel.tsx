"use client";

import { useState, useMemo } from "react";
import {
  MdContentCopy,
  MdCheck,
  MdSearch,
  MdExpandMore,
  MdExpandLess,
} from "react-icons/md";
import type { ParsedNotebook } from "../types";
import { MAX_METADATA_DEPTH, MAX_METADATA_NODES } from "../constants";

interface MetadataPanelProps {
  notebook: ParsedNotebook;
}

export default function MetadataPanel({ notebook }: MetadataPanelProps) {
  const [copied, setCopied] = useState(false);
  const [search, setSearch] = useState("");
  const metadataJson = useMemo(
    () => JSON.stringify(notebook.metadata, null, 2),
    [notebook.metadata],
  );

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(metadataJson);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard not available
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-bold text-on-surface">Notebook Metadata</h3>
        <button
          onClick={handleCopy}
          className="text-xs text-on-surface-variant hover:text-primary transition-colors border-0 bg-transparent cursor-pointer flex items-center gap-1"
          aria-label="Copy metadata"
        >
          {copied ? (
            <MdCheck className="text-sm" />
          ) : (
            <MdContentCopy className="text-sm" />
          )}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>

      {/* Search */}
      <div className="relative">
        <MdSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant text-base" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search metadata..."
          className="w-full bg-surface-container border border-outline-variant text-on-surface text-sm rounded-lg py-2 pl-9 pr-3 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
          aria-label="Search metadata"
        />
      </div>

      {/* JSON tree */}
      <div className="bg-surface-container border border-outline-variant/30 rounded-xl p-4 overflow-x-auto custom-scrollbar">
        <div className="min-w-fit">
          <JsonTree
            data={notebook.metadata}
            search={search}
            depth={0}
            nodeCount={{ count: 0 }}
          />
        </div>
      </div>
    </div>
  );
}

interface JsonTreeProps {
  data: unknown;
  search: string;
  depth: number;
  nodeCount: { count: number };
  keyName?: string;
}

function JsonTree({ data, search, depth, nodeCount, keyName }: JsonTreeProps) {
  const [collapsed, setCollapsed] = useState(false);

  if (depth > MAX_METADATA_DEPTH) {
    return (
      <span className="text-amber-500 text-xs italic">
        [Max depth reached - value truncated]
      </span>
    );
  }

  if (nodeCount.count > MAX_METADATA_NODES) {
    return (
      <span className="text-amber-500 text-xs italic">
        [Max node count reached - remaining values truncated]
      </span>
    );
  }

  const matchesSearch = (text: string): boolean => {
    if (!search) return true;
    return text.toLowerCase().includes(search.toLowerCase());
  };

  if (data === null) {
    return (
      <span className="text-on-surface-variant font-mono text-xs">null</span>
    );
  }

  if (typeof data === "string") {
    return (
      <span className={matchesSearch(data) ? "" : "opacity-30"}>
        <span className="text-amber-600 dark:text-amber-400 font-mono text-xs">
          &quot;{data}&quot;
        </span>
      </span>
    );
  }

  if (typeof data === "number") {
    return (
      <span className="text-blue-600 dark:text-blue-400 font-mono text-xs">
        {data}
      </span>
    );
  }

  if (typeof data === "boolean") {
    return (
      <span className="text-purple-600 dark:text-purple-400 font-mono text-xs">
        {String(data)}
      </span>
    );
  }

  if (Array.isArray(data)) {
    nodeCount.count++;
    if (data.length === 0) {
      return (
        <span className="text-on-surface-variant font-mono text-xs">[]</span>
      );
    }
    return (
      <div>
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="border-0 bg-transparent cursor-pointer text-on-surface-variant hover:text-primary inline-flex items-center gap-1"
          aria-expanded={!collapsed}
        >
          {collapsed ? (
            <MdExpandMore className="text-sm" />
          ) : (
            <MdExpandLess className="text-sm" />
          )}
          <span className="font-mono text-xs">[{data.length}]</span>
        </button>
        {!collapsed && (
          <div className="ml-4 border-l border-outline-variant/20 pl-2">
            {data.map((item, idx) => (
              <div key={idx} className="py-0.5">
                <JsonTree
                  data={item}
                  search={search}
                  depth={depth + 1}
                  nodeCount={nodeCount}
                  keyName={String(idx)}
                />
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  if (typeof data === "object") {
    nodeCount.count++;
    const keys = Object.keys(data as Record<string, unknown>);
    if (keys.length === 0) {
      return (
        <span className="text-on-surface-variant font-mono text-xs">
          {"{}"}
        </span>
      );
    }
    return (
      <div>
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="border-0 bg-transparent cursor-pointer text-on-surface-variant hover:text-primary inline-flex items-center gap-1"
          aria-expanded={!collapsed}
        >
          {collapsed ? (
            <MdExpandMore className="text-sm" />
          ) : (
            <MdExpandLess className="text-sm" />
          )}
          {keyName && (
            <span
              className={`font-mono text-xs ${matchesSearch(keyName) ? "text-teal-600 dark:text-teal-400" : "opacity-30"}`}
            >
              &quot;{keyName}&quot;:
            </span>
          )}
          <span className="font-mono text-xs">{"{"}</span>
        </button>
        {!collapsed && (
          <div className="ml-4 border-l border-outline-variant/20 pl-2">
            {keys.map((key) => (
              <div key={key} className="py-0.5">
                <span
                  className={`font-mono text-xs ${matchesSearch(key) ? "text-teal-600 dark:text-teal-400" : "opacity-30"}`}
                >
                  &quot;{key}&quot;:
                </span>{" "}
                <JsonTree
                  data={(data as Record<string, unknown>)[key]}
                  search={search}
                  depth={depth + 1}
                  nodeCount={nodeCount}
                  keyName={key}
                />
              </div>
            ))}
          </div>
        )}
        {collapsed && <span className="font-mono text-xs">{"}"}</span>}
      </div>
    );
  }

  return <span className="font-mono text-xs">{String(data)}</span>;
}
