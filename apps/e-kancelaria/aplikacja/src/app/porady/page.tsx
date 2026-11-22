// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { NAJTANSZY_PAKIET } from "@/data/plans";
import type { Metadata } from "next";
import Link from "next/link";
import {
  Gavel,
  Scale,
  Briefcase,
  FileText,
  ShoppingCart,
  Car,
  ArrowRight,
  Clock,
  Heart,
  Users,
  Building,
  Home,
  Landmark,
  Shield,
  HardHat,
  Baby,
  GraduationCap,
  Pill,
  Plane,
  Lock,
} from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import FaqAccordion from "@/components/ui/FaqAccordion";
import PrzepisyWSprawach from "@/components/seo/PrzepisyWSprawach";
import BreadcrumbJsonLd from "@/components/seo/BreadcrumbJsonLd";
import { WZORY } from "@/data/tresci";
import { KROTKO_CZAS_ANALIZY, MINUT_ANALIZY } from "@/data/czas-realizacji";

/* ─── METADATA ──────────────────────────────────────────────────────────── */

export const metadata: Metadata = {
  title: "Porady prawne online",
  description:
    `Bezpłatne porady prawne online. Jak napisać sprzeciw od nakazu zapłaty, windykacja, prawo pracy, umowy. Analiza prawna od ${NAJTANSZY_PAKIET.price} zł netto.`,
  keywords: [
    "porady prawne online",
    "jak napisać sprzeciw od nakazu zapłaty",
    "pomoc prawna online",
    "windykacja jak się bronić",
    "wypowiedzenie umowy o pracę prawa pracownika",
    "analiza umowy online",
  ],
  alternates: {
    canonical: "https://e-kancelaria.app/porady",
  },
  openGraph: {
    title: "Porady prawne online",
    description:
      `Bezpłatne porady prawne online. Sprzeciw od nakazu zapłaty, windykacja, prawo pracy, umowy. Analiza prawna od ${NAJTANSZY_PAKIET.price} zł netto.`,
    url: "https://e-kancelaria.app/porady",
    siteName: "e-kancelaria.app — Kancelaria pomocy prawnej online",
    locale: "pl_PL",
    type: "website",
    images: [
      {
        url: "https://e-kancelaria.app/og-image.png",
        width: 1200,
        height: 630,
        alt: "Porady prawne online — e-kancelaria.app",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Porady prawne online",
    description: `Bezpłatne porady prawne online. Analiza prawna od ${NAJTANSZY_PAKIET.price} zł netto.`,
    images: ["https://e-kancelaria.app/og-image.png"],
  },
};

/* ─── DATA ──────────────────────────────────────────────────────────────── */

const articles = [
  {
    slug: "sprzeciw-od-nakazu-zaplaty",
    title: "Jak napisać sprzeciw od nakazu zapłaty",
    category: "Nakaz zapłaty",
    excerpt:
      "Masz 14 dni. Każdy dzień zwłoki może Cię kosztować — nakaz stanie się prawomocny i komornik może zablokować konto.",
    readTime: "8 min",
    Icon: Gavel,
    featured: true,
  },
  {
    slug: "wezwanie-do-zaplaty-parking-market",
    title: "Wezwanie za parking pod marketem",
    category: "Prawo konsumenckie",
    excerpt:
      "APCOA, City Parking Group wysyła wezwanie na 500 zł za parking pod Lidlem czy Biedronką? W większości przypadków nie musisz płacić.",
    readTime: "7 min",
    Icon: ShoppingCart,
    featured: false,
  },
  {
    slug: "mandat-za-przekroczenie-predkosci",
    title: "Przyjmować mandat za prędkość? Kiedy tak",
    category: "Prawo drogowe",
    excerpt:
      "Decyzję o przyjęciu mandatu podejmuje się niezwłocznie: po jego przyjęciu nie przysługuje odwołanie, a odmowa kieruje sprawę do sądu. Taryfikator 2026 i kryteria decyzji.",
    readTime: "6 min",
    Icon: Car,
    featured: false,
  },
  {
    slug: "kontrola-drogowa-prawa-kierowcy",
    title: "Kontrola drogowa — Twoje prawa jako kierowcy",
    category: "Prawo drogowe",
    excerpt:
      "Zakres uprawnień policjanta wobec kierującego: badanie trzeźwości, obowiązek odpowiedzi na pytania, udostępnienie telefonu. Przewodnik po prawach i obowiązkach kierowcy.",
    readTime: "6 min",
    Icon: Car,
    featured: false,
  },
  {
    slug: "windykacja-jak-sie-bronic",
    title: "Windykacja — jak się bronić skutecznie",
    category: "Prawo cywilne",
    excerpt:
      "Wezwanie do zapłaty od firmy windykacyjnej nie przesądza o istnieniu długu. Sposoby obrony, w tym zarzut przedawnienia roszczenia.",
    readTime: "6 min",
    Icon: Scale,
    featured: false,
  },
  {
    slug: "wypowiedzenie-umowy-o-prace",
    title: "Wypowiedzenie umowy o pracę — Twoje prawa",
    category: "Prawo pracy",
    excerpt:
      "Przesłanki zgodności wypowiedzenia z prawem oraz przypadki, w których pracownik może je skutecznie zakwestionować przed sądem pracy.",
    readTime: "7 min",
    Icon: Briefcase,
    featured: false,
  },
  {
    slug: "analiza-umowy-online",
    title: "Analiza umowy online — na co uważać",
    category: "Umowy",
    excerpt:
      "Klauzule, które należy zweryfikować przed zawarciem umowy: odpowiedzialność, kary umowne, zmiana warunków i wypowiedzenie.",
    readTime: "5 min",
    Icon: FileText,
    featured: false,
  },
  {
    slug: "reklamacja-konsumenta",
    title: "Reklamacja towaru — jak skutecznie złożyć",
    category: "Prawo konsumenckie",
    excerpt:
      "Uprawnienia konsumenta z tytułu niezgodności towaru z umową oraz sposób postępowania w razie odmowy uwzględnienia reklamacji przez sprzedawcę.",
    readTime: "5 min",
    Icon: ShoppingCart,
    featured: false,
  },
  {
    slug: "odszkodowanie-za-wypadek",
    title: "Odszkodowanie za wypadek — ile i jak",
    category: "Odszkodowania",
    excerpt:
      "Zaniżone odszkodowanie nie jest rozstrzygnięciem ostatecznym: tryb odwoławczy wobec decyzji ubezpieczyciela i dochodzenie roszczeń przed sądem.",
    readTime: "6 min",
    Icon: Car,
    featured: false,
  },
  {
    slug: "alimenty-jak-uzyskac",
    title: "Alimenty — jak skutecznie je uzyskać",
    category: "Prawo rodzinne",
    excerpt:
      "Ustalanie wysokości alimentów, wniesienie pozwu do sądu oraz wszczęcie egzekucji komorniczej w razie niewywiązywania się z obowiązku alimentacyjnego.",
    readTime: "8 min",
    Icon: Heart,
    featured: false,
  },
  {
    slug: "rozwod-krok-po-kroku",
    title: "Rozwód krok po kroku — prawo i procedura",
    category: "Prawo rodzinne",
    excerpt:
      "Przygotowanie do postępowania rozwodowego: wymagane dokumenty, przebieg procedury oraz rozliczenie majątku wspólnego małżonków.",
    readTime: "10 min",
    Icon: Users,
    featured: false,
  },
  {
    slug: "egzekucja-komornicza-w-pigulce",
    title: "Egzekucja komornicza w pigułce",
    category: "Prawo cywilne",
    excerpt:
      "Zajęcie rachunku bankowego lub wynagrodzenia: uprawnienia dłużnika, składniki majątku podlegające egzekucji oraz wyłączenia spod egzekucji.",
    readTime: "8 min",
    Icon: Gavel,
    featured: false,
  },
  {
    slug: "upadlosc-konsumencka",
    title: "Upadłość konsumencka — krok po kroku",
    category: "Prawo cywilne",
    excerpt:
      "Upadłość konsumencka umożliwia oddłużenie osobie fizycznej niebędącej przedsiębiorcą. Przesłanki ogłoszenia upadłości i przebieg postępowania.",
    readTime: "9 min",
    Icon: Landmark,
    featured: false,
  },
  {
    slug: "e-sad-elektroniczny-nakaz-zaplaty",
    title: "e-Sąd i elektroniczny nakaz zapłaty",
    category: "Nakaz zapłaty",
    excerpt:
      "Nakaz zapłaty wydany przez e-Sąd w Lublinie: zasady elektronicznego postępowania upominawczego (EPU), czternastodniowy termin na reakcję i skutki nieodebrania przesyłki.",
    readTime: "7 min",
    Icon: FileText,
    featured: false,
  },
  {
    slug: "spadek-krok-po-kroku",
    title: "Spadek krok po kroku — przyjęcie, odrzucenie, terminy",
    category: "Prawo spadkowe",
    excerpt:
      "Po śmierci bliskiej osoby biegnie termin sześciu miesięcy na przyjęcie albo odrzucenie spadku. Kto dziedziczy, jak działają długi i jak uzyskać potwierdzenie spadku — z instrukcjami i wzorami pism.",
    readTime: "8 min",
    Icon: Scale,
    featured: false,
  },
  {
    slug: "sprawa-spadkowa-polsko-niemiecka-2026",
    title: "Polsko-niemiecka sprawa spadkowa 2026",
    category: "Prawo spadkowe",
    excerpt:
      "Spadek po osobie zmarłej w Niemczech lub z majątkiem w obu państwach: rozporządzenie UE nr 650/2012, Europejskie Poświadczenie Spadkowe i Erbschein, opodatkowanie w Polsce i w Niemczech. Przewodnik 2026.",
    readTime: "12 min",
    Icon: Plane,
    featured: true,
  },
];

/* Szybkie tematy — kompaktowa lista linkująca do /zgloszenie dla spraw bez osobnego artykułu */
const quickTopics = [
  { label: "Alimenty — komu przysługują, od kogo i kiedy",  href: "/porady/alimenty-jak-uzyskac",   Icon: Heart },
  { label: "Jak podwyższyć lub obniżyć alimenty",           href: "/zgloszenie?topic=rozwod&podtyp=alimenty",   Icon: Scale },
  { label: "Egzekucja komornicza w pigułce",                href: "/porady/egzekucja-komornicza-w-pigulce", Icon: Gavel },
  { label: "Upadłość konsumencka — krok po kroku",          href: "/porady/upadlosc-konsumencka",      Icon: Landmark },
  { label: "Jesteś podejrzanym? Poznaj swoje prawa i obowiązki", href: "/zgloszenie?category=karne",    Icon: Shield },
  { label: "Rozprawa sądowa krok po kroku — jak się przygotować",   href: "/zgloszenie?category=pismo-sad", Icon: Landmark },
  { label: "Nakaz zapłaty z e-sądu (EPU)",              href: "/porady/e-sad-elektroniczny-nakaz-zaplaty", Icon: Gavel },
  { label: "Apelacja od wyroku",                         href: "/zgloszenie?category=pismo-sad", Icon: Scale },
  { label: "Zażalenie na postanowienie",                 href: "/zgloszenie?category=pismo-sad", Icon: FileText },
  { label: "Kasacja do Sądu Najwyższego",                href: "/zgloszenie?category=pismo-sad", Icon: Landmark },
  { label: "Skarga na czynności komornika",              href: "/zgloszenie?topic=windykacja&podtyp=komornik", Icon: Gavel },
  { label: "Spadek — przyjęcie lub odrzucenie",          href: "/porady/spadek-krok-po-kroku", Icon: Users },
  { label: "Podział majątku po rozwodzie",               href: "/zgloszenie?topic=rozwod&podtyp=podzial-majatku", Icon: Users },
  { label: "Kontakty z dzieckiem",                       href: "/zgloszenie?category=rodzina", Icon: Baby },
  { label: "Władza rodzicielska",                        href: "/zgloszenie?category=rodzina", Icon: Baby },
  { label: "Testament i zachowek",                       href: "/zgloszenie?topic=spadek&podtyp=zachowek", Icon: FileText },
  { label: "Mobbing w pracy",                            href: "/zgloszenie?category=praca", Icon: Briefcase },
  { label: "Zaległe wynagrodzenie",                      href: "/zgloszenie?category=praca", Icon: Briefcase },
  { label: "Dyscyplinarne zwolnienie z pracy",           href: "/zgloszenie?category=praca", Icon: Briefcase },
  { label: "Nadgodziny i urlop",                         href: "/zgloszenie?category=praca", Icon: Clock },
  { label: "Umowa zlecenie vs umowa o pracę",            href: "/zgloszenie?category=praca", Icon: FileText },
  { label: "Reklamacja — sprzeczność z umową",           href: "/zgloszenie?category=konsument", Icon: ShoppingCart },
  { label: "Gwarancja vs rękojmia",                      href: "/zgloszenie?category=konsument", Icon: Shield },
  { label: "Zwrot towaru zakupionego online",            href: "/zgloszenie?category=konsument", Icon: ShoppingCart },
  { label: "Nieuczciwe klauzule w umowach",              href: "/zgloszenie?category=konsument", Icon: FileText },
  { label: "Szkoda komunikacyjna OC sprawcy",            href: "/zgloszenie?category=inne", Icon: Car },
  { label: "Odszkodowanie za błąd medyczny",             href: "/zgloszenie?category=inne", Icon: Pill },
  { label: "Zadośćuczynienie za krzywdę",                href: "/zgloszenie?category=inne", Icon: Heart },
  { label: "Wypadek przy pracy",                         href: "/zgloszenie?topic=praca&podtyp=wypadek-praca", Icon: HardHat },
  { label: "Odwołanie od decyzji ZUS",                   href: "/zgloszenie?category=inne", Icon: Landmark },
  { label: "Odwołanie od decyzji PINB",                  href: "/zgloszenie?category=inne", Icon: HardHat },
  { label: "Odwołanie od decyzji skarbowej",             href: "/zgloszenie?category=inne", Icon: Landmark },
  { label: "Samowola budowlana — legalizacja",           href: "/zgloszenie?category=inne", Icon: Home },
  { label: "Spółka z o.o. — rejestracja i umowa",        href: "/zgloszenie?category=firma", Icon: Building },
  { label: "Umowa B2B z klauzulą konkurencji",           href: "/zgloszenie?category=firma", Icon: FileText },
  { label: "Ochrona danych osobowych (RODO)",            href: "/zgloszenie?category=firma", Icon: Lock },
  { label: "Sprawa karna — zarzuty i obrona",            href: "/zgloszenie?category=karne", Icon: Shield },
  { label: "Tymczasowe aresztowanie — zażalenie",        href: "/zgloszenie?category=karne", Icon: Lock },
  { label: "Przedawnienie — jak sprawdzić",              href: "/zgloszenie?category=inne", Icon: Clock },
  { label: "Weksel i poręczenie",                        href: "/zgloszenie?category=inne", Icon: FileText },
  { label: "Umowa najmu — kaucja, wypowiedzenie",        href: "/zgloszenie?category=inne", Icon: Home },
  { label: "Prawa studenta — odwołanie od oceny",        href: "/zgloszenie?category=inne", Icon: GraduationCap },
  { label: "Odszkodowanie od linii lotniczej",           href: "/zgloszenie?category=inne", Icon: Plane },
];

const faqItems = [
  {
    q: "Ile mam czasu na sprzeciw od nakazu zapłaty?",
    a: "Masz dokładnie 14 dni kalendarzowych od dnia doręczenia nakazu zapłaty. Termin jest nieprzekraczalny — po jego upływie nakaz staje się prawomocny i windykator może skierować sprawę do komornika. Liczy się data faktycznego odbioru pisma, nie data wydruku nakazu.",
  },
  {
    q: "Czy mogę napisać sprzeciw sam, bez prawnika?",
    a: "Tak — sprzeciw od nakazu zapłaty nie wymaga podpisu adwokata ani radcy prawnego. Możesz złożyć go samodzielnie. Platforma e-kancelaria.app przygotuje kompletne pismo procesowe z petitum, oznaczeniem stron i uzasadnieniem — gotowe do złożenia lub wysłania do sądu.",
  },
  {
    q: "Co zrobić, gdy przychodzi nakaz zapłaty?",
    a: "Działaj w trzech krokach: (1) Sprawdź datę doręczenia na kopercie lub awizo — od niej liczy się 14 dni. (2) Zbierz dokumenty: umowę, korespondencję z wierzycielem, dowody wpłat, paragony. (3) Opisz sprawę w formularzu e-kancelaria.app — platforma przygotuje sprzeciw i wskaże, do którego sądu go złożyć.",
  },
  {
    q: "Jak długo trwa windykacja?",
    a: "Czas trwania windykacji zależy od etapu. Windykacja polubowna (pisma od firm windykacyjnych) może trwać tygodniami bez konsekwencji prawnych. Windykacja sądowa — od nakazu zapłaty do egzekucji komorniczej — trwa zwykle od 3 do 12 miesięcy. Wiele roszczeń jest już przedawnionych (ogólny termin przedawnienia to 3 lub 6 lat), co skutecznie blokuje egzekucję.",
  },
  {
    q: "Kiedy mogę podważyć wypowiedzenie umowy o pracę?",
    a: "Wypowiedzenie można zakwestionować w ciągu 21 dni od jego doręczenia — składając odwołanie do sądu pracy. Podstawy do podważenia to m.in.: brak pisemnego uzasadnienia (przy umowie na czas nieokreślony), wypowiedzenie w trakcie urlopu lub zwolnienia lekarskiego, brak konsultacji ze związkami zawodowymi, dyskryminacja lub naruszenie przepisów ochronnych.",
  },
];

/* ─── PAGE ──────────────────────────────────────────────────────────────── */

export default function PoradyPage() {
  const featuredArticle = articles.find((a) => a.featured)!;
  const regularArticles = articles.filter((a) => a.slug !== featuredArticle.slug);

  return (
    <>
      <BreadcrumbJsonLd elementy={[{ name: "Porady prawne", url: "/porady" }]} />
      <Navbar />
      <main id="main-content">

        {/* ── HERO ─────────────────────────────────────────────────────── */}
        <section
          className="relative pt-[112px] pb-20 overflow-hidden"
          style={{ background: "var(--color-bg-hero)" }}
        >
          {/* Subtle grid texture */}
          <div
            className="absolute inset-0 opacity-[0.03] pointer-events-none"
            style={{
              backgroundImage:
                "repeating-linear-gradient(0deg, transparent, transparent 47px, rgba(255,255,255,0.5) 47px, rgba(255,255,255,0.5) 48px), repeating-linear-gradient(90deg, transparent, transparent 47px, rgba(255,255,255,0.5) 47px, rgba(255,255,255,0.5) 48px)",
            }}
          />
          {/* Gold glow */}
          <div
            className="absolute -top-40 left-1/2 -translate-x-1/2 w-[800px] h-[500px] rounded-full pointer-events-none"
            style={{
              background:
                "radial-gradient(ellipse at center, rgba(174,138,56,0.08) 0%, transparent 70%)",
            }}
          />

          <div className="relative mx-auto max-w-[var(--container-wide)] px-6">
            <div className="max-w-3xl">
              {/* Label */}
              <div className="flex items-center gap-3 mb-6">
                <div className="w-8 h-px bg-[var(--color-brand-gold)]" />
                <span
                  className="text-sm font-semibold uppercase tracking-[0.12em]"
                  style={{ color: "var(--color-brand-gold)" }}
                >
                  Centrum Porad Prawnych
                </span>
              </div>

              {/* H1 */}
              <h1
                className="text-5xl md:text-6xl lg:text-7xl font-bold font-display leading-[1.05] mb-6"
                style={{
                  fontFamily: "var(--font-display)",
                  color: "var(--color-text-light)",
                }}
              >
                Porady prawne —<br />
                <span style={{ color: "var(--color-brand-gold)" }}>
                  bez żargonu
                </span>
                , bez czekania
              </h1>

              {/* Subtitle */}
              <p
                className="text-lg md:text-xl leading-relaxed mb-10 max-w-2xl"
                style={{ color: "var(--color-text-light-secondary)" }}
              >
                Opracowania z zakresu prawa cywilnego, rodzinnego, pracy i
                drogowego: sposób sporządzenia sprzeciwu, obrona przed
                windykacją, uprawnienia stron postępowania. Gdy konieczne jest
                działanie, platforma przygotuje pismo {KROTKO_CZAS_ANALIZY}.
              </p>

              {/* CTAs */}
              <div className="flex flex-wrap gap-4">
                <Link
                  href="/zgloszenie"
                  className="inline-flex items-center gap-2 px-7 py-3.5 rounded-[var(--radius-button)] font-semibold text-white transition-colors shadow-lg"
                  style={{ background: "var(--color-brand-primary)" }}
                >
                  Złóż sprawę online
                  <ArrowRight size={18} />
                </Link>
                <Link
                  href="/przepisy/szukaj"
                  className="inline-flex items-center gap-2 px-7 py-3.5 rounded-[var(--radius-button)] font-semibold transition-colors border"
                  style={{
                    borderColor: "rgba(174,138,56,0.5)",
                    color: "var(--color-brand-gold)",
                  }}
                >
                  Zapytaj asystenta
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* ── ARTICLES GRID ────────────────────────────────────────────── */}
        <section
          className="py-20"
          style={{ background: "var(--color-bg-page)" }}
        >
          <div className="mx-auto max-w-[var(--container-wide)] px-6">
            {/* Section header */}
            <div className="mb-12">
              <div className="flex items-center gap-3 mb-4">
                <div
                  className="w-8 h-px"
                  style={{ background: "var(--color-brand-gold)" }}
                />
                <span
                  className="text-sm font-semibold uppercase tracking-[0.12em]"
                  style={{ color: "var(--color-brand-gold-ink)" }}
                >
                  Artykuły
                </span>
              </div>
              <h2
                className="text-4xl md:text-5xl font-bold font-display"
                style={{
                  fontFamily: "var(--font-display)",
                  color: "var(--color-text-primary)",
                }}
              >
                Najważniejsze tematy
              </h2>
            </div>

            {/* Featured article — full width */}
            <div className="mb-8">
              <Link
                href={`/porady/${featuredArticle.slug}`}
                className="group block rounded-2xl p-8 md:p-10 border-2 transition-all duration-200 hover:shadow-xl"
                style={{
                  background: "var(--color-bg-surface)",
                  borderColor: "var(--color-brand-gold)",
                }}
              >
                <div className="flex flex-col md:flex-row md:items-start gap-6">
                  {/* Icon */}
                  <div
                    className="w-16 h-16 rounded-2xl flex items-center justify-center shrink-0"
                    style={{ background: "rgba(174,138,56,0.1)" }}
                  >
                    <featuredArticle.Icon
                      size={28}
                      style={{ color: "var(--color-brand-gold)" }}
                    />
                  </div>

                  <div className="flex-1">
                    <div className="flex flex-wrap items-center gap-3 mb-3">
                      {/* Featured badge */}
                      <span
                        className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide"
                        style={{
                          background: "rgba(174,138,56,0.12)",
                          color: "var(--color-brand-gold-darker)",
                        }}
                      >
                        Polecany
                      </span>
                      {/* Category badge */}
                      <span
                        className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold"
                        style={{
                          background: "var(--color-brand-50)",
                          color: "var(--color-brand-primary)",
                        }}
                      >
                        {featuredArticle.category}
                      </span>
                      {/* Read time */}
                      <span
                        className="flex items-center gap-1.5 text-xs"
                        style={{ color: "var(--color-text-muted)" }}
                      >
                        <Clock size={13} />
                        {featuredArticle.readTime} czytania
                      </span>
                    </div>

                    <h3
                      className="text-2xl md:text-3xl font-bold font-display mb-3 group-hover:text-[var(--color-brand-primary)] transition-colors"
                      style={{
                        fontFamily: "var(--font-display)",
                        color: "var(--color-text-primary)",
                      }}
                    >
                      {featuredArticle.title}
                    </h3>
                    <p
                      className="text-base leading-relaxed mb-4"
                      style={{ color: "var(--color-text-secondary)" }}
                    >
                      {featuredArticle.excerpt}
                    </p>
                    <span
                      className="inline-flex items-center gap-2 text-sm font-semibold transition-colors group-hover:gap-3"
                      style={{ color: "var(--color-brand-primary)" }}
                    >
                      Czytaj artykuł
                      <ArrowRight size={16} />
                    </span>
                  </div>
                </div>
              </Link>
            </div>

            {/* Wzory pism: ścieżka poradnik → instrukcja → wzór (architektura 12.10.2026) */}
            <section aria-labelledby="wzory-pism" className="mb-12 rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-6 sm:p-8">
              <h2 id="wzory-pism" className="text-2xl font-bold font-display mb-2 text-[var(--color-text-primary)]">
                Wzory pism z instrukcją, jak je przygotować samodzielnie
              </h2>
              <p className="mb-5 max-w-3xl text-base leading-relaxed text-[var(--color-text-secondary)]">
                Przy każdym piśmie najpierw kroki, potem przykładowy wzór z objaśnieniami pól. To wzory ogólne, nie pisma w Twojej sprawie.
              </p>
              <ul className="flex flex-wrap gap-2">
                {WZORY.map((w) => (
                  <li key={w.slug}>
                    <Link
                      href={`/wzory/${w.slug}`}
                      className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-[var(--color-border-subtle)] px-4 py-2 text-sm font-semibold text-[var(--color-brand-primary)] hover:border-[var(--color-brand-gold)] transition-colors"
                    >
                      <FileText size={14} aria-hidden="true" />
                      {w.nazwa}
                    </Link>
                  </li>
                ))}
              </ul>
              <p className="mt-4">
                <Link href="/wzory" className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-[var(--color-brand-primary)] underline underline-offset-2">
                  Wszystkie wzory pism
                  <ArrowRight size={14} aria-hidden="true" />
                </Link>
              </p>
            </section>

            {/* Regular articles — 2x2 + 1 grid → 3 cols on lg */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-16">
              {regularArticles.map((article) => (
                <Link
                  key={article.slug}
                  href={("href" in article && article.href) ? article.href : `/porady/${article.slug}`}
                  className="group block rounded-2xl p-6 border transition-all duration-200 hover:shadow-lg hover:-translate-y-0.5"
                  style={{
                    background: "var(--color-bg-surface)",
                    borderColor: "var(--color-border-subtle)",
                  }}
                >
                  {/* Icon */}
                  <div
                    className="w-12 h-12 rounded-xl flex items-center justify-center mb-4"
                    style={{
                      background: "var(--color-brand-50)",
                    }}
                  >
                    <article.Icon
                      size={22}
                      style={{ color: "var(--color-brand-primary)" }}
                    />
                  </div>

                  {/* Category + time */}
                  <div className="flex items-center gap-3 mb-3">
                    <span
                      className="inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold"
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
                      <Clock size={12} />
                      {article.readTime}
                    </span>
                  </div>

                  <h3
                    className="text-lg font-bold mb-2 group-hover:text-[var(--color-brand-primary)] transition-colors leading-snug"
                    style={{
                      fontFamily: "var(--font-display)",
                      color: "var(--color-text-primary)",
                    }}
                  >
                    {article.title}
                  </h3>
                  <p
                    className="text-sm leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    {article.excerpt}
                  </p>
                  <span
                    className="inline-flex items-center gap-1.5 text-xs font-semibold transition-all group-hover:gap-2.5"
                    style={{ color: "var(--color-brand-primary)" }}
                  >
                    Czytaj więcej
                    <ArrowRight size={14} />
                  </span>
                </Link>
              ))}
            </div>

            {/* Quick topics — kompaktowa lista kilkudziesięciu spraw */}
            <div>
              <div className="flex items-center gap-3 mb-4">
                <div className="w-8 h-px" style={{ background: "var(--color-brand-gold)" }} />
                <span
                  className="text-sm font-semibold uppercase tracking-[0.12em]"
                  style={{ color: "var(--color-brand-gold-ink)" }}
                >
                  Pełna lista
                </span>
              </div>
              <h2
                className="text-3xl md:text-4xl font-bold font-display mb-3"
                style={{ fontFamily: "var(--font-display)", color: "var(--color-text-primary)" }}
              >
                {quickTopics.length}+ tematów, w których pomagamy
              </h2>
              <p
                className="text-base leading-relaxed mb-8 max-w-2xl"
                style={{ color: "var(--color-text-secondary)" }}
              >
                Nie ma tu Twojej sprawy? Wybierz najbliższą kategorię — platforma
                dopasuje analizę do Twojej konkretnej sytuacji.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {quickTopics.map((topic) => {
                  const Icon = topic.Icon;
                  return (
                    <Link
                      key={topic.label}
                      href={topic.href}
                      className="group flex items-center gap-3 p-4 rounded-xl border bg-[var(--color-bg-surface)] border-[var(--color-border-subtle)] hover:border-[var(--color-brand-primary)]/40 hover:shadow-md transition-all"
                    >
                      <div
                        className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0 transition-colors"
                        style={{ background: "var(--color-brand-50)" }}
                      >
                        <Icon size={16} className="text-[var(--color-brand-primary)]" />
                      </div>
                      <span
                        className="flex-1 text-sm font-medium leading-snug"
                        style={{ color: "var(--color-text-primary)" }}
                      >
                        {topic.label}
                      </span>
                      <ArrowRight
                        size={14}
                        className="text-[var(--color-text-muted)] opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all shrink-0"
                      />
                    </Link>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        <PrzepisyWSprawach className="py-16 border-t border-[var(--color-border-subtle)]" />

        {/* ── SZYBKIE PYTANIA (FAQ) ─────────────────────────────────────── */}
        <section
          className="py-20"
          style={{ background: "var(--color-bg-surface)" }}
        >
          <div className="mx-auto max-w-[var(--container-wide)] px-6">
            <div className="grid grid-cols-1 lg:grid-cols-[380px_minmax(0,1fr)] gap-12 lg:gap-20">

              {/* Left — label + heading */}
              <div>
                <div className="flex items-center gap-3 mb-5">
                  <div
                    className="w-8 h-px"
                    style={{ background: "var(--color-brand-gold)" }}
                  />
                  <span
                    className="text-sm font-semibold uppercase tracking-[0.12em]"
                    style={{ color: "var(--color-brand-gold-ink)" }}
                  >
                    Szybkie pytania
                  </span>
                </div>
                <h2
                  className="text-4xl md:text-5xl font-bold font-display leading-[1.1] mb-5"
                  style={{
                    fontFamily: "var(--font-display)",
                    color: "var(--color-text-primary)",
                  }}
                >
                  Najczęściej zadawane pytania
                </h2>
                <p
                  className="text-sm leading-relaxed mb-8"
                  style={{ color: "var(--color-text-secondary)" }}
                >
                  Szybkie odpowiedzi na najpilniejsze kwestie prawne. Potrzebujesz
                  więcej? Platforma przygotuje pełną analizę Twojej sprawy.
                </p>
                <Link
                  href="/zgloszenie"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-[var(--radius-button)] font-semibold text-white text-sm transition-colors"
                  style={{ background: "var(--color-brand-primary)" }}
                >
                  Zadaj swoje pytanie
                  <ArrowRight size={16} />
                </Link>
              </div>

              {/* Right — accordion */}
              <div>
                <FaqAccordion items={faqItems} />
              </div>
            </div>
          </div>
        </section>

        {/* ── FINAL CTA ────────────────────────────────────────────────── */}
        <section
          className="py-20"
          style={{ background: "var(--color-bg-hero)" }}
        >
          <div className="mx-auto max-w-[var(--container-wide)] px-6 text-center">
            {/* Gold label */}
            <div className="flex items-center justify-center gap-3 mb-6">
              <div
                className="w-8 h-px"
                style={{ background: "var(--color-brand-gold)" }}
              />
              <span
                className="text-sm font-semibold uppercase tracking-[0.12em]"
                style={{ color: "var(--color-brand-gold)" }}
              >
                Działaj teraz
              </span>
              <div
                className="w-8 h-px"
                style={{ background: "var(--color-brand-gold)" }}
              />
            </div>

            <h2
              className="text-4xl md:text-5xl lg:text-6xl font-bold font-display leading-[1.1] mb-6"
              style={{
                fontFamily: "var(--font-display)",
                color: "var(--color-text-light)",
              }}
            >
              Masz pilną sprawę?{" "}
              <span style={{ color: "var(--color-brand-gold)" }}>
                Działaj teraz
              </span>{" "}
              —<br className="hidden md:block" />
              analiza w {MINUT_ANALIZY}
            </h2>
            <p
              className="text-lg mb-10 max-w-xl mx-auto"
              style={{ color: "var(--color-text-light-secondary)" }}
            >
              Nie czekaj na termin u prawnika. Złóż sprawę online — opisz
              sytuację, wgraj dokumenty, odbierz gotowe pismo procesowe.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-4">
              <Link
                href="/zgloszenie"
                className="inline-flex items-center gap-2 px-8 py-4 rounded-[var(--radius-button)] font-bold text-white transition-all hover:scale-105 shadow-xl text-base"
                style={{ background: "var(--color-brand-gold-dark)" }}
              >
                Złóż sprawę online
                <ArrowRight size={18} />
              </Link>
              <Link
                href="/cennik"
                className="inline-flex items-center gap-2 px-8 py-4 rounded-[var(--radius-button)] font-semibold text-base transition-colors border"
                style={{
                  borderColor: "rgba(243,241,235,0.2)",
                  color: "var(--color-text-light-secondary)",
                }}
              >
                Zobacz cennik
              </Link>
            </div>

            {/* Trust indicators */}
            <div
              className="flex flex-wrap justify-center gap-6 mt-12 text-sm"
              style={{ color: "var(--color-text-light-muted)" }}
            >
              <span>Analiza od {NAJTANSZY_PAKIET.price} zł netto</span>
              <span className="opacity-30">·</span>
              <span>Wynik w ~{MINUT_ANALIZY}</span>
              <span className="opacity-30">·</span>
              <span>Bez rejestracji</span>
              <span className="opacity-30">·</span>
              <span>Dostępne 24/7</span>
            </div>
          </div>
        </section>

      </main>
      <Footer />
    </>
  );
}
