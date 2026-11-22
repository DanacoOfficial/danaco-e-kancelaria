// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import type { Metadata } from "next";
import Link from "next/link";
import { DopisekNetto } from "@/components/ui/CenaNetto";
import {
  ArrowLeft,
  ArrowRight,
  Sparkles,
  Mic,
  FileSearch,
  MessageSquare,
  FileCheck,
  Shield,
  Lock,
  Scale,
  Target,
  TrendingUp,
  CheckCircle2,
  Clock,
  Gavel,
  BookOpen,
  BarChart3,
  Users,
  Brain,
  Crown,
  Star,
  Quote,
} from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import LexArenaWaitlistForm from "@/components/form/LexArenaWaitlistForm";
import ZamowProdukt from "@/components/produkty/ZamowProdukt";
import { breadcrumbSchema } from "@/lib/schema";
import { NAJTANSZY_PAKIET } from "@/data/plans";
import { JusticeIcon, StampIcon, ParagraphIcon } from "@/components/icons/LegalIcons";

export const metadata: Metadata = {
  title: "Przygotowanie do rozprawy — LexArena",
  description:
    "LexArena przeprowadza Cię przez próbną rozprawę: pytania sądu, słabe punkty, skrypt odpowiedzi. Zapisz się na listę wcześniejszego dostępu (−40%) albo kup od razu.",
  keywords: [
    "jak przygotować się do rozprawy sądowej",
    "przygotowanie do rozprawy sądowej",
    "co powiedzieć na rozprawie",
    "przygotowanie do przesłuchania w sądzie",
    "pytania sądu na rozprawie",
    "idę sam do sądu",
    "trening przed rozprawą",
    "lexarena",
  ],
  alternates: { canonical: "https://e-kancelaria.app/lexarena" },
  openGraph: {
    title: "Przygotowanie do rozprawy — LexArena",
    description:
      "Przećwicz własną rozprawę, zanim się odbędzie. LexArena zadaje pytania sądu, wskazuje słabe punkty, daje skrypt odpowiedzi. −40% dla zapisanych na listę wcześniejszego dostępu.",
    url: "https://e-kancelaria.app/lexarena",
    siteName: "e-kancelaria.app",
    locale: "pl_PL",
    type: "website",
    images: [
      {
        url: "https://e-kancelaria.app/og-image.png",
        width: 1200,
        height: 630,
        alt: "LexArena — przygotowanie do rozprawy sądowej",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Przygotowanie do rozprawy — LexArena",
    description:
      "Przećwicz rozprawę, poznaj pytania sądu i słabe punkty swojej sprawy.",
    images: ["https://e-kancelaria.app/og-image.png"],
  },
};

const breadcrumbs = breadcrumbSchema([
  { name: "Start", url: "/" },
  { name: "LexArena", url: "/lexarena" },
]);

/* ─── DANE ─────────────────────────────────────────────────────────── */

/** Jedno sformułowanie czasu raportu dla całej strony. */
const CZAS_RAPORTU = "do 4 godzin od sesji";

const howItWorks = [
  {
    step: "01",
    Icon: FileSearch,
    title: "Brief sprawy",
    time: "5 minut",
    desc: "Wgrywasz pozew, nakaz zapłaty, sprzeciw lub zestaw akt. System wyodrębnia strony, żądania, dowody, typ sprawy i ustala kontekst proceduralny.",
  },
  {
    step: "02",
    Icon: Brain,
    title: "Lektura akt przez sędziego w symulacji",
    time: "2-3 minuty",
    desc: "System wciela się w sędziego, analizuje akta pod kątem Twojej linii obrony lub żądania. Dostajesz listę pytań wstępnych — te, które padną z dużym prawdopodobieństwem.",
  },
  {
    step: "03",
    Icon: MessageSquare,
    title: "Sesja na żywo — przesłuchanie",
    time: "30-60 minut",
    desc: "15-30 rund pytań. Sędzia w symulacji pyta neutralnie. Pełnomocnik strony przeciwnej w symulacji atakuje Twoje argumenty. System w tle ocenia spójność, ton i powołane przepisy.",
  },
  {
    step: "04",
    Icon: FileCheck,
    title: "Raport końcowy PDF",
    time: CZAS_RAPORTU,
    desc: "Ocena szans (0-100, orientacyjna, oparta na przebiegu sesji), pięć najważniejszych ryzyk procesowych, rekomendacje przed rozprawą, skrypt sugerowanych odpowiedzi na 10 najbardziej prawdopodobnych pytań oraz kierunki orzecznicze do weryfikacji w Danaco LEX.",
  },
];

const pakiety = [
  {
    id: "solo",
    name: "LexArena Solo",
    kicker: "Tryb tekstowy, samodzielny",
    price: "799 zł",
    priceNote: "jednorazowo · wcześniejszy dostęp: 479 zł netto (−40%)",
    Icon: Target,
    color: "primary",
    highlight: false,
    features: [
      "1 sesja symulacji (30-45 min)",
      "Do 20 rund pytań sędziego i przeciwnika",
      "Raport PDF ze scoringiem szans",
      "Skrypt odpowiedzi na 10 pytań",
      "Nagranie sesji (tekst) — do ponownego przeglądu",
      "Dostęp 90 dni",
    ],
    bestFor:
      "Osoby idące samodzielnie do sądu w sprawach cywilnych, konsumenckich, pracy. Pierwsza rozprawa — chcesz wiedzieć czego się spodziewać.",
    cta: "Zapisz na listę — Solo",
  },
  {
    id: "live",
    name: "LexArena Live",
    kicker: "Tryb głosowy + nadzór prawnika",
    price: "1 499 zł",
    priceNote: "jednorazowo · wcześniejszy dostęp: 899 zł netto (−40%)",
    Icon: Mic,
    color: "gold",
    highlight: true,
    features: [
      "1 sesja live głosowa (60 min)",
      "Do 30 rund pytań sędziego i przeciwnika",
      "Nagranie sesji (tekst) — do ponownego przeglądu",
      "Raport PDF (jak Solo) + ocena tonu wypowiedzi",
      "Debrief z prawnikiem-supervisorem (30 min, wideo)",
      "Poprawiony skrypt odpowiedzi po debriefie",
      "Dostęp 180 dni",
      "Gwarantowana dostępność w 48h od rezerwacji",
    ],
    bestFor:
      "Sprawy wysokiej stawki: rozwód sporny, spór gospodarczy, prawo pracy z mobbingiem. Realistyczna próba generalna przed kluczową rozprawą.",
    cta: "Zapisz na listę — Live",
  },
  {
    id: "premium",
    name: "LexArena Premium",
    kicker: "Pełna obsługa procesowa",
    price: "2 499 zł",
    priceNote: "pakiet · wcześniejszy dostęp: 1 499 zł netto (−40%)",
    Icon: Crown,
    color: "premium",
    highlight: false,
    features: [
      "3 sesje symulacji (mix Solo / Live)",
      "Rewizja Twojego pisma procesowego (pozew / odpowiedź / apelacja)",
      "Indywidualna konsultacja z doradcą (90 min)",
      "Raport końcowy PDF do 4 godzin od sesji",
      "Dedykowana analiza sędziego z Legal Atlas",
      "Dostęp 365 dni",
    ],
    bestFor:
      "Kompleksowe prowadzenie sprawy: apelacja, kasacja, spory gospodarcze >100 tys. zł. Dla osób które chcą przejść przez sprawę z pełnym wsparciem.",
    cta: "Zapisz na listę — Premium",
  },
];

const dlaKogo = [
  {
    Icon: Users,
    title: "Osoby idące same do sądu",
    desc: "40% spraw cywilnych w Polsce prowadzonych jest bez pełnomocnika. LexArena to jedyny trener, który daje się przećwiczyć wcześniej — bez stawki 400 zł/h za konsultację.",
  },
  {
    Icon: FileCheck,
    title: "Klienci kancelarii przed przesłuchaniem",
    desc: "Twój prawnik nie ma czasu przećwiczyć z Tobą każdego scenariusza. LexArena ma. 60 minut symulacji = 60 minut, których mecenas nie musi poświęcać na „trening”.",
  },
  {
    Icon: Scale,
    title: "Kancelarie B2B",
    desc: "Kancelaria kupuje pakiet LexArena dla klienta, klient ćwiczy odpowiedzi, a raport PDF trafia do przygotowania sprawy. Większy wolumen sesji — oferta na zapytanie.",
  },
  {
    Icon: Gavel,
    title: "Działy prawne w firmach",
    desc: "Przygotowanie przed rozprawami gospodarczymi. Szkolenie in-house prawników z taktyki procesowej na realnych scenariuszach. Ceny indywidualne.",
  },
];

const technologia = [
  {
    Icon: Brain,
    title: "Danaco Core LexAI™",
    desc: "Silnik odgrywa sędziego i pełnomocnika strony przeciwnej, prowadzi kolejne rundy pytań na podstawie Twojego briefu i odpowiedzi, a po sesji ocenia jej przebieg.",
  },
  {
    Icon: BookOpen,
    title: "Danaco LEX",
    desc: "Raport wskazuje kierunki orzecznicze do weryfikacji w bazie Danaco LEX — orzeczenia Sądu Najwyższego, sądów apelacyjnych i okręgowych.",
  },
  {
    Icon: FileCheck,
    title: "Raport PDF i skrypt odpowiedzi",
    desc: "Po zakończeniu sesji powstaje raport: ocena szans, najważniejsze ryzyka procesowe, rekomendacje przed rozprawą i skrypt sugerowanych odpowiedzi.",
  },
];

const bezpieczenstwo = [
  {
    Icon: Lock,
    title: "Szyfrowanie danych",
    desc: "Połączenie szyfrowane TLS, a dane w usługach Cloudflare szyfrowane w spoczynku przez dostawcę.",
  },
  {
    Icon: Shield,
    title: "Aplikacja na serwerach w UE",
    desc: "Treść sesji trafia do zaufanego dostawcy przetwarzania w USA na podstawie standardowych klauzul umownych — zasady opisuje Polityka prywatności.",
  },
  {
    Icon: FileCheck,
    title: "Twoich spraw nie wykorzystujemy do własnych baz wiedzy",
    desc: "Dane przechowujemy tak długo, jak wymaga tego usługa i przepisy. Możesz zażądać usunięcia w dowolnym momencie.",
  },
  {
    Icon: Clock,
    title: "Automatyczne usunięcie",
    desc: "Transkrypcja sesji + raport: 90-365 dni (zależnie od pakietu). Metadane: do cofnięcia zgody.",
  },
];

const faq = [
  {
    q: "Czy wynik sesji LexArena ma moc prawną?",
    a: "Nie. LexArena to narzędzie przygotowawcze — trenażer. To jak symulator lotu przed prawdziwym lotem: realistyczna próba, ale decyzje podejmujesz sam.",
  },
  {
    q: "W jakich sprawach LexArena działa?",
    a: "Sprawy cywilne (spadki, odszkodowania, nieruchomości), gospodarcze, prawa pracy, konsumenckie, rodzinne oraz karne.",
  },
  {
    q: "Jak długo trwa pełne przygotowanie?",
    a: `Solo: 5 min brief + 2 min lektura + 30-45 min sesja, a raport ${CZAS_RAPORTU}. Live: podobnie, ale z 30-minutowym debriefem z supervisorem w ciągu 48h. Premium: 3 sesje rozłożone na 2-4 tygodnie.`,
  },
  {
    q: "Czy mogę powtórzyć sesję z tą samą sprawą?",
    a: "W pakiecie Premium — tak, 3 sesje w cenie. W Solo/Live jedna sesja, ale dostęp do nagrania i raportu masz 90-180 dni.",
  },
  {
    q: "Co z bezpieczeństwem moich danych?",
    a: "Połączenie jest szyfrowane, aplikacja działa na serwerach w UE, a treść sesji trafia do zaufanego dostawcy przetwarzania w USA na podstawie standardowych klauzul umownych — szczegóły w Polityce prywatności. Twoich spraw nie wykorzystujemy do budowy własnych baz wiedzy. Możesz zażądać usunięcia danych w każdej chwili.",
  },
  {
    q: "Jak działa rabat 40% dla osób z listy?",
    a: "Adres e-mail zapisany na liście wcześniejszego dostępu otrzymuje automatyczny rabat 40% na pierwszą sesję — bez kodu, bez kruczków. Rabat naliczany jest przy zakupie.",
  },
  {
    q: "Czy kancelarie mogą to kupić dla klientów?",
    a: "Tak — kancelaria może kupić pakiet LexArena dla klienta. Przy większej liczbie sesji przygotujemy ofertę na zapytanie: support@e-kancelaria.app z dopiskiem „LexArena B2B”.",
  },
  {
    q: "Jak to jest lepsze niż rozmowa z prawnikiem?",
    a: "Nie jest „lepsze” — jest uzupełnieniem. Prawnik daje Ci strategię. LexArena daje Ci 60 minut praktyki — coś, na co prawnicy rzadko mają czas (a jeśli mają, liczą ok. 400 zł/h). Trenujesz tyle, ile potrzebujesz, o każdej porze.",
  },
];

/* ─── HELPER ─────────────────────────────────────────────────────── */

// Kolory szesnastkowe, nie zmienne CSS: karta dopisuje do akcentu kanał alfa (`${accent}1A`), a „var(...)1A”
// było niepoprawną wartością i tło ikony znikało. Odcienie z kontrastem AA wobec białego tekstu i białej karty.
const colorToBg = (c: string) => {
  switch (c) {
    case "gold":
      return "#8C6F2D";
    case "premium":
      return "#7C3AED";
    default:
      return "#2D6B48";
  }
};

/* ─── PAGE ───────────────────────────────────────────────────────── */

export default function LexArenaPage() {
  const faqLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faq.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbs) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }}
      />
      <Navbar />

      <main id="main-content" className="bg-[var(--color-bg-page)]">
        {/* ── HERO ─────────────────────────────────────────────── */}
        <header
          className="relative overflow-hidden"
          style={{ background: "var(--color-bg-hero)" }}
        >
          <div
            className="absolute inset-0 opacity-[0.05] pointer-events-none"
            style={{
              backgroundImage:
                "repeating-linear-gradient(0deg, transparent, transparent 47px, rgba(255,255,255,0.5) 47px, rgba(255,255,255,0.5) 48px), repeating-linear-gradient(90deg, transparent, transparent 47px, rgba(255,255,255,0.5) 47px, rgba(255,255,255,0.5) 48px)",
            }}
          />
          <div
            className="absolute -top-24 left-1/3 w-[820px] h-[600px] rounded-full pointer-events-none"
            style={{
              background:
                "radial-gradient(ellipse at center, rgba(174,138,56,0.12) 0%, transparent 65%)",
            }}
          />
          <div
            className="absolute bottom-0 right-0 w-[400px] h-[400px] rounded-full pointer-events-none opacity-60"
            style={{
              background:
                "radial-gradient(circle, rgba(45,107,72,0.15) 0%, transparent 70%)",
            }}
          />

          <div className="relative mx-auto max-w-[var(--container-wide)] px-6 pt-28 pb-20">
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-sm mb-8 hover:underline"
              style={{ color: "var(--color-text-light-muted)" }}
            >
              <ArrowLeft size={14} />
              Strona główna
            </Link>

            <div className="max-w-4xl">
              <div className="flex items-center gap-3 mb-6 flex-wrap">
                <div className="w-10 h-px bg-[var(--color-brand-gold)]" />
                <span className="text-sm font-semibold uppercase tracking-[0.14em] text-[var(--color-brand-gold)]">
                  LexArena · Symulator Rozprawy
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/20 text-[11px] font-bold uppercase tracking-widest text-white">
                  <Star size={11} />
                  Premiera — pierwszy w Polsce
                </span>
              </div>

              <h1
                className="text-5xl md:text-6xl lg:text-7xl font-bold font-display leading-[1.04] mb-7"
                style={{ color: "var(--color-text-light)" }}
              >
                Przećwicz{" "}
                <span className="text-[var(--color-brand-gold)]">
                  rozprawę sądową
                </span>{" "}
                zanim się odbędzie.
              </h1>

              <p
                className="text-xl md:text-2xl leading-relaxed mb-8 max-w-3xl"
                style={{ color: "var(--color-text-light-secondary)" }}
              >
                System odgrywa sędziego i adwokata strony przeciwnej.
                Zadaje pytania, weryfikuje Twoje argumenty, atakuje słabe punkty.
                Po 30-60 minutach dostajesz raport z <strong>oceną szans</strong>,{" "}
                <strong>skryptem odpowiedzi</strong> i{" "}
                <strong>kierunkami orzeczniczymi do weryfikacji w Danaco LEX</strong>.
              </p>

              {/* Badge + cena */}
              <div
                className="inline-flex flex-col sm:flex-row items-start sm:items-center gap-3 sm:gap-4 p-5 rounded-2xl border mb-8"
                style={{
                  background: "rgba(174,138,56,0.08)",
                  borderColor: "rgba(174,138,56,0.3)",
                }}
              >
                <div
                  className="flex items-center gap-2 px-3 py-1 rounded-full"
                  style={{
                    background: "rgba(174,138,56,0.25)",
                    color: "var(--color-brand-gold)",
                  }}
                >
                  <Sparkles size={14} />
                  <span className="text-xs font-bold uppercase tracking-wider">Wcześniejszy dostęp</span>
                </div>
                <div className="text-white text-sm md:text-base">
                  <strong className="text-[var(--color-brand-gold)]">−40% rabatu</strong> na
                  pierwszą sesję dla każdego z listy oczekujących. Bez kodu, bez kruczków.
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-4">
                <a
                  href="#waitlist"
                  className="inline-flex items-center justify-center gap-2 px-8 py-4 rounded-[var(--radius-button)] bg-[var(--color-brand-gold-dark)] text-white font-bold text-base hover:opacity-90 transition-opacity"
                >
                  Zapisz się na listę
                  <ArrowRight size={18} />
                </a>
                <a
                  href="#jak-dziala"
                  className="inline-flex items-center justify-center gap-2 px-8 py-4 rounded-[var(--radius-button)] border border-white/30 text-white font-semibold text-base hover:bg-white/10 transition-colors"
                >
                  Zobacz jak działa
                </a>
              </div>

              {/* Most do analizy — dla osob z rozprawa na widoku, zanim
                  LexArena ruszy. */}
              <div className="mt-6 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-white/80">
                <span>Rozprawa już niedługo i potrzebujesz analizy sprawy?</span>
                <Link
                  href="/zgloszenie"
                  className="inline-flex items-center gap-1 font-semibold text-[var(--color-brand-gold)] hover:underline"
                >
                  Zamów analizę sprawy — od {NAJTANSZY_PAKIET.price} zł netto
                  <ArrowRight size={14} />
                </Link>
              </div>

              {/* Trust row */}
              <div className="flex flex-wrap gap-6 mt-10">
                {[
                  { Icon: JusticeIcon, text: "Sędzia + przeciwnik w symulacji" },
                  { Icon: ParagraphIcon, text: "Kierunki orzecznicze do weryfikacji w Danaco LEX" },
                  { Icon: StampIcon, text: "Raport PDF + ocena szans" },
                  { Icon: Lock, text: "Szyfrowane połączenie, aplikacja w UE" },
                ].map(({ Icon, text }) => (
                  <div
                    key={text}
                    className="flex items-center gap-2 text-sm"
                    style={{ color: "var(--color-text-light-muted)" }}
                  >
                    <Icon
                      size={16}
                      className="shrink-0"
                      style={{ color: "var(--color-brand-gold)" }}
                    />
                    {text}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </header>

        {/* ── PROBLEM STATEMENT ─────────────────────────────────── */}
        <section className="py-20 px-6">
          <div className="mx-auto max-w-[var(--container-wide)]">
            <div className="grid lg:grid-cols-2 gap-10 items-center">
              <div>
                <p
                  className="text-sm font-semibold tracking-widest uppercase mb-3"
                  style={{ color: "var(--color-error)" }}
                >
                  Problem
                </p>
                <h2
                  className="text-3xl md:text-4xl font-bold font-display mb-5"
                  style={{
                    fontFamily: "var(--font-display)",
                    color: "var(--color-text-primary)",
                  }}
                >
                  Na rozprawę wiele osób idzie bez przećwiczenia odpowiedzi.
                  <br />
                  <span style={{ color: "var(--color-error)" }}>
                    A pytanie zadane znienacka trudno wtedy spokojnie odeprzeć.
                  </span>
                </h2>
                <p
                  className="text-base leading-relaxed mb-4"
                  style={{ color: "var(--color-text-secondary)" }}
                >
                  Rozmowa z prawnikiem to strategia — ale nie praktyka. Nie
                  ćwiczysz, jak odpowiadać na pytanie zadane znienacka. Nie wiesz,
                  co powie adwokat strony przeciwnej. Nie widzisz reakcji sędziego.
                  A kiedy wchodzisz na salę, jest za późno.
                </p>
                <p
                  className="text-base leading-relaxed"
                  style={{ color: "var(--color-text-secondary)" }}
                >
                  Kancelarie prawne na świecie robią „moot court” — symulowane
                  rozprawy — od dziesięcioleci. W Polsce nigdy nie było dostępne
                  dla osób prywatnych. Do teraz.
                </p>
              </div>

              <div
                className="p-8 rounded-2xl border relative overflow-hidden"
                style={{
                  background: "var(--color-bg-surface)",
                  borderColor: "var(--color-border-subtle)",
                }}
              >
                <div
                  className="absolute top-0 right-0 w-32 h-32 rounded-full -mr-10 -mt-10"
                  style={{
                    background:
                      "radial-gradient(circle, rgba(174,138,56,0.1) 0%, transparent 70%)",
                  }}
                />
                <Quote
                  size={24}
                  className="mb-4"
                  style={{ color: "var(--color-brand-gold)" }}
                />
                <p
                  className="text-lg font-display italic mb-5 leading-relaxed"
                  style={{ color: "var(--color-text-primary)" }}
                >
                  „Nie przegraną sprawę wygrywa argument. Przegrywa ją
                  nieprzygotowany świadek, który się zaplątał w zeznaniu i stracił
                  wiarygodność sędziego w ciągu 30 sekund.”
                </p>
                <p
                  className="text-sm font-semibold"
                  style={{ color: "var(--color-text-muted)" }}
                >
                  — Praktyka sądowa, powtarzalna obserwacja
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ── JAK DZIAŁA ────────────────────────────────────────── */}
        <section
          id="jak-dziala"
          className="py-20 px-6 scroll-mt-20"
          style={{ background: "var(--color-bg-surface)" }}
        >
          <div className="mx-auto max-w-[var(--container-wide)]">
            <div className="text-center mb-14">
              <p
                className="text-sm font-semibold tracking-widest uppercase mb-3"
                style={{ color: "var(--color-brand-primary)" }}
              >
                Jak działa LexArena
              </p>
              <h2
                className="text-3xl md:text-4xl font-bold font-display mb-4"
                style={{
                  fontFamily: "var(--font-display)",
                  color: "var(--color-text-primary)",
                }}
              >
                Cztery kroki od pisma do symulacji
              </h2>
              <p
                className="text-base max-w-2xl mx-auto"
                style={{ color: "var(--color-text-secondary)" }}
              >
                Średnio 60 minut. Bez spotkań, bez kalendarza. O dowolnej porze dnia i nocy.
              </p>
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
              {howItWorks.map(({ step, Icon, title, time, desc }) => (
                <div
                  key={step}
                  className="relative p-6 rounded-2xl border"
                  style={{
                    background: "var(--color-bg-page)",
                    borderColor: "var(--color-border-subtle)",
                  }}
                >
                  <div
                    className="absolute -top-4 left-6 px-3 py-1 rounded-full text-xs font-bold"
                    style={{
                      background: "var(--color-brand-gold-dark)",
                      color: "var(--color-text-on-brand)",
                    }}
                  >
                    KROK {step}
                  </div>
                  <div
                    className="w-12 h-12 rounded-xl flex items-center justify-center mb-4 mt-2"
                    style={{ background: "rgba(45,107,72,0.1)" }}
                  >
                    <Icon
                      size={22}
                      style={{ color: "var(--color-brand-primary)" }}
                    />
                  </div>
                  <h3
                    className="text-lg font-bold mb-1"
                    style={{
                      fontFamily: "var(--font-display)",
                      color: "var(--color-text-primary)",
                    }}
                  >
                    {title}
                  </h3>
                  <p
                    className="text-xs font-semibold uppercase tracking-wider mb-3"
                    style={{ color: "var(--color-brand-gold-ink)" }}
                  >
                    {time}
                  </p>
                  <p
                    className="text-sm leading-relaxed"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    {desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── PAKIETY ────────────────────────────────────────────── */}
        <section className="py-20 px-6">
          <div className="mx-auto max-w-[var(--container-wide)]">
            <div className="text-center mb-14">
              <p
                className="text-sm font-semibold tracking-widest uppercase mb-3"
                style={{ color: "var(--color-brand-primary)" }}
              >
                Pełna oferta
              </p>
              <h2
                className="text-3xl md:text-4xl font-bold font-display mb-4"
                style={{
                  fontFamily: "var(--font-display)",
                  color: "var(--color-text-primary)",
                }}
              >
                Trzy pakiety — dopasowane do wagi sprawy
              </h2>
              <p
                className="text-base max-w-2xl mx-auto"
                style={{ color: "var(--color-text-secondary)" }}
              >
                Osoby z listy wcześniejszego dostępu dostają <strong>−40% rabatu</strong> na pierwszą
                sesję, niezależnie od wybranego pakietu.
              </p>
            </div>

            <div className="grid lg:grid-cols-3 gap-6">
              {pakiety.map((p) => {
                const accent = colorToBg(p.color);
                return (
                  <div
                    key={p.id}
                    className={`relative rounded-2xl p-8 flex flex-col ${
                      p.highlight
                        ? "shadow-xl scale-[1.02] border-2"
                        : "border"
                    }`}
                    style={{
                      background: "var(--color-bg-surface)",
                      borderColor: p.highlight
                        ? accent
                        : "var(--color-border-subtle)",
                    }}
                  >
                    {p.highlight && (
                      <div
                        className="absolute -top-3 left-1/2 -translate-x-1/2 px-4 py-1 rounded-full text-xs font-bold uppercase tracking-wider whitespace-nowrap"
                        style={{
                          background: accent,
                          color: "var(--color-text-on-brand)",
                        }}
                      >
                        Najczęściej wybierany
                      </div>
                    )}

                    <div
                      className="w-12 h-12 rounded-xl flex items-center justify-center mb-4"
                      style={{
                        background: `${accent}1A`,
                      }}
                    >
                      <p.Icon size={22} style={{ color: accent }} />
                    </div>

                    <p
                      className="text-xs font-semibold uppercase tracking-wider mb-1"
                      style={{ color: accent }}
                    >
                      {p.kicker}
                    </p>
                    <h3
                      className="text-2xl font-bold font-display mb-2"
                      style={{
                        fontFamily: "var(--font-display)",
                        color: "var(--color-text-primary)",
                      }}
                    >
                      {p.name}
                    </h3>

                    <div className="mb-5">
                      <div
                        className="text-4xl font-bold font-display mb-1"
                        style={{
                          fontFamily: "var(--font-display)",
                          color: "var(--color-text-primary)",
                        }}
                      >
                        {p.price}
                        <DopisekNetto />
                      </div>
                      <p
                        className="text-xs"
                        style={{ color: "var(--color-text-muted)" }}
                      >
                        {p.priceNote}
                      </p>
                    </div>

                    <ul className="space-y-2.5 mb-6 flex-1">
                      {p.features.map((f) => (
                        <li
                          key={f}
                          className="flex items-start gap-2 text-sm"
                          style={{ color: "var(--color-text-secondary)" }}
                        >
                          <CheckCircle2
                            size={15}
                            className="shrink-0 mt-0.5"
                            style={{ color: accent }}
                          />
                          {f}
                        </li>
                      ))}
                    </ul>

                    <div
                      className="p-3 rounded-lg mb-4 text-xs leading-relaxed"
                      style={{
                        background: "var(--color-bg-page)",
                        color: "var(--color-text-muted)",
                      }}
                    >
                      <strong
                        style={{ color: "var(--color-text-primary)" }}
                      >
                        Najlepszy dla:
                      </strong>{" "}
                      {p.bestFor}
                    </div>

                    <a
                      href="#waitlist"
                      className="block text-center px-5 py-3 rounded-[var(--radius-button)] font-semibold text-sm transition-opacity hover:opacity-90"
                      style={{
                        background: p.highlight ? accent : "transparent",
                        color: p.highlight ? "var(--color-text-on-brand)" : accent,
                        border: p.highlight ? "none" : `1px solid ${accent}`,
                      }}
                    >
                      {p.cta}
                    </a>
                    <div className="mt-3">
                      <ZamowProdukt produktId={`lexarena-${p.id}`} etykieta="Kup teraz" akcent={accent} kontur={p.highlight} />
                      <p className="mt-2 text-xs text-center" style={{ color: "var(--color-text-muted)" }}>
                        Rabat −40% przysługuje osobom z listy oczekujących
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            <p
              className="text-center text-sm mt-8"
              style={{ color: "var(--color-text-muted)" }}
            >
              Oferta B2B dla kancelarii (większa liczba sesji):{" "}
              <a
                href="mailto:support@e-kancelaria.app?subject=LexArena%20B2B"
                style={{ color: "var(--color-brand-primary)" }}
                className="underline hover:no-underline"
              >
                support@e-kancelaria.app
              </a>
            </p>
          </div>
        </section>

        {/* ── DLA KOGO ──────────────────────────────────────────── */}
        <section
          className="py-20 px-6"
          style={{ background: "var(--color-bg-surface)" }}
        >
          <div className="mx-auto max-w-[var(--container-wide)]">
            <div className="text-center mb-14">
              <p
                className="text-sm font-semibold tracking-widest uppercase mb-3"
                style={{ color: "var(--color-brand-primary)" }}
              >
                Dla kogo
              </p>
              <h2
                className="text-3xl md:text-4xl font-bold font-display"
                style={{
                  fontFamily: "var(--font-display)",
                  color: "var(--color-text-primary)",
                }}
              >
                Cztery grupy, jedno narzędzie
              </h2>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              {dlaKogo.map(({ Icon, title, desc }) => (
                <div
                  key={title}
                  className="p-8 rounded-2xl border"
                  style={{
                    background: "var(--color-bg-page)",
                    borderColor: "var(--color-border-subtle)",
                  }}
                >
                  <div
                    className="w-12 h-12 rounded-xl flex items-center justify-center mb-4"
                    style={{ background: "rgba(174,138,56,0.1)" }}
                  >
                    <Icon
                      size={22}
                      style={{ color: "var(--color-brand-gold)" }}
                    />
                  </div>
                  <h3
                    className="text-xl font-bold mb-2"
                    style={{
                      fontFamily: "var(--font-display)",
                      color: "var(--color-text-primary)",
                    }}
                  >
                    {title}
                  </h3>
                  <p
                    className="text-sm leading-relaxed"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    {desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── TECHNOLOGIA ───────────────────────────────────────── */}
        <section className="py-20 px-6">
          <div className="mx-auto max-w-[var(--container-wide)]">
            <div className="text-center mb-14">
              <p
                className="text-sm font-semibold tracking-widest uppercase mb-3"
                style={{ color: "var(--color-brand-primary)" }}
              >
                Pod maską
              </p>
              <h2
                className="text-3xl md:text-4xl font-bold font-display mb-4"
                style={{
                  fontFamily: "var(--font-display)",
                  color: "var(--color-text-primary)",
                }}
              >
                Jak zbudowana jest LexArena
              </h2>
              <p
                className="text-base max-w-2xl mx-auto"
                style={{ color: "var(--color-text-secondary)" }}
              >
                LexArena działa na platformie Danaco Core.
              </p>
            </div>

            <div className="grid md:grid-cols-3 gap-6">
              {technologia.map(({ Icon, title, desc }) => (
                <div
                  key={title}
                  className="p-6 rounded-2xl border text-center"
                  style={{
                    background: "var(--color-bg-surface)",
                    borderColor: "var(--color-border-subtle)",
                  }}
                >
                  <div
                    className="w-12 h-12 rounded-xl flex items-center justify-center mb-4 mx-auto"
                    style={{ background: "rgba(45,107,72,0.1)" }}
                  >
                    <Icon
                      size={22}
                      style={{ color: "var(--color-brand-primary)" }}
                    />
                  </div>
                  <h3
                    className="text-lg font-bold mb-2"
                    style={{
                      fontFamily: "var(--font-display)",
                      color: "var(--color-text-primary)",
                    }}
                  >
                    {title}
                  </h3>
                  <p
                    className="text-sm leading-relaxed"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    {desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── BEZPIECZEŃSTWO ──────────────────────────────────── */}
        <section className="py-20 px-6">
          <div className="mx-auto max-w-[var(--container-wide)]">
            <div className="text-center mb-14">
              <p
                className="text-sm font-semibold tracking-widest uppercase mb-3"
                style={{ color: "var(--color-brand-primary)" }}
              >
                Bezpieczeństwo
              </p>
              <h2
                className="text-3xl md:text-4xl font-bold font-display"
                style={{
                  fontFamily: "var(--font-display)",
                  color: "var(--color-text-primary)",
                }}
              >
                Twoje akta nigdzie nie trafią
              </h2>
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-5 max-w-5xl mx-auto">
              {bezpieczenstwo.map(({ Icon, title, desc }) => (
                <div
                  key={title}
                  className="p-5 rounded-xl border"
                  style={{
                    background: "var(--color-bg-surface)",
                    borderColor: "var(--color-border-subtle)",
                  }}
                >
                  <Icon
                    size={22}
                    className="mb-3"
                    style={{ color: "var(--color-brand-primary)" }}
                  />
                  <h3
                    className="text-base font-bold mb-2"
                    style={{
                      fontFamily: "var(--font-display)",
                      color: "var(--color-text-primary)",
                    }}
                  >
                    {title}
                  </h3>
                  <p
                    className="text-sm leading-relaxed"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    {desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── FAQ ─────────────────────────────────────────────── */}
        <section className="py-20 px-6">
          <div className="mx-auto max-w-3xl">
            <div className="text-center mb-10">
              <p
                className="text-sm font-semibold tracking-widest uppercase mb-3"
                style={{ color: "var(--color-brand-primary)" }}
              >
                FAQ
              </p>
              <h2
                className="text-3xl md:text-4xl font-bold font-display"
                style={{
                  fontFamily: "var(--font-display)",
                  color: "var(--color-text-primary)",
                }}
              >
                Pytania, które zawsze padają
              </h2>
            </div>

            <div className="space-y-3">
              {faq.map((f, i) => (
                <details
                  key={i}
                  className="group rounded-xl border overflow-hidden"
                  style={{
                    background: "var(--color-bg-surface)",
                    borderColor: "var(--color-border-subtle)",
                  }}
                >
                  <summary
                    className="px-5 py-4 cursor-pointer font-semibold flex items-center justify-between gap-4"
                    style={{ color: "var(--color-text-primary)" }}
                  >
                    <span>{f.q}</span>
                    <ArrowRight
                      size={16}
                      className="shrink-0 transition-transform group-open:rotate-90"
                      style={{ color: "var(--color-brand-gold)" }}
                    />
                  </summary>
                  <div
                    className="px-5 pb-5 text-sm leading-relaxed"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    {f.a}
                  </div>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* ── WAITLIST FORM ─────────────────────────────────── */}
        <section
          id="waitlist"
          className="py-20 px-6 scroll-mt-20"
          style={{
            background:
              "linear-gradient(135deg, var(--color-bg-hero) 0%, var(--color-brand-900) 100%)",
          }}
        >
          <div className="mx-auto max-w-3xl">
            <div className="text-center mb-10">
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border mb-5"
                style={{
                  background: "rgba(174,138,56,0.15)",
                  borderColor: "rgba(174,138,56,0.35)",
                }}
              >
                <Sparkles size={14} style={{ color: "var(--color-brand-gold)" }} />
                <span
                  className="text-xs font-bold uppercase tracking-widest"
                  style={{ color: "var(--color-brand-gold)" }}
                >
                  Lista wcześniejszego dostępu
                </span>
              </div>
              <h2
                className="text-3xl md:text-4xl font-bold font-display mb-3"
                style={{
                  fontFamily: "var(--font-display)",
                  color: "var(--color-text-light)",
                }}
              >
                Bądź w gronie pierwszych
              </h2>
              <p
                className="text-base max-w-2xl mx-auto"
                style={{ color: "var(--color-text-light-secondary)" }}
              >
                Zapisz się na listę, a otrzymasz automatyczny{" "}
                <strong className="text-[var(--color-brand-gold)]">rabat −40%</strong>{" "}
                na pierwszą sesję.
              </p>
            </div>

            <LexArenaWaitlistForm />
          </div>
        </section>

        {/* ── ROADMAP LINK ─────────────────────────────────── */}
        <section
          className="py-12 px-6"
          style={{ background: "var(--color-bg-page)" }}
        >
          <div className="mx-auto max-w-[var(--container-wide)] flex flex-col md:flex-row items-center justify-between gap-6">
            <div>
              <p
                className="text-xs font-semibold uppercase tracking-widest mb-1"
                style={{ color: "var(--color-brand-primary)" }}
              >
                Plan rozwoju
              </p>
              <p
                className="text-lg font-bold"
                style={{ color: "var(--color-text-primary)" }}
              >
                LexArena to jedna z czterech inicjatyw platformy.
              </p>
              <p
                className="text-sm mt-1"
                style={{ color: "var(--color-text-secondary)" }}
              >
                Zobacz też: Legal Atlas (dostępny), pomoc pro bono (rozpatrywana indywidualnie),
                Biblioteka Precedensów (dostępna).
              </p>
            </div>
            <div className="flex gap-3 flex-wrap justify-center">
              <Link
                href="/wkrotce"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-[var(--radius-button)] font-medium text-sm transition-colors"
                style={{
                  background: "var(--color-brand-primary)",
                  color: "var(--color-text-on-brand)",
                }}
              >
                <TrendingUp size={16} /> Zobacz plan rozwoju
              </Link>
              <Link
                href="/legal-atlas"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-[var(--radius-button)] border font-medium text-sm transition-colors"
                style={{
                  borderColor: "var(--color-border-default)",
                  color: "var(--color-text-primary)",
                }}
              >
                <BarChart3 size={16} /> Legal Atlas
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}
