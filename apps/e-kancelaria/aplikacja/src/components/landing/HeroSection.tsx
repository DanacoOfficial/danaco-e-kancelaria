// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
"use client";

import Link from "next/link";
import { Clock, Shield, FileCheck, UserRound, Building2 } from "lucide-react";
import HeroHeadlineRotator from "./HeroHeadlineRotator";
import { JusticeIcon } from "@/components/icons/LegalIcons";
import { trackFunnel } from "@/lib/analytics";
import ObrazTla from "@/components/ui/ObrazTla";
import { adresStrefy } from "@/lib/strefa-klienta";
import { NAJTANSZY_PAKIET, NAJTANSZY_PAKIET_Z_PISMEM } from "@/data/plans";
import { KROTKO_CZAS_ANALIZY, POCZATEK_LICZENIA } from "@/data/czas-realizacji";
import { DopisekNetto } from "@/components/ui/CenaNetto";

const heroTrust = [
  { icon: JusticeIcon, text: "Analiza oparta na przepisach i orzecznictwie" },
  { icon: Shield, text: "Połączenie szyfrowane, aplikacja na serwerach w UE" },
  { icon: Clock, text: "Dostępni 24h / 7 dni w tygodniu" },
  { icon: FileCheck, text: `Wynik ${KROTKO_CZAS_ANALIZY} ${POCZATEK_LICZENIA}` },
];

export default function HeroSection() {
  return (
    <>
      <section className="relative min-h-dvh flex flex-col overflow-hidden">
        {/* Tło jako <picture> z wariantami AVIF/WebP — element LCP strony głównej. */}
        <ObrazTla priorytet pozycja="center calc(50% + 12px)" />
        {/* Dark overlay — stronger on left for text readability, lighter on right to show photo */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#0c1f14]/95 via-[#0c1f14]/85 to-[#0c1f14]/60" />

        {/* Content — aligned with navbar logo (same max-w and px) */}
        <div className="relative w-full max-w-[var(--container-wide)] mx-auto px-6 pt-16 pb-12 md:pt-20 md:pb-16 flex-1 flex flex-col justify-center">
          <div className="max-w-full lg:max-w-[72%]">
            {/* Jedyny H1 strony: widoczna nazwa marki i rodzaj usługi (SEO-N2, SEO-N1).
                Wcześniej był tu ukryty (sr-only) H1 z frazami, inny niż widoczny nagłówek. */}
            <h1 className="mb-14">
              <span className="block mb-3 mt-2 text-2xl md:text-[2.25rem] font-bold font-display">
                <span className="text-[var(--color-brand-400)]">e-kancelaria</span>
                <span className="text-[var(--color-brand-gold)]">.app</span>
              </span>
              <span className="block text-sm md:text-[1.2rem] font-semibold uppercase tracking-[0.08em] text-[var(--color-brand-gold)]">
                Kancelaria pomocy prawnej online
              </span>
            </h1>

            <HeroHeadlineRotator />

            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 mt-5">
              <Link
                href="/zgloszenie"
                onClick={() => trackFunnel("hero_cta_primary_clicked", { variant: "rozpocznij" })}
                className="inline-flex items-center px-8 py-3.5 rounded-[var(--radius-button)] bg-[var(--color-brand-primary)] text-white font-semibold text-base hover:bg-[var(--color-brand-primary-hover)] transition-colors shadow-lg hover:shadow-[0_0_20px_rgba(45,107,72,0.4)]"
              >
                Rozpocznij analizę &rarr;
              </Link>
              <Link
                href="/przyklad-analizy"
                onClick={() => trackFunnel("hero_cta_demo_clicked", { variant: "przyklad" })}
                className="inline-flex items-center px-7 py-3.5 rounded-[var(--radius-button)] border-2 border-[var(--color-brand-gold)]/60 text-[var(--color-brand-gold)] font-semibold text-base hover:bg-[var(--color-brand-gold)]/10 hover:border-[var(--color-brand-gold)] transition-all"
              >
                Zobacz przykład analizy
              </Link>
            </div>
            <div className="mt-4 text-sm md:text-base text-[var(--color-text-light-secondary)] font-medium tracking-wide animate-fade-in">
              <span className="text-[var(--color-brand-gold)] font-bold">{NAJTANSZY_PAKIET.price} zł</span><DopisekNetto /> — analiza{" "}
              <span className="text-[var(--color-brand-gold)]">&middot;</span>{" "}
              <span className="text-[var(--color-brand-gold)] font-bold">{NAJTANSZY_PAKIET_Z_PISMEM.price} zł</span><DopisekNetto /> — z gotowym pismem{" "}
              <span className="text-[var(--color-brand-gold)]">&middot;</span>{" "}
              {KROTKO_CZAS_ANALIZY}
            </div>

            {/* Konto od pierwszego ekranu: logowanie i rejestracja osobno dla użytkowników i dla kancelarii. */}
            <div className="mt-8 grid gap-3 sm:grid-cols-2 max-w-2xl">
              <div className="rounded-[var(--radius-card)] border border-white/[0.12] bg-white/[0.03] px-4 py-3">
                <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--color-text-light-muted)] mb-2 flex items-center gap-1.5">
                  <UserRound size={13} aria-hidden="true" /> Dla użytkowników
                </p>
                <div className="flex flex-wrap gap-2">
                  <Link href={adresStrefy("/rejestracja")} onClick={() => trackFunnel("hero_konto_clicked", { variant: "rejestracja" })}
                    className="inline-flex items-center px-4 py-2 rounded-[var(--radius-button)] bg-white/[0.08] text-sm font-semibold text-[var(--color-text-light)] hover:bg-white/[0.14] transition-colors">
                    Załóż konto
                  </Link>
                  <Link href={adresStrefy("/zaloguj")} onClick={() => trackFunnel("hero_konto_clicked", { variant: "logowanie" })}
                    className="inline-flex items-center px-4 py-2 rounded-[var(--radius-button)] border border-white/[0.18] text-sm font-medium text-[var(--color-text-light-secondary)] hover:text-[var(--color-text-light)] transition-colors">
                    Zaloguj się
                  </Link>
                </div>
              </div>
              <div className="rounded-[var(--radius-card)] border border-[var(--color-brand-gold)]/30 bg-white/[0.03] px-4 py-3">
                <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--color-brand-gold)] mb-2 flex items-center gap-1.5">
                  <Building2 size={13} aria-hidden="true" /> Dla kancelarii
                </p>
                <div className="flex flex-wrap gap-2">
                  <Link href={adresStrefy("/rejestracja?typ=kancelaria")} onClick={() => trackFunnel("hero_konto_clicked", { variant: "rejestracja_kancelarii" })}
                    className="inline-flex items-center px-4 py-2 rounded-[var(--radius-button)] bg-[var(--color-brand-gold)]/15 text-sm font-semibold text-[var(--color-brand-gold)] hover:bg-[var(--color-brand-gold)]/25 transition-colors">
                    Załóż konto kancelarii
                  </Link>
                  <Link href={adresStrefy("/zaloguj?powrot=%2Fpanel")} onClick={() => trackFunnel("hero_konto_clicked", { variant: "logowanie_kancelarii" })}
                    className="inline-flex items-center px-4 py-2 rounded-[var(--radius-button)] border border-[var(--color-brand-gold)]/40 text-sm font-medium text-[var(--color-brand-gold)] hover:bg-[var(--color-brand-gold)]/10 transition-colors">
                    Zaloguj się
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Hero trust bar at bottom */}
        <div className="relative border-t border-white/[0.06] py-5 bg-[#0c1f14]/40 backdrop-blur-sm">
          <div className="max-w-[var(--container-wide)] mx-auto px-6">
            <div className="flex flex-wrap items-center gap-x-8 gap-y-3">
              {heroTrust.map((item) => (
                <div
                  key={item.text}
                  className="flex items-center gap-2 text-sm text-[var(--color-text-light-muted)]"
                >
                  <item.icon
                    size={14}
                    className="text-[var(--color-brand-400)]"
                  />
                  {item.text}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
