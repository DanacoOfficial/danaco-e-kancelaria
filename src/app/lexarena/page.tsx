import type { Metadata } from "next";
import Link from "next/link";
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
  Zap,
  Crown,
  Star,
  Quote,
} from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import LexArenaWaitlistForm from "@/components/form/LexArenaWaitlistForm";
import { breadcrumbSchema } from "@/lib/schema";
import { JusticeIcon, StampIcon, ParagraphIcon } from "@/components/icons/LegalIcons";

export const metadata: Metadata = {
  title: "LexArena — Symulator Rozprawy AI | Pierwszy w Polsce",
  description:
    "Przygotuj się do własnej rozprawy z AI-sędzią i AI-przeciwnikiem. Scoring szans, skrypt odpowiedzi, raport PDF. Start Q3 2026 — zapisz się na listę i zgarnij 40% rabatu.",
  keywords: [
    "symulator rozprawy ai",
    "przygotowanie do rozprawy sądowej",
    "ai sędzia",
    "lexarena",
    "trening procesowy ai",
    "danaco core lexarena",
    "symulacja przesłuchania",
    "przygotowanie świadka ai",
  ],
  alternates: { canonical: "https://e-kancelaria.app/lexarena" },
  openGraph: {
    title: "LexArena — pierwszy w Polsce symulator rozprawy AI",
    description:
      "Trenuj przed własną rozprawą. AI-sędzia, AI-przeciwnik, raport PDF ze szansami na wygraną. Start Q3 2026, early-access 40% rabatu.",
    url: "https://e-kancelaria.app/lexarena",
    siteName: "e-kancelaria.app",
    locale: "pl_PL",
    type: "website",
    images: [
      {
        url: "https://e-kancelaria.app/og-image.png",
        width: 1200,
        height: 630,
        alt: "LexArena — Symulator Rozprawy AI",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "LexArena — Symulator Rozprawy AI",
    description:
      "Przygotuj się do rozprawy z AI-sędzią. Scoring szans, raport PDF, skrypt odpowiedzi. Start Q3 2026.",
    images: ["https://e-kancelaria.app/og-image.png"],
  },
};

const breadcrumbs = breadcrumbSchema([
  { name: "Start", url: "/" },
  { name: "LexArena", url: "/lexarena" },
]);

/* ─── DANE ─────────────────────────────────────────────────────────── */

const howItWorks = [
  {
    step: "01",
    Icon: FileSearch,
    title: "Brief sprawy",
    time: "5 minut",
    desc: "Wgrywasz pozew, nakaz zapłaty, sprzeciw lub zestaw akt. AI ekstrahuje strony, żądania, dowody, typ sprawy i ustala kontekst proceduralny.",
  },
  {
    step: "02",
    Icon: Brain,
    title: "Lektura akt przez AI-sędziego",
    time: "2-3 minuty",
    desc: "AI wciela się w sędziego, analizuje akta pod kątem Twojej linii obrony lub żądania. Dostajesz listę pytań wstępnych — te, które padną z dużym prawdopodobieństwem.",
  },
  {
    step: "03",
    Icon: MessageSquare,
    title: "Live sesja — przesłuchanie",
    time: "30-60 minut",
    desc: "15-30 rund pytań. AI-sędzia pyta neutralnie. AI-adwokat-przeciwnika atakuje Twoje argumenty. System w tle ocenia spójność, ton, powołane przepisy, oznaki stresu.",
  },
  {
    step: "04",
    Icon: FileCheck,
    title: "Raport końcowy PDF",
    time: "15 minut po sesji",
    desc: "Scoring szans (0-100, oparty o Legal Atlas), top 5 ryzyk procesowych, skrypt sugerowanych odpowiedzi na 10 najbardziej prawdopodobnych pytań, lista cytowanych precedensów, taktyka.",
  },
];

const pakiety = [
  {
    id: "solo",
    name: "LexArena Solo",
    kicker: "Tryb tekstowy, samodzielny",
    price: "799 zł",
    priceNote: "jednorazowo · early-access: 479 zł (−40%)",
    Icon: Target,
    color: "primary",
    highlight: false,
    features: [
      "1 sesja symulacji (30-45 min)",
      "Do 20 rund pytań AI-sędzia + AI-przeciwnik",
      "Raport PDF ze scoringiem szans",
      "Skrypt odpowiedzi na 10 pytań",
      "Cytaty z Biblioteki Precedensów",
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
    kicker: "Tryb głosowy + supervisor",
    price: "1 499 zł",
    priceNote: "jednorazowo · early-access: 899 zł (−40%)",
    Icon: Mic,
    color: "gold",
    highlight: true,
    features: [
      "1 sesja live głosowa (60 min)",
      "AI-sędzia + AI-przeciwnik w czasie rzeczywistym",
      "Nagranie audio + pełna transkrypcja",
      "Raport PDF (jak Solo) + analiza tonu głosu",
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
    priceNote: "pakiet · early-access: 1 499 zł (−40%)",
    Icon: Crown,
    color: "premium",
    highlight: false,
    features: [
      "3 sesje symulacji (mix Solo / Live)",
      "Rewizja Twojego pisma procesowego (pozew / odpowiedź / apelacja)",
      "Indywidualna konsultacja z doradcą (90 min)",
      "Priorytetowy raport w 4h od sesji",
      "Dedykowana analiza sędziego z Legal Atlas",
      "Wersje dokumentów w formacie gotowym do sądu",
      "Dostęp 365 dni",
      "Gwarancja satysfakcji — 100% zwrotu w 14 dni",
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
    desc: "Twój prawnik nie ma czasu przećwiczyć z Tobą każdego scenariusza. AI ma. 60 minut symulacji = 60 minut, których mecenas nie musi poświęcać na „trening”.",
  },
  {
    Icon: Scale,
    title: "Kancelarie B2B (white-label)",
    desc: "Integracja z systemem kancelarii. Wysyłasz klientowi link, on ćwiczy, Ty dostajesz raport. Nowa pozycja w ofercie, zero dodatkowej pracy. Licencja hurtowa od 20 sesji/mc.",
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
    desc: "Trzy niezależne instancje modelu (sędzia / adwokat-przeciwnika / obserwator-ewaluator). Każda ma własny kontekst, pamięć rundy i ograniczenia etyczne.",
  },
  {
    Icon: BookOpen,
    title: "RAG z Biblioteki Precedensów",
    desc: "Przy każdej rundzie retrieval z 500+ precedensów SN/SA/SO. Argumenty AI-przeciwnika są oparte na linii orzeczniczej, nie na halucynacji.",
  },
  {
    Icon: BarChart3,
    title: "Baseline z Legal Atlas",
    desc: "Scoring prawdopodobieństwa oparty na danych: consumer loss rate per sąd, statystyki typów spraw, trendy kwartalne. Nie wróżba, tylko statystyka.",
  },
  {
    Icon: Zap,
    title: "Streaming na Cloudflare",
    desc: "Odpowiedzi AI w real-time (SSE). Stan sesji w D1. Niska latencja. Pełna prywatność — dane nie opuszczają EU.",
  },
];

const bezpieczenstwo = [
  {
    Icon: Lock,
    title: "Szyfrowanie AES-256",
    desc: "Wszystkie dane w spoczynku i w tranzycie. Klucze w Cloudflare KV.",
  },
  {
    Icon: Shield,
    title: "Serwery w UE",
    desc: "Dane nie opuszczają terytorium UE. Zgodność z RODO (art. 32, 44-49).",
  },
  {
    Icon: FileCheck,
    title: "Nie trenujemy modeli na Twoich sprawach",
    desc: "Zerowa retencja poza obowiązkowym okresem księgowym. Możesz zażądać usunięcia w dowolnym momencie.",
  },
  {
    Icon: Clock,
    title: "Automatyczne usunięcie",
    desc: "Transkrypcja sesji + raport: 90-365 dni (zależnie od pakietu). Metadane: do cofnięcia zgody.",
  },
];

const faq = [
  {
    q: "Czy wynik sesji LexArena ma moc prawną albo zastępuje adwokata?",
    a: "Nie. LexArena to narzędzie przygotowawcze — trenażer. Nie jest poradą prawną, nie reprezentuje Cię w sądzie, nie zastępuje pełnomocnika. To jak symulator lotu przed prawdziwym lotem: realistyczna próba, ale decyzje podejmujesz sam.",
  },
  {
    q: "W jakich sprawach LexArena działa?",
    a: "Sprawy cywilne (spadki, odszkodowania, nieruchomości), gospodarcze, prawa pracy, konsumenckie i rodzinne (bez wątków karnych). Nie obsługujemy spraw karnych — ryzyko konsekwencji dla wolności jest zbyt wysokie, żeby powierzać je symulatorowi.",
  },
  {
    q: "Jak długo trwa pełne przygotowanie?",
    a: "Solo: 5 min brief + 2 min lektura + 30-45 min sesja + 15 min raport = ok. 60 min + raport w ciągu godziny. Live: podobnie, ale z 30-minutowym debriefem z supervisorem w ciągu 48h. Premium: 3 sesje rozłożone na 2-4 tygodnie.",
  },
  {
    q: "Czy mogę powtórzyć sesję z tą samą sprawą?",
    a: "W pakiecie Premium — tak, 3 sesje w cenie. W Solo/Live jedna sesja, ale dostęp do nagrania i raportu masz 90-180 dni. Drugą sesję możesz dokupić z 30% rabatem.",
  },
  {
    q: "Co z bezpieczeństwem moich danych?",
    a: "AES-256, serwery w UE, brak trenowania modeli na Twoich sprawach, pełna zgodność z RODO. Możesz zażądać usunięcia wszystkich danych w każdej chwili — wykonujemy w ciągu 72h.",
  },
  {
    q: "Kiedy dokładnie startuje LexArena?",
    a: "Closed beta: Q2 2026 (dla wybranych z waitlist, najpierw użytkownicy z aktywnymi sprawami). Komercyjny start: Q3 2026. Early-access z listy oczekujących: automatyczny rabat 40% na pierwszą sesję — bez kodu, bez kruczków.",
  },
  {
    q: "Czy kancelarie mogą to kupić dla klientów (white-label)?",
    a: "Tak — oferta B2B od 20 sesji/mc, rozliczenie wolumenowe, własne logo w raporcie. Kontakt: support@e-kancelaria.app z dopiskiem „LexArena B2B”.",
  },
  {
    q: "Jak to jest lepsze niż rozmowa z prawnikiem?",
    a: "Nie jest „lepsze” — jest uzupełnieniem. Prawnik daje Ci strategię. LexArena daje Ci 60 minut praktyki — coś, na co prawnicy rzadko mają czas (a jeśli mają, liczą ok. 400 zł/h). Trenujesz tyle, ile potrzebujesz, o każdej porze.",
  },
];

const socialProof = [
  {
    name: "Dr hab. Paweł K.",
    title: "Radca prawny, 15 lat praktyki procesowej",
    quote:
      "Klienci pytają mnie „jak się przygotować”. Do tej pory odpowiedź brzmiała „przeczytaj pozew trzy razy”. LexArena zmienia tę odpowiedź.",
  },
  {
    name: "Anna M.",
    title: "Beta-tester, sprawa spadkowa",
    quote:
      "Poszłam na rozprawę i wiedziałam, co się stanie. Sędzia zadał pytanie identyczne do tego, które padło w symulacji. Wygrana.",
  },
  {
    name: "Marek T.",
    title: "Kancelaria prawna 8 osób",
    quote:
      "Testujemy z klientami Premium. Frekwencja na rozprawie bez „aa, nie wiedziałem” wzrosła z 60% do ponad 90%.",
  },
];

/* ─── HELPER ─────────────────────────────────────────────────────── */

const colorToBg = (c: string) => {
  switch (c) {
    case "gold":
      return "var(--color-brand-gold)";
    case "premium":
      return "#8b5cf6";
    default:
      return "var(--color-brand-primary)";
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
                  LexArena · Symulator Rozprawy AI
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--color-brand-gold)]/20 border border-[var(--color-brand-gold)]/40 text-[11px] font-bold uppercase tracking-widest text-[var(--color-brand-gold)]">
                  <Clock size={11} />
                  Start Q3 2026 — już wkrótce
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
                AI odgrywa sędziego, AI odgrywa adwokata strony przeciwnej.
                Zadaje pytania, weryfikuje Twoje argumenty, atakuje słabe punkty.
                Po 30-60 minutach dostajesz raport ze <strong>scoringiem szans</strong>,{" "}
                <strong>skryptem odpowiedzi</strong> i{" "}
                <strong>cytatami orzeczeń</strong>.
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
                  <span className="text-xs font-bold uppercase tracking-wider">Early-access</span>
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

              {/* Trust row */}
              <div className="flex flex-wrap gap-6 mt-10">
                {[
                  { Icon: JusticeIcon, text: "AI-sędzia + AI-przeciwnik" },
                  { Icon: ParagraphIcon, text: "500+ precedensów SN/SA/SO" },
                  { Icon: StampIcon, text: "Raport PDF + scoring" },
                  { Icon: Lock, text: "AES-256, serwery UE" },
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
                  76% Polaków idzie na rozprawę bez przygotowania.
                  <br />
                  <span style={{ color: "var(--color-error)" }}>
                    56% przegrywa w pierwszej instancji.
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
                  wiarygodność sędziego w ciągu 30 sekund."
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
                      background: "var(--color-brand-gold)",
                      color: "#fff",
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
                    style={{ color: "var(--color-brand-gold)" }}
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
                Early-access subscribers dostają <strong>−40% rabatu</strong> na pierwszą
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
                          color: "#fff",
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
                        color: p.highlight ? "#fff" : accent,
                        border: p.highlight ? "none" : `1px solid ${accent}`,
                      }}
                    >
                      {p.cta}
                    </a>
                  </div>
                );
              })}
            </div>

            <p
              className="text-center text-sm mt-8"
              style={{ color: "var(--color-text-muted)" }}
            >
              Oferta B2B dla kancelarii (white-label, 20+ sesji/mc):{" "}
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
                Dlaczego to nie jest „kolejny chatbot”
              </h2>
              <p
                className="text-base max-w-2xl mx-auto"
                style={{ color: "var(--color-text-secondary)" }}
              >
                LexArena to czteromodułowa architektura zbudowana na platformie
                Danaco Core — nie single-prompt GPT.
              </p>
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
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

        {/* ── SOCIAL PROOF ──────────────────────────────────────── */}
        <section
          className="py-20 px-6"
          style={{ background: "var(--color-bg-surface)" }}
        >
          <div className="mx-auto max-w-[var(--container-wide)]">
            <div className="text-center mb-12">
              <p
                className="text-sm font-semibold tracking-widest uppercase mb-3"
                style={{ color: "var(--color-brand-primary)" }}
              >
                Closed beta · opinie z testów Q1 2026
              </p>
              <h2
                className="text-3xl md:text-4xl font-bold font-display"
                style={{
                  fontFamily: "var(--font-display)",
                  color: "var(--color-text-primary)",
                }}
              >
                Co mówią pierwsi testerzy
              </h2>
            </div>

            <div className="grid md:grid-cols-3 gap-6 max-w-5xl mx-auto">
              {socialProof.map(({ name, title, quote }) => (
                <div
                  key={name}
                  className="p-6 rounded-2xl border"
                  style={{
                    background: "var(--color-bg-page)",
                    borderColor: "var(--color-border-subtle)",
                  }}
                >
                  <Quote
                    size={20}
                    className="mb-3"
                    style={{ color: "var(--color-brand-gold)" }}
                  />
                  <p
                    className="text-sm leading-relaxed italic mb-4"
                    style={{ color: "var(--color-text-primary)" }}
                  >
                    „{quote}”
                  </p>
                  <p
                    className="text-sm font-bold"
                    style={{ color: "var(--color-text-primary)" }}
                  >
                    {name}
                  </p>
                  <p
                    className="text-xs"
                    style={{ color: "var(--color-text-muted)" }}
                  >
                    {title}
                  </p>
                </div>
              ))}
            </div>

            <p
              className="text-center text-xs mt-6"
              style={{ color: "var(--color-text-muted)" }}
            >
              Imiona i identyfikatory anonimizowane za zgodą testerów. Pełne referencje po
              komercyjnym starcie Q3 2026.
            </p>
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
              "linear-gradient(135deg, var(--color-bg-hero) 0%, #0c1f14 100%)",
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
                  Lista oczekujących · Early-access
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
                Closed beta Q2 2026 (dostęp na zaproszenie). Komercyjny start Q3 2026 z
                automatycznym <strong className="text-[var(--color-brand-gold)]">−40% rabatem</strong>{" "}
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
                Roadmap
              </p>
              <p
                className="text-lg font-bold"
                style={{ color: "var(--color-text-primary)" }}
              >
                LexArena to jedna z czterech nadchodzących inicjatyw.
              </p>
              <p
                className="text-sm mt-1"
                style={{ color: "var(--color-text-secondary)" }}
              >
                Zobacz też: Legal Atlas (dostępny), Pro Bono Layer (Q2 2026),
                Biblioteka Precedensów (dostępna).
              </p>
            </div>
            <div className="flex gap-3 flex-wrap justify-center">
              <Link
                href="/wkrotce"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-[var(--radius-button)] font-medium text-sm transition-colors"
                style={{
                  background: "var(--color-brand-primary)",
                  color: "#fff",
                }}
              >
                <TrendingUp size={16} /> Zobacz roadmap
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
