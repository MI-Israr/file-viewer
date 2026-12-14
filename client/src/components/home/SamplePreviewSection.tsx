"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useScrollAnimation } from "@/hooks/useScrollAnimation";
import {
    HOMEPAGE_SAMPLE_PREVIEWS,
    SamplePreviewConfig,
} from "./samplePreviewData";
import {
    MdEmail,
    MdStorage,
    MdMap,
    MdGridOn,
    MdHttp,
    MdContacts,
    MdArrowForward,
    MdCheckCircle,
    MdAttachFile,
    MdSecurity,
    MdOutlineInsertDriveFile,
} from "react-icons/md";

const FORMAT_ICONS: Record<string, React.ReactNode> = {
    eml: <MdEmail className="w-4 h-4" />,
    sqlite: <MdStorage className="w-4 h-4" />,
    gpx: <MdMap className="w-4 h-4" />,
    csv: <MdGridOn className="w-4 h-4" />,
    har: <MdHttp className="w-4 h-4" />,
    vcf: <MdContacts className="w-4 h-4" />,
};

export default function SamplePreviewSection() {
    const [activeSampleId, setActiveSampleId] = useState<string>("eml");
    const [activeTabBySample, setActiveTabBySample] = useState<
        Record<string, string>
    >({
        eml: "Message",
        sqlite: "Data",
        gpx: "Map",
        csv: "Table",
        har: "Requests",
        vcf: "Contacts",
    });

    const headerAnim = useScrollAnimation<HTMLDivElement>();
    const containerAnim = useScrollAnimation<HTMLDivElement>();

    const currentSample =
        HOMEPAGE_SAMPLE_PREVIEWS.find((s) => s.id === activeSampleId) ||
        HOMEPAGE_SAMPLE_PREVIEWS[0];

    const currentTab =
        activeTabBySample[currentSample.id] || currentSample.tabs[0];

    const handleTabChange = (tab: string) => {
        setActiveTabBySample((prev) => ({
            ...prev,
            [currentSample.id]: tab,
        }));
    };

    return (
        <section
            id="sample-preview"
            className="w-full py-[48px] md:py-[64px] bg-surface-container-lowest [html.light_&]:bg-[#f8fafc]/60 border-b border-outline-variant/20 relative transition-colors duration-300"
            aria-label="Sample file previews"
        >
            <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-8">
                {/* Section Heading */}
                <div
                    ref={headerAnim.ref}
                    className={`text-center max-w-3xl mx-auto mb-6 md:mb-8 scroll-fade-up ${headerAnim.isVisible ? "scroll-visible" : ""
                        }`}
                >
                    <h2 className="font-display-lg text-[clamp(1.85rem,1.4rem+2vw,2.5rem)] font-bold tracking-tight text-on-surface leading-tight">
                        See FileViewerHub in Action
                    </h2>
                    <p className="mt-3 text-sm md:text-base text-on-surface-variant leading-relaxed max-w-2xl mx-auto">
                        Open a sample file to preview how FileViewerHub displays different
                        file types before choosing your own.
                    </p>
                </div>

                {/* Sample Selector Bar */}
                <div
                    ref={containerAnim.ref}
                    className={`space-y-4 scroll-fade-up ${containerAnim.isVisible ? "scroll-visible" : ""
                        }`}
                >
                    <div className="flex items-center justify-center gap-2 flex-wrap">
                        <span className="text-xs md:text-sm font-medium text-on-surface-variant mr-1 select-none">
                            Try a sample:
                        </span>
                        <div
                            role="tablist"
                            aria-label="Sample file formats"
                            className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1"
                        >
                            {HOMEPAGE_SAMPLE_PREVIEWS.map((sample) => {
                                const isActive = sample.id === activeSampleId;
                                return (
                                    <button
                                        key={sample.id}
                                        type="button"
                                        role="tab"
                                        aria-selected={isActive}
                                        aria-controls={`preview-panel-${sample.id}`}
                                        onClick={() => setActiveSampleId(sample.id)}
                                        className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs md:text-sm font-semibold transition-all duration-200 cursor-pointer focus:outline-none focus:ring-2 focus:ring-primary ${isActive
                                            ? "bg-primary text-on-primary shadow-xs hover:bg-[#00b596]"
                                            : "bg-surface-container [html.light_&]:bg-white text-on-surface-variant border border-outline-variant/40 [html.light_&]:border-[#e6eaf0] hover:text-primary hover:border-primary/30 hover:bg-primary/5"
                                            }`}
                                    >
                                        <span className={isActive ? "text-on-primary" : "text-primary"}>
                                            {FORMAT_ICONS[sample.id]}
                                        </span>
                                        <span>{sample.label}</span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Shared Preview Box */}
                    <div className="max-w-5xl mx-auto rounded-2xl bg-surface-container [html.light_&]:bg-white border border-outline-variant/30 [html.light_&]:border-[#e6eaf0] shadow-sm [html.light_&]:shadow-[0_4px_20px_-4px_rgba(0,0,0,0.06)] overflow-hidden flex flex-col transition-all duration-300">
                        {/* Preview Header */}
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 border-b border-outline-variant/20 [html.light_&]:border-[#edf2f7] bg-surface-container-high/40 [html.light_&]:bg-[#f8fafc]">
                            {/* Left: Filename & Badges */}
                            <div className="flex items-center gap-2.5 flex-wrap min-w-0">
                                <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
                                    {FORMAT_ICONS[currentSample.id]}
                                </div>
                                <span className="font-mono font-bold text-xs md:text-sm text-on-surface truncate">
                                    {currentSample.filename}
                                </span>
                                <span className="px-2 py-0.5 text-[10px] font-mono font-bold text-primary bg-primary/10 rounded-md select-none">
                                    {currentSample.label}
                                </span>
                                <span className="px-2 py-0.5 text-[10px] font-medium text-on-surface-variant/80 bg-surface-variant/40 [html.light_&]:bg-slate-200/60 rounded-md select-none">
                                    Sample Preview
                                </span>
                            </div>

                            {/* Right: Sub-tabs & Full Viewer CTA */}
                            <div className="flex items-center justify-between sm:justify-end gap-3 flex-wrap">
                                {/* Format-specific Preview Tabs */}
                                <div
                                    role="tablist"
                                    aria-label={`${currentSample.label} views`}
                                    className="flex items-center gap-1 bg-surface-container-lowest [html.light_&]:bg-white p-1 rounded-xl border border-outline-variant/20 [html.light_&]:border-[#e6eaf0]"
                                >
                                    {currentSample.tabs.map((tab) => {
                                        const isTabActive = currentTab === tab;
                                        return (
                                            <button
                                                key={tab}
                                                type="button"
                                                role="tab"
                                                aria-selected={isTabActive}
                                                onClick={() => handleTabChange(tab)}
                                                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all duration-150 cursor-pointer ${isTabActive
                                                    ? "bg-primary text-on-primary shadow-xs"
                                                    : "text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high/40 [html.light_&]:hover:bg-slate-100"
                                                    }`}
                                            >
                                                {tab}
                                            </button>
                                        );
                                    })}
                                </div>

                                {/* Primary Viewer Route CTA */}
                                <Link
                                    href={currentSample.viewerRoute}
                                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-primary text-on-primary font-semibold text-xs hover:bg-[#00b596] transition-all duration-200 shadow-xs hover:-translate-y-0.5 no-underline shrink-0"
                                >
                                    <span>{currentSample.ctaText}</span>
                                    <MdArrowForward className="w-3.5 h-3.5" />
                                </Link>
                            </div>
                        </div>

                        {/* Preview Body Container */}
                        <div
                            id={`preview-panel-${currentSample.id}`}
                            role="tabpanel"
                            aria-label={`${currentSample.label} preview`}
                            className="h-[340px] md:h-[380px] overflow-y-auto custom-scrollbar p-4 md:p-6 bg-surface [html.light_&]:bg-white"
                        >
                            {currentSample.id === "eml" && <EmlPreviewView tab={currentTab} />}
                            {currentSample.id === "sqlite" && (
                                <SqlitePreviewView tab={currentTab} />
                            )}
                            {currentSample.id === "gpx" && <GpxPreviewView tab={currentTab} />}
                            {currentSample.id === "csv" && <CsvPreviewView tab={currentTab} />}
                            {currentSample.id === "har" && <HarPreviewView tab={currentTab} />}
                            {currentSample.id === "vcf" && <VcfPreviewView tab={currentTab} />}
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}

/* =========================================================================
   1. EML PREVIEW VIEW
   ========================================================================= */
function EmlPreviewView({ tab }: { tab: string }) {
    if (tab === "Headers") {
        return (
            <div className="space-y-3 font-mono text-xs text-on-surface-variant">
                <div className="p-3.5 rounded-xl bg-surface-container-low [html.light_&]:bg-[#f8fafc] border border-outline-variant/30 [html.light_&]:border-[#e6eaf0] space-y-2">
                    <div><strong className="text-on-surface">Message-ID:</strong> &lt;20260828.101422.48291@mail.example.com&gt;</div>
                    <div><strong className="text-on-surface">MIME-Version:</strong> 1.0</div>
                    <div><strong className="text-on-surface">Content-Type:</strong> multipart/mixed; boundary=&quot;----=_NextPart_001_A8F2&quot;</div>
                    <div><strong className="text-on-surface">X-Mailer:</strong> FileViewerHub Diagnostic Mail Engine v2.4</div>
                    <div><strong className="text-on-surface">DKIM-Signature:</strong> v=1; a=rsa-sha256; d=example.com; s=202608; c=relaxed/relaxed</div>
                    <div><strong className="text-on-surface">Received:</strong> from mx-east.example.com (198.51.100.24) by mail.fileviewerhub.local</div>
                </div>
            </div>
        );
    }

    if (tab === "Attachments") {
        return (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-4 rounded-xl bg-surface-container-low [html.light_&]:bg-[#f8fafc] border border-outline-variant/30 [html.light_&]:border-[#e6eaf0] flex items-center justify-between">
                    <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
                            <MdOutlineInsertDriveFile className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                            <div className="font-semibold text-xs md:text-sm text-on-surface truncate">
                                quarterly_summary.pdf
                            </div>
                            <div className="text-[11px] text-on-surface-variant">PDF Document · 1.2 MB</div>
                        </div>
                    </div>
                    <span className="px-2 py-1 rounded-md bg-primary/10 text-primary text-[10px] font-bold">
                        READY
                    </span>
                </div>

                <div className="p-4 rounded-xl bg-surface-container-low [html.light_&]:bg-[#f8fafc] border border-outline-variant/30 [html.light_&]:border-[#e6eaf0] flex items-center justify-between">
                    <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
                            <MdOutlineInsertDriveFile className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                            <div className="font-semibold text-xs md:text-sm text-on-surface truncate">
                                assets_spec.json
                            </div>
                            <div className="text-[11px] text-on-surface-variant">JSON Schema · 48 KB</div>
                        </div>
                    </div>
                    <span className="px-2 py-1 rounded-md bg-primary/10 text-primary text-[10px] font-bold">
                        READY
                    </span>
                </div>
            </div>
        );
    }

    // Default: Message Tab
    return (
        <div className="space-y-4 text-xs md:text-sm">
            {/* Email Meta Card */}
            <div className="p-3.5 rounded-xl bg-surface-container-low [html.light_&]:bg-[#f8fafc] border border-outline-variant/30 [html.light_&]:border-[#e6eaf0] space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                        <span className="font-semibold text-on-surface">From: </span>
                        <span className="text-on-surface-variant">Alex Morgan &lt;alex@example.com&gt;</span>
                    </div>
                    <span className="text-[11px] text-on-surface-variant font-mono">Aug 28, 2026 · 10:14 AM</span>
                </div>
                <div>
                    <span className="font-semibold text-on-surface">To: </span>
                    <span className="text-on-surface-variant">team@example.com</span>
                </div>
                <div>
                    <span className="font-semibold text-on-surface">Subject: </span>
                    <span className="font-bold text-on-surface">Project Status &amp; Q3 Milestone Update</span>
                </div>
            </div>

            {/* Body text */}
            <div className="p-4 rounded-xl bg-surface [html.light_&]:bg-white border border-outline-variant/20 [html.light_&]:border-[#edf2f7] leading-relaxed text-on-surface space-y-2.5">
                <p>Hi Team,</p>
                <p>
                    Here is the latest progress report on our browser-based file inspection modules.
                    All performance benchmarks are green and memory consumption during streaming decoders has dropped by 38%.
                </p>
                <p>
                    Please review the attached quarterly summary before tomorrow morning&apos;s product synchronization meeting.
                </p>
            </div>

            {/* Attachments Footer */}
            <div className="flex items-center gap-2 flex-wrap pt-1">
                <span className="text-xs font-semibold text-on-surface flex items-center gap-1">
                    <MdAttachFile className="w-4 h-4 text-primary" /> 2 Attachments:
                </span>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-surface-container-high/60 [html.light_&]:bg-[#f1f5f9] border border-outline-variant/30 text-xs font-mono text-on-surface">
                    quarterly_summary.pdf <span className="opacity-60">(1.2 MB)</span>
                </span>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-surface-container-high/60 [html.light_&]:bg-[#f1f5f9] border border-outline-variant/30 text-xs font-mono text-on-surface">
                    assets_spec.json <span className="opacity-60">(48 KB)</span>
                </span>
            </div>
        </div>
    );
}

/* =========================================================================
   2. SQLITE PREVIEW VIEW
   ========================================================================= */
function SqlitePreviewView({ tab }: { tab: string }) {
    const [selectedTable, setSelectedTable] = useState<"customers" | "orders" | "products">("customers");

    if (tab === "Schema") {
        return (
            <div className="p-4 rounded-xl bg-surface-container-low [html.light_&]:bg-[#f8fafc] border border-outline-variant/30 [html.light_&]:border-[#e6eaf0] font-mono text-xs text-on-surface space-y-2 overflow-x-auto">
                <div className="text-primary font-bold">-- Database Table Definitions</div>
                <div>
                    <span className="text-primary font-semibold">CREATE TABLE</span> customers (
                </div>
                <div className="pl-4">id <span className="text-on-surface-variant font-semibold">INTEGER PRIMARY KEY AUTOINCREMENT</span>,</div>
                <div className="pl-4">name <span className="text-on-surface-variant font-semibold">TEXT NOT NULL</span>,</div>
                <div className="pl-4">email <span className="text-on-surface-variant font-semibold">TEXT UNIQUE NOT NULL</span>,</div>
                <div className="pl-4">status <span className="text-on-surface-variant font-semibold">TEXT DEFAULT &apos;Active&apos;</span>,</div>
                <div className="pl-4">created_at <span className="text-on-surface-variant font-semibold">DATETIME DEFAULT CURRENT_TIMESTAMP</span></div>
                <div>);</div>
                <div className="pt-2 text-on-surface-variant">CREATE INDEX idx_customers_email ON customers(email);</div>
            </div>
        );
    }

    if (tab === "Info") {
        return (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3.5 rounded-xl bg-surface-container-low [html.light_&]:bg-[#f8fafc] border border-outline-variant/30 text-center">
                    <div className="text-[11px] font-medium text-on-surface-variant">Tables</div>
                    <div className="text-lg font-bold text-primary mt-1">3</div>
                </div>
                <div className="p-3.5 rounded-xl bg-surface-container-low [html.light_&]:bg-[#f8fafc] border border-outline-variant/30 text-center">
                    <div className="text-[11px] font-medium text-on-surface-variant">Total Rows</div>
                    <div className="text-lg font-bold text-on-surface mt-1">1,420</div>
                </div>
                <div className="p-3.5 rounded-xl bg-surface-container-low [html.light_&]:bg-[#f8fafc] border border-outline-variant/30 text-center">
                    <div className="text-[11px] font-medium text-on-surface-variant">Page Size</div>
                    <div className="text-lg font-bold text-on-surface mt-1">4,096 B</div>
                </div>
                <div className="p-3.5 rounded-xl bg-surface-container-low [html.light_&]:bg-[#f8fafc] border border-outline-variant/30 text-center">
                    <div className="text-[11px] font-medium text-on-surface-variant">SQLite Version</div>
                    <div className="text-lg font-bold text-primary mt-1">v3.45</div>
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-3">
            {/* Table Selector bar */}
            <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-1.5">
                    <span className="text-xs font-semibold text-on-surface-variant">Table:</span>
                    {(["customers", "orders", "products"] as const).map((tbl) => (
                        <button
                            key={tbl}
                            type="button"
                            onClick={() => setSelectedTable(tbl)}
                            className={`px-2.5 py-1 rounded-lg text-xs font-mono font-medium transition-colors cursor-pointer ${selectedTable === tbl
                                ? "bg-primary/15 text-primary border border-primary/30 font-bold"
                                : "bg-surface-container-low [html.light_&]:bg-[#f1f5f9] text-on-surface-variant hover:text-on-surface"
                                }`}
                        >
                            {tbl}
                        </button>
                    ))}
                </div>
                <span className="text-[11px] font-mono text-on-surface-variant">
                    Showing 3 records
                </span>
            </div>

            {/* Interactive Table Container */}
            <div className="overflow-x-auto rounded-xl border border-outline-variant/30 [html.light_&]:border-[#e6eaf0]">
                <table className="w-full text-left text-xs font-mono border-collapse">
                    <thead>
                        <tr className="bg-surface-container-high/50 [html.light_&]:bg-[#f8fafc] text-on-surface border-b border-outline-variant/30">
                            <th className="p-2.5 font-bold">id</th>
                            <th className="p-2.5 font-bold">name</th>
                            <th className="p-2.5 font-bold">email</th>
                            <th className="p-2.5 font-bold">status</th>
                            <th className="p-2.5 font-bold">created_at</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-outline-variant/20 text-on-surface-variant">
                        <tr className="hover:bg-surface-container-low/50 [html.light_&]:hover:bg-slate-50">
                            <td className="p-2.5 text-primary font-bold">1</td>
                            <td className="p-2.5 text-on-surface font-semibold">Alex Morgan</td>
                            <td className="p-2.5">alex@example.com</td>
                            <td className="p-2.5">
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-primary/10 text-primary">
                                    ACTIVE
                                </span>
                            </td>
                            <td className="p-2.5">2026-08-20</td>
                        </tr>
                        <tr className="hover:bg-surface-container-low/50 [html.light_&]:hover:bg-slate-50">
                            <td className="p-2.5 text-primary font-bold">2</td>
                            <td className="p-2.5 text-on-surface font-semibold">Sarah Lee</td>
                            <td className="p-2.5">sarah@example.com</td>
                            <td className="p-2.5">
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-primary/10 text-primary">
                                    ACTIVE
                                </span>
                            </td>
                            <td className="p-2.5">2026-08-22</td>
                        </tr>
                        <tr className="hover:bg-surface-container-low/50 [html.light_&]:hover:bg-slate-50">
                            <td className="p-2.5 text-primary font-bold">3</td>
                            <td className="p-2.5 text-on-surface font-semibold">Chris Park</td>
                            <td className="p-2.5">chris@example.com</td>
                            <td className="p-2.5">
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400">
                                    PENDING
                                </span>
                            </td>
                            <td className="p-2.5">2026-08-25</td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </div>
    );
}

/* =========================================================================
   3. GPX PREVIEW VIEW
   ========================================================================= */
function GpxPreviewView({ tab }: { tab: string }) {
    if (tab === "Track Data") {
        return (
            <div className="overflow-x-auto rounded-xl border border-outline-variant/30 [html.light_&]:border-[#e6eaf0]">
                <table className="w-full text-left text-xs font-mono border-collapse">
                    <thead>
                        <tr className="bg-surface-container-high/50 [html.light_&]:bg-[#f8fafc] text-on-surface border-b border-outline-variant/30">
                            <th className="p-2.5 font-bold">#</th>
                            <th className="p-2.5 font-bold">Latitude</th>
                            <th className="p-2.5 font-bold">Longitude</th>
                            <th className="p-2.5 font-bold">Elevation</th>
                            <th className="p-2.5 font-bold">Time (UTC)</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-outline-variant/20 text-on-surface-variant">
                        <tr>
                            <td className="p-2.5 text-primary font-bold">1</td>
                            <td className="p-2.5">37.774929° N</td>
                            <td className="p-2.5">122.419416° W</td>
                            <td className="p-2.5 text-on-surface font-semibold">1,520 m</td>
                            <td className="p-2.5">08:14:02Z</td>
                        </tr>
                        <tr>
                            <td className="p-2.5 text-primary font-bold">2</td>
                            <td className="p-2.5">37.775812° N</td>
                            <td className="p-2.5">122.420108° W</td>
                            <td className="p-2.5 text-on-surface font-semibold">1,610 m</td>
                            <td className="p-2.5">08:29:40Z</td>
                        </tr>
                        <tr>
                            <td className="p-2.5 text-primary font-bold">3</td>
                            <td className="p-2.5">37.778104° N</td>
                            <td className="p-2.5">122.423980° W</td>
                            <td className="p-2.5 text-on-surface font-semibold">1,840 m</td>
                            <td className="p-2.5">09:12:18Z</td>
                        </tr>
                    </tbody>
                </table>
            </div>
        );
    }

    if (tab === "Info") {
        return (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3.5 rounded-xl bg-surface-container-low [html.light_&]:bg-[#f8fafc] border border-outline-variant/30 text-center">
                    <div className="text-[11px] font-medium text-on-surface-variant">Total Distance</div>
                    <div className="text-lg font-bold text-primary mt-1">12.4 km</div>
                </div>
                <div className="p-3.5 rounded-xl bg-surface-container-low [html.light_&]:bg-[#f8fafc] border border-outline-variant/30 text-center">
                    <div className="text-[11px] font-medium text-on-surface-variant">Elevation Gain</div>
                    <div className="text-lg font-bold text-on-surface mt-1">+320 m</div>
                </div>
                <div className="p-3.5 rounded-xl bg-surface-container-low [html.light_&]:bg-[#f8fafc] border border-outline-variant/30 text-center">
                    <div className="text-[11px] font-medium text-on-surface-variant">Duration</div>
                    <div className="text-lg font-bold text-on-surface mt-1">2h 15m</div>
                </div>
                <div className="p-3.5 rounded-xl bg-surface-container-low [html.light_&]:bg-[#f8fafc] border border-outline-variant/30 text-center">
                    <div className="text-[11px] font-medium text-on-surface-variant">Track Points</div>
                    <div className="text-lg font-bold text-primary mt-1">542</div>
                </div>
            </div>
        );
    }

    // Default: Map & Elevation Route SVG Preview
    return (
        <div className="space-y-3">
            {/* Visual Vector Route & Elevation Chart */}
            <div className="relative w-full h-[180px] md:h-[200px] rounded-xl bg-surface-container-low [html.light_&]:bg-[#f1f5f9]/70 border border-outline-variant/30 overflow-hidden flex items-center justify-center">
                {/* SVG Route Visualization */}
                <svg
                    viewBox="0 0 600 200"
                    className="w-full h-full text-primary"
                    preserveAspectRatio="none"
                >
                    <defs>
                        <linearGradient id="gpxGradient" x1="0%" y1="0%" x2="0%" y2="100%">
                            <stop offset="0%" stopColor="currentColor" stopOpacity="0.3" />
                            <stop offset="100%" stopColor="currentColor" stopOpacity="0.0" />
                        </linearGradient>
                    </defs>
                    {/* Elevation Area Fill */}
                    <path
                        d="M 0,160 Q 90,130 160,145 T 320,80 T 460,95 T 600,40 L 600,200 L 0,200 Z"
                        fill="url(#gpxGradient)"
                    />
                    {/* Route Profile Line */}
                    <path
                        d="M 0,160 Q 90,130 160,145 T 320,80 T 460,95 T 600,40"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="3.5"
                        strokeLinecap="round"
                    />
                    {/* Start Marker */}
                    <circle cx="30" cy="155" r="5" fill="#10b981" stroke="#ffffff" strokeWidth="2" />
                    {/* Summit Marker */}
                    <circle cx="600" cy="40" r="5" fill="#ef4444" stroke="#ffffff" strokeWidth="2" />
                </svg>

                {/* Start / Finish Pins Overlaid */}
                <div className="absolute left-4 bottom-4 px-2 py-1 rounded-md bg-surface-container/90 [html.light_&]:bg-white/90 border border-outline-variant/30 text-[11px] font-semibold text-on-surface shadow-xs">
                    🏁 Start: 1,520 m
                </div>
                <div className="absolute right-4 top-4 px-2 py-1 rounded-md bg-surface-container/90 [html.light_&]:bg-white/90 border border-outline-variant/30 text-[11px] font-semibold text-on-surface shadow-xs">
                    🏔️ Summit: 1,840 m
                </div>
            </div>

            {/* Metrics Row */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                <div className="px-3 py-2 rounded-xl bg-surface-container-low [html.light_&]:bg-[#f8fafc] border border-outline-variant/20">
                    <div className="text-[10px] text-on-surface-variant font-medium">Distance</div>
                    <div className="text-xs md:text-sm font-bold text-on-surface">12.4 km</div>
                </div>
                <div className="px-3 py-2 rounded-xl bg-surface-container-low [html.light_&]:bg-[#f8fafc] border border-outline-variant/20">
                    <div className="text-[10px] text-on-surface-variant font-medium">Elev Gain</div>
                    <div className="text-xs md:text-sm font-bold text-primary">+320 m</div>
                </div>
                <div className="px-3 py-2 rounded-xl bg-surface-container-low [html.light_&]:bg-[#f8fafc] border border-outline-variant/20">
                    <div className="text-[10px] text-on-surface-variant font-medium">Duration</div>
                    <div className="text-xs md:text-sm font-bold text-on-surface">2h 15m</div>
                </div>
                <div className="px-3 py-2 rounded-xl bg-surface-container-low [html.light_&]:bg-[#f8fafc] border border-outline-variant/20">
                    <div className="text-[10px] text-on-surface-variant font-medium">Points</div>
                    <div className="text-xs md:text-sm font-bold text-on-surface">542</div>
                </div>
            </div>
        </div>
    );
}

/* =========================================================================
   4. CSV PREVIEW VIEW
   ========================================================================= */
function CsvPreviewView({ tab }: { tab: string }) {
    if (tab === "Columns") {
        return (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {[
                    { name: "Order ID", type: "Integer (Unique)" },
                    { name: "Customer", type: "String / Text" },
                    { name: "Status", type: "Enum ('Paid', 'Pending')" },
                    { name: "Total", type: "Currency ($ USD)" },
                    { name: "Date", type: "ISO Date (YYYY-MM-DD)" },
                ].map((col) => (
                    <div
                        key={col.name}
                        className="p-3 rounded-xl bg-surface-container-low [html.light_&]:bg-[#f8fafc] border border-outline-variant/30 flex items-center justify-between"
                    >
                        <span className="font-mono font-bold text-xs text-on-surface">{col.name}</span>
                        <span className="text-[11px] font-mono text-primary bg-primary/10 px-2 py-0.5 rounded-md">
                            {col.type}
                        </span>
                    </div>
                ))}
            </div>
        );
    }

    if (tab === "Info") {
        return (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3.5 rounded-xl bg-surface-container-low [html.light_&]:bg-[#f8fafc] border border-outline-variant/30 text-center">
                    <div className="text-[11px] font-medium text-on-surface-variant">Delimiter</div>
                    <div className="text-lg font-bold text-primary mt-1">, (Comma)</div>
                </div>
                <div className="p-3.5 rounded-xl bg-surface-container-low [html.light_&]:bg-[#f8fafc] border border-outline-variant/30 text-center">
                    <div className="text-[11px] font-medium text-on-surface-variant">Total Rows</div>
                    <div className="text-lg font-bold text-on-surface mt-1">1,250</div>
                </div>
                <div className="p-3.5 rounded-xl bg-surface-container-low [html.light_&]:bg-[#f8fafc] border border-outline-variant/30 text-center">
                    <div className="text-[11px] font-medium text-on-surface-variant">Columns</div>
                    <div className="text-lg font-bold text-on-surface mt-1">5</div>
                </div>
                <div className="p-3.5 rounded-xl bg-surface-container-low [html.light_&]:bg-[#f8fafc] border border-outline-variant/30 text-center">
                    <div className="text-[11px] font-medium text-on-surface-variant">Encoding</div>
                    <div className="text-lg font-bold text-primary mt-1">UTF-8</div>
                </div>
            </div>
        );
    }

    // Default: Table Tab
    return (
        <div className="space-y-3">
            <div className="overflow-x-auto rounded-xl border border-outline-variant/30 [html.light_&]:border-[#e6eaf0]">
                <table className="w-full text-left text-xs font-mono border-collapse">
                    <thead>
                        <tr className="bg-surface-container-high/50 [html.light_&]:bg-[#f8fafc] text-on-surface border-b border-outline-variant/30">
                            <th className="p-2.5 font-bold">Order ID</th>
                            <th className="p-2.5 font-bold">Customer</th>
                            <th className="p-2.5 font-bold">Status</th>
                            <th className="p-2.5 font-bold">Total</th>
                            <th className="p-2.5 font-bold">Date</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-outline-variant/20 text-on-surface-variant">
                        <tr className="hover:bg-surface-container-low/50 [html.light_&]:hover:bg-slate-50">
                            <td className="p-2.5 text-primary font-bold">1001</td>
                            <td className="p-2.5 text-on-surface font-semibold">Alex Morgan</td>
                            <td className="p-2.5">
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-primary/10 text-primary">
                                    Paid
                                </span>
                            </td>
                            <td className="p-2.5 text-on-surface font-semibold">$89.00</td>
                            <td className="p-2.5">2026-08-28</td>
                        </tr>
                        <tr className="hover:bg-surface-container-low/50 [html.light_&]:hover:bg-slate-50">
                            <td className="p-2.5 text-primary font-bold">1002</td>
                            <td className="p-2.5 text-on-surface font-semibold">Sarah Lee</td>
                            <td className="p-2.5">
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400">
                                    Pending
                                </span>
                            </td>
                            <td className="p-2.5 text-on-surface font-semibold">$42.50</td>
                            <td className="p-2.5">2026-08-27</td>
                        </tr>
                        <tr className="hover:bg-surface-container-low/50 [html.light_&]:hover:bg-slate-50">
                            <td className="p-2.5 text-primary font-bold">1003</td>
                            <td className="p-2.5 text-on-surface font-semibold">Chris Park</td>
                            <td className="p-2.5">
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-primary/10 text-primary">
                                    Paid
                                </span>
                            </td>
                            <td className="p-2.5 text-on-surface font-semibold">$120.00</td>
                            <td className="p-2.5">2026-08-26</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <div className="flex items-center justify-between text-[11px] font-mono text-on-surface-variant pt-1">
                <span>Rows: 3 of 1,250</span>
                <span>Columns: 5</span>
            </div>
        </div>
    );
}

/* =========================================================================
   5. HAR PREVIEW VIEW
   ========================================================================= */
function HarPreviewView({ tab }: { tab: string }) {
    if (tab === "Summary") {
        return (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3.5 rounded-xl bg-surface-container-low [html.light_&]:bg-[#f8fafc] border border-outline-variant/30 text-center">
                    <div className="text-[11px] font-medium text-on-surface-variant">Requests</div>
                    <div className="text-lg font-bold text-primary mt-1">4</div>
                </div>
                <div className="p-3.5 rounded-xl bg-surface-container-low [html.light_&]:bg-[#f8fafc] border border-outline-variant/30 text-center">
                    <div className="text-[11px] font-medium text-on-surface-variant">Transferred</div>
                    <div className="text-lg font-bold text-on-surface mt-1">24.4 KB</div>
                </div>
                <div className="p-3.5 rounded-xl bg-surface-container-low [html.light_&]:bg-[#f8fafc] border border-outline-variant/30 text-center">
                    <div className="text-[11px] font-medium text-on-surface-variant">Client Errors</div>
                    <div className="text-lg font-bold text-amber-500 mt-1">1</div>
                </div>
                <div className="p-3.5 rounded-xl bg-surface-container-low [html.light_&]:bg-[#f8fafc] border border-outline-variant/30 text-center">
                    <div className="text-[11px] font-medium text-on-surface-variant">Domains</div>
                    <div className="text-lg font-bold text-primary mt-1">1</div>
                </div>
            </div>
        );
    }

    if (tab === "Sanitizer") {
        return (
            <div className="p-4 rounded-xl bg-primary/5 border border-primary/25 space-y-3">
                <div className="flex items-center gap-2 text-xs md:text-sm font-bold text-primary">
                    <MdSecurity className="w-5 h-5 text-primary" />
                    <span>Client-Side Privacy Sanitizer</span>
                </div>
                <p className="text-xs text-on-surface-variant leading-relaxed">
                    1 sensitive token detected in request headers (<code className="bg-surface-variant/40 px-1.5 py-0.5 rounded text-on-surface">Authorization: Bearer ****</code>).
                    Sanitizer automatically masks tokens, session cookies, and credentials before export.
                </p>
                <div className="flex items-center gap-2 text-[11px] font-mono text-primary">
                    <MdCheckCircle className="w-4 h-4" /> 0 plaintext credentials shared
                </div>
            </div>
        );
    }

    // Default: Requests Tab
    return (
        <div className="space-y-2.5 font-mono text-xs">
            {[
                { method: "GET", path: "/api/v1/products", status: 200, time: "124 ms", size: "4.2 KB", isErr: false },
                { method: "POST", path: "/api/v1/auth/login", status: 401, time: "87 ms", size: "512 B", isErr: true },
                { method: "GET", path: "/assets/dashboard.js", status: 200, time: "42 ms", size: "18.6 KB", isErr: false },
                { method: "GET", path: "/api/v1/user/profile", status: 200, time: "198 ms", size: "1.1 KB", isErr: false },
            ].map((req, i) => (
                <div
                    key={i}
                    className="p-3 rounded-xl bg-surface-container-low [html.light_&]:bg-[#f8fafc] border border-outline-variant/30 [html.light_&]:border-[#e6eaf0] flex items-center justify-between gap-2 flex-wrap"
                >
                    <div className="flex items-center gap-2.5 min-w-0">
                        <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold ${req.method === "GET"
                                ? "bg-primary/15 text-primary"
                                : "bg-blue-500/15 text-blue-600 dark:text-blue-400"
                                }`}
                        >
                            {req.method}
                        </span>
                        <span className="font-semibold text-on-surface truncate">{req.path}</span>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                        <span
                            className={`font-bold ${req.isErr ? "text-amber-500" : "text-primary"
                                }`}
                        >
                            {req.status}
                        </span>
                        <span className="text-on-surface-variant/80">{req.time}</span>
                        <span className="text-on-surface-variant/60">{req.size}</span>
                    </div>
                </div>
            ))}
        </div>
    );
}

/* =========================================================================
   6. VCF PREVIEW VIEW
   ========================================================================= */
function VcfPreviewView({ tab }: { tab: string }) {
    if (tab === "Fields") {
        return (
            <div className="p-4 rounded-xl bg-surface-container-low [html.light_&]:bg-[#f8fafc] border border-outline-variant/30 [html.light_&]:border-[#e6eaf0] font-mono text-xs text-on-surface space-y-1.5 overflow-x-auto">
                <div className="text-primary font-bold">BEGIN:VCARD</div>
                <div>VERSION:4.0</div>
                <div>N:Morgan;Alex;;;</div>
                <div>FN:Alex Morgan</div>
                <div>ORG:Acme Corp;Product Engineering</div>
                <div>TITLE:Design Lead</div>
                <div>EMAIL;type=INTERNET;type=WORK:alex@example.com</div>
                <div>TEL;type=CELL;type=VOICE:+15550100</div>
                <div>ADR;type=WORK:;;100 Innovation Way;San Francisco;CA;94107;USA</div>
                <div className="text-primary font-bold">END:VCARD</div>
            </div>
        );
    }

    if (tab === "Info") {
        return (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3.5 rounded-xl bg-surface-container-low [html.light_&]:bg-[#f8fafc] border border-outline-variant/30 text-center">
                    <div className="text-[11px] font-medium text-on-surface-variant">Format</div>
                    <div className="text-lg font-bold text-primary mt-1">vCard 4.0</div>
                </div>
                <div className="p-3.5 rounded-xl bg-surface-container-low [html.light_&]:bg-[#f8fafc] border border-outline-variant/30 text-center">
                    <div className="text-[11px] font-medium text-on-surface-variant">Contacts</div>
                    <div className="text-lg font-bold text-on-surface mt-1">2</div>
                </div>
                <div className="p-3.5 rounded-xl bg-surface-container-low [html.light_&]:bg-[#f8fafc] border border-outline-variant/30 text-center">
                    <div className="text-[11px] font-medium text-on-surface-variant">Encoding</div>
                    <div className="text-lg font-bold text-on-surface mt-1">UTF-8</div>
                </div>
                <div className="p-3.5 rounded-xl bg-surface-container-low [html.light_&]:bg-[#f8fafc] border border-outline-variant/30 text-center">
                    <div className="text-[11px] font-medium text-on-surface-variant">Export</div>
                    <div className="text-lg font-bold text-primary mt-1">CSV / JSON</div>
                </div>
            </div>
        );
    }

    // Default: Contacts Tab
    return (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Contact 1 */}
            <div className="p-4 rounded-xl bg-surface-container-low [html.light_&]:bg-[#f8fafc] border border-outline-variant/30 [html.light_&]:border-[#e6eaf0] space-y-2.5">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-primary/15 text-primary font-bold text-sm flex items-center justify-center shrink-0">
                        AM
                    </div>
                    <div className="min-w-0">
                        <div className="font-bold text-xs md:text-sm text-on-surface truncate">
                            Alex Morgan
                        </div>
                        <div className="text-[11px] text-on-surface-variant truncate">
                            Design Lead · Acme Corp
                        </div>
                    </div>
                </div>
                <div className="space-y-1 text-xs text-on-surface-variant border-t border-outline-variant/20 pt-2">
                    <div><strong className="text-on-surface">Email:</strong> alex@example.com</div>
                    <div><strong className="text-on-surface">Phone:</strong> +1 (555) 0100</div>
                    <div><strong className="text-on-surface">Location:</strong> San Francisco, CA</div>
                </div>
            </div>

            {/* Contact 2 */}
            <div className="p-4 rounded-xl bg-surface-container-low [html.light_&]:bg-[#f8fafc] border border-outline-variant/30 [html.light_&]:border-[#e6eaf0] space-y-2.5">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-primary/15 text-primary font-bold text-sm flex items-center justify-center shrink-0">
                        SL
                    </div>
                    <div className="min-w-0">
                        <div className="font-bold text-xs md:text-sm text-on-surface truncate">
                            Sarah Lee
                        </div>
                        <div className="text-[11px] text-on-surface-variant truncate">
                            VP of Engineering · CloudScale
                        </div>
                    </div>
                </div>
                <div className="space-y-1 text-xs text-on-surface-variant border-t border-outline-variant/20 pt-2">
                    <div><strong className="text-on-surface">Email:</strong> sarah@example.com</div>
                    <div><strong className="text-on-surface">Phone:</strong> +1 (555) 0101</div>
                    <div><strong className="text-on-surface">Location:</strong> New York, NY</div>
                </div>
            </div>
        </div>
    );
}