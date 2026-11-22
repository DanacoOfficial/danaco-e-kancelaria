// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { NAJTANSZY_PAKIET } from "@/data/plans";
import { tytulZMarka } from "../tytul-z-marka";
import type { Metadata } from "next";
import { dataStrony } from "@/lib/daty-zmian";
import Link from "next/link";
import {
  Clock,
  Calendar,
  Tag,
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  Gavel,
  FileText,
  Scale,
  Landmark,
  Shield,
  ChevronRight,
} from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import PrzepisyPoradnika from "@/components/seo/PrzepisyPoradnika";
import ZastrzezeniePrawne from "@/components/ZastrzezeniePrawne";
import { breadcrumbSchema, ORGANIZACJA_ID } from "@/lib/schema";
import PomocPrawnaWMiescie from "@/components/seo/PomocPrawnaWMiescie";
import SekcjaFaq from "@/components/seo/SekcjaFaq";
import AnimacjaMarki from "@/components/media/AnimacjaMarki";
import FilmPoradnika from "@/components/media/FilmPoradnika";
import { animacje, filmyPoradnikow } from "@/data/media";
import { MINUT_ANALIZY, MIN_ANALIZY } from "@/data/czas-realizacji";

/* ─── METADATA ───────────────────────────────────────────────── */

export const metadata: Metadata = {
  title: { absolute: tytulZMarka("Elektroniczny nakaz zapłaty z e-Sądu (EPU) — sprzeciw") },
  description:
    "e-Sąd w Lublinie i EPU: jak działa, co zrobić, gdy przychodzi nakaz zapłaty, jak wnieść sprzeciw i uniknąć egzekucji komorniczej. Art. 505(28)–505(39) KPC.",
  keywords: [
    "e-sąd Lublin",
    "elektroniczny nakaz zapłaty",
    "EPU",
    "elektroniczne postępowanie upominawcze",
    "sprzeciw od nakazu zapłaty",
    "Sąd Rejonowy Lublin-Zachód",
    "art. 505(28) KPC",
    "fikcja doręczenia",
    "firma windykacyjna nakaz",
    "przedawnione roszczenie",
  ],
  alternates: {
    canonical:
      "https://e-kancelaria.app/porady/e-sad-elektroniczny-nakaz-zaplaty",
  },
  openGraph: {
    title: "e-Sąd i elektroniczny nakaz zapłaty",
    description:
      "Masz nakaz zapłaty z Sądu Rejonowego Lublin-Zachód? Wyjaśniamy jak działa EPU, jak wnieść sprzeciw i co robić, gdy roszczenie jest przedawnione.",
    url: "https://e-kancelaria.app/porady/e-sad-elektroniczny-nakaz-zaplaty",
    siteName: "e-kancelaria.app — Kancelaria pomocy prawnej online",
    locale: "pl_PL",
    type: "article",
    images: [
      {
        url: "https://e-kancelaria.app/og-image.png",
        width: 1200,
        height: 630,
        alt: "e-Sąd i elektroniczny nakaz zapłaty — przewodnik",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "e-Sąd i elektroniczny nakaz zapłaty",
    description:
      "Nakaz z Lublina, sprzeciw w 14 dni, fikcja doręczenia, przedawnienie. Kompletny poradnik dla pozwanego.",
    images: ["https://e-kancelaria.app/og-image.png"],
  },
};

/* ─── JSON-LD SCHEMA ────────────────────────────────────────────── */

const articleSchema = {
  "@context": "https://schema.org",
  "@type": "Article",
  headline:
    "e-Sąd i elektroniczny nakaz zapłaty — przewodnik po EPU",
  description:
    "Elektroniczne postępowanie upominawcze prowadzone przez Sąd Rejonowy Lublin-Zachód VI Wydział Cywilny — jak wnieść sprzeciw w 14 dni, fikcja doręczenia, przedawnienie roszczeń.",
  datePublished: "2026-04-21T00:00:00+02:00",
  dateModified: dataStrony("/porady/e-sad-elektroniczny-nakaz-zaplaty"),
  author: {
    "@type": "Organization",
    name: "Zespół e-kancelaria.app",
    url: "https://e-kancelaria.app",
  },
  publisher: { "@id": ORGANIZACJA_ID },
  mainEntityOfPage: {
    "@type": "WebPage",
    "@id":
      "https://e-kancelaria.app/porady/e-sad-elektroniczny-nakaz-zaplaty",
  },
  image: "https://e-kancelaria.app/og-image.png",
  keywords:
    "e-Sąd, EPU, elektroniczny nakaz zapłaty, Sąd Lublin-Zachód, sprzeciw, art. 505(28) KPC, przedawnienie, firma windykacyjna",
  articleSection: "Nakaz zapłaty",
  inLanguage: "pl",
};

const breadcrumbs = breadcrumbSchema([
  { name: "Start", url: "/" },
  { name: "Porady prawne", url: "/porady" },
  {
    name: "e-Sąd i elektroniczny nakaz zapłaty",
    url: "/porady/e-sad-elektroniczny-nakaz-zaplaty",
  },
]);

const faqSchema = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: [
    {
      "@type": "Question",
      name: "Ile mam czasu na sprzeciw od nakazu z e-Sądu?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Dwa tygodnie od doręczenia nakazu zapłaty (art. 480(2) § 2 pkt 1 w zw. z art. 505(28) § 1 KPC). Termin biegnie od dnia skutecznego doręczenia — również wtedy, gdy listonosz zostawił drugie awizo, a przesyłka nie została odebrana (tzw. fikcja doręczenia z art. 139 KPC, w EPU z zastrzeżeniem art. 505(34) KPC). Sprzeciw wnosi się do Sądu Rejonowego Lublin-Zachód w Lublinie, VI Wydziału Cywilnego — na piśmie albo przez system e-Sądu.",
      },
    },
    {
      "@type": "Question",
      name: "Czy sprzeciw od e-nakazu jest płatny?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Nie. Sprzeciw od nakazu zapłaty wydanego w elektronicznym postępowaniu upominawczym (EPU) nie podlega opłacie; opłatę ponosi się za wniesienie pozwu elektronicznego (opłatę od zarzutów przewiduje się w odniesieniu do nakazu wydanego w postępowaniu nakazowym — art. 19 ust. 4). Sprzeciwu nie musisz uzasadniać merytorycznie — wystarczy wskazać, czy zaskarżasz nakaz w całości, czy w części — ale zarzuty, które trzeba zgłosić przed wdaniem się w spór co do istoty sprawy, przedstaw w sprzeciwie pod rygorem ich utraty (art. 480(3) § 2 KPC). Po wniesieniu sprzeciwu nakaz traci moc w zaskarżonej części (art. 505 § 2 KPC).",
      },
    },
    {
      "@type": "Question",
      name: "Co się dzieje po wniesieniu sprzeciwu?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Nakaz zapłaty traci moc w zaskarżonej części (art. 505 § 2 KPC), a e-Sąd umarza postępowanie w tym zakresie (art. 505(36) KPC). Sprawa nie jest przekazywana innemu sądowi. Jeśli powód chce dalej dochodzić roszczenia, musi wnieść nowy pozew w zwykłym trybie — zwykle do sądu miejsca zamieszkania pozwanego — z dowodami i pełną opłatą. Gdy zrobi to w ciągu trzech miesięcy od umorzenia, skutki wniesienia pozwu (m.in. przerwa biegu przedawnienia) liczą się od dnia pozwu w EPU (art. 505(37) § 2 KPC).",
      },
    },
    {
      "@type": "Question",
      name: "Co jeśli minął już termin 14 dni?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Termin można przywrócić: złóż wniosek o przywrócenie terminu (art. 168 i 169 KPC) razem ze sprzeciwem — masz na to tydzień od ustania przeszkody, która uniemożliwiła dochowanie terminu. Musisz uprawdopodobnić, że uchybienie terminowi nastąpiło bez Twojej winy (np. choroba, pobyt za granicą, pomylenie adresów). W razie egzekucji komorniczej można również wnieść powództwo przeciwegzekucyjne z art. 840 KPC.",
      },
    },
  ],
};

/* ─── RELATED ARTICLES ────────────────────────────────────────────── */

const relatedArticles = [
  {
    slug: "sprzeciw-od-nakazu-zaplaty",
    title: "Jak napisać sprzeciw od nakazu zapłaty",
    category: "Nakaz zapłaty",
    readTime: "8 min",
    Icon: FileText,
  },
  {
    slug: "egzekucja-komornicza-w-pigulce",
    title: "Egzekucja komornicza w pigułce",
    category: "Egzekucja",
    readTime: "9 min",
    Icon: Shield,
  },
  {
    slug: "rozwod-krok-po-kroku",
    title: "Rozwód krok po kroku — jak złożyć pozew",
    category: "Prawo rodzinne",
    readTime: "9 min",
    Icon: Scale,
  },
];

/* ─── TOC DATA ─────────────────────────────────────────────────── */

const TOC_ITEMS = [
  { id: "czym-jest-esad", label: "Czym jest e-Sąd i EPU" },
  { id: "kto-pozywa", label: "Kto pozywa w EPU" },
  { id: "co-dostaje-pozwany", label: "Co dostaje pozwany (dłużnik)" },
  { id: "fikcja-doreczenia", label: "Kluczowy bug EPU — fikcja doręczenia" },
  { id: "sprzeciw", label: "Sprzeciw od nakazu z e-Sądu" },
  { id: "po-sprzeciwie", label: "Co się dzieje po sprzeciwie" },
  { id: "czeste-scenariusze", label: "Częste scenariusze w EPU" },
  { id: "krok-po-kroku", label: "Jak działać krok po kroku" },
  { id: "zarzuty-merytoryczne", label: "Zarzuty merytoryczne w dalszym procesie" },
  { id: "po-terminie", label: "Co gdy minął termin 14 dni" },
];

/* ─── PAGE ────────────────────────────────────────────────────── */

export default function ESadElektronicznyNakazZaplatyPage() {
  return (
    <>
      {/* JSON-LD */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbs) }}
      />

      <Navbar />
      <main id="main-content">

        {/* ── ARTICLE HERO ───────────────────────────────────────────── */}
        <header
          className="relative pt-[112px] pb-14 overflow-hidden"
          style={{ background: "var(--color-bg-hero)" }}
        >
          {/* Grid texture */}
          <div
            className="absolute inset-0 opacity-[0.03] pointer-events-none"
            style={{
              backgroundImage:
                "repeating-linear-gradient(0deg, transparent, transparent 47px, rgba(255,255,255,0.5) 47px, rgba(255,255,255,0.5) 48px), repeating-linear-gradient(90deg, transparent, transparent 47px, rgba(255,255,255,0.5) 47px, rgba(255,255,255,0.5) 48px)",
            }}
          />
          {/* Gold glow */}
          <div
            className="absolute -top-32 left-1/3 w-[600px] h-[400px] rounded-full pointer-events-none"
            style={{
              background:
                "radial-gradient(ellipse at center, rgba(174,138,56,0.07) 0%, transparent 70%)",
            }}
          />

          <div className="relative mx-auto max-w-[var(--container-wide)] px-6">
            {/* Breadcrumb */}
            <nav
              className="flex items-center gap-2 mb-8 text-sm"
              aria-label="Nawigacja okruszkowa"
            >
              <Link
                href="/"
                className="transition-colors"
                style={{ color: "var(--color-text-light-muted)" }}
              >
                Strona główna
              </Link>
              <ChevronRight
                size={14}
                style={{ color: "var(--color-text-light-muted)" }}
              />
              <Link
                href="/porady"
                className="transition-colors"
                style={{ color: "var(--color-text-light-muted)" }}
              >
                Porady prawne
              </Link>
              <ChevronRight
                size={14}
                style={{ color: "var(--color-text-light-muted)" }}
              />
              <span style={{ color: "var(--color-text-light-secondary)" }}>
                e-Sąd i elektroniczny nakaz zapłaty
              </span>
            </nav>

            <div className="max-w-3xl">
              {/* Meta row */}
              <div className="flex flex-wrap items-center gap-4 mb-6">
                <span
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold"
                  style={{
                    background: "rgba(174,138,56,0.12)",
                    color: "var(--color-brand-gold)",
                  }}
                >
                  <Tag size={12} />
                  Nakaz zapłaty
                </span>
                <span
                  className="flex items-center gap-1.5 text-sm"
                  style={{ color: "var(--color-text-light-muted)" }}
                >
                  <Clock size={14} />
                  7 min czytania
                </span>
                <span
                  className="flex items-center gap-1.5 text-sm"
                  style={{ color: "var(--color-text-light-muted)" }}
                >
                  <Calendar size={14} />
                  Kwiecień 2026
                </span>
              </div>

              {/* H1 */}
              <h1
                className="text-4xl md:text-5xl lg:text-6xl font-bold font-display leading-[1.1] mb-6"
                style={{
                  fontFamily: "var(--font-display)",
                  color: "var(--color-text-light)",
                }}
              >
                e-Sąd i elektroniczny nakaz zapłaty
              </h1>

              <p
                className="text-lg leading-relaxed"
                style={{ color: "var(--color-text-light-secondary)" }}
              >
                Masz pismo z{" "}
                <strong style={{ color: "var(--color-brand-gold)" }}>
                  Sądu Rejonowego Lublin-Zachód w Lublinie, VI Wydziału Cywilnego
                </strong>
                , a z Lublinem nie masz nic wspólnego? To elektroniczny nakaz zapłaty
                z EPU. Masz 14 dni, żeby wnieść bezpłatny sprzeciw — w
                przeciwnym razie nakaz się uprawomocni i trafi do komornika.
                Wyjaśniamy, jak działa ten system i co zrobić, żeby się obronić.
              </p>
            </div>
          </div>
        </header>

        {/* ── ARTICLE BODY + SIDEBAR ───────────────────────────── */}
        <div
          className="py-16"
          style={{ background: "var(--color-bg-page)" }}
        >
          <div className="mx-auto max-w-[var(--container-wide)] px-6">
            <div className="flex flex-col lg:flex-row gap-12 lg:gap-16">

              {/* ── MAIN CONTENT ─────────────────────── */}
              <article className="flex-1 min-w-0 max-w-3xl">
                <FilmPoradnika film={filmyPoradnikow["e-sad-elektroniczny-nakaz-zaplaty"]} className="mt-0 mb-12" />

                {/* SECTION 1 — Czym jest e-Sąd */}
                <section id="czym-jest-esad" className="mb-12 scroll-mt-32">
                  <h2
                    className="text-3xl md:text-4xl font-bold font-display mb-5"
                    style={{
                      fontFamily: "var(--font-display)",
                      color: "var(--color-text-primary)",
                    }}
                  >
                    Czym jest e-Sąd i EPU
                  </h2>
                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    e-Sąd to potoczna nazwa <strong>Sądu Rejonowego
                    Lublin-Zachód w Lublinie, VI Wydziału Cywilnego</strong> —
                    jedynej jednostki w Polsce rozpoznającej sprawy w
                    elektronicznym postępowaniu upominawczym (EPU). Postępowanie
                    to uregulowane jest w art. 505(28)–505(39) Kodeksu postępowania
                    cywilnego i zostało wprowadzone w 2010 r., żeby odciążyć
                    sądy rejonowe od masowych, bezspornych roszczeń pieniężnych —
                    głównie windykacyjnych i abonamentowych.
                  </p>
                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    System dostępny jest pod adresem{" "}
                    <strong>e-sad.gov.pl</strong>. Od strony proceduralnej to zwykłe
                    postępowanie upominawcze, tyle że pozew wnoszony jest wyłącznie
                    elektronicznie, a sąd — bez rozprawy i bez badania załączników —
                    wydaje nakaz zapłaty na podstawie oświadczeń powoda.
                    To właśnie ta formuła tworzy główne ryzyko dla pozwanych.
                  </p>
                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Zakres przedmiotowy EPU jest ograniczony:
                  </p>
                  <ul className="space-y-2.5 mb-4">
                    {[
                      {
                        label: "Wyłącznie roszczenia pieniężne",
                        desc: "EPU nie obejmuje żądań niepieniężnych, o ustalenie, o ukształtowanie ani alimentacyjnych.",
                      },
                      {
                        label: "Doręczenie w kraju",
                        desc: "Nakazu nie wydaje się, jeżeli doręczenie pozwanemu miałoby nastąpić za granicą (art. 505(28) § 2 KPC). Wartość przedmiotu sporu nie ma w EPU górnej granicy.",
                      },
                      {
                        label: "Roszczenia nie starsze niż 3 lata",
                        desc: "Powód w pozwie deklaruje datę wymagalności — EPU nie rozpoznaje roszczeń wymagalnych wcześniej niż 3 lata przed wniesieniem pozwu.",
                      },
                    ].map((item, i) => (
                      <li
                        key={i}
                        className="flex gap-3 p-4 rounded-xl border"
                        style={{
                          background: "var(--color-bg-surface)",
                          borderColor: "var(--color-border-subtle)",
                        }}
                      >
                        <CheckCircle2
                          size={18}
                          className="shrink-0 mt-0.5"
                          style={{ color: "var(--color-brand-primary)" }}
                        />
                        <div>
                          <span
                            className="font-semibold text-sm"
                            style={{ color: "var(--color-text-primary)" }}
                          >
                            {item.label}
                          </span>
                          <span
                            className="text-sm ml-2"
                            style={{ color: "var(--color-text-muted)" }}
                          >
                            — {item.desc}
                          </span>
                        </div>
                      </li>
                    ))}
                  </ul>
                  <p
                    className="text-base leading-relaxed"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    <strong>Przykład z życia.</strong> Pan Marek z Warszawy,
                    przedsiębiorca, otrzymał przesyłkę z Lublina. Myślał, że to
                    pomyłka — nigdy w Lublinie nie prowadził działalności. W
                    rzeczywistości to była firma windykacyjna, która skupiła
                    dług sprzed czterech lat wobec operatora telekomunikacyjnego
                    i pozwała go właśnie w EPU. Pan Marek miał 14 dni — i to
                    wystarczyło, żeby zatrzymać maszynerię. Gdyby zignorował list,
                    ośmiu miesięcy później komornik zajmowałby mu konto firmowe.
                  </p>
                </section>

                {/* SECTION 2 — Kto pozywa */}
                <section id="kto-pozywa" className="mb-12 scroll-mt-32">
                  <h2
                    className="text-3xl md:text-4xl font-bold font-display mb-5"
                    style={{
                      fontFamily: "var(--font-display)",
                      color: "var(--color-text-primary)",
                    }}
                  >
                    Kto może pozwać w EPU
                  </h2>
                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Formalnie — każdy wierzyciel. W praktyce EPU to narzędzie
                    masowego obrotu roszczeniami pieniężnymi, więc przytłaczającą
                    większość pozwów wnoszą profesjonaliści działający
                    przez pełnomocników zawodowych (radców prawnych lub
                    adwokatów). Zgodnie z art. 505(31) KPC <strong>pozew w EPU
                    wnosi się wyłącznie drogą elektroniczną</strong>; pismo
                    wniesione inaczej nie wywołuje skutków prawnych.
                  </p>
                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Najczęstsi powodowie w EPU to:
                  </p>
                  <ul className="space-y-2.5 mb-4">
                    {[
                      {
                        label: "Firmy windykacyjne i fundusze sekurytyzacyjne",
                        desc: "Skupują pakiety długów (cesja — art. 509 KC), po czym masowo pozywają dłużników. W jednym dniu potrafią wnieść tysiące pozwów.",
                      },
                      {
                        label: "Banki i instytucje pożyczkowe",
                        desc: "Niespłacone kredyty konsumenckie, karty kredytowe, limity w rachunku, chwilówki.",
                      },
                      {
                        label: "Operatorzy telekomunikacyjni i dostawcy mediów",
                        desc: "Zaległe abonamenty, kary umowne za zerwanie umów lojalnościowych, faktury za prąd, gaz i wodę.",
                      },
                      {
                        label: "Przedsiębiorcy z obrotu B2B",
                        desc: "Nieopłacone faktury, roszczenia z umów najmu, leasingu, dostawy.",
                      },
                    ].map((item, i) => (
                      <li
                        key={i}
                        className="flex gap-3 p-4 rounded-xl border"
                        style={{
                          background: "var(--color-bg-surface)",
                          borderColor: "var(--color-border-subtle)",
                        }}
                      >
                        <CheckCircle2
                          size={18}
                          className="shrink-0 mt-0.5"
                          style={{ color: "var(--color-brand-primary)" }}
                        />
                        <div>
                          <span
                            className="font-semibold text-sm"
                            style={{ color: "var(--color-text-primary)" }}
                          >
                            {item.label}
                          </span>
                          <span
                            className="text-sm ml-2"
                            style={{ color: "var(--color-text-muted)" }}
                          >
                            — {item.desc}
                          </span>
                        </div>
                      </li>
                    ))}
                  </ul>
                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Model biznesowy firm windykacyjnych opiera się na prostej
                    kalkulacji: opłata sądowa w EPU to zaledwie 1,25% wartości
                    przedmiotu sporu (a nie standardowe 5%). Kierują więc
                    pozwy nawet wtedy, gdy wiedzą, że część roszczeń jest
                    przedawniona — bo liczą, że statystycznie 60–70% pozwanych
                    nie wniesie sprzeciwu. Dla każdego takiego nakazu mają tytuł
                    wykonawczy i skuteczną drogę do komornika.
                  </p>
                  <p
                    className="text-base leading-relaxed"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    <strong>Przykład.</strong> Pani Anna z Krakowa dostała nakaz
                    na 3 800 zł z tytułu umowy kredytu z 2016 r. z bankiem,
                    którego nawet nie pamiętała — bo długi sprzedano już trzy
                    razy: bank → fundusz → drugi fundusz → kolejna firma
                    windykacyjna. Każda kolejna cesja zwiększała dystans między
                    pierwotnym wierzycielem a pozwem, ale dopóki Anna nie
                    zakwestionowała legitymacji czynnej, sąd nie miał powodu sam
                    tego badać.
                  </p>
                </section>

                {/* SECTION 3 — Co dostaje pozwany */}
                <section id="co-dostaje-pozwany" className="mb-12 scroll-mt-32">
                  <h2
                    className="text-3xl md:text-4xl font-bold font-display mb-5"
                    style={{
                      fontFamily: "var(--font-display)",
                      color: "var(--color-text-primary)",
                    }}
                  >
                    Co dostaje pozwany (dłużnik)
                  </h2>
                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Zgodnie z art. 480(2) § 3 w zw. z art. 505(28) § 1 KPC sąd, po weryfikacji pozwu,
                    wydaje nakaz zapłaty i doręcza go pozwanemu wraz z odpisem
                    pozwu. Do pozwanego trafia jedna, niepozorna przesyłka
                    zawierająca:
                  </p>
                  <ul className="space-y-2.5 mb-4">
                    {[
                      {
                        label: "Nakaz zapłaty",
                        desc: "Dokument nakazujący zapłatę określonej kwoty wraz z odsetkami i kosztami w terminie dwóch tygodni od doręczenia.",
                      },
                      {
                        label: "Odpis pozwu",
                        desc: "Wyłącznie treść pozwu — twierdzenia powoda. Bez wyroków, umów, faktur, potwierdzeń wpłat.",
                      },
                      {
                        label: "Pouczenie o sprzeciwie",
                        desc: "Informacja o prawie wniesienia sprzeciwu w ciągu 14 dni oraz o skutkach jego braku.",
                      },
                      {
                        label: "Wzór sprzeciwu",
                        desc: "Formularz urzędowy, na którym można wnieść sprzeciw (nie jest obowiązkowy, ale ułatwia).",
                      },
                    ].map((item, i) => (
                      <li
                        key={i}
                        className="flex gap-3 p-4 rounded-xl border"
                        style={{
                          background: "var(--color-bg-surface)",
                          borderColor: "var(--color-border-subtle)",
                        }}
                      >
                        <CheckCircle2
                          size={18}
                          className="shrink-0 mt-0.5"
                          style={{ color: "var(--color-brand-primary)" }}
                        />
                        <div>
                          <span
                            className="font-semibold text-sm"
                            style={{ color: "var(--color-text-primary)" }}
                          >
                            {item.label}
                          </span>
                          <span
                            className="text-sm ml-2"
                            style={{ color: "var(--color-text-muted)" }}
                          >
                            — {item.desc}
                          </span>
                        </div>
                      </li>
                    ))}
                  </ul>
                  <div
                    className="flex gap-4 p-5 rounded-xl mb-5 border"
                    style={{
                      background: "rgba(174,138,56,0.06)",
                      borderColor: "rgba(174,138,56,0.25)",
                    }}
                  >
                    <AlertTriangle
                      size={22}
                      className="shrink-0 mt-0.5"
                      style={{ color: "var(--color-brand-gold)" }}
                    />
                    <div>
                      <p
                        className="font-semibold text-sm mb-1"
                        style={{ color: "var(--color-text-primary)" }}
                      >
                        Kluczowa cecha EPU: brak załączników
                      </p>
                      <p
                        className="text-sm leading-relaxed"
                        style={{ color: "var(--color-text-secondary)" }}
                      >
                        W EPU powód nie dołącza do pozwu ani umowy, ani faktur,
                        ani wyciągów bankowych — dołącza jedynie <em>spis</em>
                        {" "}załączników. Pozwany dostaje więc tylko same twierdzenia
                        powoda i musi podejmować decyzję o sprzeciwie niemal
                        w ciemno. To jeden z najostrzej krytykowanych elementów
                        EPU — i zarazem główny powód, dla którego ustawodawca
                        zapewnił pozwanemu darmowy, nieuzasadniony sprzeciw.
                      </p>
                    </div>
                  </div>
                  <p
                    className="text-base leading-relaxed"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Termin 14 dni biegnie od <strong>dnia skutecznego doręczenia
                    nakazu</strong>. Nie od dnia nadania przesyłki przez sąd,
                    nie od dnia odebrania — od doręczenia. O tym, kiedy
                    doręczenie jest skuteczne, decyduje art. 139 KPC — i to
                    właśnie tu tkwi największa pułapka całego systemu.
                  </p>
                </section>

                {/* SECTION 4 — Fikcja doręczenia */}
                <section id="fikcja-doreczenia" className="mb-12 scroll-mt-32">
                  <h2
                    className="text-3xl md:text-4xl font-bold font-display mb-5"
                    style={{
                      fontFamily: "var(--font-display)",
                      color: "var(--color-text-primary)",
                    }}
                  >
                    Kluczowy bug EPU — fikcja doręczenia
                  </h2>
                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Zgodnie z art. 139 § 1 KPC, jeżeli doręczający nie zastanie
                    adresata, a pismo zostanie pozostawione w placówce pocztowej
                    oraz o tym dwukrotnie awizuje, pismo uważa się za
                    <strong> doręczone z upływem ostatniego dnia 14-dniowego okresu
                    przechowywania</strong>. Nawet jeśli adresat nigdy nie
                    odebrał listu. To tzw. fikcja doręczenia zastępczego —
                    mechanizm funkcjonujący w całym KPC, ale w EPU szczególnie
                    bolesny.
                  </p>
                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    W praktyce pozwany dowiaduje się o nakazie dopiero od
                    komornika — kilka miesięcy po uprawomocnieniu. Typowe
                    scenariusze:
                  </p>
                  <ul className="space-y-2.5 mb-4">
                    {[
                      "Pozwany przebywał na urlopie przez trzy tygodnie i przesyłka wróciła z adnotacją o dwukrotnym awizowaniu.",
                      "Pozwany zmienił miejsce zamieszkania, ale w ewidencji PESEL figuruje jeszcze stary adres.",
                      "Przesyłkę odebrał dorosły domownik, który jej nie przekazał (doręczenie pośrednie, art. 138 KPC — również skuteczne).",
                      "Firma windykacyjna świadomie podała nieaktualny adres z umowy sprzed lat.",
                    ].map((item, i) => (
                      <li key={i} className="flex items-start gap-2.5">
                        <AlertTriangle
                          size={16}
                          className="shrink-0 mt-0.5"
                          style={{ color: "var(--color-brand-gold)" }}
                        />
                        <span
                          className="text-sm"
                          style={{ color: "var(--color-text-secondary)" }}
                        >
                          {item}
                        </span>
                      </li>
                    ))}
                  </ul>
                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    W EPU fikcja doręczenia jest ograniczona (art. 505(34)
                    KPC): jeśli pozwany mimo powtórzonego zawiadomienia nie
                    odebrał nakazu, nakaz uznaje się za doręczony tylko wtedy,
                    gdy wcześniej nie doręczono mu w sprawie żadnego pisma w
                    zwykły sposób, a adres, pod którym pozostawiono
                    zawiadomienia, jest zgodny z adresem w rejestrze PESEL.
                    Gdy nakazu nie da się doręczyć w kraju, sąd z urzędu uchyla
                    nakaz i umarza postępowanie, chyba że powód usunie
                    przeszkodę w wyznaczonym terminie.
                  </p>
                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Orzecznictwo również stoi po stronie pozwanych. W orzecznictwie podkreśla się, że fikcja doręczenia nie
                    może działać w sytuacji, w której powód powoływał się na
                    adres, o którym wiedział lub przy zachowaniu należytej
                    staranności mógł się dowiedzieć, że jest nieaktualny. To
                    otwiera drogę do podważenia nakazu, jeśli wierzyciel znał
                    prawdziwy adres i świadomie go pominął.
                  </p>
                  <p
                    className="text-base leading-relaxed"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    <strong>Przykład.</strong> Pan Tomasz z Poznania przeprowadził
                    się w 2023 r. i oczywiście nie zgłosił tego firmie
                    pożyczkowej, u której trzy lata wcześniej zamknął sprawę.
                    W 2025 r. fundusz sekurytyzacyjny kupił jego rzekomy dług,
                    pozwał go w EPU na stary adres, listy zostały dwukrotnie
                    awizowane i wróciły. Dwa miesiące później komornik zajął
                    mu pensję. Dopiero na tym etapie Pan Tomasz dowiedział się o
                    całej sprawie — i wniósł powództwo przeciwegzekucyjne oparte
                    m.in. na fakcie, że fundusz miał aktualny adres z rejestru
                    BIK.
                  </p>
                </section>

                {/* CTA mid-article */}
                <div
                  className="my-12 rounded-2xl p-8 border-2"
                  style={{
                    background: "var(--color-bg-hero)",
                    borderColor: "rgba(174,138,56,0.4)",
                  }}
                >
                  <div
                    className="flex items-center gap-3 mb-3"
                    style={{ color: "var(--color-brand-gold)" }}
                  >
                    <Gavel size={18} />
                    <span className="text-xs font-bold uppercase tracking-[0.12em]">
                      Sprzeciw w {MINUT_ANALIZY}
                    </span>
                  </div>
                  <h3
                    className="text-2xl md:text-3xl font-bold font-display mb-3"
                    style={{
                      fontFamily: "var(--font-display)",
                      color: "var(--color-text-light)",
                    }}
                  >
                    Masz nakaz zapłaty z e-Sądu w Lublinie?
                  </h3>
                  <p
                    className="text-base leading-relaxed mb-6"
                    style={{ color: "var(--color-text-light-secondary)" }}
                  >
                    Przygotujemy skuteczny sprzeciw w {MINUT_ANALIZY} — od {NAJTANSZY_PAKIET.price} zł netto.
                    Analiza prawnicza roszczenia (przedawnienie, legitymacja,
                    wady cesji), gotowe pismo do wysyłki listem poleconym do
                    Sądu Rejonowego Lublin-Zachód.
                  </p>
                  <Link
                    href="/zgloszenie?topic=pismo-sad&podtyp=nakaz-zaplaty"
                    className="inline-flex items-center gap-2 px-7 py-3.5 rounded-[var(--radius-button)] font-semibold text-white transition-colors shadow-md text-sm"
                    style={{ background: "var(--color-brand-gold-dark)" }}
                  >
                    Przygotuj sprzeciw teraz
                    <ArrowRight size={16} />
                  </Link>
                </div>

                {/* SECTION 5 — Sprzeciw */}
                <section id="sprzeciw" className="mb-12 scroll-mt-32">
                  <h2
                    className="text-3xl md:text-4xl font-bold font-display mb-5"
                    style={{
                      fontFamily: "var(--font-display)",
                      color: "var(--color-text-primary)",
                    }}
                  >
                    Sprzeciw od nakazu z e-Sądu
                  </h2>
                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Sprzeciw to najważniejszy instrument obronny pozwanego w EPU.
                    Zgodnie z art. 480(2) § 2 pkt 1 KPC (stosowanym w EPU na
                    podstawie art. 505(28) § 1) <strong>termin na wniesienie
                    sprzeciwu to dwa tygodnie od doręczenia nakazu</strong>. To
                    termin ustawowy — jego upływ oznacza prawomocność nakazu
                    i otwiera drogę do egzekucji. Termin uchybiony bez winy
                    pozwanego można przywrócić na wniosek (art. 168 KPC).
                  </p>
                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Sprzeciw od nakazu z EPU ma dwie cechy, które trzeba znać:
                  </p>
                  <ul className="space-y-2.5 mb-5">
                    {[
                      {
                        label: "Jest darmowy",
                        desc: "Sprzeciw od nakazu zapłaty wydanego w elektronicznym postępowaniu upominawczym (EPU) nie podlega opłacie. Opłatę ponosi się za wniesienie pozwu elektronicznego, nie za sprzeciw.",
                      },
                      {
                        label: "Nie wymaga uzasadnienia merytorycznego",
                        desc: "Wystarczy oświadczenie, że zaskarżasz nakaz w całości (lub w części) — bez przytaczania argumentów. Nie musisz powoływać dowodów ani zarzutów.",
                      },
                      {
                        label: "Na papierze albo przez e-Sąd",
                        desc: "Pozwany — odmiennie niż powód — może złożyć sprzeciw w zwykłej formie pisemnej, np. listem poleconym na adres: Sąd Rejonowy Lublin-Zachód w Lublinie, VI Wydział Cywilny, ul. Boczna Lubomelskiej 13, 20-070 Lublin, albo przez system e-Sądu. Kto raz wybierze drogę elektroniczną, dalsze pisma wnosi już tylko nią (art. 505(31) § 2 KPC).",
                      },
                      {
                        label: "Odpis dla strony przeciwnej",
                        desc: "Przy sprzeciwie papierowym dołącz jeden odpis dla powoda.",
                      },
                    ].map((item, i) => (
                      <li
                        key={i}
                        className="flex gap-3 p-4 rounded-xl border"
                        style={{
                          background: "var(--color-bg-surface)",
                          borderColor: "var(--color-border-subtle)",
                        }}
                      >
                        <CheckCircle2
                          size={18}
                          className="shrink-0 mt-0.5"
                          style={{ color: "var(--color-brand-primary)" }}
                        />
                        <div>
                          <span
                            className="font-semibold text-sm"
                            style={{ color: "var(--color-text-primary)" }}
                          >
                            {item.label}
                          </span>
                          <span
                            className="text-sm ml-2"
                            style={{ color: "var(--color-text-muted)" }}
                          >
                            — {item.desc}
                          </span>
                        </div>
                      </li>
                    ))}
                  </ul>
                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Minimalna treść sprzeciwu: oznaczenie sądu (Sąd Rejonowy
                    Lublin-Zachód w Lublinie, VI Wydział Cywilny), sygnatura akt
                    (znajdziesz ją w prawym górnym rogu nakazu, zwykle „Nc-e ...”),
                    dane stron, oświadczenie o zaskarżeniu nakazu w całości,
                    data i własnoręczny podpis.
                  </p>
                  <p
                    className="text-base leading-relaxed"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    <strong>Przykład.</strong> Pani Dorota z Wrocławia, po
                    otrzymaniu nakazu, napisała na kartce formatu A4: „Ja,
                    [dane], pozwana w sprawie o sygn. Nc-e 12345/26, wnoszę
                    sprzeciw od nakazu zapłaty z dnia [data] w całości.” Data,
                    podpis, list polecony do Lublina. To wszystko — nakaz
                    stracił moc, a e-Sąd umorzył postępowanie.
                  </p>
                </section>

                {/* SECTION 6 — Po sprzeciwie */}
                <section id="po-sprzeciwie" className="mb-12 scroll-mt-32">
                  <h2
                    className="text-3xl md:text-4xl font-bold font-display mb-5"
                    style={{
                      fontFamily: "var(--font-display)",
                      color: "var(--color-text-primary)",
                    }}
                  >
                    Co się dzieje po sprzeciwie
                  </h2>
                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Wniesienie sprzeciwu powoduje, że <strong>nakaz zapłaty traci
                    moc w zaskarżonej części</strong> (art. 505 § 2 KPC), a Sąd
                    Lublin-Zachód <strong>umarza postępowanie</strong> w tym
                    zakresie (art. 505(36) KPC). Akta nie są przekazywane innemu
                    sądowi — każda ze stron ponosi własne koszty tego etapu
                    (art. 505(37) § 1 KPC).
                  </p>
                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Jeśli powód chce dalej dochodzić roszczenia, musi wnieść nowy
                    pozew w zwykłym trybie, co do zasady do sądu właściwego dla
                    miejsca zamieszkania pozwanego (art. 27 KPC). Gdy zrobi to
                    w ciągu trzech miesięcy od umorzenia, skutki wniesienia
                    pozwu liczą się od dnia pozwu w EPU (art. 505(37) § 2 KPC).
                    Dla powoda to seria istotnych obowiązków:
                  </p>
                  <ul className="space-y-2.5 mb-5">
                    {[
                      {
                        label: "Pełna opłata sądowa",
                        desc: "Nowy pozew w zwykłym trybie podlega pełnej opłacie, a nie jej czwartej części jak w EPU — to często odstręcza powoda.",
                      },
                      {
                        label: "Dowody od początku",
                        desc: "Do nowego pozwu powód musi dołączyć umowę, faktury, dowody nadania wezwań, wyciągi z ksiąg rachunkowych — pełne postępowanie dowodowe.",
                      },
                      {
                        label: "Brak nowego pozwu",
                        desc: "Jeśli powód nie wniesie nowego pozwu, sprawa kończy się na umorzeniu w e-Sądzie. To częsty finał spraw windykacyjnych, gdy pozwany wniesie sprzeciw.",
                      },
                      {
                        label: "Rachunek opłacalności",
                        desc: "Wielu windykatorów rezygnuje z nowego pozwu, gdy widzą, że pozwany się broni. Opłaca im się skupić na dłużnikach, którzy sprzeciwu nie wnoszą.",
                      },
                    ].map((item, i) => (
                      <li
                        key={i}
                        className="flex gap-3 p-4 rounded-xl border"
                        style={{
                          background: "var(--color-bg-surface)",
                          borderColor: "var(--color-border-subtle)",
                        }}
                      >
                        <CheckCircle2
                          size={18}
                          className="shrink-0 mt-0.5"
                          style={{ color: "var(--color-brand-primary)" }}
                        />
                        <div>
                          <span
                            className="font-semibold text-sm"
                            style={{ color: "var(--color-text-primary)" }}
                          >
                            {item.label}
                          </span>
                          <span
                            className="text-sm ml-2"
                            style={{ color: "var(--color-text-muted)" }}
                          >
                            — {item.desc}
                          </span>
                        </div>
                      </li>
                    ))}
                  </ul>
                  <p
                    className="text-base leading-relaxed"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Statystycznie sprzeciw od e-nakazu kończy sprawę na korzyść
                    pozwanego w znacznej części przypadków — szczególnie przy
                    starszych, wielokrotnie cedowanych wierzytelnościach.
                    Windykator często nie ma kompletu dokumentacji cesji albo
                    roszczenie jest już przedawnione.
                  </p>
                </section>

                {/* SECTION 7 — Częste scenariusze */}
                <section
                  id="czeste-scenariusze"
                  className="mb-12 scroll-mt-32"
                >
                  <h2
                    className="text-3xl md:text-4xl font-bold font-display mb-5"
                    style={{
                      fontFamily: "var(--font-display)",
                      color: "var(--color-text-primary)",
                    }}
                  >
                    Częste scenariusze w EPU
                  </h2>
                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Większość pozwów w EPU wpisuje się w kilka powtarzalnych
                    schematów. Rozpoznanie ich pomaga ocenić własną sytuację i
                    wybrać linię obrony.
                  </p>
                  <p
                    className="text-base leading-relaxed mb-3"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    <strong>Scenariusz 1 — Skupiony, stary dług.</strong>{" "}
                    Firma windykacyjna nabyła wierzytelność od pierwotnego
                    wierzyciela (np. bank, operator komórkowy) kilka lat temu.
                    Dłużnik często nawet nie pamięta umowy, bo od zapłaty
                    ostatniej faktury minęło 4–5 lat. Zgodnie z art. 118 KC
                    termin przedawnienia wynosi <strong>3 lata w przypadku
                    roszczeń związanych z prowadzeniem działalności gospodarczej</strong>
                    {" "}— a taki charakter mają praktycznie wszystkie roszczenia
                    wierzycieli instytucjonalnych. W praktyce oznacza to, że
                    duża część pozwów dotyczy roszczeń przedawnionych.
                  </p>
                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Od 9 lipca 2018 r. sąd z urzędu bada przedawnienie w
                    sprawach przeciwko konsumentom (art. 117 § 2(1) KC) — ale w
                    EPU sąd nie ma dostępu do dokumentów, z których wynikałaby
                    data wymagalności. Dopiero w postępowaniu z nowego pozwu,
                    po sprzeciwie i umorzeniu EPU, zarzut przedawnienia zaczyna
                    działać w pełnej sile.
                  </p>
                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    <strong>Scenariusz 2 — Wielokrotna cesja.</strong>{" "}
                    Dług przeszedł przez trzy lub cztery fundusze. W aktach
                    sprawy powinien być cały łańcuch umów cesji (art. 509 KC) —
                    każda poprawna, z dokumentacją, cenami i zawiadomieniem
                    dłużnika (art. 512 KC). W praktyce windykatorzy często mają
                    jedynie fragmenty tego łańcucha, a załączniki do pozwu —
                    jeżeli w ogóle zostaną przedstawione po sprzeciwie — są
                    niekompletne.
                  </p>
                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    <strong>Scenariusz 3 — Umowa, o której pozwany nie wie.</strong>
                    {" "}Nakaz opiewa na umowę sprzed 5–7 lat, której pozwany nie
                    pamięta, bo np. była to chwilówka spłacona z opóźnieniem,
                    abonament telefoniczny zakończony reklamacją, albo kredyt
                    w drugim banku, który już dawno został rozliczony. Dopiero
                    po sprzeciwie pozwany dostaje dokumenty i może ocenić, czy
                    rzeczywiście jest coś do zapłaty.
                  </p>
                  <p
                    className="text-base leading-relaxed"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    <strong>Scenariusz 4 — Błąd w osobie pozwanego.</strong>{" "}
                    Rzadki, ale się zdarza. Zgodność imienia, nazwiska i PESEL-u
                    powinna zawsze być weryfikowana — zdarzały się pozwy
                    skierowane do osób o takim samym imieniu i nazwisku, co
                    prawdziwy dłużnik.
                  </p>
                </section>

                {/* SECTION 8 — Krok po kroku */}
                <section id="krok-po-kroku" className="mb-12 scroll-mt-32">
                  <h2
                    className="text-3xl md:text-4xl font-bold font-display mb-6"
                    style={{
                      fontFamily: "var(--font-display)",
                      color: "var(--color-text-primary)",
                    }}
                  >
                    Jak działać krok po kroku, gdy przychodzi nakaz z e-Sądu
                  </h2>
                  <div className="space-y-5">
                    {[
                      {
                        num: "01",
                        title: "Sprawdź datę doręczenia",
                        desc: "Nie datę wystawienia nakazu i nie datę nadania — datę odbioru albo ostatniego awizowania. To pozycja kluczowa, bo od niej biegnie 14 dni. Sprawdź kopertę, pokwitowanie pocztowe lub elektroniczne śledzenie przesyłki na stronie Poczty Polskiej.",
                      },
                      {
                        num: "02",
                        title: "Policz 14 dni — z ostatnim dniem włącznie",
                        desc: "Termin liczy się od dnia następującego po doręczeniu (art. 111 § 2 KC). Jeżeli ostatni dzień przypada na sobotę, niedzielę lub święto ustawowe — termin upływa następnego dnia roboczego (art. 115 KC). Zapisz termin w kalendarzu i planuj z dwu-trzydniowym zapasem.",
                      },
                      {
                        num: "03",
                        title: "Napisz sprzeciw do Sądu Rejonowego",
                        desc: "Użyj formularza urzędowego albo napisz sprzeciw odręcznie / na komputerze. Minimum: sygnatura akt, dane stron, oświadczenie o zaskarżeniu nakazu w całości, data, podpis. Jeden egzemplarz + jeden odpis dla powoda.",
                      },
                      {
                        num: "04",
                        title: "Wyślij listem poleconym za potwierdzeniem",
                        desc: "Adres: Sąd Rejonowy Lublin-Zachód w Lublinie, VI Wydział Cywilny, ul. Boczna Lubomelskiej 13, 20-070 Lublin. Datą wniesienia jest data nadania tylko w placówce operatora wyznaczonego, czyli Poczty Polskiej (art. 165 § 2 KPC) — list nadany u innego przewoźnika liczy się dopiero z dniem dotarcia do sądu. Możesz też złożyć sprzeciw osobiście w biurze podawczym tego sądu albo przez system e-Sądu.",
                      },
                      {
                        num: "05",
                        title: "Zachowaj dowód nadania",
                        desc: "Zachowaj potwierdzenie nadania z pieczątką i kodem nadawczym — to jedyny pewny dowód, że sprzeciw został wniesiony w terminie. Trzymaj przez co najmniej 3 lata, najlepiej do zakończenia całej sprawy.",
                      },
                      {
                        num: "06",
                        title: "Zbieraj dowody i dokumentację",
                        desc: "Teraz masz czas, żeby poszukać: umów z pierwotnym wierzycielem, dowodów wpłat, korespondencji reklamacyjnej, zaświadczeń o spłacie, ewentualnych ugód. Jeśli powód wniesie nowy pozew w zwykłym trybie, będziesz potrzebował tego do pełnej obrony merytorycznej.",
                      },
                      {
                        num: "07",
                        title: "Przygotuj się na postępowanie w sądzie",
                        desc: "Jeśli powód wniesie nowy pozew, sąd doręczy Ci go i wezwie do złożenia odpowiedzi na pozew, w której sformułujesz zarzuty: przedawnienie, brak legitymacji, wady cesji, brak dowodów. Rozważ pomoc prawnika — na tym etapie stawka jest wysoka.",
                      },
                    ].map((step) => (
                      <div
                        key={step.num}
                        className="flex gap-5 p-5 rounded-xl border"
                        style={{
                          background: "var(--color-bg-surface)",
                          borderColor: "var(--color-border-subtle)",
                        }}
                      >
                        <div
                          className="w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold shrink-0"
                          style={{
                            background: "var(--color-brand-50)",
                            color: "var(--color-brand-primary)",
                          }}
                        >
                          {step.num}
                        </div>
                        <div>
                          <p
                            className="font-semibold text-base mb-1"
                            style={{ color: "var(--color-text-primary)" }}
                          >
                            {step.title}
                          </p>
                          <p
                            className="text-sm leading-relaxed"
                            style={{ color: "var(--color-text-secondary)" }}
                          >
                            {step.desc}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>

                {/* SECTION 9 — Zarzuty merytoryczne */}
                <section
                  id="zarzuty-merytoryczne"
                  className="mb-12 scroll-mt-32"
                >
                  <h2
                    className="text-3xl md:text-4xl font-bold font-display mb-5"
                    style={{
                      fontFamily: "var(--font-display)",
                      color: "var(--color-text-primary)",
                    }}
                  >
                    Zarzuty merytoryczne w kolejnym postępowaniu
                  </h2>
                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Sprzeciw pozbawia nakaz mocy, ale nie przesądza sporu. Jeśli
                    powód wniesie nowy pozew w zwykłym trybie, musisz w nim
                    sformułować konkretne zarzuty. Oto cztery najczęściej skuteczne:
                  </p>
                  <ul className="space-y-2.5 mb-5">
                    {[
                      {
                        label: "Przedawnienie — art. 117 i 118 KC",
                        desc: "3 lata dla roszczeń z działalności gospodarczej, 6 lat dla roszczeń konsumenckich pomiędzy osobami fizycznymi (od 9 lipca 2018 r.). Sąd bada z urzędu przy konsumencie; przedsiębiorca musi zgłosić zarzut sam. Przerywa go m.in. uznanie długu, wezwanie do próby ugodowej.",
                      },
                      {
                        label: "Brak legitymacji czynnej",
                        desc: "Powód musi wykazać pełny, nieprzerwany łańcuch cesji (art. 509 KC). Braki w dokumentacji — np. brak umowy ramowej, brak zapłaty ceny, brak załącznika z pozycją Twojej wierzytelności — prowadzą do oddalenia powództwa.",
                      },
                      {
                        label: "Brak zawiadomienia o cesji — art. 512 KC",
                        desc: "Do czasu zawiadomienia spełnienie świadczenia do rąk poprzedniego wierzyciela zwalnia dłużnika. Jeśli wpłata trafiła do poprzedniego wierzyciela, nie wiedząc o cesji — to skuteczna zapłata.",
                      },
                      {
                        label: "Brak dowodów wysokości roszczenia",
                        desc: "Powód musi udowodnić istnienie i wysokość długu — wyciąg z ksiąg banku nie ma w postępowaniu cywilnym mocy dokumentu urzędowego (art. 95 ust. 1a Prawa bankowego). Potrzebna jest umowa, harmonogram spłat, dowody nadania wypowiedzenia, wyliczenie odsetek.",
                      },
                      {
                        label: "Wady formalne umowy źródłowej",
                        desc: "Klauzule abuzywne w umowach konsumenckich, brak formy pisemnej tam, gdzie była wymagana, niedoręczenie wzorca umownego (art. 384 KC), nieważność weksla in blanco wypełnionego niezgodnie z porozumieniem.",
                      },
                    ].map((item, i) => (
                      <li
                        key={i}
                        className="flex gap-3 p-4 rounded-xl border"
                        style={{
                          background: "var(--color-bg-surface)",
                          borderColor: "var(--color-border-subtle)",
                        }}
                      >
                        <CheckCircle2
                          size={18}
                          className="shrink-0 mt-0.5"
                          style={{ color: "var(--color-brand-primary)" }}
                        />
                        <div>
                          <span
                            className="font-semibold text-sm"
                            style={{ color: "var(--color-text-primary)" }}
                          >
                            {item.label}
                          </span>
                          <span
                            className="text-sm ml-2"
                            style={{ color: "var(--color-text-muted)" }}
                          >
                            — {item.desc}
                          </span>
                        </div>
                      </li>
                    ))}
                  </ul>
                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    <strong>Kolejność postępowania</strong> zwykle wygląda tak:
                    odpowiedź na pozew z podniesieniem zarzutów → rozprawa z
                    przesłuchaniem stron → ewentualne świadkowie → wyrok. Jeśli
                    powód nie stawi się na rozprawę bez usprawiedliwienia i nie
                    żądał rozpoznania sprawy pod jego nieobecność — sąd może
                    wydać wyrok zaoczny oddalający powództwo.
                  </p>
                  <p
                    className="text-base leading-relaxed"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    <strong>Przykład.</strong> Pani Agata z Gdyni dostała nakaz
                    na 2 400 zł za niezapłaconą fakturę telekomunikacyjną z
                    2019 r. Po sprzeciwie, w odpowiedzi na pozew podniosła trzy
                    zarzuty: przedawnienie (minęło 5 lat), brak dowodu cesji
                    (windykator dostarczył tylko jedną umowę z trzech) oraz
                    brak doręczenia wypowiedzenia umowy. Powództwo oddalono,
                    koszty 1 800 zł zasądzono od windykatora.
                  </p>
                </section>

                {/* SECTION 10 — Po terminie */}
                <section id="po-terminie" className="scroll-mt-32 mb-12">
                  <h2
                    className="text-3xl md:text-4xl font-bold font-display mb-5"
                    style={{
                      fontFamily: "var(--font-display)",
                      color: "var(--color-text-primary)",
                    }}
                  >
                    Co gdy minął termin 14 dni
                  </h2>
                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Termin na sprzeciw można przywrócić, jeśli uchybienie nastąpiło
                    bez Twojej winy (art. 168 KPC). Są też inne instytucje, które
                    pozwalają jeszcze odwrócić sytuację, zwłaszcza gdy nakaz był
                    doręczony w warunkach fikcji doręczenia.
                  </p>
                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    <strong>Wniosek o przywrócenie terminu — art. 168 KPC.</strong>
                    {" "}Składasz w terminie <strong>7 dni od ustania
                    przeszkody</strong>, która uniemożliwiła dotrzymanie terminu
                    na sprzeciw. Wymagane jest uprawdopodobnienie, że uchybienie
                    terminowi nastąpiło <em>bez Twojej winy</em>. Typowe
                    przyczyny uznawane w orzecznictwie:
                  </p>
                  <ul className="space-y-2.5 mb-5">
                    {[
                      "Hospitalizacja lub ciężka choroba w okresie doręczenia (zaświadczenie lekarskie, karta informacyjna).",
                      "Nieobecność w kraju udokumentowana biletem lotniczym, rezerwacją hotelu, pieczątką w paszporcie.",
                      "Awizowanie przesyłki pod nieaktualnym adresem, pod którym pozwany już nie zamieszkiwał.",
                      "Przesyłka odebrana przez osobę trzecią, która nie przekazała jej adresatowi (trudniejsze do wykazania).",
                    ].map((item, i) => (
                      <li key={i} className="flex items-start gap-2.5">
                        <CheckCircle2
                          size={16}
                          className="shrink-0 mt-0.5"
                          style={{ color: "var(--color-brand-primary)" }}
                        />
                        <span
                          className="text-sm"
                          style={{ color: "var(--color-text-secondary)" }}
                        >
                          {item}
                        </span>
                      </li>
                    ))}
                  </ul>
                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Wniosek o przywrócenie terminu składasz <strong>razem ze
                    sprzeciwem</strong>. Jeśli sąd przywróci termin, sprzeciw jest
                    rozpoznawany jak wniesiony w terminie i nakaz traci moc.
                    Po upływie roku od uchybienia terminu jego przywrócenie jest
                    dopuszczalne już tylko w wypadkach wyjątkowych (art. 169
                    § 4 KPC).
                  </p>
                  <div
                    className="flex gap-4 p-5 rounded-xl mb-5 border"
                    style={{
                      background: "rgba(174,138,56,0.06)",
                      borderColor: "rgba(174,138,56,0.25)",
                    }}
                  >
                    <AlertTriangle
                      size={22}
                      className="shrink-0 mt-0.5"
                      style={{ color: "var(--color-brand-gold)" }}
                    />
                    <div>
                      <p
                        className="font-semibold text-sm mb-1"
                        style={{ color: "var(--color-text-primary)" }}
                      >
                        Powództwo przeciwegzekucyjne — art. 840 KPC
                      </p>
                      <p
                        className="text-sm leading-relaxed"
                        style={{ color: "var(--color-text-secondary)" }}
                      >
                        Jeśli nakaz się uprawomocnił i komornik już prowadzi
                        egzekucję, pozostaje powództwo o pozbawienie tytułu
                        wykonawczego wykonalności. Podnosi się w nim zdarzenia
                        powodujące wygaśnięcie zobowiązania (zapłata, potrącenie,
                        umorzenie) lub brak powstania obowiązku. Podstawą może
                        być także skarga o wznowienie postępowania, jeżeli
                        wskutek naruszenia przepisów (np. o doręczeniach) byłeś
                        pozbawiony możności działania (art. 401 pkt 2 i art.
                        505(39) KPC; termin trzech miesięcy od dnia, w którym
                        dowiedziałeś się o wyroku — art. 407 § 1 KPC).
                      </p>
                    </div>
                  </div>
                  <p
                    className="text-base leading-relaxed"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Powództwo przeciwegzekucyjne wnosi się do sądu rzeczowo
                    właściwego, w którego okręgu prowadzi się egzekucję. Uwaga: samo wniesienie
                    powództwa nie wstrzymuje egzekucji — trzeba wnieść
                    osobny wniosek o zabezpieczenie (art. 755 KPC w zw. z
                    art. 730(1) KPC). W pilnych przypadkach (zajęcie
                    wynagrodzenia, blokada rachunku) działaj natychmiast — tu
                    liczy się każda godzina.
                  </p>
                </section>

                {/* FINAL CTA */}
                <section
                  id="jak-pomozemy"
                  className="scroll-mt-32 rounded-2xl p-8 border-2"
                  style={{
                    background: "var(--color-bg-surface)",
                    borderColor: "var(--color-brand-gold)",
                  }}
                >
                  <div
                    className="flex items-center gap-3 mb-2"
                    style={{ color: "var(--color-brand-gold-ink)" }}
                  >
                    <Landmark size={18} />
                    <span className="text-xs font-bold uppercase tracking-[0.12em]">
                      Platforma
                    </span>
                  </div>
                  <h2
                    className="text-2xl md:text-3xl font-bold font-display mb-4"
                    style={{
                      fontFamily: "var(--font-display)",
                      color: "var(--color-text-primary)",
                    }}
                  >
                    Jak e-kancelaria.app może pomóc?
                  </h2>
                  <p
                    className="text-base leading-relaxed mb-6"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Nakaz z e-Sądu to wyścig z czasem — 14 dni, a stawką jest
                    często kilka tysięcy złotych plus koszty egzekucji. Platforma
                    przeprowadzi Cię przez pytania (co przyszło, kiedy, od kogo),
                    zweryfikuje ryzyko przedawnienia i wad cesji, a następnie
                    przygotuje kompletny sprzeciw gotowy do wysyłki listem
                    poleconym.
                  </p>

                  <ul className="space-y-2.5 mb-7">
                    {[
                      "Analiza nakazu i pozwu (roszczenie, powód, daty, sygnatura)",
                      "Weryfikacja przedawnienia wg art. 117-118 KC",
                      "Sprawdzenie wad cesji i legitymacji czynnej",
                      "Gotowy sprzeciw do Sądu Rejonowego Lublin-Zachód",
                      "Instrukcja wysyłki i dalszych kroków w sądzie właściwym",
                    ].map((item, i) => (
                      <li key={i} className="flex items-start gap-2.5">
                        <CheckCircle2
                          size={16}
                          className="shrink-0 mt-0.5"
                          style={{ color: "var(--color-brand-primary)" }}
                        />
                        <span
                          className="text-sm"
                          style={{ color: "var(--color-text-secondary)" }}
                        >
                          {item}
                        </span>
                      </li>
                    ))}
                  </ul>

                  <Link
                    href="/zgloszenie?topic=pismo-sad&podtyp=nakaz-zaplaty"
                    className="inline-flex items-center gap-2 px-7 py-3.5 rounded-[var(--radius-button)] font-semibold text-white transition-colors shadow-md text-sm"
                    style={{ background: "var(--color-brand-primary)" }}
                  >
                    Przygotuj sprzeciw online
                    <ArrowRight size={16} />
                  </Link>
                  <p
                    className="text-xs mt-3"
                    style={{ color: "var(--color-text-muted)" }}
                  >
                    Sprzeciw od {NAJTANSZY_PAKIET.price} zł netto · Analiza prawnicza + gotowe pismo · Płatność po wycenie
                  </p>
                </section>

                <AnimacjaMarki animacja={animacje.gotowePismo} />
              </article>

              {/* ── SIDEBAR ──────────────────────────── */}
              <aside className="lg:w-72 shrink-0">
                <div className="sticky top-32 space-y-6">

                  {/* CTA Card */}
                  <div
                    className="rounded-2xl p-6 border-2"
                    style={{
                      background: "var(--color-bg-hero)",
                      borderColor: "rgba(174,138,56,0.3)",
                    }}
                  >
                    <div
                      className="flex items-center gap-2 mb-3"
                      style={{ color: "var(--color-brand-gold)" }}
                    >
                      <div
                        className="w-5 h-px"
                        style={{ background: "var(--color-brand-gold)" }}
                      />
                      <span className="text-xs font-bold uppercase tracking-[0.12em]">
                        14 dni na sprzeciw
                      </span>
                    </div>
                    <h3
                      className="text-xl font-bold mb-3 leading-snug"
                      style={{
                        fontFamily: "var(--font-display)",
                        color: "var(--color-text-light)",
                      }}
                    >
                      Nie czekaj — sprzeciw w {MIN_ANALIZY}
                    </h3>
                    <p
                      className="text-sm leading-relaxed mb-5"
                      style={{ color: "var(--color-text-light-secondary)" }}
                    >
                      Prześlij skan nakazu. Analiza + gotowe pismo do Sądu
                      Lublin-Zachód — od {NAJTANSZY_PAKIET.price} zł netto.
                    </p>
                    <Link
                      href="/zgloszenie?topic=pismo-sad&podtyp=nakaz-zaplaty"
                      className="flex items-center justify-center gap-2 w-full px-5 py-3 rounded-[var(--radius-button)] font-semibold text-white text-sm transition-all hover:scale-[1.02]"
                      style={{ background: "var(--color-brand-gold-dark)" }}
                    >
                      Przygotuj sprzeciw
                      <ArrowRight size={15} />
                    </Link>
                    <div
                      className="mt-4 pt-4 border-t"
                      style={{ borderColor: "rgba(255,255,255,0.06)" }}
                    >
                      <ul className="space-y-1.5">
                        {[
                          "Bez rejestracji",
                          "Gotowe do wysłania",
                          "Analiza przedawnienia",
                        ].map((item, i) => (
                          <li
                            key={i}
                            className="flex items-center gap-2 text-xs"
                            style={{ color: "var(--color-text-light-muted)" }}
                          >
                            <CheckCircle2
                              size={13}
                              style={{ color: "var(--color-brand-primary)" }}
                            />
                            {item}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* TOC */}
                  <nav
                    className="rounded-2xl p-6 border"
                    style={{
                      background: "var(--color-bg-surface)",
                      borderColor: "var(--color-border-subtle)",
                    }}
                    aria-label="Spis treści"
                  >
                    <p
                      className="text-xs font-bold uppercase tracking-[0.12em] mb-4"
                      style={{ color: "var(--color-brand-gold-ink)" }}
                    >
                      Spis treści
                    </p>
                    <ol className="space-y-2">
                      {TOC_ITEMS.map((item, i) => (
                        <li key={item.id}>
                          <a
                            href={`#${item.id}`}
                            className="flex items-start gap-2.5 text-sm transition-colors group"
                            style={{ color: "var(--color-text-secondary)" }}
                          >
                            <span
                              className="shrink-0 w-5 h-5 rounded-full text-xs flex items-center justify-center font-semibold mt-0.5"
                              style={{
                                background: "var(--color-brand-50)",
                                color: "var(--color-brand-primary)",
                              }}
                            >
                              {i + 1}
                            </span>
                            <span className="group-hover:text-[var(--color-brand-primary)] transition-colors leading-snug">
                              {item.label}
                            </span>
                          </a>
                        </li>
                      ))}
                    </ol>
                  </nav>

                </div>
              </aside>

            </div>
          </div>
        </div>

        {/* ── RELATED ARTICLES ───────────────────────────────── */}
        <section
          className="py-16"
          style={{ background: "var(--color-bg-surface)" }}
        >
          <div className="mx-auto max-w-[var(--container-wide)] px-6">
            <div className="flex items-center gap-3 mb-8">
              <div
                className="w-8 h-px"
                style={{ background: "var(--color-brand-gold)" }}
              />
              <h2
                className="text-2xl md:text-3xl font-bold font-display"
                style={{
                  fontFamily: "var(--font-display)",
                  color: "var(--color-text-primary)",
                }}
              >
                Powiązane porady
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {relatedArticles.map((article) => (
                <Link
                  key={article.slug}
                  href={`/porady/${article.slug}`}
                  className="group flex flex-col gap-4 p-6 rounded-2xl border transition-all duration-200 hover:shadow-lg hover:-translate-y-0.5"
                  style={{
                    background: "var(--color-bg-page)",
                    borderColor: "var(--color-border-subtle)",
                  }}
                >
                  <div
                    className="w-11 h-11 rounded-xl flex items-center justify-center"
                    style={{ background: "var(--color-brand-50)" }}
                  >
                    <article.Icon
                      size={20}
                      style={{ color: "var(--color-brand-primary)" }}
                    />
                  </div>

                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <span
                        className="text-xs font-semibold px-2.5 py-0.5 rounded-full"
                        style={{
                          background: "var(--color-brand-50)",
                          color: "var(--color-brand-primary)",
                        }}
                      >
                        {article.category}
                      </span>
                      <span
                        className="flex items-center gap-1 text-xs"
                        style={{ color: "var(--color-text-muted)" }}
                      >
                        <Clock size={11} />
                        {article.readTime}
                      </span>
                    </div>
                    <h3
                      className="font-bold leading-snug group-hover:text-[var(--color-brand-primary)] transition-colors"
                      style={{
                        fontFamily: "var(--font-display)",
                        color: "var(--color-text-primary)",
                      }}
                    >
                      {article.title}
                    </h3>
                  </div>

                  <span
                    className="mt-auto inline-flex items-center gap-1.5 text-xs font-semibold transition-all group-hover:gap-2.5"
                    style={{ color: "var(--color-brand-primary)" }}
                  >
                    Czytaj więcej
                    <ArrowRight size={13} />
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>

        <PomocPrawnaWMiescie kategoria="nakaz-zaplaty" />
        <SekcjaFaq pytania={faqSchema.mainEntity} />
      </main>
      <ZastrzezeniePrawne />
      <PrzepisyPoradnika slug="e-sad-elektroniczny-nakaz-zaplaty" />
      <Footer />
    </>
  );
}
