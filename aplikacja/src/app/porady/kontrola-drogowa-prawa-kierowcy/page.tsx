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
  Car,
  ChevronRight,
} from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import PrzepisyPoradnika from "@/components/seo/PrzepisyPoradnika";
import { breadcrumbSchema } from "@/lib/schema";
import SekcjaFaq from "@/components/seo/SekcjaFaq";

/* ─── METADATA ──────────────────────────────────────────────────────────── */

export const metadata: Metadata = {
  title: "Kontrola drogowa",
  description:
    "Kontrola drogowa 2026 — co policjant musi, a co może? Jakie masz prawa, czy musisz dmuchać, kiedy możesz odmówić zeznań. Kompletny przewodnik kierowcy.",
  keywords: [
    "kontrola drogowa prawa",
    "prawa kierowcy kontrola",
    "co może policjant na kontroli",
    "kontrola drogowa alkomat",
    "odmowa badania alkomatem",
    "nagrywanie kontroli drogowej",
    "legitymowanie przez policję",
  ],
  alternates: {
    canonical: "https://e-kancelaria.app/porady/kontrola-drogowa-prawa-kierowcy",
  },
  openGraph: {
    title: "Kontrola drogowa — Twoje prawa jako kierowcy",
    description:
      "Co policjant może, a czego nie? Jakie masz prawa, czy musisz dmuchać, kiedy odmówić zeznań. Kompletny przewodnik.",
    url: "https://e-kancelaria.app/porady/kontrola-drogowa-prawa-kierowcy",
    siteName: "e-kancelaria.app",
    locale: "pl_PL",
    type: "article",
    images: [
      {
        url: "https://e-kancelaria.app/og-image.png",
        width: 1200,
        height: 630,
        alt: "Kontrola drogowa — prawa kierowcy",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Kontrola drogowa — Twoje prawa jako kierowcy",
    description: "Co policjant może, a czego nie. Kompletny przewodnik.",
    images: ["https://e-kancelaria.app/og-image.png"],
  },
};

/* ─── JSON-LD ───────────────────────────────────────────────────────────── */

const articleSchema = {
  "@context": "https://schema.org",
  "@type": "Article",
  headline: "Kontrola drogowa — Twoje prawa jako kierowcy",
  description:
    "Kontrola drogowa 2026 — co policjant musi, a co może? Jakie masz prawa, czy musisz dmuchać, kiedy możesz odmówić zeznań.",
  datePublished: "2026-04-22T00:00:00+02:00",
  dateModified: dataStrony("/porady/kontrola-drogowa-prawa-kierowcy"),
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
    "@id": "https://e-kancelaria.app/porady/kontrola-drogowa-prawa-kierowcy",
  },
  image: "https://e-kancelaria.app/og-image.png",
  articleSection: "Prawo drogowe",
  inLanguage: "pl",
};

const breadcrumbs = breadcrumbSchema([
  { name: "Start", url: "/" },
  { name: "Porady prawne", url: "/porady" },
  { name: "Kontrola drogowa — prawa kierowcy", url: "/porady/kontrola-drogowa-prawa-kierowcy" },
]);

const faqSchema = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: [
    {
      "@type": "Question",
      name: "Czy muszę podać swoje dane policjantowi?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Tak. Na żądanie funkcjonariusza Policji masz obowiązek okazać dokument tożsamości i podać dane osobowe (art. 65 Kodeksu wykroczeń). Odmowa to wykroczenie zagrożone karą grzywny. Kierowca dodatkowo ma obowiązek okazać prawo jazdy i dowód rejestracyjny (art. 38 ustawy Prawo o ruchu drogowym).",
      },
    },
    {
      "@type": "Question",
      name: "Czy muszę dmuchać w alkomat?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Tak, badanie trzeźwości jest obowiązkowe (art. 129i Prawa o ruchu drogowym). Odmowa może skutkować zatrzymaniem i badaniem krwi przez lekarza — a samo uchylenie się od badania jest przestępstwem z art. 178a § 1 KK. Masz jednak prawo zażądać badania drugim urządzeniem lub krwi, jeśli wynik alkomatu jest pozytywny.",
      },
    },
    {
      "@type": "Question",
      name: "Czy mogę nagrywać kontrolę drogową?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Tak. Policjanci pełnią funkcję publiczną, a ich działania w przestrzeni publicznej mogą być rejestrowane bez ich zgody. Wyrok NSA z 2019 r. potwierdził prawo obywatela do dokumentowania czynności funkcjonariuszy. Policjant nie może nakazać zatrzymania nagrywania ani usunięcia nagrania.",
      },
    },
    {
      "@type": "Question",
      name: "Czy muszę odpowiadać na pytania policjanta?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Nie — zgodnie z art. 183 § 1 Kodeksu postępowania karnego masz prawo odmówić odpowiedzi na pytania, jeżeli odpowiedź mogłaby narazić Ciebie lub osobę najbliższą na odpowiedzialność karną. Obowiązkowe jest tylko podanie danych osobowych. Nie musisz tłumaczyć dokąd jedziesz, skąd wracasz ani w jakim celu.",
      },
    },
    {
      "@type": "Question",
      name: "Czy policjant musi mi okazać legitymację?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Tak, na Twoje żądanie. Funkcjonariusz jest obowiązany okazać legitymację służbową, podać swój stopień, imię i nazwisko oraz przyczynę podjęcia czynności (art. 61 ustawy o Policji). Jeżeli odmawia — zapisz numer radiowozu i złóż skargę na zasadach przewidzianych w ustawie o Policji.",
      },
    },
  ],
};

/* ─── PAGE ──────────────────────────────────────────────────────────────── */

export default function KontrolaDrogowaPage() {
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
                Kontrola drogowa — prawa kierowcy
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
                Kontrola drogowa — Twoje prawa jako kierowcy
              </h1>

              <p
                className="text-lg md:text-xl leading-relaxed max-w-2xl"
                style={{ color: "var(--color-text-light-secondary)" }}
              >
                Co policjant może, a czego nie. Czy musisz dmuchać, odpowiadać na pytania,
                udostępniać telefon. Kompletny przewodnik po prawach i obowiązkach kierowcy
                zatrzymanego do kontroli.
              </p>
            </div>
          </div>
        </header>

        {/* ── CONTENT ──────────────────────────────────────────── */}
        <article className="mx-auto max-w-3xl px-6 py-16">
          <div className="prose prose-lg max-w-none text-[var(--color-text-primary)]">

            <p className="text-lg leading-relaxed mb-10">
              Kontrola drogowa to sytuacja, w której nawet doświadczony kierowca bywa
              zdezorientowany. Policjant pełni funkcję publiczną, ale nie ma nieograniczonej
              władzy — Kodeks postępowania karnego, Prawo o ruchu drogowym i ustawa o Policji
              jasno określają, co wolno jednemu i drugiemu. Warto znać te granice — zwłaszcza
              jeśli kontrola przeradza się w postępowanie mandatowe.
            </p>

            <h2 id="co-musi-policjant" className="text-2xl md:text-3xl font-bold mt-14 mb-5 font-display">
              Co policjant MUSI zrobić
            </h2>
            <ul className="space-y-3 mb-6">
              <li className="flex gap-3">
                <CheckCircle2 size={20} className="text-[var(--color-brand-primary)] shrink-0 mt-1" />
                <div>
                  <strong>Okazać legitymację służbową</strong> na Twoje żądanie (art. 61 ustawy
                  o Policji). Musi też podać stopień, imię i nazwisko.
                </div>
              </li>
              <li className="flex gap-3">
                <CheckCircle2 size={20} className="text-[var(--color-brand-primary)] shrink-0 mt-1" />
                <div>
                  <strong>Podać powód zatrzymania</strong> — np. kontrola dokumentów, kontrola
                  trzeźwości, podejrzenie wykroczenia.
                </div>
              </li>
              <li className="flex gap-3">
                <CheckCircle2 size={20} className="text-[var(--color-brand-primary)] shrink-0 mt-1" />
                <div>
                  <strong>Traktować Cię z szacunkiem</strong> — z poszanowaniem godności.
                  Przekroczenie uprawnień jest przestępstwem (art. 231 KK).
                </div>
              </li>
              <li className="flex gap-3">
                <CheckCircle2 size={20} className="text-[var(--color-brand-primary)] shrink-0 mt-1" />
                <div>
                  <strong>Pouczyć Cię o prawach</strong> jeśli przejdziecie do czynności
                  procesowych (przesłuchanie, wykroczenie, przestępstwo) — prawo do odmowy
                  zeznań, prawo do obrońcy.
                </div>
              </li>
            </ul>

            <h2 id="co-musisz" className="text-2xl md:text-3xl font-bold mt-14 mb-5 font-display">
              Co TY musisz zrobić
            </h2>
            <ul className="space-y-3 mb-6">
              <li className="flex gap-3">
                <CheckCircle2 size={20} className="text-[var(--color-brand-primary)] shrink-0 mt-1" />
                <div>
                  <strong>Zatrzymać pojazd</strong> po daniu znaku (lizak, światła, komenda
                  głosowa). Niezatrzymanie to wykroczenie z art. 92 § 2 KW lub przestępstwo.
                </div>
              </li>
              <li className="flex gap-3">
                <CheckCircle2 size={20} className="text-[var(--color-brand-primary)] shrink-0 mt-1" />
                <div>
                  <strong>Okazać dokumenty</strong> — prawo jazdy, dowód rejestracyjny, dowód
                  osobisty (art. 38 Prawa o ruchu drogowym).
                </div>
              </li>
              <li className="flex gap-3">
                <CheckCircle2 size={20} className="text-[var(--color-brand-primary)] shrink-0 mt-1" />
                <div>
                  <strong>Poddać się badaniu trzeźwości</strong> (art. 129i Prawa o ruchu
                  drogowym). Odmowa to przestępstwo z art. 178a § 1 KK.
                </div>
              </li>
              <li className="flex gap-3">
                <CheckCircle2 size={20} className="text-[var(--color-brand-primary)] shrink-0 mt-1" />
                <div>
                  <strong>Podać dane osobowe</strong> jeśli nie masz przy sobie dokumentu
                  (art. 65 Kodeksu wykroczeń).
                </div>
              </li>
            </ul>

            <h2 id="czego-nie-musisz" className="text-2xl md:text-3xl font-bold mt-14 mb-5 font-display">
              Czego NIE musisz robić
            </h2>
            <ul className="space-y-3 mb-6">
              <li className="flex gap-3">
                <AlertTriangle size={20} className="text-[var(--color-warning)] shrink-0 mt-1" />
                <div>
                  <strong>Odpowiadać na pytania „dokąd jedziesz, skąd wracasz”</strong>
                  {" "}— to pytania orientacyjne, nie obowiązkowe. Art. 183 KPK: masz prawo
                  odmówić odpowiedzi jeśli mogłaby Ci zaszkodzić.
                </div>
              </li>
              <li className="flex gap-3">
                <AlertTriangle size={20} className="text-[var(--color-warning)] shrink-0 mt-1" />
                <div>
                  <strong>Wyrażać zgody na przeszukanie pojazdu</strong> bez podstawy prawnej.
                  Przeszukanie wymaga postanowienia prokuratora lub sądu (art. 220 KPK),
                  chyba że zachodzi pilna konieczność (np. pościg, zatrzymanie).
                </div>
              </li>
              <li className="flex gap-3">
                <AlertTriangle size={20} className="text-[var(--color-warning)] shrink-0 mt-1" />
                <div>
                  <strong>Udostępniać telefonu ani PIN-u</strong>. Policjant nie ma prawa
                  przeglądać Twojego telefonu bez Twojej zgody lub postanowienia sądu.
                </div>
              </li>
              <li className="flex gap-3">
                <AlertTriangle size={20} className="text-[var(--color-warning)] shrink-0 mt-1" />
                <div>
                  <strong>Przyjmować mandatu</strong>. Masz prawo odmówić — sprawa wtedy
                  trafia do sądu, gdzie możesz kwestionować zarzut. Odmowa nie pogarsza
                  Twojej sytuacji prawnej.
                </div>
              </li>
              <li className="flex gap-3">
                <AlertTriangle size={20} className="text-[var(--color-warning)] shrink-0 mt-1" />
                <div>
                  <strong>Tłumaczyć, dlaczego doszło do przekroczenia prędkości</strong> — jakiekolwiek
                  Twoje wyjaśnienie może być użyte jako przyznanie się do winy. Możesz powiedzieć
                  „odmawiam składania wyjaśnień”.
                </div>
              </li>
            </ul>

            <div
              className="my-10 p-6 rounded-[var(--radius-card)] border-l-4 flex gap-4"
              style={{
                borderLeftColor: "var(--color-brand-primary)",
                background: "var(--color-bg-card)",
              }}
            >
              <CheckCircle2 size={24} className="text-[var(--color-brand-primary)] shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold mb-2">Twoje prawo: nagrywanie kontroli</p>
                <p className="text-base leading-relaxed">
                  Możesz nagrywać kontrolę drogową — video, audio. Policjanci w trakcie
                  czynności służbowych w przestrzeni publicznej nie mają prawa do prywatności
                  chronionego nagrywaniem. Wyrok NSA z 2019 r. (sygn. II OSK 3111/17) potwierdził
                  prawo obywatela do dokumentowania działań funkcjonariuszy. Policjant nie
                  może nakazać zatrzymania nagrywania ani usunięcia materiału.
                </p>
              </div>
            </div>

            <h2 id="kiedy-mandat" className="text-2xl md:text-3xl font-bold mt-14 mb-5 font-display">
              Jak zachować się po otrzymaniu mandatu
            </h2>
            <p className="mb-4">
              Policjant wystawia mandat — co dalej? Masz dwie opcje:
            </p>
            <ol className="list-decimal ml-6 space-y-3 mb-6">
              <li>
                <strong>Przyjąć mandat</strong> — sprawa kończy się od razu. Kwota i punkty
                karne nakłada się natychmiast. Nie można się potem odwołać (poza wyjątkowymi
                sytuacjami: wada formalna, niewłaściwa kwalifikacja).
              </li>
              <li>
                <strong>Odmówić przyjęcia</strong> — policjant kieruje wniosek o ukaranie do
                sądu. Sprawa trafia do sądu rejonowego. Tam możesz przedstawić dowody,
                zakwestionować wysokość kary albo samą zasadność zarzutu.{" "}
                <Link
                  href="/porady/mandat-za-przekroczenie-predkosci"
                  className="text-[var(--color-brand-primary)] underline hover:no-underline"
                >
                  Kiedy odmówić mandatu →
                </Link>
              </li>
            </ol>

            {/* CTA */}
            <div
              className="mt-12 rounded-[var(--radius-card)] text-[var(--color-text-light)] p-8 md:p-10"
              style={{ background: "var(--color-bg-hero)" }}
            >
              <h3
                className="text-2xl md:text-3xl font-bold mb-3 font-display"
                style={{ color: "var(--color-text-light)" }}
              >
                Sprawa w sądzie po kontroli drogowej?
              </h3>
              <p className="text-base mb-6 max-w-xl" style={{ color: "var(--color-text-light-secondary)" }}>
                Platforma e-kancelaria.app przygotuje kompletną analizę postępowania mandatowego
                i gotowy wniosek/odpowiedź do sądu — z argumentacją prawną i orzecznictwem.
                Od 399 zł, w ~15 minut.
              </p>
              <Link
                href="/zgloszenie?category=wykroczenie"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-[var(--radius-button)] bg-[var(--color-brand-primary)] text-white font-semibold hover:bg-[var(--color-brand-primary-hover)] transition-colors"
              >
                Rozpocznij — od 399 zł
                <ArrowRight size={16} />
              </Link>
            </div>

            <div className="mt-12 rounded-[var(--radius-card)] border border-[var(--color-border-subtle)] p-6">
              <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--color-brand-primary)] mb-3">
                Powiązane porady
              </p>
              <ul className="space-y-2">
                <li>
                  <Link href="/porady/mandat-za-przekroczenie-predkosci" className="flex items-center justify-between gap-3 text-sm hover:text-[var(--color-brand-primary)] transition-colors">
                    <span>Przyjmować mandat czy nie — kiedy warto odmówić</span>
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
              Ostatnia aktualizacja: kwiecień 2026. Artykuł ma charakter informacyjny i nie
              stanowi porady prawnej. e-kancelaria.app nie jest kancelarią adwokacką —
              jest platformą pomocy prawnej online.
            </p>
          </div>
        </article>
        <SekcjaFaq pytania={faqSchema.mainEntity} />
      </main>
      <PrzepisyPoradnika slug="kontrola-drogowa-prawa-kierowcy" />
      <Footer />
    </>
  );
}
