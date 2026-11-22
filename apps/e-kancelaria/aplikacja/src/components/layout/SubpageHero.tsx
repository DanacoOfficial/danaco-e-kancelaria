// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import ObrazTla from "@/components/ui/ObrazTla";

export type SubpageHeroVariant = "photo" | "flat";

interface Breadcrumb {
  label: string;
  href?: string;
}

interface SubpageHeroProps {
  variant: SubpageHeroVariant;
  /** Ścieżka okruszków, ostatni element = bieżąca strona */
  breadcrumbs: Breadcrumb[];
  label?: string;
  title: React.ReactNode;
  description?: string;
  /**
   * Zdjęcie tła dla wariantu "photo".
   * Domyślnie wspólne tło z wariantami AVIF/WebP (ObrazTla).
   * Możesz nadpisać per podstrona: image="/cennik-bg.jpg"
   */
  image?: string;
}

export default function SubpageHero({
  variant,
  breadcrumbs,
  label,
  title,
  description,
  image,
}: SubpageHeroProps) {

  /* ── Wariant A: wąski foto-header ~45vh ──────────────────────── */
  if (variant === "photo") {
    return (
      <section
        className="relative flex flex-col overflow-hidden"
        style={{ minHeight: "clamp(340px, 45vh, 560px)" }}
      >
        {/* Zdjęcie tła */}
        {image ? (
          <div
            className="absolute inset-0 bg-cover bg-center bg-no-repeat"
            style={{ backgroundImage: `url('${image}')` }}
          />
        ) : (
          // Sekcja ma ok. 45vh: na telefonie obraz wypełnia ją w poziomie z zapasem ~1,5×.
          <ObrazTla priorytet rozmiary="(max-width: 767px) 150vw, 100vw" />
        )}

        {/*
          Nakładka — jaśniejsza niż na stronie głównej:
          - strona główna: from-95% / via-85% / to-60%
          - podstrony:     from-80% / via-60% / to-35%
          Efekt: zdjęcie bardziej "oddycha", front wyraźnie jaśniejszy
        */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#0c1f14]/80 via-[#0c1f14]/60 to-[#0c1f14]/35" />

        {/* Delikatna złota linia w górnej krawędzi */}
        <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-[var(--color-brand-gold)]/25 to-transparent" />

        {/* Treść — wyrównana do dołu */}
        <div className="relative w-full max-w-[var(--container-wide)] mx-auto px-6 flex-1 flex flex-col justify-end pb-12 pt-20 lg:pt-32">

          {/* Breadcrumb */}
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-[var(--color-text-light-muted)] mb-4">
            {breadcrumbs.map((crumb, i) => (
              <span key={i} className="flex items-center gap-1.5">
                {i > 0 && <ChevronRight size={10} className="opacity-35" />}
                {crumb.href ? (
                  <Link
                    href={crumb.href}
                    className="hover:text-[var(--color-text-light)] transition-colors"
                  >
                    {crumb.label}
                  </Link>
                ) : (
                  <span className="text-[var(--color-brand-gold)] font-medium">
                    {crumb.label}
                  </span>
                )}
              </span>
            ))}
          </nav>

          {/* Label */}
          {label && (
            <div className="flex items-center gap-3 mb-3">
              <div className="w-8 h-px bg-[var(--color-brand-gold)]/60" />
              <p className="text-xs font-bold uppercase tracking-[0.12em] text-[var(--color-brand-gold)]">
                {label}
              </p>
            </div>
          )}

          {/* Tytuł */}
          <h1
            className="text-4xl md:text-5xl lg:text-6xl font-bold leading-[1.05] text-[var(--color-text-light)] mb-3 max-w-3xl font-display"
          >
            {title}
          </h1>

          {/* Opis */}
          {description && (
            <p className="text-base md:text-lg text-[var(--color-text-light-secondary)] max-w-2xl leading-relaxed">
              {description}
            </p>
          )}
        </div>

        {/* Dolna złota linia */}
        <div className="relative h-px bg-gradient-to-r from-transparent via-[var(--color-brand-gold)]/25 to-transparent" />
      </section>
    );
  }

  /* ── Wariant B: płaski jasny nagłówek ────────────────────────── */
  return (
    <section className="bg-[var(--color-bg-page)] border-b border-[var(--color-border-subtle)] pt-20 lg:pt-32 pb-10 lg:pb-14">
      <div className="mx-auto max-w-[var(--container-wide)] px-6">

        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-[var(--color-text-muted)] mb-5">
          {breadcrumbs.map((crumb, i) => (
            <span key={i} className="flex items-center gap-1.5">
              {i > 0 && <ChevronRight size={10} className="opacity-40" />}
              {crumb.href ? (
                <Link
                  href={crumb.href}
                  className="hover:text-[var(--color-brand-primary)] transition-colors"
                >
                  {crumb.label}
                </Link>
              ) : (
                <span className="text-[var(--color-brand-primary)] font-medium">
                  {crumb.label}
                </span>
              )}
            </span>
          ))}
        </nav>

        <div className="flex items-center gap-3 mb-3">
          <div className="w-10 h-px bg-[var(--color-brand-gold)]" />
          {label && (
            <span className="text-sm font-semibold uppercase tracking-[0.1em] text-[var(--color-brand-gold-ink)]">
              {label}
            </span>
          )}
        </div>

        <h1
          className="text-5xl md:text-6xl lg:text-7xl font-bold leading-[1.05] text-[var(--color-text-primary)] mb-4 max-w-3xl font-display"
        >
          {title}
        </h1>

        {description && (
          <p className="text-xl text-[var(--color-text-secondary)] max-w-xl leading-relaxed">
            {description}
          </p>
        )}
      </div>
    </section>
  );
}
