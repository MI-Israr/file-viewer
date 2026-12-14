export default function FileViewerLogo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-[0.55rem] font-bold text-[1.18rem] tracking-tight leading-none text-on-surface ${className}`}>
      <svg
        className="flex-none rounded-[9px] shadow-sm"
        width="30"
        height="30"
        viewBox="0 0 32 32"
        fill="none"
        aria-hidden="true"
      >
        <rect x="2.5" y="2.5" width="27" height="27" rx="8" fill="currentColor" className="text-primary" />
        <path
          d="M9 11.5h9M9 16h14M9 20.5h6"
          stroke="#fff"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <circle cx="22" cy="20.5" r="3.4" fill="none" stroke="#fff" strokeWidth="2" />
        <path d="m24.5 23 2 2" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
      </svg>
      <span>
        File<span className="text-primary">Viewer</span>Hub
      </span>
    </span>
  );
}
