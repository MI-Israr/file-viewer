"use client";

import { MdWarning } from "react-icons/md";
import type { ParsedNotebook } from "../types";
import { UNSUPPORTED_VERSION_MESSAGE } from "../constants";

interface NotebookWarningsProps {
  notebook: ParsedNotebook;
}

export default function NotebookWarnings({ notebook }: NotebookWarningsProps) {
  if (!notebook.versionSupported && notebook.warnings.length === 0) {
    return (
      <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-700 rounded-xl p-4">
        <div className="flex items-start gap-2">
          <MdWarning className="text-amber-500 text-xl shrink-0 mt-0.5" />
          <div>
            <h4 className="text-sm font-bold text-amber-800 dark:text-amber-400 mb-1">
              Unsupported notebook format
            </h4>
            <p className="text-xs text-amber-700 dark:text-amber-500">
              {UNSUPPORTED_VERSION_MESSAGE}
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (notebook.warnings.length === 0) return null;

  return (
    <div className="space-y-2">
      {!notebook.versionSupported && (
        <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-700 rounded-xl p-4">
          <div className="flex items-start gap-2">
            <MdWarning className="text-amber-500 text-xl shrink-0 mt-0.5" />
            <div>
              <h4 className="text-sm font-bold text-amber-800 dark:text-amber-400 mb-1">
                Unsupported notebook format
              </h4>
              <p className="text-xs text-amber-700 dark:text-amber-500">
                {UNSUPPORTED_VERSION_MESSAGE}
              </p>
            </div>
          </div>
        </div>
      )}
      <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-700 rounded-xl p-4">
        <h4 className="text-sm font-bold text-amber-800 dark:text-amber-400 mb-2">
          Warnings ({notebook.warnings.length})
        </h4>
        <ul className="space-y-1 text-xs text-amber-700 dark:text-amber-500">
          {notebook.warnings.map((w, idx) => (
            <li key={idx} className="flex items-start gap-1.5">
              <span className="shrink-0">•</span>
              <span>{w}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
