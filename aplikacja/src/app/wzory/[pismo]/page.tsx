import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AlertTriangle, ArrowRight, BookOpen, ChevronRight, Scale } from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import BreadcrumbJsonLd from "@/components/seo/BreadcrumbJsonLd";
import SekcjaFaq from "@/components/seo/SekcjaFaq";
import ZastrzezeniePrawne from "@/components/ZastrzezeniePrawne";
import { TloNaglowka } from "@/components/pomoc/ElementyPomocy";
import WzorTekst from "@/components/wzory/WzorTekst";
import PanelUslugi from "@/components/wzory/PanelUslugi";
import { WZORY, wzorPoSlugu } from "@/data/tresci";
import { stronaPomocy } from "@/data/landing-pomoc";
import { NAZWY_AKTOW, TEKST_STANU, ZRODLA } from "@/data/tresci/zrodla";
import { PORADY } from "@/data/porady";
import { articleSchema, faqPageSchema, jsonLdString } from "@/lib/schema";

export const dynamicParams = false;

export function generateStaticParams(): Array<{ pismo: string }> {
  return WZORY.map((w) => ({ pismo: w.slug }));
}

type PageProps = { params: Promise<{ pismo: string }> };

const MARKA = " | e-kancelaria.app";
const tytulZMarka = (tytul: string): string => (tytul.length + MARKA.length <= 60 ? tytul + MARKA : tytul);

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { pismo } = await params;
  const w = wzorPoSlugu(pismo);
  if (!w) return {};
  const url = `https://e-kancelaria.app/wzory/${w.slug}`;
  return {
    title: { absolute: tytulZMarka(w.title) },
    description: w.meta,
    alternates: { canonical: url },
    robots: { index: true, follow: true },
    openGraph: {
      images: [{ url: "https://e-kancelaria.app/og-image.png", width: 1200, height: 630 }],
      title: w.title,
      description: w.meta,
      url,
      siteName: "e-kancelaria.app — Kancelaria pomocy prawnej online",
      locale: "pl_PL",
      type: "article",
    },
  };
}

const NAGLOWEK = "text-2xl md:text-3xl font-bold mt-14 mb-5 font-display text-[var(--color-text-primary)] scroll-mt-32";

/** Data odczytu źródeł w bazie danaco-lex jest datą ostatniej weryfikacji treści. */
const dataWeryfikacji = (zrodla: string[]): string =>
  zrodla.map((id) => ZRODLA[id]?.sprawdzono).filter(Boolean).sort().pop() ?? "2026-10-12";

const naPolski = (iso: string): string => iso.split("-").reverse().join(".");

export default async function StronaWzoru({ params }: PageProps) {
  const { pismo } = await params;
  const w = wzorPoSlugu(pismo);
  if (!w) notFound();

  const temat = stronaPomocy(w.pomoc);
  const zweryfikowano = dataWeryfikacji(w.zrodla);
  const url = `/wzory/${w.slug}`;
  const faq = faqPageSchema(w.faq.map((f) => ({ question: f.q, answer: f.a })));
  const artykul = articleSchema({
    headline: w.h1,
    description: w.meta,
    url,
    datePublished: `${zweryfikowano}T00:00:00.000Z`,
    dateModified: `${zweryfikowano}T00:00:00.000Z`,
  });
  const jakPrzygotowac = {
    "@context": "https://schema.org",
    "@type": "HowTo",
    name: `Jak samodzielnie przygotować: ${w.nazwa.toLowerCase()}`,
    description: w.meta,
    step: w.kroki.map((k, i) => ({ "@type": "HowToStep", position: i + 1, name: k.tytul, text: k.opis })),
  };
  const poradniki = w.poradniki.map((s) => PORADY.find((p) => p.slug === s)).filter((p): p is NonNullable<typeof p> => Boolean(p));
  const inneWzory = WZORY.filter((x) => x.slug !== w.slug && x.poradniki.some((p) => w.poradniki.includes(p))).slice(0, 4);
  const zrodlaStrony = [...new Set(w.zrodla)].map((id) => ZRODLA[id]).filter(Boolean);

  return (
    <>
      <BreadcrumbJsonLd elementy={[{ name: "Wzory pism", url: "/wzory" }, { name: w.nazwa, url }]} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(artykul) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(jakPrzygotowac) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(faq) }} />
      <Navbar />
      <main id="main-content" tabIndex={-1}>
        <header className="relative pt-[112px] pb-14 overflow-hidden bg-[var(--color-bg-hero)]">
          <TloNaglowka />
          <div className="relative mx-auto max-w-[var(--container-wide)] px-6">
            <nav aria-label="Nawigacja okruszkowa" className="flex flex-wrap items-center gap-2 mb-8 text-sm">
              <Link href="/" className="inline-flex min-h-6 items-center text-[var(--color-text-light-muted)]">Strona główna</Link>
              <ChevronRight size={14} aria-hidden="true" className="text-[var(--color-text-light-muted)]" />
              <Link href="/wzory" className="inline-flex min-h-6 items-center text-[var(--color-text-light-muted)]">Wzory pism</Link>
              <ChevronRight size={14} aria-hidden="true" className="text-[var(--color-text-light-muted)]" />
              <span aria-current="page" className="text-[var(--color-text-light-secondary)]">{w.nazwa}</span>
            </nav>
            <div className="max-w-3xl">
              <p className="mb-5 inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[var(--color-brand-gold-muted)] text-[var(--color-brand-gold)]">
                <Scale size={13} aria-hidden="true" />
                Instrukcja i wzór pisma
              </p>
              <h1 className="text-4xl md:text-5xl font-bold font-display leading-[1.1] mb-6 text-[var(--color-text-light)]">{w.h1}</h1>
              <p className="text-lg leading-relaxed text-[var(--color-text-light-secondary)]">{w.lead}</p>
              {temat && (
                <p className="mt-4 text-base leading-relaxed text-[var(--color-text-light-secondary)]">
                  e-kancelaria.app — Kancelaria pomocy prawnej online: analiza sprawy i projekt pisma w PDF.{" "}
                  <Link href={`/pomoc/${temat.slug}`} className="underline underline-offset-2 text-[var(--color-brand-gold)]">{temat.title}</Link>
                </p>
              )}
              <p className="mt-5 text-sm text-[var(--color-text-light-muted)]">
                Stan prawny: {TEKST_STANU}. Przepisy i terminy z tej strony sprawdzono {naPolski(zweryfikowano)}.
              </p>
            </div>
          </div>
        </header>

        <article className="mx-auto max-w-3xl px-6 pb-8">
          <nav aria-label="Na tej stronie" className="mt-10 rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-5">
            <p className="text-xs font-bold uppercase tracking-[0.12em] mb-2 text-[var(--color-brand-gold-ink)]">Na tej stronie</p>
            <ol className="grid gap-1 text-sm sm:grid-cols-2">
              {[["karta", "Najważniejsze informacje"], ["krok-po-kroku", "Jak przygotować pismo krok po kroku"], ["wzor", "Przykładowy wzór z objaśnieniami"], ["bledy", "Najczęstsze błędy"], ["dalej", "Co dalej"], ["podstawa", "Podstawa prawna"]].map(([id, et], i) => (
                <li key={id}>
                  <a href={`#${id}`} className="inline-flex min-h-6 items-center gap-2 text-[var(--color-text-secondary)] hover:text-[var(--color-brand-primary)]">
                    <span className="shrink-0 w-5 h-5 rounded-full text-xs flex items-center justify-center font-semibold bg-[var(--color-brand-50)] text-[var(--color-brand-primary)]">{i + 1}</span>
                    {et}
                  </a>
                </li>
              ))}
            </ol>
          </nav>

          <h2 id="karta" className={NAGLOWEK}>Najważniejsze informacje o tym piśmie</h2>
          <dl className="divide-y divide-[var(--color-border-subtle)] rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)]">
            {w.karta.map((k) => (
              <div key={k.etykieta} className="grid gap-1 p-4 sm:grid-cols-[9rem_1fr] sm:gap-4">
                <dt className="text-sm font-semibold text-[var(--color-text-primary)]">{k.etykieta}</dt>
                <dd className="text-[var(--color-text-secondary)] leading-relaxed">{k.wartosc}</dd>
              </div>
            ))}
          </dl>

          <h2 id="krok-po-kroku" className={NAGLOWEK}>Jak przygotować pismo samodzielnie, krok po kroku</h2>
          <ol className="space-y-5">
            {w.kroki.map((k, i) => (
              <li key={k.tytul} className="flex gap-4">
                <span aria-hidden="true" className="shrink-0 w-8 h-8 rounded-full bg-[var(--color-brand-primary)] text-white font-semibold text-sm flex items-center justify-center">{i + 1}</span>
                <div>
                  <h3 className="font-semibold mb-1 text-[var(--color-text-primary)]">{k.tytul}</h3>
                  <p className="text-[var(--color-text-secondary)] leading-relaxed">{k.opis}</p>
                </div>
              </li>
            ))}
          </ol>

          <PanelUslugi wzor={w} poziom={2} />

          <h2 id="wzor" className={NAGLOWEK}>Przykładowy wzór z objaśnieniami</h2>
          <p className="mb-4 text-sm leading-relaxed text-[var(--color-text-muted)]">
            To wzór ogólny z fikcyjnymi albo pustymi danymi. Wyróżnione pola uzupełniasz własnymi faktami; wzór nie jest pismem w Twojej sprawie i nie ma pliku do pobrania. Zachowaj numery pól, gdy będziesz czytać objaśnienia poniżej.
          </p>
          <WzorTekst wiersze={w.wzor} />
          <h3 className="mt-8 mb-3 text-lg font-semibold text-[var(--color-text-primary)]">Objaśnienia pól</h3>
          <dl className="space-y-3">
            {w.pola.map((p) => (
              <div key={p.n} className="rounded-xl border border-[var(--color-border-subtle)] p-4">
                <dt className="font-semibold text-[var(--color-text-primary)]">
                  <span aria-hidden="true" className="mr-2 inline-flex w-6 h-6 items-center justify-center rounded-full text-xs bg-[var(--color-brand-gold)]/[0.16] text-[var(--color-brand-gold-ink)]">{p.n}</span>
                  Pole {p.n}: {p.nazwa}
                </dt>
                <dd className="mt-1 text-[var(--color-text-secondary)] leading-relaxed">{p.objasnienie}</dd>
              </div>
            ))}
          </dl>

          <h2 id="bledy" className={NAGLOWEK}>Najczęstsze błędy</h2>
          <ul className="space-y-3">
            {w.bledy.map((b) => (
              <li key={b.tekst} className="flex items-start gap-3 text-[var(--color-text-secondary)] leading-relaxed">
                <AlertTriangle size={18} aria-hidden="true" className="mt-1 shrink-0 text-[var(--color-warning)]" />
                <span>{b.tekst}</span>
              </li>
            ))}
          </ul>

          <h2 id="dalej" className={NAGLOWEK}>Co dalej</h2>
          <ul className="list-disc ml-6 space-y-2 text-[var(--color-text-secondary)] leading-relaxed">
            {w.coDalej.map((c) => (<li key={c.tekst}>{c.tekst}</li>))}
          </ul>
          <p className="mt-4 text-sm text-[var(--color-text-muted)]">Nie przewidujemy wyniku sprawy; zapewniamy rzetelną analizę dokumentów i jasny plan kroków.</p>

          <h2 id="podstawa" className={NAGLOWEK}>Podstawa prawna</h2>
          <p className="mb-3 text-sm text-[var(--color-text-muted)]">
            Przepisy podane na tej stronie sprawdzono w bazie danaco-lex ({TEKST_STANU}). Wzór opracowano na podstawie wymogów formalnych wynikających z wymienionych przepisów; nie jest wzorem urzędowym.
          </p>
          <ul className="grid gap-2 sm:grid-cols-2 text-sm">
            {zrodlaStrony.map((s) => (
              <li key={`${s.akt}-${s.numer}`} className="rounded-lg border border-[var(--color-border-subtle)] p-3">
                <span className="block font-semibold text-[var(--color-text-primary)]">art. {s.numer} {s.akt}</span>
                <span className="block text-[var(--color-text-muted)]">{NAZWY_AKTOW[s.akt]}, brzmienie od {naPolski(s.obowiazujeOd)}</span>
              </li>
            ))}
          </ul>

          <section aria-label="Zobacz też" className="mt-12 rounded-[var(--radius-card)] border border-[var(--color-border-subtle)] p-6">
            <h2 className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--color-brand-primary)] mb-3">Zobacz też</h2>
            <ul className="grid gap-2 sm:grid-cols-2">
              {poradniki.map((p) => (
                <li key={p.slug}>
                  <Link href={`/porady/${p.slug}`} className="flex h-full items-start gap-2 rounded-xl border border-[var(--color-border)] p-3.5 hover:border-[var(--color-brand-gold)] transition-colors">
                    <BookOpen size={16} aria-hidden="true" className="mt-0.5 shrink-0 text-[var(--color-brand-primary)]" />
                    <span className="text-sm font-semibold text-[var(--color-brand-primary)]">Poradnik: {p.tytul}</span>
                  </Link>
                </li>
              ))}
              {inneWzory.map((x) => (
                <li key={x.slug}>
                  <Link href={`/wzory/${x.slug}`} className="flex h-full items-start gap-2 rounded-xl border border-[var(--color-border)] p-3.5 hover:border-[var(--color-brand-gold)] transition-colors">
                    <ArrowRight size={16} aria-hidden="true" className="mt-0.5 shrink-0 text-[var(--color-brand-primary)]" />
                    <span className="text-sm font-semibold text-[var(--color-brand-primary)]">Wzór: {x.nazwa}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </article>
        <SekcjaFaq pytania={faq.mainEntity} />
        <ZastrzezeniePrawne />
      </main>
      <Footer />
    </>
  );
}
