import Link from "next/link";
import { Check, Minus, Sparkles, ArrowRight, Lock } from "lucide-react";
import { BASE_PLANS } from "@/data/plans";

// Najtanszy pakiet PLATNY. Pozycja 0 to Demo za 0 zl, przez co strona glowna
// oglaszala "0 zl za 1 wgrany dokument".
const BASE_PRICE = Math.min(...BASE_PLANS.filter((p) => p.price > 0).map((p) => p.price));

const hiddenPackages = [
  { name: "Konsultacja ekspercka", hint: "Premium · 1 000 zł · pisemna odpowiedź eksperta w 24h" },
  { name: "Pakiet rodzinny", hint: "Nieograniczona liczba spraw w miesiącu" },
  { name: "Abonament kancelarii", hint: "Dla prawników i kancelarii B2B" },
];

export default function Pricing() {
  return (
    <section id="cennik" className="py-28 bg-[var(--color-bg-page)]">
      <div className="mx-auto max-w-[var(--container-wide)] px-6">
        <div className="grid grid-cols-1 lg:grid-cols-[380px_minmax(0,1fr)] gap-12 lg:gap-20">

          {/* Left — heading */}
          <div className="lg:sticky lg:top-32 lg:self-start">
            <div className="flex items-center gap-3 mb-5">
              <div className="w-10 h-px bg-[var(--color-brand-gold)]" />
              <span className="text-base font-semibold uppercase tracking-[0.1em] text-[var(--color-brand-gold-ink)]">
                Cennik
              </span>
            </div>
            <h2
              className="text-5xl md:text-6xl lg:text-7xl font-bold mb-5 leading-[1.05] font-display"
            >
              Pomoc prawna dostępna{" "}
              <span className="text-[var(--color-brand-gold-ink)]">kiedy Ty potrzebujesz</span>
            </h2>
            <p className="text-xl text-[var(--color-text-secondary)] leading-relaxed">
              Bez umawiania wizyt. Bez czekania w kolejce. Wyślij zgłoszenie o
              dowolnej porze — analiza, strategia i gotowe pismo czekają od razu.
            </p>
            <p className="text-sm text-[var(--color-text-muted)] mt-8">
              Metodologia stosowana przez kancelarie prawne. Ta sama jakość
              analizy — dostępna online, dla każdego, o każdej porze.
            </p>
          </div>

          {/* Right */}
          <div className="flex flex-col gap-6">

            {/* Main cards row */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">

              {/* Traditional law firm */}
              <div className="flex flex-col p-8 rounded-2xl bg-[var(--color-bg-surface-2)] border border-[var(--color-border-subtle)]">
                <p className="text-xs font-semibold uppercase tracking-wider text-[var(--color-text-muted)] mb-4">
                  Kancelaria prawna
                </p>
                <div className="text-3xl md:text-4xl font-bold font-display text-[var(--color-text-muted)] mb-2">
                  ok. 500 zł
                </div>
                <p className="text-sm text-[var(--color-text-muted)] mb-1">za 30 min spotkania</p>
                <p className="text-xs text-[var(--color-text-muted)] mb-6">
                  pismo procesowe: od 800 zł &middot; prowadzenie sprawy: od 1 900 zł do kilkunastu tysięcy zł!
                </p>
                <div className="grid grid-cols-1 gap-3 mt-auto">
                  {[
                    "30 minut rozmowy — bez pisma",
                    "Często brak konkretnej odpowiedzi",
                    "Musisz dojechać lub czekać",
                    "Nie wiesz czy masz szansę",
                  ].map((item) => (
                    <div key={item} className="flex items-start gap-2 text-sm text-[var(--color-text-muted)]">
                      <Minus size={14} className="mt-0.5 shrink-0 opacity-40" />
                      {item}
                    </div>
                  ))}
                </div>
              </div>

              {/* e-kancelaria */}
              <div className="relative flex flex-col">
                <div className="absolute -inset-2 bg-[var(--color-brand-gold)]/20 rounded-3xl blur-2xl" />
                <div className="relative flex flex-col flex-1 p-8 md:p-10 rounded-2xl bg-[var(--color-bg-surface)] border-2 border-[var(--color-brand-gold)]/40 shadow-2xl">
                  <div className="absolute -top-4 right-8 inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider bg-[var(--color-brand-gold-dark)] text-white shadow-lg animate-pulse-brand">
                    <Sparkles size={12} />
                    Lepsza opcja
                  </div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[var(--color-brand-primary)] mb-4">
                    E-Kancelaria
                  </p>
                  <div className="text-5xl md:text-6xl font-bold font-display text-[var(--color-text-primary)] mb-3">
                    {BASE_PRICE} zł
                  </div>
                  <p className="text-sm text-[var(--color-text-secondary)] mb-8">
                    za 1 wgrany dokument (do 1000 słów) &middot; jedna opłata
                  </p>
                  <div className="p-4 rounded-xl bg-[var(--color-bg-surface-2)] border border-[var(--color-border-subtle)] mb-8 text-sm">
                    <div className="flex justify-between mb-2">
                      <span className="text-[var(--color-text-secondary)]">1 wgrany dokument (do 1000 słów)</span>
                      <span className="font-bold">{BASE_PRICE} zł</span>
                    </div>
                    <div className="flex justify-between text-xs text-[var(--color-text-muted)]">
                      <span>Każde dodatkowe 500 słów</span>
                      <span className="font-bold text-[var(--color-brand-gold-ink)]">+50%</span>
                    </div>
                    <div className="mt-3 pt-3 border-t border-[var(--color-border-subtle)] text-xs text-[var(--color-text-muted)]">
                      Do 10 plików &middot; limit zależny od pakietu
                    </div>
                  </div>
                  <div className="grid grid-cols-1 gap-3 mb-10">
                    {[
                      "Pełna analiza spersonalizowana",
                      "Gotowe pismo procesowe",
                      "Podstawy prawne z orzecznictwem",
                      "Strategia krok po kroku",
                      "Wynik do 15 minut po zapłacie",
                      "PDF do pobrania + email",
                    ].map((item) => (
                      <div key={item} className="flex items-start gap-2 text-sm">
                        <Check size={16} className="text-[var(--color-brand-primary)] mt-0.5 shrink-0" />
                        <span className="font-semibold text-[var(--color-text-primary)]">{item}</span>
                      </div>
                    ))}
                  </div>
                  <Link
                    href="/zgloszenie"
                    className="mt-auto block w-full py-4 rounded-[var(--radius-button)] bg-[var(--color-brand-primary)] text-white font-bold text-base text-center hover:bg-[var(--color-brand-gold)] transition-colors duration-300 shadow-lg"
                  >
                    Rozpocznij analizę &rarr;
                  </Link>
                  <p className="text-center text-xs text-[var(--color-text-muted)] mt-3">
                    Płatność kartą, BLIKiem, Google Pay lub Apple Pay
                  </p>
                </div>
              </div>
            </div>

            {/* Teaser — more packages */}
            <Link
              href="/cennik#oferta-dodatkowa"
              className="group relative flex flex-col sm:flex-row sm:items-center gap-0 rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] overflow-hidden hover:border-[var(--color-brand-primary)]/40 hover:shadow-lg transition-all duration-300"
            >
              {/* Blurred locked packages */}
              <div className="flex-1 flex items-stretch divide-x divide-[var(--color-border-subtle)]">
                {hiddenPackages.map((pkg, i) => (
                  <div
                    key={pkg.name}
                    className={`flex-1 px-5 py-4 min-w-0 ${i > 0 ? "hidden sm:block" : ""}`}
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <Lock size={11} className="text-[var(--color-text-muted)] opacity-50 shrink-0" />
                      <span className="text-[13px] font-bold text-[var(--color-text-primary)] blur-[3px] select-none">
                        {pkg.name}
                      </span>
                    </div>
                    <p className="text-[11px] text-[var(--color-text-muted)] blur-[2px] select-none truncate">
                      {pkg.hint}
                    </p>
                  </div>
                ))}
              </div>

              {/* CTA strip */}
              <div className="shrink-0 flex items-center justify-between sm:justify-start gap-2 px-5 py-4 bg-[var(--color-brand-primary)]/[0.06] border-t sm:border-t-0 sm:border-l border-[var(--color-brand-primary)]/15 group-hover:bg-[var(--color-brand-primary)]/[0.10] transition-colors">
                <div>
                  <p className="text-[12px] font-bold text-[var(--color-brand-primary)] whitespace-nowrap">
                    Zobacz wszystkie pakiety
                  </p>
                  <p className="text-[11px] text-[var(--color-text-muted)] whitespace-nowrap">
                    + pakiety VIP i B2B
                  </p>
                </div>
                <ArrowRight size={16} className="text-[var(--color-brand-primary)] transition-transform duration-200 group-hover:translate-x-1 shrink-0" />
              </div>
            </Link>

          </div>
        </div>
      </div>
    </section>
  );
}
