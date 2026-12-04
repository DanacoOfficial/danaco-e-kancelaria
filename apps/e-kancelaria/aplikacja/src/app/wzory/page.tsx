// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ChevronRight, FileText } from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import BreadcrumbJsonLd from "@/components/seo/BreadcrumbJsonLd";
import ZastrzezeniePrawne from "@/components/ZastrzezeniePrawne";
import { TloNaglowka } from "@/components/pomoc/ElementyPomocy";
import { WZORY, wzorPoSlugu } from "@/data/tresci";

const URL_STRONY = "https://e-kancelaria.app/wzory";

export const metadata: Metadata = {
  title: { absolute: "Wzory pism z instrukcją krok po kroku | e-kancelaria.app" },
  description:
    "Wzory pism do sądu i pism pozasądowych z instrukcją, jak przygotować je samodzielnie: sprzeciw od nakazu zapłaty, odpowiedź na wezwanie, pozew o alimenty i rozwód, spadek.",
  alternates: { canonical: URL_STRONY },
  robots: { index: true, follow: true },
  openGraph: {
    images: [{ url: "https://e-kancelaria.app/og-image.png", width: 1200, height: 630 }],
    title: "Wzory pism z instrukcją krok po kroku",
    description: "Jak przygotować pismo samodzielnie: kroki, terminy, opłaty i przykładowy wzór z objaśnieniami.",
    url: URL_STRONY,
    siteName: "e-kancelaria.app — Kancelaria pomocy prawnej online",
    locale: "pl_PL",
    type: "website",
  },
};

const GRUPY: { nazwa: string; opis: string; wzory: string[] }[] = [
  {
    nazwa: "Nakaz zapłaty i windykacja",
    opis: "Pisma, gdy ktoś żąda od Ciebie zapłaty: odpowiedź na wezwanie, środki zaskarżenia nakazu zapłaty i przywrócenie terminu.",
    wzory: ["odpowiedz-na-wezwanie-do-zaplaty", "sprzeciw-od-nakazu-zaplaty", "zarzuty-od-nakazu-zaplaty", "wniosek-o-przywrocenie-terminu"],
  },
  {
    nazwa: "Rodzina",
    opis: "Pozwy, w których rozstrzyga się o alimentach i o rozwodzie.",
    wzory: ["pozew-o-alimenty", "pozew-o-rozwod"],
  },
  {
    nazwa: "Praca",
    opis: "Odwołanie od wypowiedzenia umowy o pracę do sądu pracy, w terminie 21 dni od doręczenia wypowiedzenia.",
    wzory: ["odwolanie-od-wypowiedzenia-umowy-o-prace"],
  },
  {
    nazwa: "Spadki",
    opis: "Odrzucenie spadku w terminie sześciu miesięcy i stwierdzenie, kto odziedziczył.",
    wzory: ["oswiadczenie-o-odrzuceniu-spadku", "wniosek-o-stwierdzenie-nabycia-spadku"],
  },
];

export default function WzoryIndeks() {
  const wszystkie = GRUPY.flatMap((g) => g.wzory).filter((s) => wzorPoSlugu(s));
  const poza = WZORY.filter((w) => !wszystkie.includes(w.slug));
  return (
    <>
      <BreadcrumbJsonLd elementy={[{ name: "Wzory pism", url: "/wzory" }]} />
      <Navbar />
      <main id="main-content" tabIndex={-1}>
        <header className="relative pt-[112px] pb-14 overflow-hidden bg-[var(--color-bg-hero)]">
          <TloNaglowka />
          <div className="relative mx-auto max-w-[var(--container-wide)] px-6">
            <nav aria-label="Nawigacja okruszkowa" className="flex items-center gap-2 mb-8 text-sm">
              <Link href="/" className="inline-flex min-h-6 items-center text-[var(--color-text-light-muted)]">Strona główna</Link>
              <ChevronRight size={14} aria-hidden="true" className="text-[var(--color-text-light-muted)]" />
              <span aria-current="page" className="text-[var(--color-text-light-secondary)]">Wzory pism</span>
            </nav>
            <div className="max-w-3xl">
              <h1 className="text-4xl md:text-5xl font-bold font-display leading-[1.1] mb-6 text-[var(--color-text-light)]">
                Wzory pism z instrukcją, jak je przygotować samodzielnie
              </h1>
              <p className="text-lg leading-relaxed text-[var(--color-text-light-secondary)]">
                Przy każdym piśmie najpierw kroki: co ustalić, jak policzyć termin, co napisać i jak złożyć. Na końcu przykładowy wzór z objaśnieniami pól. To wzory ogólne, a nie pisma w Twojej sprawie; przepisy sprawdzono w bazie danaco-lex.
              </p>
            </div>
          </div>
        </header>
        <div className="mx-auto max-w-[var(--container-wide)] px-6 py-14 space-y-12">
          {GRUPY.map((g) => (
            <section key={g.nazwa} aria-labelledby={`grupa-${g.wzory[0]}`}>
              <h2 id={`grupa-${g.wzory[0]}`} className="text-2xl md:text-3xl font-bold font-display mb-2 text-[var(--color-text-primary)]">{g.nazwa}</h2>
              <p className="mb-5 max-w-3xl text-[var(--color-text-secondary)]">{g.opis}</p>
              <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {g.wzory.map((s) => {
                  const w = wzorPoSlugu(s);
                  if (!w) return null;
                  return (
                    <li key={w.slug}>
                      <Link
                        href={`/wzory/${w.slug}`}
                        className="group flex h-full flex-col rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-6 hover:border-[var(--color-brand-gold)] transition-colors"
                      >
                        <span className="flex items-center gap-2 mb-3 text-xs font-bold uppercase tracking-[0.12em] text-[var(--color-brand-gold-ink)]">
                          <FileText size={14} aria-hidden="true" />
                          Instrukcja i wzór
                        </span>
                        <span className="block font-semibold text-lg leading-snug text-[var(--color-text-primary)] group-hover:text-[var(--color-brand-primary)] transition-colors">{w.nazwa}</span>
                        <span className="mt-2 block flex-1 text-sm leading-relaxed text-[var(--color-text-secondary)]">{w.meta}</span>
                        <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--color-brand-primary)]">
                          Czytaj i zobacz wzór
                          <ArrowRight size={14} aria-hidden="true" />
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
          {poza.length > 0 && (
            <section aria-labelledby="grupa-inne">
              <h2 id="grupa-inne" className="text-2xl font-bold font-display mb-4 text-[var(--color-text-primary)]">Pozostałe</h2>
              <ul className="space-y-2">
                {poza.map((w) => (
                  <li key={w.slug}><Link href={`/wzory/${w.slug}`} className="inline-flex min-h-11 items-center font-semibold text-[var(--color-brand-primary)] underline underline-offset-2">{w.nazwa}</Link></li>
                ))}
              </ul>
            </section>
          )}
          <p className="max-w-3xl text-sm text-[var(--color-text-muted)]">
            Poradniki problemowe, w których znajdziesz te pisma w kontekście sytuacji, są w dziale{" "}
            <Link href="/porady" className="font-semibold text-[var(--color-brand-primary)] underline underline-offset-2">Porady prawne</Link>.
          </p>
        </div>
        <ZastrzezeniePrawne />
      </main>
      <Footer />
    </>
  );
}
