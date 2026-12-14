"use client";

import { useState, useEffect, useRef } from "react";
import { 
  MdTerminal, 
  MdCode, 
  MdMail, 
  MdErrorOutline, 
  MdVisibility, 
  MdLock, 
  MdDescription, 
  MdPictureAsPdf, 
  MdSwapHoriz 
} from "react-icons/md";

const showcases = [
  {
    title: "Photoshop Documents",
    filename: "hero_banner_v2.psd",
    description: "Render complex .PSD layer groups natively in the browser with layers control.",
    formats: [".PSD", ".AI", ".INDD"],
    type: "psd",
  },
  {
    title: "CAD & Blueprints",
    filename: "studio_floorplan.dwg",
    description: "Inspect precise vector drawings with layer visibility, zoom, and panning support.",
    formats: [".DWG", ".DXF", ".STL"],
    type: "dwg",
  },
  {
    title: "Outlook Email Messages",
    filename: "feedback_archive.msg",
    description: "Extract headers, rich HTML body text, and attachments instantly.",
    formats: [".MSG", ".EML", ".PST"],
    type: "msg",
  },
  {
    title: "Apple HEIC Images",
    filename: "sunset_lake.heic",
    description: "View high-fidelity iPhone camera files on Windows with zero setup or codecs.",
    formats: [".HEIC", ".HEIF", ".PAGES"],
    type: "heic",
  },
];

export default function AuthShowcasePanel() {
  const [activeSlide, setActiveSlide] = useState(0);
  const [sliderPos, setSliderPos] = useState(50);
  const [isHovered, setIsHovered] = useState(false);
  const sliderRef = useRef<HTMLDivElement>(null);

  // Auto rotate slides every 5 seconds, unless hovered/interacting
  useEffect(() => {
    if (isHovered) return;
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % showcases.length);
      setSliderPos(50);
    }, 5000);
    return () => clearInterval(timer);
  }, [isHovered]);

  const current = showcases[activeSlide];

  // Slider interaction
  const handleMove = (clientX: number) => {
    if (!sliderRef.current) return;
    const rect = sliderRef.current.getBoundingClientRect();
    const x = clientX - rect.left;
    const pos = Math.max(0, Math.min(100, (x / rect.width) * 100));
    setSliderPos(pos);
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (e.buttons === 1) { // Left click held
      handleMove(e.clientX);
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (e.touches[0]) {
      handleMove(e.touches[0].clientX);
    }
  };

  const renderBeforeState = (type: string) => {
    switch (type) {
      case "psd":
        return (
          <div className="w-full h-full bg-slate-950 text-slate-400 p-4 font-mono text-[10px] overflow-hidden select-none flex flex-col justify-between">
            <div className="text-primary font-semibold mb-2 flex items-center gap-1.5 border-b border-slate-800 pb-1">
              <MdTerminal className="text-[12px]" />
              <span>PSD Binary Stream (Hex)</span>
            </div>
            <div className="flex-1 opacity-60 leading-relaxed font-label-mono text-left">
              <div>38 42 50 53 00 01 00 00 00 00 00 00 00 06 02 80</div>
              <div>04 B0 00 00 03 20 08 03 00 00 00 00 00 00 00 00</div>
              <div>43 6f 6c 6f 72 20 4d 6f 64 65 20 44 61 74 61 20</div>
              <div>00 00 00 70 00 00 00 00 00 00 00 00 00 00 00 00</div>
              <div>49 6d 61 67 65 20 52 65 73 6f 75 72 63 65 73 20</div>
              <div>00 00 03 fc 38 42 49 4d 04 04 00 00 00 00 00 6f</div>
            </div>
            <div className="text-[9px] text-slate-500 border-t border-slate-800/80 pt-1 flex justify-between font-sans">
              <span>Offset: 0x00000000</span>
              <span>No editor installed</span>
            </div>
          </div>
        );
      case "dwg":
        return (
          <div className="w-full h-full bg-slate-950 text-slate-400 p-4 font-mono text-[10px] overflow-hidden select-none flex flex-col justify-between">
            <div className="text-secondary font-semibold mb-2 flex items-center gap-1.5 border-b border-slate-800 pb-1">
              <MdCode className="text-[12px]" />
              <span>AutoCAD DWG Table</span>
            </div>
            <div className="flex-1 opacity-60 leading-relaxed font-label-mono text-left">
              <div>SECTION: ENTITIES</div>
              <div>  0 / LINE</div>
              <div>  8 / Layer_Plan_Wall</div>
              <div> 10 / 142.842</div>
              <div> 20 / 395.127</div>
              <div> 11 / 840.000</div>
              <div> 21 / 395.127</div>
              <div>  0 / ARC</div>
              <div>  8 / Layer_Doors</div>
            </div>
            <div className="text-[9px] text-slate-500 border-t border-slate-800/80 pt-1 font-sans">
              <span>CAD format unreadable</span>
            </div>
          </div>
        );
      case "msg":
        return (
          <div className="w-full h-full bg-slate-950 text-slate-400 p-4 font-mono text-[9px] overflow-hidden select-none flex flex-col justify-between">
            <div className="text-secondary font-semibold mb-1 flex items-center gap-1.5 border-b border-slate-800 pb-1">
              <MdMail className="text-[11px]" />
              <span>Raw Outlook MSG Headers</span>
            </div>
            <div className="flex-1 opacity-60 leading-normal font-label-mono text-left space-y-0.5">
              <div>Received: from mx2.google.com (10.0.0.5) by ms.mail.com;</div>
              <div>From: &quot;Sarah Jenkins&quot; &lt;s.jenkins@design.co&gt;</div>
              <div>To: &quot;Deliverables Group&quot; &lt;files@hub.com&gt;</div>
              <div>Subject: Final Brand Assets &amp; Deliverables</div>
              <div>Content-Type: application/ms-tnef; name=&quot;winmail.dat&quot;</div>
              <div>Content-Transfer-Encoding: base64</div>
              <div className="truncate text-[8px] text-slate-600">eJztWM1u2zAMvu9T4DDo0Cxp0zSp16BdsG3osF12GBD0A1oMRVFs...</div>
            </div>
            <div className="text-[9px] text-slate-500 border-t border-slate-800/80 pt-1 font-sans">
              <span>Requires MS Outlook client</span>
            </div>
          </div>
        );
      case "heic":
        return (
          <div className="w-full h-full bg-slate-950 text-slate-400 p-4 font-sans overflow-hidden select-none flex flex-col items-center justify-center">
            <div className="border border-slate-800 bg-slate-900/50 p-4 rounded-xl max-w-[240px] text-center space-y-3 shadow-2xl">
              <MdErrorOutline className="text-error text-3xl" />
              <div>
                <h4 className="font-bold text-[11px] text-slate-200">Format Not Supported</h4>
                <p className="text-[9px] text-slate-500 mt-1 leading-normal">
                  Windows does not support HEIC files by default. Install the HEVC Video Extensions.
                </p>
              </div>
              <div className="w-full bg-slate-800 text-white rounded py-1 px-3 text-[9px] font-medium opacity-80 cursor-default">
                Get codec ($0.99)
              </div>
            </div>
          </div>
        );
      default:
        return null;
    }
  };

  const renderAfterState = (type: string) => {
    switch (type) {
      case "psd":
        return (
          <div className="w-full h-full bg-gradient-to-br from-indigo-950 via-slate-900 to-slate-950 text-white p-3 relative overflow-hidden select-none flex">
            {/* Layer panel mockup */}
            <div className="w-20 border-r border-white/10 pr-2 mr-2 flex flex-col justify-between h-full text-[8px] opacity-90 select-none text-left">
              <div>
                <div className="text-[9px] font-bold text-primary mb-1.5">Layers</div>
                <div className="space-y-1 font-sans">
                  <div className="flex items-center gap-1 text-white"><MdVisibility className="text-[9px]" /><span className="truncate">Text: Launch</span></div>
                  <div className="flex items-center gap-1 text-white/70"><MdVisibility className="text-[9px]" /><span className="truncate">Shape: Orb</span></div>
                  <div className="flex items-center gap-1 text-white/50"><MdVisibility className="text-[9px]" /><span className="truncate">Grad Layer</span></div>
                  <div className="flex items-center gap-1 text-white/30"><MdLock className="text-[9px]" /><span className="truncate">Background</span></div>
                </div>
              </div>
              <div className="text-[7px] text-primary/80 font-mono">Adobe PSD Canvas</div>
            </div>
            
            {/* Artboard canvas */}
            <div className="flex-grow flex flex-col items-center justify-center relative">
              <div className="w-16 h-16 rounded-full bg-gradient-to-tr from-primary to-secondary animate-pulse filter blur-sm absolute opacity-40"></div>
              <div className="w-14 h-14 rounded-full bg-gradient-to-tr from-primary to-secondary border border-white/10 relative flex items-center justify-center">
                <span className="font-extrabold text-[11px] tracking-tight text-white font-display-lg">2026</span>
              </div>
              <div className="text-center mt-1.5 z-10">
                <div className="text-[10px] font-bold tracking-widest font-display-lg text-primary">SUMMER</div>
                <div className="text-[8px] text-white/80 font-sans tracking-wide">Brand Assets</div>
              </div>
            </div>
          </div>
        );
      case "dwg":
        return (
          <div className="w-full h-full bg-[#030712] p-3 relative overflow-hidden select-none flex flex-col justify-between border border-cyan-950">
            <div className="absolute inset-0 opacity-10 bg-[linear-gradient(to_right,#1f2937_1px,transparent_1px),linear-gradient(to_bottom,#1f2937_1px,transparent_1px)] bg-[size:12px_12px]"></div>
            
            <div className="text-[8px] font-mono text-primary flex justify-between relative z-10 text-left">
              <span>LAYER: WALLS</span>
              <span>SCALE: 1:50</span>
            </div>
            
            <div className="flex-1 relative flex items-center justify-center">
              <svg className="w-full h-24 stroke-primary stroke-[1.2] fill-none relative z-10" viewBox="0 0 200 100">
                <rect x="10" y="10" width="180" height="80" rx="1.5" className="stroke-primary/40" />
                <line x1="70" y1="10" x2="70" y2="90" />
                <line x1="130" y1="10" x2="130" y2="60" />
                <path d="M 70,40 A 20,20 0 0,1 90,60" className="stroke-secondary" />
                <line x1="70" y1="40" x2="70" y2="60" className="stroke-secondary" />
                <text x="40" y="50" className="fill-primary/70 stroke-none font-sans text-[7px] font-bold" textAnchor="middle">STUDIO A</text>
                <text x="100" y="50" className="fill-primary/70 stroke-none font-sans text-[7px] font-bold" textAnchor="middle">LOBBY</text>
                <text x="160" y="35" className="fill-secondary/70 stroke-none font-sans text-[6px] font-bold" textAnchor="middle">OFFICE</text>
              </svg>
            </div>
            
            <div className="text-[7px] font-mono text-secondary relative z-10 flex justify-between text-left">
              <span>Vector CAD Preview</span>
              <span>WebGL Enabled</span>
            </div>
          </div>
        );
      case "msg":
        return (
          <div className="w-full h-full bg-auth-card text-auth-text p-3 relative overflow-hidden select-none flex flex-col justify-between border border-auth-border/20">
            <div className="border border-auth-border/30 rounded-lg bg-surface-container-lowest p-2.5 flex-grow flex flex-col justify-between">
              {/* Email Header */}
              <div className="border-b border-auth-border/20 pb-1.5 mb-1.5 flex items-start gap-2 text-left">
                <div className="w-6 h-6 rounded-full bg-gradient-to-tr from-primary to-secondary flex items-center justify-center text-white text-[9px] font-bold">SJ</div>
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-[10px] truncate">Sarah Jenkins</span>
                    <span className="text-[7px] text-auth-muted">10:42 AM</span>
                  </div>
                  <div className="text-[8px] text-auth-muted truncate">To: deliverables@hub.com</div>
                </div>
              </div>
              
              {/* Email Body */}
              <div className="flex-grow text-[8px] text-auth-text/80 leading-normal text-left">
                <p>Hi team, files are attached for the upcoming release.</p>
              </div>
              
              {/* Email Attachments */}
              <div className="border-t border-auth-border/20 pt-1.5 mt-1.5 flex flex-col gap-1 text-left">
                <span className="text-[7px] font-bold text-auth-muted uppercase tracking-wider">Attachments (2)</span>
                <div className="grid grid-cols-2 gap-1.5">
                  <div className="flex items-center gap-1 p-1 border border-auth-border/30 rounded bg-auth-bg text-[7px] font-medium">
                    <MdDescription className="text-[10px] text-primary" />
                    <span className="truncate flex-1">logo_flat.ai</span>
                  </div>
                  <div className="flex items-center gap-1 p-1 border border-auth-border/30 rounded bg-auth-bg text-[7px] font-medium">
                    <MdPictureAsPdf className="text-[10px] text-secondary" />
                    <span className="truncate flex-1">guide.pdf</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      case "heic":
        return (
          <div className="w-full h-full p-0 relative overflow-hidden select-none">
            {/* Self-contained landscape drawing */}
            <div className="absolute inset-0 bg-gradient-to-b from-orange-400 via-pink-500 to-indigo-950 flex flex-col justify-between p-3">
              <div className="flex justify-between items-start">
                <div className="w-10 h-10 rounded-full bg-orange-100/90 shadow-[0_0_15px_rgba(255,255,255,0.7)] filter blur-[0.5px]"></div>
                <div className="flex flex-col items-end opacity-90">
                  <span className="text-[8px] font-mono text-white/90">IMG_8422.HEIC</span>
                  <span className="text-[7px] font-mono text-white/60">4032 × 3024</span>
                </div>
              </div>
              
              <svg className="absolute bottom-0 left-0 w-full h-1/2 fill-indigo-950/95 stroke-none" viewBox="0 0 100 50" preserveAspectRatio="none">
                <polygon points="0,50 0,35 25,18 45,30 70,12 100,28 100,50" />
                <polygon points="0,50 0,42 15,32 35,40 60,28 85,38 100,32 100,50" className="fill-indigo-900/50" />
              </svg>
              <div className="absolute bottom-0 left-0 right-0 h-6 bg-gradient-to-t from-indigo-950/90 to-transparent opacity-40"></div>
            </div>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <div
      className="hidden lg:flex flex-col items-center justify-center bg-auth-showcase p-2xl relative overflow-hidden min-h-screen transition-colors duration-300"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => {
        setIsHovered(false);
        setSliderPos(50);
      }}
    >
      {/* Background decoration */}
      <div className="absolute top-0 right-0 w-96 h-96 bg-primary-container/10 blur-[100px] rounded-full -mr-48 -mt-48 pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-72 h-72 bg-primary/10 blur-[80px] rounded-full -ml-36 -mb-36 pointer-events-none" />

      {/* Trust badge */}
      <div className="relative z-10 mb-xl animate-fade-in">
        <div className="flex items-center gap-3 bg-white dark:bg-surface-container rounded-full px-lg py-sm shadow-lg border border-outline-variant/20 transition-all">
          {/* Avatar stack */}
          <div className="flex -space-x-2">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="w-7 h-7 rounded-full border-2 border-white dark:border-surface-container flex items-center justify-center text-[9px] font-bold transition-all"
                style={{
                  backgroundColor: ["#00c9a7", "#c1c5de", "#ff9862", "#44e5c2"][i],
                  color: ["#004e40", "#2b3043", "#552000", "#00382d"][i],
                }}
              >
                {["A", "B", "C", "D"][i]}
              </div>
            ))}
          </div>
          <span className="text-auth-text font-body-sm font-semibold opacity-90">
            Trusted by 30,000+ creators
          </span>
        </div>
      </div>

      {/* Showcase card */}
      <div className="relative z-10 w-full max-w-lg">
        <div className="bg-white dark:bg-surface-container rounded-2xl shadow-2xl p-xl space-y-lg border border-outline-variant/10 transition-colors duration-300">
          <div className="text-center space-y-xs">
            <span className="text-[10px] font-mono tracking-widest text-primary uppercase font-bold">
              Interactive Previewer
            </span>
            <h3 className="font-headline-sm text-headline-sm text-auth-text font-bold">
              {current.title}
            </h3>
            <p className="text-[11px] text-auth-muted font-mono tracking-tight">
              File: {current.filename}
            </p>
          </div>

          {/* Before/After Split Slider Container */}
          <div
            ref={sliderRef}
            onMouseMove={handleMouseMove}
            onTouchMove={handleTouchMove}
            className="relative h-[250px] w-full rounded-xl overflow-hidden shadow-inner border border-outline-variant/30 select-none bg-slate-900 cursor-ew-resize group/slider"
          >
            {/* BEFORE LAYER (Full width, underneath) */}
            <div className="absolute inset-0 z-0">
              {renderBeforeState(current.type)}
            </div>

            {/* AFTER LAYER (On top, clipped starting from sliderPos%) */}
            <div
              className="absolute inset-0 z-10 overflow-hidden pointer-events-none"
              style={{ clipPath: `inset(0 0 0 ${sliderPos}%)` }}
            >
              {renderAfterState(current.type)}
            </div>

            {/* Labels */}
            <div className="absolute top-2 left-2 z-20 bg-slate-950/80 px-2 py-0.5 rounded text-[8px] font-bold text-white font-mono uppercase tracking-wider select-none pointer-events-none">
              Before
            </div>
            <div className="absolute top-2 right-2 z-20 bg-primary/90 px-2 py-0.5 rounded text-[8px] font-bold text-slate-950 font-mono uppercase tracking-wider select-none pointer-events-none">
              After
            </div>

            {/* Divider Line */}
            <div
              className="absolute top-0 bottom-0 w-0.5 bg-primary/90 z-20 pointer-events-none transition-shadow"
              style={{ left: `${sliderPos}%` }}
            >
              {/* Divider Handle */}
              <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-8 h-8 rounded-full bg-white dark:bg-slate-900 border-2 border-primary shadow-xl flex items-center justify-center pointer-events-none z-20">
                <MdSwapHoriz className="text-sm text-primary font-bold" />
              </div>
            </div>

            {/* Range Input for Keyboard & Touch Accessibility */}
            <input
              type="range"
              min="0"
              max="100"
              value={sliderPos}
              onChange={(e) => setSliderPos(Number(e.target.value))}
              className="absolute inset-0 opacity-0 cursor-ew-resize z-30 w-full h-full"
              aria-label="Before after split location slider"
            />
          </div>

          <div className="text-center px-sm">
            <p className="text-auth-muted text-body-sm leading-normal">
              {current.description}
            </p>
          </div>

          {/* Formats Badges */}
          <div className="flex flex-wrap gap-xs justify-center pt-xs">
            {current.formats.map((fmt) => (
              <span
                key={fmt}
                className="px-md py-xs bg-primary/10 rounded-lg font-label-mono text-label-mono text-primary border border-primary/20"
              >
                {fmt}
              </span>
            ))}
          </div>
        </div>

        {/* Carousel dots */}
        <div className="flex justify-center gap-2 mt-lg">
          {showcases.map((_, i) => (
            <button
              key={i}
              onClick={() => {
                setActiveSlide(i);
                setSliderPos(50);
              }}
              className={`w-2.5 h-2.5 rounded-full transition-all duration-300 cursor-pointer ${
                i === activeSlide
                  ? "bg-primary w-6"
                  : "bg-auth-border dark:bg-outline-variant hover:bg-primary/50"
              }`}
              aria-label={`Showcase slide ${i + 1}`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
