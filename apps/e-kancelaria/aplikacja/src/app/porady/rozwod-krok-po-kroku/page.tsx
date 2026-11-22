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
  Heart,
  Scale,
  Briefcase,
  ChevronRight,
} from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import PrzepisyPoradnika from "@/components/seo/PrzepisyPoradnika";
import PismoWPoradniku from "@/components/wzory/PismoWPoradniku";
import ZastrzezeniePrawne from "@/components/ZastrzezeniePrawne";
import { breadcrumbSchema, ORGANIZACJA_ID } from "@/lib/schema";
import PomocPrawnaWMiescie from "@/components/seo/PomocPrawnaWMiescie";
import SekcjaFaq from "@/components/seo/SekcjaFaq";
import AnimacjaMarki from "@/components/media/AnimacjaMarki";
import FilmPoradnika from "@/components/media/FilmPoradnika";
import { animacje, filmyPoradnikow } from "@/data/media";

/* ─── METADATA ───────────────────────────────────────────────── */

export const metadata: Metadata = {
  title: { absolute: tytulZMarka("Pozew o rozwód — procedura krok po kroku") },
  description:
    "Rozwód krok po kroku: kiedy można wnieść pozew, z winy czy bez, opłata 600 zł, opieka nad dziećmi i alimenty. Przewodnik po polskim prawie rodzinnym.",
  keywords: [
    "rozwód krok po kroku",
    "jak złożyć pozew rozwodowy",
    "rozwód z orzekaniem o winie",
    "rozwód bez orzekania o winie",
    "opłata sądowa rozwód",
    "opieka nad dziećmi rozwód",
    "alimenty na dziecko",
    "art. 56 KRO",
  ],
  alternates: {
    canonical: "https://e-kancelaria.app/porady/rozwod-krok-po-kroku",
  },
  openGraph: {
    title: "Rozwód krok po kroku",
    description:
      "Pełny przewodnik: kiedy rozwód, z winy czy bez, jak napisać pozew, opłata, opieka nad dziećmi i alimenty.",
    url: "https://e-kancelaria.app/porady/rozwod-krok-po-kroku",
    siteName: "e-kancelaria.app — Kancelaria pomocy prawnej online",
    locale: "pl_PL",
    type: "article",
    images: [
      {
        url: "https://e-kancelaria.app/og-image.png",
        width: 1200,
        height: 630,
        alt: "Rozwód krok po kroku — przewodnik",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Rozwód krok po kroku",
    description:
      "Pozew, opłata 600 zł, wina, opieka, alimenty — wszystko w jednym miejscu.",
    images: ["https://e-kancelaria.app/og-image.png"],
  },
};

/* ─── JSON-LD SCHEMA ────────────────────────────────────────────── */

const articleSchema = {
  "@context": "https://schema.org",
  "@type": "Article",
  headline:
    "Rozwód krok po kroku — jak złożyć pozew i czego się spodziewać",
  description:
    "Przewodnik po polskiej sprawie rozwodowej: art. 56 KRO, wina, opłata sądowa 600 zł, opieka nad dziećmi, alimenty.",
  datePublished: "2026-04-16T00:00:00+02:00",
  dateModified: dataStrony("/porady/rozwod-krok-po-kroku"),
  author: {
    "@type": "Organization",
    name: "Zespół e-kancelaria.app",
    url: "https://e-kancelaria.app",
  },
  publisher: { "@id": ORGANIZACJA_ID },
  mainEntityOfPage: {
    "@type": "WebPage",
    "@id": "https://e-kancelaria.app/porady/rozwod-krok-po-kroku",
  },
  image: "https://e-kancelaria.app/og-image.png",
  keywords:
    "rozwód, pozew rozwodowy, orzekanie o winie, alimenty, opieka nad dziećmi, art. 56 KRO",
  articleSection: "Prawo rodzinne",
  inLanguage: "pl",
};

const breadcrumbs = breadcrumbSchema([
  { name: "Start", url: "/" },
  { name: "Porady prawne", url: "/porady" },
  { name: "Rozwód krok po kroku", url: "/porady/rozwod-krok-po-kroku" },
]);

const faqSchema = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: [
    {
      "@type": "Question",
      name: "Ile kosztuje rozwód?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Opłata sądowa od pozwu rozwodowego wynosi 600 zł (art. 26 ust. 1 pkt 1 ustawy o kosztach sądowych w sprawach cywilnych). Sąd może na wniosek zwolnić stronę od kosztów sądowych, jeśli nie jest ona w stanie ich ponieść bez uszczerbku utrzymania koniecznego dla siebie i rodziny (art. 102 tej ustawy). W mediacji prowadzonej na skierowanie sądu w sprawie o prawa niemajątkowe wynagrodzenie mediatora wynosi 300 zł za pierwsze posiedzenie i 200 zł za każde kolejne, łącznie nie więcej niż 900 zł za całość postępowania mediacyjnego. Wynagrodzenie adwokata lub radcy prawnego ustala się indywidualnie i zależy od stopnia skomplikowania sprawy oraz liczby rozpraw.",
      },
    },
    {
      "@type": "Question",
      name: "Ile trwa sprawa rozwodowa?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Czas trwania zależy od przebiegu sprawy. Rozwód bez orzekania o winie, o który małżonkowie wnoszą zgodnie (art. 57 § 2 KRO), jest zwykle krótszy i często kończy się na jednej rozprawie. Rozwód z orzekaniem o winie trwa zazwyczaj dłużej ze względu na postępowanie dowodowe (świadkowie, dokumenty, czasem opinia biegłego). W razie apelacji czas postępowania dodatkowo się wydłuża.",
      },
    },
    {
      "@type": "Question",
      name: "Czy muszę iść do sądu z adwokatem?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Nie. W sprawach rozwodowych zastępstwo przez adwokata lub radcę prawnego nie jest obowiązkowe — obowiązuje ono dopiero w postępowaniu przed Sądem Najwyższym (art. 87¹ § 1 KPC), np. przy skardze kasacyjnej. Jednak profesjonalna pomoc jest zdecydowanie zalecana, gdy w grę wchodzą małoletnie dzieci, podział majątku lub spór o orzeczenie winy.",
      },
    },
  ],
};

/* ─── RELATED ARTICLES ────────────────────────────────────────────── */

const relatedArticles = [
  {
    slug: "alimenty-jak-uzyskac",
    title: "Alimenty — jak uzyskać i egzekwować",
    category: "Prawo rodzinne",
    readTime: "8 min",
    Icon: Scale,
  },
  {
    slug: "wypowiedzenie-umowy-o-prace",
    title: "Wypowiedzenie umowy o pracę — Twoje prawa",
    category: "Prawo pracy",
    readTime: "7 min",
    Icon: Briefcase,
  },
  {
    slug: "sprzeciw-od-nakazu-zaplaty",
    title: "Jak napisać sprzeciw od nakazu zapłaty",
    category: "Nakaz zapłaty",
    readTime: "8 min",
    Icon: Heart,
  },
];

/* ─── TOC DATA ─────────────────────────────────────────────────── */

const tocItems = [
  { id: "kiedy-rozwod", label: "Kiedy możesz wnieść pozew rozwodowy?" },
  { id: "bez-winy-czy-z-wina", label: "Rozwód bez winy czy z winą?" },
  { id: "krok-po-kroku", label: "Jak złożyć pozew — krok po kroku" },
  { id: "oplata-i-koszty", label: "Opłata sądowa i koszty rozwodu" },
  { id: "opieka-nad-dziecmi", label: "Opieka nad dziećmi i alimenty" },
  { id: "jak-pomozemy", label: "Jak e-kancelaria.app może pomóc?" },
  { id: "pismo-krok-po-kroku", label: "Jak przygotować pismo krok po kroku" },
  { id: "wzor", label: "Przykładowy wzór pisma" },
];

/* ─── PAGE ────────────────────────────────────────────────────── */

export default function RozwodKrokPoKrokuPage() {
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
                Rozwód krok po kroku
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
                  Prawo rodzinne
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
                Rozwód krok po kroku — jak złożyć pozew i czego się spodziewać
              </h1>

              <p
                className="text-lg leading-relaxed"
                style={{ color: "var(--color-text-light-secondary)" }}
              >
                Sprawa rozwodowa to nie tylko formalność — to decyzja o{" "}
                <strong style={{ color: "var(--color-brand-gold)" }}>
                  winie, opiece nad dziećmi, alimentach i majątku
                </strong>
                . W tym przewodniku tłumaczymy, kiedy można wnieść pozew,
                jaka jest opłata, jak długo trwa postępowanie i co zdecydować
                przed wizytą w sądzie.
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
                <FilmPoradnika film={filmyPoradnikow["rozwod-krok-po-kroku"]} className="mt-0 mb-12" />

                {/* SECTION 1 — Kiedy rozwód */}
                <section id="kiedy-rozwod" className="mb-12 scroll-mt-32">
                  <h2
                    className="text-3xl md:text-4xl font-bold font-display mb-5"
                    style={{
                      fontFamily: "var(--font-display)",
                      color: "var(--color-text-primary)",
                    }}
                  >
                    Kiedy możesz wnieść pozew rozwodowy?
                  </h2>
                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Zgodnie z art. 56 § 1 Kodeksu rodzinnego i opiekuńczego
                    sąd może orzec rozwód, jeżeli między małżonkami
                    nastąpił <strong>zupełny i trwały rozkład pożycia</strong>.
                    To klucz: nie wystarczy konflikt, kłótnia, ani nawet długotrwałe
                    nieporozumienia — potrzebna jest kwalifikowana sytuacja, w której
                    więź małżeńska przestała istnieć.
                  </p>
                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Orzecznictwo od lat wypracowało trzy sfery, w których musi dojść
                    do rozkładu pożycia, aby był on zupełny:
                  </p>
                  <ul className="space-y-2.5 mb-4">
                    {[
                      {
                        label: "Sfera uczuciowa (duchowa)",
                        desc: "Wygaśnięcie więzi emocjonalnej — brak miłości, szacunku, zaufania, wspólnych planów.",
                      },
                      {
                        label: "Sfera fizyczna",
                        desc: "Zanik współżycia małżeńskiego, brak intymności między małżonkami.",
                      },
                      {
                        label: "Sfera ekonomiczna (gospodarcza)",
                        desc: "Rozdzielenie gospodarstwa domowego — osobne finanse, brak wspólnego planowania wydatków, często osobne mieszkania.",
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
                    Rozkład musi być również <strong>trwały</strong> —
                    tzn. musi istnieć uzasadnione przekonanie, że małżonkowie
                    nie powrócą do wspólnego pożycia. Ustawa nie
                    wprowadza sztywnego terminu osobnego życia, po upływie
                    którego rozkład uznaje się za trwały — sąd ocenia to na
                    podstawie okoliczności konkretnej sprawy.
                  </p>
                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Istnieją jednak sytuacje, w których sąd odmówi rozwodu
                    mimo rozkładu pożycia (tzw. negatywne przesłanki rozwodu — art. 56 § 2 i § 3 KRO):
                  </p>
                  <ul className="space-y-2.5">
                    {[
                      "Rozwód byłby sprzeczny z dobrem wspólnych małoletnich dzieci małżonków.",
                      "Rozwód byłby sprzeczny z zasadami współżycia społecznego (np. gdy jeden z małżonków jest ciężko chory i wymaga opieki).",
                      "Żąda go małżonek wyłącznie winny rozkładu pożycia, a drugi małżonek nie wyraził zgody — chyba że jego odmowa jest sprzeczna z zasadami współżycia społecznego.",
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
                </section>

                {/* SECTION 2 — Wina */}
                <section id="bez-winy-czy-z-wina" className="mb-12 scroll-mt-32">
                  <h2
                    className="text-3xl md:text-4xl font-bold font-display mb-5"
                    style={{
                      fontFamily: "var(--font-display)",
                      color: "var(--color-text-primary)",
                    }}
                  >
                    Rozwód bez orzekania o winie czy z winą?
                  </h2>
                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    To jedna z najważniejszych decyzji, jaką musisz podjąć przed
                    złożeniem pozwu. Sąd może orzec rozwód z winy jednego
                    małżonka, z winy obojga, albo — na zgodne żądanie małżonków —
                    <strong> bez orzekania o winie</strong> (art. 57 KRO). Wybór wpływa na czas
                    trwania sprawy, koszty, stres emocjonalny i skutki finansowe.
                  </p>

                  <div className="grid md:grid-cols-2 gap-4 mb-6">
                    <div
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
                        Bez orzekania o winie
                      </p>
                      <ul className="space-y-1.5">
                        {[
                          "Czas: zwykle krótszy, często wystarcza jedna rozprawa.",
                          "Koszt: niższe wynagrodzenie pełnomocnika.",
                          "Mniej stresu emocjonalnego.",
                          "Alimenty między małżonkami tylko przy niedostatku, co do zasady przez 5 lat (art. 60 § 1 i 3 KRO).",
                        ].map((it, i) => (
                          <li
                            key={i}
                            className="text-sm flex items-start gap-2"
                            style={{ color: "var(--color-text-secondary)" }}
                          >
                            <CheckCircle2
                              size={14}
                              className="shrink-0 mt-0.5"
                              style={{ color: "var(--color-brand-primary)" }}
                            />
                            {it}
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div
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
                        Z orzekaniem o winie
                      </p>
                      <ul className="space-y-1.5">
                        {[
                          "Czas: zwykle dłuższy ze względu na postępowanie dowodowe.",
                          "Postępowanie dowodowe: świadkowie, dokumenty, SMS-y, bilingi.",
                          "Możliwość żądania świadczeń od małżonka wyłącznie winnego także bez niedostatku (art. 60 § 2 KRO).",
                          "Większe obciążenie psychiczne, wyższe koszty pełnomocnika.",
                        ].map((it, i) => (
                          <li
                            key={i}
                            className="text-sm flex items-start gap-2"
                            style={{ color: "var(--color-text-secondary)" }}
                          >
                            <AlertTriangle
                              size={14}
                              className="shrink-0 mt-0.5"
                              style={{ color: "var(--color-brand-gold)" }}
                            />
                            {it}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    <strong>Skutki dla alimentacji między małżonkami (art. 60 KRO).</strong>{" "}
                    Jeśli żaden z małżonków nie został uznany za wyłącznie winnego
                    rozkładu pożycia (w tym przy rozwodzie bez orzekania o winie),
                    małżonek rozwiedziony znajdujący się w niedostatku może żądać od
                    drugiego środków utrzymania w zakresie odpowiadającym
                    usprawiedliwionym potrzebom uprawnionego oraz możliwościom
                    zarobkowym i majątkowym zobowiązanego (art. 60 § 1 KRO). Gdy
                    zobowiązany nie został uznany za winnego rozkładu pożycia,
                    obowiązek ten wygasa z upływem pięciu lat od orzeczenia rozwodu,
                    chyba że ze względu na wyjątkowe okoliczności sąd, na żądanie
                    uprawnionego, przedłuży ten termin (art. 60 § 3 KRO).
                    Natomiast jeśli sąd uzna jednego z małżonków za wyłącznie
                    winnego, drugi — nawet niebędący w niedostatku — może żądać,
                    aby winny przyczyniał się w odpowiednim zakresie do
                    zaspokajania jego usprawiedliwionych potrzeb, jeżeli rozwód
                    pociąga za sobą
                    <em> istotne pogorszenie jego sytuacji materialnej</em>
                    (art. 60 § 2 KRO). Pięcioletni termin nie dotyczy tego
                    przypadku, ale obowiązek wygasa m.in. w razie zawarcia przez
                    uprawnionego nowego małżeństwa (art. 60 § 3 KRO).
                  </p>
                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    <strong>Wpływ na podział majątku.</strong> Wyrok rozwodowy co do
                    zasady nie rozstrzyga o podziale wspólnego majątku —
                    podział odbywa się zwykle w osobnym postępowaniu
                    (nieprocesowym); na wniosek jednego z małżonków sąd może go
                    jednak dokonać w wyroku rozwodowym, jeżeli nie spowoduje to
                    nadmiernej zwłoki w postępowaniu (art. 58 § 3 KRO). Zasadą są
                    równe udziały w majątku wspólnym (art. 43 § 1 KRO); z ważnych
                    powodów każdy z małżonków może jednak żądać ustalenia udziałów
                    z uwzględnieniem stopnia, w którym przyczynił się do powstania
                    majątku wspólnego (art. 43 § 2 KRO) — czy „ważne powody”
                    zachodzą, sąd ocenia indywidualnie.
                  </p>
                  <p
                    className="text-base leading-relaxed"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    <strong>Emocjonalny koszt winy.</strong> Sprawa z winą często oznacza
                    wiele rozpraw, przesłuchania świadków (rodzin, znajomych),
                    analizę korespondencji i bilingu. Dla osób z dziećmi bywa to
                    szczególnie destrukcyjne. Przed decyzją warto rozważyć, czy
                    korzyści alimentacyjne wyrównują straty osobiste.
                  </p>
                </section>

                {/* SECTION 3 — Krok po kroku */}
                <section id="krok-po-kroku" className="mb-12 scroll-mt-32">
                  <h2
                    className="text-3xl md:text-4xl font-bold font-display mb-6"
                    style={{
                      fontFamily: "var(--font-display)",
                      color: "var(--color-text-primary)",
                    }}
                  >
                    Jak złożyć pozew — krok po kroku
                  </h2>

                  <div className="space-y-5">
                    {[
                      {
                        num: "01",
                        title: "Zbierz dokumenty",
                        desc: "Potrzebujesz: odpisu skróconego aktu małżeństwa, odpisów aktów urodzenia wszystkich wspólnych małoletnich dzieci, a także dowodów dokumentujących rozkład pożycia (korespondencja, świadectwo pracy, zaświadczenia o zarobkach, jeśli dotyczą alimentacji). Przy winie — SMS-y, e-maile, zdjęcia, wydruki z komunikatorów.",
                      },
                      {
                        num: "02",
                        title: "Ustal, czego żądasz od sądu",
                        desc: "W pozwie musisz wskazać: czy chcesz orzeczenia winy (i czyjej), jak ma być wykonywana władza rodzicielska nad wspólnymi dziećmi (art. 58 § 1 i 1a KRO), wysokość alimentacji na dzieci, harmonogram kontaktów i ewentualnie sposób korzystania ze wspólnego mieszkania (art. 58 § 2 KRO).",
                      },
                      {
                        num: "03",
                        title: "Wybierz właściwy sąd",
                        desc: "Sprawy rozwodowe rozpoznaje zawsze Sąd Okręgowy, nie Rejonowy (art. 17 pkt 1 KPC). Wyłącznie właściwy jest sąd, w którego okręgu małżonkowie mieli ostatnie miejsce zamieszkania — o ile choć jedno z nich w tym okręgu jeszcze ma miejsce zamieszkania lub zwykłego pobytu. Z braku takiej podstawy właściwy jest sąd miejsca zamieszkania pozwanego, a jeżeli i tej podstawy nie ma — sąd miejsca zamieszkania powoda (art. 41 KPC).",
                      },
                      {
                        num: "04",
                        title: "Wypełnij pozew i uiść opłatę",
                        desc: "Pozew powinien zawierać: oznaczenie sądu, strony (imiona, nazwiska, adresy; numer PESEL powoda będącego osobą fizyczną — art. 126 § 2 KPC), dokładnie określone żądania (petitum), szczegółowe uzasadnienie (wskazanie faktów), wyliczenie dowodów, informację, czy strony podjęły próbę mediacji lub innego pozasądowego sposobu rozwiązania sporu (art. 187 § 1 pkt 3 KPC), załączniki i podpis. Do pozwu dołączasz dowód uiszczenia opłaty sądowej 600 zł (przelew na rachunek sądu albo znaki opłaty sądowej).",
                      },
                      {
                        num: "05",
                        title: "Złóż pozew w sądzie",
                        desc: "Pozew wraz z odpisem dla strony przeciwnej i wszystkimi załącznikami składasz w biurze podawczym sądu, wysyłasz poleconym (liczy się data oddania pisma w placówce operatora świadczącego pocztowe usługi powszechne — art. 165 § 2 KPC) albo — w zakresie, w jakim przepisy dopuszczają wnoszenie pism przez system teleinformatyczny lub portal informacyjny — w formie elektronicznej (art. 125 § 2¹ i art. 165 § 4 KPC). Spór rozwodowy nie jest dostępny w EPU — w elektronicznym postępowaniu upominawczym nie można dochodzić roszczeń innych niż pieniężne (art. 505²⁸ § 2 pkt 1 KPC).",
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

                {/* SECTION 4 — Opłata */}
                <section id="oplata-i-koszty" className="mb-12 scroll-mt-32">
                  <h2
                    className="text-3xl md:text-4xl font-bold font-display mb-5"
                    style={{
                      fontFamily: "var(--font-display)",
                      color: "var(--color-text-primary)",
                    }}
                  >
                    Opłata sądowa i koszty rozwodu
                  </h2>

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
                        Podstawowa opłata: 600 zł (opłata stała)
                      </p>
                      <p
                        className="text-sm leading-relaxed"
                        style={{ color: "var(--color-text-secondary)" }}
                      >
                        Zgodnie z art. 26 ust. 1 pkt 1 ustawy o kosztach sądowych w
                        sprawach cywilnych (UKSC) opłata od pozwu rozwodowego wynosi
                        600 zł. Nie zależy od wartości majątku ani długości
                        trwania małżeństwa; dodatkowe opłaty mogą dojść, gdy w
                        orzeczeniu kończącym postępowanie zasądzono alimenty na
                        rzecz małżonka, nakazano eksmisję albo podzielono wspólny
                        majątek (art. 26 ust. 2 UKSC).
                      </p>
                    </div>
                  </div>

                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Jeśli nie stać Cię na opłatę — możesz złożyć
                    wniosek o <strong>zwolnienie od kosztów sądowych</strong> (art. 102 UKSC).
                    Do wniosku dołączasz oświadczenie o stanie rodzinnym, majątku,
                    dochodach i źródłach utrzymania (według ustalonego wzoru). Sąd
                    ocenia, czy uiszczenie opłaty uszczupliłoby środki niezbędne do
                    utrzymania.
                  </p>
                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Po uprawomocnieniu wyroku sąd z urzędu zwraca powodowi połowę
                    opłaty (300 zł), jeżeli rozwód orzeczono na zgodny wniosek
                    stron bez orzekania o winie (art. 79 ust. 1 pkt 3 lit. b
                    UKSC) — to realne oszczędności.
                  </p>

                  <p
                    className="text-base leading-relaxed mb-3"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    <strong>Pozostałe typowe koszty:</strong>
                  </p>
                  <ul className="space-y-2.5 mb-4">
                    {[
                      {
                        label: "Wynagrodzenie adwokata lub radcy prawnego",
                        desc: "Wynagrodzenie ustala się indywidualnie — zależy od stopnia skomplikowania sprawy, liczby rozpraw i kwestii dodatkowych (wina, dzieci, podział majątku).",
                      },
                      {
                        label: "Mediacja rodzinna",
                        desc: "Wynagrodzenie mediatora i zwrot jego wydatków obciążają strony (art. 183⁵ § 1 KPC). W mediacji prowadzonej na skierowanie sądu w sprawie o prawa niemajątkowe wynagrodzenie wynosi 300 zł za pierwsze posiedzenie i 200 zł za każde kolejne, łącznie nie więcej niż 900 zł za całość postępowania (§ 2 ust. 2 rozporządzenia w sprawie wysokości wynagrodzenia i podlegających zwrotowi wydatków mediatora w postępowaniu cywilnym).",
                      },
                      {
                        label: "Opłata od wniosku o zabezpieczenie",
                        desc: "100 zł od wniosku o udzielenie zabezpieczenia roszczenia na czas procesu (art. 68 pkt 1 UKSC); strona dochodząca roszczeń alimentacyjnych nie ma obowiązku uiszczenia kosztów sądowych (art. 96 ust. 1 pkt 2 UKSC).",
                      },
                      {
                        label: "Opłata od apelacji",
                        desc: "Równa opłacie od pozwu, czyli 600 zł (art. 18 ust. 2 w zw. z art. 26 ust. 1 pkt 1 UKSC).",
                      },
                      {
                        label: "Powództwo wzajemne o rozwód",
                        desc: "Powództwo wzajemne o rozwód jest niedopuszczalne (art. 439 § 1 KPC); strona pozwana może jednak w tej samej sprawie również żądać rozwodu albo separacji (art. 439 § 3 KPC).",
                      },
                      {
                        label: "Opinia biegłego lub OZSS",
                        desc: "W sprawach rodzinnych i opiekuńczych sąd może zażądać opinii opiniodawczego zespołu sądowych specjalistów — OZSS (art. 290¹ KPC), np. przy sporze o władzę rodzicielską lub kontakty; koszty zależą od zakresu opinii.",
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
                    Łączny koszt zależy od liczby rozpraw, zakresu sporu
                    (wina, dzieci, podział majątku) i wynagrodzenia
                    pełnomocnika. Warto świadomie planować budżet od samego
                    początku.
                  </p>
                </section>

                {/* SECTION 5 — Opieka */}
                <section id="opieka-nad-dziecmi" className="mb-12 scroll-mt-32">
                  <h2
                    className="text-3xl md:text-4xl font-bold font-display mb-5"
                    style={{
                      fontFamily: "var(--font-display)",
                      color: "var(--color-text-primary)",
                    }}
                  >
                    Opieka nad dziećmi i alimenty
                  </h2>
                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Gdy w małżeństwie są małoletnie dzieci, w wyroku rozwodowym
                    sąd rozstrzyga o <strong>władzy rodzicielskiej</strong> nad
                    wspólnym małoletnim dzieckiem i o <strong>kontaktach</strong>
                    {" "}rodziców z dzieckiem oraz orzeka, w jakiej wysokości każdy
                    z małżonków ponosi koszty utrzymania i wychowania dziecka
                    (<strong>alimentacja</strong>) — art. 58 § 1 KRO. To nie jest
                    opcjonalne; jedynie na zgodny wniosek stron sąd nie orzeka o
                    utrzymywaniu kontaktów z dzieckiem (art. 58 § 1b KRO).
                  </p>
                  <p
                    className="text-base leading-relaxed mb-3"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    <strong>Władza rodzicielska — trzy warianty:</strong>
                  </p>
                  <ul className="space-y-2.5 mb-5">
                    {[
                      {
                        label: "Wspólna władza rodzicielska",
                        desc: "Oboje rodzice wykonują władzę rodzicielską; o istotnych sprawach dziecka (np. szkoła, zdrowie) rozstrzygają wspólnie, a w braku porozumienia rozstrzyga sąd opiekuńczy (art. 97 § 2 KRO). W braku porozumienia małżonków sąd rozstrzyga o sposobie wspólnego wykonywania władzy po rozwodzie (art. 58 § 1a KRO). Wymaga gotowości do współpracy.",
                      },
                      {
                        label: "Wykonywanie władzy powierzone jednemu rodzicowi",
                        desc: "Sąd może powierzyć wykonywanie władzy jednemu z rodziców, ograniczając władzę rodzicielską drugiego do określonych obowiązków i uprawnień w stosunku do osoby dziecka, jeżeli dobro dziecka za tym przemawia (art. 58 § 1a KRO) — zakres określa sąd.",
                      },
                      {
                        label: "Pozbawienie lub zawieszenie władzy",
                        desc: "Pozbawienie władzy rodzicielskiej — w razie trwałej przeszkody w jej wykonywaniu, nadużywania władzy lub rażącego zaniedbywania obowiązków względem dziecka (art. 111 § 1 KRO); zawieszenie — w razie przemijającej przeszkody (art. 110 § 1 KRO).",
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
                    <strong>Miejsce zamieszkania i kontakty.</strong> Gdy władza
                    rodzicielska przysługuje na równi obojgu rodzicom mającym osobne
                    miejsca zamieszkania, miejsce zamieszkania dziecka jest u tego z
                    rodziców, u którego dziecko stale przebywa; sąd opiekuńczy określa
                    je dopiero wtedy, gdy dziecko nie przebywa stale u żadnego z nich
                    (art. 26 § 2 KC). Sposób utrzymywania kontaktów przez drugiego
                    rodzica rodzice określają wspólnie, a w braku porozumienia
                    rozstrzyga sąd opiekuńczy (art. 113¹ § 1 KRO) — przykładowy
                    harmonogram to co drugi weekend, część wakacji i ferii,
                    naprzemienne święta. Możliwe jest także rozwiązanie, w którym
                    dziecko mieszka z każdym z rodziców w powtarzających się
                    okresach (tzw. <strong>piecza naprzemienna</strong>, por.
                    art. 598²² KPC); czy takie rozwiązanie jest właściwe, sąd
                    ocenia indywidualnie, kierując się dobrem dziecka.
                  </p>

                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    <strong>Alimenty na dzieci — art. 135 KRO.</strong> Zakres obowiązku
                    alimentacyjnego zależy od <em>usprawiedliwionych potrzeb uprawnionego</em>
                    {" "}oraz <em>zarobkowych i majątkowych możliwości zobowiązanego</em>.
                    Wysokość alimentów sąd ustala indywidualnie w każdej sprawie.
                    Kwota nie jest stała — w razie zmiany stosunków można w
                    odrębnym postępowaniu żądać zmiany orzeczenia (art. 138 KRO),
                    np. podwyższenia alimentów, gdy wzrosną potrzeby dziecka
                    albo możliwości zobowiązanego.
                  </p>

                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    <strong>Plan wychowawczy (porozumienie rodziców).</strong> Sąd
                    uwzględnia pisemne porozumienie małżonków o sposobie
                    wykonywania władzy rodzicielskiej i utrzymywaniu kontaktów z
                    dzieckiem po rozwodzie, jeżeli jest ono zgodne z dobrem dziecka
                    (art. 58 § 1 KRO). Zgodne porozumienie rodziców może ułatwić i
                    skrócić postępowanie.
                  </p>

                  <p
                    className="text-base leading-relaxed"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Warto wiedzieć: klauzulę wykonalności sąd nadaje na wniosek
                    wierzyciela (art. 782 § 1 KPC). Jeśli rodzic nie płaci
                    zasądzonych alimentów, możesz po jej uzyskaniu skierować
                    sprawę do komornika, a dodatkowo skorzystać z Funduszu
                    Alimentacyjnego (przy spełnieniu kryterium dochodowego).
                  </p>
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
                    Rozwód to jedna z najtrudniejszych spraw życiowych — emocjonalnie
                    i prawnie. Platforma przeprowadzi Cię przez pytania, przeanalizuje
                    dokumenty i przygotuje kompletny pozew: z prawidłowym oznaczeniem
                    sądu, petitum dotyczącym winy, władzy rodzicielskiej, kontaktów
                    i alimentacji oraz z uzasadnieniem opartym na Twojej sytuacji.
                  </p>

                  <ul className="space-y-2.5 mb-7">
                    {[
                      "Analiza dokumentacji rodzinnej (akty stanu cywilnego, dowody)",
                      "Przygotowanie pozwu rozwodowego z petitum i uzasadnieniem",
                      "Strategia dotycząca winy, kontaktów i alimentacji",
                      "Wskazanie właściwego Sądu Okręgowego",
                      "Wzór planu wychowawczego i wniosku o zabezpieczenie",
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
                    href="/zgloszenie?topic=rozwod"
                    className="inline-flex items-center gap-2 px-7 py-3.5 rounded-[var(--radius-button)] font-semibold text-white transition-colors shadow-md text-sm"
                    style={{ background: "var(--color-brand-primary)" }}
                  >
                    Przygotuj pozew rozwodowy online
                    <ArrowRight size={16} />
                  </Link>
                  <p
                    className="text-xs mt-3"
                    style={{ color: "var(--color-text-muted)" }}
                  >
                    Analiza prawna od {NAJTANSZY_PAKIET.price} zł netto · Płatność po zapoznaniu się z wyceną
                  </p>
                </section>

                <AnimacjaMarki animacja={animacje.rozwod} />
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
                        Zadbaj o swoją sprawę
                      </span>
                    </div>
                    <h3
                      className="text-xl font-bold mb-3 leading-snug"
                      style={{
                        fontFamily: "var(--font-display)",
                        color: "var(--color-text-light)",
                      }}
                    >
                      Przygotuj pozew rozwodowy online
                    </h3>
                    <p
                      className="text-sm leading-relaxed mb-5"
                      style={{ color: "var(--color-text-light-secondary)" }}
                    >
                      Opisz sytuację rodzinną, wgraj dokumenty. Kompletny pozew
                      z petitum i uzasadnieniem — od {NAJTANSZY_PAKIET.price} zł netto.
                    </p>
                    <Link
                      href="/zgloszenie?topic=rozwod"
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
                          "Gotowe do złożenia w Sądzie Okręgowym",
                          "Wsparcie w doborze strategii",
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

        <PismoWPoradniku slug="rozwod-krok-po-kroku" />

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

        <PomocPrawnaWMiescie kategoria="rozwod" />
        <SekcjaFaq pytania={faqSchema.mainEntity} />
      </main>
      <ZastrzezeniePrawne />
      <PrzepisyPoradnika slug="rozwod-krok-po-kroku" />
      <Footer />
    </>
  );
}
