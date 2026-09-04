"use client";

import Link from "next/link";
import { Clock, Shield, FileCheck } from "lucide-react";
import HeroHeadlineRotator from "./HeroHeadlineRotator";
import { JusticeIcon } from "@/components/icons/LegalIcons";
import { trackFunnel } from "@/lib/analytics";

const heroTrust = [
  { icon: JusticeIcon, text: "Analiza oparta na przepisach i orzecznictwie" },
  { icon: Shield, text: "Dane szyfrowane, serwery w UE" },
  { icon: Clock, text: "Dostępni 24h / 7 dni w tygodniu" },
  { icon: FileCheck, text: "Wynik do 15 min po zapłacie" },
];

export default function HeroSection() {
  return (
    <>
      <section className="relative min-h-dvh flex flex-col overflow-hidden">
        {/* Preload tla — tylko na stronach, ktore je renderuja.
            W layoucie stal na 165 stronach, z czego uzywaly go 2. */}
        <link rel="preload" href="/hero-bg.jpg" as="image" fetchPriority="high" />
        {/* Background photo */}
        <div
          className="absolute inset-0 bg-cover bg-no-repeat"
          style={{ backgroundImage: "url('/hero-bg.jpg')", backgroundPosition: "center calc(50% + 12px)" }}
        />
        {/* Dark overlay — stronger on left for text readability, lighter on right to show photo */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#0c1f14]/95 via-[#0c1f14]/85 to-[#0c1f14]/60" />

        {/* Content — aligned with navbar logo (same max-w and px) */}
        <div className="relative w-full max-w-[var(--container-wide)] mx-auto px-6 pt-16 pb-12 md:pt-20 md:pb-16 flex-1 flex flex-col justify-center">
          <div className="max-w-full lg:max-w-[72%]">
            {/* Logo */}
            <div className="mb-3 mt-2">
              <span className="text-2xl md:text-[2.25rem] font-bold font-display text-[var(--color-brand-400)]">e-kancelaria</span>
              <span className="text-2xl md:text-[2.25rem] font-bold font-display text-[var(--color-brand-gold)]">.app</span>
            </div>
            {/* Section label */}
            <p className="text-sm md:text-[1.2rem] font-semibold uppercase tracking-[0.08em] text-[var(--color-brand-gold)] mb-14">
              Kancelaria pomocy prawnej online
            </p>

            {/* Stable, server-rendered H1 for SEO. Visually hidden to preserve
                the rotating hero design, but fully readable by Googlebot. Keyword-rich. */}
            <h1 className="sr-only">
              Pomoc prawna online — pozew, nakaz zapłaty, rozwód, alimenty i analiza umów w całej Polsce. Gotowe pismo procesowe w 15 minut od 149 zł.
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
                href="/zgloszenie?pakiet=demo"
                onClick={() => trackFunnel("hero_cta_demo_clicked", { variant: "demo" })}
                className="inline-flex items-center px-7 py-3.5 rounded-[var(--radius-button)] border-2 border-[var(--color-brand-gold)]/60 text-[var(--color-brand-gold)] font-semibold text-base hover:bg-[var(--color-brand-gold)]/10 hover:border-[var(--color-brand-gold)] transition-all"
              >
                Wypróbuj Demo &mdash; 0 zł
              </Link>
            </div>
            <div className="mt-4 text-sm md:text-base text-[var(--color-text-light-secondary)] font-medium tracking-wide animate-fade-in">
              <span className="text-[var(--color-brand-gold)] font-bold">149 zł</span> — analiza{" "}
              <span className="text-[var(--color-brand-gold)]">&middot;</span>{" "}
              <span className="text-[var(--color-brand-gold)] font-bold">399 zł</span> — z gotowym pismem{" "}
              <span className="text-[var(--color-brand-gold)]">&middot;</span>{" "}
              w 15 min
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
