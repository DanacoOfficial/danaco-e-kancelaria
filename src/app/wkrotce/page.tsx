import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Map, Heart, Library, Sparkles, ExternalLink, Gavel } from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { breadcrumbSchema } from "@/lib/schema";

export const metadata: Metadata = {
  title: "Już wkrótce",
  description:
    "Cztery inicjatywy, które zmienią pomoc prawną w Polsce: LexArena (symulator rozprawy AI), Legal Atlas (mapa ryzyk), Pro Bono Layer (darmowa pomoc), Biblioteka Precedensów.",
  alternates: { canonical: "https://e-kancelaria.app/wkrotce" },
  openGraph: {
    images: [{ url: "https://e-kancelaria.app/og-image.png", width: 1200, height: 630 }],
    title: "Już wkrótce — roadmap e-kancelaria.app",
    description:
      "LexArena, Legal Atlas, Pro Bono Layer, Biblioteka Precedensów — cztery inicjatywy, które zmienią pomoc prawną w Polsce.",
    url: "https://e-kancelaria.app/wkrotce",
    siteName: "e-kancelaria.app",
    locale: "pl_PL",
    type: "website",
  },
};

const breadcrumbs = breadcrumbSchema([
  { name: "Start", url: "/" },
  { name: "Już wkrótce", url: "/wkrotce" },
]);

type Initiative = {
  id: string;
  icon: typeof Map;
  kicker: string;
  name: string;
  tagline: string;
  description: string;
  bullets: string[];
  why: string;
  detailUrl?: string;       // jeśli jest dostępna pełna strona
  detailLabel?: string;     // etykieta linka: "Zobacz pełną stronę", "Otwórz produkt" itp.
};

const initiatives: Initiative[] = [
  {
    id: "lexarena",
    icon: Gavel,
    kicker: "Q3 2026 · closed beta Q2 2026",
    name: "LexArena — Symulator Rozprawy AI",
    tagline: "Przećwicz rozprawę z AI-sędzią i AI-przeciwnikiem, zanim się odbędzie",
    description:
      "Pierwszy w Polsce trenażer procesowy. Wgrywasz pismo, AI-sędzia odgrywa swoją rolę, AI-adwokat strony przeciwnej atakuje Twoje argumenty, a po 30-60 minutach dostajesz raport PDF ze scoringiem szans (oparty o Legal Atlas), skryptem odpowiedzi na najbardziej prawdopodobne pytania i cytatami z Biblioteki Precedensów. Trzy pakiety: Solo 799 zł, Live 1 499 zł, Premium 2 499 zł. Early-access z waitlist: −40% rabatu.",
    bullets: [
      "AI-sędzia + AI-adwokat-przeciwnika w real-time",
      "Raport PDF ze scoringiem szans (0-100)",
      "Skrypt odpowiedzi na 10 najbardziej prawdopodobnych pytań",
      "Cytaty z Biblioteki Precedensów SN/SA/SO",
      "Tryb tekstowy / głosowy / pełny pakiet",
      "Early-access: −40% rabatu dla listy oczekujących",
    ],
    why:
      "W Polsce 40% spraw cywilnych idzie bez pełnomocnika. Nikt nie oferuje „próby generalnej” przed rozprawą. LexArena to pierwszy trenażer procesowy — pozycjonuje markę jako pioniera legal-tech w PL, dźwignia przychodu premium (1 000-2 500 zł za sesję) i media hook („pierwszy w Polsce AI-symulator rozprawy”).",
    detailUrl: "/lexarena",
    detailLabel: "Zobacz pełną stronę produktu",
  },
  {
    id: "legal-atlas",
    icon: Map,
    kicker: "Dostępne teraz — wersja beta",
    name: "Legal Atlas",
    tagline: "Mapa ryzyk prawnych w Polsce — oszacowana ze źródeł publicznych",
    description:
      "Publiczny dashboard, stan Q1 2026. Ile osób dostaje nakazy zapłaty w woj. mazowieckim? W których sądach konsumenci przegrywają najczęściej? Jakie typy spraw windykacyjnych rosną w ostatnim kwartale? Wartości oszacowane z publicznych sprawozdań GUS, Ministerstwa Sprawiedliwości i UOKiK, nie z pomiaru spraw prowadzonych na platformie — wystawione jako otwarte zestawienie dla obywateli, dziennikarzy, NGO i regulatorów.",
    bullets: [
      "Bez danych osobowych — wyłącznie wartości zbiorcze",
      "Statystyki per województwo, per typ sprawy, per sąd",
      "Porównanie między województwami i sądami",
      "API dla dziennikarzy i NGO (na zapytanie)",
      "Export CSV/JSON dla analityków",
    ],
    why:
      "Pozycjonuje markę jako instytucję mającą dane — nie usługodawcę, lecz autorytet który widzi całość rynku prawnego w Polsce. Ruch Harvey / LEX Wolters Kluwer w skali kraju.",
    detailUrl: "/legal-atlas",
    detailLabel: "Otwórz Legal Atlas",
  },
  {
    id: "pro-bono",
    icon: Heart,
    kicker: "Q2 2026",
    name: "Pro Bono Layer",
    tagline: "Pierwsza pomoc prawna — bezpłatna dla osób w trudnej sytuacji",
    description:
      "Model 1-for-1: każda analiza w pakiecie Enterprise lub konsultacja ekspercka finansuje 3 pakiety bezpłatnej pierwszej pomocy prawnej dla osób z dochodem poniżej progu socjalnego. Weryfikacja dochodu przez zaświadczenie z MOPS/MOPR lub decyzję 500+. Patronat: organizacje pozarządowe działające w obszarze pomocy prawnej.",
    bullets: [
      "Bezpłatny pakiet „Pierwsza pomoc prawna” (wartość 249 zł)",
      "Weryfikacja dochodu przez dokumenty MOPS/MOPR",
      "Finansowane z marży Enterprise i B2B",
      "Patronat NGO — do ustalenia",
      "Komunikacja wprost: „1 Enterprise = 3 pro bono”",
    ],
    why:
      "Buduje markę jako obrońcę małego człowieka — w kategorii, w której konkurenci pozycjonują się jako „prawo dla biznesu”. TOMS / Warby Parker w legaltechu. Pierwsza marka w Polsce ma przewagę komunikacyjną.",
    detailUrl: "/pro-bono",
    detailLabel: "Zobacz pełną stronę programu",
  },
  {
    id: "biblioteka-precedensow",
    icon: Library,
    kicker: "Q2 2026",
    name: "Biblioteka Precedensów",
    tagline: "Strukturyzowana baza wiedzy prawnej — każdy wpis z sygnaturą",
    description:
      "Nie blog, nie porady — Biblioteka Precedensów. Każdy wpis: sygnatura akt → teza → stan faktyczny → uzasadnienie → praktyczne wnioski dla czytelnika. Baza tworzona z wyroków Sądu Najwyższego, sądów apelacyjnych i okręgowych, strukturalizowana przez Danaco Core. Cel: 1 000 precedensów w pierwszym roku, każdy z unikalnym, długoogonowym URL-em.",
    bullets: [
      "Wpisy strukturyzowane: sygnatura → teza → faktyczność → uzasadnienie → wnioski",
      "Baza orzecznictwa SN, SA, SO — systematyzowana",
      "Long-tail SEO: tysiąc mikro-tematów z konkretami",
      "Cytowania w mediach i publikacjach naukowych",
      "API dla kancelarii B2B (na zapytanie)",
    ],
    why:
      "Pozycjonuje markę jako kustosza wiedzy prawnej — nie bloga. Każdy wpis zyskuje organiczny autorytet SEO i staje się źródłem cytowanym przez innych. Unikalne case, nie re-brand znanej wiedzy.",
    detailUrl: "/precedensy",
    detailLabel: "Otwórz Bibliotekę Precedensów",
  },
];

export default function WkrotcePage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbs) }}
      />
      <Navbar />
      <main id="main-content" className="bg-[var(--color-bg-page)] pt-24 pb-20">
        <div className="mx-auto max-w-[var(--container-wide)] px-6">

          {/* Breadcrumb */}
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm text-[var(--color-text-secondary)] hover:text-[var(--color-brand-primary)] transition-colors mb-8"
          >
            <ArrowLeft size={14} />
            Strona główna
          </Link>

          {/* Header */}
          <div className="mb-16 max-w-3xl">
            <div className="flex items-center gap-3 mb-5">
              <div className="w-10 h-px bg-[var(--color-brand-gold)]" />
              <span className="text-sm font-semibold uppercase tracking-[0.1em] text-[var(--color-brand-gold)]">
                Roadmap
              </span>
            </div>
            <h1 className="text-5xl md:text-6xl font-bold font-display leading-[1.05] mb-6">
              Już <span className="text-[var(--color-brand-gold)]">wkrótce</span>
            </h1>
            <p className="text-xl text-[var(--color-text-secondary)] leading-relaxed mb-4">
              Cztery inicjatywy, które zmienią sposób w jaki Polacy korzystają z pomocy prawnej.
              Nie są to zapowiedzi marketingowe — każda z nich jest w aktywnej fazie rozwoju
              na infrastrukturze Danaco Core.
            </p>
            <p className="text-base text-[var(--color-text-muted)] leading-relaxed">
              Chcesz być pierwszy, gdy ruszą? Zostaw email na {" "}
              <Link href="/zgloszenie?pakiet=demo" className="text-[var(--color-brand-primary)] hover:underline">
                demo
              </Link>
              {" "}— o starcie każdej z nich informujemy bezpośrednio.
            </p>
          </div>

          {/* Initiatives */}
          <div className="space-y-16">
            {initiatives.map((item, idx) => {
              const Icon = item.icon;
              return (
                <section key={item.id} id={item.id} className="scroll-mt-24">
                  <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-10 lg:gap-14 items-start">
                    {/* Left — narrative */}
                    <div>
                      <div className="flex items-center gap-4 mb-5">
                        <div className="w-12 h-12 rounded-2xl bg-[var(--color-brand-gold)]/15 border border-[var(--color-brand-gold)]/30 flex items-center justify-center shrink-0">
                          <Icon size={22} className="text-[var(--color-brand-gold)]" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2 mb-1">
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[var(--color-brand-primary)]/10 text-[var(--color-brand-primary)] text-[10px] font-bold uppercase tracking-wider">
                              <Sparkles size={10} />
                              Już wkrótce
                            </span>
                            <span className="text-xs font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
                              Plan: {item.kicker}
                            </span>
                          </div>
                          <p className="text-xs text-[var(--color-text-muted)]">
                            Inicjatywa {idx + 1} z {initiatives.length}
                          </p>
                        </div>
                      </div>
                      <h2 className="text-3xl md:text-4xl font-bold font-display mb-3">
                        {item.name}
                      </h2>
                      <p className="text-lg text-[var(--color-brand-gold)] font-semibold mb-5">
                        {item.tagline}
                      </p>
                      <p className="text-base text-[var(--color-text-secondary)] leading-relaxed mb-6">
                        {item.description}
                      </p>
                      <div className="group relative p-5 rounded-xl bg-[var(--color-bg-surface-2)] border border-[var(--color-border-subtle)] transition-all duration-500 hover:shadow-xl hover:-translate-y-1 hover:border-[var(--color-brand-gold)]/40 overflow-hidden">
                        <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none bg-gradient-to-br from-[var(--color-brand-gold)]/5 via-transparent to-transparent" />
                        <div className="absolute top-3 right-4 text-[10px] font-bold opacity-30 select-none pointer-events-none">
                          <span className="text-[var(--color-brand-primary)]">e-kancelaria</span>
                          <span className="text-[var(--color-brand-gold)]">.app</span>
                        </div>
                        <p className="relative text-xs font-bold uppercase tracking-wider text-[var(--color-text-muted)] mb-2">
                          Dlaczego to ma znaczenie
                        </p>
                        <p className="relative text-sm text-[var(--color-text-primary)] leading-relaxed italic">
                          „{item.why}”
                        </p>
                      </div>

                      {/* Link do pełnej strony, jeśli dostępny */}
                      {item.detailUrl && (
                        <Link
                          href={item.detailUrl}
                          className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 rounded-[var(--radius-button)] bg-[var(--color-brand-gold-dark)] text-white font-semibold text-sm hover:opacity-90 transition-opacity"
                        >
                          <ExternalLink size={14} />
                          {item.detailLabel ?? "Zobacz więcej"}
                          <ArrowRight size={14} />
                        </Link>
                      )}
                    </div>

                    {/* Right — bullets card */}
                    <aside className="lg:sticky lg:top-24">
                      <div className="group relative p-6 rounded-2xl bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] shadow-sm transition-all duration-500 hover:shadow-xl hover:-translate-y-1 hover:border-[var(--color-brand-gold)]/40 overflow-hidden">
                        <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none bg-gradient-to-br from-[var(--color-brand-gold)]/5 via-transparent to-transparent" />
                        <p className="text-xs font-bold uppercase tracking-widest text-[var(--color-brand-primary)] mb-4">
                          Co zawiera MVP
                        </p>
                        <ul className="space-y-3">
                          {item.bullets.map((b) => (
                            <li key={b} className="flex items-start gap-3 text-sm">
                              <span className="mt-1 w-1.5 h-1.5 rounded-full bg-[var(--color-brand-gold)] shrink-0" />
                              <span className="text-[var(--color-text-primary)] leading-relaxed">
                                {b}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </aside>
                  </div>
                </section>
              );
            })}
          </div>

          {/* Bottom CTA */}
          <div
            className="mt-20 p-10 md:p-14 rounded-2xl text-[var(--color-text-light)] text-center"
            style={{ background: "var(--color-bg-hero)" }}
          >
            <h2 className="text-3xl md:text-4xl font-bold font-display mb-3" style={{ color: "var(--color-text-light)" }}>
              Chcesz dostać info gdy ruszamy?
            </h2>
            <p className="text-lg mb-8 max-w-xl mx-auto" style={{ color: "var(--color-text-light-secondary)" }}>
              Zostaw email na bezpłatnym demo — o starcie każdej inicjatywy poinformujemy
              Cię osobiście.
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <Link
                href="/zgloszenie?pakiet=demo"
                className="inline-flex items-center gap-2 px-7 py-3.5 rounded-[var(--radius-button)] bg-[var(--color-brand-gold-dark)] text-white font-bold hover:opacity-90 transition-opacity"
              >
                Wypróbuj Demo — 0 zł
                <ArrowRight size={16} />
              </Link>
              <Link
                href="/przyklad-analizy"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-[var(--radius-button)] border border-white/30 text-white font-semibold hover:bg-white/10 transition-colors"
              >
                Zobacz przykład analizy
              </Link>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
