"use client";

import { useState, useMemo } from "react";
import { MdContentCopy, MdCheck, MdExpandMore, MdCode } from "react-icons/md";
import type { NotebookCell, NormalizedOutput } from "../types";
import OutputRenderer from "./OutputRenderer";

interface CodeCellProps {
  cell: NotebookCell;
  cellNumber: number;
  language: string;
  collapsed: boolean;
  showCode: boolean;
  showOutputs: boolean;
  onToggleCollapse: () => void;
  searchQuery?: string;
}

export default function CodeCell({
  cell,
  cellNumber,
  language,
  collapsed,
  showCode,
  showOutputs,
  onToggleCollapse,
  searchQuery,
}: CodeCellProps) {
  const [copied, setCopied] = useState(false);
  const [sourceCollapsed, setSourceCollapsed] = useState(false);

  const executionCount = cell.executionCount;
  const execLabel =
    executionCount === null || executionCount === undefined
      ? " "
      : `[${executionCount}]`;

  const lines = useMemo(() => cell.source.split("\n"), [cell.source]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(cell.source);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard not available
    }
  };

  // Simple syntax highlighting using regex tokenization
  // This is a lightweight approach that avoids external dependencies.
  // It does not send code to any external API.
  const highlightedLines = useMemo(() => {
    return lines.map((line) => highlightLine(line, language));
  }, [lines, language]);

  return (
    <div
      id={cell.id}
      className="border-l-4 border-green-500/40 dark:border-green-400/40 bg-surface-container-lowest [html.light_&]:bg-white rounded-r-lg"
      aria-label={`Code cell ${cellNumber}${executionCount != null ? `, execution count ${executionCount}` : ""}`}
    >
      {/* Cell header */}
      <div className="flex items-center justify-between px-3 py-1.5 border-b border-outline-variant/20">
        <div className="flex items-center gap-2">
          <button
            onClick={onToggleCollapse}
            className="text-xs font-bold text-on-surface-variant uppercase tracking-wider hover:text-primary transition-colors border-0 bg-transparent cursor-pointer flex items-center gap-1"
            aria-expanded={!collapsed}
            aria-label={collapsed ? "Expand cell" : "Collapse cell"}
          >
            <svg
              className={`w-3 h-3 transition-transform ${collapsed ? "rotate-0" : "rotate-90"}`}
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
            >
              <polyline points="9 18 15 12 9 6" />
            </svg>
            <span className="bg-green-500/10 text-green-600 dark:text-green-400 px-2 py-0.5 rounded-full">
              Code [{cellNumber}] {execLabel}
            </span>
          </button>
          <span className="text-[10px] text-on-surface-variant/60 font-mono uppercase">
            {language}
          </span>
          {cell.warnings.length > 0 && (
            <span
              className="text-amber-500 text-xs"
              title={cell.warnings.join(", ")}
            >
              ⚠
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setSourceCollapsed(!sourceCollapsed)}
            className="text-xs text-on-surface-variant hover:text-primary transition-colors border-0 bg-transparent cursor-pointer"
            aria-label={sourceCollapsed ? "Show source" : "Hide source"}
            title={sourceCollapsed ? "Show source" : "Hide source"}
          >
            <MdCode className="text-sm" />
          </button>
          <button
            onClick={handleCopy}
            className="text-xs text-on-surface-variant hover:text-primary transition-colors border-0 bg-transparent cursor-pointer flex items-center gap-1"
            aria-label="Copy code"
          >
            {copied ? (
              <MdCheck className="text-sm" />
            ) : (
              <MdContentCopy className="text-sm" />
            )}
            {copied ? "Copied" : "Copy"}
          </button>
        </div>
      </div>

      {!collapsed && (
        <>
          {/* Code source */}
          {showCode && !sourceCollapsed && (
            <div className="overflow-x-auto bg-surface-container-low dark:bg-[#1e1e1e] [html.light_&]:bg-[#f8f8f8]">
              <pre className="text-xs font-mono leading-relaxed p-3 m-0">
                <code>
                  {highlightedLines.map((tokens, lineIdx) => (
                    <div key={lineIdx} className="flex">
                      <span className="text-on-surface-variant/40 select-none w-8 text-right pr-3 shrink-0">
                        {lineIdx + 1}
                      </span>
                      <span className="flex-1 whitespace-pre">
                        {tokens.map((tok, tokIdx) => (
                          <span key={tokIdx} className={tok.className}>
                            {tok.text}
                          </span>
                        ))}
                      </span>
                    </div>
                  ))}
                </code>
              </pre>
            </div>
          )}

          {/* Outputs */}
          {showOutputs && cell.outputs && cell.outputs.length > 0 && (
            <div className="border-t border-outline-variant/20">
              {cell.outputs.map((output, outIdx) => (
                <OutputRenderer
                  key={outIdx}
                  output={output}
                  cellNumber={cellNumber}
                  outputIndex={outIdx}
                  searchQuery={searchQuery}
                />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}

interface Token {
  text: string;
  className: string;
}

/**
 * Lightweight regex-based syntax highlighting.
 * Does not use eval or new Function. Does not send code to any API.
 * Supports common keywords for Python, R, Julia, SQL, JavaScript, etc.
 */
function highlightLine(line: string, language: string): Token[] {
  if (!line) return [{ text: " ", className: "" }];

  const lang = language.toLowerCase();
  const tokens: Token[] = [];

  // Define keyword sets per language
  const keywords = getKeywords(lang);
  const commentChar = getCommentChar(lang);

  // Check for full-line comment
  const trimmed = line.trimStart();
  if (commentChar && trimmed.startsWith(commentChar)) {
    return [
      { text: line, className: "text-green-600 dark:text-green-400 italic" },
    ];
  }

  // Tokenize: strings, numbers, keywords, identifiers, operators
  let remaining = line;
  let inString: string | null = null;

  while (remaining.length > 0) {
    // String handling
    if (inString) {
      const endIdx = remaining.indexOf(inString);
      if (endIdx === -1) {
        tokens.push({
          text: remaining,
          className: "text-amber-600 dark:text-amber-400",
        });
        break;
      }
      tokens.push({
        text: remaining.slice(0, endIdx + 1),
        className: "text-amber-600 dark:text-amber-400",
      });
      remaining = remaining.slice(endIdx + 1);
      inString = null;
      continue;
    }

    // Check for string start
    if (remaining[0] === '"' || remaining[0] === "'") {
      inString = remaining[0];
      tokens.push({
        text: remaining[0],
        className: "text-amber-600 dark:text-amber-400",
      });
      remaining = remaining.slice(1);
      continue;
    }

    // Comment inline
    if (commentChar && remaining.startsWith(commentChar)) {
      tokens.push({
        text: remaining,
        className: "text-green-600 dark:text-green-400 italic",
      });
      break;
    }

    // Numbers
    const numMatch = remaining.match(/^\d+\.?\d*/);
    if (numMatch) {
      tokens.push({
        text: numMatch[0],
        className: "text-blue-600 dark:text-blue-400",
      });
      remaining = remaining.slice(numMatch[0].length);
      continue;
    }

    // Identifiers / keywords
    const idMatch = remaining.match(/^[a-zA-Z_]\w*/);
    if (idMatch) {
      const word = idMatch[0];
      if (keywords.includes(word)) {
        tokens.push({
          text: word,
          className: "text-purple-600 dark:text-purple-400 font-semibold",
        });
      } else if (/^[A-Z]/.test(word)) {
        tokens.push({
          text: word,
          className: "text-teal-600 dark:text-teal-400",
        });
      } else {
        tokens.push({ text: word, className: "" });
      }
      remaining = remaining.slice(word.length);
      continue;
    }

    // Operators and punctuation
    const opMatch = remaining.match(/^[+\-*/%=<>!&|^~@]+/);
    if (opMatch) {
      tokens.push({
        text: opMatch[0],
        className: "text-pink-600 dark:text-pink-400",
      });
      remaining = remaining.slice(opMatch[0].length);
      continue;
    }

    // Default: single character
    tokens.push({ text: remaining[0], className: "" });
    remaining = remaining.slice(1);
  }

  return tokens;
}

function getKeywords(lang: string): string[] {
  const common = [
    "def",
    "class",
    "if",
    "else",
    "elif",
    "for",
    "while",
    "return",
    "import",
    "from",
    "as",
    "try",
    "except",
    "finally",
    "with",
    "lambda",
    "yield",
    "global",
    "nonlocal",
    "pass",
    "break",
    "continue",
    "True",
    "False",
    "None",
    "and",
    "or",
    "not",
    "in",
    "is",
    "assert",
    "del",
    "raise",
    "async",
    "await",
  ];
  const r = [
    "function",
    "if",
    "else",
    "for",
    "while",
    "return",
    "library",
    "require",
    "TRUE",
    "FALSE",
    "NULL",
    "NA",
    "in",
    "break",
    "next",
  ];
  const julia = [
    "function",
    "if",
    "else",
    "elseif",
    "for",
    "while",
    "return",
    "using",
    "import",
    "module",
    "struct",
    "mutable",
    "begin",
    "end",
    "do",
    "let",
    "try",
    "catch",
    "finally",
    "throw",
    "true",
    "false",
    "nothing",
    "abstract",
    "type",
  ];
  const sql = [
    "SELECT",
    "FROM",
    "WHERE",
    "INSERT",
    "UPDATE",
    "DELETE",
    "CREATE",
    "TABLE",
    "DROP",
    "ALTER",
    "JOIN",
    "LEFT",
    "RIGHT",
    "INNER",
    "OUTER",
    "ON",
    "AS",
    "GROUP",
    "BY",
    "ORDER",
    "HAVING",
    "LIMIT",
    "OFFSET",
    "UNION",
    "ALL",
    "DISTINCT",
    "AND",
    "OR",
    "NOT",
    "NULL",
    "IS",
    "IN",
    "BETWEEN",
    "LIKE",
    "CASE",
    "WHEN",
    "THEN",
    "ELSE",
    "END",
    "COUNT",
    "SUM",
    "AVG",
    "MIN",
    "MAX",
  ];
  const js = [
    "function",
    "const",
    "let",
    "var",
    "if",
    "else",
    "for",
    "while",
    "return",
    "import",
    "export",
    "from",
    "default",
    "class",
    "extends",
    "new",
    "try",
    "catch",
    "finally",
    "throw",
    "typeof",
    "instanceof",
    "async",
    "await",
    "yield",
    "true",
    "false",
    "null",
    "undefined",
    "this",
    "super",
    "break",
    "continue",
    "switch",
    "case",
    "do",
  ];

  switch (lang) {
    case "python":
      return common;
    case "r":
      return r;
    case "julia":
      return julia;
    case "sql":
      return sql;
    case "javascript":
    case "js":
    case "typescript":
    case "ts":
      return js;
    default:
      return common;
  }
}

function getCommentChar(lang: string): string {
  switch (lang) {
    case "sql":
      return "--";
    case "r":
    case "julia":
    case "python":
    case "javascript":
    case "js":
    case "typescript":
    case "ts":
    case "bash":
    case "shell":
    case "sh":
      return "#";
    default:
      return "#";
  }
}
