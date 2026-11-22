// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { trustBarItems } from "@/data/security-features";
import { Shield, Lock, Globe, Trash2, ShieldOff, BrainCircuit } from "lucide-react";
import { StampIcon } from "@/components/icons/LegalIcons";

const securityCards = [
  {
    icon: Lock,
    title: "Szyfrowanie połączeń i danych",
    desc: "Połączenie z serwisem jest szyfrowane protokołem TLS 1.3. Zgłoszenia i pliki w usługach Cloudflare są szyfrowane w spoczynku (AES-256).",
  },
  {
    icon: Globe,
    title: "Aplikacja na serwerach w UE",
    desc: "Aplikacja i serwer analizy działają w centrum danych OVH we Francji. Treść zgłoszenia przekazujemy zaufanemu dostawcy przetwarzania w USA na podstawie standardowych klauzul umownych wyłącznie na potrzeby analizy — szczegóły w Polityce prywatności.",
  },
  {
    icon: ShieldOff,
    title: "Bez reklam i sprzedaży danych",
    desc: "Twoich dokumentów i wyników nie sprzedajemy ani nie wykorzystujemy do reklam. Dostęp mają wyłącznie dostawcy niezbędni do wykonania usługi, wymienieni w Polityce prywatności.",
  },
  {
    icon: Trash2,
    title: "Usunięcie na żądanie",
    desc: "W każdej chwili możesz pobrać kopię swoich danych i usunąć konto w panelu albo zażądać usunięcia danych e-mailem.",
  },
];

const trustBadges = ["TLS 1.3", "AES-256 w Cloudflare", "RODO / GDPR", "Aplikacja w UE 🇪🇺", "Polska — ustawa o ochronie danych"];

export function TrustBar() {
  return (
    <section className="py-5 bg-[var(--color-bg-hero)] border-t border-b border-white/[0.05]">
      <div className="mx-auto max-w-[var(--container-wide)] px-6">
        <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-3">
          {trustBarItems.map((item) => (
            <div key={item} className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-[var(--color-text-light-muted)]">
              <Shield size={12} className="text-[var(--color-brand-400)]" />
              {item}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default function SecuritySection() {
  return (
    <section id="bezpieczenstwo" className="py-24 bg-[var(--color-bg-page)]">
      <div className="mx-auto max-w-[var(--container-wide)] px-6">
        <div className="grid grid-cols-1 lg:grid-cols-[380px_minmax(0,1fr)] gap-12 lg:gap-20">
          {/* Left */}
          <div>
            <div className="flex items-center gap-3 mb-5">
              <div className="w-10 h-px bg-[var(--color-brand-gold)]" />
              <span className="text-base font-semibold uppercase tracking-[0.1em] text-[var(--color-brand-gold-ink)]">Bezpieczeństwo</span>
            </div>
            <h2 className="text-5xl md:text-6xl font-bold font-display leading-[1.1] mb-5">
              Twoje dane są bezpieczne
            </h2>
            <p className="text-xl text-[var(--color-text-secondary)] leading-relaxed mb-8">
              Traktujemy poufność Twojej sprawy tak samo poważnie jak kancelaria prawna.
            </p>

            {/* Wyróżnienie: dane nie służą do budowy baz wiedzy */}
            <div className="flex items-start gap-3 p-4 rounded-2xl bg-[var(--color-brand-primary)]/[0.07] border border-[var(--color-brand-primary)]/20">
              <div className="w-9 h-9 rounded-xl bg-[var(--color-brand-primary)]/15 flex items-center justify-center shrink-0 mt-0.5">
                <BrainCircuit size={18} className="text-[var(--color-brand-primary)]" />
              </div>
              <div>
                <p className="text-sm font-bold text-[var(--color-brand-primary)] mb-0.5">
                  Twoich dokumentów nie wykorzystujemy do własnych baz wiedzy
                </p>
                <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">
                  Dane służą do realizacji Twojego zlecenia. Nie wykorzystujemy ich do budowania baz wiedzy.
                </p>
              </div>
            </div>

            {/* Trust badges */}
            <div className="flex flex-wrap gap-2 mt-6">
              {trustBadges.map((b) => (
                <span key={b} className="text-[11px] font-semibold px-3 py-1.5 rounded-full border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] text-[var(--color-text-muted)] tracking-wide">
                  {b}
                </span>
              ))}
            </div>

            {/* RODO compliance stamp — custom SVG */}
            <div className="mt-6 flex items-start gap-3 p-4 rounded-xl border border-[var(--color-brand-gold)]/30 bg-[var(--color-brand-gold)]/[0.04]">
              <div className="w-11 h-11 rounded-lg bg-[var(--color-brand-gold)]/10 flex items-center justify-center shrink-0">
                <StampIcon size={22} className="text-[var(--color-brand-gold)]" aria-label="Pieczęć zgodności" />
              </div>
              <div>
                <p className="text-sm font-bold text-[var(--color-text-primary)] mb-0.5">
                  Prawa wynikające z RODO
                </p>
                <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">
                  Kopię swoich danych pobierzesz i konto usuniesz samodzielnie w panelu. Zasady przetwarzania opisuje Polityka prywatności.
                </p>
              </div>
            </div>
          </div>

          {/* Right — 2x2 grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {securityCards.map((card) => (
              <div
                key={card.title}
                className="group p-7 rounded-2xl bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] transition-all duration-500 hover:shadow-xl hover:-translate-y-1 hover:border-[var(--color-brand-gold)]/40 cursor-default relative overflow-hidden"
              >
                <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none bg-gradient-to-br from-[var(--color-brand-gold)]/5 via-transparent to-transparent" />
                <div className="absolute top-4 right-5 text-[10px] font-bold opacity-30 select-none pointer-events-none znak-marki" aria-hidden="true" />
                <div className="relative z-10 w-12 h-12 rounded-xl bg-[var(--color-brand-primary)]/8 flex items-center justify-center mb-5 transition-all duration-500 group-hover:bg-[var(--color-brand-primary)]/15 group-hover:scale-110">
                  <card.icon size={22} className="text-[var(--color-brand-primary)]" />
                </div>
                <h3 className="relative z-10 text-lg font-bold mb-2 transition-colors duration-300 group-hover:text-[var(--color-brand-primary)]">{card.title}</h3>
                <p className="relative z-10 text-sm text-[var(--color-text-secondary)] leading-relaxed">{card.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
