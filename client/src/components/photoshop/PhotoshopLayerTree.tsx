"use client";

/**
 * Hierarchical layer tree for the shared Photoshop viewer family.
 * Renders groups as collapsible folders and pixel layers as selectable
 * rows. Selection triggers lazy per-layer preview decoding in the worker.
 */

import { useState } from "react";
import type { PhotoshopLayerInfo } from "@/lib/photoshop/photoshopTypes";
import {
  MdFolder,
  MdFolderOpen,
  MdVisibility,
  MdVisibilityOff,
  MdTextFields,
  MdSmartButton,
  MdLayers,
} from "react-icons/md";

export interface PhotoshopLayerTreeProps {
  layers: PhotoshopLayerInfo[];
  selectedLayerId: string | null;
  onSelectLayer: (layer: PhotoshopLayerInfo) => void;
}

function LayerTypeIcon({ layer }: { layer: PhotoshopLayerInfo }) {
  if (layer.type === "group") {
    return <MdFolder className="text-base text-primary shrink-0" />;
  }
  if (layer.isText) {
    return (
      <MdTextFields className="text-base text-on-surface-variant shrink-0" />
    );
  }
  if (layer.isSmartObject) {
    return (
      <MdSmartButton className="text-base text-on-surface-variant shrink-0" />
    );
  }
  return <MdLayers className="text-base text-on-surface-variant shrink-0" />;
}

function LayerRow({
  layer,
  depth,
  selectedLayerId,
  onSelectLayer,
}: {
  layer: PhotoshopLayerInfo;
  depth: number;
  selectedLayerId: string | null;
  onSelectLayer: (layer: PhotoshopLayerInfo) => void;
}) {
  const [expanded, setExpanded] = useState(depth < 1);
  const isGroup = layer.type === "group";
  const isSelected = selectedLayerId === layer.id;

  const width = layer.right - layer.left;
  const height = layer.bottom - layer.top;

  return (
    <li className="select-none">
      <div
        className={`flex items-center gap-1.5 px-2 py-1.5 rounded-lg cursor-pointer transition-colors ${
          isSelected
            ? "bg-primary/15 text-on-surface"
            : "hover:bg-surface-container-high/40 text-on-surface-variant"
        }`}
        style={{ paddingLeft: `${0.5 + depth * 0.85}rem` }}
        onClick={() => {
          if (isGroup) {
            setExpanded((v) => !v);
          }
          onSelectLayer(layer);
        }}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            if (isGroup) setExpanded((v) => !v);
            onSelectLayer(layer);
          }
        }}
        aria-expanded={isGroup ? expanded : undefined}
      >
        {isGroup ? (
          <button
            type="button"
            className="p-0.5 rounded text-on-surface-variant/70 hover:text-on-surface bg-transparent border-0 cursor-pointer shrink-0"
            onClick={(e) => {
              e.stopPropagation();
              setExpanded((v) => !v);
            }}
            aria-label={expanded ? "Collapse group" : "Expand group"}
          >
            {expanded ? (
              <MdFolderOpen className="text-base" />
            ) : (
              <MdFolder className="text-base" />
            )}
          </button>
        ) : (
          <LayerTypeIcon layer={layer} />
        )}

        <span
          className={`text-xs font-medium truncate flex-1 min-w-0 ${
            layer.hidden ? "opacity-50" : ""
          }`}
          title={layer.name}
        >
          {layer.name || "(unnamed layer)"}
        </span>

        {layer.hasMask && (
          <span
            className="text-[9px] font-bold px-1 py-0.5 rounded bg-secondary/20 text-secondary shrink-0"
            title="Layer has a mask"
          >
            M
          </span>
        )}

        {layer.hidden ? (
          <MdVisibilityOff
            className="text-sm text-on-surface-variant/50 shrink-0"
            title="Hidden layer"
          />
        ) : (
          <MdVisibility
            className="text-sm text-on-surface-variant/60 shrink-0"
            title="Visible layer"
          />
        )}
      </div>

      {isGroup && expanded && layer.children?.length ? (
        <ul className="space-y-0.5 mt-0.5">
          {layer.children.map((child) => (
            <LayerRow
              key={child.id}
              layer={child}
              depth={depth + 1}
              selectedLayerId={selectedLayerId}
              onSelectLayer={onSelectLayer}
            />
          ))}
        </ul>
      ) : null}

      {isSelected && !isGroup && width > 0 && height > 0 && (
        <p
          className="text-[10px] text-on-surface-variant/70 pl-4 pr-2 mt-0.5 font-mono"
          style={{ paddingLeft: `${1 + depth * 0.85}rem` }}
        >
          {width}×{height} px · {Math.round(layer.opacity * 100)}% ·{" "}
          {layer.blendMode}
        </p>
      )}
    </li>
  );
}

export default function PhotoshopLayerTree({
  layers,
  selectedLayerId,
  onSelectLayer,
}: PhotoshopLayerTreeProps) {
  if (!layers.length) {
    return (
      <p className="text-xs text-on-surface-variant/70 px-2 py-3">
        This document does not contain any layers (it may be a flattened
        composite only).
      </p>
    );
  }

  return (
    <ul className="space-y-0.5">
      {layers.map((layer) => (
        <LayerRow
          key={layer.id}
          layer={layer}
          depth={0}
          selectedLayerId={selectedLayerId}
          onSelectLayer={onSelectLayer}
        />
      ))}
    </ul>
  );
}
