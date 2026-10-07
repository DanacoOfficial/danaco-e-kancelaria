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
import ZastrzezeniePrawne from "@/components/ZastrzezeniePrawne";
import { breadcrumbSchema } from "@/lib/schema";
import PomocPrawnaWMiescie from "@/components/seo/PomocPrawnaWMiescie";
import SekcjaFaq from "@/components/seo/SekcjaFaq";

/* ─── METADATA ───────────────────────────────────────────────── */

export const metadata: Metadata = {
  title: "Rozwód krok po kroku",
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
    siteName: "e-kancelaria.app",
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
        text: "Opłata sądowa od pozwu rozwodowego wynosi 600 zł (art. 26 ustawy o kosztach sądowych w sprawach cywilnych). Sąd może na wniosek zwolnić stronę od kosztów, jeśli nie jest w stanie ich ponieść bez uszczerbku dla utrzymania rodziny. Mediacja rodzinna kosztuje 150–450 zł, a wynagrodzenie adwokata lub radcy prawnego to zwykle 2 000–8 000 zł w zależności od stopnia skomplikowania sprawy i liczby rozpraw.",
      },
    },
    {
      "@type": "Question",
      name: "Ile trwa sprawa rozwodowa?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Rozwód bez orzekania o winie trwa zwykle 3–12 miesięcy i często kończy się na jednej rozprawie. Rozwód z orzekaniem o winie to zazwyczaj 1–3 lata — ze względu na postępowanie dowodowe (świadkowie, dokumenty, czasem opinia biegłego). W przypadku apelacji należy doliczyć kolejne 6–12 miesięcy.",
      },
    },
    {
      "@type": "Question",
      name: "Czy muszę iść do sądu z adwokatem?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Nie. W sprawach rozwodowych adwokat ani radca prawny nie są obowiązkowi — reprezentacja zawodowa jest wymagana dopiero przed Sądem Najwyższym (skarga kasacyjna). Jednak profesjonalna pomoc jest zdecydowanie zalecana, gdy w grę wchodzą małoletnie dzieci, podział majątku lub spór o orzeczenie winy.",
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
                    nie powrócą do wspólnego pożycia. Krzysztof, sześć
                    miesięcy osobnego życia to często minimum, jakie sądy uznają
                    za wystarczający sygnał trwałości — choć ustawa
                    nie wprowadza sztywnego terminu.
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
                    małżonka, z winy obojga, albo — na zgodny wniosek stron —
                    <strong> bez orzekania o winie</strong>. Wybór wpływa na czas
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
                          "Czas: zwykle 1–3 miesiące, często jedna rozprawa.",
                          "Koszt: niższe wynagrodzenie pełnomocnika.",
                          "Mniej stresu emocjonalnego.",
                          "Brak alimentacji między małżonkami poza wyjątkami.",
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
                          "Czas: 1–3 lata, czasem dłużej.",
                          "Postępowanie dowodowe: świadkowie, dokumenty, SMS-y, bilingi.",
                          "Możliwość szerszej alimentacji od małżonka wyłącznie winnego.",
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
                    Jeśli rozwód orzeczony jest bez winy lub z winy obojga, małżonek
                    znajdujący się w niedostatku może żądać alimentacji
                    tylko w ograniczonym zakresie i przez okres zwykle do 5 lat od orzeczenia
                    rozwodu. Natomiast jeśli sąd orzeka wyłączną winę jednego
                    małżonka, drugi — nawet niebedący w niedostatku — może
                    żądać świadczenia, jeżeli rozwód powoduje
                    <em> istotne pogorszenie jego sytuacji materialnej</em>.
                    Tu obowiązek jest bezterminowy.
                  </p>
                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    <strong>Wpływ na podział majątku.</strong> Wyrok rozwodowy co do
                    zasady nie wpływa na zasady podziału wspólnego majątku —
                    podział odbywa się w osobnym postępowaniu (nieprocesowym). Wina
                    sama w sobie nie daje większego udziału, ale może mieć znaczenie
                    przy żądaniu ustalenia nierównych udziałów (art. 43 § 2 KRO)
                    — wymaga jednak „ważnych powodów”, które sąd ocenia
                    indywidualnie.
                  </p>
                  <p
                    className="text-base leading-relaxed"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    <strong>Emocjonalny koszt winy.</strong> Sprawa z winą często oznacza
                    kilkanaście rozpraw, przesłuchania świadków (rodzin, znajomych),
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
                        desc: "Potrzebujesz: odpisu skróconego aktu małżeństwa (ważny nie wcześniej niż 3 miesiące), odpisów aktów urodzenia wszystkich wspólnych małoletnich dzieci, a także dowodów dokumentujących rozkład pożycia (korespondencja, świadectwo pracy, zaświadczenia o zarobkach, jeśli dotyczą alimentacji). Przy winie — SMS-y, e-maile, zdjęcia, wydruki z komunikatorów.",
                      },
                      {
                        num: "02",
                        title: "Ustal, czego żądasz od sądu",
                        desc: "W pozwie musisz wskazać: czy chcesz orzeczenia winy (i czyjej), komu ma być powierzona piecza nad dziećmi, jak ma być uregulowana władza rodzicielska, wysokość alimentacji na dzieci, harmonogram kontaktów i ewentualnie sposób korzystania ze wspólnego mieszkania.",
                      },
                      {
                        num: "03",
                        title: "Wybierz właściwy sąd",
                        desc: "Sprawy rozwodowe rozpoznaje zawsze Sąd Okręgowy (nie Rejonowy). Właściwy miejscowo jest sąd, w którego okręgu małżonkowie mieli ostatnie wspólne miejsce zamieszkania — o ile którekolwiek z nich tam jeszcze mieszka. Jeśli nie — sąd miejsca zamieszkania pozwanego, a w ostateczności powoda.",
                      },
                      {
                        num: "04",
                        title: "Wypełnij pozew i uiszcza opłatę",
                        desc: "Pozew musi zawierać: oznaczenie sądu, strony (imiona, nazwiska, adresy, PESEL-e), żądania (petitum), szczegółowe uzasadnienie, wyliczenie dowodów, załączniki i podpis. Do pozwu dołączasz dowód uiszczenia opłaty sądowej 600 zł (przelew na konto sądu albo znaki opłaty sądowej).",
                      },
                      {
                        num: "05",
                        title: "Złóż pozew w sądzie",
                        desc: "Pozew wraz z odpisem dla strony przeciwnej i wszystkimi załącznikami składasz w biurze podawczym sądu, wysyłasz poleconym (licząc datę nadania) albo — jeśli sąd prowadzi elektroniczne biuro podawcze — przez PZP/Portal Informacyjny. Spór rozwodowy nie jest dostępny w EPU (e-sąd rozpoznaje tylko roszczenia pieniężne).",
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
                        trwania małżeństwa.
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
                    dochodach i źródłach utrzymania (formularz urzędowy). Sąd
                    ocenia, czy uiszczenie opłaty uszczupliłoby środki niezbędne do
                    utrzymania.
                  </p>
                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Po uprawomocnieniu wyroku sąd z urzędu zwraca powodowi połowę
                    opłaty (300 zł), jeżeli strony zgodnie wniosły o rozwód bez
                    orzekania o winie — to realne oszczędności.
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
                        desc: "2 000–8 000 zł w zależności od stopnia skomplikowania, liczby rozpraw i kwestii dodatkowych (wina, dzieci, podział majątku).",
                      },
                      {
                        label: "Mediacja rodzinna",
                        desc: "Od 150 do 450 zł za posiedzenie (rozporządzenie MS). W niektórych przypadkach opłaca ją państwo.",
                      },
                      {
                        label: "Opłata od wniosku o zabezpieczenie",
                        desc: "100 zł — wniosek o zabezpieczenie alimentacji lub kontaktów na czas procesu.",
                      },
                      {
                        label: "Opłata od apelacji",
                        desc: "Równa opłacie od pozwu, czyli 600 zł (lub połowa, gdy apelacja dotyczy tylko części).",
                      },
                      {
                        label: "Opłata od pozwu wzajemnego",
                        desc: "Również 600 zł, jeżeli pozwany wnosi o rozwód z odmiennym żądaniem co do winy.",
                      },
                      {
                        label: "Opinia biegłego (OZSS)",
                        desc: "500–1 500 zł — zaliczka na opinię Opiniodawczego Zespołu Specjalistów Sądowych, jeśli sąd ją zarządzi przy sporze o pieczę lub kontakty.",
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
                    Łącznie rozwód bez winy z dziećmi może kosztować ok.
                    2 500–4 500 zł, a rozwód z winą i sporem o pieczę —
                    6 000–15 000 zł i więcej. Warto świadomie planować budżet
                    od samego początku.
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
                    Gdy w małżeństwie są małoletnie dzieci, wyrok rozwodowy
                    musi z urzędu zawierać rozstrzygnięcie o <strong>władzy
                    rodzicielskiej</strong>, miejscu zamieszkania dzieci, <strong>kontaktach</strong>
                    {" "}oraz <strong>alimentacji</strong>. To nie jest opcjonalne — sąd
                    nie wyda wyroku rozwodowego, dopóki nie ustali tych kwestii.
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
                        desc: "Oboje rodzice podejmują decyzje w istotnych sprawach dziecka (szkoła, zdrowie, wyjazdy zagraniczne). Wymaga gotowości do współpracy.",
                      },
                      {
                        label: "Władza ograniczona jednemu rodzicowi",
                        desc: "Drugi rodzic zachowuje prawo do współdecydowania w wybranych kwestiach (np. leczenie, wybór szkoły) — zakres określa sąd.",
                      },
                      {
                        label: "Pozbawienie lub zawieszenie władzy",
                        desc: "Stosowane w razie trwałej przeszkody lub rażącego zaniedbywania obowiązków rodzicielskich.",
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
                    <strong>Miejsce zamieszkania i kontakty.</strong> Sąd wskazuje, przy
                    którym rodzicu dziecko będzie miało stałe miejsce zamieszkania.
                    Z drugim rodzicem ustala się harmonogram kontaktów — typowe:
                    co drugi weekend, połowa wakacji i ferii, naprzemienne święta.
                    Coraz popularniejsza jest <strong>piecza naprzemienna</strong>, czyli
                    równorzędny podział czasu — wymaga jednak zgodnej woli
                    rodziców i bliskiej odległości mieszkań.
                  </p>

                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    <strong>Alimenty na dzieci — art. 135 KRO.</strong> Zakres obowiązku
                    alimentacyjnego zależy od <em>usprawiedliwionych potrzeb uprawnionego</em>
                    {" "}oraz <em>zarobkowych i majątkowych możliwości zobowiązanego</em>.
                    W praktyce sądy zasądzają alimenty zwykle od 500 zł wzwyż —
                    w większych miastach i przy wyższych dochodach rodzica typowe
                    kwoty to 800–2 500 zł na dziecko. Kwota nie jest stała — w
                    odrębnym postępowaniu można żądać jej podwyższenia, gdy
                    wzrosną potrzeby dziecka albo możliwości zobowiązanego.
                  </p>

                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    <strong>Plan wychowawczy (od 2022 r.).</strong> Nowelizacja Kodeksu
                    rodzinnego i opiekuńczego umocniła rolę pisemnego porozumienia
                    rodziców o sposobie wykonywania władzy rodzicielskiej i utrzymywania
                    kontaktów. Sąd żąda przedstawienia planu na początku sprawy
                    — zgodne porozumienie znacznie skraca proces i ogranicza udział
                    biegłych.
                  </p>

                  <p
                    className="text-base leading-relaxed"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Warto wiedzieć: alimenty zasądzone w wyroku rozwodowym mają
                    klauzulę wykonalności z urzędu. Jeśli rodzic ich nie płaci,
                    możesz skierować sprawę bezpośrednio do komornika, a dodatkowo
                    skorzystać z Funduszu Alimentacyjnego (przy spełnieniu kryterium
                    dochodowego).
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
                    href="/zgloszenie"
                    className="inline-flex items-center gap-2 px-7 py-3.5 rounded-[var(--radius-button)] font-semibold text-white transition-colors shadow-md text-sm"
                    style={{ background: "var(--color-brand-primary)" }}
                  >
                    Przygotuj pozew rozwodowy z AI
                    <ArrowRight size={16} />
                  </Link>
                  <p
                    className="text-xs mt-3"
                    style={{ color: "var(--color-text-muted)" }}
                  >
                    Analiza prawna od 149 zł · Płatność po zapoznaniu się z wyceną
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
                      Przygotuj pozew rozwodowy z AI
                    </h3>
                    <p
                      className="text-sm leading-relaxed mb-5"
                      style={{ color: "var(--color-text-light-secondary)" }}
                    >
                      Opisz sytuację rodzinną, wgraj dokumenty. Kompletny pozew
                      z petitum i uzasadnieniem — od 149 zł.
                    </p>
                    <Link
                      href="/zgloszenie"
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
                      style={{ color: "var(--color-brand-gold)" }}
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
