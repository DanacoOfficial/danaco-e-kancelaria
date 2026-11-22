// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
"use client";

import { useState, useEffect, useRef, useCallback, useId } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Menu,
  X,
  ChevronDown,
  FileText,
  Pen,
  FileSignature,
  Heart,
  AlertCircle,
  Gavel,
  Shield,
  Briefcase,
  Building,
  HelpCircle,
  Scale,
  ShoppingCart,
  Car,
  ArrowRight,
  BookOpen,
  Info,
  Search,
} from "lucide-react";
import AuthNavLink from "./AuthNavLink";
import { otworzDokumentPrawny } from "./legal-hub-zdarzenie";
import { adresSerwisu } from "@/lib/strefa-klienta";
import { NAJTANSZY_PAKIET } from "@/data/plans";

/* ─── ICON MAP ─────────────────────────────────────────────────────── */

const iconMap: Record<string, React.ComponentType<{ size?: number; className?: string }>> = {
  FileText, Pen, FileSignature, Heart, AlertCircle, Gavel, Shield, Briefcase, Building, HelpCircle,
};

/* ─── DROPDOWN DATA ────────────────────────────────────────────────── */

const SPRAWY_ITEMS = [
  { icon: "FileText",      label: "Pismo z sądu",       desc: "Pozew, nakaz zapłaty, wezwanie", href: "/zgloszenie?topic=pismo-sad" },
  { icon: "Pen",           label: "Analiza umowy",       desc: "Przed podpisaniem — kupno, najem, praca", href: "/zgloszenie?topic=umowa-podpis" },
  { icon: "Heart",         label: "Rozwód / alimenty",   desc: "Rozwód, podział majątku, opieka", href: "/zgloszenie?topic=rozwod" },
  { icon: "AlertCircle",   label: "Windykacja",          desc: "Wezwanie do zapłaty, komornik, dług", href: "/zgloszenie?topic=windykacja" },
  { icon: "Gavel",         label: "Odwołanie od wyroku", desc: "Apelacja, zażalenie, kasacja", href: "/zgloszenie?topic=wyrok-odwolanie" },
  { icon: "Briefcase",     label: "Prawo pracy",         desc: "Zwolnienie, mobbing, wynagrodzenie", href: "/zgloszenie?topic=praca" },
  { icon: "Shield",        label: "Sprawa karna",        desc: "Zarzuty, przesłuchanie, obrona", href: "/zgloszenie?topic=podejrzany" },
  { icon: "Building",      label: "Firma",               desc: "Rejestracja, spory, umowy B2B", href: "/zgloszenie?topic=firma" },
];

const PORADY_ITEMS = [
  { label: "Sprzeciw od nakazu zapłaty",    desc: "14 dni na reakcję — krok po kroku",       href: "/porady/sprzeciw-od-nakazu-zaplaty",   icon: Gavel },
  { label: "Windykacja — jak się bronić",   desc: "Przedawnienie, prawa, odwołanie",         href: "/porady/windykacja-jak-sie-bronic",     icon: Scale },
  { label: "Wypowiedzenie umowy o pracę",   desc: "21 dni na odwołanie do sądu pracy",       href: "/porady/wypowiedzenie-umowy-o-prace",   icon: Briefcase },
  { label: "Analiza umowy online",          desc: "Klauzule niedozwolone, czerwone flagi",   href: "/porady/analiza-umowy-online",          icon: FileText },
  { label: "Reklamacja towaru",             desc: "Rękojmia, gwarancja, prawa konsumenta",   href: "/porady/reklamacja-konsumenta",         icon: ShoppingCart },
  { label: "Odszkodowanie za wypadek",      desc: "Odwołanie od decyzji ubezpieczyciela",    href: "/porady/odszkodowanie-za-wypadek",      icon: Car },
];

const LEGALHUB_TABS = [
  {
    key: "legal",
    label: "Dokumenty prawne",
    icon: Scale,
    items: [
      { label: "Regulamin", panel: "regulamin" },
      { label: "OWU", panel: "owu" },
      { label: "Polityka prywatności", panel: "prywatnosc" },
      { label: "Polityka cookies", panel: "cookies" },
      { label: "Klauzula RODO", panel: "rodo" },
      { label: "Prawa autorskie", panel: "prawa" },
      { label: "Licencja", panel: "licencja" },
      { label: "Odstąpienie od umowy", panel: "odstapienie" },
      { label: "Reklamacje", panel: "polityka-reklamacji" },
    ],
  },
  {
    key: "info",
    label: "Informacje",
    icon: Info,
    items: [
      { label: "O nas", panel: "o-nas" },
      { label: "Jak zgłosić sprawę", panel: "jak-zglosic" },
      { label: "Ochrona danych", panel: "ochrona" },
      { label: "Szyfrowanie", panel: "szyfrowanie" },
      { label: "Lokalizacja danych", panel: "serwery" },
      { label: "Kontakt", panel: "kontakt" },
      { label: "Kariera", panel: "kariera" },
    ],
  },
  {
    key: "faq",
    label: "FAQ",
    icon: HelpCircle,
    items: [
      { label: "O usłudze", panel: "faq-usluga" },
      { label: "Cennik i płatności", panel: "faq-cennik" },
      { label: "Analiza i wynik", panel: "faq-analiza" },
      { label: "Rodzaje spraw", panel: "faq-sprawy" },
      { label: "Bezpieczeństwo", panel: "faq-bezpieczenstwo" },
      { label: "Kwestie prawne", panel: "faq-prawne" },
    ],
  },
  {
    key: "faq-b2b",
    label: "Danaco Core",
    icon: Building,
    items: [
      { label: "O platformie", panel: "faq-b2b-platforma" },
      { label: "Diagnostyka", panel: "faq-b2b-diagnostyka" },
      { label: "Pan Paragraf", panel: "faq-b2b-paragraf" },
      { label: "Narzędzia", panel: "faq-b2b-narzedzia" },
      { label: "Bezpieczeństwo", panel: "faq-b2b-bezpieczenstwo" },
      { label: "Cennik i wdrożenie", panel: "faq-b2b-cennik" },
    ],
  },
];

/* ─── DROPDOWN COMPONENT ──────────────────────────────────────────── */

function NavDropdown({
  label,
  isActive,
  children,
  isOpen,
  onToggle,
  onClose,
  align = "center",
}: {
  label: string;
  isActive: boolean;
  children: React.ReactNode;
  isOpen: boolean;
  onToggle: () => void;
  onClose: () => void;
  align?: "center" | "right";
}) {
  const ref = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelId = useId();

  useEffect(() => {
    if (!isOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
        buttonRef.current?.focus();
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isOpen, onClose]);

  const posClass = align === "right" ? "right-0" : "left-1/2 -translate-x-1/2";

  return (
    <div
      ref={ref}
      className="relative"
      onBlur={(e) => {
        // Fokus wyszedł poza kontener (Tab/Shift+Tab): zamknij listę.
        const cel = e.relatedTarget as Node | null;
        if (isOpen && cel && !e.currentTarget.contains(cel)) onClose();
      }}
    >
      <button
        ref={buttonRef}
        onClick={onToggle}
        className={`group relative flex items-center gap-1 text-[15px] font-medium transition-colors duration-200 whitespace-nowrap py-1 ${
          isActive || isOpen
            ? "text-[var(--color-brand-gold)]"
            : "text-[var(--color-text-light-secondary)] hover:text-[var(--color-text-light)]"
        }`}
        aria-expanded={isOpen}
        aria-controls={panelId}
      >
        {label}
        <ChevronDown
          size={14}
          className={`transition-transform duration-300 ${isOpen ? "rotate-180" : ""}`}
        />
        <span
          className={`absolute -bottom-1 left-0 h-0.5 rounded-full transition-all duration-300 ${
            isActive || isOpen
              ? "w-full bg-[var(--color-brand-gold)]/60"
              : "w-0 group-hover:w-full bg-[var(--color-brand-gold)]/30"
          }`}
        />
      </button>

      {/* Lista zawsze w DOM (linki widoczne dla robotów), zamknięta ukryta atrybutem hidden. */}
      <div id={panelId} hidden={!isOpen} className={`absolute top-full ${posClass} pt-3 z-50 ${isOpen ? "animate-fade-in" : ""}`}>
          <div
            className="rounded-2xl border shadow-2xl overflow-hidden"
            style={{
              background: "var(--color-bg-hero)",
              borderColor: "rgba(255,255,255,0.08)",
            }}
          >
            {children}
          </div>
        </div>
    </div>
  );
}

/* ─── NAV LINK ────────────────────────────────────────────────────── */

function NavLink({ href, label, isActive }: { href: string; label: string; isActive: boolean }) {
  return (
    <Link
      href={href}
      className={`group relative text-[15px] font-medium transition-colors duration-200 whitespace-nowrap py-1 ${
        isActive
          ? "text-[var(--color-brand-gold)]"
          : "text-[var(--color-text-light-secondary)] hover:text-[var(--color-text-light)]"
      }`}
    >
      {label}
      {/* Animated underline — pełny na active, animowany od 0 do full na hover */}
      <span
        className={`absolute -bottom-1 left-0 h-0.5 rounded-full transition-all duration-300 ${
          isActive
            ? "w-full bg-[var(--color-brand-gold)]/60"
            : "w-0 group-hover:w-full bg-[var(--color-brand-gold)]/30"
        }`}
      />
    </Link>
  );
}

/* ─── NAVBAR ──────────────────────────────────────────────────────── */

export default function Navbar() {
  const pathname = usePathname();
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const mobileMenuRef = useRef<HTMLDivElement>(null);
  const mobileMenuButtonRef = useRef<HTMLButtonElement>(null);
  const mobileMenuWasOpen = useRef(false);
  const suppressMobileFocusReturn = useRef(false);
  const mobileMenuPathname = useRef<string | null>(null);
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const [mobileAccordion, setMobileAccordion] = useState<string | null>(null);
  const [legalSubAccordion, setLegalSubAccordion] = useState<string | null>(null);
  const [hubTab, setHubTab] = useState("legal");

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 20);
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = isMobileOpen ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [isMobileOpen]);

  useEffect(() => {
    if (!isMobileOpen) return;
    mobileMenuWasOpen.current = true;
    mobileMenuPathname.current = pathname;
    const first = mobileMenuRef.current?.querySelector<HTMLElement>(
      'button:not([disabled]), a[href], input:not([type="hidden"]), select, textarea, [tabindex]:not([tabindex="-1"])',
    );
    first?.focus();
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setIsMobileOpen(false);
        return;
      }
      if (e.key !== "Tab") return;
      const focusable = Array.from(
        mobileMenuRef.current?.querySelectorAll<HTMLElement>(
          'button:not([disabled]), a[href], input:not([type="hidden"]), select, textarea, [tabindex]:not([tabindex="-1"])',
        ) ?? [],
      ).filter((el) => !el.closest("[hidden]"));
      if (!focusable.length) return;
      const firstItem = focusable[0];
      const lastItem = focusable[focusable.length - 1];
      if (e.shiftKey && (document.activeElement === firstItem || !mobileMenuRef.current?.contains(document.activeElement))) {
        e.preventDefault();
        lastItem.focus();
      } else if (!e.shiftKey && (document.activeElement === lastItem || !mobileMenuRef.current?.contains(document.activeElement))) {
        e.preventDefault();
        firstItem.focus();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- pathname tylko zapamiętywany przy otwarciu
  }, [isMobileOpen]);

  // Zamknięcie bez nawigacji oddaje fokus przyciskowi menu; po przejściu na inną trasę fokus zostaje na nowej stronie.
  useEffect(() => {
    if (isMobileOpen || !mobileMenuWasOpen.current) return;
    mobileMenuWasOpen.current = false;
    const nawigacja = mobileMenuPathname.current !== pathname;
    if (suppressMobileFocusReturn.current || nawigacja) {
      suppressMobileFocusReturn.current = false;
      return;
    }
    mobileMenuButtonRef.current?.focus();
  }, [isMobileOpen, pathname]);

  // Zmiana trasy zamyka menu — stan korygowany w renderze, bez efektu.
  const [lastPathname, setLastPathname] = useState(pathname);
  if (pathname !== lastPathname) {
    setLastPathname(pathname);
    setIsMobileOpen(false);
    setOpenDropdown(null);
  }

  const toggleDropdown = useCallback((name: string) => {
    setOpenDropdown(prev => prev === name ? null : name);
  }, []);

  const closeDropdown = useCallback(() => setOpenDropdown(null), []);

  const isActivePath = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname.startsWith(href);
  };

  const openLegalPanel = (panel: string) => {
    closeDropdown();
    if (isMobileOpen) suppressMobileFocusReturn.current = true;
    setIsMobileOpen(false);
    otworzDokumentPrawny(panel);
  };

  return (
    <>
      <nav aria-label="Nawigacja główna" className="fixed top-0 left-0 right-0 z-[var(--z-sticky)]">
        <div
          className={`relative transition-all duration-500 ${
            isScrolled
              ? "bg-[#0c1f14]/97 backdrop-blur-xl backdrop-saturate-150 shadow-[0_4px_30px_rgba(0,0,0,0.35)]"
              // 60% krycia dawało na jasnych stronach (repozytorium, instytucje, panel) szary pasek z mało czytelnym logo.
              : "bg-[#0c1f14]/90 backdrop-blur-xl"
          }`}
        >
          {/* ── Złota linia na dole navbara ── */}
          <div
            className={`absolute bottom-0 left-0 right-0 h-px transition-opacity duration-500 ${
              isScrolled ? "opacity-40" : "opacity-20"
            }`}
            style={{
              background: "linear-gradient(90deg, transparent 0%, var(--color-brand-gold) 30%, var(--color-brand-primary) 70%, transparent 100%)",
            }}
          />

          {/* ── Subtelny gradient glow w tle ── */}
          <div
            className="absolute inset-0 pointer-events-none opacity-[0.04]"
            style={{
              background: "radial-gradient(ellipse at 20% 50%, var(--color-brand-gold) 0%, transparent 50%), radial-gradient(ellipse at 80% 50%, var(--color-brand-primary) 0%, transparent 50%)",
            }}
          />

          <div className={`relative mx-auto max-w-[var(--container-wide)] px-4 sm:px-6 flex items-center gap-3 sm:gap-8 transition-[height] duration-300 ${isScrolled ? "h-14 lg:h-[60px]" : "h-16 lg:h-[72px]"}`}>

            {/* ── Logo — subtle color shift + animated underline; adres bezwzględny, bo „/” na login.e-kancelaria.app otwiera panel ── */}
            <Link
              href={adresSerwisu("/")}
              className={`group font-bold tracking-tight whitespace-nowrap shrink min-w-0 font-display relative transition-all duration-300 ${isScrolled ? "text-lg" : "text-xl"}`}
            >
              {/* Lockup poziomy z pakietu identyfikacji. Wymiary podane jawnie,
                  zeby nie bylo przeskoku ukladu przed wczytaniem pliku. */}
              <img
                src="/logo-poziomy.svg"
                alt="e-kancelaria.app"
                width={369}
                height={64}
                className={`w-auto max-w-full transition-all duration-300 group-hover:opacity-85 ${isScrolled ? "h-6 min-[400px]:h-7" : "h-6 min-[400px]:h-8 lg:h-9"}`}
              />
            </Link>

            {/* ── Desktop nav — progi dobrane tak, by pasek mieścił się bez przewijania w poziomie ── */}
            <div className="hidden xl:flex items-center gap-4 2xl:gap-6">

              <NavLink href="/jak-to-dziala" label="Jak to działa" isActive={isActivePath("/jak-to-dziala")} />

              {/* Sprawy ▾ */}
              <NavDropdown
                label="Sprawy"
                isActive={isActivePath("/jakie-sprawy") || isActivePath("/pomoc")}
                isOpen={openDropdown === "sprawy"}
                onToggle={() => toggleDropdown("sprawy")}
                onClose={closeDropdown}
              >
                <div className="w-[420px] p-4">
                  <div className="grid grid-cols-2 gap-1">
                    {SPRAWY_ITEMS.map((item) => {
                      const Icon = iconMap[item.icon] || HelpCircle;
                      return (
                        <Link
                          key={item.label}
                          href={item.href}
                          onClick={closeDropdown}
                          className="flex items-start gap-3 p-3 rounded-xl transition-colors hover:bg-white/[0.05] group"
                        >
                          <div className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0 mt-0.5" style={{ background: "rgba(45,107,72,0.15)" }}>
                            <Icon size={16} className="text-[var(--color-brand-400)]" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-[var(--color-text-light)] group-hover:text-[var(--color-brand-gold)] transition-colors leading-snug">{item.label}</p>
                            <p className="text-xs text-[var(--color-text-light-muted)] leading-snug mt-0.5">{item.desc}</p>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                  <div className="mt-3 pt-3 border-t border-white/[0.06] grid grid-cols-2 gap-1">
                    <Link href="/pomoc" onClick={closeDropdown} className="flex items-center justify-center gap-2 w-full py-2.5 rounded-xl text-sm font-medium text-[var(--color-brand-gold)] hover:bg-white/[0.04] transition-colors">
                      Pomoc według tematu <ArrowRight size={14} />
                    </Link>
                    <Link href="/jakie-sprawy" onClick={closeDropdown} className="flex items-center justify-center gap-2 w-full py-2.5 rounded-xl text-sm font-medium text-[var(--color-brand-gold)] hover:bg-white/[0.04] transition-colors">
                      Wszystkie kategorie spraw <ArrowRight size={14} />
                    </Link>
                  </div>
                </div>
              </NavDropdown>

              {/* Porady ▾ */}
              <NavDropdown
                label="Porady"
                isActive={isActivePath("/porady")}
                isOpen={openDropdown === "porady"}
                onToggle={() => toggleDropdown("porady")}
                onClose={closeDropdown}
              >
                <div className="w-[400px] p-4">
                  <div className="space-y-1">
                    {PORADY_ITEMS.map((item) => (
                      <Link key={item.href} href={item.href} onClick={closeDropdown} className="flex items-start gap-3 p-3 rounded-xl transition-colors hover:bg-white/[0.05] group">
                        <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5" style={{ background: "rgba(174,138,56,0.12)" }}>
                          <item.icon size={15} className="text-[var(--color-brand-gold)]" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-[var(--color-text-light)] group-hover:text-[var(--color-brand-gold)] transition-colors leading-snug">{item.label}</p>
                          <p className="text-xs text-[var(--color-text-light-muted)] leading-snug mt-0.5">{item.desc}</p>
                        </div>
                      </Link>
                    ))}
                  </div>
                  <div className="mt-3 pt-3 border-t border-white/[0.06]">
                    <Link href="/porady" onClick={closeDropdown} className="flex items-center justify-center gap-2 w-full py-2.5 rounded-xl text-sm font-medium text-[var(--color-brand-gold)] hover:bg-white/[0.04] transition-colors">
                      Wszystkie porady <ArrowRight size={14} />
                    </Link>
                  </div>
                </div>
              </NavDropdown>

              <NavLink href="/cennik" label="Cennik" isActive={isActivePath("/cennik")} />
              <NavLink href="/dla-firm" label="Dla firm" isActive={isActivePath("/dla-firm")} />
              <span className="hidden min-[1800px]:contents">
                <NavLink href="/legal-atlas" label="Legal Atlas" isActive={isActivePath("/legal-atlas")} />
              </span>
              <span className="hidden 2xl:contents">
                <NavLink href="/przepisy" label="Danaco LEX" isActive={isActivePath("/przepisy")} />
                <NavLink href="/instytucje" label="Instytucje" isActive={isActivePath("/instytucje")} />
              </span>
              {/* LegalHub ▾ */}
              <NavDropdown
                label="Legal Hub"
                isActive={false}
                isOpen={openDropdown === "legalhub"}
                onToggle={() => toggleDropdown("legalhub")}
                onClose={closeDropdown}
                align="right"
              >
                <div className="w-[480px]">
                  {/* Zakładki */}
                  <div className="flex border-b border-white/[0.06]">
                    {LEGALHUB_TABS.map((tab) => (
                      <button
                        key={tab.key}
                        onClick={() => setHubTab(tab.key)}
                        className={`flex items-center gap-1.5 px-4 py-3 text-xs font-semibold uppercase tracking-wider transition-colors border-b-2 ${
                          hubTab === tab.key
                            ? "border-[var(--color-brand-gold)] text-[var(--color-brand-gold)]"
                            : "border-transparent text-[var(--color-text-light-muted)] hover:text-[var(--color-text-light)]"
                        }`}
                      >
                        <tab.icon size={13} />
                        {tab.label}
                      </button>
                    ))}
                  </div>
                  {/* Zawartość aktywnej zakładki */}
                  <div className="p-3 grid grid-cols-2 gap-1">
                    {LEGALHUB_TABS.find(t => t.key === hubTab)?.items.map((item) => (
                      <button
                        key={item.panel}
                        onClick={() => openLegalPanel(item.panel)}
                        className="flex items-center gap-2.5 p-3 rounded-xl text-sm text-[var(--color-text-light-secondary)] hover:text-[var(--color-text-light)] hover:bg-white/[0.05] transition-colors text-left"
                      >
                        <BookOpen size={14} className="text-[var(--color-text-light-muted)] shrink-0" />
                        {item.label}
                      </button>
                    ))}
                  </div>
                </div>
              </NavDropdown>
            </div>

            {/* ── Right side ────────────────────────────────────── */}
            <div className="ml-auto flex items-center gap-1 sm:gap-2 shrink-0">
              {/* Wyszukiwarka prawa — jeden klik z kazdej strony */}
              <Link
                href="/przepisy/szukaj"
                aria-label="Szukaj w bazie prawa Danaco LEX"
                title="Szukaj w bazie prawa"
                className="inline-flex items-center justify-center w-10 h-10 rounded-full border border-white/[0.12] text-[var(--color-text-light-secondary)] hover:text-white hover:border-white/30 transition-colors"
              >
                <Search size={18} aria-hidden="true" />
              </Link>
              <AuthNavLink variant="desktop" />

              <Link
                href="/dla-kancelarii"
                className="hidden min-[1800px]:inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[var(--color-brand-gold)]/40 text-sm font-medium text-[var(--color-brand-gold)] hover:bg-[var(--color-brand-gold)]/10 hover:border-[var(--color-brand-gold)]/70 hover:shadow-[0_0_15px_rgba(174,138,56,0.15)] transition-all duration-300 whitespace-nowrap"
              >
                <Scale size={14} />
                Strefa Kancelarii
              </Link>

              {/* CTA — desktop z animated glow + arrow slide */}
              <Link
                href="/zgloszenie"
                className="group/cta relative hidden lg:inline-flex items-center gap-2 px-6 py-2.5 rounded-[var(--radius-button)] bg-[var(--color-brand-primary)] text-white text-sm font-semibold hover:bg-[var(--color-brand-primary-hover)] transition-all duration-300 whitespace-nowrap shadow-md overflow-hidden"
              >
                {/* Pulsujący glow ring (tylko na hover) */}
                <span
                  aria-hidden
                  className="pointer-events-none absolute -inset-1 rounded-[var(--radius-button)] opacity-0 group-hover/cta:opacity-100 transition-opacity duration-300 blur-md"
                  style={{ background: "radial-gradient(circle, rgba(45,107,72,0.55) 0%, transparent 70%)" }}
                />
                {/* Shimmer przelatujący przez przycisk */}
                <span
                  aria-hidden
                  className="pointer-events-none absolute inset-0 -translate-x-full group-hover/cta:translate-x-full transition-transform duration-[700ms] ease-out"
                  style={{
                    background: "linear-gradient(110deg, transparent 35%, rgba(255,255,255,0.22) 50%, transparent 65%)",
                  }}
                />
                <span className="relative">Rozpocznij analizę</span>
                <ArrowRight size={15} className="relative transition-transform duration-200 group-hover/cta:translate-x-1" />
              </Link>

              {/* Hamburger — mobile */}
              <button
                ref={mobileMenuButtonRef}
                className="min-[1800px]:hidden p-2 text-[var(--color-text-light)]"
                onClick={() => setIsMobileOpen(!isMobileOpen)}
                aria-expanded={isMobileOpen}
                aria-controls="mobile-navigation-dialog"
                aria-label={isMobileOpen ? "Zamknij menu" : "Otwórz menu"}
              >
                {isMobileOpen ? <X size={24} /> : <Menu size={24} />}
              </button>
            </div>

          </div>
        </div>

        {/* ── Mobile menu ───────────────────────────────────────── */}
        {isMobileOpen && (
          <div
            id="mobile-navigation-dialog"
            ref={mobileMenuRef}
            className={`min-[1800px]:hidden fixed inset-0 ${isScrolled ? "top-14 lg:top-[60px]" : "top-16 lg:top-[72px]"} bg-[#0c1f14]/98 backdrop-blur-lg z-40 overflow-y-auto animate-fade-in`}
            role="dialog"
            aria-modal="true"
            aria-label="Menu mobilne"
            data-czat-ukryj
            onClick={(e) => {
              // Odsyłacz do bieżącej trasy (np. /zgloszenie?topic=… na /zgloszenie) nie zmienia pathname, więc menu samo by się nie zamknęło.
              const odsylacz = (e.target as HTMLElement).closest<HTMLAnchorElement>("a[href]");
              if (!odsylacz) return;
              try {
                const adres = new URL(odsylacz.href);
                if (adres.origin === window.location.origin && adres.pathname === pathname) setIsMobileOpen(false);
              } catch { /* adres nieparsowalny: zostaje zachowanie domyślne */ }
            }}
          >
            <div className="px-6 pt-6 pb-28 md:pb-8 space-y-1 menu-stagger">

              <Link href="/jak-to-dziala" className={`block py-3 px-4 rounded-xl text-base font-medium transition-colors ${isActivePath("/jak-to-dziala") ? "text-[var(--color-brand-gold)] bg-white/[0.04]" : "text-[var(--color-text-light-secondary)]"}`}>
                Jak to działa
              </Link>

              {/* Sprawy — accordion */}
              <div>
                <button onClick={() => setMobileAccordion(mobileAccordion === "sprawy" ? null : "sprawy")} aria-expanded={mobileAccordion === "sprawy"} aria-controls="mobile-akordeon-sprawy" className={`w-full flex items-center justify-between py-3 px-4 rounded-xl text-base font-medium transition-colors ${isActivePath("/jakie-sprawy") || isActivePath("/pomoc") ? "text-[var(--color-brand-gold)] bg-white/[0.04]" : "text-[var(--color-text-light-secondary)]"}`}>
                  Sprawy <ChevronDown size={16} className={`transition-transform ${mobileAccordion === "sprawy" ? "rotate-180" : ""}`} />
                </button>
                <div id="mobile-akordeon-sprawy" hidden={mobileAccordion !== "sprawy"} className="pl-4 space-y-1 mt-1 animate-fade-in">
                    {SPRAWY_ITEMS.map((item) => { const Icon = iconMap[item.icon] || HelpCircle; return (
                      <Link key={item.label} href={item.href} className="flex items-center gap-3 py-2.5 px-4 rounded-xl text-sm text-[var(--color-text-light-muted)] hover:text-[var(--color-text-light)] hover:bg-white/[0.03] transition-colors">
                        <Icon size={15} className="text-[var(--color-brand-400)] shrink-0" /> {item.label}
                      </Link>
                    ); })}
                    <Link href="/pomoc" className="flex items-center gap-2 py-2.5 px-4 text-sm font-medium text-[var(--color-brand-gold)]">
                      Pomoc według tematu <ArrowRight size={13} />
                    </Link>
                    <Link href="/jakie-sprawy" className="flex items-center gap-2 py-2.5 px-4 text-sm font-medium text-[var(--color-brand-gold)]">
                      Wszystkie sprawy <ArrowRight size={13} />
                    </Link>
                  </div>
              </div>

              {/* Porady — accordion */}
              <div>
                <button onClick={() => setMobileAccordion(mobileAccordion === "porady" ? null : "porady")} aria-expanded={mobileAccordion === "porady"} aria-controls="mobile-akordeon-porady" className={`w-full flex items-center justify-between py-3 px-4 rounded-xl text-base font-medium transition-colors ${isActivePath("/porady") ? "text-[var(--color-brand-gold)] bg-white/[0.04]" : "text-[var(--color-text-light-secondary)]"}`}>
                  Porady <ChevronDown size={16} className={`transition-transform ${mobileAccordion === "porady" ? "rotate-180" : ""}`} />
                </button>
                <div id="mobile-akordeon-porady" hidden={mobileAccordion !== "porady"} className="pl-4 space-y-1 mt-1 animate-fade-in">
                    {PORADY_ITEMS.map((item) => (
                      <Link key={item.href} href={item.href} className="flex items-center gap-3 py-2.5 px-4 rounded-xl text-sm text-[var(--color-text-light-muted)] hover:text-[var(--color-text-light)] hover:bg-white/[0.03] transition-colors">
                        <item.icon size={15} className="text-[var(--color-brand-gold)] shrink-0" />
                        <span className="truncate">{item.label}</span>
                      </Link>
                    ))}
                    <Link href="/porady" className="flex items-center gap-2 py-2.5 px-4 text-sm font-medium text-[var(--color-brand-gold)]">
                      Wszystkie porady <ArrowRight size={13} />
                    </Link>
                  </div>
              </div>

              <Link href="/cennik" className={`block py-3 px-4 rounded-xl text-base font-medium transition-colors ${isActivePath("/cennik") ? "text-[var(--color-brand-gold)] bg-white/[0.04]" : "text-[var(--color-text-light-secondary)]"}`}>
                Cennik
              </Link>


              <Link href="/dla-firm" className={`block py-3 px-4 rounded-xl text-base font-medium transition-colors ${isActivePath("/dla-firm") ? "text-[var(--color-brand-gold)] bg-white/[0.04]" : "text-[var(--color-text-light-secondary)]"}`}>
                Dla firm
              </Link>

              <Link href="/przepisy" className={`block py-3 px-4 rounded-xl text-base font-medium transition-colors ${isActivePath("/przepisy") ? "text-[var(--color-brand-gold)] bg-white/[0.04]" : "text-[var(--color-text-light-secondary)]"}`}>
                Danaco LEX — baza prawa
              </Link>
              <Link href="/instytucje" className={`block py-3 px-4 rounded-xl text-base font-medium transition-colors ${isActivePath("/instytucje") ? "text-[var(--color-brand-gold)] bg-white/[0.04]" : "text-[var(--color-text-light-secondary)]"}`}>
                Repozytorium instytucji — sądy, prokuratury, komornicy
              </Link>

              <Link href="/legal-atlas" className={`block py-3 px-4 rounded-xl text-base font-medium transition-colors ${isActivePath("/legal-atlas") ? "text-[var(--color-brand-gold)] bg-white/[0.04]" : "text-[var(--color-text-light-secondary)]"}`}>
                Legal Atlas
              </Link>

              {/* LegalHub — accordion */}
              <div>
                <button onClick={() => setMobileAccordion(mobileAccordion === "legalhub" ? null : "legalhub")} aria-expanded={mobileAccordion === "legalhub"} aria-controls="mobile-akordeon-legalhub" className="w-full flex items-center justify-between py-3 px-4 rounded-xl text-base font-medium text-[var(--color-text-light-secondary)] transition-colors">
                  Legal Hub <ChevronDown size={16} className={`transition-transform ${mobileAccordion === "legalhub" ? "rotate-180" : ""}`} />
                </button>
                <div id="mobile-akordeon-legalhub" hidden={mobileAccordion !== "legalhub"} className="pl-4 mt-1 animate-fade-in space-y-1">
                    {LEGALHUB_TABS.map((tab) => {
                      const isTabOpen = legalSubAccordion === tab.key;
                      const TabIcon = tab.icon;
                      return (
                        <div key={tab.key}>
                          <button
                            onClick={() => setLegalSubAccordion(isTabOpen ? null : tab.key)}
                            aria-expanded={isTabOpen}
                            aria-controls={`mobile-akordeon-hub-${tab.key}`}
                            className={`w-full flex items-center justify-between py-3 px-4 rounded-xl text-base font-medium transition-colors ${
                              isTabOpen
                                ? "text-[var(--color-brand-gold)] bg-white/[0.04]"
                                : "text-[var(--color-text-light-secondary)] hover:bg-white/[0.03]"
                            }`}
                          >
                            <span className="flex items-center gap-3">
                              <TabIcon size={16} className="text-[var(--color-brand-gold)] shrink-0" />
                              {tab.label}
                            </span>
                            <ChevronDown
                              size={16}
                              className={`transition-transform duration-300 ${isTabOpen ? "rotate-180" : ""}`}
                            />
                          </button>
                          <div id={`mobile-akordeon-hub-${tab.key}`} hidden={!isTabOpen} className="pl-4 space-y-1 mt-1">
                              {tab.items.map((item) => (
                                <button
                                  key={item.panel}
                                  onClick={() => openLegalPanel(item.panel)}
                                  className="w-full flex items-center gap-3 py-2.5 px-4 rounded-xl text-sm text-[var(--color-text-light-muted)] hover:text-[var(--color-text-light)] hover:bg-white/[0.03] transition-colors text-left"
                                >
                                  <FileText size={15} className="text-[var(--color-brand-400)] shrink-0" />
                                  {item.label}
                                </button>
                              ))}
                            </div>
                        </div>
                      );
                    })}
                  </div>
              </div>

              {/* Konto użytkownika */}
              <AuthNavLink variant="mobile" />

              {/* Strefa Kancelarii */}
              <Link
                href="/dla-kancelarii"
                className="flex items-center gap-2 py-3 px-4 rounded-xl text-base font-medium text-[var(--color-brand-gold)] transition-colors"
              >
                <Scale size={16} className="shrink-0" />
                Strefa Kancelarii
              </Link>

              {/* CTA */}
              <div className="pt-4 mt-4 border-t border-white/[0.06] space-y-3">
                <Link
                  href="/zgloszenie"
                  className="flex items-center justify-center gap-2 w-full py-3.5 rounded-[var(--radius-button)] bg-[var(--color-brand-primary)] text-white text-base font-semibold hover:bg-[var(--color-brand-primary-hover)] transition-colors shadow-lg"
                >
                  Rozpocznij analizę <ArrowRight size={16} />
                </Link>
                <div className="flex items-center justify-center gap-2 text-sm text-[var(--color-text-light-muted)]">
                  Analiza od {NAJTANSZY_PAKIET.price} zł netto
                </div>
              </div>

            </div>
          </div>
        )}
      </nav>

    </>
  );
}
