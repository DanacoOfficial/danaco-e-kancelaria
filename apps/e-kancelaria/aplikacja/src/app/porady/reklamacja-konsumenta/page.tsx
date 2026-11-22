// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { NAJTANSZY_PAKIET } from "@/data/plans";
import { tytulZMarka } from "../tytul-z-marka";
import type { Metadata } from "next";
import { dataStrony } from "@/lib/daty-zmian";
import { HASLO_CZASU_ANALIZY } from "@/data/czas-realizacji";
import Link from "next/link";
import {
  Clock,
  Tag,
  Calendar,
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  Scale,
  FileText,
  Gavel,
  ChevronRight,
} from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import PrzepisyPoradnika from "@/components/seo/PrzepisyPoradnika";
import ZastrzezeniePrawne from "@/components/ZastrzezeniePrawne";
import AnimacjaMarki from "@/components/media/AnimacjaMarki";
import FilmPoradnika from "@/components/media/FilmPoradnika";
import { animacje, filmyPoradnikow } from "@/data/media";
import { breadcrumbSchema, ORGANIZACJA_ID } from "@/lib/schema";

/* ─── METADATA ──────────────────────────────────────────────────────────── */

export const metadata: Metadata = {
  title: { absolute: tytulZMarka("Reklamacja towaru i zwrot — jak złożyć reklamację") },
  description:
    "Dowiedz się, jak skutecznie złożyć reklamację towaru. Rękojmia, gwarancja, prawa konsumenta, terminy i gotowe pismo reklamacyjne w kilka minut.",
  keywords: [
    "reklamacja towaru",
    "jak złożyć reklamację",
    "rękojmia a gwarancja",
    "reklamacja konsumencka",
    "prawa konsumenta reklamacja",
    "reklamacja bez paragonu",
    "termin reklamacji 14 dni",
  ],
  alternates: {
    canonical: "https://e-kancelaria.app/porady/reklamacja-konsumenta",
  },
  openGraph: {
    title: "Reklamacja towaru — jak skutecznie złożyć",
    description:
      "Rękojmia czy gwarancja? Poznaj swoje prawa konsumenta i złóż skuteczną reklamację. Gotowe pismo w kilka minut.",
    url: "https://e-kancelaria.app/porady/reklamacja-konsumenta",
    siteName: "e-kancelaria.app — Kancelaria pomocy prawnej online",
    locale: "pl_PL",
    type: "article",
    images: [
      {
        url: "https://e-kancelaria.app/og-image.png",
        width: 1200,
        height: 630,
        alt: "Reklamacja towaru — jak skutecznie złożyć",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Reklamacja towaru — jak skutecznie złożyć",
    description:
      "Rękojmia, gwarancja, terminy. Krok po kroku. Gotowe pismo reklamacyjne.",
    images: ["https://e-kancelaria.app/og-image.png"],
  },
};

/* ─── JSON-LD SCHEMA ────────────────────────────────────────────────────── */

const articleSchema = {
  "@context": "https://schema.org",
  "@type": "Article",
  headline: "Reklamacja towaru — jak skutecznie złożyć",
  description:
    "Dowiedz się, jak skutecznie złożyć reklamację towaru. Rękojmia, gwarancja, prawa konsumenta, terminy i gotowe pismo reklamacyjne w kilka minut.",
  datePublished: "2026-04-16T00:00:00+02:00",
  dateModified: dataStrony("/porady/reklamacja-konsumenta"),
  author: {
    "@type": "Organization",
    name: "Zespół e-kancelaria.app",
    url: "https://e-kancelaria.app",
  },
  publisher: { "@id": ORGANIZACJA_ID },
  mainEntityOfPage: {
    "@type": "WebPage",
    "@id": "https://e-kancelaria.app/porady/reklamacja-konsumenta",
  },
  image: "https://e-kancelaria.app/og-image.png",
  keywords:
    "reklamacja towaru, rękojmia a gwarancja, prawa konsumenta, reklamacja bez paragonu",
  articleSection: "Prawo konsumenckie",
  inLanguage: "pl",
};

const breadcrumbs = breadcrumbSchema([
  { name: "Start", url: "/" },
  { name: "Porady prawne", url: "/porady" },
  { name: "Reklamacja konsumenta", url: "/porady/reklamacja-konsumenta" },
]);

const faqSchema = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: [
    {
      "@type": "Question",
      name: "Ile czasu ma sprzedawca na rozpatrzenie reklamacji?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Przedsiębiorca jest obowiązany udzielić odpowiedzi na reklamację konsumenta w terminie 14 dni od dnia jej otrzymania. Jeżeli nie udzieli odpowiedzi w tym terminie, uważa się, że uznał reklamację (art. 7a ustawy o prawach konsumenta).",
      },
    },
    {
      "@type": "Question",
      name: "Czy mogę reklamować bez paragonu?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Tak. Przepisy o niezgodności towaru z umową (art. 43a-43g ustawy o prawach konsumenta) nie uzależniają uprawnień konsumenta od okazania paragonu. Paragon nie jest jedynym dowodem zakupu - transakcję można wykazać także m.in. wyciągiem z konta bankowego, e-mailem z potwierdzeniem zamówienia, zeznaniem świadka, a nawet zdjęciem paragonu.",
      },
    },
    {
      "@type": "Question",
      name: "Jak długo obowiązuje rękojmia?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Przedsiębiorca odpowiada za niezgodność towaru z umową istniejącą w chwili dostarczenia i ujawnioną w ciągu dwóch lat od dostarczenia towaru konsumentowi (art. 43c ust. 1 ustawy o prawach konsumenta). W przypadku wad nieruchomości sprzedawca odpowiada z tytułu rękojmi, jeżeli wada zostanie stwierdzona przed upływem pięciu lat od dnia wydania nieruchomości kupującemu (art. 568 § 1 Kodeksu cywilnego).",
      },
    },
  ],
};

/* ─── RELATED ARTICLES ──────────────────────────────────────────────────── */

const relatedArticles = [
  {
    slug: "analiza-umowy-online",
    title: "Analiza umowy online — na co uważać",
    category: "Umowy",
    readTime: "5 min",
    Icon: FileText,
  },
  {
    slug: "odszkodowanie-za-wypadek",
    title: "Odszkodowanie za wypadek — ile i jak",
    category: "Odszkodowania",
    readTime: "6 min",
    Icon: Scale,
  },
  {
    slug: "sprzeciw-od-nakazu-zaplaty",
    title: "Jak napisać sprzeciw od nakazu zapłaty",
    category: "Nakaz zapłaty",
    readTime: "8 min",
    Icon: Gavel,
  },
];

/* ─── TOC DATA ──────────────────────────────────────────────────────────── */

const tocItems = [
  { id: "rekojmia-vs-gwarancja", label: "Rękojmia vs gwarancja" },
  { id: "twoje-prawa", label: "Twoje prawa jako konsumenta" },
  { id: "krok-po-kroku", label: "Jak złożyć reklamację — krok po kroku" },
  { id: "odmowa-reklamacji", label: "Co zrobić, gdy sprzedawca odmawia" },
  { id: "najczestsze-bledy", label: "Najczęstsze błędy" },
  { id: "jak-pomozemy", label: "Jak e-kancelaria.app może pomóc?" },
];

/* ─── PAGE ──────────────────────────────────────────────────────────────── */

export default function ReklamacjaKonsumentaPage() {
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

        {/* ── ARTICLE HERO ─────────────────────────────────────────────── */}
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
                Reklamacja konsumenta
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
                  Prawo konsumenckie
                </span>
                <span
                  className="flex items-center gap-1.5 text-sm"
                  style={{ color: "var(--color-text-light-muted)" }}
                >
                  <Clock size={14} />
                  5 min czytania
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
                Reklamacja towaru — jak skutecznie złożyć
              </h1>

              <p
                className="text-lg leading-relaxed"
                style={{ color: "var(--color-text-light-secondary)" }}
              >
                Kupiony produkt okazał się wadliwy? Masz{" "}
                <strong style={{ color: "var(--color-brand-gold)" }}>
                  prawo do reklamacji
                </strong>{" "}
                niezależnie od tego, czy posiadasz paragon. Ten artykuł wyjaśni
                Ci różnicę między rękojmią a gwarancją, Twoje uprawnienia jako
                konsumenta i jak krok po kroku złożyć skuteczną reklamację.
              </p>
            </div>
          </div>
        </header>

        {/* ── ARTICLE BODY + SIDEBAR ───────────────────────────────────── */}
        <div
          className="py-16"
          style={{ background: "var(--color-bg-page)" }}
        >
          <div className="mx-auto max-w-[var(--container-wide)] px-6">
            <div className="flex flex-col lg:flex-row gap-12 lg:gap-16">

              {/* ── MAIN CONTENT ─────────────────────────────────────── */}
              <article className="flex-1 min-w-0 max-w-3xl">
                <FilmPoradnika film={filmyPoradnikow["reklamacja-konsumenta"]} className="mt-0 mb-12" />

                {/* SECTION 1 — Rękojmia vs gwarancja */}
                <section id="rekojmia-vs-gwarancja" className="mb-12 scroll-mt-32">
                  <h2
                    className="text-3xl md:text-4xl font-bold font-display mb-5"
                    style={{
                      fontFamily: "var(--font-display)",
                      color: "var(--color-text-primary)",
                    }}
                  >
                    Rękojmia vs gwarancja
                  </h2>
                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Polskie prawo przewiduje dwa niezależne tryby dochodzenia
                    roszczeń w przypadku wadliwego towaru:{" "}
                    <strong style={{ color: "var(--color-text-primary)" }}>
                      rękojmię
                    </strong>{" "}
                    i{" "}
                    <strong style={{ color: "var(--color-text-primary)" }}>
                      gwarancję
                    </strong>
                    . Choć w codziennym języku te pojęcia bywają używane
                    zamiennie, w sensie prawnym różnią się fundamentalnie —
                    zarówno co do podstawy prawnej, jak i zakresu ochrony
                    konsumenta.
                  </p>
                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    <strong style={{ color: "var(--color-text-primary)" }}>
                      Rękojmia
                    </strong>{" "}
                    (odpowiedzialność za niezgodność towaru z umową) to instytucja
                    ustawowa. W umowach z konsumentem dotyczących towarów (rzeczy
                    ruchomych) uprawnienia konsumenta reguluje ustawa o prawach
                    konsumenta (art. 43a i następne), a przepisów Kodeksu cywilnego
                    o rękojmi do takich umów nie stosuje się (art. 43a ust. 1 tej
                    ustawy). Przysługuje automatycznie — przedsiębiorca odpowiada za
                    niezgodność towaru z umową istniejącą w chwili dostarczenia
                    i ujawnioną w ciągu{" "}
                    <strong style={{ color: "var(--color-brand-gold-ink)" }}>
                      2 lat od dostarczenia towaru
                    </strong>
                    {" "}(art. 43c ust. 1). Nie wymaga żadnej dodatkowej umowy ani
                    dokumentu gwarancyjnego. Rękojmia obciąża zawsze sprzedawcę — to do
                    niego kierujesz reklamację, nawet jeśli wada wynika z błędu
                    producenta.
                  </p>
                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    <strong style={{ color: "var(--color-text-primary)" }}>
                      Gwarancja
                    </strong>{" "}
                    jest natomiast dobrowolnym zobowiązaniem gwaranta (najczęściej
                    producenta lub dystrybutora), określonym w oświadczeniu
                    gwarancyjnym. Jej zakres i warunki zależą od treści tego
                    oświadczenia (art. 577 § 1 Kodeksu cywilnego); jeżeli nie
                    zastrzeżono innego terminu, gwarancja trwa dwa lata od dnia
                    wydania rzeczy kupującemu (art. 577 § 4 KC). Gwarancja może być
                    krótsza lub dłuższa niż rękojmia i obejmować węższy lub szerszy
                    katalog wad.
                  </p>
                  <p
                    className="text-base leading-relaxed mb-6"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Co kluczowe:{" "}
                    <strong style={{ color: "var(--color-text-primary)" }}>
                      możesz korzystać z obu trybów niezależnie
                    </strong>
                    . Skorzystanie z gwarancji nie wyklucza rękojmi i odwrotnie
                    (art. 579 § 1 KC). Jeśli producent odrzuci gwarancję, możesz skierować
                    reklamację do sprzedawcy na podstawie rękojmi. To częsty
                    błąd konsumentów — rezygnacja z jednego trybu po odmowie w
                    drugim.
                  </p>

                  {/* Comparison table */}
                  <div
                    className="rounded-xl border overflow-hidden"
                    style={{
                      background: "var(--color-bg-surface)",
                      borderColor: "var(--color-border-subtle)",
                    }}
                  >
                    <div className="grid grid-cols-3 text-sm">
                      {/* Header */}
                      <div
                        className="p-4 font-semibold"
                        style={{
                          background: "var(--color-brand-50)",
                          color: "var(--color-brand-primary)",
                          borderBottom: "1px solid var(--color-border-subtle)",
                        }}
                      >
                        Cecha
                      </div>
                      <div
                        className="p-4 font-semibold"
                        style={{
                          background: "var(--color-brand-50)",
                          color: "var(--color-brand-primary)",
                          borderBottom: "1px solid var(--color-border-subtle)",
                        }}
                      >
                        Rękojmia
                      </div>
                      <div
                        className="p-4 font-semibold"
                        style={{
                          background: "var(--color-brand-50)",
                          color: "var(--color-brand-primary)",
                          borderBottom: "1px solid var(--color-border-subtle)",
                        }}
                      >
                        Gwarancja
                      </div>
                      {/* Rows */}
                      {[
                        ["Podstawa", "Ustawa (prawa konsumenta, K.C.)", "Oświadczenie gwarancyjne"],
                        ["Odpowiedzialny", "Sprzedawca", "Producent / gwarant"],
                        ["Okres", "2 lata (5 lat — wady nieruchomości)", "Wg gwaranta (domyślnie 2 lata)"],
                        ["Obowiązkowość", "Automatyczna", "Dobrowolna"],
                        ["Zakres", "Niezgodność towaru z umową", "Wg oświadczenia gwarancyjnego"],
                      ].map(([cecha, rekojmia, gwarancja], i) => (
                        <div key={i} className="contents">
                          <div
                            className="p-4"
                            style={{
                              color: "var(--color-text-primary)",
                              borderBottom: "1px solid var(--color-border-subtle)",
                            }}
                          >
                            {cecha}
                          </div>
                          <div
                            className="p-4"
                            style={{
                              color: "var(--color-text-secondary)",
                              borderBottom: "1px solid var(--color-border-subtle)",
                            }}
                          >
                            {rekojmia}
                          </div>
                          <div
                            className="p-4"
                            style={{
                              color: "var(--color-text-secondary)",
                              borderBottom: "1px solid var(--color-border-subtle)",
                            }}
                          >
                            {gwarancja}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </section>

                {/* SECTION 2 — Twoje prawa jako konsumenta */}
                <section id="twoje-prawa" className="mb-12 scroll-mt-32">
                  <h2
                    className="text-3xl md:text-4xl font-bold font-display mb-5"
                    style={{
                      fontFamily: "var(--font-display)",
                      color: "var(--color-text-primary)",
                    }}
                  >
                    Twoje prawa jako konsumenta
                  </h2>

                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Na mocy ustawy o prawach konsumenta (implementującej dyrektywę
                    towarową 2019/771) konsument dysponuje czterema głównymi
                    uprawnieniami w przypadku niezgodności towaru z umową
                    (art. 43d i art. 43e):
                  </p>

                  <div className="space-y-3 mb-6">
                    {[
                      {
                        label: "Naprawa towaru",
                        desc: "Przedsiębiorca dokonuje naprawy w rozsądnym czasie od chwili poinformowania go o niezgodności i bez nadmiernych niedogodności dla konsumenta. Koszty naprawy ponosi przedsiębiorca — w tym koszty opłat pocztowych, przewozu, robocizny i materiałów (art. 43d ust. 4).",
                      },
                      {
                        label: "Wymiana towaru na nowy",
                        desc: "Konsument może żądać wymiany towaru niezgodnego z umową. Przedsiębiorca może zamiast wymiany dokonać naprawy, jeżeli wymiana jest niemożliwa albo wymagałaby nadmiernych kosztów; gdy niemożliwe lub nadmiernie kosztowne są i naprawa, i wymiana, może odmówić doprowadzenia towaru do zgodności z umową (art. 43d ust. 2).",
                      },
                      {
                        label: "Obniżenie ceny",
                        desc: "Konsument może złożyć oświadczenie o obniżeniu ceny m.in. gdy przedsiębiorca odmówił doprowadzenia towaru do zgodności z umową, nie zrobił tego w rozsądnym czasie lub bez nadmiernych niedogodności albo niezgodność występuje nadal mimo prób naprawy. Obniżona cena musi pozostawać w takiej proporcji do ceny z umowy, w jakiej wartość towaru niezgodnego z umową pozostaje do wartości towaru zgodnego (art. 43e ust. 1–2).",
                      },
                      {
                        label: "Odstąpienie od umowy",
                        desc: "W takich samych sytuacjach konsument może złożyć oświadczenie o odstąpieniu od umowy, a przedsiębiorca zwraca cenę niezwłocznie, nie później niż w terminie 14 dni od dnia otrzymania towaru lub dowodu jego odesłania. Konsument nie może odstąpić od umowy, jeżeli niezgodność towaru z umową jest nieistotna; domniemywa się, że jest istotna (art. 43e ust. 1, 4 i 6).",
                      },
                    ].map((item, i) => (
                      <div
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
                      </div>
                    ))}
                  </div>

                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Ważną zasadą jest{" "}
                    <strong style={{ color: "var(--color-text-primary)" }}>
                      domniemanie istnienia niezgodności w chwili dostarczenia
                    </strong>{" "}
                    towaru. Oznacza to, że jeśli niezgodność ujawni się przed
                    upływem dwóch lat od dostarczenia towaru, domniemywa się, że
                    istniała już w chwili dostarczenia, o ile nie zostanie
                    udowodnione inaczej lub domniemania tego nie można pogodzić
                    ze specyfiką towaru albo charakterem niezgodności (art. 43c
                    ust. 1 ustawy o prawach konsumenta).
                  </p>

                  <p
                    className="text-base leading-relaxed mb-6"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Ustawa o prawach konsumenta posługuje się pojęciem{" "}
                    <strong style={{ color: "var(--color-text-primary)" }}>
                      niezgodności towaru z umową
                    </strong>{" "}
                    (art. 43b). Towar jest zgodny z umową, gdy zgodne z nią są
                    m.in. jego opis, rodzaj, ilość, jakość i funkcjonalność oraz
                    przydatność do szczególnego celu, o którym konsument
                    powiadomił przedsiębiorcę najpóźniej w chwili zawarcia umowy,
                    a który przedsiębiorca zaakceptował. Towar musi też nadawać się
                    do celów, do których zazwyczaj używa się towaru tego rodzaju,
                    mieć cechy typowe dla towaru tego rodzaju, których konsument
                    może rozsądnie oczekiwać (z uwzględnieniem publicznych zapewnień
                    przedsiębiorcy lub jego poprzedników prawnych, np. w reklamie),
                    oraz odpowiadać próbce lub wzorowi udostępnionym przed zawarciem
                    umowy.
                  </p>

                  {/* Warning box — 14-day deadline */}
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
                        14 dni na odpowiedź sprzedawcy
                      </p>
                      <p
                        className="text-sm leading-relaxed"
                        style={{ color: "var(--color-text-secondary)" }}
                      >
                        Przedsiębiorca jest obowiązany udzielić odpowiedzi na
                        reklamację konsumenta w terminie{" "}
                        <strong>14 dni</strong> od dnia jej otrzymania,
                        przekazując odpowiedź na papierze lub innym trwałym
                        nośniku. Jeśli w tym terminie nie udzieli odpowiedzi
                        — uważa się, że uznał reklamację (art. 7a ustawy
                        o prawach konsumenta).
                      </p>
                    </div>
                  </div>
                </section>

                {/* SECTION 3 — Jak złożyć reklamację krok po kroku */}
                <section id="krok-po-kroku" className="mb-12 scroll-mt-32">
                  <h2
                    className="text-3xl md:text-4xl font-bold font-display mb-6"
                    style={{
                      fontFamily: "var(--font-display)",
                      color: "var(--color-text-primary)",
                    }}
                  >
                    Jak złożyć reklamację — krok po kroku
                  </h2>

                  <div className="space-y-5">
                    {[
                      {
                        num: "01",
                        title: "Zidentyfikuj wadę towaru",
                        desc: "Dokładnie opisz, na czym polega niezgodność towaru z umową. Czy produkt nie działa poprawnie? Czy ma uszkodzenia mechaniczne, których nie było w momencie zakupu? Czy nie odpowiada opisowi ze strony internetowej lub opakowania? Im precyzyjniej opiszesz wadę, tym trudniej sprzedawcy będzie ją zakwestionować. Zrób zdjęcia lub nagraj film dokumentujący problem.",
                      },
                      {
                        num: "02",
                        title: "Wybierz podstawę prawną reklamacji",
                        desc: "Zdecyduj, czy składasz reklamację z tytułu rękojmi (do sprzedawcy) czy gwarancji (do producenta/gwaranta). W większości przypadków rękojmia jest korzystniejsza — daje ustawowe uprawnienia niezależne od warunków gwarancji. Pamiętaj: możesz korzystać z obu trybów niezależnie. Jeśli gwarant odmówi — nadal masz prawo do rękojmi.",
                      },
                      {
                        num: "03",
                        title: "Napisz pismo reklamacyjne",
                        desc: "Pismo powinno zawierać: Twoje dane, dane sprzedawcy, datę zakupu, opis towaru (nazwa, model, numer seryjny), szczegółowy opis wady, żądanie (naprawa, wymiana, obniżenie ceny lub odstąpienie od umowy) oraz termin oczekiwanej odpowiedzi. Dołącz kopię dowodu zakupu — paragon, fakturę, potwierdzenie przelewu lub e-mail z zamówieniem.",
                      },
                      {
                        num: "04",
                        title: "Złóż reklamację u sprzedawcy",
                        desc: "Reklamację z tytułu rękojmi składasz u sprzedawcy — nie u producenta. Możesz to zrobić osobiście w sklepie (poproś o potwierdzenie na kopii pisma), listem poleconym za potwierdzeniem odbioru, e-mailem (zachowaj potwierdzenie wysłania) lub przez formularz reklamacyjny na stronie sklepu. Termin 14 dni na odpowiedź liczy się od dnia otrzymania reklamacji przez sprzedawcę (art. 7a ust. 1 ustawy o prawach konsumenta), dlatego zachowaj dowód jej dostarczenia.",
                      },
                      {
                        num: "05",
                        title: "Czekaj na odpowiedź i kontroluj termin",
                        desc: "Od dnia otrzymania reklamacji sprzedawca ma 14 dni na udzielenie odpowiedzi (art. 7a ust. 1 ustawy o prawach konsumenta). Zaznacz ten termin w kalendarzu. Jeśli sprzedawca nie odpowie w terminie — uważa się, że uznał reklamację (art. 7a ust. 2). Jeśli odpowie odmownie — przysługuje Ci prawo do dalszego dochodzenia roszczeń: u rzecznika konsumentów, w sądzie polubownym lub w postępowaniu cywilnym.",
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

                {/* SECTION 4 — Co zrobić gdy sprzedawca odmawia */}
                <section id="odmowa-reklamacji" className="mb-12 scroll-mt-32">
                  <h2
                    className="text-3xl md:text-4xl font-bold font-display mb-5"
                    style={{
                      fontFamily: "var(--font-display)",
                      color: "var(--color-text-primary)",
                    }}
                  >
                    Co zrobić, gdy sprzedawca odmawia
                  </h2>
                  <p
                    className="text-base leading-relaxed mb-6"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Odmowa uznania reklamacji nie oznacza końca drogi. Polskie
                    prawo przewiduje kilka instytucji i procedur, które pomagają
                    konsumentom dochodzić swoich praw — często bezpłatnie i bez
                    konieczności angażowania adwokata. Poniżej przedstawiamy
                    dostępne ścieżki eskalacji, od najłatwiejszych do
                    najbardziej formalnych.
                  </p>

                  <div className="space-y-3">
                    {[
                      {
                        label: "Miejski lub powiatowy rzecznik konsumentów",
                        desc: "Zapewnia bezpłatne poradnictwo konsumenckie i informację prawną, może występować do przedsiębiorców w sprawach ochrony praw konsumentów, a także wytaczać powództwa na rzecz konsumentów (art. 42 ustawy o ochronie konkurencji i konsumentów). Zadania te wykonuje powiatowy (miejski) rzecznik konsumentów; powiaty mogą utworzyć wspólne stanowisko rzecznika (art. 39).",
                      },
                      {
                        label: "UOKiK — Urząd Ochrony Konkurencji i Konsumentów",
                        desc: "Jeśli sprzedawca stosuje praktyki naruszające zbiorowe interesy konsumentów (a nie tylko Twój jednostkowy spór), możesz zgłosić sprawę do UOKiK. Prezes Urzędu może wydać decyzję o uznaniu praktyki za naruszającą zbiorowe interesy konsumentów i nakazującą zaniechanie jej stosowania (art. 26) oraz nałożyć karę pieniężną (art. 106).",
                      },
                      {
                        label: "Sąd polubowny przy Inspekcji Handlowej",
                        desc: "Alternatywa dla sądu powszechnego: stałe sądy polubowne przy wojewódzkich inspektorach Inspekcji Handlowej rozpatrują spory o prawa majątkowe z umów między konsumentami a przedsiębiorcami (art. 37 ustawy o Inspekcji Handlowej). Zapis na sąd polubowny w umowie z konsumentem może być sporządzony tylko po powstaniu sporu i wymaga formy pisemnej (art. 1164¹ § 1 KPC), więc ta ścieżka wymaga zgody obu stron. Sąd może odmówić rozpatrzenia sporu m.in. wtedy, gdy nie podjęto wcześniej próby kontaktu z drugą stroną.",
                      },
                      {
                        label: "Pozew cywilny do sądu",
                        desc: "Ostateczne rozwiązanie — pozew o odszkodowanie lub wykonanie uprawnień z tytułu niezgodności towaru z umową. Opłata sądowa zależy od wartości przedmiotu sporu: przy wartości do 500 zł wynosi 30 zł, a przy wartości ponad 20 000 zł — 5% tej wartości; w przedziałach pośrednich obowiązują opłaty stałe z tabeli ustawy (art. 13 ustawy o kosztach sądowych w sprawach cywilnych). Platforma e-kancelaria.app może przygotować pozew gotowy do złożenia.",
                      },
                      {
                        label: "Inspekcja Handlowa — kontrola",
                        desc: "Wojewódzki Inspektorat Inspekcji Handlowej może przeprowadzić kontrolę u sprzedawcy; jej zakres i zasady określa ustawa o Inspekcji Handlowej.",
                      },
                    ].map((item, i) => (
                      <div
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
                      </div>
                    ))}
                  </div>
                </section>

                {/* SECTION 5 — Najczęstsze błędy */}
                <section id="najczestsze-bledy" className="mb-12 scroll-mt-32">
                  <h2
                    className="text-3xl md:text-4xl font-bold font-display mb-5"
                    style={{
                      fontFamily: "var(--font-display)",
                      color: "var(--color-text-primary)",
                    }}
                  >
                    Najczęstsze błędy
                  </h2>

                  <div className="space-y-4">
                    {[
                      {
                        title: "Reklamacja u producenta zamiast u sprzedawcy",
                        desc: "To częsty błąd konsumentów. Rękojmia obciąża sprzedawcę — to on jest Twoim partnerem umowy sprzedaży. Producent odpowiada w ramach gwarancji (jeśli ją udzielił). Składając reklamację wyłącznie u producenta, tracisz czas i pozwalasz sprzedawcy unikać odpowiedzialności.",
                      },
                      {
                        title: "Przekonanie, że bez paragonu nie można reklamować",
                        desc: "Paragon to tylko jeden z wielu dowodów zakupu. Równie przydatne są: wyciąg z konta bankowego, potwierdzenie przelewu, e-mail z potwierdzeniem zamówienia, zapis w historii zakupów na koncie klienta, a nawet zeznanie świadka. Przepisy o niezgodności towaru z umową (art. 43a–43g ustawy o prawach konsumenta) nie uzależniają uprawnień konsumenta od okazania paragonu.",
                      },
                      {
                        title: "Przekroczenie terminów na złożenie reklamacji",
                        desc: "Przedsiębiorca odpowiada za niezgodność towaru z umową ujawnioną w ciągu 2 lat od dostarczenia towaru (art. 43c ust. 1 ustawy o prawach konsumenta); wyjątkiem jest m.in. dłuższy termin przydatności towaru do użycia albo podstępne zatajenie niezgodności (art. 43c ust. 1–2). Zwlekanie z reklamacją w ramach tego okresu może utrudnić udowodnienie przyczyny niezgodności, dlatego warto zgłosić ją niezwłocznie po wykryciu.",
                      },
                      {
                        title: "Zbyt ogólne pismo reklamacyjne",
                        desc: "Pismo ograniczone do „towar jest wadliwy, proszę o zwrot pieniędzy” bez wskazania konkretnej wady, daty zakupu i podstawy prawnej ułatwia sprzedawcy odmowę. Skuteczna reklamacja powinna precyzyjnie opisywać niezgodność towaru z umową i wskazywać konkretne żądanie (naprawa, wymiana, obniżenie ceny lub odstąpienie).",
                      },
                    ].map((item, i) => (
                      <div
                        key={i}
                        className="flex gap-4 p-5 rounded-xl border"
                        style={{
                          background: "rgba(196,57,42,0.03)",
                          borderColor: "rgba(196,57,42,0.15)",
                        }}
                      >
                        <AlertTriangle
                          size={18}
                          className="shrink-0 mt-0.5"
                          style={{ color: "var(--color-error)" }}
                        />
                        <div>
                          <p
                            className="font-semibold text-sm mb-1"
                            style={{ color: "var(--color-text-primary)" }}
                          >
                            {item.title}
                          </p>
                          <p
                            className="text-sm leading-relaxed"
                            style={{ color: "var(--color-text-secondary)" }}
                            dangerouslySetInnerHTML={{ __html: item.desc }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </section>

                {/* SECTION 6 — Jak e-kancelaria.app może pomóc */}
                <section
                  id="jak-pomozemy"
                  className="scroll-mt-32 rounded-2xl p-8 border-2 mb-12"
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
                    Zamiast samodzielnie szukać wzorów pism w internecie — opisz
                    swoją sprawę w formularzu. Platforma przeanalizuje
                    okoliczności, dobierze odpowiednią podstawę prawną (rękojmia
                    lub gwarancja), sformułuje żądanie i wygeneruje kompletne
                    pismo reklamacyjne — gotowe do wydruku i złożenia u
                    sprzedawcy. Jeśli sprzedawca odmówi, przygotujemy również
                    pismo do rzecznika konsumentów lub pozew do sądu.
                  </p>

                  <ul className="space-y-2.5 mb-7">
                    {[
                      "Pismo reklamacyjne gotowe w kilka minut",
                      "Dobór optymalnej podstawy prawnej (rękojmia / gwarancja)",
                      "Precyzyjne sformułowanie żądania i uzasadnienia",
                      "Pomoc przy eskalacji — rzecznik konsumentów, UOKiK, pozew",
                      "Bez rejestracji — wystarczy adres email",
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
                    href="/zgloszenie?topic=konsument&podtyp=reklamacja"
                    className="inline-flex items-center gap-2 px-7 py-3.5 rounded-[var(--radius-button)] font-semibold text-white transition-colors shadow-md text-sm"
                    style={{ background: "var(--color-brand-primary)" }}
                  >
                    Złóż reklamację online
                    <ArrowRight size={16} />
                  </Link>
                  <p
                    className="text-xs mt-3"
                    style={{ color: "var(--color-text-muted)" }}
                  >
                    Analiza prawna od {NAJTANSZY_PAKIET.price} zł netto · Płatność po zapoznaniu się z wyceną
                  </p>
                </section>

                {/* ── FAQ ─────────────────────────────────────────────── */}
                <section className="mb-12">
                  <h2
                    className="text-3xl md:text-4xl font-bold font-display mb-6"
                    style={{
                      fontFamily: "var(--font-display)",
                      color: "var(--color-text-primary)",
                    }}
                  >
                    Najczęściej zadawane pytania
                  </h2>

                  <div className="space-y-4">
                    {[
                      {
                        q: "Ile czasu ma sprzedawca na rozpatrzenie reklamacji?",
                        a: "Przedsiębiorca jest obowiązany udzielić odpowiedzi na reklamację konsumenta w terminie 14 dni od dnia jej otrzymania, przekazując ją na papierze lub innym trwałym nośniku. Jeżeli nie udzieli odpowiedzi w tym terminie, uważa się, że uznał reklamację (art. 7a ustawy o prawach konsumenta).",
                      },
                      {
                        q: "Czy mogę reklamować bez paragonu?",
                        a: "Tak. Paragon nie jest jedynym dowodem zakupu. Przydatny jest każdy dowód potwierdzający, że transakcja u danego sprzedawcy miała miejsce: wyciąg z konta bankowego, potwierdzenie przelewu, e-mail z potwierdzeniem zamówienia, zapis w historii zakupów, a nawet zeznanie świadka. Przepisy o niezgodności towaru z umową (art. 43a–43g ustawy o prawach konsumenta) nie uzależniają uprawnień konsumenta od okazania paragonu.",
                      },
                      {
                        q: "Jak długo obowiązuje rękojmia?",
                        a: "Przedsiębiorca odpowiada za niezgodność towaru z umową istniejącą w chwili dostarczenia i ujawnioną w ciągu dwóch lat od dostarczenia towaru konsumentowi (art. 43c ust. 1 ustawy o prawach konsumenta). W przypadku wad nieruchomości sprzedawca odpowiada z tytułu rękojmi, jeżeli wada zostanie stwierdzona przed upływem pięciu lat od dnia wydania nieruchomości kupującemu (art. 568 § 1 KC). Domniemywa się, że niezgodność towaru z umową, która ujawniła się przed upływem dwóch lat od dostarczenia towaru, istniała w chwili jego dostarczenia, o ile nie zostanie udowodnione inaczej.",
                      },
                    ].map((item, i) => (
                      <div
                        key={i}
                        className="p-5 rounded-xl border"
                        style={{
                          background: "var(--color-bg-surface)",
                          borderColor: "var(--color-border-subtle)",
                        }}
                      >
                        <p
                          className="font-semibold text-base mb-2"
                          style={{ color: "var(--color-text-primary)" }}
                        >
                          {item.q}
                        </p>
                        <p
                          className="text-sm leading-relaxed"
                          style={{ color: "var(--color-text-secondary)" }}
                        >
                          {item.a}
                        </p>
                      </div>
                    ))}
                  </div>
                </section>

                <AnimacjaMarki animacja={animacje.codzienne} />
              </article>

              {/* ── SIDEBAR ──────────────────────────────────────────── */}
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
                        Działaj teraz
                      </span>
                    </div>
                    <h3
                      className="text-xl font-bold mb-3 leading-snug"
                      style={{
                        fontFamily: "var(--font-display)",
                        color: "var(--color-text-light)",
                      }}
                    >
                      Złóż reklamację online
                    </h3>
                    <p
                      className="text-sm leading-relaxed mb-5"
                      style={{ color: "var(--color-text-light-secondary)" }}
                    >
                      Opisz problem z towarem. Gotowe pismo reklamacyjne w kilka
                      minut. Od {NAJTANSZY_PAKIET.price} zł netto.
                    </p>
                    <Link
                      href="/zgloszenie?topic=konsument&podtyp=reklamacja"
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
                          "Bez rejestracji",
                          HASLO_CZASU_ANALIZY,
                          "Gotowe do złożenia u sprzedawcy",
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
                      {tocItems.map((item, i) => (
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

        {/* ── RELATED ARTICLES ─────────────────────────────────────────── */}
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

      </main>
      <ZastrzezeniePrawne />
      <PrzepisyPoradnika slug="reklamacja-konsumenta" />
      <Footer />
    </>
  );
}
