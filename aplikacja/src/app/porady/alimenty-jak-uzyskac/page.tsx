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
  Scale,
  Heart,
  Gavel,
  ChevronRight,
} from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import PrzepisyPoradnika from "@/components/seo/PrzepisyPoradnika";
import ZastrzezeniePrawne from "@/components/ZastrzezeniePrawne";
import { breadcrumbSchema } from "@/lib/schema";
import PomocPrawnaWMiescie from "@/components/seo/PomocPrawnaWMiescie";
import SekcjaFaq from "@/components/seo/SekcjaFaq";

/* ─── METADATA ───────────────────────────────────────────────────────────────────── */

export const metadata: Metadata = {
  title: "Alimenty — jak uzyskać i egzekwować",
  description:
    "Kompleksowy przewodnik po alimentach: komu się należą, jak wyliczyć kwotę, jak złożyć pozew i egzekwować świadczenia. Fundusz Alimentacyjny i art. 209 KK.",
  keywords: [
    "alimenty",
    "jak uzyskać alimenty",
    "pozew o alimenty",
    "wysokość alimentów",
    "egzekucja alimentów",
    "fundusz alimentacyjny",
    "podwyższenie alimentów",
    "alimenty na dziecko",
    "art. 133 KRO",
    "art. 135 KRO",
  ],
  alternates: {
    canonical: "https://e-kancelaria.app/porady/alimenty-jak-uzyskac",
  },
  openGraph: {
    title: "Alimenty — jak uzyskać i egzekwować",
    description:
      "Komu należą się alimenty, jaka kwota, jak napisać pozew i co zrobić gdy rodzic nie płaci. Praktyczny przewodnik rodzinno-prawny.",
    url: "https://e-kancelaria.app/porady/alimenty-jak-uzyskac",
    siteName: "e-kancelaria.app",
    locale: "pl_PL",
    type: "article",
    images: [
      {
        url: "https://e-kancelaria.app/og-image.png",
        width: 1200,
        height: 630,
        alt: "Alimenty — jak uzyskać i egzekwować",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Alimenty — jak uzyskać i egzekwować",
    description: "Pozew, wysokość świadczenia, egzekucja, Fundusz Alimentacyjny.",
    images: ["https://e-kancelaria.app/og-image.png"],
  },
};

/* ─── JSON-LD SCHEMA ─────────────────────────────────────────────────────────────────── */

const articleSchema = {
  "@context": "https://schema.org",
  "@type": "Article",
  headline: "Alimenty — jak uzyskać i egzekwować",
  description:
    "Kompleksowy przewodnik po alimentach: komu się należą, jak wyliczyć kwotę, jak złożyć pozew i egzekwować świadczenia.",
  datePublished: "2026-04-16T00:00:00+02:00",
  dateModified: dataStrony("/porady/alimenty-jak-uzyskac"),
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
    "@id": "https://e-kancelaria.app/porady/alimenty-jak-uzyskac",
  },
  image: "https://e-kancelaria.app/og-image.png",
  keywords:
    "alimenty, pozew o alimenty, fundusz alimentacyjny, egzekucja alimentów, art. 133 KRO, art. 135 KRO",
  articleSection: "Prawo rodzinne",
  inLanguage: "pl",
};

const breadcrumbs = breadcrumbSchema([
  { name: "Start", url: "/" },
  { name: "Porady prawne", url: "/porady" },
  { name: "Alimenty — jak uzyskać", url: "/porady/alimenty-jak-uzyskac" },
]);

const faqSchema = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: [
    {
      "@type": "Question",
      name: "Ile wynoszą alimenty na dziecko?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Brak sztywnych widełek. Sąd ocenia uzasadnione potrzeby dziecka i możliwości zarobkowe rodzica (art. 135 KRO). Typowe kwoty: 500–2000 zł miesięcznie.",
      },
    },
    {
      "@type": "Question",
      name: "Czy pozew o alimenty kosztuje?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Nie. Pozew dziecka o alimenty jest zwolniony z opłaty sądowej (art. 96 ust. 1 pkt 2 UKSC). Dorosły pozywający o alimenty od rodzica — opłata 5% wartości rocznego świadczenia.",
      },
    },
    {
      "@type": "Question",
      name: "Co zrobić, gdy rodzic nie płaci alimentów?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Złóż wniosek do komornika. Jeśli egzekucja bezskuteczna — wystąp o świadczenie z Funduszu Alimentacyjnego (do 500 zł/mies). Niepłacenie alimentów to przestępstwo z art. 209 KK (do 2 lat więzienia).",
      },
    },
  ],
};

/* ─── RELATED ARTICLES ───────────────────────────────────────────────────────────────────── */

const relatedArticles = [
  {
    slug: "rozwod-krok-po-kroku",
    title: "Rozwód krok po kroku — jak złożyć pozew",
    category: "Prawo rodzinne",
    readTime: "9 min",
    Icon: Heart,
  },
  {
    slug: "windykacja-jak-sie-bronic",
    title: "Windykacja — jak się bronić skutecznie",
    category: "Prawo cywilne",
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

/* ─── TOC DATA ─────────────────────────────────────────────────────────────────────── */

const tocItems = [
  { id: "komu-alimenty", label: "Komu należą się alimenty?" },
  { id: "jaka-kwota", label: "Jaka kwota alimentów?" },
  { id: "jak-zlozyc-pozew", label: "Jak złożyć pozew — krok po kroku" },
  { id: "podwyzszenie-obnizenie", label: "Podwyższenie i obniżenie alimentów" },
  { id: "egzekucja", label: "Egzekucja alimentów — gdy nie płaci" },
  { id: "jak-pomozemy", label: "Jak e-kancelaria.app może pomóc?" },
];

/* ─── PAGE ───────────────────────────────────────────────────────────────────────── */

export default function AlimentyJakUzyskacPage() {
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

        {/* ── ARTICLE HERO ────────────────────────────────────────────────────────────── */}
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
                Alimenty — jak uzyskać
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
                  8 min czytania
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
                Alimenty — jak uzyskać i egzekwować
              </h1>

              <p
                className="text-lg leading-relaxed"
                style={{ color: "var(--color-text-light-secondary)" }}
              >
                Alimenty to{" "}
                <strong style={{ color: "var(--color-brand-gold)" }}>
                  obowiązek ustawowy
                </strong>{" "}
                dostarczania środków utrzymania i wychowania. Ten
                przewodnik wyjaśni, komu przysługują, jak wyliczyć
                kwotę, złożyć pozew i co zrobić, gdy
                zobowiązany nie płaci.
              </p>
            </div>
          </div>
        </header>

        {/* ── ARTICLE BODY + SIDEBAR ──────────────────────────────────────────────── */}
        <div
          className="py-16"
          style={{ background: "var(--color-bg-page)" }}
        >
          <div className="mx-auto max-w-[var(--container-wide)] px-6">
            <div className="flex flex-col lg:flex-row gap-12 lg:gap-16">

              {/* ── MAIN CONTENT ─────────────────────────────────────────── */}
              <article className="flex-1 min-w-0 max-w-3xl">

                {/* SECTION 1 — Komu alimenty */}
                <section id="komu-alimenty" className="mb-12 scroll-mt-32">
                  <h2
                    className="text-3xl md:text-4xl font-bold font-display mb-5"
                    style={{
                      fontFamily: "var(--font-display)",
                      color: "var(--color-text-primary)",
                    }}
                  >
                    Komu należą się alimenty?
                  </h2>
                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Obowiązek alimentacyjny wynika z Kodeksu rodzinnego i
                    opiekuńczego (art. 128 i nast. KRO). Dotyczy krewnych w
                    linii prostej (rodzice – dzieci, dziadkowie –
                    wnuki), małżonków oraz w wyjątkowych
                    wypadkach rodzeństwa. Alimenty to nie „darowizna”
                    — to ustawowo wymagalne świadczenie pieniężne.
                  </p>

                  <div className="space-y-3 mt-6">
                    {[
                      {
                        label: "Dziecko niepełnoletnie",
                        desc: "Rodzice są zobowiązani do utrzymania dziecka do 18. roku życia — i dłużej, jeśli dziecko nie jest w stanie samodzielnie się utrzymać (np. kontynuuje edukację w liceum, studiach, szkole zawodowej)",
                      },
                      {
                        label: "Dziecko pełnoletnie uczące się",
                        desc: "Obowiązek trwa tak długo, jak długo dziecko czyni postępy w nauce i nie może samodzielnie się utrzymać — ale nie bez ograniczeń, jeśli dziecko zaniedbuje naukę",
                      },
                      {
                        label: "Rodzic od dorosłego dziecka",
                        desc: "Rodzic w niedostatku może żądać alimentów od dorosłego dziecka (art. 128 i art. 133 KRO) — gdy sam nie jest w stanie się utrzymać",
                      },
                      {
                        label: "Między małżonkami po rozwodzie",
                        desc: "Po rozwodzie małżonek w niedostatku może żądać alimentów od byłego małżonka (art. 60 KRO); jeśli małżonek został uznany za wyłącznie winnego rozkładu pożycia — obowiązek jest rozszerzony",
                      },
                      {
                        label: "Rodzeństwo w wyjątkowych sytuacjach",
                        desc: "Obowiązek alimentacyjny między rodzeństwem istnieje tylko wtedy, gdy osoba uprawniona jest w niedostatku, a zobowiązany możliwości zarobkowe i majątkowe pozwalają na wsparcie bez uszczerbku dla własnej rodziny",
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
                    className="text-base leading-relaxed mt-6"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Kluczowa zasada: obowiązek alimentacyjny rodziców
                    wobec dzieci (art. 133 § 1 KRO) istnieje niezależnie
                    od tego, czy rodzice pozostają w związku małżeńskim.
                    Nie wygasa wskutek rozwodu, separacji ani pozbawienia
                    władzy rodzicielskiej. Obydwoje rodziców odpowiada
                    solidarnie za utrzymanie dziecka — proporcjonalnie do
                    możliwości zarobkowych.
                  </p>
                </section>

                {/* SECTION 2 — Jaka kwota */}
                <section id="jaka-kwota" className="mb-12 scroll-mt-32">
                  <h2
                    className="text-3xl md:text-4xl font-bold font-display mb-5"
                    style={{
                      fontFamily: "var(--font-display)",
                      color: "var(--color-text-primary)",
                    }}
                  >
                    Jaka kwota alimentów?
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
                        Brak sztywnych widełek
                      </p>
                      <p
                        className="text-sm leading-relaxed"
                        style={{ color: "var(--color-text-secondary)" }}
                      >
                        Ustawa nie określa „tabel” wysokości alimentów.
                        Sąd w każdej sprawie samodzielnie ocenia
                        okoliczności na podstawie art. 135 KRO. Typowe kwoty
                        w Polsce to 500–2000 zł miesięcznie na jedno
                        dziecko.
                      </p>
                    </div>
                  </div>

                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Artykuł 135 § 1 KRO ustanawia dwa kryteria, które
                    sąd rozważa łącznie:
                  </p>

                  <div className="space-y-4 mb-6">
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
                        1. Uzasadnione potrzeby uprawnionego
                      </p>
                      <p
                        className="text-sm leading-relaxed mb-2"
                        style={{ color: "var(--color-text-secondary)" }}
                      >
                        To realne, adekwatne do wieku i sytuacji wydatki:
                        wyżywienie, odzież, obuwie, środki higieny,
                        leczenie i leki, koszty szkoły (podręczniki,
                        składki, wycieczki), zajęcia dodatkowe, udział
                        w kosztach mieszkania, transport, rozrywka stosowna do
                        wieku.
                      </p>
                      <p
                        className="text-sm leading-relaxed"
                        style={{ color: "var(--color-text-secondary)" }}
                      >
                        Dziecko ma prawo do życia na zbliżonej stopie co
                        rodzic — jeśli rodzic jest dobrze sytuowany,
                        potrzeby dziecka ocenia się szerzej, nie tylko
                        minimalnie.
                      </p>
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
                        2. Możliwości zarobkowe i majątkowe zobowiązanego
                      </p>
                      <p
                        className="text-sm leading-relaxed mb-2"
                        style={{ color: "var(--color-text-secondary)" }}
                      >
                        Sąd bada nie tylko faktyczne zarobki, ale to, ile
                        rodzic mógłby zarobić przy pełnym wykorzystaniu
                        swoich kwalifikacji i sił. Celowe rzucanie pracy lub
                        „optymalizacja podatkowa” zaniżająca dochody
                        nie chroni przed obowiązkiem.
                      </p>
                      <p
                        className="text-sm leading-relaxed"
                        style={{ color: "var(--color-text-secondary)" }}
                      >
                        Uwzględniane są również dochody z najmu,
                        działalności gospodarczej, oszczędności i
                        majątek (samochody, nieruchomości).
                      </p>
                    </div>
                  </div>

                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Wkład rodzica, który sprawuje osobistą pieczę nad
                    dzieckiem, ma wartość i podlega uwzględnieniu —
                    można w całości lub w części zrealizować obowiązek
                    alimentacyjny osobistymi staraniami o utrzymanie i
                    wychowanie (art. 135 § 2 KRO). Dlatego zazwyczaj
                    świadczenie płaci rodzic, z którym dziecko nie
                    mieszka.
                  </p>
                  <p
                    className="text-base leading-relaxed"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    W praktyce orzeczniczej sądy najczęściej zasądzają
                    kwoty w przedziale 500–2000 zł miesięcznie, przy
                    czym w przypadku rodziców o wysokich dochodach lub
                    dzieci o szczególnych potrzebach (leczenie, rehabilitacja)
                    kwoty mogą być znacznie wyższe.
                  </p>
                </section>

                {/* SECTION 3 — Krok po kroku */}
                <section id="jak-zlozyc-pozew" className="mb-12 scroll-mt-32">
                  <h2
                    className="text-3xl md:text-4xl font-bold font-display mb-6"
                    style={{
                      fontFamily: "var(--font-display)",
                      color: "var(--color-text-primary)",
                    }}
                  >
                    Jak złożyć pozew o alimenty — krok po kroku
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
                        Brak opłaty dla dziecka
                      </p>
                      <p
                        className="text-sm leading-relaxed"
                        style={{ color: "var(--color-text-secondary)" }}
                      >
                        Zgodnie z art. 96 ust. 1 pkt 2 ustawy o kosztach
                        sądowych w sprawach cywilnych (UKSC), strona
                        dochodząca roszczeń alimentacyjnych na rzecz
                        dziecka jest zwolniona od kosztu sądowego. Pozew o
                        alimenty dla dziecka nie wymaga żadnej opłaty.
                      </p>
                    </div>
                  </div>

                  <div className="space-y-5">
                    {[
                      {
                        num: "01",
                        title: "Zbierz dokumenty",
                        desc: "Przygotuj: skrócony odpis aktu urodzenia dziecka (z USC), zaświadczenie o dochodach rodzica wnoszącego pozew (PIT, umowa o pracę), zestawienie miesięcznych wydatków na dziecko (rachunki, faktury, paragony), dokumenty dotyczące leczenia i zajęć dodatkowych, dowody dotyczące dochodów zobowiązanego (jeśli posiadasz).",
                      },
                      {
                        num: "02",
                        title: "Wylicz kwotę potrzeb dziecka",
                        desc: "Sporządź tabelę miesięcznych wydatków: wyżywienie, mieszkanie (udział dziecka w czynszu i opłatach), odzież i obuwie, środki higieny, koszty szkoły, leczenie, zajęcia dodatkowe, transport, wypoczynek. Wyliczenie ma być realne — nie zawyżone, ale pokazujące rzeczywistą skalę potrzeb.",
                      },
                      {
                        num: "03",
                        title: "Wybierz właściwy sąd",
                        desc: "Właściwy jest Sąd Rejonowy miejsca zamieszkania osoby uprawnionej do alimentów (dziecka) — art. 32 KPC daje uprawnionemu wybór między sądem właściwości ogólnej pozwanego a sądem miejsca zamieszkania uprawnionego. W praktyce składa się pozew w sądzie najbliższym dziecku.",
                      },
                      {
                        num: "04",
                        title: "Wypełnij pozew",
                        desc: "Pozew powinien zawierać: oznaczenie sądu, stron (małoletnie dziecko reprezentowane przez rodzica — przedstawiciela ustawowego), żądanie (petitum) z konkretną kwotą miesięcznych alimentów płatnych do rąk rodzica do 10. dnia każdego miesiąca z odsetkami ustawowymi za opóźnienie, wniosek o udzielenie zabezpieczenia (alimenty tymczasowe), uzasadnienie, listę załączników, podpis.",
                      },
                      {
                        num: "05",
                        title: "Złóż pozew w sądzie",
                        desc: "Pozew wraz z odpisem dla strony przeciwnej możesz złożyć osobiście w biurze podawczym sądu lub wysłać listem poleconym. Do pozwu dołącz wszystkie dokumenty w odpisach. Warto od razu złożyć wniosek o zabezpieczenie — sąd może udzielić alimentów tymczasowych jeszcze przed zakończeniem sprawy.",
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
                    className="text-base leading-relaxed mt-6"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Od momentu złożenia pozwu do pierwszej rozprawy
                    zazwyczaj mija 2–4 miesiące. Sąd może udzielić
                    zabezpieczenia (alimenty tymczasowe) już na wstępie
                    sprawy — to ważne, jeśli dziecko potrzebuje
                    środków natychmiast. Zabezpieczenie obowiązuje do
                    prawomocnego zakończenia sprawy.
                  </p>
                </section>

                {/* SECTION 4 — Podwyższenie / obniżenie */}
                <section id="podwyzszenie-obnizenie" className="mb-12 scroll-mt-32">
                  <h2
                    className="text-3xl md:text-4xl font-bold font-display mb-5"
                    style={{
                      fontFamily: "var(--font-display)",
                      color: "var(--color-text-primary)",
                    }}
                  >
                    Podwyższenie i obniżenie alimentów
                  </h2>
                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Zgodnie z art. 138 KRO, w razie zmiany stosunków można
                    żądać zmiany orzeczenia lub umowy dotyczącej
                    obowiązku alimentacyjnego. Oznacza to, że zarówno
                    uprawniony, jak i zobowiązany mogą wnieść pozew o
                    podwyższenie lub obniżenie alimentów w każdej
                    chwili, gdy zmienią się okoliczności.
                  </p>

                  <h3
                    className="text-xl font-bold font-display mt-8 mb-3"
                    style={{
                      fontFamily: "var(--font-display)",
                      color: "var(--color-text-primary)",
                    }}
                  >
                    Podstawy podwyższenia alimentów
                  </h3>
                  <div className="space-y-3 mb-6">
                    {[
                      {
                        label: "Wzrost potrzeb dziecka",
                        desc: "Rozpoczęcie nauki w szkole/przedszkolu, przejście do szkoły średniej, studia, zajęcia dodatkowe, ortodoncja",
                      },
                      {
                        label: "Choroba lub niepełnosprawność",
                        desc: "Pojawienie się schorzenia wymagającego leczenia, rehabilitacji, specjalnej diety lub opieki",
                      },
                      {
                        label: "Wzrost dochodów zobowiązanego",
                        desc: "Awans, zmiana pracy na lepiej płatną, uzyskanie nowych źródeł dochodu",
                      },
                      {
                        label: "Wzrost kosztów utrzymania",
                        desc: "Inflacja i ogólny wzrost cen istotnie zmieniający wartość przyznanych alimentów",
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

                  <h3
                    className="text-xl font-bold font-display mt-8 mb-3"
                    style={{
                      fontFamily: "var(--font-display)",
                      color: "var(--color-text-primary)",
                    }}
                  >
                    Podstawy obniżenia alimentów
                  </h3>
                  <div className="space-y-3 mb-6">
                    {[
                      {
                        label: "Spadek dochodów zobowiązanego",
                        desc: "Utrata pracy, choroba, niezdolność do wykonywania zawodu, ograniczenie działalności",
                      },
                      {
                        label: "Nowe zobowiązania rodzinne",
                        desc: "Urodzenie się kolejnego dziecka — obowiązek alimentacyjny ulega rozdzieleniu na więcej osób",
                      },
                      {
                        label: "Samodzielne utrzymanie uprawnionego",
                        desc: "Dorosłe dziecko rozpoczęło pracę zarobkową, ukończyło studia lub zaniedbuje naukę",
                      },
                      {
                        label: "Zmiana stopy życiowej",
                        desc: "Spadek poziomu życia zobowiązanego lub znaczna poprawa sytuacji uprawnionego",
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
                    Pozew o podwyższenie lub obniżenie składa się w
                    Sądzie Rejonowym miejsca zamieszkania uprawnionego.
                    Warto okresowo (co 2–3 lata) wracać do wysokości
                    alimentów — szczególnie przy inflacji i
                    zmieniających się potrzebach dziecka. Sąd bada
                    zmiany od ostatniego orzeczenia, a nie od początku.
                  </p>
                </section>

                {/* SECTION 5 — Egzekucja */}
                <section id="egzekucja" className="mb-12 scroll-mt-32">
                  <h2
                    className="text-3xl md:text-4xl font-bold font-display mb-5"
                    style={{
                      fontFamily: "var(--font-display)",
                      color: "var(--color-text-primary)",
                    }}
                  >
                    Egzekucja alimentów — co gdy nie płaci?
                  </h2>
                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Zasądzenie alimentów to dopiero połowa drogi.
                    Niestety, w praktyce znaczna część zobowiązanych
                    uchyla się od płatności. Polski system prawny oferuje
                    jednak skuteczne narzędzia egzekucji — od komornika po
                    odpowiedzialność karną.
                  </p>

                  <h3
                    className="text-xl font-bold font-display mt-8 mb-3"
                    style={{
                      fontFamily: "var(--font-display)",
                      color: "var(--color-text-primary)",
                    }}
                  >
                    Krok 1: Klauzula wykonalności i komornik
                  </h3>
                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Wyrok alimentacyjny po uprawomocnieniu staje się tytułem
                    egzekucyjnym. Aby rozpocząć egzekucję, złóż w
                    sądzie wniosek o nadanie klauzuli wykonalności (w
                    sprawach alimentacyjnych sąd często nadaje ją z
                    urzędu). Z tytułem wykonawczym udajesz się do
                    komornika sądowego właściwego dla miejsca
                    zamieszkania dłużnika lub według wyboru wierzyciela.
                  </p>
                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Komornik może zająć: wynagrodzenie za pracę (do 3/5
                    wysokości w przypadku alimentów), rachunki bankowe,
                    świadczenia ZUS, zwrot podatku, ruchomości, a w
                    ostateczności nieruchomości. Alimenty mają wyższą
                    kategorię uprzywilejowania niż zwykłe długi.
                  </p>

                  <h3
                    className="text-xl font-bold font-display mt-8 mb-3"
                    style={{
                      fontFamily: "var(--font-display)",
                      color: "var(--color-text-primary)",
                    }}
                  >
                    Krok 2: Fundusz Alimentacyjny (FA)
                  </h3>
                  <div
                    className="flex gap-4 p-5 rounded-xl mb-4 border"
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
                        Świadczenie z FA — do 500 zł/mies
                      </p>
                      <p
                        className="text-sm leading-relaxed"
                        style={{ color: "var(--color-text-secondary)" }}
                      >
                        Podstawa prawna: art. 2 ust. 2 ustawy z 7 września
                        2007 r. o pomocy osobom uprawnionym do alimentów
                        (UoPoUA). Jeśli egzekucja komornicza jest bezskuteczna,
                        Fundusz Alimentacyjny wypłaca świadczenie w kwocie
                        zasądzonych alimentów, nie większej niż 500
                        zł miesięcznie.
                      </p>
                    </div>
                  </div>
                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Warunki otrzymania świadczenia z Funduszu Alimentacyjnego:
                    bezskuteczna egzekucja w ciągu ostatnich 2 miesięcy
                    (zaświadczenie od komornika), kryterium dochodowe
                    (do 30 września 2026 r. — 1209 zł netto na osobę
                    w rodzinie; od 1 października 2026 r. — 1665 zł; jeśli
                    przekroczysz próg — stosuje się zasadę „złotówka za
                    złotówkę”), wiek dziecka do 18 lat lub do 25 lat
                    w przypadku nauki, bez ograniczeń wieku w przypadku
                    orzeczenia niepełnosprawności.
                  </p>
                  <p
                    className="text-sm leading-relaxed mb-4"
                    style={{ color: "var(--color-text-muted)" }}
                  >
                    Progi kwotowe świadczenia i kryterium dochodowego są waloryzowane
                    i mogą się zmienić w trakcie roku — przed złożeniem wniosku sprawdź
                    aktualną wysokość na stronie organu wypłacającego lub w ośrodku pomocy
                    społecznej właściwym dla miejsca zamieszkania.
                  </p>
                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Wniosek o świadczenie składasz w gminie miejsca
                    zamieszkania (Ośrodek Pomocy Społecznej, wydział
                    świadczeń rodzinnych) lub elektronicznie przez portal
                    Emp@tia. Do wniosku dołączasz tytuł wykonawczy,
                    zaświadczenie o bezskuteczności egzekucji i oświadczenie
                    o dochodach.
                  </p>

                  <h3
                    className="text-xl font-bold font-display mt-8 mb-3"
                    style={{
                      fontFamily: "var(--font-display)",
                      color: "var(--color-text-primary)",
                    }}
                  >
                    Krok 3: Odpowiedzialność karna — art. 209 KK
                  </h3>
                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Uporczywe uchylanie się od wykonania obowiązku
                    alimentacyjnego jest przestępstwem z art. 209 Kodeksu
                    karnego. Łączna wysokość powstałych zaległości
                    musi stanowić równowartość co najmniej 3 świadczeń
                    okresowych (czyli trzy miesiące niepłacenia) lub
                    opóźnienie musi wynosić co najmniej 3 miesiące w
                    przypadku świadczenia innego niż okresowe.
                  </p>
                  <div className="space-y-3 mb-4">
                    <div
                      className="p-4 rounded-xl border"
                      style={{
                        background: "var(--color-bg-surface)",
                        borderColor: "var(--color-border-subtle)",
                      }}
                    >
                      <p
                        className="font-semibold text-sm mb-1"
                        style={{ color: "var(--color-text-primary)" }}
                      >
                        Art. 209 § 1 KK
                      </p>
                      <p
                        className="text-sm leading-relaxed"
                        style={{ color: "var(--color-text-secondary)" }}
                      >
                        Grzywna, ograniczenie wolności albo pozbawienie
                        wolności do 1 roku.
                      </p>
                    </div>
                    <div
                      className="p-4 rounded-xl border"
                      style={{
                        background: "var(--color-bg-surface)",
                        borderColor: "var(--color-border-subtle)",
                      }}
                    >
                      <p
                        className="font-semibold text-sm mb-1"
                        style={{ color: "var(--color-text-primary)" }}
                      >
                        Art. 209 § 1a KK (typ kwalifikowany)
                      </p>
                      <p
                        className="text-sm leading-relaxed"
                        style={{ color: "var(--color-text-secondary)" }}
                      >
                        Jeśli sprawca naraża uprawnionego na niemożność
                        zaspokojenia podstawowych potrzeb życiowych —
                        pozbawienie wolności do 2 lat.
                      </p>
                    </div>
                  </div>
                  <p
                    className="text-base leading-relaxed"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Ściganie przestępstwa odbywa się na wniosek
                    pokrzywdzonego, organu pomocy społecznej lub podmiotu
                    podejmującego działania wobec dłużnika alimentacyjnego.
                    Jeżeli pokrzywdzonemu przyznano świadczenie z FA —
                    ściganie następuje z urzędu.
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
                    Sprawa alimentacyjna to nie tylko formularz — to
                    rzetelne wyliczenie potrzeb, realna ocena możliwości
                    zarobkowych i solidna argumentacja. Opisz sytuację, wgraj
                    dokumenty (odpis aktu urodzenia, zaświadczenia o
                    dochodach, zestawienie wydatków). Platforma przygotuje
                    kompletny pozew z petitum, uzasadnieniem i wnioskiem o
                    zabezpieczenie — gotowy do złożenia w sądzie.
                  </p>

                  <ul className="space-y-2.5 mb-7">
                    {[
                      "Analiza sytuacji rodzinnej i prawna ocena uprawnień",
                      "Wyliczenie uzasadnionej kwoty alimentów na podstawie potrzeb dziecka",
                      "Pozew z petitum, uzasadnieniem i wnioskiem o zabezpieczenie",
                      "Strategia egzekucji — komornik, Fundusz Alimentacyjny, art. 209 KK",
                      "Pisma o podwyższenie lub obniżenie alimentów (art. 138 KRO)",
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
                    href="/zgloszenie"
                    className="inline-flex items-center gap-2 px-7 py-3.5 rounded-[var(--radius-button)] font-semibold text-white transition-colors shadow-md text-sm"
                    style={{ background: "var(--color-brand-primary)" }}
                  >
                    Napisz pozew o alimenty z pomocą AI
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

              {/* ── SIDEBAR ──────────────────────────────────────────────── */}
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
                      Pozew o alimenty z pomocą AI
                    </h3>
                    <p
                      className="text-sm leading-relaxed mb-5"
                      style={{ color: "var(--color-text-light-secondary)" }}
                    >
                      Opisz sytuację, wgraj dokumenty. Gotowy pozew z
                      uzasadnieniem i wnioskiem o zabezpieczenie. Od 149 zł.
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
                          "Wynik w ~15 minut",
                          "Gotowe do złożenia w sądzie",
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

        {/* ── RELATED ARTICLES ───────────────────────────────────────────────────── */}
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

        <PomocPrawnaWMiescie kategoria="alimenty" />
        <SekcjaFaq pytania={faqSchema.mainEntity} />
      </main>
      <ZastrzezeniePrawne />
      <PrzepisyPoradnika slug="alimenty-jak-uzyskac" />
      <Footer />
    </>
  );
}
