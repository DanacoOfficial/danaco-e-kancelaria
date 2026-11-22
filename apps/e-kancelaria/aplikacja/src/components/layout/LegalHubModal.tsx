// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
"use client";

import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import React from "react";
import {
  X, Scale, Info, HelpCircle, Briefcase,
  ChevronDown, Search, Copy, Check, Printer, List,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import ReactMarkdown from "react-markdown";
import { legalPanels } from "@/data/legal-hub-panels";
import { legalContent } from "@/data/legal/content";
import { drukujWezel } from "./druk-dokumentu";

interface LegalHubModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialPanel?: string;
}

/* ── Static config ─────────────────────────────────────────── */

const SECTIONS: { key: string; label: string; Icon: LucideIcon }[] = [
  { key: "legal",   label: "Dokumenty prawne", Icon: Scale },
  { key: "info",    label: "Informacje",        Icon: Info },
  { key: "faq",     label: "FAQ",               Icon: HelpCircle },
  { key: "faq-b2b", label: "Danaco Core",       Icon: Briefcase },
];

// Kept as full strings so Tailwind scanner picks them up
const SECTION_BG: Record<string, string> = {
  "legal":   "bg-[var(--color-brand-primary)]/[0.13] hover:bg-[var(--color-brand-primary)]/[0.18]",
  "info":    "bg-[var(--color-brand-primary)]/[0.09] hover:bg-[var(--color-brand-primary)]/[0.14]",
  "faq":     "bg-[var(--color-brand-primary)]/[0.06] hover:bg-[var(--color-brand-primary)]/[0.10]",
  "faq-b2b": "bg-[var(--color-brand-primary)]/[0.03] hover:bg-[var(--color-brand-primary)]/[0.07]",
};

const SESSION_KEY = "legal-hub-panel";

/* ── Helpers ───────────────────────────────────────────────── */

const slugify = (text: string) =>
  text
    .toLowerCase()
    .replace(/ą/g, "a").replace(/ć/g, "c").replace(/ę/g, "e")
    .replace(/ł/g, "l").replace(/ń/g, "n").replace(/ó/g, "o")
    .replace(/ś/g, "s").replace(/ź/g, "z").replace(/ż/g, "z")
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9-]/g, "")
    .replace(/^-+|-+$/g, "");

// Safely extract plain text from ReactNode (react-markdown passes nested nodes)
function nodeText(node: React.ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(nodeText).join("");
  if (React.isValidElement(node)) {
    return nodeText((node.props as { children?: React.ReactNode }).children ?? "");
  }
  return "";
}

const extractToc = (markdown: string) =>
  markdown
    .split("\n")
    .filter((l) => l.startsWith("## ") || l.startsWith("### "))
    .map((l) => ({
      text: l.replace(/^#{2,3} /, ""),
      level: l.startsWith("### ") ? 3 : 2,
      id: slugify(l.replace(/^#{2,3} /, "")),
    }));

/* ── Component ─────────────────────────────────────────────── */

export default function LegalHubModal({
  isOpen,
  onClose,
  initialPanel = "regulamin",
}: LegalHubModalProps) {
  /* State */
  const [activePanel, setActivePanel]     = useState(initialPanel);
  const [openSections, setOpenSections]   = useState<Record<string, boolean>>({
    legal: true, info: false, faq: false, "faq-b2b": false,
  });
  const [searchQuery, setSearchQuery]     = useState("");
  const [readingProgress, setProgress]   = useState(0);
  const [copied, setCopied]               = useState(false);
  const [tocOpen, setTocOpen]             = useState(false);
  const [mobileNavGroup, setMobileNavGroup] = useState("legal");

  /* Refs */
  const contentRef = useRef<HTMLDivElement>(null);
  const modalRef   = useRef<HTMLDivElement>(null);
  const searchRef  = useRef<HTMLInputElement>(null);

  /* Derived */
  const activePanelData = useMemo(() => legalPanels.find((p) => p.id === activePanel), [activePanel]);
  const activeGroup     = activePanelData?.group ?? "legal";
  const markdown        = legalContent[activePanel] ?? "";
  const tocItems        = useMemo(() => extractToc(markdown), [markdown]);
  const breadcrumbGroup = SECTIONS.find((s) => s.key === activeGroup)?.label ?? "";

  const panelsByGroup = useMemo(() => ({
    legal:   legalPanels.filter((p) => p.group === "legal"),
    info:    legalPanels.filter((p) => p.group === "info"),
    faq:     legalPanels.filter((p) => p.group === "faq"),
    "faq-b2b": legalPanels.filter((p) => p.group === "faq-b2b"),
  }), []);

  /* Handlers */
  // Stan panelu ustawiany w zdarzeniu albo w renderze — bez efektów.
  const ustawPanel = (id: string) => {
    const group = legalPanels.find((p) => p.id === id)?.group;
    if (group) setOpenSections({ legal: false, info: false, faq: false, "faq-b2b": false, [group]: true });
    setMobileNavGroup(group ?? "legal");
    if (id !== activePanel) { setProgress(0); setTocOpen(false); }
    setActivePanel(id);
    setSearchQuery("");
  };

  const handleSetPanel = (id: string) => {
    ustawPanel(id);
    try { sessionStorage.setItem(SESSION_KEY, id); } catch {}
  };

  // Otwarcie modalu (albo nowe wskazanie przy otwartym) zaczyna od panelu wywołującego.
  const wskazanie = isOpen ? initialPanel : null;
  const [ostatnieWskazanie, setOstatnieWskazanie] = useState<string | null>(null);
  if (wskazanie !== ostatnieWskazanie) {
    setOstatnieWskazanie(wskazanie);
    if (wskazanie) ustawPanel(wskazanie);
  }

  const toggleSection = useCallback((key: string) => {
    setOpenSections((prev) => ({
      legal: false, info: false, faq: false, "faq-b2b": false,
      [key]: !prev[key],
    }));
  }, []);

  const scrollToHeading = useCallback((id: string) => {
    const container = contentRef.current;
    // Use attribute selector — works with all ID values including those with special chars
    const el = container?.querySelector(`[id="${id}"]`) as HTMLElement | null;
    if (container && el) {
      const top = el.getBoundingClientRect().top - container.getBoundingClientRect().top + container.scrollTop - 16;
      container.scrollTo({ top, behavior: "smooth" });
    }
  }, []);

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(markdown);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  }, [markdown]);

  const handlePrint = useCallback(() => {
    if (contentRef.current) drukujWezel(contentRef.current);
    else window.print();
  }, []);

  /* Search results */
  const searchResults = useMemo(() => {
    if (!searchQuery.trim()) return null;
    const q = searchQuery.toLowerCase();
    return legalPanels.filter((p) => p.label.toLowerCase().includes(q));
  }, [searchQuery]);

  /* Effects */

  // Open / close modal
  useEffect(() => {
    if (!isOpen) return;
    document.body.style.overflow = "hidden";
    try { sessionStorage.setItem(SESSION_KEY, initialPanel); } catch {}
    return () => { document.body.style.overflow = ""; };
  }, [isOpen, initialPanel]);

  // Scroll to top on panel change
  useEffect(() => {
    contentRef.current?.scrollTo(0, 0);
  }, [activePanel]);

  // Keyboard shortcuts
  useEffect(() => {
    if (!isOpen) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") { onClose(); return; }
      if (e.key === "/" && (document.activeElement as HTMLElement)?.tagName !== "INPUT") {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [isOpen, onClose]);

  // Focus trap; lista elementów liczona przy każdym Tab (zmienia się z panelem), po zamknięciu fokus wraca do wywołującego.
  useEffect(() => {
    if (!isOpen || !modalRef.current) return;
    const modal = modalRef.current;
    const wywolujacy = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const elementy = () => modal.querySelectorAll<HTMLElement>(
      'button:not([disabled]), [href], input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    elementy()[0]?.focus();
    const trap = (e: KeyboardEvent) => {
      if (e.key !== "Tab") return;
      const lista = elementy();
      const first = lista[0];
      const last  = lista[lista.length - 1];
      if (!first) return;
      const poza = !modal.contains(document.activeElement);
      if (e.shiftKey) {
        if (poza || document.activeElement === first) { e.preventDefault(); last?.focus(); }
      } else {
        if (poza || document.activeElement === last)  { e.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener("keydown", trap);
    return () => {
      document.removeEventListener("keydown", trap);
      if (wywolujacy?.isConnected) wywolujacy.focus();
    };
  }, [isOpen]);

  // Reading progress bar
  useEffect(() => {
    const el = contentRef.current;
    if (!el) return;
    const onScroll = () => {
      const { scrollTop, scrollHeight, clientHeight } = el;
      const total = scrollHeight - clientHeight;
      setProgress(total > 0 ? Math.round((scrollTop / total) * 100) : 100);
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, [activePanel, isOpen]);

  const handleOverlayClick = useCallback(
    (e: React.MouseEvent) => { if (e.target === e.currentTarget) onClose(); },
    [onClose]
  );

  if (!isOpen) return null;

  /* ── Sidebar item renderer ────────────────────────────── */
  const renderPanelBtn = (panel: (typeof legalPanels)[0]) => (
    <button
      key={panel.id}
      onClick={() => handleSetPanel(panel.id)}
      className={`w-full text-left px-3 py-[7px] rounded-lg text-[13px] leading-snug transition-all duration-150 flex items-center gap-2 ${
        activePanel === panel.id
          ? "bg-[var(--color-brand-primary)] text-white font-medium shadow-sm"
          : "text-gray-600 hover:bg-white hover:text-gray-900 hover:shadow-sm"
      }`}
    >
      <span
        className={`shrink-0 w-1.5 h-1.5 rounded-full transition-all ${
          activePanel === panel.id
            ? "bg-white/70"
            : "bg-[var(--color-brand-primary)]/25 group-hover:bg-[var(--color-brand-primary)]/50"
        }`}
      />
      {panel.label}
    </button>
  );

  /* ── JSX ──────────────────────────────────────────────── */
  return (
    <div
      className="fixed inset-0 z-[var(--z-popover)] flex items-center justify-center p-3 sm:p-6"
      data-czat-ukryj
      style={{ backgroundColor: "rgba(0,0,0,0.6)" }}
      onClick={handleOverlayClick}
      role="presentation"
    >
      <div
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="legal-hub-title"
        className="bg-white rounded-2xl shadow-2xl w-full max-w-[1000px] h-[90vh] flex flex-col animate-scale-in overflow-hidden ring-1 ring-black/5"
      >
        {/* ── Header ──────────────────────────────────────── */}
        <div className="relative shrink-0 overflow-hidden bg-gradient-to-br from-[#1a4a30] via-[var(--color-brand-primary)] to-[var(--color-brand-accent)]">
          <div
            className="absolute inset-0 opacity-[0.07]"
            style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E\")" }}
          />
          <div className="absolute top-0 right-0 w-32 h-32 bg-[var(--color-brand-gold)]/10 rounded-full -translate-y-1/2 translate-x-1/2 blur-2xl" />
          <div className="absolute bottom-0 left-1/3 w-24 h-24 bg-white/5 rounded-full translate-y-1/2 blur-xl" />
          <div className="relative flex items-center justify-between px-6 sm:px-8 py-4">
            <div className="flex items-center gap-4">
              <div>
                <span className="text-lg font-bold text-white">e-kancelaria</span>
                <span className="text-lg font-bold text-[var(--color-brand-gold)]">.app</span>
              </div>
              <div className="hidden sm:block w-px h-6 bg-white/20" />
              <h2 id="legal-hub-title" className="hidden sm:block text-[13px] font-medium text-white/70 tracking-wide">
                Centrum Informacji
              </h2>
            </div>
            <button
              onClick={onClose}
              aria-label="Zamknij"
              className="p-2.5 rounded-xl bg-white/5 border border-white/10 hover:bg-white/15 transition-all text-white/70 hover:text-white"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* ── Body ────────────────────────────────────────── */}
        <div className="flex flex-1 min-h-0">

          {/* ── Sidebar — desktop ───────────────────────── */}
          <aside className="hidden md:flex md:flex-col w-[234px] bg-gray-50/70 border-r border-gray-100 shrink-0">

            {/* Search */}
            <div className="px-3 pt-3 pb-2 shrink-0">
              <div className="relative">
                <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none" />
                <input
                  ref={searchRef}
                  aria-label="Szukaj w dokumentach"
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Szukaj… ( / )"
                  className="w-full pl-7 pr-7 py-1.5 text-[12px] rounded-lg border border-gray-200 bg-white focus:outline-none focus:ring-2 focus:ring-[var(--color-brand-primary)]/20 focus:border-[var(--color-brand-primary)] placeholder:text-gray-500"
                />
                {searchQuery && (
                  <button
                    aria-label="Wyczyść wyszukiwanie"
                    onClick={() => setSearchQuery("")}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-600"
                  >
                    <X size={11} />
                  </button>
                )}
              </div>
            </div>

            {/* Search results */}
            {searchResults !== null ? (
              <div className="flex-1 overflow-y-auto px-3 pb-3">
                {searchResults.length === 0 ? (
                  <p className="text-[12px] text-gray-500 text-center py-8">Brak wyników</p>
                ) : (
                  <div className="flex flex-col gap-0.5">
                    {searchResults.map(renderPanelBtn)}
                  </div>
                )}
              </div>
            ) : (
              /* Accordion navigation */
              <div className="flex-1 overflow-y-auto">
                {SECTIONS.map(({ key, label, Icon }, idx) => {
                  const panels = panelsByGroup[key as keyof typeof panelsByGroup] ?? [];
                  const isActive = activeGroup === key;
                  const bgCls   = SECTION_BG[key] ?? "";
                  return (
                    <div key={key}>
                      {idx > 0 && <div className="mx-5 border-t border-gray-200/70" />}
                      <div className={`px-3 ${idx === 0 ? "pt-2" : "pt-1"} pb-1`}>
                        <button
                          onClick={() => toggleSection(key)}
                          className={`w-full flex items-center justify-between px-2 py-2 rounded-lg transition-all group ${bgCls} ${
                            isActive ? "ring-1 ring-[var(--color-brand-primary)]/25 shadow-sm" : ""
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <Icon
                              size={13}
                              className={`text-[var(--color-brand-primary)] transition-opacity ${isActive ? "opacity-100" : "opacity-60"}`}
                            />
                            <span
                              className={`text-[11px] font-bold text-[var(--color-brand-primary)] uppercase tracking-[0.12em] transition-opacity ${
                                isActive ? "opacity-100" : "opacity-60"
                              }`}
                            >
                              {label}
                            </span>
                          </div>
                          <ChevronDown
                            size={14}
                            className={`text-[var(--color-brand-primary)] transition-all duration-200 ${
                              openSections[key] ? "rotate-0 opacity-60" : "-rotate-90 opacity-30"
                            } group-hover:opacity-70`}
                          />
                        </button>
                        <div
                          className={`flex flex-col gap-0.5 overflow-hidden transition-all duration-200 ease-in-out ${
                            openSections[key] ? "max-h-[500px] opacity-100 mt-1" : "max-h-0 opacity-0"
                          }`}
                        >
                          {panels.map(renderPanelBtn)}
                        </div>
                      </div>
                    </div>
                  );
                })}
                <div className="pb-3" />
              </div>
            )}
          </aside>

          {/* ── Right panel ─────────────────────────────── */}
          <div className="flex-1 flex flex-col min-h-0">

            {/* Mobile navigation */}
            <div className="md:hidden shrink-0">
              {/* Group tabs */}
              <div className="flex overflow-x-auto border-b border-gray-100" style={{ scrollbarWidth: "none" }}>
                {SECTIONS.map(({ key, label, Icon }) => (
                  <button
                    key={key}
                    onClick={() => setMobileNavGroup(key)}
                    className={`flex items-center gap-1.5 px-4 py-2.5 text-[11px] font-semibold whitespace-nowrap border-b-2 transition-colors shrink-0 ${
                      mobileNavGroup === key
                        ? "border-[var(--color-brand-primary)] text-[var(--color-brand-primary)]"
                        : "border-transparent text-gray-500 hover:text-gray-600"
                    }`}
                  >
                    <Icon size={12} />
                    {label}
                  </button>
                ))}
              </div>
              {/* Panel pills */}
              <div
                className="flex overflow-x-auto gap-1.5 px-3 py-2 border-b border-gray-100"
                style={{ scrollbarWidth: "none" }}
              >
                {(panelsByGroup[mobileNavGroup as keyof typeof panelsByGroup] ?? []).map((panel) => (
                  <button
                    key={panel.id}
                    onClick={() => handleSetPanel(panel.id)}
                    className={`shrink-0 px-3 py-1.5 rounded-full text-[12px] whitespace-nowrap transition-all ${
                      activePanel === panel.id
                        ? "bg-[var(--color-brand-primary)] text-white font-medium shadow-sm"
                        : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                    }`}
                  >
                    {panel.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Content header: breadcrumb + actions */}
            <div className="shrink-0 flex items-center justify-between px-5 sm:px-8 py-2 border-b border-gray-100 bg-white/90">
              <div className="flex items-center gap-1.5 text-[12px] min-w-0 overflow-hidden">
                <span className="text-gray-500 truncate shrink-0">{breadcrumbGroup}</span>
                <span className="text-gray-300 shrink-0">/</span>
                <span className="text-gray-700 font-medium truncate">{activePanelData?.label}</span>
              </div>
              <div className="flex items-center gap-0.5 shrink-0 ml-2">
                {tocItems.length >= 3 && (
                  <button
                    onClick={() => setTocOpen((o) => !o)}
                    title="Spis treści"
                    aria-label="Spis treści"
                    aria-expanded={tocOpen}
                    className={`p-1.5 rounded-lg transition-colors ${
                      tocOpen ? "bg-gray-100 text-gray-700" : "text-gray-500 hover:text-gray-700 hover:bg-gray-100"
                    }`}
                  >
                    <List size={14} />
                  </button>
                )}
                <button
                  onClick={handleCopy}
                  title={copied ? "Skopiowano!" : "Kopiuj treść"}
                  className="p-1.5 rounded-lg transition-colors text-gray-500 hover:text-gray-700 hover:bg-gray-100"
                >
                  {copied ? <Check size={14} className="text-green-500" /> : <Copy size={14} />}
                </button>
                <button
                  onClick={handlePrint}
                  title="Drukuj"
                  className="p-1.5 rounded-lg transition-colors text-gray-500 hover:text-gray-700 hover:bg-gray-100"
                >
                  <Printer size={14} />
                </button>
              </div>
            </div>

            {/* Reading progress bar */}
            <div className="shrink-0 h-[2px] bg-gray-100">
              <div
                className="h-full bg-[var(--color-brand-primary)]/60 transition-all duration-100"
                style={{ width: `${readingProgress}%` }}
              />
            </div>

            {/* ToC panel */}
            {tocOpen && tocItems.length >= 3 && (
              <div className="shrink-0 border-b border-gray-100 bg-[var(--color-brand-primary)]/[0.03] px-5 sm:px-8 py-3 animate-fade-in">
                <p className="text-[10px] font-bold text-[var(--color-brand-primary)] uppercase tracking-widest mb-2">
                  Spis treści
                </p>
                <div className="flex flex-col gap-0.5">
                  {tocItems.map((item) => (
                    <button
                      key={item.id}
                      onClick={() => scrollToHeading(item.id)}
                      className={`text-left leading-snug hover:underline underline-offset-2 transition-colors ${
                        item.level === 2
                          ? "text-[12px] text-[var(--color-brand-primary)] font-medium"
                          : "text-[11.5px] text-gray-500 pl-3 hover:text-gray-800"
                      }`}
                    >
                      {item.text}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Scrollable content */}
            <div ref={contentRef} className="flex-1 overflow-y-auto px-6 sm:px-10 py-8">
              {markdown ? (
                <div
                  key={activePanel}
                  className="prose prose-sm max-w-none animate-fade-up
                    prose-headings:text-gray-900
                    prose-p:text-gray-600 prose-p:leading-relaxed
                    prose-li:text-gray-600
                    prose-strong:text-gray-800
                    prose-h1:text-xl prose-h1:font-bold prose-h1:mb-1
                    prose-h1:text-[var(--color-brand-primary)]
                    prose-h2:text-[15px] prose-h2:font-semibold prose-h2:mt-8 prose-h2:mb-3
                    prose-h2:text-gray-800 prose-h2:pb-2
                    prose-h2:border-b prose-h2:border-gray-100
                    prose-h3:text-sm prose-h3:font-semibold prose-h3:mt-5 prose-h3:mb-2
                    prose-ol:pl-5 prose-ul:pl-5 prose-li:my-0.5
                    prose-hr:my-8 prose-hr:border-gray-200
                    prose-a:text-[var(--color-brand-primary)] prose-a:no-underline hover:prose-a:underline
                    prose-table:w-full prose-table:text-sm
                    prose-th:text-left prose-th:font-semibold prose-th:text-gray-700 prose-th:py-2 prose-th:px-3 prose-th:border prose-th:border-gray-200 prose-th:bg-gray-50
                    prose-td:text-gray-600 prose-td:py-2 prose-td:px-3 prose-td:border prose-td:border-gray-200"
                >
                  <ReactMarkdown
                    components={{
                      h2: ({ children }) => (
                        <h2 id={slugify(nodeText(children))}>{children}</h2>
                      ),
                      h3: ({ children }) => (
                        <h3 id={slugify(nodeText(children))}>{children}</h3>
                      ),
                    }}
                  >
                    {markdown}
                  </ReactMarkdown>
                </div>
              ) : (
                <>
                  <h3 className="text-base font-semibold mb-4 text-gray-900">{activePanelData?.label}</h3>
                  <p className="text-gray-500 text-sm">
                    Treść dokumentu &ldquo;{activePanelData?.label}&rdquo; zostanie załadowana z bazy danych prawnych.
                  </p>
                </>
              )}
            </div>

          </div>{/* end right panel */}
        </div>{/* end body */}
      </div>{/* end modal */}
    </div>
  );
}
