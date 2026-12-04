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
  Landmark,
  Scale,
  Shield,
  FileText,
  ChevronRight,
} from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import PrzepisyPoradnika from "@/components/seo/PrzepisyPoradnika";
import ZastrzezeniePrawne from "@/components/ZastrzezeniePrawne";
import { breadcrumbSchema, ORGANIZACJA_ID } from "@/lib/schema";
import SekcjaFaq from "@/components/seo/SekcjaFaq";
import FilmPoradnika from "@/components/media/FilmPoradnika";
import { filmyPoradnikow } from "@/data/media";

/* ─── METADATA ───────────────────────────────────────────────── */

export const metadata: Metadata = {
  title: { absolute: tytulZMarka("Upadłość konsumencka — przesłanki i przebieg") },
  description:
    "Upadłość konsumencka krok po kroku: przesłanki, wniosek (opłata sądowa 30 zł), rola syndyka, plan spłaty do 3 lat, długi niepodlegające umorzeniu. Przewodnik.",
  keywords: [
    "upadłość konsumencka",
    "bankructwo osoby fizycznej",
    "oddłużenie",
    "wniosek o upadłość",
    "plan spłaty wierzycieli",
    "syndyk masy upadłości",
    "art. 491¹ Prawa upadłościowego",
    "Krajowy Rejestr Zadłużonych",
  ],
  alternates: {
    canonical: "https://e-kancelaria.app/porady/upadlosc-konsumencka",
  },
  openGraph: {
    title: "Upadłość konsumencka",
    description:
      "Przewodnik praktyka: przesłanki upadłości, wniosek, syndyk, plan spłaty, długi nieumarzane. Wszystko zgodnie z Prawem upadłościowym.",
    url: "https://e-kancelaria.app/porady/upadlosc-konsumencka",
    siteName: "e-kancelaria.app — Kancelaria pomocy prawnej online",
    locale: "pl_PL",
    type: "article",
    images: [
      {
        url: "https://e-kancelaria.app/og-image.png",
        width: 1200,
        height: 630,
        alt: "Upadłość konsumencka — przewodnik",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Upadłość konsumencka — przewodnik praktyka",
    description:
      "Opłata sądowa 30 zł, syndyk, plan spłaty, oddłużenie. Cała procedura krok po kroku.",
    images: ["https://e-kancelaria.app/og-image.png"],
  },
};

/* ─── JSON-LD SCHEMA ────────────────────────────────────────────── */

const articleSchema = {
  "@context": "https://schema.org",
  "@type": "Article",
  headline:
    "Upadłość konsumencka — jak ogłosić bankructwo i wyjść z długów",
  description:
    "Praktyczny przewodnik po upadłości konsumenckiej: przesłanki niewypłacalności, wniosek, postępowanie, plan spłaty, długi niepodlegające umorzeniu.",
  datePublished: "2026-04-21T00:00:00+02:00",
  dateModified: dataStrony("/porady/upadlosc-konsumencka"),
  author: {
    "@type": "Organization",
    name: "Zespół e-kancelaria.app",
    url: "https://e-kancelaria.app",
  },
  publisher: { "@id": ORGANIZACJA_ID },
  mainEntityOfPage: {
    "@type": "WebPage",
    "@id": "https://e-kancelaria.app/porady/upadlosc-konsumencka",
  },
  image: "https://e-kancelaria.app/og-image.png",
  keywords:
    "upadłość konsumencka, bankructwo, oddłużenie, syndyk, plan spłaty, Prawo upadłościowe, art. 491¹ PrUp",
  articleSection: "Prawo cywilne",
  inLanguage: "pl",
};

const breadcrumbs = breadcrumbSchema([
  { name: "Start", url: "/" },
  { name: "Porady prawne", url: "/porady" },
  { name: "Upadłość konsumencka", url: "/porady/upadlosc-konsumencka" },
]);

const faqSchema = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: [
    {
      "@type": "Question",
      name: "Ile kosztuje wniosek o upadłość konsumencką?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Opłata sądowa od wniosku o ogłoszenie upadłości osoby fizycznej nieprowadzącej działalności gospodarczej to opłata podstawowa w wysokości 30 zł (art. 76a pkt 1 w zw. z art. 14 ust. 3 ustawy o kosztach sądowych w sprawach cywilnych). Koszty postępowania, w tym wynagrodzenie syndyka, są co do zasady pokrywane z masy upadłości albo - gdy tej brak - tymczasowo przez Skarb Państwa (art. 491(7) ust. 1 Prawa upadłościowego). Wynagrodzenie syndyka ustala sąd w granicach określonych w art. 491(9) Prawa upadłościowego. Wynagrodzenie profesjonalnego pełnomocnika jest ustalane indywidualnie.",
      },
    },
    {
      "@type": "Question",
      name: "Czy każdy dłużnik może uzyskać oddłużenie w upadłości konsumenckiej?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Doprowadzenie do własnej niewypłacalności umyślnie lub wskutek rażącego niedbalstwa nie wyklucza oddłużenia, ale ma wpływ na plan spłaty: w takim przypadku nie może on być ustalony na okres krótszy niż 36 miesięcy ani dłuższy niż 84 miesiące (art. 491(15) ust. 1a Prawa upadłościowego), zamiast standardowego okresu nieprzekraczającego 36 miesięcy. Sąd odmawia ustalenia planu spłaty albo umorzenia zobowiązań m.in. wtedy, gdy dłużnik doprowadził do niewypłacalności w sposób celowy albo gdy w ciągu 10 lat przed wnioskiem prowadzono wobec niego postępowanie upadłościowe, w którym umorzono całość lub część zobowiązań - chyba że przemawiają za tym względy słuszności lub względy humanitarne (art. 491(14a) ust. 1).",
      },
    },
    {
      "@type": "Question",
      name: "Jakie długi nie zostaną umorzone w upadłości konsumenckiej?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Zgodnie z art. 491(21) ust. 2 Prawa upadłościowego umorzeniu nie podlegają: zobowiązania o charakterze alimentacyjnym, zobowiązania wynikające z rent z tytułu odszkodowania za wywołanie choroby, niezdolności do pracy, kalectwa lub śmierci, zobowiązania do zapłaty orzeczonych przez sąd kar grzywny, obowiązek naprawienia szkody oraz zadośćuczynienia za doznaną krzywdę, zobowiązania do zapłaty nawiązki lub świadczenia pieniężnego orzeczonych przez sąd jako środek karny lub środek związany z poddaniem sprawcy próbie, zobowiązania do naprawienia szkody wynikającej z przestępstwa lub wykroczenia stwierdzonego prawomocnym orzeczeniem, a także zobowiązania, których upadły umyślnie nie ujawnił, jeżeli wierzyciel nie brał udziału w postępowaniu.",
      },
    },
  ],
};

/* ─── RELATED ARTICLES ────────────────────────────────────────────── */

const relatedArticles = [
  {
    slug: "windykacja-jak-sie-bronic",
    title: "Windykacja",
    category: "Prawo cywilne",
    readTime: "8 min",
    Icon: Shield,
  },
  {
    slug: "egzekucja-komornicza-w-pigulce",
    title: "Egzekucja komornicza w pigułce",
    category: "Postępowanie egzekucyjne",
    readTime: "9 min",
    Icon: Scale,
  },
  {
    slug: "sprzeciw-od-nakazu-zaplaty",
    title: "Jak napisać sprzeciw od nakazu zapłaty",
    category: "Nakaz zapłaty",
    readTime: "8 min",
    Icon: FileText,
  },
];

/* ─── TOC DATA ─────────────────────────────────────────────────── */

const TOC_ITEMS = [
  { id: "co-to-jest", label: "Co to jest upadłość konsumencka?" },
  { id: "kto-moze", label: "Kto może ogłosić upadłość?" },
  { id: "wniosek", label: "Wniosek o ogłoszenie upadłości" },
  { id: "procedura", label: "Procedura po ogłoszeniu upadłości" },
  { id: "plan-splaty", label: "Plan spłaty wierzycieli" },
  { id: "bez-planu", label: "Oddłużenie bez planu spłaty" },
  { id: "dlugi-nieumarzane", label: "Długi, które nie podlegają umorzeniu" },
  { id: "skutki", label: "Skutki ogłoszenia upadłości" },
  { id: "oddalenie", label: "Kiedy sąd odmówi oddłużenia?" },
  { id: "koszty", label: "Koszty postępowania" },
];

/* ─── PAGE ────────────────────────────────────────────────────── */

export default function UpadloscKonsumenckaPage() {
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
            <nav className="flex items-center gap-2 mb-8 text-sm" aria-label="Nawigacja okruszkowa">
              <Link
                href="/"
                className="transition-colors"
                style={{ color: "var(--color-text-light-muted)" }}
              >
                Strona główna
              </Link>
              <ChevronRight size={14} style={{ color: "var(--color-text-light-muted)" }} />
              <Link
                href="/porady"
                className="transition-colors"
                style={{ color: "var(--color-text-light-muted)" }}
              >
                Porady prawne
              </Link>
              <ChevronRight size={14} style={{ color: "var(--color-text-light-muted)" }} />
              <span style={{ color: "var(--color-text-light-secondary)" }}>
                Upadłość konsumencka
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
                  Prawo cywilne
                </span>
                <span
                  className="flex items-center gap-1.5 text-sm"
                  style={{ color: "var(--color-text-light-muted)" }}
                >
                  <Clock size={14} />
                  9 min czytania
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
                Upadłość konsumencka — jak ogłosić bankructwo i wyjść z długów
              </h1>

              <p
                className="text-lg leading-relaxed"
                style={{ color: "var(--color-text-light-secondary)" }}
              >
                Upadłość konsumencka to <strong style={{ color: "var(--color-brand-gold)" }}>
                  realna droga wyjścia ze spirali zadłużenia
                </strong>
                {" "}dla osób fizycznych, które utraciły zdolność regulowania zobowiązań.
                Procedura jest dostępna dla osób fizycznych nieprowadzących
                działalności gospodarczej — tłumaczymy krok po kroku,
                na jakich warunkach, za ile i w jakim terminie można odzyskać finansowy spokój.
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
                <FilmPoradnika film={filmyPoradnikow["upadlosc-konsumencka"]} className="mt-0 mb-12" />

                {/* SECTION 1 — Co to jest upadłość */}
                <section id="co-to-jest" className="mb-12 scroll-mt-32">
                  <h2
                    className="text-3xl md:text-4xl font-bold font-display mb-5"
                    style={{
                      fontFamily: "var(--font-display)",
                      color: "var(--color-text-primary)",
                    }}
                  >
                    Co to jest upadłość konsumencka?
                  </h2>
                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Upadłość konsumencka to sądowe postępowanie oddłużeniowe
                    prowadzone wobec osoby fizycznej nieprowadzącej działalności gospodarczej.
                    Jego podstawę prawną stanowią przepisy art. 491¹ i następnych ustawy
                    z 28 lutego 2003 r. — Prawo upadłościowe (dalej: PrUp). Zgodnie
                    z art. 491¹ ust. 1 PrUp przepisy te stosuje się do osób fizycznych,
                    których upadłości nie można ogłosić na zasadach ogólnych, czyli do osób
                    fizycznych nieprowadzących działalności gospodarczej. Wierzyciel może
                    też złożyć wniosek wobec osoby, która była przedsiębiorcą, jeżeli od
                    wykreślenia z rejestru nie upłynął rok — postępowanie toczy się wtedy
                    według tych samych przepisów (art. 8 PrUp).
                  </p>
                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Celem postępowania jest <strong>oddłużenie</strong> rzetelnego
                    dłużnika — czyli takiego, który znalazł się w sytuacji
                    bez wyjścia z przyczyn życiowych, a nie w wyniku zaplanowanego
                    działania na szkodę wierzycieli. Postępowanie łączy dwie funkcje:
                    maksymalnie możliwe zaspokojenie wierzycieli z majątku dłużnika
                    oraz — po wykonaniu planu spłaty — ustawową „drugą szansę”
                    w postaci umorzenia pozostałych zobowiązań.
                  </p>
                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Doprowadzenie do własnej niewypłacalności umyślnie lub wskutek
                    rażącego niedbalstwa nie wyklucza oddłużenia — jest natomiast brane
                    pod uwagę przy ustalaniu planu spłaty, który może wtedy trwać od 36
                    do 84 miesięcy, czyli maksymalnie 7 lat (art. 491¹⁵ ust. 1a PrUp).
                    Inaczej jest przy działaniu celowym, w szczególności przy trwonieniu
                    majątku i celowym nieregulowaniu wymagalnych zobowiązań: sąd odmawia
                    wówczas ustalenia planu spłaty albo umorzenia zobowiązań, chyba że
                    przemawiają za tym względy słuszności lub względy humanitarne
                    (art. 491¹⁴ᵃ ust. 1 PrUp).
                  </p>

                  <ul className="space-y-2.5">
                    {[
                      {
                        label: "Konsumencki charakter postępowania",
                        desc: "Dotyczy wyłącznie osób fizycznych — nie spółek, fundacji ani stowarzyszeń.",
                      },
                      {
                        label: "Dwa możliwe warianty wyjścia",
                        desc: "Plan spłaty wierzycieli (do 3 lat, wyjątkowo do 7) albo umorzenie zobowiązań bez ustalania planu spłaty (gdy dłużnik jest trwale niezdolny do spłat).",
                      },
                      {
                        label: "Sąd gospodarczy (rejonowy)",
                        desc: "Zgodnie z art. 18 PrUp sądem upadłościowym jest sąd rejonowy — sąd gospodarczy.",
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
                </section>

                {/* SECTION 2 — Kto może ogłosić */}
                <section id="kto-moze" className="mb-12 scroll-mt-32">
                  <h2
                    className="text-3xl md:text-4xl font-bold font-display mb-5"
                    style={{
                      fontFamily: "var(--font-display)",
                      color: "var(--color-text-primary)",
                    }}
                  >
                    Kto może ogłosić upadłość konsumencką?
                  </h2>
                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Kluczową przesłanką jest <strong>niewypłacalność</strong>. Jej legalną
                    definicję zawiera art. 11 PrUp. W odniesieniu do osób fizycznych
                    stosuje się wyłącznie kryterium płynnościowe: dłużnika uznaje się
                    za niewypłacalnego, jeżeli utracił zdolność do wykonywania swoich
                    wymagalnych zobowiązań pieniężnych. Ustawodawca wprowadził
                    domniemanie — opóźnienie w wykonaniu zobowiązań pieniężnych
                    przekraczające trzy miesiące.
                  </p>
                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Drugie kryterium — zobowiązania przekraczające wartość majątku, gdy stan
                    ten utrzymuje się przez okres przekraczający 24 miesiące — dotyczy osób
                    prawnych i jednostek organizacyjnych niebędących osobami prawnymi,
                    którym ustawa przyznaje zdolność prawną (art. 11 ust. 2 PrUp),
                    i nie ma zastosowania wobec konsumentów. W praktyce wystarczy
                    więc wykazać, że od kilku miesięcy nie jesteś w stanie obsługiwać
                    bieżących rat kredytów, mandatów, czynszu czy alimentów.
                  </p>

                  <div
                    className="flex gap-4 p-5 rounded-xl mb-6 border"
                    style={{
                      background: "rgba(174,138,56,0.06)",
                      borderColor: "rgba(174,138,56,0.25)",
                    }}
                  >
                    <Landmark
                      size={22}
                      className="shrink-0 mt-0.5"
                      style={{ color: "var(--color-brand-gold)" }}
                    />
                    <div>
                      <p
                        className="font-semibold text-sm mb-1"
                        style={{ color: "var(--color-text-primary)" }}
                      >
                        Art. 11 ust. 1a PrUp — domniemanie niewypłacalności
                      </p>
                      <p
                        className="text-sm leading-relaxed"
                        style={{ color: "var(--color-text-secondary)" }}
                      >
                        „Domniemywa się, że dłużnik utracił zdolność do wykonywania
                        swoich wymagalnych zobowiązań pieniężnych, jeżeli opóźnienie
                        w wykonaniu zobowiązań pieniężnych przekracza trzy miesiące”.
                        Przekroczenie tego progu istotnie ułatwia wykazanie
                        niewypłacalności przed sądem.
                      </p>
                    </div>
                  </div>

                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Warto też pamiętać, że domniemanie z art. 11 ust. 1a PrUp można
                    obalić (art. 234 KPC), a ocena niewypłacalności należy do sądu
                    i uwzględnia całokształt sytuacji dłużnika. Sąd może ponadto oddalić
                    wniosek o ogłoszenie upadłości, jeżeli nie ma zagrożenia utraty przez
                    dłużnika zdolności do wykonywania wymagalnych zobowiązań pieniężnych
                    w niedługim czasie (art. 11 ust. 6 PrUp).
                  </p>

                  <p
                    className="text-base leading-relaxed mb-3"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    <strong>Kto może złożyć wniosek?</strong>
                  </p>
                  <ul className="space-y-2.5 mb-4">
                    {[
                      {
                        label: "Sam dłużnik (konsument)",
                        desc: "Najczęstszy wariant — wniosek składa osoba niewypłacalna, która chce oddłużenia.",
                      },
                      {
                        label: "Wierzyciel — tylko wobec byłych przedsiębiorców",
                        desc: "Art. 491² ust. 3 w zw. z art. 8 i 9 PrUp: wierzyciel może złożyć wniosek wobec osoby fizycznej, która była przedsiębiorcą (lub faktycznie prowadziła działalność gospodarczą), jeżeli od wykreślenia z rejestru albo zaprzestania działalności nie upłynął rok.",
                      },
                      {
                        label: "Przedstawiciel ustawowy",
                        desc: "Osoba bez pełnej zdolności do czynności prawnych (np. małoletnia lub ubezwłasnowolniona) co do zasady nie ma zdolności procesowej (art. 65 § 1 KPC), dlatego sprawy takiej osoby wymagają indywidualnej oceny co do sposobu jej reprezentacji.",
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
                    <strong>Przykład poglądowy (postać fikcyjna).</strong> Pani Anna z Gdańska prowadziła
                    niewielką pracownię krawiecką, która zakończyła działalność
                    w 2023 r. Pozostało jej 380 tys. zł długu — kredyty obrotowe,
                    ZUS, dwie karty kredytowe i leasing maszyny hafciarskiej.
                    Po roku od wykreślenia z CEIDG złożyła wniosek o upadłość konsumencką.
                    Sąd, analizując stan niewypłacalności, ustalił, że od 18 miesięcy
                    nie obsługiwała zobowiązań — domniemanie z art. 11 ust. 1a PrUp
                    zostało wielokrotnie przekroczone.
                  </p>
                </section>

                {/* SECTION 3 — Wniosek */}
                <section id="wniosek" className="mb-12 scroll-mt-32">
                  <h2
                    className="text-3xl md:text-4xl font-bold font-display mb-5"
                    style={{
                      fontFamily: "var(--font-display)",
                      color: "var(--color-text-primary)",
                    }}
                  >
                    Wniosek o ogłoszenie upadłości
                  </h2>
                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Wymagania formalne wniosku reguluje art. 491² ust. 3–4 PrUp. Pisma
                    procesowe w postępowaniu upadłościowym wnosi się <strong>wyłącznie za
                    pośrednictwem systemu teleinformatycznego obsługującego postępowanie
                    sądowe (Krajowy Rejestr Zadłużonych, KRZ)</strong>, z wykorzystaniem
                    udostępnianych w nim formularzy. Pisma niewniesione tą drogą nie wywołują
                    skutków prawnych, jakie ustawa wiąże z wniesieniem pisma do sądu
                    (art. 216a ust. 1 PrUp).
                  </p>

                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    <strong>Właściwość sądu.</strong> Zgodnie z art. 18 PrUp sądem
                    upadłościowym jest sąd rejonowy — sąd gospodarczy. Właściwy jest sąd
                    dla głównego ośrodka podstawowej działalności dłużnika (art. 19 ust. 1
                    PrUp), którym w przypadku osoby fizycznej nieprowadzącej działalności
                    gospodarczej domniemywa się miejsce zwykłego pobytu tej osoby
                    (art. 19 ust. 1c PrUp). Sprawę rozpoznaje sąd w składzie jednego
                    sędziego zawodowego (art. 491³ PrUp).
                  </p>

                  <p
                    className="text-base leading-relaxed mb-3"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    <strong>Treść wniosku (art. 491² ust. 4 PrUp) obejmuje m.in.:</strong>
                  </p>
                  <ul className="space-y-2.5 mb-5">
                    {[
                      {
                        label: "Dane dłużnika",
                        desc: "Imię, nazwisko, PESEL, NIP (jeżeli dłużnik miał taki numer w ciągu ostatnich 10 lat przed złożeniem wniosku), miejsce zamieszkania i adres.",
                      },
                      {
                        label: "Wskazanie miejsc majątku",
                        desc: "Miejsca, w których znajduje się majątek dłużnika — nieruchomości, rachunki, pojazdy.",
                      },
                      {
                        label: "Okoliczności uzasadniające wniosek",
                        desc: "Szczegółowy opis historii zadłużenia — kiedy i dlaczego powstała niewypłacalność.",
                      },
                      {
                        label: "Aktualny i zupełny wykaz majątku",
                        desc: "Z szacunkową wyceną poszczególnych składników (nieruchomości, ruchomości, środki pieniężne).",
                      },
                      {
                        label: "Spis wierzycieli",
                        desc: "Z adresami, wysokością każdej wierzytelności i terminem jej zapłaty.",
                      },
                      {
                        label: "Spis wierzytelności spornych",
                        desc: "Ze wskazaniem zakresu, w jakim dłużnik kwestionuje istnienie lub wysokość wierzytelności.",
                      },
                      {
                        label: "Lista zabezpieczeń na majątku",
                        desc: "W szczególności hipoteki, zastawy i zastawy rejestrowe — z datami ich ustanowienia.",
                      },
                      {
                        label: "Oświadczenie o prawdziwości danych",
                        desc: "Jeżeli oświadczenie nie jest zgodne z prawdą, dłużnik ponosi odpowiedzialność za szkodę wyrządzoną podaniem nieprawdziwych danych (art. 491² ust. 5b PrUp).",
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
                    <strong>Opłata sądowa — 30 zł.</strong> Zgodnie z art. 76a pkt 1
                    ustawy z 28 lipca 2005 r. o kosztach sądowych w sprawach cywilnych,
                    od wniosku o ogłoszenie upadłości osoby fizycznej nieprowadzącej
                    działalności gospodarczej pobiera się opłatę podstawową, która
                    wynosi 30 zł (art. 14 ust. 3 tej ustawy) — niezależnie od wysokości
                    długu.
                  </p>

                  <p
                    className="text-base leading-relaxed"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Chcesz złożyć wniosek o upadłość konsumencką?{" "}
                    <Link
                      href="/zgloszenie?category=inne"
                      style={{ color: "var(--color-brand-primary)" }}
                      className="font-semibold underline"
                    >
                      Przygotujemy kompletny wniosek
                    </Link>
                    {" "}ze spisem wierzycieli i spisem majątku — od {NAJTANSZY_PAKIET.price} zł netto.
                  </p>
                </section>

                {/* SECTION 4 — Procedura */}
                <section id="procedura" className="mb-12 scroll-mt-32">
                  <h2
                    className="text-3xl md:text-4xl font-bold font-display mb-5"
                    style={{
                      fontFamily: "var(--font-display)",
                      color: "var(--color-text-primary)",
                    }}
                  >
                    Procedura po ogłoszeniu upadłości
                  </h2>

                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Z chwilą ogłoszenia upadłości (postanowienie sądu publikowane w KRZ)
                    dłużnik traci prawo zarządu oraz możliwość korzystania z mienia
                    wchodzącego do masy upadłości i rozporządzania nim (art. 75 ust. 1 PrUp),
                    a jego majątek staje się <strong>masą upadłości</strong> (art. 61 PrUp).
                    Nad masą obejmuje kontrolę <strong>syndyk</strong> — niezależna osoba
                    z licencją doradcy restrukturyzacyjnego, wyznaczona przez sąd
                    w postanowieniu o ogłoszeniu upadłości.
                  </p>

                  <div className="space-y-5 mb-6">
                    {[
                      {
                        num: "01",
                        title: "Wyznaczenie syndyka i obwieszczenie",
                        desc: "Sąd w postanowieniu o ogłoszeniu upadłości wyznacza syndyka i określa, czy postępowanie będzie prowadzone w trybie art. 491¹ ust. 1, czy zgodnie z przepisami części pierwszej (art. 491¹ ust. 2, art. 491⁵ ust. 1 PrUp). Postanowienie obwieszcza się w Krajowym Rejestrze Zadłużonych.",
                      },
                      {
                        num: "02",
                        title: "Zgłoszenie wierzytelności — 30 dni",
                        desc: "Wierzyciele mają 30 dni od dnia obwieszczenia postanowienia o ogłoszeniu upadłości w KRZ na zgłoszenie wierzytelności syndykowi za pośrednictwem systemu teleinformatycznego (art. 491⁵ ust. 1 pkt 3 PrUp). Wierzyciel, który zgłosi wierzytelność po terminie, ponosi zryczałtowane koszty postępowania (art. 235 ust. 1 PrUp), a zgłoszenie dokonane po złożeniu przez syndyka projektu planu spłaty pozostawia się bez rozpoznania (art. 491¹⁴ ust. 6 PrUp).",
                      },
                      {
                        num: "03",
                        title: "Informacje o majątku dłużnika",
                        desc: "Po ogłoszeniu upadłości syndyk zwraca się do naczelnika urzędu skarbowego o informacje o sytuacji majątkowej upadłego oraz zasięga informacji w Krajowym Rejestrze Sądowym (art. 491⁸ PrUp). W postępowaniu wobec osób fizycznych nieprowadzących działalności nie stosuje się przepisów o sporządzaniu listy wierzytelności i o sprzeciwach od niej (art. 491² ust. 1 PrUp w zw. z art. 244, art. 245 i art. 253–264).",
                      },
                      {
                        num: "04",
                        title: "Likwidacja majątku",
                        desc: "Syndyk samodzielnie wybiera sposób likwidacji masy upadłości tak, aby zaspokoić wierzycieli w jak największym stopniu, z uwzględnieniem kosztów likwidacji (art. 491¹¹ᵃ ust. 1 PrUp). Do masy nie wchodzi m.in. mienie wyłączone od egzekucji według Kodeksu postępowania cywilnego (art. 63 ust. 1 pkt 1 PrUp) — np. przedmioty urządzenia domowego niezbędne dłużnikowi i jego domownikom, narzędzia niezbędne do osobistej pracy zarobkowej oraz zapasy żywności i opału na miesiąc (art. 829 KPC).",
                      },
                      {
                        num: "05",
                        title: "Podział funduszów masy",
                        desc: "W pierwszej kolejności z funduszów masy zaspokaja się koszty postępowania (art. 343 ust. 1 PrUp), a następnie należności w czterech kategoriach z art. 342 ust. 1 PrUp: pierwsza obejmuje m.in. należności ze stosunku pracy i należności alimentacyjne, druga — w szczególności podatki i inne daniny publiczne oraz pozostałe składki, trzecia — odsetki oraz kary grzywny, czwarta — należności wspólników albo akcjonariuszy z tytułu pożyczek na rzecz spółki kapitałowej (zwykle nie dotyczy konsumentów). Wierzytelności zabezpieczone hipoteką lub zastawem zaspokaja się z sumy uzyskanej z likwidacji obciążonego przedmiotu (art. 345 PrUp).",
                      },
                      {
                        num: "06",
                        title: "Ustalenie planu spłaty lub umorzenie",
                        desc: "Po likwidacji majątku syndyk składa sądowi projekt planu spłaty wierzycieli (art. 491¹⁴ ust. 1 PrUp); upadły i wierzyciele mogą złożyć stanowisko w terminie czternastu dni (art. 491¹⁴ ust. 3 pkt 1). Sąd ustala plan spłaty albo — gdy upadły jest trwale niezdolny do jakichkolwiek spłat — umarza zobowiązania bez ustalania planu (szerzej: sekcja 6); w określonych przypadkach odmawia jednego i drugiego (art. 491¹⁴ᵃ PrUp, szerzej: sekcja 9).",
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

                  <p
                    className="text-base leading-relaxed"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    <strong>Mieszkanie dłużnika a masa upadłości.</strong> Jeżeli w skład
                    masy wchodzi lokal mieszkalny albo dom jednorodzinny, w którym zamieszkuje
                    dłużnik, a konieczne jest zaspokojenie potrzeb mieszkaniowych jego
                    i osób pozostających na jego utrzymaniu, art. 342a PrUp przewiduje,
                    że z sumy uzyskanej ze sprzedaży wydziela się upadłemu kwotę
                    odpowiadającą przeciętnemu czynszowi najmu lokalu mieszkalnego w tej
                    samej lub sąsiedniej miejscowości za okres od 12 do 24 miesięcy; kwotę
                    tę na wniosek upadłego określa sędzia-komisarz. Dzięki temu upadłość
                    nie zostawia dłużnika od razu bez dachu nad głową.
                  </p>
                </section>

                {/* SECTION 5 — Plan spłaty */}
                <section id="plan-splaty" className="mb-12 scroll-mt-32">
                  <h2
                    className="text-3xl md:text-4xl font-bold font-display mb-5"
                    style={{
                      fontFamily: "var(--font-display)",
                      color: "var(--color-text-primary)",
                    }}
                  >
                    Plan spłaty wierzycieli
                  </h2>

                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Plan spłaty wierzycieli to serce procedury oddłużeniowej. Reguluje go
                    m.in. art. 491¹⁴, 491¹⁵ i 491¹⁸–491²¹ PrUp. Po likwidacji majątku
                    sąd wydaje postanowienie o ustaleniu planu spłaty, w którym
                    wymienia wierzycieli uczestniczących w planie, określa, w jakim
                    zakresie i okresie upadły jest obowiązany spłacać zobowiązania,
                    oraz jaka część zobowiązań zostanie umorzona po wykonaniu planu
                    (art. 491¹⁵ ust. 1 PrUp).
                  </p>

                  <p
                    className="text-base leading-relaxed mb-3"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    <strong>Standardowy okres planu: do 3 lat (art. 491¹⁵ ust. 1 pkt 4 PrUp).</strong>{" "}
                    Ustalając plan spłaty, sąd bierze pod uwagę (art. 491¹⁵ ust. 4 PrUp):
                  </p>
                  <ul className="space-y-2.5 mb-5">
                    {[
                      "Możliwości zarobkowe dłużnika.",
                      "Konieczność utrzymania dłużnika i osób pozostających na jego utrzymaniu, w tym ich potrzeby mieszkaniowe.",
                      "Wysokość niezaspokojonych wierzytelności.",
                      "Stopień zaspokojenia wierzytelności w postępowaniu upadłościowym.",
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

                  <div
                    className="flex gap-4 p-5 rounded-xl mb-6 border"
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
                        Plan wydłużony — do 7 lat
                      </p>
                      <p
                        className="text-sm leading-relaxed"
                        style={{ color: "var(--color-text-secondary)" }}
                      >
                        Jeżeli sąd ustali, że dłużnik doprowadził do swojej
                        niewypłacalności lub istotnie zwiększył jej stopień <strong>umyślnie
                        albo wskutek rażącego niedbalstwa</strong>, plan spłaty
                        ustalany jest na okres nie krótszy niż 36 miesięcy i
                        nie dłuższy niż 84 miesiące (art. 491¹⁵ ust. 1a PrUp).
                        Umyślność lub rażące niedbalstwo nie wykluczają oddłużenia,
                        ale wydłużają okres spłaty.
                      </p>
                    </div>
                  </div>

                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    <strong>Monitoring sądowy w trakcie planu.</strong> Dłużnik corocznie
                    składa sprawozdanie z wykonania planu spłaty (art. 491¹⁸ PrUp) — podaje
                    wysokość osiągniętych przychodów, spłaconych rat i nabyte składniki
                    majątkowe o wartości przekraczającej przeciętne miesięczne
                    wynagrodzenie w sektorze przedsiębiorstw. Niewykonywanie obowiązków
                    wynikających z planu, niezłożenie sprawozdania w terminie albo zatajenie
                    przychodów lub składników majątku może skutkować uchyleniem planu
                    spłaty — wtedy zobowiązania upadłego nie podlegają umorzeniu
                    (art. 491²⁰ PrUp), chyba że uchybienie jest nieznaczne lub dalsze
                    wykonywanie planu jest uzasadnione względami słuszności lub względami
                    humanitarnymi.
                  </p>

                  <p
                    className="text-base leading-relaxed"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    <strong>Zmiana planu spłaty (art. 491¹⁹ PrUp).</strong> Jeżeli upadły
                    nie może wywiązać się z obowiązków określonych w planie, sąd na jego
                    wniosek, po wysłuchaniu wierzycieli, może zmienić plan i przedłużyć
                    termin spłaty na dalszy okres nieprzekraczający osiemnastu miesięcy;
                    jeżeli brak takiej możliwości ma charakter trwały i wynika z okoliczności
                    niezależnych od upadłego, sąd może uchylić plan i umorzyć niewykonane
                    zobowiązania. W razie istotnej poprawy sytuacji majątkowej upadłego
                    z innych przyczyn niż wzrost wynagrodzenia lub dochodów z osobiście
                    wykonywanej działalności zarobkowej wniosek o zmianę planu może złożyć
                    każdy z wierzycieli oraz upadły.
                  </p>
                </section>

                {/* SECTION 6 — Bez planu spłaty */}
                <section id="bez-planu" className="mb-12 scroll-mt-32">
                  <h2
                    className="text-3xl md:text-4xl font-bold font-display mb-5"
                    style={{
                      fontFamily: "var(--font-display)",
                      color: "var(--color-text-primary)",
                    }}
                  >
                    Kiedy możliwe oddłużenie bez planu spłaty?
                  </h2>

                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Art. 491¹⁶ ust. 1 PrUp przewiduje najkorzystniejszy wariant dla dłużnika —
                    <strong> umorzenie zobowiązań bez ustalania planu spłaty</strong>.
                    Stosuje się go, jeżeli osobista sytuacja dłużnika w oczywisty sposób
                    wskazuje, że <em>jest on trwale niezdolny do dokonywania jakichkolwiek
                    spłat w ramach planu spłaty wierzycieli</em>. Sąd umarza wówczas
                    zobowiązania (z zastrzeżeniem sekcji 7) bez wieloletniego
                    harmonogramu spłat.
                  </p>

                  <p
                    className="text-base leading-relaxed mb-3"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    <strong>Przykładowe sytuacje, w których wariant ten może wchodzić w grę (decyduje sąd):</strong>
                  </p>
                  <ul className="space-y-2.5 mb-5">
                    {[
                      {
                        label: "Osób trwale niezdolnych do pracy",
                        desc: "Pobierających wyłącznie rentę socjalną lub świadczenia opiekuńcze na minimalnym poziomie.",
                      },
                      {
                        label: "Osób w podeszłym wieku",
                        desc: "Emerytów z minimalnym świadczeniem, bez perspektyw poprawy dochodu — pokrycie raty spowodowałoby uszczerbek dla utrzymania.",
                      },
                      {
                        label: "Osób w ciężkiej chorobie",
                        desc: "Jeżeli koszty leczenia i opieki pochłaniają cały dochód, a stan zdrowia nie rokuje poprawy.",
                      },
                      {
                        label: "Opiekunów osób z niepełnosprawnością",
                        desc: "Osób, które pracy zarobkowej nie mogą podjąć ze względu na obowiązek opieki i świadczenia otrzymują poniżej minimum socjalnego.",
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
                    Warto zauważyć, że zgodnie z art. 491¹⁶ ust. 1 PrUp niezdolność do jakichkolwiek spłat musi
                    mieć charakter <strong>trwały</strong> — czasowe trudności finansowe
                    (np. krótkotrwałe bezrobocie) nie uzasadniają umorzenia bezpośredniego.
                    Jeżeli niezdolność nie ma charakteru trwałego, możliwe jest warunkowe
                    umorzenie zobowiązań (opisane niżej).
                  </p>

                  <p
                    className="text-base leading-relaxed"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    <strong>Warunkowe umorzenie zobowiązań (art. 491¹⁶ ust. 2a PrUp).</strong>{" "}
                    Jeżeli niezdolność do spłat wynikająca z osobistej sytuacji dłużnika
                    nie ma charakteru trwałego, sąd umarza zobowiązania warunkowo — pod
                    warunkiem, że w ciągu 5 lat od uprawomocnienia się postanowienia
                    ani dłużnik, ani żaden z wierzycieli nie złoży wniosku o ustalenie
                    planu spłaty, na skutek którego sąd uzna, że niezdolność ustała.
                    Jeżeli po 5 latach taki wniosek nie zostanie złożony — zobowiązania
                    ulegają umorzeniu (art. 491¹⁶ ust. 2i PrUp).
                  </p>
                </section>

                {/* SECTION 7 — Długi nieumarzane */}
                <section id="dlugi-nieumarzane" className="mb-12 scroll-mt-32">
                  <h2
                    className="text-3xl md:text-4xl font-bold font-display mb-5"
                    style={{
                      fontFamily: "var(--font-display)",
                      color: "var(--color-text-primary)",
                    }}
                  >
                    Długi, które NIE podlegają umorzeniu
                  </h2>

                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Ustawodawca, chroniąc szczególne interesy społeczne i ofiary
                    przestępstw, wyłączył określone kategorie zobowiązań spod oddłużenia.
                    W myśl art. 491²¹ ust. 2 PrUp umorzenie — ani w ramach planu spłaty,
                    ani bez planu — <strong>nie obejmuje</strong>:
                  </p>

                  <ul className="space-y-2.5 mb-5">
                    {[
                      {
                        label: "Alimenty",
                        desc: "Zobowiązania o charakterze alimentacyjnym nie podlegają umorzeniu.",
                      },
                      {
                        label: "Renty odszkodowawcze",
                        desc: "Zobowiązania wynikające z rent z tytułu odszkodowania za wywołanie choroby, niezdolności do pracy, kalectwa lub śmierci.",
                      },
                      {
                        label: "Grzywny orzeczone przez sąd",
                        desc: "Zobowiązania do zapłaty orzeczonych przez sąd kar grzywny.",
                      },
                      {
                        label: "Naprawienie szkody i zadośćuczynienie",
                        desc: "Obowiązek naprawienia szkody oraz zadośćuczynienia za doznaną krzywdę, a także zobowiązania do zapłaty nawiązki lub świadczenia pieniężnego orzeczonych przez sąd jako środek karny lub środek związany z poddaniem sprawcy próbie.",
                      },
                      {
                        label: "Szkoda wynikająca z przestępstwa lub wykroczenia",
                        desc: "Zobowiązania do naprawienia szkody wynikającej z przestępstwa lub wykroczenia stwierdzonego prawomocnym orzeczeniem.",
                      },
                      {
                        label: "Zobowiązania, których dłużnik umyślnie nie ujawnił",
                        desc: "Zobowiązania, których upadły umyślnie nie ujawnił, jeżeli wierzyciel nie brał udziału w postępowaniu.",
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
                        <AlertTriangle
                          size={18}
                          className="shrink-0 mt-0.5"
                          style={{ color: "var(--color-brand-gold)" }}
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
                    <strong>Przykład poglądowy (postać fikcyjna).</strong> Pan Marek z Wrocławia zgromadził
                    210 tys. zł zadłużenia — kredyt gotówkowy, dwie pożyczki pozabankowe,
                    zaległości alimentacyjne wobec dwójki dzieci w łącznej wysokości 42 tys. zł
                    oraz grzywna orzeczona za prowadzenie pojazdu pod wpływem alkoholu (6 tys. zł).
                    Po ogłoszeniu upadłości i wykonaniu 3-letniego planu spłaty sąd umorzył
                    zobowiązania kredytowe. Alimenty (42 tys. zł) i grzywna karna (6 tys. zł)
                    pozostały — Pan Marek płaci je nadal, bo ustawa chroni uprawnienia
                    dzieci i cele penalne Skarbu Państwa.
                  </p>

                  <p
                    className="text-base leading-relaxed"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    <strong>Zobowiązania podatkowe.</strong> Wbrew obiegowej opinii —
                    zaległości wobec ZUS i urzędu skarbowego co do zasady <em>podlegają</em>
                    {" "}umorzeniu na równi ze zwykłymi wierzytelnościami. Nie są „święte”.
                    Ograniczenia dotyczą wyłącznie kategorii wprost wymienionych
                    w art. 491²¹ ust. 2 PrUp.
                  </p>
                </section>

                {/* SECTION 8 — Skutki */}
                <section id="skutki" className="mb-12 scroll-mt-32">
                  <h2
                    className="text-3xl md:text-4xl font-bold font-display mb-5"
                    style={{
                      fontFamily: "var(--font-display)",
                      color: "var(--color-text-primary)",
                    }}
                  >
                    Skutki ogłoszenia upadłości dla dłużnika
                  </h2>

                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Upadłość konsumencka to nie tylko oddłużenie — wiąże się też
                    z istotnymi ograniczeniami w trakcie postępowania. Dłużnik musi
                    liczyć się ze zmianą statusu prawnego i istotnymi restrykcjami
                    majątkowymi, które trwają przez cały okres postępowania i wykonywania
                    planu spłaty.
                  </p>

                  <p
                    className="text-base leading-relaxed mb-3"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    <strong>Najważniejsze skutki:</strong>
                  </p>
                  <ul className="space-y-2.5 mb-5">
                    {[
                      {
                        label: "Utrata zarządu majątkiem",
                        desc: "Majątek dłużnika z chwilą ogłoszenia upadłości staje się masą upadłości, z wyjątkami określonymi w art. 63–67a PrUp (art. 61 i art. 62 PrUp). Upadły traci prawo zarządu oraz możliwość korzystania z mienia wchodzącego do masy i rozporządzania nim (art. 75 ust. 1 PrUp).",
                      },
                      {
                        label: "Zajęcie wynagrodzenia",
                        desc: "Do masy nie wchodzi wynagrodzenie za pracę w części niepodlegającej zajęciu (art. 63 ust. 1 pkt 2 PrUp) ani dodatkowa część dochodu wyliczana według 150 % kwoty z art. 8 ustawy o pomocy społecznej (art. 63 ust. 1a–1b PrUp); resztę dochodu przejmuje masa.",
                      },
                      {
                        label: "Nieważność czynności dotyczących masy",
                        desc: "Czynności prawne upadłego dotyczące mienia wchodzącego do masy upadłości są nieważne (art. 77 ust. 1 PrUp). W okresie wykonywania planu spłaty upadły nie może dokonywać czynności, które mogłyby pogorszyć jego zdolność do wykonania planu, a w szczególnie uzasadnionych przypadkach potrzebna jest zgoda sądu (art. 491¹⁸ ust. 1–2 PrUp).",
                      },
                      {
                        label: "Wpis do Krajowego Rejestru Zadłużonych (KRZ)",
                        desc: "KRZ jest rejestrem jawnym — każdy ma prawo zapoznać się z jego danymi za pośrednictwem Internetu (art. 4 ustawy o KRZ), również potencjalni pracodawcy i kontrahenci.",
                      },
                      {
                        label: "Możliwy zakaz prowadzenia działalności",
                        desc: "W określonych przypadkach sąd może pozbawić upadłego na okres od jednego do dziesięciu lat prawa prowadzenia działalności gospodarczej oraz pełnienia niektórych funkcji — m.in. gdy po ogłoszeniu upadłości ukrywał, niszczył lub obciążał majątek masy albo gdy wobec niego upadłość ogłoszono już wcześniej z umorzeniem długów (art. 373 ust. 1 pkt 3 i ust. 3 pkt 1 PrUp).",
                      },
                      {
                        label: "Zawieszenie egzekucji komorniczych",
                        desc: "Z mocy art. 146 ust. 1 PrUp postępowanie egzekucyjne skierowane do majątku wchodzącego w skład masy, wszczęte przed dniem ogłoszenia upadłości, ulega zawieszeniu, a po uprawomocnieniu postanowienia o ogłoszeniu upadłości — umorzeniu. Po dniu ogłoszenia upadłości niedopuszczalne jest kierowanie egzekucji do majątku masy, z wyjątkiem m.in. zabezpieczenia roszczeń alimentacyjnych (art. 146 ust. 3 PrUp).",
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
                        <AlertTriangle
                          size={18}
                          className="shrink-0 mt-0.5"
                          style={{ color: "var(--color-brand-gold)" }}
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
                    <strong>Życie po upadłości.</strong> Po wykonaniu planu spłaty sąd
                    stwierdza jego wykonanie i umarza zobowiązania upadłego niewykonane
                    w wyniku wykonania planu (art. 491²¹ ust. 1 PrUp); po tym
                    postanowieniu niedopuszczalne jest wszczęcie egzekucji wierzytelności
                    powstałych przed ustaleniem planu, z wyjątkiem zobowiązań z art. 491²¹
                    ust. 2 (art. 491²¹ ust. 3). Dane o postępowaniu w KRZ co do zasady
                    przestają być ujawniane po 3 latach od uprawomocnienia się postanowienia
                    o stwierdzeniu wykonania planu i umorzeniu zobowiązań albo o umorzeniu
                    zobowiązań bez ustalenia planu (art. 11 ust. 4 pkt 1 ustawy o KRZ),
                    a po uchyleniu planu — po 10 latach (pkt 2); do tego czasu wpis może
                    utrudniać dostęp do kredytów.
                  </p>
                </section>

                {/* SECTION 9 — Oddalenie wniosku */}
                <section id="oddalenie" className="mb-12 scroll-mt-32">
                  <h2
                    className="text-3xl md:text-4xl font-bold font-display mb-5"
                    style={{
                      fontFamily: "var(--font-display)",
                      color: "var(--color-text-primary)",
                    }}
                  >
                    Kiedy sąd odmówi oddłużenia?
                  </h2>

                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Przesłanki negatywne reguluje obecnie przede wszystkim art. 491¹⁴ᵃ
                    PrUp (odmowa ustalenia planu spłaty albo umorzenia zobowiązań) oraz
                    art. 491¹⁰ PrUp (umorzenie postępowania). Art. 491⁴ PrUp jest
                    w aktualnym brzmieniu uchylony.
                  </p>

                  <ul className="space-y-2.5 mb-5">
                    {[
                      {
                        label: "Celowe doprowadzenie do niewypłacalności",
                        desc: "Dłużnik doprowadził do swojej niewypłacalności lub istotnie zwiększył jej stopień w sposób celowy, w szczególności przez trwonienie części składowych majątku oraz celowe nieregulowanie wymagalnych zobowiązań (art. 491¹⁴ᵃ ust. 1 pkt 1 PrUp).",
                      },
                      {
                        label: "Postępowanie w ciągu ostatnich 10 lat",
                        desc: "W okresie 10 lat przed dniem zgłoszenia wniosku o ogłoszenie upadłości prowadzono wobec dłużnika postępowanie upadłościowe, w którym umorzono całość lub część jego zobowiązań (art. 491¹⁴ᵃ ust. 1 pkt 2 PrUp).",
                      },
                      {
                        label: "Podanie nieprawdziwych lub niezupełnych danych",
                        desc: "Jeżeli zostanie ujawnione, że dane podane we wniosku są niezgodne z prawdą lub niezupełne, sąd umarza postępowanie — chyba że niezgodność lub niezupełność nie są istotne albo przeprowadzenie postępowania jest uzasadnione względami słuszności lub względami humanitarnymi (art. 491¹⁰ ust. 2a PrUp).",
                      },
                      {
                        label: "Niewykonywanie obowiązków przez upadłego",
                        desc: "Jeżeli upadły nie wskaże lub nie wyda syndykowi całego majątku, niezbędnych dokumentów lub w inny sposób nie wykonuje ciążących na nim obowiązków, sąd umarza postępowanie, chyba że uchybienie nie jest istotne lub przeprowadzenie postępowania jest uzasadnione względami słuszności lub względami humanitarnymi (art. 491¹⁰ ust. 2 PrUp). Ukrywanie majątku albo czynność uznana prawomocnie za dokonaną z pokrzywdzeniem wierzycieli (art. 527 KC) w trakcie wykonywania planu skutkuje uchyleniem planu i brakiem umorzenia zobowiązań (art. 491²⁰ ust. 2 pkt 4 i ust. 3 PrUp).",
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
                        <AlertTriangle
                          size={18}
                          className="shrink-0 mt-0.5"
                          style={{ color: "var(--color-brand-gold)" }}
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
                    <strong>Umyślność i rażące niedbalstwo.</strong> Doprowadzenie do niewypłacalności
                    umyślnie lub wskutek rażącego niedbalstwa nie jest samo w sobie podstawą odmowy
                    oddłużenia — wpływa na długość planu spłaty (od 36 do 84 miesięcy, art. 491¹⁵ ust. 1a PrUp,
                    szerzej: sekcja 5). Inaczej jest przy działaniu celowym (art. 491¹⁴ᵃ ust. 1 pkt 1 PrUp),
                    które co do zasady skutkuje odmową ustalenia planu spłaty albo umorzenia zobowiązań.
                  </p>

                  <p
                    className="text-base leading-relaxed"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    <strong>Klauzula względów słuszności.</strong> Art. 491¹⁴ᵃ ust. 1 PrUp
                    dopuszcza ustalenie planu spłaty albo umorzenie zobowiązań mimo wystąpienia
                    przesłanki negatywnej, jeżeli jest to uzasadnione <em>względami
                    słuszności lub względami humanitarnymi</em>; podobne zastrzeżenie
                    zawiera art. 491¹⁰ ust. 2 i 2a PrUp. Ustawa nie wylicza takich przypadków —
                    ocena należy do sądu.
                  </p>
                </section>

                {/* SECTION 10 — Koszty */}
                <section id="koszty" className="mb-12 scroll-mt-32">
                  <h2
                    className="text-3xl md:text-4xl font-bold font-display mb-5"
                    style={{
                      fontFamily: "var(--font-display)",
                      color: "var(--color-text-primary)",
                    }}
                  >
                    Koszty postępowania upadłościowego
                  </h2>

                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Upadłość konsumencka została skonstruowana tak, by była dostępna
                    finansowo. W porównaniu z pozwem o rozwód (600 zł — art. 26 ust. 1
                    pkt 1 ustawy o kosztach sądowych w sprawach cywilnych) opłata sądowa
                    od wniosku o upadłość jest niewielka. Dłużnik powinien jednak
                    realistycznie zaplanować koszty okołoproceduralne.
                  </p>

                  <ul className="space-y-2.5 mb-5">
                    {[
                      {
                        label: "Opłata sądowa od wniosku — 30 zł",
                        desc: "Art. 76a pkt 1 w zw. z art. 14 ust. 3 ustawy o kosztach sądowych w sprawach cywilnych — opłata podstawowa w stałej kwocie, niezależna od wysokości zadłużenia.",
                      },
                      {
                        label: "Jawność KRZ i opłaty",
                        desc: "Rejestr jest jawny — każdy ma prawo zapoznać się z jego danymi za pośrednictwem Internetu (art. 4 ustawy o KRZ). Opłaty sądowe w postępowaniu upadłościowym określa ustawa o kosztach sądowych w sprawach cywilnych.",
                      },
                      {
                        label: "Wynagrodzenie syndyka",
                        desc: "Ustala je sąd w granicach od jednej czwartej do dwukrotności przeciętnego miesięcznego wynagrodzenia w sektorze przedsiębiorstw (a w szczególnie uzasadnionych przypadkach do czterokrotności) — art. 491⁹ ust. 2–3 PrUp. Gdy majątek nie wystarcza na pokrycie kosztów postępowania albo w masie brak płynnych funduszów, koszty tymczasowo pokrywa Skarb Państwa (art. 491⁷ ust. 1 PrUp), a w planie spłaty uwzględnia się je w pełnej wysokości, chyba że możliwości dłużnika na to nie pozwalają (art. 491¹⁵ ust. 2–3 PrUp).",
                      },
                      {
                        label: "Wynagrodzenie pełnomocnika",
                        desc: "Adwokat lub radca prawny: wynagrodzenie ustalane indywidualnie. Pomoc pełnomocnika jest opcjonalna, ale przy dużej liczbie wierzycieli, skomplikowanym majątku lub byłej działalności gospodarczej bywa bardzo przydatna.",
                      },
                      {
                        label: "Koszty zawiadomień i doręczeń",
                        desc: "Wchodzą w koszty postępowania, które pokrywa się z masy upadłości, a gdy jej brak — tymczasowo ze środków Skarbu Państwa (art. 491⁷ ust. 1 PrUp).",
                      },
                      {
                        label: "Ewentualna opłata od zażalenia",
                        desc: "200 zł od zażalenia na postanowienia wydane w postępowaniu upadłościowym (art. 75 pkt 3 ustawy o kosztach sądowych w sprawach cywilnych).",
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
                    <strong>Bilans.</strong> W prostej sprawie konsumenckiej bez majątku
                    dłużnik wnosi od razu opłatę sądową 30 zł, a koszty postępowania
                    (w tym wynagrodzenie syndyka) pokrywa tymczasowo Skarb Państwa
                    — część z nich uwzględnia się w planie spłaty stosownie do możliwości
                    dłużnika (art. 491⁷, art. 491¹⁵ ust. 2–3 PrUp). W zestawieniu z umarzanymi
                    kwotami długu koszt wniosku jest niewielki.
                  </p>
                </section>

                {/* CTA INTERNAL */}
                <section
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
                    <div
                      className="w-6 h-px"
                      style={{ background: "var(--color-brand-gold)" }}
                    />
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
                    Upadłość konsumencka to szansa na życiowy reset — ale tylko wtedy,
                    gdy wniosek jest kompletny, spis majątku rzetelny, a spis wierzycieli
                    pełny. Nieprawdziwe lub niezupełne dane mogą skutkować umorzeniem
                    postępowania (art. 491¹⁰ ust. 2a PrUp), a zatajenie majątku lub
                    przychodów w trakcie planu — uchyleniem planu spłaty i brakiem
                    umorzenia długów (art. 491²⁰ PrUp). Pomagamy przygotować kompletny
                    i rzetelnie opracowany wniosek.
                  </p>

                  <ul className="space-y-2.5 mb-7">
                    {[
                      "Analiza sytuacji finansowej i ocena, czy spełniasz przesłanki art. 11 PrUp",
                      "Kompletny wniosek z uzasadnieniem okoliczności niewypłacalności",
                      "Rzetelny spis wierzycieli z adresami i kwotami każdej wierzytelności",
                      "Spis majątku z wyceną — razem z dokumentacją źródłową",
                      "Wskazanie właściwego sądu rejonowego i instrukcja złożenia w KRZ",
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
                    href="/zgloszenie?category=inne"
                    className="inline-flex items-center gap-2 px-7 py-3.5 rounded-[var(--radius-button)] font-semibold text-white transition-colors shadow-md text-sm"
                    style={{ background: "var(--color-brand-primary)" }}
                  >
                    Przygotuj wniosek o upadłość od {NAJTANSZY_PAKIET.price} zł netto
                    <ArrowRight size={16} />
                  </Link>
                  <p
                    className="text-xs mt-3"
                    style={{ color: "var(--color-text-muted)" }}
                  >
                    Kompletny wniosek ze spisem wierzycieli i majątku · Płatność po wycenie
                  </p>
                </section>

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
                        Odzyskaj finansowy spokój
                      </span>
                    </div>
                    <h3
                      className="text-xl font-bold mb-3 leading-snug"
                      style={{
                        fontFamily: "var(--font-display)",
                        color: "var(--color-text-light)",
                      }}
                    >
                      Wniosek o upadłość konsumencką
                    </h3>
                    <p
                      className="text-sm leading-relaxed mb-5"
                      style={{ color: "var(--color-text-light-secondary)" }}
                    >
                      Opisz swoje długi, wgraj dokumenty. Kompletny wniosek
                      gotowy do złożenia w KRZ — od {NAJTANSZY_PAKIET.price} zł netto.
                    </p>
                    <Link
                      href="/zgloszenie?category=inne"
                      className="flex items-center justify-center gap-2 w-full px-5 py-3 rounded-[var(--radius-button)] font-semibold text-white text-sm transition-all hover:scale-[1.02]"
                      style={{ background: "var(--color-brand-gold-dark)" }}
                    >
                      Złóż sprawę online
                      <ArrowRight size={15} />
                    </Link>
                    <div
                      className="mt-4 pt-4 border-t"
                      style={{ borderColor: "rgba(255,255,255,0.06)" }}
                    >
                      <ul className="space-y-1.5">
                        {[
                          "Spis wierzycieli i majątku",
                          "Uzasadnienie zgodne z art. 491² PrUp",
                          "Gotowe do złożenia w KRZ",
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

        {/* ── FINAL CTA ──────────────────────────────────────── */}
        <section
          className="py-16"
          style={{ background: "var(--color-bg-hero)" }}
        >
          <div className="mx-auto max-w-3xl px-6 text-center">
            <div
              className="inline-flex items-center gap-2 mb-4 px-3 py-1 rounded-full text-xs font-semibold"
              style={{
                background: "rgba(174,138,56,0.12)",
                color: "var(--color-brand-gold)",
              }}
            >
              <Landmark size={12} />
              Druga szansa finansowa
            </div>
            <h2
              className="text-3xl md:text-4xl font-bold font-display mb-5 leading-tight"
              style={{
                fontFamily: "var(--font-display)",
                color: "var(--color-text-light)",
              }}
            >
              Gotowy, by wyjść ze spirali zadłużenia?
            </h2>
            <p
              className="text-base leading-relaxed mb-8"
              style={{ color: "var(--color-text-light-secondary)" }}
            >
              Pomożemy Ci ocenić, czy spełniasz przesłanki upadłości i
              przygotujemy kompletny wniosek ze spisem wierzycieli i majątku —
              gotowy do złożenia w Krajowym Rejestrze Zadłużonych. Wszystko
              transparentnie, online, bez ukrytych opłat.
            </p>
            <Link
              href="/zgloszenie?category=inne"
              className="inline-flex items-center gap-2 px-8 py-4 rounded-[var(--radius-button)] font-semibold text-white text-base transition-all shadow-md hover:scale-[1.02]"
              style={{ background: "var(--color-brand-gold-dark)" }}
            >
              Przygotuj wniosek od {NAJTANSZY_PAKIET.price} zł netto
              <ArrowRight size={18} />
            </Link>
          </div>
        </section>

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

        <SekcjaFaq pytania={faqSchema.mainEntity} />
      </main>
      <ZastrzezeniePrawne />
      <PrzepisyPoradnika slug="upadlosc-konsumencka" />
      <Footer />
    </>
  );
}
