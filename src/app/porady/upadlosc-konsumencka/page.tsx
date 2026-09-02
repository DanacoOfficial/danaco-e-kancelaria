import type { Metadata } from "next";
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
import { breadcrumbSchema } from "@/lib/schema";
import SekcjaFaq from "@/components/seo/SekcjaFaq";

/* ─── METADATA ───────────────────────────────────────────────── */

export const metadata: Metadata = {
  title:
    "Upadłość konsumencka — jak ogłosić bankructwo i wyjść z długów — e-kancelaria.app",
  description:
    "Upadłość konsumencka krok po kroku: przesłanki, wniosek za 30 zł, rola syndyka, plan spłaty 3 lata, długi niepodlegające umorzeniu. Praktyczny przewodnik po Prawie upadłościowym.",
  keywords: [
    "upadłość konsumencka",
    "bankructwo osoby fizycznej",
    "oddłużenie",
    "wniosek o upadłość",
    "plan spłaty wierzycieli",
    "syndyk masy upadłości",
    "art. 491 Prawa upadłościowego",
    "Krajowy Rejestr Zadłużonych",
  ],
  alternates: {
    canonical: "https://e-kancelaria.app/porady/upadlosc-konsumencka",
  },
  openGraph: {
    title:
      "Upadłość konsumencka — jak ogłosić bankructwo i wyjść z długów",
    description:
      "Przewodnik praktyka: przesłanki upadłości, wniosek, syndyk, plan spłaty, długi nieumarzane. Wszystko zgodnie z Prawem upadłościowym.",
    url: "https://e-kancelaria.app/porady/upadlosc-konsumencka",
    siteName: "e-kancelaria.app",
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
      "Wniosek za 30 zł, syndyk, plan spłaty, oddłużenie. Cała procedura krok po kroku.",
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
  dateModified: new Date().toISOString(),
  author: {
    "@type": "Organization",
    name: "Zespół e-kancelaria.app",
    url: "https://e-kancelaria.app",
  },
  publisher: {
    "@type": "Organization",
    name: "e-kancelaria.app",
    url: "https://e-kancelaria.app",
    logo: {
      "@type": "ImageObject",
      url: "https://e-kancelaria.app/og-image.png",
    },
  },
  mainEntityOfPage: {
    "@type": "WebPage",
    "@id": "https://e-kancelaria.app/porady/upadlosc-konsumencka",
  },
  image: "https://e-kancelaria.app/og-image.png",
  keywords:
    "upadłość konsumencka, bankructwo, oddłużenie, syndyk, plan spłaty, Prawo upadłościowe, art. 491 PrUp",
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
        text: "Opłata sądowa od wniosku konsumenta o ogłoszenie upadłości wynosi 30 zł (art. 76a ustawy o kosztach sądowych w sprawach cywilnych). Koszty syndyka i samego postępowania (zwykle 2 000-7 000 zł) są co do zasady pokrywane z masy upadłości albo - gdy tej brak - tymczasowo przez Skarb Państwa. Wynagrodzenie profesjonalnego pełnomocnika to zwykle 2 000-5 000 zł.",
      },
    },
    {
      "@type": "Question",
      name: "Czy po reformie z 2020 r. każdy dłużnik może ogłosić upadłość?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Nowelizacja z 24 marca 2020 r. znacznie zliberalizowała przesłanki - obecnie sąd ogłasza upadłość także wobec dłużników, którzy doprowadzili do niewypłacalności umyślnie lub wskutek rażącego niedbalstwa. Ich sytuacja jest oceniana dopiero na etapie ustalania planu spłaty, który może trwać do 7 lat zamiast standardowych 3. Sąd nadal oddali wniosek, jeżeli wobec dłużnika w ostatnich 10 latach toczyło się już postępowanie upadłościowe zakończone umorzeniem zobowiązań.",
      },
    },
    {
      "@type": "Question",
      name: "Jakie długi nie zostaną umorzone w upadłości konsumenckiej?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Zgodnie z art. 491(21) Prawa upadłościowego umorzeniu nie podlegają: alimenty, renty odszkodowawcze z tytułu uszkodzenia ciała lub rozstroju zdrowia, orzeczone przez sąd kary grzywny, obowiązek naprawienia szkody i zadośćuczynienia z przestępstwa lub wykroczenia, a także zobowiązania z umyślnego czynu niedozwolonego oraz z tytułu nawiązki lub świadczenia pieniężnego orzeczonego przez sąd karny.",
      },
    },
  ],
};

/* ─── RELATED ARTICLES ────────────────────────────────────────────── */

const relatedArticles = [
  {
    slug: "windykacja-jak-sie-bronic",
    title: "Windykacja — jak się bronić przed firmą windykacyjną",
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
  { id: "oddalenie", label: "Kiedy sąd oddali wniosek?" },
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
                Po reformie z 24 marca 2020 r. procedura jest dostępna
                dla znacznie szerszego kręgu dłużników — tłumaczymy krok po kroku,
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
                    Jego podstawę prawną stanowią art. 491¹–491²² ustawy z 28 lutego 2003 r.
                    — Prawo upadłościowe (dalej: PrUp). Zgodnie z art. 491¹ PrUp
                    przepisy te stosuje się do osób fizycznych, których niewypłacalność
                    nie wynika z prowadzenia działalności gospodarczej, a od 2020 r. — również
                    do byłych przedsiębiorców na zasadach zbliżonych do konsumentów.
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
                    Reforma z 24 marca 2020 r. (nowelizacja Prawa upadłościowego,
                    Dz.U. 2019 poz. 1802) w sposób istotny zliberalizowała dostęp do procedury.
                    Usunięto z przesłanek negatywnych sformułowanie, że sąd oddala wniosek,
                    jeżeli dłużnik doprowadził do swojej niewypłacalności umyślnie lub
                    wskutek rażącego niedbalstwa. Obecnie takie zachowanie nie blokuje
                    już ogłoszenia upadłości — jest natomiast brane pod uwagę przy ustalaniu
                    planu spłaty (może go wydłużyć do maksymalnie 7 lat).
                  </p>

                  <ul className="space-y-2.5">
                    {[
                      {
                        label: "Konsumencki charakter postępowania",
                        desc: "Dotyczy wyłącznie osób fizycznych — nie spółek, fundacji ani stowarzyszeń.",
                      },
                      {
                        label: "Dwa możliwe warianty wyjścia",
                        desc: "Plan spłaty wierzycieli (3 lata, wyjątkowo do 7) albo umorzenie natychmiastowe, bez planu spłaty.",
                      },
                      {
                        label: "Sąd gospodarczy (rejonowy)",
                        desc: "Zgodnie z art. 18 PrUp właściwość rzeczowa przypada sądowi rejonowemu — wydział gospodarczy dla spraw upadłościowych.",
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
                    domniemanie — brak zdolności trwający powyżej 3 miesięcy.
                  </p>
                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Drugie kryterium — zadłużenie przekraczające wartość majątku utrzymujące
                    się przez 24 miesiące — odnosi się co do zasady do osób prawnych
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
                        w ich wykonaniu przekracza trzy miesiące”. Przekroczenie
                        tego progu istotnie ułatwia wykazanie niewypłacalności
                        przed sądem.
                      </p>
                    </div>
                  </div>

                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Warto też pamiętać o uchwale Sądu Najwyższego z 25 czerwca 2021 r.,
                    III CZP 50/21, w której SN podkreślił, że ocena niewypłacalności
                    musi uwzględniać całokształt sytuacji dłużnika — w tym zobowiązania
                    warunkowe oraz przewidywane wpływy. Samo czasowe obniżenie dochodów
                    nie przesądza jeszcze o niewypłacalności, jeżeli realnie można oczekiwać
                    powrotu do płynności w rozsądnej perspektywie.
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
                        desc: "Art. 491² ust. 2 PrUp: wierzyciel może złożyć wniosek wyłącznie wobec osoby fizycznej, która prowadziła działalność gospodarczą i od jej zakończenia nie minął rok.",
                      },
                      {
                        label: "Przedstawiciel ustawowy",
                        desc: "Rodzic, opiekun lub kurator — w imieniu osoby małoletniej albo ubezwłasnowolnionej.",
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
                    <strong>Przykład z praktyki.</strong> Pani Anna z Gdańska prowadziła
                    niewielką pracownię krawiecką, która zakończyła działalność
                    w 2023 r. Pozostało jej 380 tys. zł długu — kredyty obrotowe,
                    ZUS, dwie karty kredytowe i leasing maszyny hafciarskiej.
                    Po roku od wykreślenia z CEIDG złożyła wniosek o upadłość konsumencką.
                    Sąd, analizując stan niewypłacalności, ustalił, że od 18 miesięcy
                    nie obsługiwała zobowiązań — domniemanie z art. 11 ust. 1a PrUp
                    zostało wielokrotnie przekroczone. Upadłość ogłoszono w ciągu 6 tygodni.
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
                    Wymagania formalne wniosku reguluje art. 491² PrUp. Od grudnia 2021 r.
                    wniosek konsumenta składany jest <strong>wyłącznie za pośrednictwem
                    Krajowego Rejestru Zadłużonych (KRZ)</strong> — na urzędowym formularzu
                    w systemie teleinformatycznym Ministerstwa Sprawiedliwości.
                    Papierowe pisma wniesione poza KRZ nie wywołują skutków procesowych.
                  </p>

                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    <strong>Właściwość sądu.</strong> Zgodnie z art. 18 i art. 19 ust. 1b PrUp
                    sprawy o upadłość konsumencką rozpoznaje sąd rejonowy — wydział
                    gospodarczy dla spraw upadłościowych i restrukturyzacyjnych,
                    właściwy dla miejsca zwykłego pobytu dłużnika.
                  </p>

                  <p
                    className="text-base leading-relaxed mb-3"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    <strong>Obligatoryjna treść wniosku (art. 491² PrUp):</strong>
                  </p>
                  <ul className="space-y-2.5 mb-5">
                    {[
                      {
                        label: "Dane dłużnika",
                        desc: "Imię, nazwisko, PESEL, NIP (jeżeli dłużnik go posiadał), adres zamieszkania.",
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
                        desc: "Hipoteki, zastawy, przewłaszczenia — z datami ustanowienia.",
                      },
                      {
                        label: "Oświadczenie o prawdziwości danych",
                        desc: "Pod rygorem odpowiedzialności karnej za złożenie fałszywego oświadczenia (art. 233 § 6 KK).",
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
                    <strong>Opłata sądowa — 30 zł.</strong> Zgodnie z art. 76a ustawy
                    z 28 lipca 2005 r. o kosztach sądowych w sprawach cywilnych,
                    opłata od wniosku konsumenta o ogłoszenie upadłości jest stała
                    i wynosi 30 zł — niezależnie od wysokości długu. To jedna
                    z najtańszych opłat w całym systemie sądownictwa cywilnego
                    i ma służyć zwiększeniu dostępności procedury.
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
                    {" "}ze spisem wierzycieli i spisem majątku — od 99 zł.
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
                    dłużnik traci prawo zarządu, korzystania i rozporządzania swoim
                    majątkiem, który staje się <strong>masą upadłości</strong> (art. 61 PrUp).
                    Nad masą obejmuje kontrolę <strong>syndyk</strong> — niezależna osoba
                    z licencją doradcy restrukturyzacyjnego, wyznaczona przez sąd
                    w postanowieniu o ogłoszeniu upadłości.
                  </p>

                  <div className="space-y-5 mb-6">
                    {[
                      {
                        num: "01",
                        title: "Wyznaczenie syndyka i obwieszczenie",
                        desc: "Sąd w postanowieniu o ogłoszeniu upadłości wskazuje syndyka i określa sposób prowadzenia postępowania (uproszczony lub pełny). Obwieszczenie publikowane jest w Krajowym Rejestrze Zadłużonych.",
                      },
                      {
                        num: "02",
                        title: "Zgłoszenie wierzytelności — 30 dni",
                        desc: "Wierzyciele mają 30 dni od dnia obwieszczenia na zgłoszenie wierzytelności bezpośrednio syndykowi (przez KRZ). Po tym terminie można zgłaszać, ale dodatkowo ponosząc koszty ich uznania.",
                      },
                      {
                        num: "03",
                        title: "Sporządzenie listy wierzytelności",
                        desc: "Syndyk weryfikuje zgłoszenia i sporządza listę. Dłużnik oraz wierzyciele mogą wnieść sprzeciw w terminie 2 tygodni od ogłoszenia listy w KRZ.",
                      },
                      {
                        num: "04",
                        title: "Likwidacja majątku",
                        desc: "Syndyk sprzedaje składniki masy upadłości (nieruchomości — zwykle w drodze przetargu, ruchomości — w sposób najkorzystniejszy). Z masy wyłączone są: przedmioty codziennego użytku niezbędne dłużnikowi i jego rodzinie (art. 691 KPC oraz art. 63 PrUp), narzędzia pracy zarobkowej, środki na zaspokojenie jednomiesięcznych potrzeb.",
                      },
                      {
                        num: "05",
                        title: "Podział funduszów masy",
                        desc: "Zgodnie z kolejnością zaspokojenia z art. 342 PrUp: koszty postępowania, alimenty, należności pracownicze, wierzytelności zabezpieczone rzeczowo, wierzytelności publicznoprawne, wierzytelności zwykłe, wierzytelności z tytułu odsetek za opóźnienie.",
                      },
                      {
                        num: "06",
                        title: "Ustalenie planu spłaty lub umorzenie",
                        desc: "Po wykonaniu planu likwidacyjnego sąd ustala plan spłaty wierzycieli albo — przy braku zdolności do spłat — umarza zobowiązania bez planu spłaty (szerzej: sekcja 6).",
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
                    masy wchodzi nieruchomość służąca zaspokojeniu potrzeb mieszkaniowych
                    dłużnika i jego rodziny, art. 491¹³ PrUp nakazuje syndykowi
                    wydzielić z ceny uzyskanej ze sprzedaży kwotę odpowiadającą czynszowi
                    najmu lokalu o zbliżonym metrażu na okres od 12 do 24 miesięcy.
                    Dzięki temu upadłość nie zostawia dłużnika od razu bez dachu nad głową.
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
                    art. 491¹⁴–491¹⁶ PrUp. Sąd po ukończeniu likwidacji majątku
                    wydaje postanowienie, w którym ustala okres spłaty, wysokość
                    comiesięcznych rat przypadających każdemu z wierzycieli oraz
                    zasady modyfikacji planu w razie zmiany sytuacji dłużnika.
                  </p>

                  <p
                    className="text-base leading-relaxed mb-3"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    <strong>Standardowy okres planu: do 3 lat (art. 491¹⁵ PrUp).</strong>{" "}
                    Sąd ustala wysokość rat stosownie do:
                  </p>
                  <ul className="space-y-2.5 mb-5">
                    {[
                      "Możliwości zarobkowych dłużnika (wiek, wykształcenie, zawód, rynek pracy).",
                      "Konieczności utrzymania dłużnika i osób pozostających na jego utrzymaniu, w tym ich potrzeb mieszkaniowych.",
                      "Wysokości niezaspokojonych wierzytelności.",
                      "Realności wykonania planu spłaty (ustalone raty nie mogą być wyższe niż realne możliwości dłużnika).",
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
                        To bezpośrednia konsekwencja liberalizacji z 2020 r. —
                        niedbalstwo już nie blokuje upadłości, ale przedłuża oddłużenie.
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
                    majątkowe powyżej przeciętnego miesięcznego wynagrodzenia.
                    Uchybienia obowiązkom mogą skutkować umorzeniem postępowania
                    i przywróceniem wszystkich długów.
                  </p>

                  <p
                    className="text-base leading-relaxed"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    <strong>Zmiana planu spłaty.</strong> Jeżeli sytuacja finansowa
                    dłużnika zmieni się — istotnie pogorszy lub polepszy — każda
                    ze stron (dłużnik lub wierzyciel) może wystąpić z wnioskiem
                    o zmianę planu (art. 491¹⁹ PrUp). Sąd może wówczas zmniejszyć
                    lub zwiększyć raty, a w skrajnych wypadkach — uchylić plan.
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
                    Art. 491¹⁴ᵃ PrUp przewiduje najkorzystniejszy wariant dla dłużnika —
                    <strong> umorzenie zobowiązań bez ustalania planu spłaty</strong>.
                    Stosuje się go, jeżeli osobista sytuacja dłużnika w oczywisty sposób
                    wskazuje, że <em>nie ma on zdolności do dokonywania jakichkolwiek
                    spłat w ramach planu spłaty wierzycieli</em>. Postanowienie ma charakter
                    natychmiastowy — długi (z zastrzeżeniem sekcji 7) znikają od razu,
                    bez wieloletniego harmonogramu.
                  </p>

                  <p
                    className="text-base leading-relaxed mb-3"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    <strong>W praktyce wariant ten stosują sądy wobec:</strong>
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
                        desc: "Jeżeli koszty leczenia i opieki pochłaniają cały dochód; tu często sąd zasięga opinii lekarza lub MOPS.",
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
                    Warto zauważyć, że Sąd Najwyższy w postanowieniu z 14 grudnia 2022 r.,
                    V CSK 274/22, podkreślił, iż brak zdolności do jakichkolwiek spłat musi
                    mieć charakter <strong>trwały</strong> — czasowe trudności finansowe
                    (np. krótkotrwałe bezrobocie) nie uzasadniają umorzenia bezpośredniego.
                    Sąd ma obowiązek ocenić perspektywy dłużnika w dłuższym horyzoncie.
                  </p>

                  <p
                    className="text-base leading-relaxed"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    <strong>Warunkowe umorzenie zobowiązań (art. 491¹⁶ PrUp).</strong>{" "}
                    Jeżeli brak zdolności do spłat wynika wyłącznie z przyczyn
                    przemijających, sąd może umorzyć zobowiązania warunkowo — na 5 lat.
                    W tym okresie dłużnik lub wierzyciel mogą żądać ustalenia
                    planu spłaty, jeżeli sytuacja się poprawi. Jeżeli po 5 latach
                    nic się nie zmieni — umorzenie staje się ostateczne.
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
                        desc: "Zarówno bieżące, jak i zaległe — obowiązek alimentacyjny wobec dziecka, małżonka czy rodzica pozostaje w pełnym zakresie.",
                      },
                      {
                        label: "Renty odszkodowawcze",
                        desc: "Z tytułu uszkodzenia ciała lub wywołania rozstroju zdrowia, a także z tytułu śmierci żywiciela.",
                      },
                      {
                        label: "Grzywny orzeczone przez sąd",
                        desc: "Kary grzywny i inne kary majątkowe zasądzone w sprawach karnych oraz w sprawach o wykroczenia.",
                      },
                      {
                        label: "Naprawienie szkody z przestępstwa i zadośćuczynienie",
                        desc: "Obowiązek naprawienia szkody oraz zadośćuczynienia za doznaną krzywdę, a także nawiązka i świadczenie pieniężne orzeczone przez sąd karny.",
                      },
                      {
                        label: "Zobowiązania z umyślnego czynu niedozwolonego",
                        desc: "Roszczenia pokrzywdzonego wobec sprawcy umyślnego deliktu (art. 415 KC) — np. pobicia, kradzieży, oszustwa.",
                      },
                      {
                        label: "Wierzytelności wierzyciela, którego dłużnik celowo nie ujawnił",
                        desc: "Art. 491²¹ ust. 1 PrUp — jeżeli dłużnik wiedząc o istnieniu wierzyciela, nie wymienił go w spisie, roszczenie tego wierzyciela nie zostaje umorzone.",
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
                    <strong>Przykład z praktyki.</strong> Pan Marek z Wrocławia zgromadził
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
                        desc: "Cały majątek dłużnika z chwilą ogłoszenia upadłości staje się masą upadłości (art. 61 PrUp). Rozporządzanie nim należy wyłącznie do syndyka.",
                      },
                      {
                        label: "Zajęcie wynagrodzenia",
                        desc: "Do masy wpada część pensji przekraczająca kwotę wolną od zajęcia (zgodnie z art. 63 ust. 1 PrUp w zw. z art. 87 Kodeksu pracy — zwykle pozostaje równowartość minimalnego wynagrodzenia).",
                      },
                      {
                        label: "Zakaz zaciągania zobowiązań bez zgody syndyka",
                        desc: "Nowe kredyty, leasingi, pożyczki, a nawet rozłożenie rachunku na raty — wymagają akceptacji syndyka; czynności dokonane bez zgody są bezskuteczne wobec masy.",
                      },
                      {
                        label: "Wpis do Krajowego Rejestru Zadłużonych (KRZ)",
                        desc: "KRZ jest jawnym, publicznym rejestrem — informacja o upadłości jest dostępna bez opłat dla każdego, również potencjalnych pracodawców i kontrahentów.",
                      },
                      {
                        label: "Ograniczenia w prowadzeniu działalności",
                        desc: "Przez okres postępowania dłużnik nie może pełnić funkcji członka zarządu spółki kapitałowej, rady nadzorczej, likwidatora ani prokurenta (art. 373 PrUp).",
                      },
                      {
                        label: "Zawieszenie egzekucji komorniczych",
                        desc: "Z mocy art. 146 PrUp postępowania egzekucyjne prowadzone wobec dłużnika ulegają zawieszeniu, a po uprawomocnieniu postanowienia o upadłości — umorzeniu. Środki zajęte po dniu upadłości trafiają do masy.",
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
                    <strong>Życie po upadłości.</strong> Po wykonaniu planu spłaty
                    (lub wydaniu postanowienia o umorzeniu bez planu) dłużnik odzyskuje
                    pełną zdolność do czynności prawnych. Wpis w KRZ pozostaje
                    widoczny jeszcze przez 10 lat, co może utrudniać dostęp do kredytów,
                    ale nie blokuje zatrudnienia ani prowadzenia działalności gospodarczej.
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
                    Kiedy sąd oddali wniosek?
                  </h2>

                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Po reformie z 2020 r. lista negatywnych przesłanek upadłości została
                    istotnie skrócona. Art. 491⁴ PrUp w aktualnym brzmieniu przewiduje
                    oddalenie wniosku tylko w ściśle określonych sytuacjach — znacznie
                    węższych niż przed nowelizacją.
                  </p>

                  <ul className="space-y-2.5 mb-5">
                    {[
                      {
                        label: "Postępowanie w ciągu ostatnich 10 lat",
                        desc: "Wobec dłużnika w okresie 10 lat przed dniem złożenia wniosku toczyło się już postępowanie upadłościowe konsumenckie, jeżeli zostało umorzone z innych przyczyn niż na wniosek dłużnika (art. 491⁴ ust. 2 pkt 1 PrUp).",
                      },
                      {
                        label: "Wcześniejsze umorzenie zobowiązań",
                        desc: "W 10 lat poprzedzających wniosek ustalono dla dłużnika plan spłaty, który został uchylony, albo umorzono jego zobowiązania bez ustalenia planu — z wyjątkiem, gdy do niewypłacalności lub zwiększenia jej stopnia doszło pomimo dochowania należytej staranności.",
                      },
                      {
                        label: "Czynności z pokrzywdzeniem wierzycieli",
                        desc: "W 10 lat poprzedzających wniosek czynność dłużnika została prawomocnie uznana za dokonaną z pokrzywdzeniem wierzycieli (skarga pauliańska, art. 527 KC).",
                      },
                      {
                        label: "Podanie nieprawdziwych danych",
                        desc: "Dane podane przez dłużnika we wniosku są niezgodne z prawdą lub niezupełne — chyba że niezgodność ma charakter nieistotny.",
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
                    <strong>Co zniknęło po reformie 2020 r.?</strong> Wcześniej sąd oddalał wniosek, jeżeli
                    dłużnik doprowadził do niewypłacalności umyślnie lub wskutek rażącego niedbalstwa.
                    Ten zapis <em>wykreślono</em>. Zachowanie takie nie blokuje już upadłości — wpływa
                    jedynie na długość planu spłaty (do 84 miesięcy, szerzej: sekcja 5).
                    To fundamentalna zmiana: osoby, które „zbytnio się wyszalały” z kredytami,
                    mogą obecnie skutecznie ubiegać się o oddłużenie.
                  </p>

                  <p
                    className="text-base leading-relaxed"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    <strong>Klauzula względów słuszności.</strong> Art. 491⁴ ust. 2 PrUp
                    dopuszcza ogłoszenie upadłości mimo wystąpienia przesłanki negatywnej,
                    jeżeli przeprowadzenie postępowania jest uzasadnione <em>względami
                    słuszności lub względami humanitarnymi</em>. Tę klauzulę stosuje się
                    w sprawach losowych — ciężka choroba, przemoc domowa, katastrofa naturalna.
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
                    finansowo. W stosunku do rozwodu (600 zł) czy sprawy spadkowej
                    wymagającej wyceny, opłaty sądowe są symboliczne. Dłużnik powinien
                    jednak realistycznie zaplanować koszty okołoproceduralne.
                  </p>

                  <ul className="space-y-2.5 mb-5">
                    {[
                      {
                        label: "Opłata sądowa od wniosku — 30 zł",
                        desc: "Art. 76a ustawy o kosztach sądowych w sprawach cywilnych — kwota stała niezależna od wysokości zadłużenia.",
                      },
                      {
                        label: "Opłaty w KRZ",
                        desc: "Korzystanie z systemu Krajowego Rejestru Zadłużonych jest bezpłatne; podstawowe przeglądanie i zgłoszenia wierzytelności nie generują kosztów.",
                      },
                      {
                        label: "Wynagrodzenie syndyka",
                        desc: "Zwykle 2 000–7 000 zł — pokrywane w pierwszej kolejności z masy upadłości. Gdy masy brak, koszty tymczasowo pokrywa Skarb Państwa (art. 491⁷ PrUp), a dłużnik spłaca je w ramach planu spłaty.",
                      },
                      {
                        label: "Wynagrodzenie pełnomocnika",
                        desc: "Adwokat lub radca prawny: 2 000–5 000 zł za sporządzenie wniosku i reprezentację. Opcjonalne, ale przy większej liczbie wierzycieli (20+), skomplikowanym majątku lub byłej działalności gospodarczej — praktycznie nieodzowne.",
                      },
                      {
                        label: "Koszty zawiadomień i doręczeń",
                        desc: "Kilkaset złotych — pokrywane z masy upadłości.",
                      },
                      {
                        label: "Ewentualne opłaty od zażaleń i apelacji",
                        desc: "200 zł od zażalenia na postanowienie w przedmiocie ogłoszenia upadłości (art. 75 ust. 1 UKSC).",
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
                    łączne koszty to zwykle 2 500–6 000 zł — z czego 30 zł pokrywa
                    dłużnik od razu, a reszta (syndyk) rozłożona jest w czasie w planie spłaty.
                    W zestawieniu z umarzanymi kwotami długu sięgającymi nierzadko
                    kilkuset tysięcy złotych — koszt jest marginalny.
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
                    style={{ color: "var(--color-brand-gold)" }}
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
                    pełny. Braki formalne lub zatajone informacje mogą zakończyć się
                    oddaleniem wniosku albo — co gorsza — wyrokiem odmawiającym umorzenia
                    po 3 latach pracy. Pomagamy przygotować wniosek, który przejdzie
                    weryfikację sądu.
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
                    Przygotuj wniosek o upadłość od 99 zł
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
                      gotowy do złożenia w KRZ — od 99 zł.
                    </p>
                    <Link
                      href="/zgloszenie?category=inne"
                      className="flex items-center justify-center gap-2 w-full px-5 py-3 rounded-[var(--radius-button)] font-semibold text-white text-sm transition-all hover:scale-[1.02]"
                      style={{ background: "var(--color-brand-gold)" }}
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
                      style={{ color: "var(--color-brand-gold)" }}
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
              style={{ background: "var(--color-brand-gold)" }}
            >
              Przygotuj wniosek od 99 zł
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
      <Footer />
    </>
  );
}
