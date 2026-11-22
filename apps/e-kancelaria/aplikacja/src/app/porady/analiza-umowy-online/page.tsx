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
  Tag,
  Calendar,
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  Gavel,
  Scale,
  ShoppingCart,
  ChevronRight,
} from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import PrzepisyPoradnika from "@/components/seo/PrzepisyPoradnika";
import ZastrzezeniePrawne from "@/components/ZastrzezeniePrawne";
import { breadcrumbSchema, ORGANIZACJA_ID } from "@/lib/schema";
import PomocPrawnaWMiescie from "@/components/seo/PomocPrawnaWMiescie";
import AnimacjaMarki from "@/components/media/AnimacjaMarki";
import FilmPoradnika from "@/components/media/FilmPoradnika";
import { animacje, filmyPoradnikow } from "@/data/media";
import { MINUT_ANALIZY } from "@/data/czas-realizacji";

/* ─── METADATA ──────────────────────────────────────────────────────────── */

export const metadata: Metadata = {
  title: { absolute: tytulZMarka("Analiza umowy przed podpisaniem — klauzule do weryfikacji") },
  description:
    `Dowiedz się, jak analizować umowę przed podpisaniem. Klauzule niedozwolone, czerwone flagi, prawa konsumenta. Analiza umowy online od ${NAJTANSZY_PAKIET.price} zł netto w ~${MINUT_ANALIZY}.`,
  keywords: [
    "analiza umowy online",
    "analiza umowy",
    "klauzule niedozwolone",
    "klauzule abuzywne",
    "umowa najmu analiza",
    "umowa o pracę analiza",
    "sprawdzenie umowy przed podpisaniem",
    "rejestr klauzul niedozwolonych UOKiK",
  ],
  alternates: {
    canonical: "https://e-kancelaria.app/porady/analiza-umowy-online",
  },
  openGraph: {
    title: "Analiza umowy online — na co uważać",
    description:
      `Jak analizować umowę przed podpisaniem? Klauzule niedozwolone, czerwone flagi, prawa konsumenta. Analiza od ${NAJTANSZY_PAKIET.price} zł netto w ~${MINUT_ANALIZY}.`,
    url: "https://e-kancelaria.app/porady/analiza-umowy-online",
    siteName: "e-kancelaria.app — Kancelaria pomocy prawnej online",
    locale: "pl_PL",
    type: "article",
    images: [
      {
        url: "https://e-kancelaria.app/og-image.png",
        width: 1200,
        height: 630,
        alt: "Analiza umowy online — na co uważać",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Analiza umowy online — na co uważać",
    description:
      `Klauzule niedozwolone, czerwone flagi, prawa konsumenta. Analiza umowy od ${NAJTANSZY_PAKIET.price} zł netto.`,
    images: ["https://e-kancelaria.app/og-image.png"],
  },
};

/* ─── JSON-LD SCHEMA ────────────────────────────────────────────────────── */

const articleSchema = {
  "@context": "https://schema.org",
  "@type": "Article",
  headline: "Analiza umowy online — na co uważać",
  description:
    `Dowiedz się, jak analizować umowę przed podpisaniem. Klauzule niedozwolone, czerwone flagi, prawa konsumenta. Analiza umowy online od ${NAJTANSZY_PAKIET.price} zł netto w ~${MINUT_ANALIZY}.`,
  datePublished: "2026-04-16T00:00:00+02:00",
  dateModified: dataStrony("/porady/analiza-umowy-online"),
  author: {
    "@type": "Organization",
    name: "Zespół e-kancelaria.app",
    url: "https://e-kancelaria.app",
  },
  publisher: { "@id": ORGANIZACJA_ID },
  mainEntityOfPage: {
    "@type": "WebPage",
    "@id": "https://e-kancelaria.app/porady/analiza-umowy-online",
  },
  image: "https://e-kancelaria.app/og-image.png",
  keywords:
    "analiza umowy online, klauzule niedozwolone, klauzule abuzywne, umowa najmu, umowa o pracę",
  articleSection: "Umowy",
  inLanguage: "pl",
};

const breadcrumbs = breadcrumbSchema([
  { name: "Start", url: "/" },
  { name: "Porady prawne", url: "/porady" },
  { name: "Analiza umowy online", url: "/porady/analiza-umowy-online" },
]);

const faqSchema = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: [
    {
      "@type": "Question",
      name: "Czy mogę analizować umowę przed podpisaniem?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Tak, i warto to zrobić zawsze. Wzorzec umowy (np. regulamin, ogólne warunki umów) wiąże drugą stronę, jeżeli został jej doręczony przed zawarciem umowy (art. 384 § 1 KC), a gdy przedsiębiorca posługuje się wzorcem w postaci elektronicznej, powinien udostępnić go przed zawarciem umowy w taki sposób, aby można go było przechowywać i odtwarzać (art. 384 § 4 KC).",
      },
    },
    {
      "@type": "Question",
      name: "Co to są klauzule niedozwolone?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Postanowienia umowne nieuzgodnione indywidualnie, które kształtują prawa i obowiązki konsumenta w sposób sprzeczny z dobrymi obyczajami, rażąco naruszając jego interesy (art. 385¹ § 1 KC).",
      },
    },
    {
      "@type": "Question",
      name: "Ile kosztuje analiza umowy online?",
      acceptedAnswer: {
        "@type": "Answer",
        text: `Na platformie e-kancelaria.app od ${NAJTANSZY_PAKIET.price} zł netto za analizę z rekomendacjami. Wynik w ~${MINUT_ANALIZY}.`,
      },
    },
  ],
};

/* ─── RELATED ARTICLES ──────────────────────────────────────────────────── */

const relatedArticles = [
  {
    slug: "sprzeciw-od-nakazu-zaplaty",
    title: "Jak napisać sprzeciw od nakazu zapłaty",
    category: "Nakaz zapłaty",
    readTime: "8 min",
    Icon: Gavel,
  },
  {
    slug: "reklamacja-konsumenta",
    title: "Reklamacja towaru — jak skutecznie złożyć",
    category: "Prawo konsumenckie",
    readTime: "5 min",
    Icon: ShoppingCart,
  },
  {
    slug: "wypowiedzenie-umowy-o-prace",
    title: "Wypowiedzenie umowy o pracę — Twoje prawa",
    category: "Prawo pracy",
    readTime: "7 min",
    Icon: Scale,
  },
];

/* ─── TOC DATA ──────────────────────────────────────────────────────────── */

const tocItems = [
  { id: "dlaczego-analizowac", label: "Dlaczego warto analizować umowę?" },
  { id: "klauzule-niedozwolone", label: "Klauzule niedozwolone (abuzywne)" },
  { id: "typy-umow", label: "Na co zwrócić uwagę w różnych umowach" },
  { id: "krok-po-kroku", label: "Jak analizować umowę — krok po kroku" },
  { id: "czerwone-flagi", label: "Czerwone flagi w umowach" },
  { id: "jak-pomozemy", label: "Jak e-kancelaria.app może pomóc?" },
];

/* ─── PAGE ──────────────────────────────────────────────────────────────── */

export default function AnalizaUmowyOnlinePage() {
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
                Analiza umowy online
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
                  Umowy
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
                Analiza umowy online — na co uważać
              </h1>

              <p
                className="text-lg leading-relaxed"
                style={{ color: "var(--color-text-light-secondary)" }}
              >
                Zanim podpiszesz umowę — przeczytaj ją ze zrozumieniem.{" "}
                <strong style={{ color: "var(--color-brand-gold)" }}>
                  Wiele osób
                </strong>{" "}
                podpisuje dokumenty bez dokładnego zapoznania się
                z ich treścią. Ten artykuł pokaże Ci, na co zwrócić uwagę
                i jak platforma może przeanalizować umowę w {MINUT_ANALIZY}.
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
                <FilmPoradnika film={filmyPoradnikow["analiza-umowy-online"]} className="mt-0 mb-12" />

                {/* SECTION 1 — Dlaczego warto analizować umowę */}
                <section id="dlaczego-analizowac" className="mb-12 scroll-mt-32">
                  <h2
                    className="text-3xl md:text-4xl font-bold font-display mb-5"
                    style={{
                      fontFamily: "var(--font-display)",
                      color: "var(--color-text-primary)",
                    }}
                  >
                    Dlaczego warto analizować umowę przed podpisaniem?
                  </h2>
                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Umowa to nie formalność — to dokument, który określa Twoje
                    prawa i obowiązki na miesiące, a często na lata. Podpisanie
                    umowy bez jej przeczytania jest jak podpisanie czeku in blanco:
                    nie wiesz, do czego się zobowiązujesz, a druga strona może
                    wykorzystać Twoją nieuwagę.
                  </p>
                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Prezes Urzędu Ochrony Konkurencji i Konsumentów prowadzi rejestr
                    postanowień wzorców umowy uznanych za niedozwolone. Klauzule
                    niedozwolone mogą występować m.in. w umowach z operatorami
                    telekomunikacyjnymi, deweloperami, bankami i firmami
                    ubezpieczeniowymi. Konsekwencje podpisania wadliwej umowy
                    mogą obejmować:
                  </p>

                  <div className="space-y-3 mb-4">
                    {[
                      {
                        label: "Utrata pieniędzy",
                        desc: "Ukryte opłaty, prowizje za wcześniejsze rozwiązanie, kary umowne niewspółmierne do szkody",
                      },
                      {
                        label: "Brak możliwości wypowiedzenia",
                        desc: "Automatyczne przedłużanie umowy na kolejne okresy bez wyraźnej zgody konsumenta",
                      },
                      {
                        label: "Odpowiedzialność za nieznane ryzyka",
                        desc: "Klauzule przenoszące ryzyko na słabszą stronę umowy — np. zwolnienie dewelopera z odpowiedzialności za opóźnienia",
                      },
                      {
                        label: "Wieloletnie zobowiązania",
                        desc: "Długi okres wypowiedzenia, kara za rozwiązanie, obowiązek wykupu usługi",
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
                    className="text-base leading-relaxed"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Konsultacja treści umowy z prawnikiem lub analiza z użyciem
                    narzędzi do analizy przed podpisaniem pozwala zawczasu wychwycić
                    pułapki i ukryte koszty. Analiza umowy to inwestycja, nie koszt.
                  </p>
                </section>

                {/* SECTION 2 — Klauzule niedozwolone */}
                <section id="klauzule-niedozwolone" className="mb-12 scroll-mt-32">
                  <h2
                    className="text-3xl md:text-4xl font-bold font-display mb-5"
                    style={{
                      fontFamily: "var(--font-display)",
                      color: "var(--color-text-primary)",
                    }}
                  >
                    Klauzule niedozwolone (abuzywne)
                  </h2>

                  {/* Warning box */}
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
                        Ochrona konsumenta — art. 385&sup1; Kodeksu cywilnego
                      </p>
                      <p
                        className="text-sm leading-relaxed"
                        style={{ color: "var(--color-text-secondary)" }}
                      >
                        Postanowienia umowy zawieranej z konsumentem
                        nieuzgodnione indywidualnie nie wiążą go, jeżeli
                        kształtują jego prawa i obowiązki w sposób sprzeczny
                        z dobrymi obyczajami, rażąco naruszając jego interesy.
                        Nie dotyczy to postanowień określających główne
                        świadczenia stron, w tym cenę lub wynagrodzenie, jeśli
                        zostały sformułowane w sposób jednoznaczny.
                      </p>
                    </div>
                  </div>

                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Klauzule niedozwolone (abuzywne) to postanowienia umowne,
                    które naruszają równowagę kontraktową na niekorzyść
                    konsumenta. Prezes UOKiK prowadzi rejestr postanowień wzorców
                    umowy uznanych za niedozwolone, a rejestr jest jawny
                    (art. 479⁴⁵ § 2–3 KPC). Prezes Urzędu może też sam wydać decyzję
                    o uznaniu postanowienia wzorca umowy za niedozwolone i zakazującą
                    jego wykorzystywania (art. 23b ustawy o ochronie konkurencji
                    i konsumentów); prawomocna decyzja ma skutek wobec przedsiębiorcy
                    oraz wszystkich konsumentów, którzy zawarli z nim umowę na podstawie
                    wzorca wskazanego w decyzji (art. 23d). Jeśli w Twojej umowie
                    znajduje się postanowienie podobne do wpisanego do rejestru,
                    to sygnał ostrzegawczy: postanowienie nieuzgodnione indywidualnie,
                    które spełnia przesłanki art. 385¹ § 1 KC, nie wiąże konsumenta,
                    a w razie sporu ostateczną ocenę przeprowadza sąd.
                  </p>
                  <p
                    className="text-base leading-relaxed mb-6"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Przykłady klauzul niedozwolonych spotykanych w praktyce:
                  </p>

                  <div className="space-y-3 mb-4">
                    {[
                      {
                        label: "Jednostronna zmiana ceny",
                        desc: "„Sprzedawca zastrzega sobie prawo do zmiany ceny bez zgody kupującego” — w razie wątpliwości uważa się za niedozwolone postanowienia uprawniające do określenia lub podwyższenia ceny po zawarciu umowy bez przyznania konsumentowi prawa odstąpienia (art. 385³ pkt 20 KC)",
                      },
                      {
                        label: "Wyłączenie prawa do reklamacji",
                        desc: "„Towar nie podlega reklamacji po opuszczeniu magazynu” — sprzeczne z przepisami ustawy o prawach konsumenta o niezgodności towaru z umową (art. 43a i następne); w razie wątpliwości niedozwolone jest też wyłączanie lub istotne ograniczanie odpowiedzialności za niewykonanie lub nienależyte wykonanie zobowiązania (art. 385³ pkt 2 KC)",
                      },
                      {
                        label: "Kara umowna tylko dla konsumenta",
                        desc: "„Kupujący zapłaci karę w wysokości 10% wartości umowy za odstąpienie” — w razie wątpliwości niedozwolone jest nakładanie wyłącznie na konsumenta obowiązku zapłaty ustalonej sumy na wypadek rezygnacji z umowy (art. 385³ pkt 16 KC)",
                      },
                      {
                        label: "Automatyczne przedłużenie umowy",
                        desc: "„Umowa ulega automatycznemu przedłużeniu na kolejny rok, jeśli klient nie złoży wypowiedzenia na 3 dni przed końcem okresu” — w razie wątpliwości niedozwolone jest przedłużenie umowy zawartej na czas oznaczony, o ile konsument, dla którego zastrzeżono rażąco krótki termin, nie złoży przeciwnego oświadczenia (art. 385³ pkt 18 KC)",
                      },
                      {
                        label: "Właściwość sądu narzucona przez przedsiębiorcę",
                        desc: "„Wszelkie spory rozstrzygane będą przez sąd właściwy dla siedziby sprzedawcy” — w razie wątpliwości niedozwolone jest narzucanie rozpoznania sprawy przez sąd, który według ustawy nie jest miejscowo właściwy (art. 385³ pkt 23 KC)",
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
                        <AlertTriangle
                          size={18}
                          className="shrink-0 mt-0.5"
                          style={{ color: "var(--color-error)" }}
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
                    className="text-base leading-relaxed"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Pamiętaj: nawet po podpisaniu umowy zawierającej
                    klauzulę abuzywną nie jesteś nią związany — niedozwolone
                    postanowienie umowne nie wiąże konsumenta, a strony są
                    związane umową w pozostałym zakresie (art. 385¹ § 1–2 KC).
                    Ciężar dowodu, że postanowienie zostało uzgodnione
                    indywidualnie, spoczywa na tym, kto się na to powołuje
                    (art. 385¹ § 4 KC).
                  </p>
                </section>

                {/* SECTION 3 — Typy umów */}
                <section id="typy-umow" className="mb-12 scroll-mt-32">
                  <h2
                    className="text-3xl md:text-4xl font-bold font-display mb-6"
                    style={{
                      fontFamily: "var(--font-display)",
                      color: "var(--color-text-primary)",
                    }}
                  >
                    Na co zwrócić uwagę w różnych umowach
                  </h2>

                  <p
                    className="text-base leading-relaxed mb-6"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Każdy typ umowy ma swoje specyficzne pułapki. Poniżej
                    najważniejsze elementy, które warto sprawdzić
                    w zależności od rodzaju dokumentu.
                  </p>

                  {/* Umowa najmu */}
                  <div
                    className="rounded-xl border p-6 mb-5"
                    style={{
                      background: "var(--color-bg-surface)",
                      borderColor: "var(--color-border-subtle)",
                    }}
                  >
                    <h3
                      className="text-xl font-bold mb-3"
                      style={{
                        fontFamily: "var(--font-display)",
                        color: "var(--color-text-primary)",
                      }}
                    >
                      Umowa najmu
                    </h3>
                    <div className="space-y-2.5">
                      {[
                        {
                          label: "Kaucja",
                          desc: "Sprawdź, czy kwota kaucji nie przekracza 12-krotności miesięcznego czynszu za dany lokal (art. 6 ust. 1 ustawy o ochronie praw lokatorów, mieszkaniowym zasobie gminy i o zmianie Kodeksu cywilnego). Upewnij się, że umowa precyzuje warunki i termin zwrotu kaucji — brak takiego zapisu to częsta pułapka.",
                        },
                        {
                          label: "Okres wypowiedzenia",
                          desc: "Czy wypowiedzenie przysługuje obu stronom? Jaki jest termin — 1, 2, 3 miesiące? Czy wynajmujący może wypowiedzieć umowę z dowolnego powodu? Zgodnie z art. 11 ustawy o ochronie praw lokatorów wypowiedzenie przez właściciela stosunku prawnego z lokatorem uprawnionym do odpłatnego używania lokalu może nastąpić tylko z przyczyn określonych w ustawie, a wypowiedzenie powinno być pod rygorem nieważności dokonane na piśmie i określać przyczynę.",
                        },
                        {
                          label: "Podwyżki czynszu",
                          desc: "Czy umowa zawiera mechanizm waloryzacji (np. inflacja, wskaźnik GUS)? Czy wynajmujący może jednostronnie podnieść czynsz bez zgody najemcy? Wynajmujący lokal może podwyższyć czynsz, wypowiadając dotychczasową wysokość czynszu najpóźniej na miesiąc naprzód, na koniec miesiąca kalendarzowego (art. 685¹ KC); postanowienia o jednostronnej podwyżce poza tym trybem mogą stanowić klauzulę niedozwoloną.",
                        },
                        {
                          label: "Stan lokalu i protokół zdawczo-odbiorczy",
                          desc: "Brak szczegółowego protokołu z opisem stanu technicznego i zdjęciami to najczęstszy powód sporów o kaucję przy zdawaniu mieszkania.",
                        },
                      ].map((item, i) => (
                        <div key={i} className="flex items-start gap-2.5">
                          <CheckCircle2
                            size={16}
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
                              className="text-sm ml-1"
                              style={{ color: "var(--color-text-muted)" }}
                            >
                              — {item.desc}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Umowa o pracę */}
                  <div
                    className="rounded-xl border p-6 mb-5"
                    style={{
                      background: "var(--color-bg-surface)",
                      borderColor: "var(--color-border-subtle)",
                    }}
                  >
                    <h3
                      className="text-xl font-bold mb-3"
                      style={{
                        fontFamily: "var(--font-display)",
                        color: "var(--color-text-primary)",
                      }}
                    >
                      Umowa o pracę
                    </h3>
                    <div className="space-y-2.5">
                      {[
                        {
                          label: "Zakaz konkurencji",
                          desc: "Czy zakaz obowiązuje po ustaniu stosunku pracy? Zakaz konkurencji po ustaniu stosunku pracy dotyczy pracownika mającego dostęp do szczególnie ważnych informacji; umowa określa okres zakazu oraz wysokość odszkodowania, które nie może być niższe od 25% wynagrodzenia otrzymanego przez pracownika przed ustaniem stosunku pracy przez okres odpowiadający okresowi zakazu (art. 101² § 1 i 3 KP). Zakaz przestaje obowiązywać m.in. w razie niewywiązywania się pracodawcy z obowiązku wypłaty odszkodowania (art. 101² § 2 KP).",
                        },
                        {
                          label: "Nadgodziny i czas pracy",
                          desc: "Sprawdź system czasu pracy, okres rozliczeniowy i zasady rekompensaty za nadgodziny. Za pracę w godzinach nadliczbowych, oprócz normalnego wynagrodzenia, przysługuje dodatek (art. 151¹ § 1 KP); zastąpienie wynagrodzenia i dodatku ryczałtem przewidziano w stosunku do pracowników wykonujących stale pracę poza zakładem pracy (art. 151¹ § 4 KP), a postanowienia umowy mniej korzystne dla pracownika niż przepisy prawa pracy są nieważne (art. 18 § 2 KP). Klauzula „wynagrodzenie obejmuje pracę w nadgodzinach” w innych przypadkach budzi poważne wątpliwości.",
                        },
                        {
                          label: "Miejsce wykonywania pracy",
                          desc: "Umowa o pracę określa miejsce lub miejsca wykonywania pracy (art. 29 § 1 pkt 2 KP). Zbyt szerokie określenie miejsca pracy (np. „terytorium RP”) może oznaczać, że praca w różnych miejscowościach nie będzie podróżą służbową, od której zależą należności z art. 77⁵ KP (zadanie służbowe poza miejscowością siedziby pracodawcy lub poza stałym miejscem pracy).",
                        },
                        {
                          label: "Klauzula poufności",
                          desc: "Upewnij się, że zakres informacji poufnych jest precyzyjnie określony. Zbyt ogólna definicja może ograniczyć Twoje możliwości zawodowe po odejściu z firmy.",
                        },
                      ].map((item, i) => (
                        <div key={i} className="flex items-start gap-2.5">
                          <CheckCircle2
                            size={16}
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
                              className="text-sm ml-1"
                              style={{ color: "var(--color-text-muted)" }}
                            >
                              — {item.desc}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Umowa deweloperska */}
                  <div
                    className="rounded-xl border p-6 mb-5"
                    style={{
                      background: "var(--color-bg-surface)",
                      borderColor: "var(--color-border-subtle)",
                    }}
                  >
                    <h3
                      className="text-xl font-bold mb-3"
                      style={{
                        fontFamily: "var(--font-display)",
                        color: "var(--color-text-primary)",
                      }}
                    >
                      Umowa deweloperska
                    </h3>
                    <div className="space-y-2.5">
                      {[
                        {
                          label: "Harmonogram płatności",
                          desc: "Wpłaty powinny trafiać na mieszkaniowy rachunek powierniczy (MRP). Zgodnie z art. 8 ustawy deweloperskiej nabywca dokonuje wpłat zgodnie z postępem realizacji przedsięwzięcia deweloperskiego, po zakończeniu danego etapu określonego w harmonogramie. Sprawdź, czy harmonogram płatności jest powiązany z postępem prac budowlanych, a nie z datami kalendarzowymi.",
                        },
                        {
                          label: "Kary umowne",
                          desc: "Czy kary za opóźnienie obowiązują symetrycznie? Deweloper powinien płacić karę za nieterminowe przekazanie lokalu w takim samym stopniu, jak nabywca za opóźnienie w płatnościach.",
                        },
                        {
                          label: "Standard wykończenia",
                          desc: "Opis techniczny lokalu powinien zawierać konkretne parametry: rodzaj materiałów, klasę stolarki okiennej, typ instalacji. Zapisy ogólne (np. „wykończenie standardowe”) to otwarta furtka do sporów.",
                        },
                        {
                          label: "Odbiór lokalu i protokół",
                          desc: "Z odbioru sporządza się protokół, do którego nabywca może zgłosić wady. Deweloper ma 14 dni od dnia podpisania protokołu na przekazanie informacji o uznaniu wad albo oświadczenia o odmowie ich uznania (brak informacji w tym terminie oznacza uznanie wad) oraz 30 dni od dnia podpisania protokołu na usunięcie uznanych wad (art. 41 ust. 3–6 ustawy deweloperskiej).",
                        },
                      ].map((item, i) => (
                        <div key={i} className="flex items-start gap-2.5">
                          <CheckCircle2
                            size={16}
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
                              className="text-sm ml-1"
                              style={{ color: "var(--color-text-muted)" }}
                            >
                              — {item.desc}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Umowa kredytowa */}
                  <div
                    className="rounded-xl border p-6"
                    style={{
                      background: "var(--color-bg-surface)",
                      borderColor: "var(--color-border-subtle)",
                    }}
                  >
                    <h3
                      className="text-xl font-bold mb-3"
                      style={{
                        fontFamily: "var(--font-display)",
                        color: "var(--color-text-primary)",
                      }}
                    >
                      Umowa kredytowa
                    </h3>
                    <div className="space-y-2.5">
                      {[
                        {
                          label: "RRSO (Rzeczywista Roczna Stopa Oprocentowania)",
                          desc: "To podstawowy wskaźnik pozwalający porównywać oferty kredytowe: całkowity koszt kredytu ponoszony przez konsumenta, wyrażony jako wartość procentowa całkowitej kwoty kredytu w stosunku rocznym (art. 5 pkt 12 ustawy o kredycie konsumenckim). Całkowity koszt kredytu obejmuje m.in. odsetki, opłaty, prowizje, podatki i marże oraz koszty usług dodatkowych, w szczególności ubezpieczeń, gdy ich poniesienie jest niezbędne do uzyskania kredytu lub do uzyskania go na oferowanych warunkach (art. 5 pkt 6). Umowa o kredyt konsumencki powinna określać rzeczywistą roczną stopę oprocentowania (art. 30 ust. 1 pkt 7).",
                        },
                        {
                          label: "Prowizje ukryte",
                          desc: "Prowizja za wcześniejszą spłatę, za aneks, za zmianę harmonogramu, za wydanie zaświadczenia. Sprawdź tabelę opłat i prowizji stanowiącą załącznik do umowy.",
                        },
                        {
                          label: "Ubezpieczenie pomostowe",
                          desc: "Naliczane do momentu wpisu hipoteki w księdze wieczystej. Może trwać nawet kilka miesięcy. Sprawdź, jak długo jest naliczane, ile kosztuje i czy po ustaniu przysługuje zwrot części składki.",
                        },
                        {
                          label: "Cross-selling",
                          desc: "Sprawdź, czy udzielenie kredytu nie jest uzależnione od zakupu dodatkowych produktów (np. karta kredytowa, ubezpieczenie na życie). W razie wątpliwości za niedozwolone uważa się postanowienia uzależniające zawarcie, treść lub wykonanie umowy od zawarcia innej umowy, niemającej bezpośredniego związku z umową zawierającą oceniane postanowienie (art. 385³ pkt 7 KC). Porównaj wariant z dodatkowymi produktami i bez nich.",
                        },
                      ].map((item, i) => (
                        <div key={i} className="flex items-start gap-2.5">
                          <CheckCircle2
                            size={16}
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
                              className="text-sm ml-1"
                              style={{ color: "var(--color-text-muted)" }}
                            >
                              — {item.desc}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </section>

                {/* SECTION 4 — Krok po kroku */}
                <section id="krok-po-kroku" className="mb-12 scroll-mt-32">
                  <h2
                    className="text-3xl md:text-4xl font-bold font-display mb-6"
                    style={{
                      fontFamily: "var(--font-display)",
                      color: "var(--color-text-primary)",
                    }}
                  >
                    Jak analizować umowę — krok po kroku
                  </h2>

                  <div className="space-y-5">
                    {[
                      {
                        num: "01",
                        title: "Przeczytaj umowę w całości",
                        desc: "Regulaminy, ogólne warunki umowy (OWU), tabele opłat i prowizji — to tam najczęściej kryją się klauzule niekorzystne dla konsumenta. Jeśli umowa odsyła do regulaminu, zażądaj go przed podpisaniem — wzorzec umowy (np. regulamin, ogólne warunki umów) wiąże drugą stronę, jeżeli został jej doręczony przed zawarciem umowy (art. 384 § 1 KC).",
                      },
                      {
                        num: "02",
                        title: "Zidentyfikuj strony umowy i sprawdź dane",
                        desc: "Upewnij się, że dane kontrahenta (NIP, KRS, adres siedziby) są poprawne i zgodne z wpisem w CEIDG lub KRS. Niedokładne określenie strony umowy może skutkować problemami z dochodzeniem roszczeń.",
                      },
                      {
                        num: "03",
                        title: "Wypisz swoje zobowiązania i prawa",
                        desc: "Zrób listę: co musisz zrobić, za co płacisz, co możesz, czego nie wolno Ci robić. Porównaj tę listę z analogicznymi zobowiązaniami drugiej strony. Wyraźna asymetria to sygnał ostrzegawczy.",
                      },
                      {
                        num: "04",
                        title: "Sprawdź warunki rozwiązania i wypowiedzenia",
                        desc: "Jak długi jest okres wypowiedzenia? Czy wiąże się z karą umowną? Czy druga strona ma takie same warunki? Umowa, z której trudno się wycofać, to umowa ryzykowna — nawet jeśli warunki początkowe wyglądają atrakcyjnie.",
                      },
                      {
                        num: "05",
                        title: "Porównaj z rejestrem klauzul niedozwolonych",
                        desc: "Wejdź na stronę Prezesa UOKiK i wyszukaj klauzule podobne do tych z Twojej umowy. Jeśli znajdziesz podobne zapisy — to sygnał, że postanowienie może być niedozwolone i nie wiązać Cię (art. 385¹ § 1 KC); w razie sporu ostateczną ocenę przeprowadza sąd. Możesz też skorzystać z platformy e-kancelaria.app, która automatycznie porównuje zapisy z rejestrem.",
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

                {/* SECTION 5 — Czerwone flagi */}
                <section id="czerwone-flagi" className="mb-12 scroll-mt-32">
                  <h2
                    className="text-3xl md:text-4xl font-bold font-display mb-5"
                    style={{
                      fontFamily: "var(--font-display)",
                      color: "var(--color-text-primary)",
                    }}
                  >
                    Czerwone flagi w umowach
                  </h2>

                  <p
                    className="text-base leading-relaxed mb-6"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Poniższe sygnały powinny wzbudzić Twoją czujność. Jeśli
                    umowa zawiera choćby jeden z nich — warto skonsultować
                    jej treść z prawnikiem lub przeanalizować ją na platformie
                    przed podpisaniem.
                  </p>

                  <div className="space-y-4">
                    {[
                      {
                        title: "Jednostronne warunki zmiany umowy",
                        desc: "Zapisy pozwalające jednej stronie na zmianę istotnych warunków (ceny, zakresu usługi, terminu realizacji) bez zgody drugiej strony. Przykład: „Usługodawca zastrzega sobie prawo do zmiany cennika w dowolnym momencie.” Takie postanowienie narusza zasadę równowagi kontraktowej i może stanowić klauzulę abuzywną w umowach z konsumentem.",
                      },
                      {
                        title: "Niejasne definicje i nieprecyzyjny język",
                        desc: "Celowo ogólne sformułowania, które dają drugiej stronie szerokie pole interpretacji. Zwroty takie jak „w uzasadnionych przypadkach”, „w miarę możliwości”, „standardowe warunki” bez podania konkretnych parametrów. Każde istotne pojęcie powinno mieć definicję w słowniku umowy lub być jednoznaczne.",
                      },
                      {
                        title: "Automatyczne przedłużenie umowy",
                        desc: "Klauzula, która automatycznie wydłuża okres obowiązywania umowy, jeśli nie złożysz wypowiedzenia w określonym terminie — często bardzo krótkim (np. 14 dni przed końcem okresu). W umowach z konsumentem taka klauzula może być uznana za niedozwoloną — w razie wątpliwości za niedozwolone uważa się postanowienia, według których umowa zawarta na czas oznaczony ulega przedłużeniu, o ile konsument, dla którego zastrzeżono rażąco krótki termin, nie złoży przeciwnego oświadczenia (art. 385³ pkt 18 KC).",
                      },
                      {
                        title: "Wyłączenie lub ograniczenie odpowiedzialności",
                        desc: "Zapisy w stylu „Sprzedawca nie ponosi odpowiedzialności za jakiekolwiek szkody wynikające z użytkowania produktu” lub „Odpowiedzialność ograniczona do wartości zamówienia”. W relacjach z konsumentem takie klauzule mogą zostać uznane za niedozwolone — w razie wątpliwości za niedozwolone uważa się postanowienia wyłączające lub ograniczające odpowiedzialność względem konsumenta za szkody na osobie oraz wyłączające lub istotnie ograniczające odpowiedzialność za niewykonanie lub nienależyte wykonanie zobowiązania (art. 385³ pkt 1–2 KC). Nieważne jest zastrzeżenie, że dłużnik nie będzie odpowiedzialny za szkodę, którą może wyrządzić wierzycielowi umyślnie (art. 473 § 2 KC), a ograniczenie lub wyłączenie odpowiedzialności z tytułu rękojmi wobec konsumenta jest dopuszczalne tylko w przypadkach określonych w przepisach szczególnych (art. 558 § 1 KC).",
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
                          >
                            {item.desc}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>

                {/* SECTION 6 — Jak pomagamy */}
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
                    Zamiast samodzielnie analizować kilkanaście stron umowy —
                    wgraj dokument na platformę. System przeanalizuje treść
                    umowy pod kątem klauzul niedozwolonych, asymetrii
                    zobowiązań, ukrytych kosztów i niekorzystnych warunków
                    wypowiedzenia. Otrzymasz raport z konkretnymi rekomendacjami:
                    co zmienić, o co negocjować i na co uważać.
                  </p>

                  <ul className="space-y-2.5 mb-7">
                    {[
                      `Analiza umowy gotowa w ~${MINUT_ANALIZY} od przesłania dokumentu`,
                      "Wskazanie klauzul, które mogą być niedozwolone (z odesłaniem do rejestru UOKiK)",
                      "Identyfikacja czerwonych flag i ukrytych kosztów",
                      "Konkretne rekomendacje: co negocjować, co usunąć, co dodać",
                      "Obsługa umów najmu, o pracę, deweloperskich, kredytowych i B2B",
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
                    href="/zgloszenie?topic=umowa-podpis"
                    className="inline-flex items-center gap-2 px-7 py-3.5 rounded-[var(--radius-button)] font-semibold text-white transition-colors shadow-md text-sm"
                    style={{ background: "var(--color-brand-primary)" }}
                  >
                    Przeanalizuj umowę online
                    <ArrowRight size={16} />
                  </Link>
                  <p
                    className="text-xs mt-3"
                    style={{ color: "var(--color-text-muted)" }}
                  >
                    Analiza umowy od {NAJTANSZY_PAKIET.price} zł netto · Wynik w ~{MINUT_ANALIZY} · Bez rejestracji
                  </p>
                </section>

                {/* ── FAQ ─────────────────────────────────────────────── */}
                <section className="mt-12 mb-12 scroll-mt-32">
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
                        q: "Czy mogę analizować umowę przed podpisaniem?",
                        a: "Tak, i warto to zrobić zawsze. Wzorzec umowy (np. regulamin, ogólne warunki umów) wiąże drugą stronę, jeżeli został jej doręczony przed zawarciem umowy (art. 384 § 1 KC). Jeśli kontrahent wywiera presję czasową i odmawia udostępnienia dokumentu do analizy — to poważny sygnał ostrzegawczy.",
                      },
                      {
                        q: "Co to są klauzule niedozwolone?",
                        a: "Postanowienia umowne nieuzgodnione indywidualnie, które kształtują prawa i obowiązki konsumenta w sposób sprzeczny z dobrymi obyczajami, rażąco naruszając jego interesy (art. 385¹ § 1 KC). Takie postanowienia nie wiążą konsumenta, nawet jeśli podpisał umowę. Rejestr postanowień wzorców umowy uznanych za niedozwolone prowadzi Prezes UOKiK, a rejestr jest jawny (art. 479⁴⁵ § 2–3 KPC).",
                      },
                      {
                        q: "Ile kosztuje analiza umowy online?",
                        a: `Na platformie e-kancelaria.app analiza umowy kosztuje od ${NAJTANSZY_PAKIET.price} zł netto i obejmuje identyfikację klauzul niedozwolonych, ukrytych kosztów oraz konkretne rekomendacje. Wynik otrzymasz w ~${MINUT_ANALIZY} od przesłania dokumentu.`,
                      },
                    ].map((item, i) => (
                      <div
                        key={i}
                        className="rounded-xl border p-5"
                        style={{
                          background: "var(--color-bg-surface)",
                          borderColor: "var(--color-border-subtle)",
                        }}
                      >
                        <h3
                          className="font-semibold text-base mb-2"
                          style={{ color: "var(--color-text-primary)" }}
                        >
                          {item.q}
                        </h3>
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

                <AnimacjaMarki animacja={animacje.umowa} />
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
                      Przeanalizuj umowę online
                    </h3>
                    <p
                      className="text-sm leading-relaxed mb-5"
                      style={{ color: "var(--color-text-light-secondary)" }}
                    >
                      Wgraj umowę, otrzymaj raport z klauzulami
                      niedozwolonymi i rekomendacjami. Wynik w ~{MINUT_ANALIZY}.
                      Od {NAJTANSZY_PAKIET.price} zł netto.
                    </p>
                    <Link
                      href="/zgloszenie?topic=umowa-podpis"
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
                          `Wynik w ~${MINUT_ANALIZY}`,
                          "Raport z rekomendacjami",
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

        <PomocPrawnaWMiescie kategoria="pisma-procesowe" />
      </main>
      <ZastrzezeniePrawne />
      <PrzepisyPoradnika slug="analiza-umowy-online" />
      <Footer />
    </>
  );
}
