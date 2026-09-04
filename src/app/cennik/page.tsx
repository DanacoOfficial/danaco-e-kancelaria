"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  Check,
  Minus,
  Star,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  CreditCard,
  Clock,
  Shield,
  Sparkles,
  Plus,
  RefreshCw,
  User,
  Zap,
  FileText,
  Lock,
  MessageCircle,
  Download,
  Layers,
} from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import type { FAQItem } from "@/types";

/* ─── TYPES ────────────────────────────────────────────────────────────── */

type CtaVariant = "free" | "secondary" | "primary" | "gold";

interface Package {
  id: string;
  tier: string;
  name: string;
  price: number;
  subtitle: string;
  tagline: string;
  badge: string | null;
  isPopular: boolean;
  accent?: boolean;
  features: string[];
  notIncluded?: string[];
  ctaLabel: string;
  ctaVariant: CtaVariant;
}

interface AddonDisplay {
  id: string;
  icon: React.ElementType;
  name: string;
  label: string;
  price: string;
  tagline: string;
  desc: string;
  availableFor: string[];
  features: string[];
}

interface ComparisonRow {
  feature: string;
  values: Record<string, boolean | string>;
}

interface ComparisonGroup {
  label: string;
  rows: ComparisonRow[];
}

// FAQItem imported from @/types — { q, a }

/* ─── DATA ─────────────────────────────────────────────────────────────── */

const packages: Package[] = [
  {
    id: "demo",
    tier: "Demo",
    name: "Demo",
    price: 0,
    subtitle: "1 dokument · do 5 stron",
    tagline: "Zanim zdecydujesz",
    badge: null,
    isPopular: false,
    features: [
      "Wstępna ocena sprawy i obszar prawa",
      "Poziom ryzyka — niskie / średnie / wysokie / krytyczne",
      "Podgląd 2 pierwszych warstw diagnostycznych",
      "Informacja o liczbie wykrytych ustaleń",
    ],
    notIncluded: ["Pełna analiza — warstwy 3–7", "Strategia, orzecznictwo, pismo"],
    ctaLabel: "Zacznij bezpłatnie",
    ctaVariant: "free",
  },
  {
    id: "basic",
    tier: "Basic",
    name: "Analiza",
    price: 149,
    subtitle: "1 dok. · do 15 stron / 10 MB",
    tagline: "Wiesz, na czym stoisz",
    badge: null,
    isPopular: false,
    features: [
      "3 przebiegi analizy dokumentu",
      "Diagnostyka 7 warstw procesowych",
      "Cytaty z precyzyjnym wskazaniem miejsca",
      "Oś chronologiczna zdarzeń",
      "Konkretna rekomendacja pierwszego kroku",
      "Artykuły prawne KC / KPC / KK / KPA",
      "Raport PDF",
    ],
    ctaLabel: "Wybierz Analizę",
    ctaVariant: "secondary",
  },
  {
    id: "standard",
    tier: "Standard",
    name: "Analiza + Strategia",
    price: 299,
    subtitle: "1 dok. · do 18 stron / 12 MB",
    tagline: "Wiesz, co robić, kiedy i dlaczego",
    badge: "Polecany",
    isPopular: false,
    features: [
      "Wszystko z Analizy",
      "Identyfikacja przemilczeń w dokumencie",
      "Zestawienie twardych danych i rejestr niespójności",
      "Dekonstrukcja stanowiska strony przeciwnej",
      "Warianty strategii A / B / C z oceną szans",
      "Środki ofensywne i roszczenia uboczne — zarys",
      "Raport PDF rozszerzony",
    ],
    ctaLabel: "Wybierz Standard",
    ctaVariant: "primary",
  },
  {
    id: "pro",
    tier: "Pro",
    name: "Analiza + Pismo",
    price: 399,
    subtitle: "1 dok. · do 20 stron / 15 MB",
    tagline: "Gotowe do złożenia w sądzie",
    badge: "Najpopularniejszy",
    isPopular: true,
    features: [
      "Wszystko ze Standardu",
      "Kompletny zestaw argumentów procesowych",
      "Gotowe pismo — sprzeciw, apelacja, odpowiedź, zażalenie",
      "Z petitum, komparycją i uzasadnieniem",
      "Format DOCX — edytowalny przed złożeniem",
    ],
    ctaLabel: "Wybierz Pro",
    ctaVariant: "secondary",
  },
  {
    id: "enterprise",
    tier: "Enterprise",
    name: "Analiza + Orzecznictwo",
    price: 449,
    subtitle: "1–2 dok. · do 25 stron / 20 MB",
    tagline: "Głębia prawna na poziomie kancelarii",
    badge: null,
    isPopular: false,
    features: [
      "Wszystko ze Standardu",
      "Wyroki SN i sądów apelacyjnych z sygnaturami",
      "Analiza linii orzeczniczej w podobnych sprawach",
      "Pełna dokumentacja prawna i doktryna",
      "Środki ofensywne — pełne",
    ],
    ctaLabel: "Wybierz Enterprise",
    ctaVariant: "secondary",
  },
  {
    id: "pakiet-sprawy",
    tier: "Enterprise Plus",
    name: "Pakiet Sprawy",
    price: 549,
    subtitle: "do 3 dok. · do 30 stron / 25 MB",
    tagline: "Analiza. Strategia. Pismo. Mapa. Karta.",
    badge: "Kompletny",
    isPopular: false,
    accent: true,
    features: [
      "Trójprzebiegowa analiza krzyżowa dokumentów",
      "Pełne orzecznictwo SN / SA z analizą linii",
      "Gotowe pismo procesowe DOCX",
      "Mapa sprawy — 21 sekcji na salę sądową",
      "Karta kontrolna teczki z terminami i czynnościami",
      "Wynik do 5 minut",
    ],
    ctaLabel: "Wybierz Pakiet Sprawy",
    ctaVariant: "gold",
  },
];

const priceScale = [
  { label: "Demo", price: "0 zł", id: "demo" },
  { label: "Basic", price: "149 zł", id: "basic" },
  { label: "Standard", price: "299 zł", id: "standard", popular: true },
  { label: "Pro", price: "399 zł", id: "pro" },
  { label: "Enterprise", price: "449 zł", id: "enterprise" },
  { label: "Pakiet Sprawy", price: "549 zł", id: "pakiet-sprawy" },
];

const addons: AddonDisplay[] = [
  {
    id: "lex-boost",
    icon: Zap,
    name: "Lex Boost",
    label: "PAKIET ROZSZERZONY",
    price: "+99",
    tagline: "Drugi przebieg, głębsza pewność",
    desc: "Drugi, niezależny przebieg analizy często ujawnia ustalenia niewidoczne w pierwszym — szczególnie w sprawach złożonych lub z dużą liczbą faktów.",
    availableFor: ["Basic", "Standard", "Pro"],
    features: [
      "Dodatkowy niezależny przebieg analizy",
      "Rozszerzone orzecznictwo — szerszy zakres czasowy",
      "Weryfikacja i uzupełnienie wyników",
      "Identyfikacja dodatkowych argumentów procesowych",
      "Zaktualizowany raport PDF z wynikami obu przebiegów",
    ],
  },
  {
    id: "lex-boost-plus",
    icon: Sparkles,
    name: "Lex Boost+",
    label: "PAKIET ROZSZERZONY PLUS",
    price: "+199",
    tagline: "Maksymalna głębokość + sala sądowa",
    desc: "Wszystkie elementy Lex Boost oraz analiza na najwyższej głębokości z kompletnym przygotowaniem do rozprawy — scenariusze pytań, taktyka, kolejność dowodów.",
    availableFor: ["Standard", "Pro", "Enterprise", "Pakiet Sprawy"],
    features: [
      "Wszystkie elementy pakietu Lex Boost",
      "Analiza na najwyższej głębokości",
      "Scenariusze pytań sędziego z sugerowanymi odpowiedziami",
      "Taktyka zachowania na sali — co mówić, czego unikać",
      "Rekomendacje dotyczące kolejności dowodów i zeznań",
    ],
  },
  // Konsultacja ekspercka przeniesiona do własnej sekcji premium pod koniec
  // cennika — NIE jest addon-em, tylko osobnym pakietem dla spraw najwyższej stawki.
];

const comparisonGroups: ComparisonGroup[] = [
  {
    label: "Analiza dokumentów",
    rows: [
      {
        feature: "Przebiegi analizy",
        values: { demo: "2 (częściowe)", basic: "3", standard: "3", pro: "3", enterprise: "3", "pakiet-sprawy": "3 + krzyżowa" },
      },
      {
        feature: "Cytaty z precyzyjnym wskazaniem miejsca",
        values: { demo: false, basic: true, standard: true, pro: true, enterprise: true, "pakiet-sprawy": true },
      },
      {
        feature: "Identyfikacja przemilczeń",
        values: { demo: false, basic: false, standard: true, pro: true, enterprise: true, "pakiet-sprawy": true },
      },
      {
        feature: "Oś chronologiczna",
        values: { demo: "terminy", basic: true, standard: true, pro: true, enterprise: true, "pakiet-sprawy": "scalona" },
      },
    ],
  },
  {
    label: "Sprzeczności i niespójności",
    rows: [
      {
        feature: "Zestawienie twardych danych",
        values: { demo: false, basic: false, standard: true, pro: true, enterprise: true, "pakiet-sprawy": "scalona" },
      },
      {
        feature: "Rejestr niespójności do użycia w piśmie",
        values: { demo: false, basic: false, standard: true, pro: true, enterprise: true, "pakiet-sprawy": "pełny" },
      },
    ],
  },
  {
    label: "Strategia prawna",
    rows: [
      {
        feature: "Diagnostyka 7 warstw procesowych",
        values: { demo: "2 warstwy", basic: true, standard: true, pro: true, enterprise: true, "pakiet-sprawy": true },
      },
      {
        feature: "Dekonstrukcja stanowiska przeciwnika",
        values: { demo: false, basic: false, standard: true, pro: true, enterprise: "pogłębiona", "pakiet-sprawy": "pogłębiona" },
      },
      {
        feature: "Warianty strategii A / B / C",
        values: { demo: false, basic: false, standard: true, pro: true, enterprise: true, "pakiet-sprawy": "z rekomendacją" },
      },
      {
        feature: "Środki ofensywne i roszczenia uboczne",
        values: { demo: false, basic: false, standard: "zarys", pro: "zarys", enterprise: "pełne", "pakiet-sprawy": "pełne" },
      },
      {
        feature: "Prognoza prawdopodobnego wyniku",
        values: { demo: false, basic: false, standard: false, pro: false, enterprise: false, "pakiet-sprawy": true },
      },
    ],
  },
  {
    label: "Orzecznictwo i źródła",
    rows: [
      {
        feature: "Artykuły prawne (KC / KPC / KK / KPA)",
        values: { demo: false, basic: true, standard: true, pro: true, enterprise: "pełna dok.", "pakiet-sprawy": "pełna dok." },
      },
      {
        feature: "Wyroki SN / SA z sygnaturami",
        values: { demo: false, basic: false, standard: false, pro: false, enterprise: true, "pakiet-sprawy": true },
      },
      {
        feature: "Analiza linii orzeczniczej",
        values: { demo: false, basic: false, standard: false, pro: false, enterprise: true, "pakiet-sprawy": true },
      },
    ],
  },
  {
    label: "Dokumenty wyjściowe",
    rows: [
      {
        feature: "Gotowe pismo procesowe DOCX",
        values: { demo: false, basic: false, standard: false, pro: true, enterprise: false, "pakiet-sprawy": true },
      },
      {
        feature: "Mapa sprawy — na salę sądową",
        values: { demo: false, basic: false, standard: false, pro: false, enterprise: false, "pakiet-sprawy": true },
      },
      {
        feature: "Karta kontrolna teczki",
        values: { demo: false, basic: false, standard: false, pro: false, enterprise: false, "pakiet-sprawy": true },
      },
      {
        feature: "Raport PDF",
        values: { demo: false, basic: true, standard: "rozszerzony", pro: "PDF + DOCX", enterprise: "pogłębiony", "pakiet-sprawy": "kompletny" },
      },
    ],
  },
];

const pricingFaq: FAQItem[] = [
  {
    q: "Czym różni się Standard od Pro?",
    a: "Standard daje kompletną strategię prawną — rejestr niespójności, warianty A/B/C i dekonstrukcję stanowiska przeciwnika. Pro zawiera to wszystko, plus gotowe pismo procesowe DOCX z petitum, komparycją i uzasadnieniem — wydrukuj, podpisz, złóż.",
  },
  {
    q: "Czy muszę wybrać pakiet przed wgraniem dokumentów?",
    a: "Nie. Wybierasz pakiet w ostatnim kroku formularza — po opisaniu sprawy i wgraniu dokumentów. Widzisz dokładną cenę obliczoną na podstawie objętości materiału. Możesz też dodać rozszerzenie Lex Boost lub Lex Boost+ na tym samym ekranie.",
  },
  {
    q: "Co to jest Rozbudowa analizy i kiedy jej używać?",
    a: "Rozbudowa to mechanizm powrotu do platformy przy każdym nowym dokumencie lub zmianie stanu sprawy — za 149 zł, bez zamawiania pełnej analizy od nowa. Platforma pamięta kontekst poprzedniej analizy. Dostępna dla wszystkich pakietów płatnych przez link w e-mailu z wynikami.",
  },
  {
    q: "Co jeśli mam więcej niż jeden dokument?",
    a: "Basic, Standard i Pro obsługują 1 dokument. Enterprise — 1–2 dokumenty. Pakiet Sprawy — do 3 dokumentów z analizą krzyżową między nimi. Przy większej liczbie dokumentów użyj Rozbudowy analizy dla kolejnych pism.",
  },
  {
    q: "Czy platforma zastępuje adwokata?",
    a: "Nie. e-kancelaria.app jest platformą analizy prawnej — nie kancelarią adwokacką ani radcowską. Raporty i pisma stanowią analizę informacyjną wspierającą stronę. W sprawach o szczególnej złożoności lub wysokiej stawce zalecamy weryfikację wyników przez profesjonalnego pełnomocnika.",
  },
];

/* ─── SECTIONS ─────────────────────────────────────────────────────────── */

const SECTION_LINKS = [
  { id: "pakiety", label: "Pakiety" },
  { id: "dodatki", label: "Rozszerzenia" },
  { id: "porownanie", label: "Porównanie" },
  { id: "faq", label: "FAQ" },
] as const;

/* ─── SUB-COMPONENTS ──────────────────────────────────────────────────── */

function PackageCard({ pkg }: { pkg: Package }) {
  const isFree = pkg.price === 0;
  const isDark = !!pkg.accent;

  /* ── CTA styles ── */
  const ctaClass = {
    free: "border-2 border-[var(--color-brand-gold)] text-[var(--color-brand-gold)] hover:bg-[var(--color-brand-gold)] hover:text-white",
    secondary: "bg-[var(--color-bg-surface-2)] border border-[var(--color-border-default)] text-[var(--color-text-primary)] hover:bg-[var(--color-brand-primary)] hover:text-white hover:border-[var(--color-brand-primary)]",
    primary: "bg-[var(--color-brand-primary)] text-white hover:bg-[var(--color-brand-primary-hover)] shadow-md",
    gold: "bg-[var(--color-brand-gold-dark)] text-white hover:bg-[var(--color-brand-gold-hover)] shadow-lg",
  }[pkg.ctaVariant];

  /* ── Per-tier accent colour ── */
  const accentLine = isDark
    ? "bg-gradient-to-r from-[var(--color-brand-gold)] to-[var(--color-brand-gold)]/40"
    : pkg.isPopular
    ? "bg-[var(--color-brand-gold)]"
    : "bg-[var(--color-brand-primary)]/50";

  const tp  = isDark ? "text-[var(--color-text-light)]"           : "text-[var(--color-text-primary)]";
  const ts  = isDark ? "text-[var(--color-text-light-secondary)]" : "text-[var(--color-text-secondary)]";
  const tm  = isDark ? "text-[var(--color-text-light-muted)]"     : "text-[var(--color-text-muted)]";
  const sep = isDark ? "border-white/10"                          : "border-[var(--color-border-subtle)]";
  const chk = isDark ? "text-[var(--color-brand-gold)]"           : "text-[var(--color-brand-primary)]";

  const cardContent = (
    <>
      {/* ── Kolorowa kreska na górze ── */}
      <div className={`absolute top-0 left-0 right-0 h-[3px] rounded-t-2xl ${accentLine}`} />

      {/* ── Tier name (duży) + logo ── */}
      <div className="flex items-center justify-between mb-4 pt-1">
        <span
          className={`text-sm font-black uppercase tracking-[0.18em] ${
            isDark ? "text-[var(--color-brand-gold)]" : pkg.isPopular ? "text-[var(--color-brand-gold)]" : "text-[var(--color-brand-primary)]"
          }`}
        >
          {pkg.tier}
        </span>
        {/* Logo — wyraźnie widoczne */}
        <span
          className={`text-[13px] font-bold select-none ${isDark ? "opacity-55" : "opacity-60"}`}
         
        >
          <span className={isDark ? "text-[var(--color-brand-400)]" : "text-[var(--color-brand-primary)]"}>e-kancelaria</span>
          <span className="text-[var(--color-brand-gold)]">.app</span>
        </span>
      </div>

      {/* ── Badges ── */}
      <div className="flex items-center gap-2 mb-4 min-h-[26px]">
        {isFree && (
          <span className="text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-[var(--color-brand-primary)]/12 text-[var(--color-brand-primary)] border border-[var(--color-brand-primary)]/20">
            Bezpłatny
          </span>
        )}
        {pkg.badge && (
          <span className="text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-[var(--color-brand-gold)]/20 text-[var(--color-brand-gold)] border border-[var(--color-brand-gold)]/30">
            {pkg.badge}
          </span>
        )}
      </div>

      {/* ── Nazwa pakietu ── */}
      <h3
        className={`text-3xl font-bold font-display mb-5 leading-tight ${tp}`}
       
      >
        {pkg.name}
      </h3>

      {/* ── Cena ── */}
      <div className="flex items-baseline gap-1.5 mb-1">
        {isFree ? (
          <span className={`text-4xl font-bold font-display ${tm}`}>
            Bezpłatny
          </span>
        ) : (
          <>
            <span
              className={`text-6xl font-bold font-display leading-none ${
                isDark || pkg.isPopular ? "text-[var(--color-brand-gold)]" : tp
              }`}
             
            >
              {pkg.price}
            </span>
            <span className={`text-lg font-semibold ${tm}`}>zł</span>
          </>
        )}
      </div>
      <p className={`text-xs ${tm} mb-1.5`}>{pkg.subtitle}</p>
      <p className={`text-sm font-semibold pb-5 mb-5 border-b ${sep} ${
        isDark || pkg.isPopular ? "text-[var(--color-brand-gold)]" : "text-[var(--color-brand-primary)]"
      }`}>
        {pkg.tagline}
      </p>

      {/* ── Lista cech ── */}
      <ul className="space-y-2.5 flex-1 mb-8">
        {pkg.features.map((f) => (
          <li key={f} className="flex items-start gap-2.5 text-sm">
            <Check size={14} className={`${chk} shrink-0 mt-0.5`} strokeWidth={2.5} />
            <span className={ts}>{f}</span>
          </li>
        ))}
        {pkg.notIncluded?.map((f) => (
          <li key={f} className="flex items-start gap-2.5 text-sm opacity-35">
            <Lock size={12} className={`${tm} shrink-0 mt-0.5`} />
            <span className={`${tm} line-through`}>{f}</span>
          </li>
        ))}
      </ul>

      {/* ── CTA ── */}
      <Link
        href={`/zgloszenie?pakiet=${pkg.id}`}
        className={`mt-auto block w-full py-4 rounded-[var(--radius-button)] font-bold text-sm text-center transition-all duration-200 ${ctaClass}`}
      >
        {pkg.ctaLabel}
      </Link>
    </>
  );

  /* ── Popular (Standard) — złota ramka, wyróżniony ── */
  if (pkg.isPopular) {
    return (
      <div className="relative flex flex-col h-full p-7 rounded-2xl bg-[var(--color-bg-surface)] border-2 border-[var(--color-brand-gold)] shadow-2xl transition-all duration-300 hover:-translate-y-1">
        {/* subtelny złoty gradient w tle */}
        <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-[var(--color-brand-gold)]/[0.05] to-transparent pointer-events-none" />
        <div className="relative flex flex-col flex-1">
          {cardContent}
        </div>
      </div>
    );
  }

  /* ── Pakiet Sprawy (accent) — ciemne tło, złota ramka ── */
  if (isDark) {
    return (
      <div className="relative flex flex-col h-full p-7 rounded-2xl bg-[var(--color-bg-hero)] border border-[var(--color-brand-gold)]/40 shadow-xl hover:border-[var(--color-brand-gold)]/70 hover:shadow-2xl transition-all duration-300 hover:-translate-y-1">
        {/* złoty gradient w tle */}
        <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-[var(--color-brand-gold)]/[0.07] to-transparent pointer-events-none" />
        <div className="relative flex flex-col h-full">
          {cardContent}
        </div>
      </div>
    );
  }

  /* ── Karty standardowe ── */
  return (
    <div className="relative flex flex-col h-full p-7 rounded-2xl border border-[var(--color-border-subtle)] hover:border-[var(--color-brand-primary)]/30 bg-[var(--color-bg-surface)] transition-all duration-300 hover:shadow-xl hover:-translate-y-1">
      <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-[var(--color-brand-primary)]/[0.02] to-transparent pointer-events-none" />
      <div className="relative flex flex-col h-full">
        {cardContent}
      </div>
    </div>
  );
}

function AddonCard({ addon }: { addon: AddonDisplay }) {
  const Icon = addon.icon;
  return (
    <div className="group relative p-6 rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] transition-all duration-500 hover:shadow-xl hover:-translate-y-1 hover:border-[var(--color-brand-gold)]/40 overflow-hidden">
      {/* Hover glow */}
      <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none bg-gradient-to-br from-[var(--color-brand-gold)]/5 via-transparent to-transparent" />
      {/* Logo w górnym prawym rogu */}
      <div className="absolute top-4 right-5 text-[11px] font-bold opacity-30 select-none">
        <span className="text-[var(--color-brand-primary)]">e-kancelaria</span>
        <span className="text-[var(--color-brand-gold)]">.app</span>
      </div>
      {/* Header — tylko icon + nazwa, bez ceny */}
      <div className="flex items-start gap-3 mb-4">
        <div className="w-9 h-9 rounded-xl bg-[var(--color-brand-gold)]/10 flex items-center justify-center shrink-0 mt-0.5">
          <Icon size={16} className="text-[var(--color-brand-gold)]" />
        </div>
        <div>
          <span className="text-[10px] font-bold uppercase tracking-widest text-[var(--color-brand-gold)]">
            {addon.label}
          </span>
          <h3
            className="text-2xl font-bold text-[var(--color-text-primary)] leading-tight font-display"
          >
            {addon.name}
          </h3>
          <p className="text-xs text-[var(--color-text-muted)] mt-0.5">{addon.tagline}</p>
        </div>
      </div>

      <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed mb-4">{addon.desc}</p>
      <ul className="space-y-1.5 mb-4">
        {addon.features.map((f) => (
          <li key={f} className="flex items-start gap-2 text-sm">
            <Check size={13} className="text-[var(--color-brand-primary)] shrink-0 mt-0.5" />
            <span className="text-[var(--color-text-secondary)]">{f}</span>
          </li>
        ))}
      </ul>

      {/* Stopka — dostępność + cena w prawym rogu */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[var(--color-border-subtle)]">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] text-[var(--color-text-muted)] mr-0.5">Dostępny dla:</span>
          {addon.availableFor.map((pkg) => (
            <span
              key={pkg}
              className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[var(--color-bg-surface-2)] border border-[var(--color-border-subtle)] text-[var(--color-text-secondary)]"
            >
              {pkg}
            </span>
          ))}
        </div>
        <div
          className="text-2xl font-bold text-[var(--color-brand-gold)] shrink-0 font-display"
        >
          {addon.price} zł
        </div>
      </div>

      {/* Dodaj button — dodaje addon do zgłoszenia */}
      <Link
        href={`/zgloszenie?addon=${addon.id}`}
        className="relative mt-4 inline-flex items-center justify-center gap-2 w-full px-5 py-3 rounded-[var(--radius-button)] bg-[var(--color-brand-gold-dark)] text-white font-semibold text-sm hover:opacity-90 transition-opacity"
      >
        <Plus size={14} />
        Dodaj do sprawy
      </Link>
    </div>
  );
}

function ComparisonTable() {
  const cols = [
    { id: "__feature__" as const, pkg: null },
    ...packages.map((pkg) => ({ id: pkg.id, pkg })),
  ];

  return (
    /* kontener przewijalny — max 520px wysokości, scroll pionowy + poziomy */
    <div
      className="overflow-auto rounded-2xl border border-[var(--color-border-subtle)] shadow-md"
      style={{ maxHeight: "520px" }}
    >
      <table className="w-full min-w-[820px] border-collapse">

        {/* ── HEADER — sticky w kontenerze ───────────────────── */}
        <thead>
          <tr>
            {cols.map(({ id, pkg }) =>
              pkg === null ? (
                <th
                  key={id}
                  className="sticky top-0 z-20 text-left py-5 pl-5 pr-6 w-[220px] text-sm font-bold uppercase tracking-widest text-[var(--color-text-light-muted)] bg-[#1e3828]"
                  style={{ boxShadow: "0 2px 0 rgba(255,255,255,0.08)" }}
                >
                  Funkcja
                </th>
              ) : (
                <th
                  key={id}
                  className={`sticky top-0 z-20 py-5 px-3 text-center align-bottom ${
                    pkg.isPopular ? "bg-[#243f30]" : "bg-[#1e3828]"
                  }`}
                  style={{ boxShadow: "0 2px 0 rgba(255,255,255,0.08)" }}
                >
                  <div className="flex flex-col items-center gap-2">
                    <span
                      className={`text-sm font-bold uppercase tracking-widest ${
                        pkg.isPopular ? "text-[var(--color-brand-gold)]" : "text-[var(--color-text-light-muted)]"
                      }`}
                    >
                      {pkg.tier}
                    </span>
                    <span
                      className={`text-lg font-bold leading-none ${
                        pkg.price === 0
                          ? "text-[var(--color-text-light-muted)]"
                          : pkg.isPopular || pkg.accent
                          ? "text-[var(--color-brand-gold)]"
                          : "text-[var(--color-text-light)]"
                      }`}
                     
                    >
                      {pkg.price === 0 ? "0 zł" : `${pkg.price} zł`}
                    </span>
                    {pkg.isPopular && (
                      <span className="text-xs font-bold px-3 py-1 rounded-full bg-[var(--color-brand-gold-dark)] text-white tracking-wide">
                        ★ Popularny
                      </span>
                    )}
                  </div>
                </th>
              )
            )}
          </tr>
        </thead>

        {/* ── BODY ───────────────────────────────────────────── */}
        <tbody>
          {comparisonGroups.flatMap((group, gi) => [
            /* Group header row */
            <tr key={`group-${group.label}`}>
              <td
                colSpan={cols.length}
                className={`pl-5 pb-2 text-[11px] font-bold uppercase tracking-widest text-[var(--color-brand-gold)] bg-[var(--color-bg-surface-2)] border-b border-[var(--color-border-subtle)] ${
                  gi === 0 ? "pt-5" : "pt-7"
                }`}
              >
                {group.label}
              </td>
            </tr>,

            /* Feature rows */
            ...group.rows.map((row, ri) => (
              <tr
                key={`row-${group.label}-${row.feature}`}
                className={`group border-b border-[var(--color-border-subtle)] transition-colors hover:bg-[var(--color-brand-primary)]/[0.03] ${
                  ri % 2 === 0 ? "bg-white" : "bg-[var(--color-bg-surface-2)]"
                }`}
              >
                {cols.map(({ id, pkg }) => {
                  if (pkg === null) {
                    return (
                      <td
                        key={id}
                        className="py-3.5 pl-5 pr-4 text-sm font-semibold text-[var(--color-text-primary)]"
                      >
                        {row.feature}
                      </td>
                    );
                  }
                  const val = row.values[id];
                  return (
                    <td
                      key={id}
                      className={`py-3.5 px-3 text-center ${
                        pkg.isPopular
                          ? "bg-[var(--color-brand-gold)]/[0.06] group-hover:bg-[var(--color-brand-gold)]/[0.10]"
                          : ""
                      }`}
                    >
                      {/* Znak graficzny sam nic nie mowi czytnikowi ekranu: ikona
                          nie ma nazwy, a „nie ma” bylo pusta kreska. Osoba niewidoma
                          nie dowiadywala sie, co zawiera pakiet — na stronie, na
                          ktorej klient decyduje o zakupie. Stad tekst dla czytnika. */}
                      {val === true ? (
                        <>
                          <Check size={16} className="mx-auto text-[var(--color-brand-primary)]" strokeWidth={2.5} aria-hidden="true" />
                          <span className="sr-only">jest w pakiecie</span>
                        </>
                      ) : val === false ? (
                        <>
                          <span className="block mx-auto w-4 h-px bg-[var(--color-text-muted)]/40 mt-2" aria-hidden="true" />
                          <span className="sr-only">nie ma w pakiecie</span>
                        </>
                      ) : (
                        <span className="text-[12px] font-semibold text-[var(--color-text-secondary)]">{val}</span>
                      )}
                    </td>
                  );
                })}
              </tr>
            )),
          ])}
        </tbody>

        {/* ── FOOTER / CTA ───────────────────────────────────── */}
        <tfoot>
          <tr className="bg-[#1e3828]">
            {cols.map(({ id, pkg }) =>
              pkg === null ? (
                <td key={id} className="py-5 pl-5 pr-6 text-sm text-[var(--color-text-light-muted)] align-middle">
                  <span className="text-[var(--color-brand-primary)]">✓</span> dostępne &nbsp;·&nbsp;
                  <span className="opacity-40">—</span> niedostępne
                </td>
              ) : (
                <td
                  key={id}
                  className={`py-5 px-3 text-center align-middle ${
                    pkg.isPopular ? "bg-[#243f30]" : ""
                  }`}
                >
                  <Link
                    href={`/zgloszenie?pakiet=${pkg.id}`}
                    className={`inline-block px-4 py-2.5 rounded-lg text-sm font-bold transition-colors ${
                      pkg.isPopular
                        ? "bg-[var(--color-brand-gold-dark)] text-white hover:bg-[var(--color-brand-gold-hover)]"
                        : pkg.accent
                        ? "bg-[var(--color-brand-gold)]/80 text-white hover:bg-[var(--color-brand-gold)]"
                        : "bg-white/10 border border-white/20 text-[var(--color-text-light-muted)] hover:border-[var(--color-brand-gold)]/50 hover:text-[var(--color-brand-gold)]"
                    }`}
                  >
                    Wybierz →
                  </Link>
                </td>
              )
            )}
          </tr>
        </tfoot>

      </table>
    </div>
  );
}

function PricingFAQItem({
  item,
  isOpen,
  onToggle,
}: {
  item: FAQItem;
  isOpen: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="border-b border-[var(--color-border-subtle)] last:border-0">
      <button
        onClick={onToggle}
        className="w-full flex items-center justify-between gap-4 py-5 text-left cursor-pointer group"
      >
        <span className="text-base font-semibold text-[var(--color-text-primary)] group-hover:text-[var(--color-brand-primary)] transition-colors leading-snug">
          {item.q}
        </span>
        <ChevronDown
          size={18}
          className={`shrink-0 text-[var(--color-text-muted)] transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`}
        />
      </button>
      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22, ease: "easeInOut" }}
            className="overflow-hidden"
          >
            <p className="pb-5 text-sm text-[var(--color-text-secondary)] leading-relaxed">{item.a}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ─── PAGE ─────────────────────────────────────────────────────────────── */

export default function CennikPage() {
  const [activeSection, setActiveSection] = useState<string>("pakiety");
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  useEffect(() => {
    const observers = SECTION_LINKS.map(({ id }) => {
      const el = document.getElementById(id);
      if (!el) return null;
      const obs = new IntersectionObserver(
        ([entry]) => { if (entry.isIntersecting) setActiveSection(id); },
        { threshold: 0.2, rootMargin: "-96px 0px 0px 0px" }
      );
      obs.observe(el);
      return obs;
    });
    return () => observers.forEach((o) => o?.disconnect());
  }, []);

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY - 136;
    window.scrollTo({ top, behavior: "smooth" });
  };

  return (
    <>
      <Navbar />
      <main id="main-content">

        {/* ── HERO ─────────────────────────────────────────────────────── */}
        <section className="relative bg-[var(--color-bg-hero)] overflow-hidden pt-32 pb-20">
          <div
            className="absolute inset-0 opacity-[0.04]"
            style={{
              backgroundImage: "radial-gradient(circle at 1px 1px, var(--color-brand-gold) 1px, transparent 0)",
              backgroundSize: "28px 28px",
            }}
          />
          <div className="absolute top-0 right-0 w-[600px] h-[600px] rounded-full bg-[var(--color-brand-primary)]/10 blur-[140px] pointer-events-none" />
          <div className="absolute bottom-0 left-0 w-[400px] h-[400px] rounded-full bg-[var(--color-brand-gold)]/5 blur-[100px] pointer-events-none" />

          <div className="relative mx-auto max-w-[var(--container-wide)] px-6">
            <div className="max-w-3xl">
              <motion.div
                className="flex items-center gap-3 mb-6"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45 }}
              >
              </motion.div>

              <motion.h1
                className="font-bold leading-[1.0] mb-5 text-[var(--color-text-light)]"
                style={{ fontFamily: "var(--font-display)", fontSize: "clamp(3rem, 6vw, 5.5rem)" }}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.08 }}
              >
                Wybierz pakiet
                <br />
                <span className="text-[var(--color-brand-gold)]">dopasowany do sprawy</span>
              </motion.h1>

              <motion.p
                className="text-lg text-[var(--color-text-light-secondary)] leading-relaxed mb-10 max-w-xl"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.16 }}
              >
                Sześć pakietów — od bezpłatnego Demo po Pakiet Sprawy z gotowym pismem i mapą na salę sądową.
                Jednorazowa opłata. Bez subskrypcji.
              </motion.p>

              <motion.div
                className="flex flex-wrap items-center gap-x-6 gap-y-3"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.32 }}
              >
                <Link
                  href="/zgloszenie"
                  className="inline-flex items-center gap-2 px-8 py-4 rounded-[var(--radius-button)] bg-[var(--color-brand-gold-dark)] text-white font-bold text-base hover:bg-[var(--color-brand-gold-hover)] transition-colors shadow-lg"
                >
                  Rozpocznij analizę
                  <ArrowRight size={18} />
                </Link>
                <button
                  onClick={() => scrollToSection("pakiety")}
                  className="text-sm font-semibold text-[var(--color-text-light-muted)] hover:text-[var(--color-text-light)] transition-colors underline underline-offset-4 decoration-white/20 cursor-pointer"
                >
                  Zobacz wszystkie pakiety ↓
                </button>
              </motion.div>
            </div>
          </div>
        </section>

        {/* ── ANCHOR NAV ────────────────────────────────────────────────── */}
        <nav className="sticky top-[64px] md:top-[80px] z-[var(--z-sticky)] bg-[var(--color-bg-surface)]/95 backdrop-blur-md border-b border-[var(--color-border-subtle)] shadow-sm">
          <div className="mx-auto max-w-[var(--container-wide)] px-6">
            <div className="flex items-center gap-1 overflow-x-auto scrollbar-none py-2.5">
              {SECTION_LINKS.map((link) => (
                <button
                  key={link.id}
                  onClick={() => scrollToSection(link.id)}
                  className={`shrink-0 px-4 py-1.5 rounded-full text-sm font-semibold transition-all duration-200 cursor-pointer ${
                    activeSection === link.id
                      ? "bg-[var(--color-brand-primary)] text-white"
                      : "text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-bg-surface-2)]"
                  }`}
                >
                  {link.label}
                </button>
              ))}
              <div className="ml-auto hidden md:flex items-center gap-4 pl-4 border-l border-[var(--color-border-subtle)]">
                <span className="text-xs text-[var(--color-text-muted)]">od</span>
                <Link
                  href="/zgloszenie?pakiet=demo"
                  className="text-xs font-bold text-[var(--color-brand-primary)] hover:text-[var(--color-brand-gold)] transition-colors"
                >
                  Demo bezpłatnie →
                </Link>
              </div>
            </div>
          </div>
        </nav>

        {/* ── DOBÓR PAKIETU — ASYSTENT ──────────────────────────────────── */}
        <section className="py-10 bg-[var(--color-bg-surface-2)] border-b border-[var(--color-border-subtle)]">
          <div className="mx-auto max-w-[var(--container-wide)] px-6">
            <button
              type="button"
              onClick={() => window.dispatchEvent(new CustomEvent("chat:open", { detail: { message: "Który pakiet wybrać do mojej sprawy?" } }))}
              className="group w-full flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-6 rounded-2xl bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] hover:border-[var(--color-brand-primary)]/30 hover:shadow-lg transition-all duration-300 text-left cursor-pointer"
            >
              <div className="flex items-center gap-4">
                <div className="w-11 h-11 rounded-xl bg-[var(--color-brand-primary)]/10 flex items-center justify-center shrink-0 transition-all duration-300 group-hover:bg-[var(--color-brand-primary)]/20 group-hover:scale-110">
                  <MessageCircle size={20} className="text-[var(--color-brand-primary)]" />
                </div>
                <div>
                  <p className="text-sm font-bold text-[var(--color-text-primary)] mb-0.5">
                    Nie wiesz który pakiet wybrać?
                  </p>
                  <p className="text-sm text-[var(--color-text-secondary)]">
                    Opisz sprawę asystentowi — podpowie co będzie odpowiednie dla Twojej sytuacji.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 px-5 py-2.5 rounded-[var(--radius-button)] bg-[var(--color-brand-primary)] text-white text-sm font-bold shrink-0 group-hover:bg-[var(--color-brand-primary-hover)] transition-colors">
                Zapytaj asystenta
                <ArrowRight size={15} className="transition-transform duration-200 group-hover:translate-x-0.5" />
              </div>
            </button>
          </div>
        </section>

        {/* ── PAKIETY GŁÓWNE ────────────────────────────────────────────── */}
        <section
          id="pakiety"
          className="py-24 bg-[var(--color-bg-page)]"
          style={{ scrollMarginTop: "136px" }}
        >
          <div className="mx-auto max-w-[var(--container-wide)] px-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-px bg-[var(--color-brand-gold)]" />
              <span className="text-sm font-semibold uppercase tracking-[0.1em] text-[var(--color-brand-gold)]">
                Pakiety główne
              </span>
            </div>
            <div className="mb-14">
              <h2
                className="text-5xl md:text-6xl font-bold leading-[1.05] max-w-2xl font-display mb-5"
              >
                Wybierz pakiet{" "}
                <span className="text-[var(--color-brand-gold)]">dopasowany do Twojej sprawy</span>
              </h2>
              <p className="text-base text-[var(--color-text-secondary)] max-w-xl leading-relaxed">
                Każdy pakiet to inny zakres analizy. Sprawdź, co zawiera — a jeśli nie wiesz, który wybrać, zapytaj asystenta. Dobierze optymalny wariant do Twojej sytuacji.
              </p>
            </div>

            <motion.div
              className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 items-stretch"
              variants={{ visible: { transition: { staggerChildren: 0.06 } } }}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: "-40px" }}
            >
              {packages.map((pkg) => (
                <motion.div
                  key={pkg.id}
                  variants={{
                    hidden: { opacity: 0, y: 16 },
                    visible: { opacity: 1, y: 0, transition: { duration: 0.45, ease: "easeOut" } },
                  }}
                  className="flex flex-col h-full"
                >
                  <PackageCard pkg={pkg} />
                </motion.div>
              ))}
            </motion.div>

            {/* Rozbudowa analizy */}
            <div className="mt-6 flex flex-col sm:flex-row items-center gap-4 p-5 rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] hover:border-[var(--color-brand-primary)]/25 transition-colors">
              <div className="w-10 h-10 rounded-xl bg-[var(--color-brand-primary)]/10 flex items-center justify-center shrink-0">
                <RefreshCw size={17} className="text-[var(--color-brand-primary)]" />
              </div>
              <div className="flex-1 text-center sm:text-left">
                <span className="font-bold text-[var(--color-text-primary)]">Rozbudowa analizy</span>
                <span className="mx-2 text-[var(--color-text-muted)]">·</span>
                <span className="font-bold text-[var(--color-brand-gold)]">149 zł</span>
                <span className="text-sm text-[var(--color-text-muted)]"> za rozszerzenie</span>
                <p className="text-sm text-[var(--color-text-secondary)] mt-0.5">
                  Nowy dokument lub zmiana okoliczności — platforma aktualizuje wnioski bez zamawiania pełnej analizy od nowa.
                </p>
              </div>
              <button
                onClick={() => scrollToSection("dodatki")}
                className="shrink-0 text-sm font-semibold text-[var(--color-brand-primary)] hover:text-[var(--color-brand-gold)] transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                Dowiedz się więcej
                <ArrowRight size={13} />
              </button>
            </div>
          </div>
        </section>

        {/* ── PAKIETY DODATKOWE ─────────────────────────────────────────── */}
        <section
          id="dodatki"
          className="py-24 bg-[var(--color-bg-surface-2)]"
          style={{ scrollMarginTop: "136px" }}
        >
          <div className="mx-auto max-w-[var(--container-wide)] px-6">
            <div className="grid grid-cols-1 lg:grid-cols-[320px_1fr] gap-12 lg:gap-20">

              <div className="lg:sticky lg:top-[136px] lg:self-start">
                <div className="flex items-center gap-3 mb-5">
                  <div className="w-10 h-px bg-[var(--color-brand-gold)]" />
                  <span className="text-sm font-semibold uppercase tracking-[0.1em] text-[var(--color-brand-gold)]">
                    Rozszerzenia
                  </span>
                </div>
                <h2
                  className="text-4xl md:text-5xl font-bold leading-[1.05] mb-5 font-display"
                >
                  Idź głębiej,
                  <br />
                  <span className="text-[var(--color-brand-gold)]">gdy sprawa tego wymaga</span>
                </h2>
                <p className="text-base text-[var(--color-text-secondary)] leading-relaxed mb-6">
                  Rozszerzenia dodajesz do wybranego pakietu w formularzu lub w e-mailu z wynikami analizy — bez konieczności nowego zlecenia.
                </p>
                <div className="p-4 rounded-xl bg-[var(--color-brand-primary)]/[0.06] border border-[var(--color-brand-primary)]/15">
                  <p className="text-sm font-bold text-[var(--color-brand-primary)] mb-1 flex items-center gap-1.5">
                    <Plus size={14} />
                    Jak dodać rozszerzenie?
                  </p>
                  <p className="text-sm text-[var(--color-text-secondary)]">
                    Wybierz je w ostatnim kroku formularza lub skorzystaj z linku w e-mailu po odebraniu wyników.
                  </p>
                </div>
              </div>

              <div className="space-y-5">
                {addons.map((addon) => (
                  <AddonCard key={addon.id} addon={addon} />
                ))}

                {/* Rozbudowa baner */}
                <div className="relative p-6 rounded-2xl border border-[var(--color-brand-primary)]/20 bg-[var(--color-brand-primary)]/[0.04]">
                  {/* Logo w górnym prawym rogu */}
                  <div className="absolute top-4 right-5 text-[11px] font-bold opacity-25 select-none">
                    <span className="text-[var(--color-brand-primary)]">e-kancelaria</span>
                    <span className="text-[var(--color-brand-gold)]">.app</span>
                  </div>
                  <div className="flex items-start gap-3 mb-3">
                    <div className="w-9 h-9 rounded-xl bg-[var(--color-brand-primary)]/10 flex items-center justify-center shrink-0">
                      <RefreshCw size={16} className="text-[var(--color-brand-primary)]" />
                    </div>
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-widest text-[var(--color-brand-primary)]">
                        Rozbudowa analizy
                      </span>
                      <h3
                        className="text-2xl font-bold text-[var(--color-text-primary)] font-display"
                      >
                        Wróć bez powtarzania sprawy od zera
                      </h3>
                    </div>
                  </div>
                  <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed mb-3">
                    Nowe pismo od strony przeciwnej, wyrok, postanowienie, zmiana okoliczności — platforma pamięta kontekst poprzedniej analizy i aktualizuje wnioski bez opisywania sprawy od nowa.
                  </p>
                  <ul className="space-y-1.5 mb-4">
                    {[
                      "Nowy fakt lub nowa okoliczność",
                      "Odpowiedź strony przeciwnej na złożone pismo",
                      "Aktualizacja strategii po zmianie stanu sprawy",
                      "Nowy wyrok, postanowienie lub nakaz sądu",
                    ].map((f) => (
                      <li key={f} className="flex items-start gap-2 text-sm">
                        <Check size={13} className="text-[var(--color-brand-primary)] shrink-0 mt-0.5" />
                        <span className="text-[var(--color-text-secondary)]">{f}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="flex items-center justify-between gap-3 pt-3 border-t border-[var(--color-brand-primary)]/10">
                    <p className="text-xs text-[var(--color-text-muted)]">
                      Dostępna dla wszystkich pakietów płatnych · Zamów przez link w e-mailu z wynikami
                    </p>
                    <div className="shrink-0 text-right">
                      <div
                        className="text-2xl font-bold text-[var(--color-brand-primary)] font-display"
                      >
                        +99 zł
                      </div>
                      <p className="text-[11px] text-[var(--color-text-muted)]">za rozszerzenie</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ── SOCIAL PROOF — OPINIE I LICZBY ───────────────────────────── */}
        <section className="py-20 bg-[var(--color-bg-surface-2)]">
          <div className="mx-auto max-w-[var(--container-wide)] px-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-px bg-[var(--color-brand-gold)]" />
              <span className="text-sm font-semibold uppercase tracking-[0.1em] text-[var(--color-brand-gold)]">
                Zaufali nam
              </span>
            </div>
            <h2 className="text-4xl md:text-5xl font-bold font-display leading-[1.05] mb-10 max-w-2xl">
              Co mówią <span className="text-[var(--color-brand-gold)]">klienci</span>
            </h2>

            {/* Stats row */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-12">
              {[
                { n: "96", label: "dedykowanych ścieżek prawnych (6 kategorii × 16 miast)" },
                { n: "15 min", label: "średni czas analizy od opłacenia sprawy" },
                { n: "24/7", label: "dostępność — bez umawiania wizyt" },
                { n: "AES-256", label: "szyfrowanie dokumentów, serwery w UE" },
              ].map((s) => (
                <div
                  key={s.label}
                  className="p-6 rounded-2xl bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)]"
                >
                  <p className="text-3xl md:text-4xl font-bold font-display text-[var(--color-brand-gold)] mb-1">
                    {s.n}
                  </p>
                  <p className="text-xs text-[var(--color-text-muted)] leading-snug">{s.label}</p>
                </div>
              ))}
            </div>

            {/* Testimonials */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                {
                  quote:
                    "Dostałam nakaz zapłaty na 4 200 zł za pożyczkę sprzed 5 lat. Myślałam, że trzeba zapłacić. Analiza wskazała przedawnienie — napisali sprzeciw, sąd oddalił powództwo. Kosztowało 399 zł zamiast tysięcy.",
                  author: "Anna",
                  meta: "43 lata · Warszawa · sprzeciw od nakazu zapłaty",
                },
                {
                  quote:
                    "Szybkość mnie zaskoczyła. O 22:30 w niedzielę wgrałem dokumenty rozwodowe. Rano przed pracą miałem kompletny pozew z uzasadnieniem i listą dowodów. Nie musiałem brać wolnego żeby iść do prawnika.",
                  author: "Tomasz",
                  meta: "38 lat · Kraków · pozew rozwodowy",
                },
                {
                  quote:
                    "Zachowek po moim ojcu — kancelaria chciała 8 000 zł za prowadzenie sprawy. W Pakiecie Sprawy za 549 zł dostałam pełną analizę, strategię i gotowy pozew. Sprawa rozstrzygnęła się na pierwszym terminie.",
                  author: "Marta",
                  meta: "55 lat · Wrocław · sprawa spadkowa (zachowek)",
                },
              ].map((t) => (
                <figure
                  key={t.author}
                  className="group relative p-7 rounded-2xl bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] flex flex-col transition-all duration-500 hover:shadow-xl hover:-translate-y-1 hover:border-[var(--color-brand-gold)]/40 overflow-hidden"
                >
                  <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none bg-gradient-to-br from-[var(--color-brand-gold)]/5 via-transparent to-transparent" />
                  <div className="absolute top-4 right-5 text-[10px] font-bold opacity-30 select-none pointer-events-none">
                    <span className="text-[var(--color-brand-primary)]">e-kancelaria</span>
                    <span className="text-[var(--color-brand-gold)]">.app</span>
                  </div>
                  <div className="relative text-5xl font-display text-[var(--color-brand-gold)]/30 leading-none mb-2">
                    &ldquo;
                  </div>
                  <blockquote className="relative text-sm text-[var(--color-text-primary)] leading-relaxed mb-6 flex-1">
                    {t.quote}
                  </blockquote>
                  <figcaption className="relative">
                    <p className="text-sm font-bold text-[var(--color-text-primary)]">{t.author}</p>
                    <p className="text-xs text-[var(--color-text-muted)]">{t.meta}</p>
                  </figcaption>
                </figure>
              ))}
            </div>

            <p className="mt-8 text-xs text-[var(--color-text-muted)] italic">
              Opinie pochodzą z okresu zamkniętego testu beta (Q1 2026). Imiona klientów zmienione
              dla ochrony prywatności, treść oryginalna. Pełne opinie publikujemy po uzyskaniu
              zgód i weryfikacji — planowane Q3 2026.
            </p>
          </div>
        </section>

        {/* ── KONSULTACJA EKSPERCKA — PAKIET PREMIUM ───────────────────── */}
        <section className="py-20 bg-[var(--color-bg-page)]">
          <div className="mx-auto max-w-[var(--container-wide)] px-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-px bg-[var(--color-brand-gold)]" />
              <span className="text-sm font-semibold uppercase tracking-[0.1em] text-[var(--color-brand-gold)]">
                Pakiet Premium
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.1fr] gap-10 lg:gap-14 items-start">
              {/* Left — narrative */}
              <div>
                <h2 className="text-5xl md:text-6xl font-bold leading-[1.05] mb-5 font-display">
                  Konsultacja{" "}
                  <span className="text-[var(--color-brand-gold)]">ekspercka</span>
                </h2>
                <p className="text-xl text-[var(--color-text-secondary)] leading-relaxed mb-6">
                  Kiedy sprawa ma najwyższą stawkę — indywidualna analiza prawna
                  prowadzona osobiście. Pisemna konsultacja z odpowiedzią na
                  Twoje pytania w ciągu 24 godzin.
                </p>
                <p className="text-base text-[var(--color-text-muted)] leading-relaxed mb-6">
                  To nie rozszerzenie żadnego pakietu — to osobny poziom usługi.
                  Zawiera pełny Pakiet Sprawy (analiza, strategia, pismo, orzecznictwo),
                  a na wierzchu indywidualną weryfikację prawnika eksperta.
                </p>
                <div className="p-5 rounded-2xl bg-[var(--color-bg-surface-2)] border border-[var(--color-border-subtle)]">
                  <p className="text-sm font-bold text-[var(--color-text-primary)] mb-2">
                    Dla kogo jest Konsultacja ekspercka?
                  </p>
                  <ul className="space-y-1.5 text-sm text-[var(--color-text-secondary)]">
                    <li className="flex items-start gap-2">
                      <Check size={14} className="text-[var(--color-brand-gold)] shrink-0 mt-0.5" />
                      Sprawy majątkowe o wartości powyżej 100 tys. zł
                    </li>
                    <li className="flex items-start gap-2">
                      <Check size={14} className="text-[var(--color-brand-gold)] shrink-0 mt-0.5" />
                      Postępowania karne z realną karą więzienia
                    </li>
                    <li className="flex items-start gap-2">
                      <Check size={14} className="text-[var(--color-brand-gold)] shrink-0 mt-0.5" />
                      Apelacje, kasacje, skargi do Sądu Najwyższego
                    </li>
                    <li className="flex items-start gap-2">
                      <Check size={14} className="text-[var(--color-brand-gold)] shrink-0 mt-0.5" />
                      Skomplikowane sprawy spadkowe i podział majątku
                    </li>
                  </ul>
                </div>
              </div>

              {/* Right — pakiet card */}
              <div className="relative">
                <div className="absolute -inset-3 bg-[var(--color-brand-gold)]/20 rounded-[2rem] blur-3xl" />
                <div className="relative p-8 md:p-10 rounded-[2rem] bg-[var(--color-bg-surface)] border-2 border-[var(--color-brand-gold)] shadow-2xl">
                  <div className="absolute -top-4 left-8 inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider bg-[var(--color-brand-gold-dark)] text-white shadow-lg">
                    <Sparkles size={12} />
                    Premium
                  </div>

                  <div className="mb-6">
                    <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--color-brand-gold)] mb-2">
                      Pakiet indywidualny
                    </p>
                    <h3 className="text-3xl md:text-4xl font-bold mb-3 font-display">
                      Konsultacja ekspercka
                    </h3>
                    <div className="flex items-baseline gap-2 mb-2">
                      <span className="text-5xl md:text-6xl font-bold font-display text-[var(--color-brand-gold)]">
                        1 000
                      </span>
                      <span className="text-2xl font-semibold text-[var(--color-text-muted)]">zł</span>
                    </div>
                    <p className="text-sm text-[var(--color-text-muted)]">
                      Jednorazowo · dostęp do eksperta na 7 dni
                    </p>
                  </div>

                  <div className="py-5 border-t border-b border-[var(--color-border-subtle)] space-y-3 mb-6">
                    {[
                      "Pisemna konsultacja prawna — odpowiedź w 24 godziny",
                      "Indywidualna analiza prowadzona osobiście",
                      "Weryfikacja i rozszerzenie wyników platformy",
                      "Rekomendacje taktyczne dopasowane do specyfiki sprawy",
                      "Możliwość zadawania dodatkowych pytań przez 7 dni",
                      "Zawiera pełny Pakiet Sprawy (549 zł w cenie)",
                    ].map((f) => (
                      <div key={f} className="flex items-start gap-2.5">
                        <Check size={16} className="text-[var(--color-brand-gold)] shrink-0 mt-0.5" />
                        <span className="text-sm text-[var(--color-text-primary)]">{f}</span>
                      </div>
                    ))}
                  </div>

                  <Link
                    href="/zgloszenie?pakiet=konsultacja-ekspercka"
                    className="inline-flex items-center justify-center gap-2 w-full px-6 py-4 rounded-[var(--radius-button)] bg-[var(--color-brand-gold-dark)] text-white font-bold text-base hover:opacity-90 transition-opacity"
                  >
                    Zamów konsultację — 1 000 zł
                    <ArrowRight size={16} />
                  </Link>
                  <p className="text-sm text-[var(--color-text-muted)] mt-3">
                    <Link href="/konsultacja" className="text-[var(--color-brand-primary)] underline hover:no-underline font-medium">
                      Na czym polega konsultacja ekspercka
                    </Link>
                  </p>
                  <p className="mt-3 text-xs text-center text-[var(--color-text-muted)]">
                    Po złożeniu zgłoszenia potwierdzimy dostępność eksperta w ciągu 2 godzin.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ── TABELA PORÓWNAWCZA ────────────────────────────────────────── */}
        <section
          id="porownanie"
          className="py-24 bg-[var(--color-bg-page)]"
          style={{ scrollMarginTop: "136px" }}
        >
          <div className="mx-auto max-w-[var(--container-wide)] px-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-px bg-[var(--color-brand-gold)]" />
              <span className="text-sm font-semibold uppercase tracking-[0.1em] text-[var(--color-brand-gold)]">
                Porównanie pakietów
              </span>
            </div>
            <div className="mb-10">
              <h2
                className="text-5xl md:text-6xl font-bold leading-[1.05] max-w-2xl font-display mb-4"
              >
                Co dokładnie{" "}
                <span className="text-[var(--color-brand-gold)]">zawiera każdy pakiet</span>
              </h2>
              <p className="text-sm text-[var(--color-text-muted)] max-w-xl leading-relaxed">
                Porównanie funkcji wszystkich pakietów. Na urządzeniach mobilnych tabela jest przewijana poziomo.
              </p>
            </div>
            <ComparisonTable />
          </div>
        </section>

        {/* ── INFORMACJE PRAKTYCZNE ─────────────────────────────────────── */}
        <section className="py-20 bg-[var(--color-bg-surface-2)]">
          <div className="mx-auto max-w-[var(--container-wide)] px-6">

            <div className="flex items-center gap-3 mb-10">
              <div className="w-10 h-px bg-[var(--color-brand-gold)]" />
              <span className="text-sm font-semibold uppercase tracking-[0.1em] text-[var(--color-brand-gold)]">
                Szczegóły
              </span>
            </div>

            {/* ── 3 karty info ── */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
              {[
                {
                  Icon: Clock,
                  color: "var(--color-brand-primary)",
                  title: "Czas realizacji",
                  items: [
                    { label: "Demo",                    val: "natychmiast",         highlight: true },
                    { label: "Basic – Enterprise",      val: "od razu po płatności",highlight: false },
                    { label: "Pakiet Sprawy",           val: "do 5 minut",          highlight: true },
                    { label: "Konsultacja indyw.",      val: "do 24 godzin",        highlight: false },
                  ],
                },
                {
                  Icon: CreditCard,
                  color: "var(--color-brand-gold)",
                  title: "Płatności",
                  items: [
                    { label: "Karta Visa / Mastercard", val: "✓", highlight: true },
                    { label: "BLIK",                    val: "✓", highlight: true },
                    { label: "Przelew bankowy",         val: "✓", highlight: true },
                    { label: "Płatność jednorazowa",    val: "brak subskrypcji", highlight: false },
                    { label: "Faktura VAT",             val: "na żądanie",       highlight: false },
                  ],
                },
                {
                  Icon: Shield,
                  color: "var(--color-brand-primary)",
                  title: "Bezpieczeństwo",
                  items: [
                    { label: "Szyfrowanie transmisji",  val: "TLS 1.3",          highlight: true },
                    { label: "Szyfrowanie danych",      val: "AES-256",          highlight: true },
                    { label: "Lokalizacja serwerów",    val: "Unia Europejska",  highlight: false },
                    { label: "Usunięcie danych",        val: "art. 17 RODO",     highlight: false },
                  ],
                },
              ].map(({ Icon, color, title, items }) => (
                <div
                  key={title}
                  className="relative overflow-hidden p-6 rounded-2xl border border-[var(--color-border-default)] bg-white hover:shadow-lg transition-shadow duration-300"
                >
                  {/* kolorowa linia na górze */}
                  <div
                    className="absolute top-0 left-0 right-0 h-[5px] rounded-t-2xl"
                    style={{ background: `linear-gradient(to right, ${color}, color-mix(in srgb, ${color} 20%, transparent))` }}
                  />
                  {/* ikona w kolorowym boxie */}
                  <div
                    className="w-14 h-14 rounded-2xl flex items-center justify-center mb-5 mt-1"
                    style={{ background: `color-mix(in srgb, ${color} 15%, transparent)` }}
                  >
                    <Icon size={26} style={{ color }} />
                  </div>
                  <h3
                    className="font-bold text-[var(--color-text-primary)] mb-5 text-2xl font-display"
                  >
                    {title}
                  </h3>
                  <ul className="space-y-3">
                    {items.map(({ label, val, highlight }) => (
                      <li key={label} className="flex justify-between items-center gap-3">
                        <span className="text-sm text-[var(--color-text-secondary)]">{label}</span>
                        <span
                          className={`text-xs font-bold shrink-0 px-2.5 py-1 rounded-full ${
                            highlight
                              ? "bg-[var(--color-brand-primary)]/10 text-[var(--color-brand-primary)]"
                              : "text-[var(--color-text-muted)]"
                          }`}
                        >
                          {val}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>

            {/* ── Format wyników — 3 osobne karty ── */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {[
                {
                  Icon: FileText,
                  label: "Raport PDF",
                  sub: "Wszystkie pakiety płatne",
                  color: "var(--color-brand-primary)",
                  badge: "Zawsze",
                },
                {
                  Icon: Download,
                  label: "Pismo procesowe DOCX",
                  sub: "Edytowalny przed złożeniem w sądzie",
                  color: "var(--color-brand-gold)",
                  badge: "Pro · Pakiet Sprawy",
                },
                {
                  Icon: Layers,
                  label: "Mapa sprawy + Karta kontrolna",
                  sub: "21 sekcji na salę sądową + terminy",
                  color: "var(--color-brand-gold)",
                  badge: "Tylko Pakiet Sprawy",
                },
              ].map(({ Icon, label, sub, color, badge }) => (
                <div
                  key={label}
                  className="relative overflow-hidden flex items-start gap-4 p-5 rounded-2xl border border-[var(--color-border-default)] bg-white hover:shadow-md transition-shadow duration-300"
                >
                  <div
                    className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0"
                    style={{ background: `color-mix(in srgb, ${color} 15%, transparent)` }}
                  >
                    <Icon size={22} style={{ color }} />
                  </div>
                  <div className="min-w-0">
                    <p
                      className="text-xl font-bold text-[var(--color-text-primary)] mb-1 leading-tight font-display"
                    >
                      {label}
                    </p>
                    <p className="text-sm text-[var(--color-text-muted)] mb-2.5">{sub}</p>
                    <span
                      className="inline-block text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full"
                      style={{
                        background: `color-mix(in srgb, ${color} 12%, transparent)`,
                        color,
                      }}
                    >
                      {badge}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <p className="mt-8 text-xs text-[var(--color-text-muted)] max-w-3xl leading-relaxed border-t border-[var(--color-border-subtle)] pt-6">
              <span className="font-semibold text-[var(--color-text-secondary)]">Ograniczenie odpowiedzialności: </span>
              e-kancelaria.app jest platformą analizy prawnej, nie kancelarią adwokacką ani radcowską. Raporty, strategie i pisma stanowią analizę informacyjną wspierającą stronę w postępowaniu. W sprawach o szczególnej złożoności lub wysokiej stawce zalecamy weryfikację przez profesjonalnego pełnomocnika.
            </p>
          </div>
        </section>

        {/* ── FAQ ──────────────────────────────────────────────────────── */}
        <section
          id="faq"
          className="py-24 bg-[var(--color-bg-page)]"
          style={{ scrollMarginTop: "136px" }}
        >
          <div className="mx-auto max-w-[var(--container-wide)] px-6">
            <div className="grid grid-cols-1 lg:grid-cols-[320px_1fr] gap-12 lg:gap-20">
              <div className="lg:sticky lg:top-[136px] lg:self-start">
                <div className="flex items-center gap-3 mb-5">
                  <div className="w-10 h-px bg-[var(--color-brand-gold)]" />
                  <span className="text-sm font-semibold uppercase tracking-[0.1em] text-[var(--color-brand-gold)]">
                    FAQ
                  </span>
                </div>
                <h2
                  className="text-4xl md:text-5xl font-bold leading-[1.05] mb-5 font-display"
                >
                  Najczęstsze pytania{" "}
                  <span className="text-[var(--color-brand-gold)]">o cennik</span>
                </h2>
                <p className="text-base text-[var(--color-text-secondary)] leading-relaxed mb-6">
                  Nie znalazłeś odpowiedzi? Napisz — odpiszemy w ciągu jednego dnia roboczego.
                </p>
                <Link
                  href="mailto:support@e-kancelaria.app"
                  className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--color-brand-primary)] hover:text-[var(--color-brand-gold)] transition-colors"
                >
                  support@e-kancelaria.app
                  <ArrowRight size={14} />
                </Link>
              </div>

              <div>
                {pricingFaq.map((item, i) => (
                  <PricingFAQItem
                    key={i}
                    item={item}
                    isOpen={openFaq === i}
                    onToggle={() => setOpenFaq(openFaq === i ? null : i)}
                  />
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ── FINAL CTA ─────────────────────────────────────────────────── */}
        <section className="py-28 bg-[var(--color-bg-hero)] relative overflow-hidden">
          <div
            className="absolute inset-0 opacity-[0.03]"
            style={{
              backgroundImage: "radial-gradient(circle at 1px 1px, var(--color-brand-gold) 1px, transparent 0)",
              backgroundSize: "28px 28px",
            }}
          />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[400px] rounded-full bg-[var(--color-brand-primary)]/10 blur-[120px] pointer-events-none" />

          <div className="relative mx-auto max-w-[var(--container-wide)] px-6 text-center">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55 }}
              viewport={{ once: true }}
            >
              <div className="inline-flex items-center gap-2 mb-6 px-4 py-2 rounded-full border border-[var(--color-brand-gold)]/30 bg-[var(--color-brand-gold)]/10">
                <CheckCircle2 size={14} className="text-[var(--color-brand-gold)]" />
                <span className="text-sm font-semibold text-[var(--color-brand-gold)]">Demo bezpłatnie — bez rejestracji</span>
              </div>
              <h2
                className="font-bold leading-[1.05] mb-5 text-[var(--color-text-light)]"
                style={{ fontFamily: "var(--font-display)", fontSize: "clamp(2.5rem, 5vw, 4.5rem)" }}
              >
                Zacznij od{" "}
                <span className="text-[var(--color-brand-gold)]">darmowego Demo</span>
              </h2>
              <p className="text-lg text-[var(--color-text-light-secondary)] mb-10 max-w-lg mx-auto leading-relaxed">
                Sprawdź jak wygląda wynik analizy i poziom ryzyka sprawy — bez opłat. Gdy zdecydujesz się na pełną analizę, wybierz pakiet w formularzu.
              </p>
            </motion.div>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-10">
              <Link
                href="/zgloszenie?pakiet=demo"
                className="inline-flex items-center gap-2 px-10 py-4 rounded-[var(--radius-button)] bg-[var(--color-brand-gold-dark)] text-white text-lg font-bold hover:bg-[var(--color-brand-gold-hover)] transition-colors shadow-lg"
              >
                Wypróbuj Demo — 0 zł
                <ArrowRight size={20} />
              </Link>
              <Link
                href="/zgloszenie"
                className="inline-flex items-center gap-2 px-8 py-4 rounded-[var(--radius-button)] border border-white/20 text-white text-base font-semibold hover:bg-white/10 transition-colors"
              >
                Złóż pełne zgłoszenie
                <ArrowRight size={16} />
              </Link>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
              {["Bez rejestracji", "Jednorazowa opłata", "Karta · BLIK · przelew", "Wynik w ~15 minut"].map((t) => (
                <div key={t} className="flex items-center gap-1.5 text-sm text-[var(--color-text-light-muted)]">
                  <CheckCircle2 size={13} className="text-[var(--color-brand-400)] shrink-0" />
                  {t}
                </div>
              ))}
            </div>
          </div>
        </section>

      </main>
      <Footer />
    </>
  );
}
