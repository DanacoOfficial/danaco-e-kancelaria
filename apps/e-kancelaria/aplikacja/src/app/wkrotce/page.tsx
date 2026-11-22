// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Map, Heart, Library, ExternalLink, Gavel } from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { breadcrumbSchema } from "@/lib/schema";

export const metadata: Metadata = {
  title: "Co nowego",
  description:
    "Co nowego w e-kancelaria.app: dostępne teraz LexArena, Legal Atlas i wybrane precedensy oraz pomoc pro bono rozpatrywana indywidualnie.",
  alternates: { canonical: "https://e-kancelaria.app/wkrotce" },
  // Strona zapowiedzi bez własnej treści — poza indeksem i mapą witryny (07.10.2026).
  robots: { index: false, follow: true },
  openGraph: {
    images: [{ url: "https://e-kancelaria.app/og-image.png", width: 1200, height: 630 }],
    title: "Co nowego w e-kancelaria.app",
    description:
      "LexArena, Legal Atlas, wybrane precedensy i pomoc pro bono — co jest dostępne teraz i co jest w przygotowaniu.",
    url: "https://e-kancelaria.app/wkrotce",
    siteName: "e-kancelaria.app",
    locale: "pl_PL",
    type: "website",
  },
};

const breadcrumbs = breadcrumbSchema([
  { name: "Start", url: "/" },
  { name: "Co nowego", url: "/wkrotce" },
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
    kicker: "Dostępne teraz",
    name: "LexArena — Symulator Rozprawy",
    tagline: "Przećwicz rozprawę z sędzią i przeciwnikiem w symulacji, zanim się odbędzie",
    description:
      "Pierwszy w Polsce trenażer procesowy. Wgrywasz pismo, sędzia w symulacji odgrywa swoją rolę, adwokat strony przeciwnej atakuje Twoje argumenty, a po 30-60 minutach dostajesz raport PDF z oceną szans (orientacyjną, opartą na przebiegu sesji), skryptem odpowiedzi na najbardziej prawdopodobne pytania i kierunkami orzeczniczymi do weryfikacji w Danaco LEX. Trzy pakiety: Solo 799 zł netto, Live 1 499 zł netto, Premium 2 499 zł netto. Osoby z listy wcześniejszego dostępu: −40% rabatu.",
    bullets: [
      "Sędzia i adwokat przeciwnika w symulacji",
      "Raport PDF z oceną szans (0-100)",
      "Skrypt odpowiedzi na 10 najbardziej prawdopodobnych pytań",
      "Trzy pakiety: Solo, Live, Premium",
      "Wcześniejszy dostęp: −40% rabatu dla osób z listy",
    ],
    why:
      "Do rozprawy można się przygotować tak, jak do egzaminu: przećwiczyć pytania, usłyszeć argumenty drugiej strony i zobaczyć słabe punkty własnego stanowiska wcześniej, niż zobaczy je sąd.",
    detailUrl: "/lexarena",
    detailLabel: "Zobacz pełną stronę produktu",
  },
  {
    id: "legal-atlas",
    icon: Map,
    kicker: "Dostępne teraz",
    name: "Legal Atlas",
    tagline: "Wykaz sądów w największych miastach Polski",
    description:
      "Sądy apelacyjne, okręgowe i rejonowe w piętnastu największych miastach: nazwa, adres, telefon i strona internetowa. Dane pochodzą z otwartego rejestru sądów Ministerstwa Sprawiedliwości.",
    bullets: [
      "Sądy apelacyjne, okręgowe i rejonowe",
      "Adres, telefon i strona internetowa każdego sądu",
      "Piętnaście największych miast",
      "Odsyłacz do strony pomocy prawnej w danym mieście",
    ],
    why:
      "Znajomość właściwego sądu i jego danych kontaktowych pozwala skierować pismo we właściwe miejsce i uniknąć zbędnych opóźnień.",
    detailUrl: "/legal-atlas",
    detailLabel: "Otwórz Legal Atlas",
  },
  {
    id: "pro-bono",
    icon: Heart,
    kicker: "Rozpatrywana indywidualnie",
    name: "Pomoc pro bono",
    tagline: "Uznaniowa pomoc dla osób, które nie mogą opłacić analizy",
    description:
      "Pomoc pro bono nie jest pakietem ani programem z automatycznymi kryteriami. Prośbę kierujesz do supportu (support@e-kancelaria.app), który rozpatruje ją indywidualnie; decyzja o udzieleniu pomocy i jej zakresie ma charakter uznaniowy.",
    bullets: [
      "Prośba e-mailem do supportu: support@e-kancelaria.app",
      "Bez progów dochodowych i automatycznych kryteriów",
      "Decyzja i zakres pomocy — indywidualnie, uznaniowo",
    ],
    why:
      "Niektórzy staną przed sądem sami i nie opłacą nawet analizy. Dla takich sytuacji support może rozpatrzyć prośbę o pomoc nieodpłatną.",
    detailUrl: "/pro-bono",
    detailLabel: "Jak poprosić o pomoc",
  },
  {
    id: "biblioteka-precedensow",
    icon: Library,
    kicker: "Dostępne teraz",
    name: "Wybrane precedensy",
    tagline: "Orzeczenia z sygnaturą — każdy wpis z praktycznym wnioskiem",
    description:
      "Nie blog, nie porady — wybrane orzeczenia. Każdy wpis: sygnatura akt → teza → stan faktyczny → uzasadnienie → praktyczne wnioski dla czytelnika. Zestaw powstaje z orzeczeń Sądu Najwyższego, sądów apelacyjnych i okręgowych, a każdy wpis ma własny adres.",
    bullets: [
      "Wpisy strukturyzowane: sygnatura → teza → faktyczność → uzasadnienie → wnioski",
      "Baza orzecznictwa SN, SA, SO — systematyzowana",
      "Wąskie zagadnienia, każde z konkretem zamiast ogólnika",
      "Cytowania w mediach i publikacjach naukowych",
      "API dla kancelarii B2B (na zapytanie)",
    ],
    why:
      "Każdy wpis prowadzi od sygnatury do praktycznego wniosku, więc zamiast streszczenia wyroku dostajesz odpowiedź, co z niego wynika dla sprawy takiej jak Twoja.",
    detailUrl: "/precedensy",
    detailLabel: "Zobacz wybrane precedensy",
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
              <span className="text-sm font-semibold uppercase tracking-[0.1em] text-[var(--color-brand-gold-ink)]">
                Plan rozwoju
              </span>
            </div>
            <h1 className="text-5xl md:text-6xl font-bold font-display leading-[1.05] mb-6">
              Co nowego w <span className="text-[var(--color-brand-gold-ink)]">e-kancelaria.app</span>
            </h1>
            <p className="text-xl text-[var(--color-text-secondary)] leading-relaxed mb-4">
              Narzędzia, które już działają obok analizy sprawy i gotowego pisma, oraz to, co jest w przygotowaniu.
            </p>
          </div>

          {/* Dostępne teraz */}
          <h2 className="text-2xl font-bold font-display mb-8">Dostępne teraz</h2>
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
                            <span className="text-xs font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
                              {item.kicker}
                            </span>
                          </div>
                          <p className="text-xs text-[var(--color-text-muted)]">
                            Inicjatywa {idx + 1} z {initiatives.length}
                          </p>
                        </div>
                      </div>
                      <h3 className="text-3xl md:text-4xl font-bold font-display mb-3">
                        {item.name}
                      </h3>
                      <p className="text-lg text-[var(--color-brand-gold-ink)] font-semibold mb-5">
                        {item.tagline}
                      </p>
                      <p className="text-base text-[var(--color-text-secondary)] leading-relaxed mb-6">
                        {item.description}
                      </p>
                      <div className="group relative p-5 rounded-xl bg-[var(--color-bg-surface-2)] border border-[var(--color-border-subtle)] transition-all duration-500 hover:shadow-xl hover:-translate-y-1 hover:border-[var(--color-brand-gold)]/40 overflow-hidden">
                        <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none bg-gradient-to-br from-[var(--color-brand-gold)]/5 via-transparent to-transparent" />
                        <div aria-hidden="true" className="znak-marki absolute top-3 right-4 text-[10px] font-bold opacity-30 select-none pointer-events-none" />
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
                          Co obejmuje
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

          {/* W przygotowaniu */}
          <section className="mt-20" aria-labelledby="w-przygotowaniu">
            <h2 id="w-przygotowaniu" className="text-2xl font-bold font-display mb-4">W przygotowaniu</h2>
            <ul className="space-y-2 text-base text-[var(--color-text-secondary)] leading-relaxed list-disc pl-5">
              <li>Kolejne wpisy w zestawie wybranych precedensów, każdy z sygnaturą i źródłem.</li>
            </ul>
          </section>

          {/* Bottom CTA */}
          <div
            className="mt-20 p-10 md:p-14 rounded-2xl text-[var(--color-text-light)] text-center"
            style={{ background: "var(--color-bg-hero)" }}
          >
            <h2 className="text-3xl md:text-4xl font-bold font-display mb-3" style={{ color: "var(--color-text-light)" }}>
              Masz sprawę w sądzie?
            </h2>
            <p className="text-lg mb-8 max-w-xl mx-auto" style={{ color: "var(--color-text-light-secondary)" }}>
              Opisz sprawę i dołącz dokumenty. Wynik analizy dostaniesz zwykle w ciągu 15 minut.
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <Link
                href="/zgloszenie"
                className="inline-flex items-center gap-2 px-7 py-3.5 rounded-[var(--radius-button)] bg-[var(--color-brand-gold-dark)] text-white font-bold hover:opacity-90 transition-opacity"
              >
                Zgłoś sprawę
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
