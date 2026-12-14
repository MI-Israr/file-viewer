"use client";

import { useRef, useState } from "react";
import {
  MdCloudUpload,
  MdUploadFile,
  MdContacts,
  MdStorage,
  MdMail,
  MdMailOutline
} from "react-icons/md";
import { trackFileDrop, trackFileBrowse } from "@/utils/analytics";
import { getFileSizeBucket } from "@/utils/viewerTelemetry";

interface DropZoneProps {
  acceptText?: string;
  subText?: string;
  icon?: string;
  onFileSelect?: (file: File) => void;
  acceptPattern?: string;
  desktopHint?: string;
  sampleFile?: {
    label: string;
    url: string;
    filename: string;
    mimeType?: string;
  };
  onTrySample?: () => void;
}

const getIconComponent = (iconName: string, className?: string) => {
  switch (iconName) {
    case "contacts":
      return <MdContacts className={className} />;
    case "database":
      return <MdStorage className={className} />;
    case "mail":
      return <MdMail className={className} />;
    case "mail_outline":
      return <MdMailOutline className={className} />;
    case "upload_file":
      return <MdUploadFile className={className} />;
    default:
      return <MdCloudUpload className={className} />;
  }
};

export default function DropZone({
  acceptText = "Drop files here",
  subText = "or click to browse your computer",
  icon = "cloud_upload",
  onFileSelect,
  acceptPattern,
  desktopHint,
  sampleFile,
  onTrySample,
}: DropZoneProps) {
  const [isDragActive, setIsDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setIsDragActive(true);
    } else if (e.type === "dragleave") {
      setIsDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      if (validateFile(file)) {
        const fileExtension = file.name.includes(".")
          ? `.${file.name.split(".").pop()?.toLowerCase()}`
          : "extensionless";
        trackFileDrop({
          extension: fileExtension,
          fileSizeBucket: getFileSizeBucket(file.size),
          interaction: "drop",
        });
        onFileSelect?.(file);
      }
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      if (validateFile(file)) {
        onFileSelect?.(file);
      }
    }
  };

  const validateFile = (file: File): boolean => {
    if (!acceptPattern) return true;
    const allowedExtensions = acceptPattern.split(",").map((ext) => ext.trim().toLowerCase());
    const fileExtension = "." + file.name.split(".").pop()?.toLowerCase();

    // Sniff for extensionless file in MBOX (allowed by the specification)
    if (allowedExtensions.includes(".mbox") && !file.name.includes(".")) {
      return true;
    }

    if (allowedExtensions.includes(fileExtension)) {
      return true;
    }

    return true; // We validate sizes and extensions in the main component pipeline, so let it pass to worker for fine-grained error mapping.
  };

  const onButtonClick = () => {
    trackFileBrowse(acceptPattern || "any");
    fileInputRef.current?.click();
  };

  return (
    <div
      onClick={onButtonClick}
      onDragEnter={handleDrag}
      onDragOver={handleDrag}
      onDragLeave={handleDrag}
      onDrop={handleDrop}
      className={`drop-zone-border p-8 md:p-10 flex flex-col items-center justify-center text-center cursor-pointer transition-all duration-300 min-h-[260px] ${
        isDragActive ? "bg-primary/10 border-primary scale-[1.01]" : "hover:bg-primary/5"
      }`}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept={acceptPattern}
        onChange={handleChange}
        className="hidden"
      />

      {/* Styled icon box: envelope/upload icon in a colored rounded rect */}
      <div className="w-12 h-12 rounded-[11px] bg-primary/10 text-primary flex items-center justify-center mb-4 transition-transform duration-300 hover:scale-105">
        {getIconComponent(icon, "text-2xl select-none")}
      </div>

      {/* Main Drag Title */}
      <h3 className="text-xl font-bold text-on-surface mb-2 font-sans select-none leading-snug">
        {acceptText}
      </h3>

      {/* Subtext description */}
      <p className="text-sm text-on-surface-variant/80 mb-6 max-w-md select-none leading-normal">
        {subText}
      </p>

      {/* Action Buttons group (side-by-side) */}
      <div className="flex flex-row flex-wrap items-center justify-center gap-3 z-10">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onButtonClick();
          }}
          className="bg-primary hover:brightness-110 text-on-primary font-bold px-6 py-2.5 rounded-lg active:scale-95 transition-all cursor-pointer border-0 text-sm"
        >
          Choose file
        </button>
        {desktopHint && (
          <span className="text-xs sm:text-sm text-on-surface-variant select-none">
            {desktopHint}
          </span>
        )}
        {sampleFile && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onTrySample?.();
            }}
            className="bg-transparent hover:bg-primary/10 text-primary border border-primary/30 font-bold px-5 py-2.5 rounded-lg active:scale-95 transition-all cursor-pointer text-sm"
          >
            Try a sample
          </button>
        )}
      </div>

      {sampleFile && (
        <p className="text-on-surface-variant text-xs mt-3 select-none">
          See an example before choosing your own file.
        </p>
      )}
    </div>
  );
}
