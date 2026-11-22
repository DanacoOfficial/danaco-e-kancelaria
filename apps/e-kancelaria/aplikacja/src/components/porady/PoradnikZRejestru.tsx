// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import Link from "next/link";
import { CheckCircle2, ChevronRight, Clock, Tag } from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import BreadcrumbJsonLd from "@/components/seo/BreadcrumbJsonLd";
import PomocPrawnaWMiescie from "@/components/seo/PomocPrawnaWMiescie";
import PrzepisyPoradnika from "@/components/seo/PrzepisyPoradnika";
import SekcjaFaq from "@/components/seo/SekcjaFaq";
import ZastrzezeniePrawne from "@/components/ZastrzezeniePrawne";
import PismoWPoradniku from "@/components/wzory/PismoWPoradniku";
import { TloNaglowka } from "@/components/pomoc/ElementyPomocy";
import { TEKST_STANU, ZRODLA } from "@/data/tresci/zrodla";
import type { PoradnikSprawy } from "@/data/tresci/poradniki";
import { articleSchema, faqPageSchema, jsonLdString } from "@/lib/schema";

const NAGLOWEK = "text-2xl md:text-3xl font-bold mt-14 mb-5 font-display text-[var(--color-text-primary)] scroll-mt-32";

const dataWeryfikacji = (zrodla: string[]): string =>
  zrodla.map((id) => ZRODLA[id]?.sprawdzono).filter(Boolean).sort().pop() ?? "2026-10-12";
const naPolski = (iso: string): string => iso.split("-").reverse().join(".");

/**
 * Poradnik sprawy zapisany jako dane (`data/tresci/poradniki.ts`): część A (problem) z tego komponentu,
 * części B i C (jak przygotować pismo, wzór) z `PismoWPoradniku`. Układ wzorowany na poradniku parkingowym.
 */
export default function PoradnikZRejestru({ poradnik: p }: { poradnik: PoradnikSprawy }) {
  const url = `/porady/${p.slug}`;
  const wszystkieZrodla = [...p.krotkaOdpowiedz.zrodla, ...p.sekcje.flatMap((s) => s.zrodla), ...p.faq.flatMap((f) => f.zrodla)];
  const zweryfikowano = dataWeryfikacji(wszystkieZrodla);
  const faq = faqPageSchema(p.faq.map((f) => ({ question: f.q, answer: f.a })));
  const artykul = articleSchema({
    headline: p.h1,
    description: p.meta,
    url,
    datePublished: `${zweryfikowano}T00:00:00.000Z`,
    dateModified: `${zweryfikowano}T00:00:00.000Z`,
  });

  return (
    <>
      <BreadcrumbJsonLd elementy={[{ name: "Porady prawne", url: "/porady" }, { name: p.nazwa, url }]} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(artykul) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(faq) }} />
      <Navbar />
      <main id="main-content" tabIndex={-1}>
        <header className="relative pt-[112px] pb-14 overflow-hidden bg-[var(--color-bg-hero)]">
          <TloNaglowka />
          <div className="relative mx-auto max-w-[var(--container-wide)] px-6">
            <nav aria-label="Nawigacja okruszkowa" className="flex flex-wrap items-center gap-2 mb-8 text-sm">
              <Link href="/" className="inline-flex min-h-6 items-center text-[var(--color-text-light-muted)]">Strona główna</Link>
              <ChevronRight size={14} aria-hidden="true" className="text-[var(--color-text-light-muted)]" />
              <Link href="/porady" className="inline-flex min-h-6 items-center text-[var(--color-text-light-muted)]">Porady prawne</Link>
              <ChevronRight size={14} aria-hidden="true" className="text-[var(--color-text-light-muted)]" />
              <span aria-current="page" className="text-[var(--color-text-light-secondary)]">{p.nazwa}</span>
            </nav>
            <div className="max-w-3xl">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mb-6">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[var(--color-brand-gold-muted)] text-[var(--color-brand-gold)]">
                  <Tag size={12} aria-hidden="true" />
                  Poradnik · instrukcja · wzór pisma
                </span>
                <span className="flex items-center gap-1.5 text-sm text-[var(--color-text-light-muted)]">
                  <Clock size={14} aria-hidden="true" />
                  {p.czytanie}
                </span>
              </div>
              <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold font-display leading-[1.1] mb-6 text-[var(--color-text-light)]">{p.h1}</h1>
              <p className="text-lg leading-relaxed text-[var(--color-text-light-secondary)]">{p.lead}</p>
              <p className="mt-5 text-sm text-[var(--color-text-light-muted)]">
                Stan prawny: {TEKST_STANU}. Przepisy i terminy z tego poradnika sprawdzono {naPolski(zweryfikowano)}.
              </p>
            </div>
          </div>
        </header>

        <article className="mx-auto max-w-3xl px-6 py-12">
          <nav aria-label="W tym poradniku" className="mb-10 rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-5">
            <p className="text-xs font-bold uppercase tracking-[0.12em] mb-2 text-[var(--color-brand-gold-ink)]">W tym poradniku</p>
            <ol className="grid gap-1 text-sm sm:grid-cols-2">
              {[...p.sekcje.map((s) => [s.id, s.naglowek]), ["pismo-krok-po-kroku", "Jak przygotować pismo krok po kroku"], ["wzor", "Przykładowy wzór pisma"]].map(([id, et], i) => (
                <li key={id}>
                  <a href={`#${id}`} className="inline-flex min-h-6 items-start gap-2 text-[var(--color-text-secondary)] hover:text-[var(--color-brand-primary)]">
                    <span className="shrink-0 w-5 h-5 rounded-full text-xs flex items-center justify-center font-semibold bg-[var(--color-brand-50)] text-[var(--color-brand-primary)]">{i + 1}</span>
                    <span className="leading-snug">{et}</span>
                  </a>
                </li>
              ))}
            </ol>
          </nav>

          <div className="mb-10 flex gap-4 rounded-[var(--radius-card)] border-l-4 border-l-[var(--color-brand-primary)] bg-[var(--color-bg-card)] p-6">
            <CheckCircle2 size={24} aria-hidden="true" className="mt-0.5 shrink-0 text-[var(--color-brand-primary)]" />
            <div>
              <p className="font-semibold mb-2 text-[var(--color-text-primary)]">Krótka odpowiedź</p>
              <p className="text-base leading-relaxed text-[var(--color-text-secondary)]">{p.krotkaOdpowiedz.tekst}</p>
            </div>
          </div>

          {p.sekcje.map((s) => (
            <section key={s.id} aria-labelledby={s.id}>
              <h2 id={s.id} className={NAGLOWEK}>{s.naglowek}</h2>
              {s.akapity.map((a) => (
                <p key={a} className="mb-4 text-lg leading-relaxed text-[var(--color-text-primary)]">{a}</p>
              ))}
              {s.punkty && (
                <ul className="list-disc ml-6 mb-4 space-y-2 text-[var(--color-text-secondary)]">
                  {s.punkty.map((x) => (<li key={x}>{x}</li>))}
                </ul>
              )}
            </section>
          ))}
        </article>

        <PismoWPoradniku slug={p.slug} />
        <PomocPrawnaWMiescie kategoria={p.kategoria} />
        <SekcjaFaq pytania={faq.mainEntity} />
      </main>
      <ZastrzezeniePrawne />
      <PrzepisyPoradnika slug={p.slug} />
      <Footer />
    </>
  );
}
