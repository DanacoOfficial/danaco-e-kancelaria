import type { Metadata } from "next";
import { dataStrony } from "@/lib/daty-zmian";
import SekcjaFaq from "@/components/seo/SekcjaFaq";
import Link from "next/link";
import {
  Clock,
  Tag,
  Calendar,
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  Scale,
  ShoppingCart,
  FileText,
  ChevronRight,
} from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import PrzepisyPoradnika from "@/components/seo/PrzepisyPoradnika";
import ZastrzezeniePrawne from "@/components/ZastrzezeniePrawne";
import { breadcrumbSchema } from "@/lib/schema";

/* ─── METADATA ──────────────────────────────────────────────────────────── */

export const metadata: Metadata = {
  title: "Odszkodowanie za wypadek — ile i jak",
  description:
    "Ubezpieczyciel zaniża odszkodowanie? Sprawdź, co Ci się należy po wypadku. Odszkodowanie, zadośćuczynienie, renta — krok po kroku jak odwołać się od decyzji.",
  keywords: [
    "odszkodowanie za wypadek",
    "zadośćuczynienie za wypadek",
    "odwołanie od decyzji ubezpieczyciela",
    "odszkodowanie OC",
    "zaniżone odszkodowanie",
    "jak uzyskać odszkodowanie",
    "odszkodowanie po wypadku samochodowym",
    "rzecznik finansowy odszkodowanie",
  ],
  alternates: {
    canonical: "https://e-kancelaria.app/porady/odszkodowanie-za-wypadek",
  },
  openGraph: {
    title: "Odszkodowanie za wypadek",
    description:
      "Ubezpieczyciel zaniża odszkodowanie? Sprawdź, co Ci się należy po wypadku i jak skutecznie odwołać się od decyzji.",
    url: "https://e-kancelaria.app/porady/odszkodowanie-za-wypadek",
    siteName: "e-kancelaria.app",
    locale: "pl_PL",
    type: "article",
    images: [
      {
        url: "https://e-kancelaria.app/og-image.png",
        width: 1200,
        height: 630,
        alt: "Odszkodowanie za wypadek — ile i jak",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Odszkodowanie za wypadek — ile i jak",
    description:
      "Ubezpieczyciel zaniża odszkodowanie? Sprawdź, co Ci się należy i jak odwołać się krok po kroku.",
    images: ["https://e-kancelaria.app/og-image.png"],
  },
};

/* ─── JSON-LD SCHEMA ────────────────────────────────────────────────────── */

const articleSchema = {
  "@context": "https://schema.org",
  "@type": "Article",
  headline: "Odszkodowanie za wypadek — ile i jak",
  description:
    "Ubezpieczyciel zaniża odszkodowanie? Sprawdź, co Ci się należy po wypadku. Odszkodowanie, zadośćuczynienie, renta — krok po kroku jak odwołać się od decyzji.",
  datePublished: "2026-04-16T00:00:00+02:00",
  dateModified: dataStrony("/porady/odszkodowanie-za-wypadek"),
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
    "@id": "https://e-kancelaria.app/porady/odszkodowanie-za-wypadek",
  },
  image: "https://e-kancelaria.app/og-image.png",
  keywords:
    "odszkodowanie za wypadek, zadośćuczynienie, odwołanie od decyzji ubezpieczyciela, zaniżone odszkodowanie",
  articleSection: "Odszkodowania",
  inLanguage: "pl",
};

const breadcrumbs = breadcrumbSchema([
  { name: "Start", url: "/" },
  { name: "Porady prawne", url: "/porady" },
  { name: "Odszkodowanie za wypadek", url: "/porady/odszkodowanie-za-wypadek" },
]);

const faqSchema = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: [
    {
      "@type": "Question",
      name: "Ile czasu mam na zgłoszenie szkody?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Roszczenie o odszkodowanie przedawnia się po 3 latach od dnia, w którym poszkodowany dowiedział się o szkodzie i osobie odpowiedzialnej za jej naprawienie. Maksymalny termin to 10 lat od zdarzenia — lub 20 lat, jeśli szkoda wynikła z przestępstwa (np. wypadek spowodowany przez nietrzeźwego kierowcę).",
      },
    },
    {
      "@type": "Question",
      name: "Czy ubezpieczyciel może odmówić wypłaty?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Tak, ubezpieczyciel może odmówić wypłaty odszkodowania, ale musi dostarczyć pisemne uzasadnienie decyzji. Masz prawo do odwołania — najpierw do samego ubezpieczyciela (reklamacja), następnie do Rzecznika Finansowego, a ostatecznie do sądu powszechnego.",
      },
    },
    {
      "@type": "Question",
      name: "Czy warto odwoływać się od decyzji ubezpieczyciela?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Zdecydowanie tak. Statystyki pokazują, że odwołania od decyzji ubezpieczycieli przynoszą średnio 30–200% wyższe kwoty niż pierwsza propozycja. Ubezpieczyciele celowo zaniżają początkowe oferty, licząc na to, że poszkodowany nie będzie się odwoływał.",
      },
    },
  ],
};

/* ─── RELATED ARTICLES ──────────────────────────────────────────────────── */

const relatedArticles = [
  {
    slug: "windykacja-jak-sie-bronic",
    title: "Windykacja — jak się bronić skutecznie",
    category: "Prawo cywilne",
    readTime: "6 min",
    Icon: Scale,
  },
  {
    slug: "reklamacja-konsumenta",
    title: "Reklamacja towaru — jak skutecznie złożyć",
    category: "Prawo konsumenckie",
    readTime: "5 min",
    Icon: ShoppingCart,
  },
  {
    slug: "analiza-umowy-online",
    title: "Analiza umowy online — na co uważać",
    category: "Umowy",
    readTime: "5 min",
    Icon: FileText,
  },
];

/* ─── TOC DATA ──────────────────────────────────────────────────────────── */

const tocItems = [
  { id: "odszkodowanie-vs-zadoscuczynienie", label: "Odszkodowanie a zadośćuczynienie" },
  { id: "co-ci-sie-nalezy", label: "Co Ci się należy od ubezpieczyciela?" },
  { id: "dlaczego-zaniza", label: "Dlaczego ubezpieczyciel zaniża wypłaty" },
  { id: "krok-po-kroku", label: "Jak odwołać się — krok po kroku" },
  { id: "najczestsze-bledy", label: "Najczęstsze błędy poszkodowanych" },
  { id: "jak-pomozemy", label: "Jak e-kancelaria.app może pomóc?" },
];

/* ─── PAGE ──────────────────────────────────────────────────────────────── */

export default function OdszkodowanieZaWypadekPage() {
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
                Odszkodowanie za wypadek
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
                  Odszkodowania
                </span>
                <span
                  className="flex items-center gap-1.5 text-sm"
                  style={{ color: "var(--color-text-light-muted)" }}
                >
                  <Clock size={14} />
                  6 min czytania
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
                Odszkodowanie za wypadek — ile i jak
              </h1>

              <p
                className="text-lg leading-relaxed"
                style={{ color: "var(--color-text-light-secondary)" }}
              >
                Ubezpieczyciel zaproponował Ci kwotę, która nie pokrywa nawet
                kosztów leczenia?{" "}
                <strong style={{ color: "var(--color-brand-gold)" }}>
                  Pierwsza oferta to niemal zawsze minimum
                </strong>
                . Dowiedz się, jakie świadczenia Ci przysługują i jak
                skutecznie odwołać się od decyzji ubezpieczyciela.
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

                {/* SECTION 1 — Odszkodowanie a zadośćuczynienie */}
                <section id="odszkodowanie-vs-zadoscuczynienie" className="mb-12 scroll-mt-32">
                  <h2
                    className="text-3xl md:text-4xl font-bold font-display mb-5"
                    style={{
                      fontFamily: "var(--font-display)",
                      color: "var(--color-text-primary)",
                    }}
                  >
                    Odszkodowanie a zadośćuczynienie — to nie to samo
                  </h2>
                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    W polskim prawie cywilnym wyróżniamy dwa podstawowe
                    roszczenia przysługujące osobie poszkodowanej w wypadku.
                    Choć potocznie używa się tych pojęć zamiennie, mają one
                    zupełnie różne podstawy prawne i dotyczą innych kategorii
                    szkód. Zrozumienie tej różnicy jest kluczowe, ponieważ
                    ubezpieczyciele często wypłacają tylko jedno świadczenie,
                    pomijając drugie.
                  </p>
                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    <strong style={{ color: "var(--color-text-primary)" }}>
                      Odszkodowanie (art. 444 Kodeksu cywilnego)
                    </strong>{" "}
                    obejmuje naprawienie szkody majątkowej — czyli realnych,
                    wymiernych strat finansowych. Są to m.in. koszty leczenia,
                    rehabilitacji, zakupu leków, dojazdów do placówek
                    medycznych, utracone dochody (wynagrodzenie, które
                    poszkodowany utracił z powodu niezdolności do pracy),
                    zniszczone mienie oraz koszty opieki osób trzecich. Każdy
                    z tych wydatków powinien być udokumentowany fakturami,
                    rachunkami lub zaświadczeniami.
                  </p>
                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    <strong style={{ color: "var(--color-text-primary)" }}>
                      Zadośćuczynienie (art. 445 Kodeksu cywilnego)
                    </strong>{" "}
                    to rekompensata za krzywdę niemajątkową — ból, cierpienie
                    fizyczne i psychiczne, utratę zdolności do prowadzenia
                    normalnego życia, pogorszenie jakości życia, stres
                    pourazowy, depresję. Zadośćuczynienie ma charakter
                    jednorazowy i jest ustalane przez sąd lub ubezpieczyciela
                    na podstawie indywidualnej oceny okoliczności sprawy —
                    rodzaju obrażeń, czasu leczenia, trwałości uszczerbku na
                    zdrowiu oraz wpływu wypadku na codzienne funkcjonowanie.
                  </p>
                  <p
                    className="text-base leading-relaxed"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Co istotne —{" "}
                    <strong style={{ color: "var(--color-text-primary)" }}>
                      oba roszczenia przysługują niezależnie od siebie
                    </strong>
                    . Poszkodowany ma prawo domagać się zarówno odszkodowania
                    za poniesione koszty, jak i zadośćuczynienia za doznaną
                    krzywdę. Ubezpieczyciele niejednokrotnie wypłacają jedynie
                    odszkodowanie, pomijając zadośćuczynienie — lub odwrotnie.
                    Warto o tym wiedzieć i żądać obu świadczeń jednocześnie.
                  </p>
                </section>

                {/* SECTION 2 — Co Ci się należy od ubezpieczyciela */}
                <section id="co-ci-sie-nalezy" className="mb-12 scroll-mt-32">
                  <h2
                    className="text-3xl md:text-4xl font-bold font-display mb-5"
                    style={{
                      fontFamily: "var(--font-display)",
                      color: "var(--color-text-primary)",
                    }}
                  >
                    Co Ci się należy od ubezpieczyciela?
                  </h2>
                  <p
                    className="text-base leading-relaxed mb-6"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Zakres świadczeń, które możesz uzyskać po wypadku z
                    polisy OC sprawcy, jest znacznie szerszy, niż sugeruje
                    pierwsza decyzja ubezpieczyciela. Poniżej pełna lista
                    roszczeń wynikających z przepisów Kodeksu cywilnego
                    (art. 444–449 KC) oraz ustawy o ubezpieczeniach
                    obowiązkowych.
                  </p>

                  <div className="space-y-3">
                    {[
                      {
                        label: "Zwrot kosztów leczenia i rehabilitacji",
                        desc: "Wizyty lekarskie, zabiegi, operacje, fizjoterapia, leki, sprzęt medyczny (kule, orteza, wózek inwalidzki). Dotyczy zarówno leczenia w ramach NFZ, jak i prywatnego — jeśli kolejki NFZ zagrażały zdrowiu.",
                      },
                      {
                        label: "Utracone dochody",
                        desc: "Różnica między wynagrodzeniem, które poszkodowany otrzymywałby, gdyby nie doszło do wypadku, a faktycznie otrzymanym (zasiłek chorobowy, świadczenie rehabilitacyjne). Dotyczy także utraconych premii, nadgodzin i przychodów z działalności gospodarczej.",
                      },
                      {
                        label: "Renta z tytułu niezdolności do pracy",
                        desc: "Jeśli wypadek spowodował trwałą lub długotrwałą niezdolność do pracy — poszkodowany ma prawo do comiesięcznej renty wyrównawczej pokrywającej utracone zarobki. Renta może być przyznana do czasu odzyskania zdolności do pracy lub dożywotnio.",
                      },
                      {
                        label: "Zniszczone mienie",
                        desc: "Naprawa lub wymiana pojazdu, odzieży, elektroniki, bagażu i innych przedmiotów uszkodzonych w wypadku. Ubezpieczyciel powinien pokryć pełny koszt przywrócenia mienia do stanu sprzed zdarzenia.",
                      },
                      {
                        label: "Koszty dojazdu do placówek medycznych",
                        desc: "Przejazdy taksówką, własnym samochodem (stawka za kilometr) lub komunikacją publiczną na wizyty lekarskie, rehabilitację, badania kontrolne. Dotyczy zarówno poszkodowanego, jak i osób go odwiedzających w szpitalu.",
                      },
                      {
                        label: "Opieka osób trzecich",
                        desc: "Jeśli poszkodowany wymagał pomocy w codziennych czynnościach (mycie, ubieranie, przygotowywanie posiłków, transport) — przysługuje ryczałtowe odszkodowanie za opiekę, nawet jeśli sprawowała ją rodzina nieodpłatnie.",
                      },
                      {
                        label: "Koszty pogrzebu i utracone utrzymanie",
                        desc: "W przypadku śmierci bliskiego w wypadku — osoby uprawnione mogą żądać zwrotu kosztów pogrzebu, renty alimentacyjnej (art. 446 § 2 KC) oraz zadośćuczynienia za naruszenie dóbr osobistych (art. 446 § 4 KC).",
                      },
                      {
                        label: "Koszty adaptacji mieszkania lub pojazdu",
                        desc: "Przy trwałym kalectwie — koszty dostosowania domu (podjazdy, uchwyty, poszerzenie drzwi) lub pojazdu do potrzeb osoby niepełnosprawnej stanowią element odszkodowania.",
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

                {/* SECTION 3 — Dlaczego ubezpieczyciel zaniża wypłaty */}
                <section id="dlaczego-zaniza" className="mb-12 scroll-mt-32">
                  <h2
                    className="text-3xl md:text-4xl font-bold font-display mb-5"
                    style={{
                      fontFamily: "var(--font-display)",
                      color: "var(--color-text-primary)",
                    }}
                  >
                    Dlaczego ubezpieczyciel zaniża wypłaty
                  </h2>
                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Ubezpieczyciele to firmy komercyjne — ich zysk zależy
                    od różnicy między zebranymi składkami a wypłaconymi
                    świadczeniami. Im mniej wypłacą, tym więcej zarobią.
                    To nie jest teoria spiskowa — to model biznesowy,
                    potwierdzony wielokrotnie w raportach Rzecznika
                    Finansowego i orzecznictwie sądów powszechnych.
                  </p>
                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    <strong style={{ color: "var(--color-text-primary)" }}>
                      Pierwsza propozycja to niemal zawsze minimum.
                    </strong>{" "}
                    Ubezpieczyciel celowo oferuje najniższą kwotę, jaką
                    może uzasadnić, licząc na to, że poszkodowany —
                    zmęczony wypadkiem, leczeniem i biurokracją — przyjmie
                    ofertę bez negocjacji. Statystycznie, osoby które się
                    odwołują, uzyskują od 30% do nawet 200% więcej niż
                    wynosi pierwsza propozycja.
                  </p>
                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    <strong style={{ color: "var(--color-text-primary)" }}>
                      Taktyka szybkiej ugody
                    </strong>{" "}
                    polega na zaproponowaniu stosunkowo niewielkiej kwoty
                    w zamian za podpisanie ugody i zrzeczenie się dalszych
                    roszczeń. Ugoda jest prawnie wiążąca — po jej podpisaniu
                    nie można już dochodzić wyższego odszkodowania, nawet
                    jeśli okaże się, że leczenie potrwa dłużej lub pojawią
                    się nowe komplikacje zdrowotne.
                  </p>
                  <p
                    className="text-base leading-relaxed mb-6"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Kolejnym mechanizmem jest{" "}
                    <strong style={{ color: "var(--color-text-primary)" }}>
                      opóźnianie wypłat
                    </strong>
                    . Mimo że ustawa nakazuje wypłatę w ciągu 30 dni od
                    zgłoszenia szkody (art. 14 ustawy o ubezpieczeniach
                    obowiązkowych), ubezpieczyciele często przesuwają ten
                    termin, powołując się na konieczność dodatkowych ustaleń.
                    Opóźnienia zwiększają presję na poszkodowanego, który
                    potrzebuje pieniędzy na leczenie i codzienne wydatki.
                  </p>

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
                        Nie podpisuj ugody zbyt szybko
                      </p>
                      <p
                        className="text-sm leading-relaxed"
                        style={{ color: "var(--color-text-secondary)" }}
                      >
                        Ugoda z ubezpieczycielem jest prawnie wiążąca i
                        zamyka drogę do dochodzenia wyższych kwot. Nie
                        podpisuj żadnych dokumentów, zanim nie zakończysz
                        leczenia i nie poznasz pełnego zakresu szkód.
                        Konsekwencje zdrowotne wypadku mogą ujawnić się
                        dopiero po miesiącach — a ugoda podpisana zbyt
                        wcześnie pozbawi Cię prawa do dodatkowych roszczeń.
                      </p>
                    </div>
                  </div>

                  <p
                    className="text-base leading-relaxed"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Wreszcie —{" "}
                    <strong style={{ color: "var(--color-text-primary)" }}>
                      brak znajomości orzecznictwa
                    </strong>{" "}
                    przez poszkodowanych sprawia, że nie wiedzą, jakich kwot
                    mogą realnie żądać. Sądy w analogicznych sprawach
                    zasądzają kwoty wielokrotnie wyższe niż propozycje
                    ubezpieczycieli. Znajomość aktualnych orzeczeń Sądu
                    Najwyższego i sądów apelacyjnych daje realną przewagę
                    negocjacyjną.
                  </p>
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
                    Jak odwołać się od decyzji ubezpieczyciela — krok po kroku
                  </h2>

                  <p
                    className="text-base leading-relaxed mb-6"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Procedura odwoławcza nie wymaga prawnika — ale wymaga
                    systematyczności i dobrej dokumentacji. Poniżej
                    sprawdzony, pięcioetapowy schemat działania, który
                    znacząco zwiększa szanse na uzyskanie wyższego
                    odszkodowania.
                  </p>

                  <div className="space-y-5">
                    {[
                      {
                        num: "01",
                        title: "Zbierz kompletną dokumentację medyczną",
                        desc: "Zgromadź całość dokumentacji: karty informacyjne ze szpitala, wyniki badań (RTG, MRI, tomografia), skierowania na rehabilitację, recepty, zaświadczenia o niezdolności do pracy (L4), historię choroby od lekarza prowadzącego. Im pełniejsza dokumentacja, tym trudniej ubezpieczycielowi podważyć zakres obrażeń. Warto również uzyskać opinię biegłego lekarza o procentowym uszczerbku na zdrowiu.",
                      },
                      {
                        num: "02",
                        title: "Wylicz pełną wartość szkody",
                        desc: "Zsumuj wszystkie koszty: leczenie, rehabilitacja, leki, dojazdy, utracone dochody, opieka osób trzecich, zniszczone mienie. Do każdej pozycji dołącz dowód (faktura, rachunek, PIT, zaświadczenie od pracodawcy). Osobno wylicz zadośćuczynienie — tu pomocne jest porównanie z orzecznictwem sądowym w analogicznych sprawach (rodzaj obrażeń, czas leczenia, trwałość uszczerbku).",
                      },
                      {
                        num: "03",
                        title: "Napisz odwołanie (reklamację)",
                        desc: "Odwołanie powinno zawierać: dane poszkodowanego i numer szkody, wskazanie kwestionowanej decyzji, żądaną kwotę z uzasadnieniem, powołanie się na dokumentację medyczną i rachunki, przywołanie analogicznego orzecznictwa sądowego. Odwołanie musi być konkretne \u2014 ogólne stwierdzenie \u201Ekwota jest za niska\u201D nie wystarczy. Trzeba wykazać, które składniki szkody zostały pominięte lub zaniżone.",
                      },
                      {
                        num: "04",
                        title: "Wyślij odwołanie i pilnuj terminów",
                        desc: "Odwołanie wyślij listem poleconym za potwierdzeniem nadania lub przez platformę elektroniczną ubezpieczyciela (jeśli dostępna). Ubezpieczyciel ma 30 dni na odpowiedź na reklamację (art. 6 ustawy o rozpatrywaniu reklamacji). Jeśli nie odpowie w terminie — uznaje się, że reklamacja została rozpatrzona zgodnie z żądaniem klienta.",
                      },
                      {
                        num: "05",
                        title: "Rozważ skargę do Rzecznika Finansowego lub",
                        desc: "Jeśli ubezpieczyciel podtrzyma swoją decyzję — masz dwie dalsze ścieżki. Pierwsza: wniosek do Rzecznika Finansowego o interwencję (bezpłatna, Rzecznik wydaje opinię prawną i występuje do ubezpieczyciela). Druga: pozew do sądu cywilnego — droższy, ale najskuteczniejszy sposób na uzyskanie pełnego odszkodowania. Sądy zasądzają kwoty wielokrotnie wyższe od propozycji ubezpieczycieli.",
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

                {/* SECTION 5 — Najczęstsze błędy */}
                <section id="najczestsze-bledy" className="mb-12 scroll-mt-32">
                  <h2
                    className="text-3xl md:text-4xl font-bold font-display mb-5"
                    style={{
                      fontFamily: "var(--font-display)",
                      color: "var(--color-text-primary)",
                    }}
                  >
                    Najczęstsze błędy poszkodowanych
                  </h2>

                  <p
                    className="text-base leading-relaxed mb-6"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Poniższe błędy kosztują poszkodowanych tysiące — a
                    czasem dziesiątki tysięcy złotych. Unikając ich,
                    znacząco zwiększysz szanse na sprawiedliwe
                    odszkodowanie.
                  </p>

                  <div className="space-y-4">
                    {[
                      {
                        title: "Zbyt szybkie podpisanie ugody",
                        desc: "To najkosztowniejszy błąd. Ugoda zamyka drogę do dalszych roszczeń — nawet jeśli po miesiącach okaże się, że potrzebujesz kolejnej operacji lub rehabilitacji. Nigdy nie podpisuj ugody, zanim nie zakończysz leczenia i nie poznasz pełnego zakresu konsekwencji zdrowotnych wypadku.",
                      },
                      {
                        title: "Brak dokumentacji medycznej i finansowej",
                        desc: "Każdy wydatek musi być udokumentowany. Brak faktur za leki, rachunków za fizjoterapię czy zaświadczeń o utraconych dochodach oznacza, że ubezpieczyciel nie uwzględni tych kosztów. Zbieraj dokumenty od pierwszego dnia po wypadku — nawet paragony za drobne zakupy medyczne.",
                      },
                      {
                        title: "Zgoda na pierwszą propozycję bez negocjacji",
                        desc: "Pierwsza oferta ubezpieczyciela jest kalkulowana tak, aby poszkodowany ją przyjął z ulgi. Statystyki pokazują, że odwołania przynoszą średnio 30–200% wyższe kwoty. Nie przyjmuj pierwszej propozycji — to punkt wyjścia do negocjacji, nie ostateczna oferta.",
                      },
                      {
                        title: "Nieodwołanie się od niekorzystnej decyzji",
                        desc: "Wielu poszkodowanych rezygnuje z odwołania, bo uważa, że „nic to nie da” lub „ubezpieczyciel ma prawników”. Tymczasem procedura odwoławcza jest prosta, bezpłatna i — w przypadku odmowy — otwiera drogę do Rzecznika Finansowego lub sądu, gdzie szanse poszkodowanego są znacznie wyższe.",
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

                {/* SECTION 6 — Jak pomagamy */}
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
                    Zamiast samodzielnie walczyć z ubezpieczycielem — opisz
                    sprawę w formularzu, wgraj dokumentację medyczną i decyzję
                    ubezpieczyciela. Platforma przeanalizuje Twoją sytuację,
                    wyliczy pełną wartość roszczenia na podstawie aktualnego
                    orzecznictwa i przygotuje kompletne odwołanie gotowe
                    do wysłania.
                  </p>

                  <ul className="space-y-2.5 mb-7">
                    {[
                      "Analiza polisy i decyzji ubezpieczyciela pod kątem zaniżeń",
                      "Profesjonalne odwołanie od decyzji z uzasadnieniem prawnym",
                      "Wycena roszczenia oparta o aktualne orzecznictwo sądowe",
                      "Wskazanie wszystkich przysługujących świadczeń (odszkodowanie + zadośćuczynienie + renta)",
                      "Gotowe pismo do Rzecznika Finansowego — jeśli odwołanie nie wystarczy",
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
                    Uzyskaj wyższe odszkodowanie
                    <ArrowRight size={16} />
                  </Link>
                  <p
                    className="text-xs mt-3"
                    style={{ color: "var(--color-text-muted)" }}
                  >
                    Analiza prawna od 149 zł · Płatność po zapoznaniu się z wyceną
                  </p>
                </section>

                {/* ── FAQ SECTION ─────────────────────────────────────── */}
                <section className="mb-12 scroll-mt-32">
                  <h2
                    className="text-3xl md:text-4xl font-bold font-display mb-6"
                    style={{
                      fontFamily: "var(--font-display)",
                      color: "var(--color-text-primary)",
                    }}
                  >
                    Najczęstsze pytania
                  </h2>

                  <div className="space-y-4">
                    {[
                      {
                        question: "Ile czasu mam na zgłoszenie szkody?",
                        answer:
                          "Roszczenie o odszkodowanie przedawnia się po 3 latach od dnia, w którym poszkodowany dowiedział się o szkodzie i osobie odpowiedzialnej za jej naprawienie. Maksymalny termin to 10 lat od zdarzenia. Wyjątek stanowią szkody wynikłe z przestępstwa (np. wypadek spowodowany przez nietrzeźwego kierowcę) — w takim przypadku termin przedawnienia wynosi aż 20 lat od zdarzenia.",
                      },
                      {
                        question: "Czy ubezpieczyciel może odmówić wypłaty?",
                        answer:
                          "Tak, ubezpieczyciel może odmówić wypłaty odszkodowania, ale musi dostarczyć pisemne uzasadnienie swojej decyzji. Masz prawo do odwołania — najpierw w formie reklamacji do samego ubezpieczyciela, następnie skargi do Rzecznika Finansowego, a ostatecznie pozwu do sądu powszechnego. Każdy z tych kroków zwiększa Twoje szanse na uzyskanie należnych świadczeń.",
                      },
                      {
                        question:
                          "Czy warto odwoływać się od decyzji ubezpieczyciela?",
                        answer:
                          "Zdecydowanie tak. Statystyki jednoznacznie pokazują, że odwołania od decyzji ubezpieczycieli przynoszą średnio 30–200% wyższe kwoty niż pierwsza propozycja. Ubezpieczyciele celowo zaniżają początkowe oferty, licząc na to, że poszkodowany — zmęczony całą sytuacją — nie będzie się odwoływał. Procedura odwoławcza jest bezpłatna i nie wymaga angażowania prawnika.",
                      },
                    ].map((faq, i) => (
                      <div
                        key={i}
                        className="p-5 rounded-xl border"
                        style={{
                          background: "var(--color-bg-surface)",
                          borderColor: "var(--color-border-subtle)",
                        }}
                      >
                        <h3
                          className="font-semibold text-base mb-2"
                          style={{ color: "var(--color-text-primary)" }}
                        >
                          {faq.question}
                        </h3>
                        <p
                          className="text-sm leading-relaxed"
                          style={{ color: "var(--color-text-secondary)" }}
                        >
                          {faq.answer}
                        </p>
                      </div>
                    ))}
                  </div>
                </section>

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
                      Uzyskaj wyższe odszkodowanie
                    </h3>
                    <p
                      className="text-sm leading-relaxed mb-5"
                      style={{ color: "var(--color-text-light-secondary)" }}
                    >
                      Opisz sprawę, wgraj decyzję ubezpieczyciela.
                      Odwołanie z pełnym uzasadnieniem prawnym
                      w ~15 minut. Od 149 zł.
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
                          "Gotowe do wysłania",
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

        <SekcjaFaq pytania={faqSchema.mainEntity} />
      </main>
      <ZastrzezeniePrawne />
      <PrzepisyPoradnika slug="odszkodowanie-za-wypadek" />
      <Footer />
    </>
  );
}
