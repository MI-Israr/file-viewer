"use client";

import { useState, useEffect, useRef } from "react";
// @ts-ignore
import { FixedSizeList as List } from "react-window";
import ViewerShell from "./ViewerShell";
import MessageReader, { MessageData } from "./MessageReader";
import { MdAttachment, MdSearchOff, MdMailOutline, MdAutorenew, MdError } from "react-icons/md";

interface IndexItem {
  id: string;
  startByte: number;
  endByte: number;
  from: string;
  subject: string;
  date: string;
  hasAttachments: boolean;
}

interface MboxRowData {
  filteredIndex: IndexItem[];
  selectedMsgId: string | null;
  setSelectedMsgId: (id: string) => void;
  getCleanFrom: (fromStr: string) => string;
  formatDate: (dateStr: string) => string;
}

// Extracted Row Component to prevent remounting rows on parent render
const MboxRow = ({
  index,
  style,
  data,
}: {
  index: number;
  style: React.CSSProperties;
  data: MboxRowData;
}) => {
  const { filteredIndex, selectedMsgId, setSelectedMsgId, getCleanFrom, formatDate } = data;
  const item = filteredIndex[index];
  
  // Safeguard against out-of-bounds rendering during index filtering
  if (!item) return null;
  
  const isSelected = item.id === selectedMsgId;

  return (
    <div
      style={style}
      onClick={() => setSelectedMsgId(item.id)}
      className={`flex flex-col justify-center px-4 py-2 border-b border-outline-variant/20 cursor-pointer select-none transition-all ${
        isSelected
          ? "bg-primary/10 border-l-4 border-primary text-on-surface"
          : "hover:bg-surface-container-high/60 text-on-surface-variant"
      }`}
    >
      <div className="flex justify-between items-baseline gap-2">
        <span className={`text-xs truncate font-bold ${isSelected ? "text-primary" : "text-on-surface"}`}>
          {getCleanFrom(item.from)}
        </span>
        <span className="text-[10px] text-on-surface-variant font-mono leading-none">
          {formatDate(item.date)}
        </span>
      </div>
      
      <div className="flex justify-between items-center gap-2 mt-0.5 min-w-0">
        <span className={`text-xs truncate ${isSelected ? "font-semibold text-on-surface" : "text-on-surface-variant"}`}>
          {item.subject}
        </span>
        {item.hasAttachments && (
          <MdAttachment className="text-[14px] text-primary shrink-0 select-none" />
        )}
      </div>
    </div>
  );
};

interface MboxViewerDashboardProps {
  index: IndexItem[];
  filename: string;
  filesize: number;
  fileObject: File | null;
  onBack: () => void;
  workerRef: React.RefObject<Worker | null>;
  viewingSample?: boolean;
}

export default function MboxViewerDashboard({
  index,
  filename,
  filesize,
  fileObject,
  onBack,
  workerRef,
  viewingSample = false,
}: MboxViewerDashboardProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedMsgId, setSelectedMsgId] = useState<string | null>(null);
  const [parsedCache, setParsedCache] = useState<Record<string, MessageData>>({});
  const [isLoading, setIsLoading] = useState(false);
  const [listHeight, setListHeight] = useState(500);

  // Compute height for virtualized list dynamically
  useEffect(() => {
    const handleResize = () => {
      const h = window.innerHeight - 64 - 56 - 68 - 68; // viewport - topNav - dashNav - stats - search
      setListHeight(Math.max(200, h));
    };
    window.addEventListener("resize", handleResize);
    handleResize();
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // Set first message as active on start if index has items
  useEffect(() => {
    if (index.length > 0 && selectedMsgId === null) {
      setSelectedMsgId(index[0].id);
    }
  }, [index, selectedMsgId]);

  // Handle worker message for single parsed mail
  useEffect(() => {
    const worker = workerRef.current;
    if (!worker) return;

    const handleWorkerMessage = (e: MessageEvent) => {
      const { status, data, index: parsedIndexId } = e.data;
      if (status === "ready" && parsedIndexId !== undefined) {
        setParsedCache((prev) => ({
          ...prev,
          [parsedIndexId]: data,
        }));
        setIsLoading(false);
      }
    };

    worker.addEventListener("message", handleWorkerMessage);
    return () => worker.removeEventListener("message", handleWorkerMessage);
  }, [workerRef]);

  // Lazy parse whenever selected message changes
  useEffect(() => {
    if (selectedMsgId === null || !fileObject || !workerRef.current) return;

    // Check cache first
    if (parsedCache[selectedMsgId]) {
      setIsLoading(false);
      return;
    }

    const item = index.find((x) => x.id === selectedMsgId);
    if (!item) return;

    setIsLoading(true);
    workerRef.current.postMessage({
      action: "parseSingleMboxMessage",
      file: fileObject,
      format: "MBOX",
      startByte: item.startByte,
      endByte: item.endByte,
      index: selectedMsgId,
    });
  }, [selectedMsgId, index, fileObject, parsedCache, workerRef]);

  // Filter the index
  const filteredIndex = index.filter((item) => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    return (
      item.subject.toLowerCase().includes(q) ||
      item.from.toLowerCase().includes(q)
    );
  });

  const formatDate = (dateStr: string): string => {
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return dateStr;
      return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
    } catch (e) {
      return dateStr;
    }
  };

  const getCleanFrom = (fromStr: string): string => {
    if (!fromStr) return "Unknown";
    const angleIdx = fromStr.indexOf("<");
    if (angleIdx > 0) {
      return fromStr.substring(0, angleIdx).trim();
    }
    return fromStr.trim();
  };

  const selectedMsgDetails = selectedMsgId ? parsedCache[selectedMsgId] : null;

  return (
    <ViewerShell
      filename={filename}
      filesize={filesize}
      fileObject={fileObject}
      onBack={onBack}
      viewingSample={viewingSample}
      sidebarTitle="MBOX Archive"
      statsText={`${index.length} Emails`}
      searchPlaceholder="Search email headers..."
      searchValue={searchQuery}
      onSearchChange={setSearchQuery}
      sidebarContent={
        filteredIndex.length === 0 ? (
          <div className="p-6 text-center select-none">
            <MdSearchOff className="text-3xl text-on-surface-variant/40 mb-2 select-none" />
            <p className="text-xs text-on-surface-variant leading-normal">
              No messages match your search.
            </p>
          </div>
        ) : (
          <List
            height={listHeight}
            itemCount={filteredIndex.length}
            itemSize={64}
            width="100%"
            className="custom-scrollbar"
            itemData={{
              filteredIndex,
              selectedMsgId,
              setSelectedMsgId,
              getCleanFrom,
              formatDate
            }}
          >
            {MboxRow}
          </List>
        )
      }
    >
      {selectedMsgId === null ? (
        <div className="flex flex-col items-center justify-center p-12 bg-surface-container-low rounded-xl border border-outline-variant/30 min-h-[300px]">
          <MdMailOutline className="text-5xl text-on-surface-variant/40 mb-4 select-none" />
          <div className="text-lg font-bold text-on-surface mb-1">
            No message selected
          </div>
          <p className="text-sm text-on-surface-variant">
            Choose an email message from the sidebar list to view its contents.
          </p>
        </div>
      ) : isLoading ? (
        <div className="flex flex-col items-center justify-center p-12 bg-surface-container-low rounded-xl border border-outline-variant/30 min-h-[300px]">
          <MdAutorenew className="text-primary text-5xl animate-spin mb-4 select-none" />
          <div className="text-lg font-bold text-on-surface mb-1">
            Loading message contents...
          </div>
          <p className="text-sm text-on-surface-variant">
            Parsing message parts from local disk buffer.
          </p>
        </div>
      ) : selectedMsgDetails ? (
        <MessageReader message={selectedMsgDetails} sourceBadge="MBOX Mailbox" />
      ) : (
        <div className="flex flex-col items-center justify-center p-12 bg-surface-container-low rounded-xl border border-outline-variant/30 min-h-[300px]">
          <MdError className="text-error text-5xl mb-4 select-none" />
          <div className="text-lg font-bold text-on-surface mb-1">
            Error loading message
          </div>
          <p className="text-sm text-on-surface-variant">
            Failed to parse message from MBOX block.
          </p>
        </div>
      )}
    </ViewerShell>
  );
}
