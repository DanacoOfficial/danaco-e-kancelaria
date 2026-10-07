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

/* ─── METADATA ──────────────────────────────────────────────────────────── */

export const metadata: Metadata = {
  title: "Polsko-niemiecka sprawa spadkowa 2026",
  description:
    "Zmarł krewny w Niemczech albo zostawił majątek po obu stronach Odry? Rozporządzenie UE 650/2012, Erbschein, podwójne opodatkowanie PL–DE. Przewodnik 2026.",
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
      "Erbschein, europejskie poświadczenie spadkowe, podatek od spadku w Polsce i Niemczech, rozporządzenie UE 650/2012 — wszystko co musisz wiedzieć.",
    url: "https://e-kancelaria.app/porady/sprawa-spadkowa-polsko-niemiecka-2026",
    siteName: "e-kancelaria.app",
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
    "Zmarł krewny w Niemczech albo zostawił majątek po obu stronach Odry? Rozporządzenie UE 650/2012, Erbschein, konwencja PL–DE o unikaniu podwójnego opodatkowania.",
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
  totalTime: "P90D",
  estimatedCost: {
    "@type": "MonetaryAmount",
    currency: "PLN",
    value: "100-2500",
  },
  step: [
    {
      "@type": "HowToStep",
      position: 1,
      name: "Ustal jurysdykcję wg rozporządzenia 650/2012",
      text: "Sąd właściwy do spraw spadkowych to sąd państwa, w którym zmarły miał ostatnie miejsce zwykłego pobytu (art. 4 rozporządzenia UE 650/2012). Decydujący jest faktyczny pobyt, nie obywatelstwo ani adres meldunkowy.",
      url: "https://e-kancelaria.app/porady/sprawa-spadkowa-polsko-niemiecka-2026#jurysdykcja",
    },
    {
      "@type": "HowToStep",
      position: 2,
      name: "Wybór prawa właściwego",
      text: "Domyślnie stosuje się prawo państwa ostatniego zwykłego pobytu. Spadkodawca mógł jednak wybrać prawo swojej narodowości (art. 22) — taki wybór musi być zawarty w testamencie.",
      url: "https://e-kancelaria.app/porady/sprawa-spadkowa-polsko-niemiecka-2026#wybor-prawa",
    },
    {
      "@type": "HowToStep",
      position: 3,
      name: "Wnieś o Erbschein lub Europejskie Poświadczenie Spadkowe",
      text: "Erbschein wydaje niemiecki Amtsgericht — koszt zależy od wartości spadku. EPS (Europejskie Poświadczenie Spadkowe) wydaje sąd lub notariusz państwa, w którym prowadzona jest sprawa — i jest uznawane we wszystkich państwach UE bez dodatkowej procedury.",
      url: "https://e-kancelaria.app/porady/sprawa-spadkowa-polsko-niemiecka-2026#erbschein",
    },
    {
      "@type": "HowToStep",
      position: 4,
      name: "Zgłoś podatek od spadku do urzędu skarbowego w Polsce",
      text: "Termin 6 miesięcy od uprawomocnienia się postanowienia o stwierdzeniu nabycia spadku. Wnioskodawca składa SD-Z2 (zwolnienie dla najbliższej rodziny) albo SD-3. Niemiecki Erbschaftsteuer można zaliczyć na poczet polskiego podatku (konwencja PL-DE z 14.05.2003).",
      url: "https://e-kancelaria.app/porady/sprawa-spadkowa-polsko-niemiecka-2026#podatek",
    },
    {
      "@type": "HowToStep",
      position: 5,
      name: "Przepisz nieruchomości w księgach wieczystych",
      text: "Nieruchomość w Polsce — wpis na podstawie EPS lub aktu poświadczenia dziedziczenia. Nieruchomość w Niemczech — wpis w Grundbuch na podstawie Erbschein lub EPS. Tu liczy się jurysdykcja położenia nieruchomości.",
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
                Odry? Rozporządzenie Parlamentu Europejskiego nr 650/2012 z 4
                lipca 2012 r. zmieniło wszystko. Wyjaśniamy jurysdykcję, wybór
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
              <p className="lead text-lg leading-relaxed">
                Sprawy spadkowe z elementem transgranicznym dotyczą w Polsce
                kilkudziesięciu tysięcy rodzin rocznie — głównie w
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
                Do <strong>17 sierpnia 2015</strong> takie sprawy były koszmarem
                proceduralnym — każdy kraj prowadził własne postępowanie,
                stosował własne prawo, wydawał własne dokumenty. Od tej daty
                obowiązuje{" "}
                <strong>
                  rozporządzenie Parlamentu Europejskiego i Rady (UE) nr
                  650/2012 z dnia 4 lipca 2012 r.
                </strong>{" "}
                w sprawie jurysdykcji, prawa właściwego, uznawania i
                wykonywania orzeczeń w sprawach spadkowych — w skrócie{" "}
                <strong>rozporządzenie spadkowe</strong>. Zmieniło ono cały
                system i wprowadziło{" "}
                <strong>Europejskie Poświadczenie Spadkowe (EPS)</strong>.
              </p>

              <h2 id="jurysdykcja" className="mt-12 font-display">
                1. Jurysdykcja — który sąd jest właściwy?
              </h2>

              <p>
                Zgodnie z <strong>art. 4 rozporządzenia 650/2012</strong>,
                jurysdykcję ma sąd państwa, w którym zmarły miał{" "}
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
                      Niemczech. Sąd niemiecki będzie miał jurysdykcję, nawet
                      jeśli rodzina chce sprawę prowadzić w Polsce.
                    </p>
                  </div>
                </div>
              </div>

              <h2 id="wybor-prawa" className="mt-12 font-display">
                2. Wybór prawa właściwego (art. 22)
              </h2>

              <p>
                Domyślnie stosuje się <strong>prawo państwa zwykłego pobytu</strong>{" "}
                zmarłego (art. 21). Polak mieszkający w Berlinie — sprawa toczy
                się według prawa niemieckiego (BGB §§ 1922 i nast.).
              </p>

              <p>
                Ale spadkodawca mógł świadomie wybrać inaczej. Zgodnie z{" "}
                <strong>art. 22 rozporządzenia 650/2012</strong>, każdy może w
                testamencie wybrać <strong>prawo swojej narodowości</strong>.
                Polak w Berlinie może w testamencie napisać: „Wybieram prawo
                polskie”. Wówczas obowiązują zachowki z art. 991 KC, kolejność
                dziedziczenia z art. 931-940 KC, zasady działu spadku z art.
                1037 i nast. KC — choć sprawa będzie prowadzona w Niemczech.
              </p>

              <h2 id="erbschein" className="mt-12 font-display">
                3. Erbschein czy Europejskie Poświadczenie Spadkowe?
              </h2>

              <p>
                <strong>Erbschein</strong> to niemiecki krajowy dokument
                dziedziczenia, wydawany przez{" "}
                <em>Nachlassgericht</em> (sąd spadkowy, działający przy
                Amtsgericht). Funkcjonuje wyłącznie w Niemczech. Koszty zależą
                od wartości spadku — przy spadku 200 tys. EUR opłata sądowa to
                kilkaset euro plus koszty notariusza za poświadczenie wniosku.
              </p>

              <p>
                <strong>Europejskie Poświadczenie Spadkowe (EPS)</strong> —
                wprowadzone art. 62-73 rozporządzenia 650/2012 — działa we
                wszystkich państwach członkowskich UE (z wyjątkiem Danii i
                Irlandii). Wydaje je sąd albo notariusz w państwie, które ma
                jurysdykcję spadkową. W Polsce — sąd rejonowy lub notariusz
                (akt poświadczenia dziedziczenia, art. 95a Prawa o notariacie,
                jest zrównany z EPS pod warunkiem oznaczenia).
              </p>

              <div className="overflow-x-auto my-6">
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
                      <td className="px-4 py-3">Cała UE (z wyj. DK, IE)</td>
                    </tr>
                    <tr>
                      <td className="px-4 py-3 font-medium">Wydaje</td>
                      <td className="px-4 py-3">Nachlassgericht (DE)</td>
                      <td className="px-4 py-3">Sąd lub notariusz państwa właściwego</td>
                    </tr>
                    <tr>
                      <td className="px-4 py-3 font-medium">Czas ważności</td>
                      <td className="px-4 py-3">Bezterminowo</td>
                      <td className="px-4 py-3">6 miesięcy (z możliwością przedłużenia)</td>
                    </tr>
                    <tr>
                      <td className="px-4 py-3 font-medium">Koszt typowy</td>
                      <td className="px-4 py-3">~1% wartości spadku</td>
                      <td className="px-4 py-3">100 zł w PL + opłaty wnioskowe</td>
                    </tr>
                    <tr>
                      <td className="px-4 py-3 font-medium">Procedura tłumaczenia</td>
                      <td className="px-4 py-3">Wymaga przysięgłego</td>
                      <td className="px-4 py-3">Brak — wielojęzyczny formularz</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <h2 id="podatek" className="mt-12 font-display">
                4. Podatek od spadku — dwukrotnie czy raz?
              </h2>

              <p>
                Polska i Niemcy zawarły{" "}
                <strong>
                  umowę o unikaniu podwójnego opodatkowania w zakresie podatków
                  od spadku z 14 maja 2003 r.
                </strong>{" "}
                (Dz.U. 2005 nr 12 poz. 90). Co to znaczy w praktyce?
              </p>

              <ul>
                <li>
                  <strong>Nieruchomość w Niemczech</strong> — opodatkowana w
                  Niemczech (Erbschaftsteuer), niezależnie od miejsca
                  zamieszkania spadkobiercy.
                </li>
                <li>
                  <strong>Nieruchomość w Polsce</strong> — opodatkowana w
                  Polsce, z możliwością zwolnienia z art. 4a ustawy o
                  podatku od spadków i darowizn (najbliższa rodzina —
                  zgłoszenie SD-Z2 w 6 miesięcy).
                </li>
                <li>
                  <strong>Środki finansowe, papiery wartościowe</strong> —
                  zasadniczo w państwie rezydencji spadkodawcy.
                </li>
                <li>
                  <strong>Zaliczenie</strong> — podatek zapłacony w jednym
                  państwie można odliczyć od podatku w drugim, do wysokości
                  proporcjonalnej.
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
                      Najbliższa rodzina = 0 zł podatku w Polsce
                    </p>
                    <p className="m-0 text-sm">
                      Małżonek, zstępni, wstępni, pasierb, rodzeństwo, ojczym i
                      macocha — pełne zwolnienie z polskiego podatku po
                      złożeniu SD-Z2 w terminie 6 miesięcy od uprawomocnienia
                      stwierdzenia nabycia spadku (art. 4a ustawy o podatku
                      od spadków i darowizn). Termin{" "}
                      <strong>nieprzekraczalny</strong> — jego przekroczenie
                      oznacza utratę zwolnienia.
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
                miejsca położenia nieruchomości — np. dla mieszkańców{" "}
                <Link href="/miasta/szczecin" className="font-semibold underline">
                  Szczecina
                </Link>{" "}
                jest to Sąd Rejonowy Szczecin-Prawobrzeże i Zachód.
              </p>

              <p>
                <strong>Nieruchomość w Niemczech:</strong> wpis w{" "}
                <em>Grundbuch</em> w lokalnym Amtsgericht (sądzie rejonowym).
                Wymagany Erbschein albo EPS. EPS ma tę zaletę, że jest
                uznawany bez dodatkowej procedury — po prostu składasz go z
                wnioskiem.
              </p>

              <h2 className="mt-12 font-display">
                Najczęstsze błędy w sprawach PL-DE
              </h2>

              <ul>
                <li>
                  <strong>Zwlekanie z odrzuceniem spadku.</strong> Termin 6
                  miesięcy z art. 1015 KC dotyczy obu jurysdykcji. W Niemczech
                  termin to 6 tygodni (Ausschlagungsfrist § 1944 BGB) — jeśli
                  spadkobierca przebywa za granicą,{" "}
                  <strong>6 miesięcy</strong>. Po terminie — przyjęcie z
                  dobrodziejstwem inwentarza, czyli odpowiedzialność za długi
                  zmarłego.
                </li>
                <li>
                  <strong>Pominięcie zachowku.</strong> Jeśli wybrane jest prawo
                  polskie (art. 22), zachowek przysługuje zstępnym, małżonkowi
                  i rodzicom — w wysokości 1/2 (lub 2/3 dla małoletnich i
                  niezdolnych do pracy) tego, co dziedziczyliby z ustawy.
                </li>
                <li>
                  <strong>Brak zgłoszenia SD-Z2.</strong> Najbliższa rodzina ma
                  zwolnienie z podatku, ale TYLKO po zgłoszeniu w US w 6
                  miesięcy. Brak zgłoszenia = standardowy podatek (3-20%).
                </li>
                <li>
                  <strong>Tłumaczenie Erbscheinu na własną rękę.</strong>{" "}
                  Erbschein musi być przetłumaczony przez tłumacza przysięgłego
                  — własne tłumaczenie polskie sądy odrzucają.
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
                Platforma e-kancelaria.app analizuje Twoją sytuację, ustala
                jurysdykcję wg rozporządzenia 650/2012, wskazuje czy potrzebny
                jest Erbschein, EPS czy oba dokumenty, oraz generuje:
              </p>

              <ul>
                <li>
                  Wniosek o stwierdzenie nabycia spadku do polskiego sądu
                  rejonowego (przy jurysdykcji polskiej)
                </li>
                <li>Wniosek o EPS dla części niemieckiej (z tłumaczeniem)</li>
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
                      spadku + SD-Z2/SD-3. Od 399 zł, w 15 minut.
                    </p>
                  </div>
                  <Link
                    href="/zgloszenie?category=spadki"
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-[var(--radius-button)] font-semibold transition"
                    style={{
                      background: "var(--color-brand-secondary)",
                      color: "var(--color-brand-primary)",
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
                  650/2012 z dnia 4 lipca 2012 r. — Dz.U. UE L 201/107
                </li>
                <li>
                  Ustawa z 28 lipca 1983 r. o podatku od spadków i darowizn
                  (Dz.U. 2023 poz. 1774, ze zm.) — art. 4a, art. 6
                </li>
                <li>
                  Umowa między RP a RFN o unikaniu podwójnego opodatkowania w
                  zakresie podatków od spadków z 14 maja 2003 r. (Dz.U. 2005
                  nr 12 poz. 90)
                </li>
                <li>
                  Ustawa z 23 kwietnia 1964 r. — Kodeks cywilny (Dz.U. 2024
                  poz. 1061) — art. 931-940, 991, 1015, 1037
                </li>
                <li>
                  Bürgerliches Gesetzbuch (BGB) — §§ 1922 i nast., §§ 1944,
                  2353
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
