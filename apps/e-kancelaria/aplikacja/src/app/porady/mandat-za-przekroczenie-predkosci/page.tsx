// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { NAJTANSZY_PAKIET_Z_PISMEM } from "@/data/plans";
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
  Gauge,
  ChevronRight,
} from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import PrzepisyPoradnika from "@/components/seo/PrzepisyPoradnika";
import ZastrzezeniePrawne from "@/components/ZastrzezeniePrawne";
import { breadcrumbSchema, ORGANIZACJA_ID } from "@/lib/schema";
import SekcjaFaq from "@/components/seo/SekcjaFaq";
import FilmPoradnika from "@/components/media/FilmPoradnika";
import { filmyPoradnikow } from "@/data/media";
import { MINUT_ANALIZY } from "@/data/czas-realizacji";

/* ─── METADATA ──────────────────────────────────────────────────────────── */

export const metadata: Metadata = {
  title: { absolute: tytulZMarka("Mandat za prędkość — przyjąć czy odmówić?") },
  description:
    "Mandat za prędkość 2026: kiedy odmówić, a kiedy przyjąć. Zasady nakładania mandatu, punkty karne i sprawa w sądzie według obowiązujących przepisów.",
  keywords: [
    "mandat za przekroczenie prędkości",
    "przyjąć mandat czy nie",
    "odmowa przyjęcia mandatu",
    "mandat punkty karne",
    "taryfikator mandatów",
    "sprzeciw od mandatu",
    "kiedy odmówić mandatu",
  ],
  alternates: {
    canonical: "https://e-kancelaria.app/porady/mandat-za-przekroczenie-predkosci",
  },
  openGraph: {
    title: "Mandat za prędkość — przyjąć czy odmówić?",
    description:
      "Kiedy odmówić mandatu, kiedy przyjąć. Zasady mandatu, punkty karne, sprawa w sądzie. Poznaj obowiązujące prawo.",
    url: "https://e-kancelaria.app/porady/mandat-za-przekroczenie-predkosci",
    siteName: "e-kancelaria.app — Kancelaria pomocy prawnej online",
    locale: "pl_PL",
    type: "article",
    images: [
      {
        url: "https://e-kancelaria.app/og-image.png",
        width: 1200,
        height: 630,
        alt: "Mandat za przekroczenie prędkości — przyjmować czy nie",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Przyjmować mandat za prędkość?",
    description: "Kiedy odmówić, kiedy przyjąć. Poznaj prawo.",
    images: ["https://e-kancelaria.app/og-image.png"],
  },
};

/* ─── JSON-LD ───────────────────────────────────────────────────────────── */

const articleSchema = {
  "@context": "https://schema.org",
  "@type": "Article",
  headline: "Mandat za prędkość — przyjąć czy odmówić? Kiedy tak, kiedy nie",
  description:
    "Mandat za prędkość 2026 — kiedy odmówić, kiedy przyjąć. Zasady mandatu, punkty karne, sprawa w sądzie.",
  datePublished: "2026-04-22T00:00:00+02:00",
  dateModified: dataStrony("/porady/mandat-za-przekroczenie-predkosci"),
  author: {
    "@type": "Organization",
    name: "Zespół e-kancelaria.app",
    url: "https://e-kancelaria.app",
  },
  publisher: { "@id": ORGANIZACJA_ID },
  mainEntityOfPage: {
    "@type": "WebPage",
    "@id": "https://e-kancelaria.app/porady/mandat-za-przekroczenie-predkosci",
  },
  image: "https://e-kancelaria.app/og-image.png",
  articleSection: "Prawo drogowe",
  inLanguage: "pl",
};

const breadcrumbs = breadcrumbSchema([
  { name: "Start", url: "/" },
  { name: "Porady prawne", url: "/porady" },
  { name: "Mandat za przekroczenie prędkości", url: "/porady/mandat-za-przekroczenie-predkosci" },
]);

const faqSchema = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: [
    {
      "@type": "Question",
      name: "Czy mogę odmówić przyjęcia mandatu?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Tak. Zgodnie z art. 97 § 2 Kodeksu postępowania w sprawach o wykroczenia sprawca wykroczenia może odmówić przyjęcia mandatu karnego, a funkcjonariusz jest obowiązany poinformować go o tym prawie i o skutkach odmowy (art. 97 § 3). W razie odmowy organ, którego funkcjonariusz nałożył grzywnę, występuje do sądu z wnioskiem o ukaranie (art. 99). Odmowa nie jest wykroczeniem, ale oznacza rozpoznanie sprawy przez sąd, który wymierza karę w granicach ustawowego zagrożenia i w razie skazania obciąża opłatą oraz wydatkami postępowania — daje to możliwość obrony przed sądem, lecz wiąże się z ryzykiem.",
      },
    },
    {
      "@type": "Question",
      name: "Ile wynosi mandat za przekroczenie prędkości w 2026 r.?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Konkretne stawki mandatu karnego za poszczególne przekroczenia prędkości określa załącznik do rozporządzenia w sprawie wysokości grzywien nakładanych w drodze mandatów karnych za wybrane rodzaje wykroczeń — sprawdź jego aktualne brzmienie. Z ustaw wynika natomiast, że: za niestosowanie się do ograniczenia prędkości grozi grzywna (art. 92a § 1 Kodeksu wykroczeń), a gdy kierujący pojazdem mechanicznym przekroczył ograniczenie o ponad 30 km/h — grzywna nie niższa niż 800 zł (art. 92a § 2 KW); grzywnę wymierza się co do zasady w wysokości od 20 do 5000 zł, a za wykroczenie z art. 92a § 2 KW — do 30 000 zł (art. 24 § 1 i 1a KW); w postępowaniu mandatowym za wykroczenia z rozdziału XI KW można nałożyć grzywnę do 5000 zł, a w razie zbiegu wykroczeń (art. 9 § 1 KW) — do 6000 zł (art. 96 § 1ad Kodeksu postępowania w sprawach o wykroczenia); mandatem karnym nie nakłada się grzywny za wykroczenia, za które należałoby orzec środek karny (art. 96 § 2 tej ustawy). Przy ponownym popełnieniu tego samego wykroczenia z art. 92a § 2 KW w ciągu 2 lat od ostatniego prawomocnego ukarania grzywna nie może być niższa niż dwukrotność dolnej granicy ustawowego zagrożenia (art. 38 § 2 KW).",
      },
    },
    {
      "@type": "Question",
      name: "Ile punktów karnych za przekroczenie prędkości?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Liczbę punktów przypisaną do konkretnego naruszenia sprawdź w aktualnym wykazie naruszeń (załącznik nr 1 do rozporządzenia w sprawie ewidencji kierujących pojazdami naruszających przepisy ruchu drogowego). Z ustawy o kierujących pojazdach wynika, że: naruszeniu odpowiada liczba punktów w skali od 1 do 15 (art. 98 ust. 2); punkty otrzymuje się z dniem uprawomocnienia się mandatu karnego albo wyroku (art. 98 ust. 1); przy jednoczesnym popełnieniu kilku naruszeń punkty sumuje się, jednak nie więcej niż 15 (art. 98 ust. 3); po przekroczeniu liczby 24 punktów kierowca ma obowiązek poddać się badaniu psychologicznemu i ukończyć kurs reedukacyjny (art. 98a ust. 2 pkt 1 i ust. 3 pkt 1), a ponowne przekroczenie tego limitu w ciągu 5 lat od doręczenia informacji o obowiązku kursu skutkuje cofnięciem uprawnień do kierowania (art. 103 ust. 1 pkt 2). W okresie 1 roku od pierwszego wydania prawa jazdy policjant zatrzymuje prawo jazdy po przekroczeniu liczby 20 punktów (art. 135 ust. 1 pkt 1 lit. d Prawa o ruchu drogowym).",
      },
    },
    {
      "@type": "Question",
      name: "Kiedy warto odmówić przyjęcia mandatu?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Decyzja zależy od okoliczności. Odmowa ma sens zwłaszcza, gdy: (1) nie masz pewności, czy prędkość naprawdę została przekroczona, (2) pomiar budzi wątpliwości (np. wątpliwości co do sprawności urządzenia, duża odległość, pojazd o podobnym wyglądzie), (3) zbliżasz się do limitu punktów karnych, (4) wykroczenie mogła popełnić inna osoba prowadząca pojazd. Pamiętaj, że przed sądem możliwa jest zarówno obrona, jak i wyższa grzywna oraz koszty. W wypadkach zasługujących na szczególne uwzględnienie sąd może zastosować nadzwyczajne złagodzenie kary albo odstąpić od jej wymierzenia (art. 39 § 1 KW), a kto działa w celu uchylenia bezpośredniego niebezpieczeństwa grożącego dobru chronionemu prawem, w granicach art. 16 § 1 KW nie popełnia wykroczenia.",
      },
    },
    {
      "@type": "Question",
      name: "Co jeśli mandat wystawił fotoradar?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Jeżeli wykroczenie utrwalono urządzeniem rejestrującym, a sprawcy nie zastano na miejscu, można nałożyć grzywnę mandatem zaocznym, o ile nie zachodzi wątpliwość co do osoby sprawcy (art. 97 § 1 pkt 3 oraz art. 98 § 1 pkt 3 i § 4 Kodeksu postępowania w sprawach o wykroczenia). Mandat zaoczny powinien wskazywać organ, na rzecz którego w terminie 14 dni można uiścić grzywnę, i staje się prawomocny z chwilą uiszczenia grzywny w tym terminie (art. 98 § 5). W razie odmowy przyjęcia mandatu albo nieuiszczenia grzywny w terminie organ występuje do sądu z wnioskiem o ukaranie (art. 99). Właściciel lub posiadacz pojazdu jest obowiązany wskazać na żądanie uprawnionego organu, komu powierzył pojazd do kierowania lub używania w oznaczonym czasie, chyba że pojazd został użyty wbrew jego woli i wiedzy przez nieznaną osobę, czemu nie mógł zapobiec (art. 78 ust. 4 Prawa o ruchu drogowym). Kto wbrew obowiązkowi nie wskaże, komu powierzył pojazd, popełnia wykroczenie z art. 96 § 3 Kodeksu wykroczeń — w postępowaniu mandatowym można za nie nałożyć grzywnę do 8000 zł (art. 96 § 1d Kodeksu postępowania w sprawach o wykroczenia), a w sprawie rozpoznawanej przez sąd grzywna może wynieść do 30 000 zł (art. 24 § 1a Kodeksu wykroczeń). Odpowiedz na wezwanie w wyznaczonym terminie, nawet jeśli odmawiasz przyjęcia mandatu.",
      },
    },
  ],
};

/* ─── PAGE ──────────────────────────────────────────────────────────────── */

export default function MandatPrzekroczeniePredkosciPage() {
  return (
    <>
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
        {/* ── HERO ─────────────────────────────────────────────── */}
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
            <nav className="flex items-center gap-2 mb-8 text-sm" aria-label="Nawigacja okruszkowa">
              <Link href="/" style={{ color: "var(--color-text-light-muted)" }}>
                Strona główna
              </Link>
              <ChevronRight size={14} style={{ color: "var(--color-text-light-muted)" }} />
              <Link href="/porady" style={{ color: "var(--color-text-light-muted)" }}>
                Porady prawne
              </Link>
              <ChevronRight size={14} style={{ color: "var(--color-text-light-muted)" }} />
              <span style={{ color: "var(--color-text-light-secondary)" }}>
                Mandat za przekroczenie prędkości
              </span>
            </nav>

            <div className="max-w-3xl">
              <div className="flex flex-wrap items-center gap-4 mb-6">
                <span
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold"
                  style={{
                    background: "rgba(174,138,56,0.12)",
                    color: "var(--color-brand-gold)",
                  }}
                >
                  <Tag size={12} />
                  Prawo drogowe
                </span>
                <span className="flex items-center gap-1.5 text-sm" style={{ color: "var(--color-text-light-muted)" }}>
                  <Clock size={14} />
                  6 min czytania
                </span>
                <span className="flex items-center gap-1.5 text-sm" style={{ color: "var(--color-text-light-muted)" }}>
                  <Calendar size={14} />
                  Kwiecień 2026
                </span>
              </div>

              <h1
                className="text-4xl md:text-5xl lg:text-6xl font-bold font-display leading-[1.1] mb-6"
                style={{ color: "var(--color-text-light)" }}
              >
                Mandat za prędkość — przyjąć czy odmówić? Kiedy tak, a kiedy nie
              </h1>

              <p
                className="text-lg md:text-xl leading-relaxed max-w-2xl"
                style={{ color: "var(--color-text-light-secondary)" }}
              >
                Decyzję podejmujesz na miejscu. Po przyjęciu mandatu — co do zasady brak odwołania.
                Po odmowie — sprawa trafia do sądu, gdzie możesz się bronić. Poznaj obowiązujące
                prawo i podejmij świadomą decyzję.
              </p>
            </div>
          </div>
        </header>

        {/* ── CONTENT ──────────────────────────────────────────── */}
        <article className="mx-auto max-w-3xl px-6 py-16">
          <FilmPoradnika film={filmyPoradnikow["mandat-za-przekroczenie-predkosci"]} className="mt-0 mb-12" />
          <div className="prose prose-lg max-w-none text-[var(--color-text-primary)]">

            <p className="text-lg leading-relaxed mb-10">
              Policjant zatrzymuje Cię, pokazuje wynik pomiaru, wypełnia druk i pyta:{" "}
              <em>„Przyjmuje pan mandat?”</em>. To moment, w którym wielu kierowców podpisuje
              automatycznie, chcąc jak najszybciej skończyć sytuację. To błąd — zwłaszcza przy
              wysokim mandacie lub zagrożeniu utraty prawa jazdy. Zanim podpiszesz, wiedz co
              wybierasz.
            </p>

            <h2 id="dwie-sciezki" className="text-2xl md:text-3xl font-bold mt-14 mb-5 font-display">
              Dwie ścieżki — dwie różne konsekwencje
            </h2>
            <div className="grid md:grid-cols-2 gap-6 mb-10">
              <div className="rounded-[var(--radius-card)] border border-[var(--color-border-subtle)] p-6">
                <p className="text-xs uppercase tracking-wide text-[var(--color-text-muted)] mb-2">
                  Opcja A
                </p>
                <h3 className="text-xl font-bold mb-3">Przyjmujesz mandat</h3>
                <ul className="space-y-2 text-sm text-[var(--color-text-secondary)]">
                  <li>✓ Sprawa kończy się od razu</li>
                  <li>✓ Brak kosztów sądowych</li>
                  <li>✗ Brak zwykłego odwołania (uchylenie tylko w wyjątkowych przypadkach)</li>
                  <li>✗ Punkty karne z dniem uprawomocnienia się mandatu</li>
                  <li>✗ Grzywna płatna w terminie wskazanym w mandacie (przy mandacie kredytowanym — 7 dni)</li>
                </ul>
              </div>
              <div className="rounded-[var(--radius-card)] border border-[var(--color-brand-primary)] p-6">
                <p className="text-xs uppercase tracking-wide text-[var(--color-brand-primary)] mb-2">
                  Opcja B
                </p>
                <h3 className="text-xl font-bold mb-3">Odmawiasz przyjęcia</h3>
                <ul className="space-y-2 text-sm text-[var(--color-text-secondary)]">
                  <li>✓ Możliwość obrony przed sądem</li>
                  <li>✓ W wypadkach zasługujących na szczególne uwzględnienie sąd może złagodzić karę lub odstąpić od jej wymierzenia</li>
                  <li>✓ Punkty karne tylko po prawomocnym wyroku</li>
                  <li>✓ Możliwość zakwestionowania pomiaru</li>
                  <li>✗ Ryzyko wyższej kary oraz opłaty i wydatków postępowania przy skazaniu</li>
                </ul>
              </div>
            </div>

            <h2 id="taryfikator" className="text-2xl md:text-3xl font-bold mt-14 mb-5 font-display">
              Mandat i punkty karne — co wynika z przepisów
            </h2>
            <p className="mb-4">
              Konkretne stawki grzywien w mandacie karnym za poszczególne wykroczenia określa
              załącznik do rozporządzenia w sprawie wysokości grzywien nakładanych w drodze
              mandatów karnych za wybrane rodzaje wykroczeń — sprawdź jego aktualne brzmienie
              przed podjęciem decyzji. Z ustaw wynikają natomiast następujące zasady.
            </p>
            <ul className="space-y-3 mb-6">
              <li className="flex gap-3">
                <CheckCircle2 size={20} className="text-[var(--color-brand-primary)] shrink-0 mt-1" />
                <div>
                  <strong>Przekroczenie prędkości.</strong> Za niestosowanie się do ograniczenia
                  prędkości grozi grzywna (art. 92a § 1 Kodeksu wykroczeń, dalej KW). Gdy
                  kierujący pojazdem mechanicznym przekroczył ograniczenie o ponad 30 km/h,
                  grzywna nie może być niższa niż 800 zł (art. 92a § 2 KW).
                </div>
              </li>
              <li className="flex gap-3">
                <CheckCircle2 size={20} className="text-[var(--color-brand-primary)] shrink-0 mt-1" />
                <div>
                  <strong>Widełki grzywny.</strong> Grzywnę wymierza się co do zasady w wysokości
                  od 20 do 5000 zł (art. 24 § 1 KW), a za wykroczenie z art. 92a § 2 KW — do
                  30 000 zł (art. 24 § 1a KW). Przy wymierzaniu grzywny bierze się pod uwagę m.in.
                  dochody sprawcy, jego warunki osobiste i rodzinne, stosunki majątkowe
                  i możliwości zarobkowe (art. 24 § 3 KW).
                </div>
              </li>
              <li className="flex gap-3">
                <CheckCircle2 size={20} className="text-[var(--color-brand-primary)] shrink-0 mt-1" />
                <div>
                  <strong>Limit w mandacie.</strong> W postępowaniu mandatowym za wykroczenia
                  z rozdziału XI KW można nałożyć grzywnę do 5000 zł, a w razie zbiegu wykroczeń
                  (art. 9 § 1 KW) — do 6000 zł (art. 96 § 1ad Kodeksu postępowania w sprawach
                  o wykroczenia, dalej KPW). Mandatem karnym nie nakłada się grzywny za
                  wykroczenia, za które należałoby orzec środek karny (art. 96 § 2 KPW).
                </div>
              </li>
              <li className="flex gap-3">
                <CheckCircle2 size={20} className="text-[var(--color-brand-primary)] shrink-0 mt-1" />
                <div>
                  <strong>Powtórne wykroczenie.</strong> Kierującemu pojazdem mechanicznym
                  ukaranemu za wykroczenie z art. 92a § 2 KW, który w ciągu 2 lat od ostatniego
                  prawomocnego ukarania popełnia to samo wykroczenie, wymierza się grzywnę nie
                  niższą niż dwukrotność dolnej granicy ustawowego zagrożenia, czyli co najmniej
                  1600 zł (art. 38 § 2 KW).
                </div>
              </li>
              <li className="flex gap-3">
                <CheckCircle2 size={20} className="text-[var(--color-brand-primary)] shrink-0 mt-1" />
                <div>
                  <strong>Zatrzymanie prawa jazdy.</strong> Kierującemu, który przekroczył
                  dozwoloną prędkość o więcej niż 50 km/h na obszarze zabudowanym, policjant
                  zatrzymuje prawo jazdy za pokwitowaniem (art. 135 ust. 1 pkt 2 lit. a Prawa
                  o ruchu drogowym), a starosta wydaje decyzję o zatrzymaniu prawa jazdy na
                  3 miesiące (art. 102 ust. 1 pkt 4 i ust. 1c ustawy o kierujących pojazdami).
                  Przepisów tych nie stosuje się, jeżeli kierujący działał w celu uchylenia
                  bezpośredniego niebezpieczeństwa grożącego dobru chronionemu prawem, którego nie
                  można było uniknąć inaczej, a poświęcone dobro przedstawiało wartość niższą od
                  dobra ratowanego (art. 135 ust. 3 Prawa o ruchu drogowym; art. 102 ust. 1aa
                  ustawy o kierujących pojazdach).
                </div>
              </li>
              <li className="flex gap-3">
                <CheckCircle2 size={20} className="text-[var(--color-brand-primary)] shrink-0 mt-1" />
                <div>
                  <strong>Punkty karne.</strong> Naruszeniu odpowiada liczba punktów w skali od
                  1 do 15 (art. 98 ust. 2 ustawy o kierujących pojazdach); punkty otrzymuje się
                  z dniem uprawomocnienia się mandatu karnego albo wyroku (ust. 1), a przy
                  jednoczesnym popełnieniu kilku naruszeń sumuje się je, jednak nie więcej niż 15
                  (ust. 3). Liczbę punktów przypisaną do konkretnego naruszenia sprawdź
                  w aktualnym wykazie naruszeń (załącznik nr 1 do rozporządzenia w sprawie
                  ewidencji kierujących pojazdami naruszających przepisy ruchu drogowego).
                </div>
              </li>
              <li className="flex gap-3">
                <CheckCircle2 size={20} className="text-[var(--color-brand-primary)] shrink-0 mt-1" />
                <div>
                  <strong>Limity punktów.</strong> Po przekroczeniu liczby 24 punktów kierowca ma
                  obowiązek poddać się badaniu psychologicznemu i ukończyć kurs reedukacyjny
                  (art. 98a ust. 2 pkt 1 i ust. 3 pkt 1 ustawy o kierujących pojazdami); ponowne
                  przekroczenie tego limitu w ciągu 5 lat od doręczenia informacji o obowiązku
                  kursu skutkuje cofnięciem uprawnień do kierowania (art. 103 ust. 1 pkt 2).
                  W okresie 1 roku od pierwszego wydania prawa jazdy policjant zatrzymuje prawo
                  jazdy po przekroczeniu liczby 20 punktów (art. 135 ust. 1 pkt 1 lit. d Prawa
                  o ruchu drogowym).
                </div>
              </li>
            </ul>

            <h2 id="kiedy-odmowic" className="text-2xl md:text-3xl font-bold mt-14 mb-5 font-display">
              Kiedy warto odmówić mandatu
            </h2>
            <ul className="space-y-3 mb-6">
              <li className="flex gap-3">
                <CheckCircle2 size={20} className="text-[var(--color-brand-primary)] shrink-0 mt-1" />
                <div>
                  <strong>Gdy zbliżasz się do limitu punktów karnych</strong> — punkty otrzymuje
                  się z dniem uprawomocnienia się mandatu albo wyroku (art. 98 ust. 1 ustawy
                  o kierujących pojazdach), więc odmowa przyjęcia mandatu odsuwa wpis punktów do
                  czasu prawomocnego rozstrzygnięcia sprawy; po przekroczeniu 24 punktów kierowca
                  ma obowiązek poddać się badaniu psychologicznemu i ukończyć kurs reedukacyjny
                  (art. 98a ustawy o kierujących pojazdach).
                </div>
              </li>
              <li className="flex gap-3">
                <CheckCircle2 size={20} className="text-[var(--color-brand-primary)] shrink-0 mt-1" />
                <div>
                  <strong>Gdy grozi wysoka grzywna</strong> — np. przy przekroczeniu ograniczenia
                  prędkości o ponad 30 km/h grzywna nie może być niższa niż 800 zł (art. 92a § 2
                  KW). Wysokość grzywny ustala sąd w granicach ustawowego zagrożenia, biorąc pod
                  uwagę m.in. dochody sprawcy, jego warunki osobiste i rodzinne oraz możliwości
                  zarobkowe (art. 24 § 3 KW); w wypadkach zasługujących na szczególne uwzględnienie
                  możliwe jest nadzwyczajne złagodzenie kary (art. 39 § 1 KW).
                </div>
              </li>
              <li className="flex gap-3">
                <CheckCircle2 size={20} className="text-[var(--color-brand-primary)] shrink-0 mt-1" />
                <div>
                  <strong>Gdy pomiar jest wątpliwy</strong> — np. wątpliwości co do sprawności
                  urządzenia, duża odległość, pojazdy obok siebie, warunki zakłócające pomiar.
                </div>
              </li>
              <li className="flex gap-3">
                <CheckCircle2 size={20} className="text-[var(--color-brand-primary)] shrink-0 mt-1" />
                <div>
                  <strong>Gdy wykroczenie popełnił ktoś inny</strong> — właściciel lub posiadacz
                  pojazdu jest obowiązany wskazać, komu powierzył pojazd (art. 78 ust. 4 Prawa
                  o ruchu drogowym).
                </div>
              </li>
              <li className="flex gap-3">
                <CheckCircle2 size={20} className="text-[var(--color-brand-primary)] shrink-0 mt-1" />
                <div>
                  <strong>Gdy była sytuacja wyższej konieczności</strong> — np. transport
                  osoby do szpitala, stan zagrożenia życia. Nie popełnia wykroczenia, kto działa
                  w celu uchylenia bezpośredniego niebezpieczeństwa grożącego dobru chronionemu
                  prawem, jeżeli niebezpieczeństwa nie można inaczej uniknąć, a dobro poświęcone
                  nie przedstawia wartości oczywiście większej niż dobro ratowane (art. 16 § 1 KW);
                  przesłanki te trzeba jednak wykazać.
                </div>
              </li>
            </ul>

            <div
              className="my-10 p-6 rounded-[var(--radius-card)] border-l-4 flex gap-4"
              style={{
                borderLeftColor: "var(--color-warning)",
                background: "var(--color-bg-card)",
              }}
            >
              <AlertTriangle size={24} className="text-[var(--color-warning)] shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold mb-2">Kiedy mandatu lepiej nie odmawiać</p>
                <p className="text-base leading-relaxed">
                  Odmowa mandatu ma sens, gdy masz argumenty obrony. Jeśli pomiar był
                  jednoznaczny, nie masz recydywy, grzywna jest niewielka i nie grozi Ci utrata
                  prawa jazdy — sąd może utrzymać zarzut i dodatkowo obciążyć Cię opłatą
                  (w razie wymierzenia grzywny co do zasady 10% jej kwoty, nie mniej niż 30 zł —
                  art. 3 ust. 1 w zw. z art. 21 pkt 2 ustawy o opłatach w sprawach karnych) oraz
                  zryczałtowanymi wydatkami postępowania (art. 118 Kodeksu postępowania
                  w sprawach o wykroczenia). W takiej sytuacji przyjęcie mandatu może być
                  rozsądniejszą decyzją.
                </p>
              </div>
            </div>

            <h2 id="mandat-z-poczty" className="text-2xl md:text-3xl font-bold mt-14 mb-5 font-display">
              Mandat z fotoradaru — pilnuj terminów
            </h2>
            <p className="mb-4">
              Jeżeli wykroczenie utrwalono urządzeniem rejestrującym, a sprawcy nie zastano
              na miejscu, można nałożyć grzywnę <strong>mandatem zaocznym</strong> (art. 98 § 1
              pkt 3 i § 4 Kodeksu postępowania w sprawach o wykroczenia). Masz 3 opcje:
            </p>
            <ol className="list-decimal ml-6 space-y-3 mb-6">
              <li>
                <strong>Przyjąć mandat</strong> — uiścić grzywnę w terminie 14 dni wskazanym
                w mandacie; mandat staje się prawomocny z chwilą uiszczenia grzywny w tym
                terminie (art. 98 § 5 tej ustawy).
              </li>
              <li>
                <strong>Odmówić przyjęcia</strong> — w razie odmowy albo nieuiszczenia grzywny
                w terminie organ występuje do sądu z wnioskiem o ukaranie (art. 99 tej ustawy).
              </li>
              <li>
                <strong>Wskazać, komu powierzono pojazd</strong> — jeśli wykroczenie popełnił
                ktoś inny; obowiązek ten wynika z art. 78 ust. 4 Prawa o ruchu drogowym.
                Wobec wskazanej osoby organ może wówczas podjąć dalsze czynności.
              </li>
            </ol>
            <p className="mb-6">
              <strong>Brak wskazania, komu powierzono pojazd, to wykroczenie samo w sobie</strong>{" "}
              (art. 96 § 3 KW) — w postępowaniu mandatowym można nałożyć grzywnę do 8000 zł
              (art. 96 § 1d KPW), a w sprawie rozpoznawanej przez sąd grzywna może wynieść do
              30 000 zł (art. 24 § 1a KW). Obowiązek nie dotyczy sytuacji, gdy pojazd został
              użyty wbrew woli i wiedzy właściciela lub posiadacza przez nieznaną osobę, czemu
              nie mógł on zapobiec (art. 78 ust. 4 Prawa o ruchu drogowym) — warto wtedy
              odpowiedzieć na wezwanie w wyznaczonym terminie i wyjaśnić tę okoliczność.
            </p>

            {/* CTA */}
            <div
              className="mt-12 rounded-[var(--radius-card)] text-[var(--color-text-light)] p-8 md:p-10"
              style={{ background: "var(--color-bg-hero)" }}
            >
              <h3
                className="text-2xl md:text-3xl font-bold mb-3 font-display"
                style={{ color: "var(--color-text-light)" }}
              >
                Odmowa mandatu — potrzebujesz gotowej obrony?
              </h3>
              <p className="text-base mb-6 max-w-xl" style={{ color: "var(--color-text-light-secondary)" }}>
                Kancelaria pomocy prawnej online (e-kancelaria.app) przygotuje komplet: analizę prawną pomiaru,
                argumentację obrony, gotowy wniosek/odpowiedź do sądu z orzecznictwem —
                w ~{MINUT_ANALIZY}. Od {NAJTANSZY_PAKIET_Z_PISMEM.price} zł netto.
              </p>
              <Link
                href="/zgloszenie?category=inne"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-[var(--radius-button)] bg-[var(--color-brand-primary)] text-white font-semibold hover:bg-[var(--color-brand-primary-hover)] transition-colors"
              >
                Rozpocznij — od {NAJTANSZY_PAKIET_Z_PISMEM.price} zł netto
                <ArrowRight size={16} />
              </Link>
            </div>

            <div className="mt-12 rounded-[var(--radius-card)] border border-[var(--color-border-subtle)] p-6">
              <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--color-brand-primary)] mb-3">
                Powiązane porady
              </p>
              <ul className="space-y-2">
                <li>
                  <Link href="/porady/kontrola-drogowa-prawa-kierowcy" className="flex items-center justify-between gap-3 text-sm hover:text-[var(--color-brand-primary)] transition-colors">
                    <span>Kontrola drogowa — Twoje prawa jako kierowcy</span>
                    <ArrowRight size={14} className="shrink-0 opacity-50" />
                  </Link>
                </li>
                <li>
                  <Link href="/porady/odszkodowanie-za-wypadek" className="flex items-center justify-between gap-3 text-sm hover:text-[var(--color-brand-primary)] transition-colors">
                    <span>Odszkodowanie za wypadek — ile i jak</span>
                    <ArrowRight size={14} className="shrink-0 opacity-50" />
                  </Link>
                </li>
              </ul>
            </div>

            <p className="mt-12 text-xs text-[var(--color-text-muted)]">
              Ostatnia aktualizacja: kwiecień 2026.
            </p>
          </div>
        </article>
        <SekcjaFaq pytania={faqSchema.mainEntity} />
      </main>
      <ZastrzezeniePrawne />
      <PrzepisyPoradnika slug="mandat-za-przekroczenie-predkosci" />
      <Footer />
    </>
  );
}
