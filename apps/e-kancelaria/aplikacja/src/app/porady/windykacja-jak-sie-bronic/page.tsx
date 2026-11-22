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
import { MINUT_ANALIZY } from "@/data/czas-realizacji";

/* ─── METADATA ──────────────────────────────────────────────────────────── */

export const metadata: Metadata = {
  title: { absolute: tytulZMarka("Wezwanie do zapłaty od windykatora — czy trzeba płacić") },
  description:
    "Wezwanie od KRUK, Ultimo, Intrum, BEST lub EOS? Sprawdź, czy dług nie jest przedawniony, czego zażądać w odpowiedzi i czego nie robić. Prawa dłużnika 2026.",
  keywords: [
    "wezwanie do zapłaty czy płacić",
    "kruk wezwanie do zapłaty",
    "ultimo wezwanie do zapłaty",
    "intrum wezwanie do zapłaty",
    "eos ksi wezwanie do zapłaty",
    "windykacja jak się bronić",
    "przedawnienie długu",
    "firma windykacyjna co robić",
  ],
  alternates: {
    canonical: "https://e-kancelaria.app/porady/windykacja-jak-sie-bronic",
  },
  openGraph: {
    title: "Wezwanie od firmy windykacyjnej — czy trzeba płacić",
    description:
      "KRUK, Ultimo, Intrum, BEST, EOS — sprawdź przedawnienie, zażądaj dokumentów, nie uznaj długu przez przypadek. Prawa dłużnika 2026.",
    url: "https://e-kancelaria.app/porady/windykacja-jak-sie-bronic",
    siteName: "e-kancelaria.app — Kancelaria pomocy prawnej online",
    locale: "pl_PL",
    type: "article",
    images: [
      {
        url: "https://e-kancelaria.app/og-image.png",
        width: 1200,
        height: 630,
        alt: "Windykacja — jak się bronić skutecznie",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Windykacja",
    description: `Sprawdź przedawnienie roszczenia i odpowiedz na wezwanie krok po kroku. Pomoc od ${NAJTANSZY_PAKIET.price} zł netto.`,
    images: ["https://e-kancelaria.app/og-image.png"],
  },
};

/* ─── JSON-LD SCHEMA ────────────────────────────────────────────────────── */

const articleSchema = {
  "@context": "https://schema.org",
  "@type": "Article",
  headline: "Windykacja — jak się bronić skutecznie",
  description:
    "Firma windykacyjna dzwoni i straszy? Poznaj swoje prawa, sprawdź przedawnienie i dowiedz się, jak skutecznie odpowiedzieć na wezwanie do zapłaty.",
  datePublished: "2026-04-16T00:00:00+02:00",
  dateModified: dataStrony("/porady/windykacja-jak-sie-bronic"),
  author: {
    "@type": "Organization",
    name: "Zespół e-kancelaria.app",
    url: "https://e-kancelaria.app",
  },
  publisher: { "@id": ORGANIZACJA_ID },
  mainEntityOfPage: {
    "@type": "WebPage",
    "@id": "https://e-kancelaria.app/porady/windykacja-jak-sie-bronic",
  },
  image: "https://e-kancelaria.app/og-image.png",
  keywords:
    "windykacja jak się bronić, windykacja prawa dłużnika, przedawnienie długu, firma windykacyjna co robić",
  articleSection: "Prawo cywilne",
  inLanguage: "pl",
};

const breadcrumbs = breadcrumbSchema([
  { name: "Start", url: "/" },
  { name: "Porady prawne", url: "/porady" },
  { name: "Windykacja — jak się bronić", url: "/porady/windykacja-jak-sie-bronic" },
]);

const faqSchema = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: [
    {
      "@type": "Question",
      name: "Czy firma windykacyjna może zająć konto bankowe?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Nie. Podstawą egzekucji jest tytuł wykonawczy, czyli tytuł egzekucyjny (np. orzeczenie sądu prawomocne lub podlegające natychmiastowemu wykonaniu) zaopatrzony w klauzulę wykonalności (art. 776 i 777 KPC), a zajęcia wierzytelności z rachunku bankowego w egzekucji sądowej dokonuje komornik (art. 889 KPC). Firma windykacyjna nie jest organem egzekucyjnym i nie posiada takich uprawnień.",
      },
    },
    {
      "@type": "Question",
      name: "Ile wynosi termin przedawnienia długu?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Jeżeli przepis szczególny nie stanowi inaczej, termin przedawnienia wynosi sześć lat, a dla roszczeń o świadczenia okresowe oraz roszczeń związanych z prowadzeniem działalności gospodarczej — trzy lata (art. 118 KC). Koniec terminu przedawnienia przypada na ostatni dzień roku kalendarzowego, chyba że termin przedawnienia jest krótszy niż dwa lata (art. 118 KC). Bieg przedawnienia rozpoczyna się od dnia, w którym roszczenie stało się wymagalne (art. 120 § 1 KC).",
      },
    },
    {
      "@type": "Question",
      name: "Czy muszę wpuścić windykatora do domu?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Nie. Windykator działający na zlecenie wierzyciela nie jest organem egzekucyjnym i nie ma prawa wejścia do Twojego mieszkania bez Twojej zgody; nietykalność mieszkania należy do dóbr osobistych chronionych prawem cywilnym (art. 23 KC). Czynności egzekucyjne w egzekucji sądowej dokonuje komornik sądowy na podstawie tytułu wykonawczego (art. 776 KPC).",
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
  { id: "czym-jest-windykacja", label: "Czym jest windykacja?" },
  { id: "twoje-prawa", label: "Twoje prawa wobec firmy windykacyjnej" },
  { id: "przedawnienie", label: "Przedawnienie roszczeń" },
  { id: "od-jakiej-firmy", label: "Wezwanie od Kruka, Ultimo, Intrum, EOS" },
  { id: "krok-po-kroku", label: "Odpowiedź na wezwanie — krok po kroku" },
  { id: "najczestsze-bledy", label: "Najczęstsze błędy dłużników" },
  { id: "jak-pomozemy", label: "Jak e-kancelaria.app może pomóc?" },
  { id: "pismo-krok-po-kroku", label: "Jak przygotować pismo krok po kroku" },
  { id: "wzor", label: "Przykładowy wzór pisma" },
];

/* ─── PAGE ──────────────────────────────────────────────────────────────── */

export default function WindykacjaJakSieBronicPage() {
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
                Windykacja — jak się bronić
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
                  Prawo cywilne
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
                Windykacja — jak się bronić skutecznie
              </h1>

              <p
                className="text-lg leading-relaxed"
                style={{ color: "var(--color-text-light-secondary)" }}
              >
                Telefony od firmy windykacyjnej, groźby, wezwania do zapłaty?{" "}
                <strong style={{ color: "var(--color-brand-gold)" }}>
                  Masz prawa, których windykator nie może naruszyć.
                </strong>{" "}
                Dowiedz się, czym jest windykacja, kiedy dług jest przedawniony
                i jak odpowiedzieć na wezwanie krok po kroku.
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
                <FilmPoradnika film={filmyPoradnikow["windykacja-jak-sie-bronic"]} className="mt-0 mb-12" />

                {/* SECTION 1 — Czym jest windykacja */}
                <section id="czym-jest-windykacja" className="mb-12 scroll-mt-32">
                  <h2
                    className="text-3xl md:text-4xl font-bold font-display mb-5"
                    style={{
                      fontFamily: "var(--font-display)",
                      color: "var(--color-text-primary)",
                    }}
                  >
                    Czym jest windykacja?
                  </h2>
                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Windykacja to proces dochodzenia należności od dłużnika.
                    W Polsce wyróżniamy trzy podstawowe etapy windykacji, a każdy
                    z nich wiąże się z innymi uprawnieniami wierzyciela
                    i obowiązkami dłużnika.
                  </p>

                  <div className="space-y-3 mb-6">
                    {[
                      {
                        label: "Windykacja polubowna",
                        desc: "Wierzyciel (lub firma windykacyjna działająca na jego zlecenie) kontaktuje się z dłużnikiem telefonicznie, listownie lub mailowo, wzywając do dobrowolnej zapłaty. Na tym etapie windykator nie ma żadnych uprawnień władczych — nie może zająć majątku, wejść do mieszkania ani grozić konsekwencjami prawnymi, które nie istnieją.",
                      },
                      {
                        label: "Windykacja sądowa",
                        desc: "Jeśli windykacja polubowna nie przyniesie rezultatu, wierzyciel może złożyć pozew do sądu. Sąd rozpatruje sprawę i wydaje nakaz zapłaty lub wyrok. Podstawą egzekucji komorniczej jest tytuł wykonawczy, czyli tytuł egzekucyjny (np. orzeczenie sądu prawomocne lub podlegające natychmiastowemu wykonaniu) zaopatrzony w klauzulę wykonalności (art. 776 i 777 KPC).",
                      },
                      {
                        label: "Egzekucja komornicza",
                        desc: "Na podstawie tytułu wykonawczego komornik sądowy może zająć rachunek bankowy, wynagrodzenie za pracę, ruchomości, a w skrajnych przypadkach — nieruchomość dłużnika (art. 845, 881, 889 i 921 KPC). Firma windykacyjna nie jest organem egzekucyjnym i takich uprawnień nie posiada.",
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
                          <p
                            className="text-sm mt-1 leading-relaxed"
                            style={{ color: "var(--color-text-secondary)" }}
                          >
                            {item.desc}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>

                  <p
                    className="text-base leading-relaxed"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Kluczowe jest zrozumienie, na którym etapie znajduje się Twoja
                    sprawa. Firma windykacyjna na etapie polubownym ma znacznie
                    mniej uprawnień, niż sugeruje swoimi pismami i telefonami.
                    Wielu dłużników płaci pod wpływem strachu — nie wiedząc, że
                    windykator po prostu nie ma prawa do czynności, którymi
                    grozi.
                  </p>
                </section>

                {/* SECTION 2 — Twoje prawa */}
                <section id="twoje-prawa" className="mb-12 scroll-mt-32">
                  <h2
                    className="text-3xl md:text-4xl font-bold font-display mb-5"
                    style={{
                      fontFamily: "var(--font-display)",
                      color: "var(--color-text-primary)",
                    }}
                  >
                    Twoje prawa wobec firmy windykacyjnej
                  </h2>
                  <p
                    className="text-base leading-relaxed mb-6"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Prawo polskie chroni dłużnika przed nieuczciwymi praktykami
                    windykacyjnymi. Poniżej przedstawiamy najważniejsze
                    uprawnienia, z których możesz korzystać na każdym etapie
                    windykacji polubownej.
                  </p>

                  <div className="space-y-3 mb-6">
                    {[
                      {
                        label: "Zakaz nękania i zastraszania",
                        desc: "Wielokrotne telefony o różnych porach dnia i nocy, groźby wizyty w miejscu pracy czy informowanie sąsiadów o długu to praktyki, które mogą być niezgodne z prawem. Mogą stanowić naruszenie dóbr osobistych (art. 23-24 Kodeksu cywilnego), a w skrajnych przypadkach wypełniać znamiona przestępstwa uporczywego nękania (art. 190a § 1 Kodeksu karnego).",
                      },
                      {
                        label: "Nietykalność mieszkania",
                        desc: "Windykator nie jest funkcjonariuszem publicznym ani organem egzekucyjnym. Nie ma prawa wejść do Twojego mieszkania bez Twojej zgody — nietykalność mieszkania należy do dóbr osobistych (art. 23 Kodeksu cywilnego). Ujawnianie długu sąsiadom lub zostawianie pism w widocznym miejscu na klatce schodowej może naruszać Twoje dobra osobiste. Możesz odmówić otwarcia drzwi — i powinieneś to zrobić, jeśli czujesz się zagrożony.",
                      },
                      {
                        label: "Żądanie informacji o wierzytelności",
                        desc: "Możesz pisemnie zażądać od firmy windykacyjnej informacji o wierzytelności: kto jest pierwotnym wierzycielem, jaka jest podstawa roszczenia, kiedy powstał dług, na podstawie jakiej umowy przelewu (art. 509 Kodeksu cywilnego) firma windykacyjna nabyła wierzytelność oraz jakie jest aktualne saldo (kapitał, odsetki, koszty).",
                      },
                      {
                        label: "Ochrona danych osobowych",
                        desc: "Firma windykacyjna przetwarza Twoje dane osobowe. Przepisy RODO przyznają osobie, której dane dotyczą, prawo do informacji o przetwarzaniu jej danych. Naruszenia przepisów o ochronie danych osobowych możesz zgłosić Prezesowi UODO, który jest organem właściwym w sprawach ochrony danych osobowych (art. 34 ust. 1 i art. 60 ustawy o ochronie danych osobowych).",
                      },
                      {
                        label: "Prośba o kontakt wyłącznie pisemny",
                        desc: "Możesz pisemnie poprosić, aby firma windykacyjna kontaktowała się z Tobą wyłącznie drogą listowną. Takie pismo warto wysłać listem poleconym za potwierdzeniem odbioru. Natarczywe telefony i wizyty mimo wyraźnej prośby mogą być oceniane jako naruszenie dóbr osobistych (art. 23-24 Kodeksu cywilnego) lub uporczywe nękanie (art. 190a Kodeksu karnego).",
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
                          <p
                            className="text-sm mt-1 leading-relaxed"
                            style={{ color: "var(--color-text-secondary)" }}
                          >
                            {item.desc}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>

                  <p
                    className="text-base leading-relaxed"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Jeśli firma windykacyjna narusza Twoje prawa, możesz złożyć
                    skargę do Prezesa UOKiK (naruszenie zbiorowych interesów
                    konsumentów), zawiadomienie na Policję (nękanie) lub pozew
                    cywilny o naruszenie dóbr osobistych z żądaniem
                    zadośćuczynienia.
                  </p>
                </section>

                {/* SECTION 3 — Przedawnienie */}
                <section id="przedawnienie" className="mb-12 scroll-mt-32">
                  <h2
                    className="text-3xl md:text-4xl font-bold font-display mb-5"
                    style={{
                      fontFamily: "var(--font-display)",
                      color: "var(--color-text-primary)",
                    }}
                  >
                    Przedawnienie roszczeń — Twoja najsilniejsza broń
                  </h2>
                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Przedawnienie to instytucja prawa cywilnego, która
                    ogranicza w czasie możliwość dochodzenia roszczenia.
                    Jeśli wierzyciel w odpowiednim terminie nie dochodzi
                    roszczenia, a bieg przedawnienia nie został przerwany —
                    roszczenie się przedawnia. Po upływie terminu przedawnienia
                    dłużnik może uchylić się od zaspokojenia roszczenia
                    (art. 117 § 2 KC), a roszczenia przysługującego przeciwko
                    konsumentowi nie można już dochodzić (art. 117 § 2<sup>1</sup> KC).
                  </p>

                  <div className="space-y-3 mb-6">
                    {[
                      {
                        label: "6 lat — termin ogólny",
                        desc: "Dotyczy roszczeń majątkowych, jeżeli przepis szczególny nie stanowi inaczej (art. 118 KC), np. pożyczki prywatnej. Termin biegnie od dnia wymagalności roszczenia (art. 120 § 1 KC), a jego koniec przypada na ostatni dzień roku kalendarzowego.",
                      },
                      {
                        label: "3 lata — świadczenia okresowe",
                        desc: "Dotyczy roszczeń o świadczenia okresowe (np. czynsz najmu) oraz roszczeń związanych z prowadzeniem działalności gospodarczej (art. 118 KC); roszczenia o świadczenia alimentacyjne przedawniają się z upływem trzech lat (art. 137 § 1 Kodeksu rodzinnego i opiekuńczego). Każde świadczenie okresowe przedawnia się osobno — co oznacza, że część długu może być przedawniona, a część nie.",
                      },
                      {
                        label: "2 lata — roszczenia z umowy sprzedaży",
                        desc: "Roszczenia z tytułu sprzedaży dokonanej w zakresie działalności przedsiębiorstwa sprzedawcy (np. niezapłacona faktura za towar) przedawniają się z upływem dwóch lat (art. 554 KC).",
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
                          <p
                            className="text-sm mt-1 leading-relaxed"
                            style={{ color: "var(--color-text-secondary)" }}
                          >
                            {item.desc}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>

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
                        Przerwanie biegu przedawnienia
                      </p>
                      <p
                        className="text-sm leading-relaxed"
                        style={{ color: "var(--color-text-secondary)" }}
                      >
                        Bieg przedawnienia przerywa się przez czynność przed
                        sądem lub innym organem, przedsięwziętą bezpośrednio
                        w celu dochodzenia, ustalenia, zaspokojenia lub
                        zabezpieczenia roszczenia (np. wniesienie pozwu), lub —
                        co najważniejsze —{" "}
                        <strong style={{ color: "var(--color-text-primary)" }}>
                          uznanie roszczenia przez dłużnika
                        </strong>{" "}
                        (art. 123 § 1 KC). Po każdym przerwaniu przedawnienie
                        biegnie na nowo (art. 124 § 1 KC). Częściowa wpłata,
                        podpisanie ugody lub pisemne potwierdzenie salda mogą
                        zostać uznane za uznanie roszczenia i przerwać bieg
                        przedawnienia. Dlatego nigdy nie podpisuj żadnych dokumentów
                        i nie dokonuj wpłat bez uprzedniej analizy prawnej.
                      </p>
                    </div>
                  </div>

                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Aby podnieść zarzut przedawnienia, wystarczy pismo do
                    firmy windykacyjnej (lub do sądu, jeśli sprawa jest już
                    na etapie sądowym), w którym oświadczasz, że roszczenie
                    jest przedawnione i odmawiasz zapłaty. W sprawach
                    przeciwko konsumentom po upływie terminu przedawnienia nie
                    można domagać się zaspokojenia roszczenia (art. 117 § 2<sup>1</sup> KC)
                    — mimo to podniesienie zarzutu w piśmie procesowym wzmacnia
                    Twoją pozycję.
                  </p>
                  <p
                    className="text-base leading-relaxed"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Dochodzone wierzytelności bywają przedawnione, a dłużnik
                    może o tym nie wiedzieć i zapłacić pod presją. Sprawdzenie
                    daty wymagalności roszczenia powinno być Twoim pierwszym
                    krokiem po otrzymaniu wezwania.
                  </p>
                </section>

                {/* SECTION 3b — Nazwana firma na wezwaniu */}
                <section id="od-jakiej-firmy" className="mb-12 scroll-mt-32">
                  <h2
                    className="text-3xl md:text-4xl font-bold font-display mb-5"
                    style={{
                      fontFamily: "var(--font-display)",
                      color: "var(--color-text-primary)",
                    }}
                  >
                    Masz wezwanie od Kruka, Ultimo, Intrum albo EOS?
                  </h2>
                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Na polskim rynku działa kilkanaście większych firm zajmujących się
                    dochodzeniem wierzytelności — między innymi KRUK, Ultimo, Intrum,
                    BEST, EOS KSI, Kredyt Inkaso, Prokura, Hoist Finance, GPM Vindexus
                    czy Alektum. Nazwa nadawcy nie zmienia Twojej sytuacji prawnej.
                    Zmienia ją to, <strong>czym firma dysponuje</strong>.
                  </p>
                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Firma pisze do Ciebie w jednej z dwóch ról. Albo działa
                    <strong> na zlecenie wierzyciela</strong> — wtedy jest tylko
                    wykonawcą zlecenia i nie ma własnych uprawnień wobec Ciebie. Albo
                    <strong> kupiła wierzytelność</strong> na podstawie umowy przelewu
                    (art. 509 Kodeksu cywilnego) i wtedy sama jest wierzycielem, ale
                    w razie sporu musi to wykazać (art. 6 Kodeksu cywilnego). W obu przypadkach możesz zażądać dokumentów.
                  </p>

                  <div
                    className="rounded-2xl border p-5 mb-5"
                    style={{ borderColor: "var(--color-border)" }}
                  >
                    <p className="font-semibold mb-3">O co konkretnie zapytać w odpowiedzi</p>
                    <ul className="space-y-2 text-base" style={{ color: "var(--color-text-secondary)" }}>
                      <li>• umowę, z której ma wynikać dług, wraz z Twoim podpisem;</li>
                      <li>• umowę przelewu wierzytelności, jeżeli firma twierdzi, że dług kupiła;</li>
                      <li>• rozliczenie kwoty: ile stanowi kapitał, ile odsetki, ile koszty;</li>
                      <li>• datę wymagalności roszczenia — od niej liczy się przedawnienie.</li>
                    </ul>
                  </div>

                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Wezwanie do zapłaty nie jest orzeczeniem sądu. Samo jego otrzymanie
                    nie tworzy obowiązku zapłaty i nie pozwala nikomu zająć Twojego
                    wynagrodzenia ani konta — do tego potrzebny jest tytuł wykonawczy
                    (art. 776 KPC). Po upływie terminu przedawnienia nie można
                    domagać się zaspokojenia roszczenia przysługującego przeciwko
                    konsumentowi (art. 117 § 2<sup>1</sup> KC), ale{" "}
                    <strong>warto w ogóle odebrać pismo z sądu i się odezwać</strong>.
                  </p>

                  <div
                    className="rounded-2xl border p-5"
                    style={{
                      borderColor: "var(--color-warning)",
                      background: "color-mix(in srgb, var(--color-warning) 6%, transparent)",
                    }}
                  >
                    <p className="font-semibold mb-2">Jedna rzecz, której nie rób</p>
                    <p className="text-base" style={{ color: "var(--color-text-secondary)" }}>
                      Nie wpłacaj „na dobrą wolę” nawet drobnej kwoty i nie podpisuj ugody
                      ani planu spłaty, zanim nie sprawdzisz przedawnienia. Taka wpłata
                      bywa traktowana jako uznanie długu, które <strong>przerywa bieg
                      przedawnienia</strong> (art. 123 § 1 pkt 2 KC), po czym przedawnienie
                      biegnie na nowo (art. 124 § 1 KC). Jeżeli roszczenie było już
                      przedawnione, takie zachowanie może być też uznane za zrzeczenie się
                      zarzutu przedawnienia (art. 117 § 2 KC).
                    </p>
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
                    Jak odpowiedzieć na wezwanie do zapłaty — krok po kroku
                  </h2>

                  <div className="space-y-5">
                    {[
                      {
                        num: "01",
                        title: "Nie panikuj i nie dzwoń od razu",
                        desc: "Wezwanie do zapłaty to pismo, nie wyrok. Firma windykacyjna liczy na Twoją emocjonalną reakcję — spokojne przeczytanie treści i zanotowanie dat to pierwszy krok do obrony. Nie dzwoń pod podany numer, nie potwierdzaj danych i nie deklaruj żadnych wpłat.",
                      },
                      {
                        num: "02",
                        title: "Sprawdź, czy roszczenie jest przedawnione",
                        desc: "Zidentyfikuj datę wymagalności roszczenia — powinna wynikać z treści wezwania lub dołączonych dokumentów. Oblicz, ile lat upłynęło, i sprawdź, który termin obowiązuje: 3-letni (świadczenia okresowe i roszczenia związane z działalnością gospodarczą), 6-letni (ogólny) albo inny przewidziany w przepisach szczególnych. Pamiętaj, że koniec terminu przypada na ostatni dzień roku kalendarzowego (art. 118 KC).",
                      },
                      {
                        num: "03",
                        title: "Zażądaj dokumentów potwierdzających dług",
                        desc: "Napisz pismo (listem poleconym) do firmy windykacyjnej z żądaniem udokumentowania roszczenia: umowy przelewu wierzytelności, pierwotnej umowy, historii naliczonych odsetek i kosztów. W razie sporu sądowego to firma windykacyjna musi wykazać, że nabyła wierzytelność skutecznie i że roszczenie istnieje (art. 6 KC).",
                      },
                      {
                        num: "04",
                        title: "Przygotuj pisemną odpowiedź",
                        desc: "W odpowiedzi wskaż, czy kwestionujesz roszczenie co do zasady (nie istnieje, jest przedawnione) czy co do wysokości (kwota jest zawyżona). Jeśli roszczenie jest przedawnione — podnieś zarzut przedawnienia. Jeśli dług został spłacony — dołącz dowody wpłat.",
                      },
                      {
                        num: "05",
                        title: "Rozważ negocjacje lub pomoc prawną",
                        desc: "Jeśli dług nie jest przedawniony i jest zasadny — rozważ negocjacje. Firmy, które nabyły wierzytelność, bywają skłonne do ugody na korzystniejszych warunkach, ale nie jest to regułą — pamiętaj, że ugoda może zostać uznana za uznanie roszczenia. Jeśli sprawa jest złożona — skorzystaj z pomocy platformy e-kancelaria.app, która przeanalizuje dokumenty i przygotuje odpowiednie pismo.",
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
                    Najczęstsze błędy dłużników
                  </h2>

                  <div className="space-y-4">
                    {[
                      {
                        title: "Ignorowanie korespondencji sądowej",
                        desc: "Wezwanie od firmy windykacyjnej to jedno — ale korespondencja z sądu wymaga natychmiastowej reakcji. Nieodebrany nakaz zapłaty może zostać uznany za doręczony po awizo (art. 139 KPC); nakaz zapłaty, od którego nie wniesiono środka zaskarżenia, ma skutki prawomocnego wyroku (art. 480² § 4 KPC), a wierzyciel może skierować sprawę do komornika. Nie ignoruj żadnych przesyłek sądowych.",
                      },
                      {
                        title: "Uznanie długu — nawet nieświadome",
                        desc: "Wystarczy powiedzieć przez telefon „wiem, że jestem winien, ale teraz nie mogę zapłacić” lub podpisać „potwierdzenie salda” przesłane przez windykatora. Takie oświadczenie może zostać uznane za uznanie roszczenia, które przerywa bieg przedawnienia (art. 123 § 1 pkt 2 KC) — nawet jeśli roszczenie miałoby się przedawnić za tydzień.",
                      },
                      {
                        title: "Wpłata niewielkiej kwoty „na dobro”",
                        desc: "Wpłata nawet symbolicznej kwoty (np. 50 zł z 15 000 zł długu) może zostać potraktowana jako uznanie roszczenia, po którym przedawnienie biegnie na nowo (art. 123 § 1 pkt 2 i art. 124 § 1 KC). Dlatego „wpłata dobrej woli” bywa ryzykowna, zanim sprawdzisz przedawnienie.",
                      },
                      {
                        title: "Brak negocjacji i bierna postawa",
                        desc: "Jeśli dług jest zasadny i nieprzedawniony — bierność jest najgorszą strategią. Wierzyciel może skierować sprawę do sądu, uzyskać nakaz zapłaty, a komornik ściąga od dłużnika opłatę egzekucyjną w wysokości 10% wartości wyegzekwowanego świadczenia (art. 27 ust. 1 ustawy o kosztach komorniczych). Aktywna negocjacja ugody — szczególnie z firmą, która nabyła dług — może w niektórych sprawach pozwolić obniżyć kwotę.",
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
                    Nie musisz samodzielnie analizować przedawnienia, pisać
                    odpowiedzi na wezwanie ani szukać przepisów w Kodeksie
                    cywilnym. Opisz swoją sytuację w formularzu, wgraj
                    otrzymane pisma od windykatora — a platforma przeanalizuje
                    sprawę, zweryfikuje przedawnienie, oceni zasadność
                    roszczenia i przygotuje odpowiednie pismo.
                  </p>

                  <ul className="space-y-2.5 mb-7">
                    {[
                      "Analiza przedawnienia roszczenia na podstawie dokumentów",
                      "Weryfikacja skuteczności cesji wierzytelności",
                      "Pismo do firmy windykacyjnej z zarzutem przedawnienia",
                      "Odpowiedź na wezwanie do zapłaty — gotowa do wysłania",
                      "Sprzeciw od nakazu zapłaty, jeśli sprawa trafiła do sądu",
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
                    href="/zgloszenie?topic=windykacja"
                    className="inline-flex items-center gap-2 px-7 py-3.5 rounded-[var(--radius-button)] font-semibold text-white transition-colors shadow-md text-sm"
                    style={{ background: "var(--color-brand-primary)" }}
                  >
                    Zgłoś sprawę windykacyjną
                    <ArrowRight size={16} />
                  </Link>
                  <p
                    className="text-xs mt-3"
                    style={{ color: "var(--color-text-muted)" }}
                  >
                    Analiza prawna od {NAJTANSZY_PAKIET.price} zł netto · Płatność po zapoznaniu się z wyceną
                  </p>
                </section>

                <AnimacjaMarki animacja={animacje.wezwanie} />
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
                      Broń się przed windykacją
                    </h3>
                    <p
                      className="text-sm leading-relaxed mb-5"
                      style={{ color: "var(--color-text-light-secondary)" }}
                    >
                      Wgraj wezwanie do zapłaty, opisz sytuację. Analiza
                      przedawnienia i gotowe pismo w ~{MINUT_ANALIZY}. Od {NAJTANSZY_PAKIET.price} zł netto.
                    </p>
                    <Link
                      href="/zgloszenie?topic=windykacja"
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
                          "Analiza przedawnienia",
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

        <PismoWPoradniku slug="windykacja-jak-sie-bronic" />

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

        <PomocPrawnaWMiescie kategoria="windykacja" />
        <SekcjaFaq pytania={faqSchema.mainEntity} />
      </main>
      <ZastrzezeniePrawne />
      <PrzepisyPoradnika slug="windykacja-jak-sie-bronic" />
      <Footer />
    </>
  );
}
