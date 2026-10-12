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
  Plane,
  ChevronRight,
  Scale,
  FileText,
} from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import PrzepisyPoradnika from "@/components/seo/PrzepisyPoradnika";
import ZastrzezeniePrawne from "@/components/ZastrzezeniePrawne";
import { breadcrumbSchema } from "@/lib/schema";
import PomocPrawnaWMiescie from "@/components/seo/PomocPrawnaWMiescie";
import AnimacjaMarki from "@/components/media/AnimacjaMarki";
import FilmPoradnika from "@/components/media/FilmPoradnika";
import { animacje, filmyPoradnikow } from "@/data/media";
import { MINUT_ANALIZY } from "@/data/czas-realizacji";

/* ─── METADATA ──────────────────────────────────────────────────────────── */

export const metadata: Metadata = {
  title: "Polsko-niemiecka sprawa spadkowa 2026",
  description:
    "Zmarł krewny w Niemczech albo zostawił majątek po obu stronach Odry? Rozporządzenie UE 650/2012, Erbschein, podatek od spadku w Polsce i Niemczech. Przewodnik 2026.",
  keywords: [
    "sprawa spadkowa polsko-niemiecka",
    "spadek po zmarłym w Niemczech",
    "Erbschein",
    "rozporządzenie 650/2012",
    "europejskie poświadczenie spadkowe",
    "dziedziczenie po Polaku w Niemczech",
    "podatek od spadku Polska Niemcy",
    "spadek w dwóch krajach UE",
    "majątek po zmarłym za granicą",
  ],
  alternates: {
    canonical:
      "https://e-kancelaria.app/porady/sprawa-spadkowa-polsko-niemiecka-2026",
  },
  openGraph: {
    title: "Polsko-niemiecka sprawa spadkowa 2026",
    description:
      "Erbschein, europejskie poświadczenie spadkowe, podatek od spadku w Polsce i Niemczech, rozporządzenie UE 650/2012 — zagadnienia, które należy rozważyć.",
    url: "https://e-kancelaria.app/porady/sprawa-spadkowa-polsko-niemiecka-2026",
    siteName: "e-kancelaria.app — Kancelaria pomocy prawnej online",
    locale: "pl_PL",
    type: "article",
    images: [
      {
        url: "https://e-kancelaria.app/og-image.png",
        width: 1200,
        height: 630,
        alt: "Polsko-niemiecka sprawa spadkowa 2026",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Polsko-niemiecka sprawa spadkowa 2026",
    description:
      "Erbschein, rozporządzenie UE 650/2012, podatek od spadku PL/DE — wszystko w jednym miejscu.",
    images: ["https://e-kancelaria.app/og-image.png"],
  },
};

/* ─── JSON-LD ───────────────────────────────────────────────────────────── */

const articleSchema = {
  "@context": "https://schema.org",
  "@type": "Article",
  headline:
    "Polsko-niemiecka sprawa spadkowa 2026 — Erbschein, rozporządzenie 650/2012, podatek",
  description:
    "Zmarł krewny w Niemczech albo zostawił majątek po obu stronach Odry? Rozporządzenie UE 650/2012, Erbschein, podatek od spadku w Polsce i Niemczech.",
  datePublished: "2026-05-30T00:00:00+02:00",
  dateModified: dataStrony("/porady/sprawa-spadkowa-polsko-niemiecka-2026"),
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
    "@id":
      "https://e-kancelaria.app/porady/sprawa-spadkowa-polsko-niemiecka-2026",
  },
  image: "https://e-kancelaria.app/og-image.png",
  articleSection: "Prawo spadkowe",
  inLanguage: "pl",
  wordCount: 2400,
  about: [
    { "@type": "Thing", name: "Prawo spadkowe" },
    { "@type": "Thing", name: "Rozporządzenie UE 650/2012" },
    { "@type": "Thing", name: "Europejskie poświadczenie spadkowe" },
  ],
};

const breadcrumbs = breadcrumbSchema([
  { name: "Start", url: "/" },
  { name: "Porady prawne", url: "/porady" },
  {
    name: "Sprawa spadkowa polsko-niemiecka 2026",
    url: "/porady/sprawa-spadkowa-polsko-niemiecka-2026",
  },
]);

// HowTo schema zamiast FAQPage — Google wycofuje FAQ rich results od 06.2026.
// HowTo wciąż jest aktywne i pokrywa intencję "jak załatwić sprawę spadkową PL-DE".
const howToSchema = {
  "@context": "https://schema.org",
  "@type": "HowTo",
  name: "Jak przeprowadzić polsko-niemiecką sprawę spadkową w 2026",
  description:
    "Krok po kroku — od ustalenia jurysdykcji wg rozporządzenia UE 650/2012, przez Erbschein lub europejskie poświadczenie spadkowe, po rozliczenie podatku w obu krajach.",
  step: [
    {
      "@type": "HowToStep",
      position: 1,
      name: "Ustal jurysdykcję wg rozporządzenia 650/2012",
      text: "Sąd właściwy do spraw spadkowych to co do zasady sąd państwa, w którym zmarły miał ostatnie miejsce zwykłego pobytu (rozporządzenie UE 650/2012). Decydujący jest faktyczny pobyt, nie obywatelstwo ani adres meldunkowy.",
      url: "https://e-kancelaria.app/porady/sprawa-spadkowa-polsko-niemiecka-2026#jurysdykcja",
    },
    {
      "@type": "HowToStep",
      position: 2,
      name: "Wybór prawa właściwego",
      text: "Domyślnie stosuje się prawo państwa ostatniego zwykłego pobytu. Spadkodawca mógł jednak wybrać prawo swojej narodowości — taki wybór wymaga wyraźnego oświadczenia spadkodawcy, zwykle zawartego w testamencie.",
      url: "https://e-kancelaria.app/porady/sprawa-spadkowa-polsko-niemiecka-2026#wybor-prawa",
    },
    {
      "@type": "HowToStep",
      position: 3,
      name: "Wnieś o Erbschein lub Europejskie Poświadczenie Spadkowe",
      text: "Erbschein wydaje niemiecki Amtsgericht — koszt zależy od wartości spadku. EPS (Europejskie Poświadczenie Spadkowe) wydaje organ wskazany w prawie krajowym państwa, w którym prowadzona jest sprawa (w Polsce sąd albo notariusz) — jest przeznaczone do używania w innych państwach członkowskich UE.",
      url: "https://e-kancelaria.app/porady/sprawa-spadkowa-polsko-niemiecka-2026#erbschein",
    },
    {
      "@type": "HowToStep",
      position: 4,
      name: "Zgłoś podatek od spadku do urzędu skarbowego w Polsce",
      text: "Najbliższa rodzina korzysta ze zwolnienia z podatku, jeżeli zgłosi nabycie naczelnikowi urzędu skarbowego (SD-Z2) w terminie 6 miesięcy od uprawomocnienia się orzeczenia sądu stwierdzającego nabycie spadku, a w razie aktu poświadczenia dziedziczenia lub europejskiego poświadczenia spadkowego — od zarejestrowania aktu albo wydania poświadczenia (art. 4a ust. 1 i 1a ustawy o podatku od spadków i darowizn). Zeznanie podatkowe (SD-3) składa się w terminie miesiąca od dnia powstania obowiązku podatkowego (art. 17a ust. 1). Możliwość uwzględnienia podatku zapłaconego w Niemczech zależy od przepisów obu państw i obowiązujących umów międzynarodowych — należy ją sprawdzić w konkretnej sprawie.",
      url: "https://e-kancelaria.app/porady/sprawa-spadkowa-polsko-niemiecka-2026#podatek",
    },
    {
      "@type": "HowToStep",
      position: 5,
      name: "Przepisz nieruchomości w księgach wieczystych",
      text: "Nieruchomość w Polsce — wpis na podstawie postanowienia o stwierdzeniu nabycia spadku, aktu poświadczenia dziedziczenia lub EPS. Nieruchomość w Niemczech — wpis w Grundbuch na podstawie Erbschein lub EPS. O właściwym organie prowadzącym księgę decyduje miejsce położenia nieruchomości.",
      url: "https://e-kancelaria.app/porady/sprawa-spadkowa-polsko-niemiecka-2026#nieruchomosci",
    },
  ],
};

/* ─── PAGE ──────────────────────────────────────────────────────────────── */

export default function SprawaSpadkowaPolskoNiemieckaPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(howToSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbs) }}
      />

      <Navbar />
      <main id="main-content">
        {/* ── HERO ─────────────────────────────────────────────── */}
        <header
          className="relative pt-[112px] pb-14 overflow-hidden"
          style={{ background: "var(--color-bg-hero)" }}
        >
          <div
            className="absolute inset-0 opacity-[0.03] pointer-events-none"
            style={{
              backgroundImage:
                "repeating-linear-gradient(0deg, transparent, transparent 47px, rgba(255,255,255,0.5) 47px, rgba(255,255,255,0.5) 48px), repeating-linear-gradient(90deg, transparent, transparent 47px, rgba(255,255,255,0.5) 47px, rgba(255,255,255,0.5) 48px)",
            }}
          />
          <div
            className="absolute -top-32 left-1/3 w-[600px] h-[400px] rounded-full pointer-events-none"
            style={{
              background:
                "radial-gradient(ellipse at center, rgba(174,138,56,0.07) 0%, transparent 70%)",
            }}
          />

          <div className="relative mx-auto max-w-[var(--container-wide)] px-6">
            <nav
              className="flex items-center gap-2 mb-8 text-sm"
              aria-label="Nawigacja okruszkowa"
            >
              <Link href="/" style={{ color: "var(--color-text-light-muted)" }}>
                Strona główna
              </Link>
              <ChevronRight size={14} style={{ color: "var(--color-text-light-muted)" }} />
              <Link
                href="/porady"
                style={{ color: "var(--color-text-light-muted)" }}
              >
                Porady prawne
              </Link>
              <ChevronRight size={14} style={{ color: "var(--color-text-light-muted)" }} />
              <span style={{ color: "var(--color-text-light-secondary)" }}>
                Sprawa spadkowa polsko-niemiecka
              </span>
            </nav>

            <div className="max-w-3xl">
              <div className="flex items-center gap-3 mb-5">
                <span
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium uppercase tracking-wide"
                  style={{
                    background: "rgba(174,138,56,0.16)",
                    color: "var(--color-brand-secondary)",
                  }}
                >
                  <Tag size={12} />
                  Prawo spadkowe
                </span>
                <span
                  className="inline-flex items-center gap-1.5 text-xs"
                  style={{ color: "var(--color-text-light-muted)" }}
                >
                  <Clock size={12} />
                  12 min czytania
                </span>
                <span
                  className="inline-flex items-center gap-1.5 text-xs"
                  style={{ color: "var(--color-text-light-muted)" }}
                >
                  <Calendar size={12} />
                  Aktualizacja maj 2026
                </span>
              </div>

              <h1
                className="font-display text-4xl md:text-5xl lg:text-6xl font-bold leading-[1.1] tracking-tight mb-6"
                style={{ color: "var(--color-text-light-primary)" }}
              >
                Polsko-niemiecka sprawa spadkowa 2026 —{" "}
                <span style={{ color: "var(--color-brand-secondary)" }}>
                  kompletny przewodnik
                </span>
              </h1>

              <p
                className="text-lg md:text-xl leading-relaxed"
                style={{ color: "var(--color-text-light-secondary)" }}
              >
                Zmarł bliski w Niemczech albo zostawił majątek po obu stronach
                Odry? Rozporządzenie Parlamentu Europejskiego i Rady (UE) nr
                650/2012 z 4 lipca 2012 r. wprowadziło wspólne zasady.
                Wyjaśniamy jurysdykcję, wybór
                prawa, Erbschein, Europejskie Poświadczenie Spadkowe i podatek
                w obu krajach — z podstawą prawną i konkretnymi terminami.
              </p>
            </div>
          </div>
        </header>

        {/* ── TOC + Article ─────────────────────────────────────── */}
        <div className="mx-auto max-w-[var(--container-wide)] px-6 py-14">
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_280px] gap-12">
            {/* Main article */}
            <article
              className="prose max-w-none"
              style={{ color: "var(--color-text-primary)" }}
            >
              <FilmPoradnika film={filmyPoradnikow["sprawa-spadkowa-polsko-niemiecka-2026"]} className="not-prose mt-0 mb-10" />
              <p className="lead text-lg leading-relaxed">
                Sprawy spadkowe z elementem transgranicznym dotyczą w Polsce
                wielu rodzin — głównie w
                województwach przygranicznych:{" "}
                <Link
                  href="/spadki/szczecin"
                  className="font-semibold underline decoration-[var(--color-brand-secondary)]"
                >
                  zachodniopomorskim
                </Link>
                , lubuskim, dolnośląskim, opolskim. Najczęstsza sytuacja:
                osoba mieszkająca i pracująca w Niemczech umiera, pozostawiając
                rodzinę w Polsce, mieszkanie w Hamburgu albo Berlinie oraz
                dom rodzinny gdzieś pod Goleniowem czy Szczecinem.
              </p>

              <p>
                Przed <strong>17 sierpnia 2015</strong> takie sprawy były koszmarem
                proceduralnym — każdy kraj prowadził własne postępowanie,
                stosował własne prawo, wydawał własne dokumenty. Od tej daty
                w sprawach spadkowych z elementem zagranicznym stosuje się{" "}
                <strong>
                  rozporządzenie Parlamentu Europejskiego i Rady (UE) nr
                  650/2012 z dnia 4 lipca 2012 r.
                </strong>{" "}
                w sprawie jurysdykcji, prawa właściwego, uznawania i
                wykonywania orzeczeń w sprawach spadkowych — w skrócie{" "}
                <strong>rozporządzenie spadkowe</strong> (prawo właściwe dla
                spraw spadkowych wskazuje także art. 66a Prawa prywatnego
                międzynarodowego). Zmieniło ono zasady postępowania w takich
                sprawach i wprowadziło{" "}
                <strong>Europejskie Poświadczenie Spadkowe (EPS)</strong>.
              </p>

              <h2 id="jurysdykcja" className="mt-12 font-display">
                1. Jurysdykcja — który sąd jest właściwy?
              </h2>

              <p>
                Zgodnie z <strong>rozporządzeniem 650/2012</strong> co do
                zasady jurysdykcję ma sąd państwa, w którym zmarły miał{" "}
                <em>ostatnie miejsce zwykłego pobytu</em> (gewöhnlicher
                Aufenthalt). Co istotne — nie obywatelstwo, nie adres
                meldunkowy, nie miejsce urodzenia. Liczy się{" "}
                <strong>faktyczny pobyt</strong>: gdzie zmarły mieszkał, pracował,
                miał centrum interesów życiowych.
              </p>

              <div
                className="my-8 rounded-[var(--radius-card)] border-l-4 p-6"
                style={{
                  borderColor: "var(--color-brand-secondary)",
                  background: "rgba(174,138,56,0.06)",
                }}
              >
                <div className="flex items-start gap-3">
                  <AlertTriangle
                    size={20}
                    className="shrink-0 mt-1"
                    style={{ color: "var(--color-brand-secondary)" }}
                  />
                  <div>
                    <p className="font-semibold mb-1">Częsta pułapka</p>
                    <p className="m-0 text-sm">
                      Osoba pracująca w Niemczech od 15 lat, ale formalnie
                      zameldowana u rodziców w Polsce — zwykle ma zwykły pobyt w
                      Niemczech. Jurysdykcję będzie wtedy co do zasady miał sąd
                      niemiecki, nawet jeśli rodzina chce sprawę prowadzić w
                      Polsce.
                    </p>
                  </div>
                </div>
              </div>

              <h2 id="wybor-prawa" className="mt-12 font-display">
                2. Wybór prawa właściwego
              </h2>

              <p>
                Domyślnie stosuje się <strong>prawo państwa zwykłego pobytu</strong>{" "}
                zmarłego. Polak mieszkający w Berlinie — sprawa toczy
                się według prawa niemieckiego (przepisy BGB o dziedziczeniu).
              </p>

              <p>
                Ale spadkodawca mógł świadomie wybrać inaczej. Zgodnie z{" "}
                <strong>rozporządzeniem 650/2012</strong>, każdy może w
                testamencie wybrać <strong>prawo swojej narodowości</strong>.
                Polak w Berlinie może w testamencie napisać: „Wybieram prawo
                polskie”. Wówczas obowiązują zachowki z art. 991 KC, kolejność
                dziedziczenia z art. 931-940 KC, zasady działu spadku z art.
                1037 i nast. KC — choć sprawa może być prowadzona w Niemczech.
              </p>

              <h2 id="erbschein" className="mt-12 font-display">
                3. Erbschein czy Europejskie Poświadczenie Spadkowe?
              </h2>

              <p>
                <strong>Erbschein</strong> to niemiecki krajowy dokument
                dziedziczenia, wydawany przez{" "}
                <em>Nachlassgericht</em> (sąd spadkowy, działający przy
                Amtsgericht). Jest dokumentem krajowym prawa niemieckiego.
                Koszty zależą od wartości spadku.
              </p>

              <p>
                <strong>Europejskie Poświadczenie Spadkowe (EPS)</strong> —
                przewidziane w rozporządzeniu 650/2012 — jest przeznaczone do
                używania w państwach członkowskich UE związanych tym
                rozporządzeniem. Wydaje je organ wskazany w prawie krajowym
                państwa postępowania. W Polsce — sąd (art. 1142¹ i nast. KPC)
                lub notariusz (art. 95q i nast. Prawa o notariacie). Akt
                poświadczenia dziedziczenia (art. 95a Prawa o notariacie) jest
                odrębnym dokumentem krajowym — zrównanym z postanowieniem
                sądu o stwierdzeniu nabycia spadku (art. 95p tej ustawy), a nie
                z EPS.
              </p>

              <div className="overflow-x-auto my-6" tabIndex={0} role="region" aria-label="Tabela porównawcza (przewijana w poziomie)">
                <table className="w-full text-sm border-collapse">
                  <thead>
                    <tr style={{ background: "var(--color-bg-card)" }}>
                      <th className="text-left px-4 py-3 font-semibold">
                        Kryterium
                      </th>
                      <th className="text-left px-4 py-3 font-semibold">
                        Erbschein
                      </th>
                      <th className="text-left px-4 py-3 font-semibold">
                        EPS
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--color-border-subtle)]">
                    <tr>
                      <td className="px-4 py-3 font-medium">Zasięg</td>
                      <td className="px-4 py-3">Niemcy</td>
                      <td className="px-4 py-3">Państwa UE związane rozporządzeniem</td>
                    </tr>
                    <tr>
                      <td className="px-4 py-3 font-medium">Wydaje</td>
                      <td className="px-4 py-3">Nachlassgericht (DE)</td>
                      <td className="px-4 py-3">Organ wskazany w prawie krajowym (w Polsce sąd lub notariusz)</td>
                    </tr>
                    <tr>
                      <td className="px-4 py-3 font-medium">Czas ważności</td>
                      <td className="px-4 py-3">Według prawa niemieckiego</td>
                      <td className="px-4 py-3">Odpisy mają ograniczony okres ważności wskazany w poświadczeniu</td>
                    </tr>
                    <tr>
                      <td className="px-4 py-3 font-medium">Koszt typowy</td>
                      <td className="px-4 py-3">Zależy od wartości spadku</td>
                      <td className="px-4 py-3">Opłaty zależne od państwa i trybu (sąd lub notariusz)</td>
                    </tr>
                    <tr>
                      <td className="px-4 py-3 font-medium">Procedura tłumaczenia</td>
                      <td className="px-4 py-3">Sąd może zażądać tłumaczenia przysięgłego (art. 256 KPC)</td>
                      <td className="px-4 py-3">Ujednolicony wzór; tłumaczenie według wymagań organu</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <h2 id="podatek" className="mt-12 font-display">
                4. Podatek od spadku — dwukrotnie czy raz?
              </h2>

              <p>
                O tym, w którym państwie i na jakich zasadach opodatkowany
                jest spadek, decydują przepisy podatkowe obu państw oraz —
                jeśli mają zastosowanie — umowy międzynarodowe. Po stronie
                polskiej podatek od spadków i darowizn obejmuje nabycie rzeczy
                znajdujących się na terytorium RP lub praw majątkowych
                wykonywanych na terytorium RP (art. 1 ustawy o podatku od
                spadków i darowizn), a nabycie rzeczy znajdujących się za
                granicą lub praw majątkowych wykonywanych za granicą — gdy w
                chwili otwarcia spadku nabywca był obywatelem polskim lub miał
                miejsce stałego pobytu w Polsce (art. 2 tej ustawy). Co to
                znaczy w praktyce?
              </p>

              <ul>
                <li>
                  <strong>Nieruchomość w Niemczech</strong> — podlega
                  niemieckiemu podatkowi od spadków (Erbschaftsteuer) według
                  prawa niemieckiego; po stronie polskiej nabycie rzeczy
                  znajdujących się za granicą podlega podatkowi, jeżeli w
                  chwili otwarcia spadku nabywca był obywatelem polskim lub
                  miał miejsce stałego pobytu w Polsce (art. 2 ustawy o
                  podatku od spadków i darowizn).
                </li>
                <li>
                  <strong>Nieruchomość w Polsce</strong> — opodatkowana w
                  Polsce (art. 1 ustawy), z możliwością zwolnienia z art. 4a ustawy o
                  podatku od spadków i darowizn (najbliższa rodzina —
                  zgłoszenie SD-Z2 w 6 miesięcy).
                </li>
                <li>
                  <strong>Środki finansowe, papiery wartościowe</strong> —
                  zależnie od miejsca ich położenia lub wykonywania praw oraz
                  od obywatelstwa i miejsca stałego pobytu nabywcy (art. 1 i 2
                  ustawy o podatku od spadków i darowizn).
                </li>
                <li>
                  <strong>Zaliczenie</strong> — możliwość uwzględnienia
                  podatku zapłaconego w drugim państwie zależy od przepisów
                  obu państw i obowiązujących umów międzynarodowych —
                  wymaga weryfikacji w konkretnej sprawie.
                </li>
              </ul>

              <div
                className="my-8 rounded-[var(--radius-card)] p-6"
                style={{ background: "rgba(15,61,46,0.05)" }}
              >
                <div className="flex items-start gap-3">
                  <CheckCircle2
                    size={20}
                    className="shrink-0 mt-1"
                    style={{ color: "var(--color-brand-primary)" }}
                  />
                  <div>
                    <p className="font-semibold mb-1">
                      Najbliższa rodzina — zwolnienie z podatku w Polsce (po zgłoszeniu)
                    </p>
                    <p className="m-0 text-sm">
                      Małżonek, zstępni, wstępni, pasierb, rodzeństwo, ojczym i
                      macocha — zwolnienie z polskiego podatku po zgłoszeniu
                      nabycia (SD-Z2) w terminie 6 miesięcy od uprawomocnienia
                      się orzeczenia sądu stwierdzającego nabycie spadku, a w
                      razie aktu poświadczenia dziedziczenia lub EPS — od
                      zarejestrowania aktu albo wydania EPS (art. 4a ust. 1 i 1a
                      ustawy o podatku od spadków i darowizn). Niespełnienie
                      warunków oznacza opodatkowanie na zasadach I grupy
                      podatkowej (art. 4a ust. 3); wyjątkowo, gdy nabywca
                      dowiedział się o nabyciu po upływie tego terminu, może
                      zgłosić je w ciągu 6 miesięcy od dnia, w którym się o nim
                      dowiedział (art. 4a ust. 2).
                    </p>
                  </div>
                </div>
              </div>

              <h2 id="nieruchomosci" className="mt-12 font-display">
                5. Przepisanie nieruchomości w księgach wieczystych
              </h2>

              <p>
                <strong>Nieruchomość w Polsce:</strong> wpis prawa własności w
                księdze wieczystej na podstawie postanowienia o stwierdzeniu
                nabycia spadku, aktu poświadczenia dziedziczenia (notarialnego)
                lub Europejskiego Poświadczenia Spadkowego. Wniosek składa się
                w sądzie rejonowym wydziale ksiąg wieczystych właściwym dla
                miejsca położenia nieruchomości — np. dla nieruchomości
                położonych w{" "}
                <Link href="/miasta/szczecin" className="font-semibold underline">
                  Szczecinie
                </Link>{" "}
                jest to Sąd Rejonowy Szczecin-Prawobrzeże i Zachód w
                Szczecinie (rozporządzenie w sprawie określenia sądów
                rejonowych prowadzących księgi wieczyste oraz obszarów ich
                właściwości miejscowej).
              </p>

              <p>
                <strong>Nieruchomość w Niemczech:</strong> wpis w{" "}
                <em>Grundbuch</em> w lokalnym Amtsgericht (sądzie rejonowym).
                Zwykle wymagany jest Erbschein albo EPS. EPS jest dokumentem
                przeznaczonym do używania w innych państwach członkowskich;
                wymogi formalne wniosku (w tym tłumaczenia i dodatkowe
                dokumenty) należy sprawdzić w konkretnym urzędzie prowadzącym
                Grundbuch.
              </p>

              <h2 className="mt-12 font-display">
                Najczęstsze błędy w sprawach PL-DE
              </h2>

              <ul>
                <li>
                  <strong>Zwlekanie z odrzuceniem spadku.</strong> Termin
                  zależy od prawa właściwego dla spadku. Według prawa
                  polskiego oświadczenie o przyjęciu lub odrzuceniu spadku
                  można złożyć w ciągu <strong>sześciu miesięcy</strong> od
                  dnia, w którym spadkobierca dowiedział się o tytule swego
                  powołania (art. 1015 § 1 KC); brak oświadczenia oznacza
                  przyjęcie spadku z dobrodziejstwem inwentarza (art. 1015
                  § 2 KC), czyli z ograniczeniem odpowiedzialności za długi
                  spadkowe do wartości stanu czynnego spadku (art. 1012 i
                  art. 1031 § 2 KC). Jeżeli spadek podlega prawu niemieckiemu,
                  termin i skutki jego upływu określa to prawo — należy je
                  sprawdzić niezwłocznie, bo może być krótszy niż polski.
                </li>
                <li>
                  <strong>Pominięcie zachowku.</strong> Jeśli spadek podlega
                  prawu polskiemu (np. wskutek wyboru prawa polskiego w
                  testamencie), zachowek przysługuje zstępnym, małżonkowi i
                  rodzicom, którzy byliby powołani do spadku z ustawy — w
                  wysokości połowy wartości udziału spadkowego, który by im
                  przypadał przy dziedziczeniu ustawowym, a dwóch trzecich, gdy
                  uprawniony jest trwale niezdolny do pracy albo gdy zstępny
                  jest małoletni (art. 991 § 1 KC).
                </li>
                <li>
                  <strong>Brak zgłoszenia SD-Z2.</strong> Najbliższa rodzina ma
                  zwolnienie z podatku, ale tylko po zgłoszeniu nabycia w
                  urzędzie skarbowym w terminie 6 miesięcy (art. 4a ust. 1).
                  Gdy warunki zwolnienia nie zostaną spełnione, nabycie jest
                  opodatkowane na zasadach I grupy podatkowej (art. 4a ust. 3),
                  według skali z art. 15 ust. 1 pkt 1 ustawy o podatku od
                  spadków i darowizn.
                </li>
                <li>
                  <strong>Tłumaczenie Erbscheinu na własną rękę.</strong>{" "}
                  Sąd może zażądać, aby dokument w języku obcym został
                  przełożony przez tłumacza przysięgłego (art. 256 KPC) —
                  tłumaczenie sporządzone samodzielnie może więc nie zostać
                  przyjęte.
                </li>
              </ul>

              <h2 className="mt-12 font-display">
                Co zrobić, jeśli sprawa Cię dotyczy?
              </h2>

              <p>
                Najczęściej rodziny w województwie zachodniopomorskim,
                lubuskim i dolnośląskim mierzą się z tym samym scenariuszem:
                Polak zmarł w Niemczech, zostawił mieszkanie w Hamburgu i dom
                rodzinny w Szczecinie. Trzeba ustalić jurysdykcję, przeprowadzić
                procedurę, rozliczyć podatek w obu krajach, przepisać
                nieruchomości.
              </p>

              <p>
                Kancelaria pomocy prawnej online (e-kancelaria.app) analizuje Twoją sytuację, ustala
                jurysdykcję wg rozporządzenia 650/2012, wskazuje czy potrzebny
                jest Erbschein, EPS czy oba dokumenty, oraz generuje:
              </p>

              <ul>
                <li>
                  Wniosek o stwierdzenie nabycia spadku do polskiego sądu
                  rejonowego (przy jurysdykcji polskiej)
                </li>
                <li>Wniosek o EPS do wykorzystania w Niemczech (przy jurysdykcji polskiej)</li>
                <li>Formularz SD-Z2 / SD-3 do urzędu skarbowego w Polsce</li>
                <li>
                  Wniosek o wpis prawa własności w księdze wieczystej dla
                  polskich nieruchomości
                </li>
              </ul>

              {/* CTA box */}
              <div
                className="not-prose my-12 rounded-[var(--radius-card)] p-6 lg:p-8"
                style={{
                  background:
                    "linear-gradient(135deg, var(--color-bg-hero) 0%, rgba(15,61,46,0.85) 100%)",
                  color: "var(--color-text-light-primary)",
                }}
              >
                <div className="grid grid-cols-1 md:grid-cols-[1fr_auto] gap-6 items-center">
                  <div>
                    <p
                      className="text-xs font-medium uppercase tracking-[0.2em] mb-2"
                      style={{ color: "var(--color-brand-secondary)" }}
                    >
                      Sprawa spadkowa — szybka pomoc
                    </p>
                    <h3
                      className="font-display text-2xl md:text-3xl font-bold mb-2"
                      style={{ color: "var(--color-text-light-primary)" }}
                    >
                      Wygeneruj komplet dokumentów spadkowych
                    </h3>
                    <p
                      className="text-sm md:text-base m-0"
                      style={{ color: "var(--color-text-light-secondary)" }}
                    >
                      Analiza jurysdykcji + wniosek o stwierdzenie nabycia
                      spadku + SD-Z2/SD-3. Od 399 zł netto, w {MINUT_ANALIZY}.
                    </p>
                  </div>
                  <Link
                    href="/zgloszenie?category=spadki"
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-[var(--radius-button)] font-semibold transition"
                    style={{
                      background: "var(--color-brand-secondary)",
                      color: "var(--color-text-primary)",
                    }}
                  >
                    Rozpocznij analizę
                    <ArrowRight size={18} />
                  </Link>
                </div>
              </div>

              <p>
                Jeśli jesteś z Pomorza Zachodniego — przeczytaj też naszą
                stronę poświęconą sprawom spadkowym w Twoim mieście:
              </p>

              <ul>
                <li>
                  <Link
                    href="/spadki/szczecin"
                    className="font-semibold underline"
                  >
                    Sprawa spadkowa Szczecin — koszt, sąd, dokumenty
                  </Link>
                </li>
                <li>
                  <Link
                    href="/spadki/warszawa"
                    className="font-semibold underline"
                  >
                    Sprawa spadkowa Warszawa — sąd rejonowy, opłaty
                  </Link>
                </li>
                <li>
                  <Link
                    href="/spadki/poznan"
                    className="font-semibold underline"
                  >
                    Sprawa spadkowa Poznań — dział spadku, zachowek
                  </Link>
                </li>
                <li>
                  <Link
                    href="/spadki/wroclaw"
                    className="font-semibold underline"
                  >
                    Sprawa spadkowa Wrocław — procedura, terminy
                  </Link>
                </li>
              </ul>

              <h2 className="mt-12 font-display">Podstawa prawna</h2>

              <ul className="text-sm">
                <li>
                  Rozporządzenie Parlamentu Europejskiego i Rady (UE) nr
                  650/2012 z dnia 4 lipca 2012 r. — Dz. Urz. UE L 201 z
                  27.07.2012, str. 107, z późn. zm.
                </li>
                <li>
                  Ustawa z 28 lipca 1983 r. o podatku od spadków i darowizn
                  (tekst jednolity ze zmianami) — art. 1, 2, 4a, 15, 17a
                </li>
                <li>
                  Ustawa z 23 kwietnia 1964 r. — Kodeks cywilny (tekst
                  jednolity ze zmianami) — art. 931-940, 991, 1012, 1015,
                  1031, 1037
                </li>
                <li>
                  Ustawa z 17 listopada 1964 r. — Kodeks postępowania
                  cywilnego (tekst jednolity ze zmianami) — art. 256, 1142¹ i
                  nast.
                </li>
                <li>
                  Ustawa — Prawo o notariacie — art. 95a, 95p, 95q i nast.
                </li>
                <li>Ustawa — Prawo prywatne międzynarodowe — art. 66a</li>
                <li>
                  Rozporządzenie w sprawie określenia sądów rejonowych
                  prowadzących księgi wieczyste oraz obszarów ich właściwości
                  miejscowej
                </li>
                <li>
                  Bürgerliches Gesetzbuch (BGB) — przepisy prawa spadkowego
                  (konkretne paragrafy należy zweryfikować w aktualnym
                  brzmieniu BGB)
                </li>
              </ul>

              <p
                className="text-xs"
                style={{ color: "var(--color-text-muted)" }}
              >
                Artykuł ma charakter ogólnoinformacyjny. Każda sprawa spadkowa
                wymaga indywidualnej analizy stanu faktycznego — skorzystaj z
                analizy w e-kancelaria.app albo skonsultuj się z prawnikiem
                specjalizującym się w prawie spadkowym transgranicznym.
              </p>
              <AnimacjaMarki animacja={animacje.spadki} />
            </article>

            {/* Sidebar */}
            <aside className="lg:sticky lg:top-24 self-start space-y-6">
              {/* TOC */}
              <div
                className="rounded-[var(--radius-card)] border p-5"
                style={{
                  borderColor: "var(--color-border-subtle)",
                  background: "var(--color-bg-card)",
                }}
              >
                <p className="text-xs uppercase tracking-wide font-semibold mb-3 text-[var(--color-text-muted)]">
                  Spis treści
                </p>
                <nav className="text-sm space-y-2">
                  <a
                    href="#jurysdykcja"
                    className="block text-[var(--color-text-primary)] hover:text-[var(--color-brand-primary)]"
                  >
                    1. Jurysdykcja
                  </a>
                  <a
                    href="#wybor-prawa"
                    className="block text-[var(--color-text-primary)] hover:text-[var(--color-brand-primary)]"
                  >
                    2. Wybór prawa właściwego
                  </a>
                  <a
                    href="#erbschein"
                    className="block text-[var(--color-text-primary)] hover:text-[var(--color-brand-primary)]"
                  >
                    3. Erbschein czy EPS
                  </a>
                  <a
                    href="#podatek"
                    className="block text-[var(--color-text-primary)] hover:text-[var(--color-brand-primary)]"
                  >
                    4. Podatek od spadku
                  </a>
                  <a
                    href="#nieruchomosci"
                    className="block text-[var(--color-text-primary)] hover:text-[var(--color-brand-primary)]"
                  >
                    5. Nieruchomości w KW / Grundbuch
                  </a>
                </nav>
              </div>

              {/* Related */}
              <div
                className="rounded-[var(--radius-card)] border p-5"
                style={{
                  borderColor: "var(--color-border-subtle)",
                  background: "var(--color-bg-card)",
                }}
              >
                <p className="text-xs uppercase tracking-wide font-semibold mb-3 text-[var(--color-text-muted)]">
                  Powiązane porady
                </p>
                <div className="space-y-3 text-sm">
                  <Link
                    href="/spadki/szczecin"
                    className="flex items-start gap-2 group"
                  >
                    <FileText
                      size={14}
                      className="mt-1 shrink-0 text-[var(--color-brand-primary)]"
                    />
                    <span className="text-[var(--color-text-primary)] group-hover:text-[var(--color-brand-primary)]">
                      Sprawa spadkowa Szczecin
                    </span>
                  </Link>
                  <Link
                    href="/spadki/warszawa"
                    className="flex items-start gap-2 group"
                  >
                    <FileText
                      size={14}
                      className="mt-1 shrink-0 text-[var(--color-brand-primary)]"
                    />
                    <span className="text-[var(--color-text-primary)] group-hover:text-[var(--color-brand-primary)]">
                      Sprawa spadkowa Warszawa
                    </span>
                  </Link>
                  <Link
                    href="/miasta/szczecin"
                    className="flex items-start gap-2 group"
                  >
                    <Scale
                      size={14}
                      className="mt-1 shrink-0 text-[var(--color-brand-primary)]"
                    />
                    <span className="text-[var(--color-text-primary)] group-hover:text-[var(--color-brand-primary)]">
                      Pomoc prawna Szczecin
                    </span>
                  </Link>
                  <Link
                    href="/pisma-procesowe/szczecin"
                    className="flex items-start gap-2 group"
                  >
                    <Plane
                      size={14}
                      className="mt-1 shrink-0 text-[var(--color-brand-primary)]"
                    />
                    <span className="text-[var(--color-text-primary)] group-hover:text-[var(--color-brand-primary)]">
                      Pisma procesowe Szczecin
                    </span>
                  </Link>
                </div>
              </div>
            </aside>
          </div>
        </div>

        <PomocPrawnaWMiescie kategoria="spadki" />
      </main>
      <ZastrzezeniePrawne />
      <PrzepisyPoradnika slug="sprawa-spadkowa-polsko-niemiecka-2026" />
      <Footer />
    </>
  );
}
