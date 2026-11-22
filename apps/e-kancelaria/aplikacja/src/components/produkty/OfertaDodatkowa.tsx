// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import Link from "next/link";
import { ArrowRight, Check, Gavel, Users } from "lucide-react";
import ZamowProdukt from "./ZamowProdukt";
import { PREMIUM_PLAN } from "@/data/plans";

function ZapytajOOferte() {
  return (
    <Link href="/kontakt" className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-[var(--radius-button)] border border-[var(--color-brand-primary)] text-[var(--color-brand-primary)] font-semibold text-sm">
      Napisz do nas <ArrowRight size={14} />
    </Link>
  );
}

/**
 * Pakiet rodzinny, analiza VIP i abonament kancelarii w cenniku. Opisy pochodzą z dotychczasowych treści strony
 * (zapowiedź na stronie głównej, FAQ cennika, plany B2B); przyciski zakupu pojawiają się, gdy zakup jest włączony.
 */
export default function OfertaDodatkowa() {
  return (
    <section id="oferta-dodatkowa" className="py-20 bg-[var(--color-bg-surface-2)]" style={{ scrollMarginTop: "136px" }}>
      <div className="mx-auto max-w-[var(--container-wide)] px-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-px bg-[var(--color-brand-gold)]" />
          <span className="text-sm font-semibold uppercase tracking-[0.1em] text-[var(--color-brand-gold-ink)]">Pozostałe pakiety</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <article id="pakiet-rodzinny" className="p-6 rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] flex flex-col" style={{ scrollMarginTop: "136px" }}>
            <Users size={22} className="text-[var(--color-brand-primary)] mb-3" />
            <h3 className="text-2xl font-bold font-display mb-2">Pakiet rodzinny</h3>
            <p className="text-sm text-[var(--color-text-secondary)] mb-4 flex-1">Nieograniczona liczba spraw w miesiącu.</p>
            <ZamowProdukt produktId="pakiet-rodzinny" etykieta="Wykup Pakiet rodzinny" pokazCene zamiast={<ZapytajOOferte />} />
          </article>

          <article id="vip" className="p-6 rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] flex flex-col" style={{ scrollMarginTop: "136px" }}>
            <Gavel size={22} className="text-[var(--color-brand-gold)] mb-3" />
            <h3 className="text-2xl font-bold font-display mb-2">Analiza VIP</h3>
            <ul className="space-y-1.5 mb-4 flex-1">
              {["Analiza indywidualna dla spraw złożonych lub o wysokiej stawce", "1 000 zł netto", "Czas realizacji do 72 godzin"].map((f) => (
                <li key={f} className="flex items-start gap-2 text-sm text-[var(--color-text-secondary)]">
                  <Check size={14} className="text-[var(--color-brand-gold)] shrink-0 mt-0.5" />{f}
                </li>
              ))}
            </ul>
            <p className="text-sm text-[var(--color-text-secondary)] mb-4">
              Wynik analizy przesyłamy e-mailem. Szukasz pisemnej odpowiedzi eksperta? Zobacz{" "}
              <Link href="/konsultacja" className="text-[var(--color-brand-primary)] underline hover:no-underline">{PREMIUM_PLAN.name}</Link>
              : {PREMIUM_PLAN.tagline.toLowerCase()}.
            </p>
            <ZamowProdukt produktId="analiza-vip" etykieta="Zamów analizę VIP — 1 000 zł netto" akcent="var(--color-brand-gold-dark)" zamiast={<ZapytajOOferte />} />
          </article>

          <article id="abonament-kancelarii" className="p-6 rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] flex flex-col" style={{ scrollMarginTop: "136px" }}>
            <h3 className="text-2xl font-bold font-display mb-2">Kredyty dla kancelarii</h3>
            <p className="text-sm text-[var(--color-text-secondary)] mb-4 flex-1">Dla prawników i kancelarii B2B. Pakiety kredytów Starter, Professional i Enterprise na analizy i pisma w panelu i przez API.</p>
            <Link href="/dla-kancelarii#plany" className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-[var(--radius-button)] border border-[var(--color-brand-primary)] text-[var(--color-brand-primary)] font-semibold text-sm">
              Zobacz pakiety B2B <ArrowRight size={14} />
            </Link>
          </article>
        </div>
      </div>
    </section>
  );
}
