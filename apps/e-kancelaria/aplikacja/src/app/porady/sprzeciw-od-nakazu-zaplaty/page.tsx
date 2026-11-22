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
  Scale,
  Briefcase,
  FileText,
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
import { MINUT_ANALIZY, MIN_ANALIZY } from "@/data/czas-realizacji";

/* ─── METADATA ──────────────────────────────────────────────────────────── */

export const metadata: Metadata = {
  title: { absolute: tytulZMarka("Sprzeciw od nakazu zapłaty — jak napisać, termin") },
  description:
    `Masz 14 dni na sprzeciw od nakazu zapłaty. Wzór pisma, lista zarzutów (przedawnienie, brak umowy), najczęstsze błędy. Gotowe pismo w ${MIN_ANALIZY}, od ${NAJTANSZY_PAKIET.price} zł netto.`,
  keywords: [
    "sprzeciw od nakazu zapłaty",
    "sprzeciw od nakazu zapłaty wzór",
    "jak napisać sprzeciw od nakazu zapłaty",
    "nakaz zapłaty co robić",
    "nakaz zapłaty 14 dni",
    "sprzeciw od nakazu zapłaty krok po kroku",
    "sprzeciw od nakazu zapłaty 2026",
  ],
  alternates: {
    canonical: "https://e-kancelaria.app/porady/sprzeciw-od-nakazu-zaplaty",
  },
  openGraph: {
    title: "Sprzeciw od nakazu zapłaty 2026",
    description:
      `14 dni na sprzeciw. Wzór pisma, lista zarzutów (przedawnienie, brak umowy), najczęstsze błędy. Pomoc prawna online od ${NAJTANSZY_PAKIET.price} zł netto.`,
    url: "https://e-kancelaria.app/porady/sprzeciw-od-nakazu-zaplaty",
    siteName: "e-kancelaria.app — Kancelaria pomocy prawnej online",
    locale: "pl_PL",
    type: "article",
    images: [
      {
        url: "https://e-kancelaria.app/og-image.png",
        width: 1200,
        height: 630,
        alt: "Sprzeciw od nakazu zapłaty — wzór i poradnik 2026",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Sprzeciw od nakazu zapłaty 2026 — wzór, 14 dni",
    description: `Wzór pisma, lista zarzutów, najczęstsze błędy. Pomoc online od ${NAJTANSZY_PAKIET.price} zł netto.`,
    images: ["https://e-kancelaria.app/og-image.png"],
  },
};

/* ─── JSON-LD SCHEMA ────────────────────────────────────────────────────── */

const articleSchema = {
  "@context": "https://schema.org",
  "@type": "Article",
  headline: "Jak napisać sprzeciw od nakazu zapłaty",
  description:
    `Sprzeciw od nakazu zapłaty wnosi się w terminie 14 dni. Instrukcja sporządzenia sprzeciwu krok po kroku. Gotowe pismo procesowe w ${MINUT_ANALIZY}.`,
  datePublished: "2026-04-12T00:00:00+02:00",
  dateModified: dataStrony("/porady/sprzeciw-od-nakazu-zaplaty"),
  author: {
    "@type": "Organization",
    name: "Zespół e-kancelaria.app",
    url: "https://e-kancelaria.app",
  },
  publisher: { "@id": ORGANIZACJA_ID },
  mainEntityOfPage: {
    "@type": "WebPage",
    "@id": "https://e-kancelaria.app/porady/sprzeciw-od-nakazu-zaplaty",
  },
  image: "https://e-kancelaria.app/og-image.png",
  keywords:
    "sprzeciw od nakazu zapłaty, jak napisać sprzeciw od nakazu zapłaty, nakaz zapłaty co robić",
  articleSection: "Nakaz zapłaty",
  inLanguage: "pl",
};

const breadcrumbs = breadcrumbSchema([
  { name: "Start", url: "/" },
  { name: "Porady prawne", url: "/porady" },
  { name: "Sprzeciw od nakazu zapłaty", url: "/porady/sprzeciw-od-nakazu-zaplaty" },
]);

const faqSchema = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: [
    {
      "@type": "Question",
      name: "Ile czasu mam na sprzeciw od nakazu zapłaty?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Masz dwa tygodnie (14 dni kalendarzowych) od dnia doręczenia nakazu zapłaty w postępowaniu upominawczym (art. 480(2) § 2 pkt 1 KPC). Termin uchybiony bez Twojej winy można przywrócić na wniosek złożony w ciągu tygodnia od ustania przeszkody (art. 168 i 169 KPC).",
      },
    },
    {
      "@type": "Question",
      name: "Co powinien zawierać sprzeciw od nakazu zapłaty?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Sprzeciw powinien zawierać: oznaczenie sądu, sygnatury i stron, wskazanie, czy zaskarżasz nakaz w całości czy w części, zarzuty, które trzeba zgłosić przed wdaniem się w spór co do istoty sprawy (art. 480(3) § 2 KPC), najlepiej też opis stanu faktycznego i dowody, podpis oraz odpis dla strony przeciwnej.",
      },
    },
    {
      "@type": "Question",
      name: "Czy mogę napisać sprzeciw sam bez prawnika?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Tak. Sprzeciw od nakazu zapłaty można złożyć bez adwokata. Kancelaria pomocy prawnej online (e-kancelaria.app) przygotuje kompletne pismo procesowe gotowe do złożenia w sądzie.",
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
    slug: "wypowiedzenie-umowy-o-prace",
    title: "Wypowiedzenie umowy o pracę — Twoje prawa",
    category: "Prawo pracy",
    readTime: "7 min",
    Icon: Briefcase,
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
  { id: "czym-jest-nakaz", label: "Czym jest nakaz zapłaty?" },
  { id: "masz-14-dni", label: "Masz 14 dni — liczy się każda godzina" },
  { id: "krok-po-kroku", label: "Jak napisać sprzeciw — krok po kroku" },
  { id: "co-zawiera", label: "Co powinien zawierać sprzeciw?" },
  { id: "najczestsze-bledy", label: "Najczęstsze błędy" },
  { id: "jak-pomozemy", label: "Jak e-kancelaria.app może pomóc?" },
  { id: "pismo-krok-po-kroku", label: "Jak przygotować pismo krok po kroku" },
  { id: "wzor", label: "Przykładowy wzór pisma" },
];

/* ─── PAGE ──────────────────────────────────────────────────────────────── */

export default function SprzeciwOdNakazuZaplatyPage() {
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
                Sprzeciw od nakazu zapłaty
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
                  Nakaz zapłaty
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
                Jak napisać sprzeciw od nakazu zapłaty
              </h1>

              <p
                className="text-lg leading-relaxed"
                style={{ color: "var(--color-text-light-secondary)" }}
              >
                Nakaz zapłaty? Masz{" "}
                <strong style={{ color: "var(--color-brand-gold)" }}>
                  dokładnie 14 dni
                </strong>{" "}
                od momentu odbioru pisma. Ten artykuł wyjaśni Ci krok po kroku,
                co zrobić — i jak platforma może przygotować gotowe pismo w 15
                minut.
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
                <FilmPoradnika film={filmyPoradnikow["sprzeciw-od-nakazu-zaplaty"]} className="mt-0 mb-12" />

                {/* SECTION 1 — Czym jest nakaz zapłaty */}
                <section id="czym-jest-nakaz" className="mb-12 scroll-mt-32">
                  <h2
                    className="text-3xl md:text-4xl font-bold font-display mb-5"
                    style={{
                      fontFamily: "var(--font-display)",
                      color: "var(--color-text-primary)",
                    }}
                  >
                    Czym jest nakaz zapłaty?
                  </h2>
                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Nakaz zapłaty to orzeczenie sądowe wydane przez sąd bez
                    przeprowadzania rozprawy. Wierzyciel składa pozew, dołącza
                    dokumenty (np. umowę, fakturę, wezwanie do zapłaty) i sąd —
                    jeśli uzna żądanie za uprawdopodobnione — wydaje nakaz w
                    postępowaniu upominawczym albo nakazowym. To ważne
                    rozróżnienie: od nakazu wydanego w postępowaniu
                    upominawczym (także w e-Sądzie) wnosi się{" "}
                    <strong>sprzeciw</strong> (art. 505 § 1 KPC), a od nakazu
                    wydanego w postępowaniu nakazowym (np. na podstawie weksla
                    lub faktury zaakceptowanej przez dłużnika) —{" "}
                    <strong>zarzuty</strong> (art. 493 § 1 KPC). Rodzaj
                    nakazu i właściwy środek wskazuje pouczenie dołączone do
                    nakazu. Ten poradnik dotyczy sprzeciwu.
                  </p>
                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Nakaz doręczany jest pozwanemu listem poleconym za
                    potwierdzeniem odbioru. Zawiera kwotę roszczenia, koszty
                    postępowania oraz pouczenie o środku zaskarżenia (sprzeciwie
                    albo zarzutach).
                    Właśnie to pouczenie jest kluczowe — od daty odbioru liczy
                    się termin 14 dni.
                  </p>
                  <p
                    className="text-base leading-relaxed"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Nakaz zapłaty wydany w postępowaniu upominawczym (w EPU lub
                    w zwykłym sądzie) po uprawomocnieniu staje się tytułem egzekucyjnym
                    — co oznacza, że wierzyciel może skierować sprawę do komornika
                    bez dalszego procesu sądowego. Dlatego tak ważne jest działanie
                    w terminie.
                  </p>
                </section>

                {/* SECTION 2 — Masz 14 dni */}
                <section id="masz-14-dni" className="mb-12 scroll-mt-32">
                  <h2
                    className="text-3xl md:text-4xl font-bold font-display mb-5"
                    style={{
                      fontFamily: "var(--font-display)",
                      color: "var(--color-text-primary)",
                    }}
                  >
                    Masz 14 dni — liczy się każda godzina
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
                        Termin ustawowy
                      </p>
                      <p
                        className="text-sm leading-relaxed"
                        style={{ color: "var(--color-text-secondary)" }}
                      >
                        14 dni od doręczenia to termin ustawowy. Spóźniony
                        sprzeciw sąd odrzuci (art. 480(3) § 3 KPC) — chyba że
                        termin zostanie przywrócony: wniosek składasz razem ze
                        sprzeciwem w ciągu tygodnia od ustania przeszkody
                        i uprawdopodabniasz, że uchybienie nastąpiło bez Twojej
                        winy (art. 168 i 169 KPC).
                      </p>
                    </div>
                  </div>

                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Termin 14 dni liczy się od momentu faktycznego odbioru
                    pisma. Jeśli list był odebrany na poczcie — liczy się data
                    odbioru z awizo, nie data nadania. Jeśli nie było odbioru i
                    list wróci jako niepodjęty — sąd może uznać, że doręczenie
                    nastąpiło przez podwójne awizo (fikcja doręczenia).
                  </p>
                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Konsekwencje braku sprzeciwu są poważne: nakaz staje się
                    prawomocny, wierzyciel uzyskuje klauzulę wykonalności i
                    kieruje sprawę do komornika. Komornik może zająć rachunek
                    bankowy, wynagrodzenie, a nawet nieruchomości.
                  </p>
                  <p
                    className="text-base leading-relaxed"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Nawet jeśli uważasz, że roszczenie jest słuszne lub
                    częściowo zasadne — warto złożyć sprzeciw. Otworzy to drogę
                    do ugody, rozłożenia płatności na raty lub wyjaśnienia
                    okoliczności przed sądem.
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
                    Jak napisać sprzeciw — krok po kroku
                  </h2>

                  <div className="space-y-5">
                    {[
                      {
                        num: "01",
                        title: "Sprawdź datę doręczenia nakazu",
                        desc: "Znajdź kopertę lub awizo. Zaznacz datę odbioru — od niej liczysz 14 dni. Wpisz datę graniczną w kalendarzu i ustaw przypomnienie.",
                      },
                      {
                        num: "02",
                        title: "Zbierz dokumenty",
                        desc: "Przygotuj: umowę (jeśli istnieje), korespondencję z wierzycielem, dowody wpłat, potwierdzenia przelewów, paragony lub faktury. Każdy dokument, który przeczy lub modyfikuje roszczenie wierzyciela, jest potencjalnie cennym dowodem.",
                      },
                      {
                        num: "03",
                        title: "Opisz stan faktyczny",
                        desc: "Napisz zwięzłe wyjaśnienie: kiedy doszło do zdarzenia, jaka była Twoja rola, czy kwota jest prawidłowa, czy były jakieś ustalenia ustne lub pisemne, które wierzyciel pomija.",
                      },
                      {
                        num: "04",
                        title: "Wskaż zarzuty wobec roszczenia",
                        desc: "Zarzuty to formalne podstawy kwestionowania nakazu: przedawnienie roszczenia, spełnienie świadczenia (zapłata), brak podstawy prawnej, nieprawidłowa kwota, wadliwość towaru lub usługi, brak wymagalności.",
                      },
                      {
                        num: "05",
                        title: "Złóż pismo w sądzie",
                        desc: "Sprzeciw składasz do sądu, który wydał nakaz (wskazany w nagłówku nakazu). Możesz złożyć osobiście w biurze podawczym tego sądu lub wysłać listem poleconym za potwierdzeniem nadania. Data nadania jest datą złożenia tylko wtedy, gdy nadajesz w placówce operatora wyznaczonego, czyli Poczty Polskiej (art. 165 § 2 KPC); list nadany u innego przewoźnika liczy się z dniem, w którym dotrze do sądu. Sprzeciw od nakazu zapłaty wydanego w elektronicznym postępowaniu upominawczym (EPU) nie podlega opłacie; opłatę ponosi się za wniesienie pozwu elektronicznego.",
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

                {/* SECTION 4 — Co zawiera */}
                <section id="co-zawiera" className="mb-12 scroll-mt-32">
                  <h2
                    className="text-3xl md:text-4xl font-bold font-display mb-5"
                    style={{
                      fontFamily: "var(--font-display)",
                      color: "var(--color-text-primary)",
                    }}
                  >
                    Co powinien zawierać sprzeciw?
                  </h2>
                  <p
                    className="text-base leading-relaxed mb-6"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Sprzeciw od nakazu zapłaty musi spełniać wymogi formalne
                    pisma procesowego określone w Kodeksie postępowania
                    cywilnego. Brak któregokolwiek elementu może skutkować
                    wezwaniem do uzupełnienia braków lub — w skrajnym przypadku
                    — odrzuceniem pisma.
                  </p>

                  <div className="space-y-3">
                    {[
                      {
                        label: "Nagłówek z oznaczeniem sądu",
                        desc: "Pełna nazwa sądu, wydział, sygnatura akt (z nakazu zapłaty)",
                      },
                      {
                        label: "Oznaczenie stron",
                        desc: "Imię i nazwisko (lub nazwa) powoda i pozwanego, adresy",
                      },
                      {
                        label: "Petitum — żądanie",
                        desc: "Wniosek o uchylenie nakazu zapłaty i oddalenie powództwa w całości (lub w części)",
                      },
                      {
                        label: "Uzasadnienie",
                        desc: "Opis stanu faktycznego, zarzuty wobec roszczenia, powołanie dowodów",
                      },
                      {
                        label: "Lista załączników",
                        desc: "Spis wszystkich dokumentów dołączanych do sprzeciwu",
                      },
                      {
                        label: "Podpis",
                        desc: "Własnoręczny podpis pozwanego lub pełnomocnika",
                      },
                      {
                        label: "Odpis dla strony przeciwnej",
                        desc: "Kopia całego pisma wraz z załącznikami dla powoda",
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

                {/* SECTION 5 — Błędy */}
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
                        title: "Przekroczenie 14-dniowego terminu",
                        desc: "To najpoważniejszy błąd. Termin biegnie niezależnie od tego, czy treść była Ci znana — sąd nie uwzględni spóźnionego sprzeciwu bez wniosku o przywrócenie terminu z uzasadnionych przyczyn.",
                      },
                      {
                        title: "Brak sygnatury akt lub złe oznaczenie sądu",
                        desc: "Sprzeciw złożony do niewłaściwego sądu lub bez sygnatury akt może zostać odrzucony jako obarczony brakiem formalnym. Sygnatura widnieje na nakazie zapłaty.",
                      },
                      {
                        title: "Brak zarzutów i uzasadnienia",
                        desc: "Sprzeciw bez uzasadnienia pozbawia nakaz mocy, ale zarzuty, które trzeba zgłosić przed wdaniem się w spór co do istoty sprawy (np. niewłaściwość sądu), przepadają, jeśli ich w nim nie podniesiesz (art. 480(3) § 2 KPC). Podstawy obrony — błędna kwota, przedawnienie, spłata — warto wskazać od razu, z dowodami.",
                      },
                      {
                        title: "Brak odpisu dla strony przeciwnej",
                        desc: "Każde pismo procesowe wymaga odpisu dla drugiej strony. Sąd wezwie do uzupełnienia, co wydłuży postępowanie i może narazić na negatywne skutki procesowe.",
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
                    Zamiast samodzielnie pisać sprzeciw od zera — opisz sprawę
                    w formularzu, wgraj nakaz zapłaty i dokumenty. Platforma
                    przeanalizuje stan faktyczny, dobierze odpowiednie zarzuty
                    i wygeneruje kompletne pismo procesowe z petitum,
                    komparycją i uzasadnieniem — gotowe do wydruku i złożenia
                    w sądzie.
                  </p>

                  <ul className="space-y-2.5 mb-7">
                    {[
                      `Sprzeciw gotowy w ~${MINUT_ANALIZY} od złożenia zlecenia`,
                      "Pismo z petitum, komparycją i uzasadnieniem",
                      "Analiza zasadności roszczenia i szans w sporze",
                      "Wskazanie właściwego sądu i sposobu doręczenia",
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
                    href="/zgloszenie?topic=pismo-sad&podtyp=nakaz-zaplaty"
                    className="inline-flex items-center gap-2 px-7 py-3.5 rounded-[var(--radius-button)] font-semibold text-white transition-colors shadow-md text-sm"
                    style={{ background: "var(--color-brand-primary)" }}
                  >
                    Napisz sprzeciw online
                    <ArrowRight size={16} />
                  </Link>
                  <p
                    className="text-xs mt-3"
                    style={{ color: "var(--color-text-muted)" }}
                  >
                    Analiza prawna od {NAJTANSZY_PAKIET.price} zł netto · Płatność po zapoznaniu się z wyceną
                  </p>
                </section>

                <AnimacjaMarki animacja={animacje.nakazZaplaty} />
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
                      Napisz sprzeciw online
                    </h3>
                    <p
                      className="text-sm leading-relaxed mb-5"
                      style={{ color: "var(--color-text-light-secondary)" }}
                    >
                      Opisz sprawę, wgraj nakaz zapłaty. Gotowe pismo procesowe
                      w ~{MINUT_ANALIZY}. Od {NAJTANSZY_PAKIET.price} zł netto.
                    </p>
                    <Link
                      href="/zgloszenie?topic=pismo-sad&podtyp=nakaz-zaplaty"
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

        <PismoWPoradniku slug="sprzeciw-od-nakazu-zaplaty" />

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

        <PomocPrawnaWMiescie kategoria="nakaz-zaplaty" />
        <SekcjaFaq pytania={faqSchema.mainEntity} />
      </main>
      <ZastrzezeniePrawne />
      <PrzepisyPoradnika slug="sprzeciw-od-nakazu-zaplaty" />
      <Footer />
    </>
  );
}
