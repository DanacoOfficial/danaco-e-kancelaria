// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AlertTriangle, ArrowRight, BookOpen, CheckCircle2, Clock, Tag } from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import BreadcrumbJsonLd from "@/components/seo/BreadcrumbJsonLd";
import SekcjaFaq from "@/components/seo/SekcjaFaq";
import AnimacjaMarki from "@/components/media/AnimacjaMarki";
import { OdsylaczPomiaru, ZdarzenieWejscia } from "@/components/pomoc/PomiarStronyPomocy";
import { ANIMACJA_TEMATU, OkruszekPomocy, PasekZaufania, TloNaglowka, IkonaTematu } from "@/components/pomoc/ElementyPomocy";
import { CENA_ANALIZY, CENA_PISMA, POMOC_WSPOLNE, POMOC_WZORY, STRONY_POMOCY, adresKreatoraPomocy, stronaPomocy } from "@/data/landing-pomoc";
import { wzorPoSlugu } from "@/data/tresci";
import { DopisekNetto } from "@/components/ui/CenaNetto";
import { PORADY } from "@/data/porady";
import { faqPageSchema, jsonLdString } from "@/lib/schema";
import { HASLO_CZASU_ANALIZY } from "@/data/czas-realizacji";

export const dynamicParams = false;

export function generateStaticParams(): Array<{ temat: string }> {
  return STRONY_POMOCY.map((s) => ({ temat: s.slug }));
}

type PageProps = { params: Promise<{ temat: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { temat } = await params;
  const s = stronaPomocy(temat);
  if (!s) return {};
  const url = `https://e-kancelaria.app/pomoc/${s.slug}`;
  return {
    // Marka w tytule tylko wtedy, gdy całość mieści się w 60 znakach wyniku wyszukiwania.
    title: { absolute: tytulZMarka(s.title) },
    description: s.meta,
    alternates: { canonical: url },
    robots: { index: true, follow: true },
    openGraph: {
      images: [{ url: "https://e-kancelaria.app/og-image.png", width: 1200, height: 630 }],
      title: `${s.title} | e-kancelaria.app`,
      description: s.meta,
      url,
      siteName: "e-kancelaria.app — Kancelaria pomocy prawnej online",
      locale: "pl_PL",
      type: "website",
    },
  };
}

const MARKA = " | e-kancelaria.app";
const tytulZMarka = (tytul: string): string => (tytul.length + MARKA.length <= 60 ? tytul + MARKA : tytul);

const PRZYCISK_GLOWNY =
  "inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-[var(--radius-button)] bg-[var(--color-brand-primary)] text-white font-semibold hover:bg-[var(--color-brand-primary-hover)] transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-brand-gold)]";
const PRZYCISK_DRUGI =
  "inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-[var(--radius-button)] border border-[var(--color-border-default)] text-[var(--color-text-primary)] font-semibold hover:border-[var(--color-brand-gold)] transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-brand-gold)]";
const PRZYCISK_ZLOTY =
  "flex items-center justify-center gap-2 w-full px-5 py-3 rounded-[var(--radius-button)] bg-[var(--color-brand-gold-dark)] text-white text-sm font-semibold hover:bg-[var(--color-brand-gold-darker)] transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-brand-gold)]";
const NAGLOWEK_SEKCJI = "text-3xl md:text-4xl font-bold font-display mb-5 text-[var(--color-text-primary)]";

function Lista({ punkty }: { punkty: string[] }) {
  return (
    <ul className="space-y-2.5">
      {punkty.map((p) => (
        <li key={p} className="flex items-start gap-2.5 text-base leading-relaxed text-[var(--color-text-secondary)]">
          <CheckCircle2 size={18} className="mt-1 shrink-0 text-[var(--color-brand-primary)]" aria-hidden="true" />
          <span>{p}</span>
        </li>
      ))}
    </ul>
  );
}

export default async function StronaTematu({ params }: PageProps) {
  const { temat } = await params;
  const s = stronaPomocy(temat);
  if (!s) notFound();

  const kreator = adresKreatoraPomocy(s.topic, s.podtyp);
  const poradnik = s.poradnik ? PORADY.find((p) => p.slug === s.poradnik) : undefined;
  const wzor = POMOC_WZORY[s.slug] ? wzorPoSlugu(POMOC_WZORY[s.slug]) : undefined;
  const faq = faqPageSchema(s.faq.map(([question, answer]) => ({ question, answer })));
  const animacja = ANIMACJA_TEMATU[s.slug];
  const spis = [
    { id: "dla-kogo", etykieta: "Dla kogo jest ta strona" },
    ...(s.termin ? [{ id: "termin", etykieta: "Termin" }] : []),
    { id: "raport", etykieta: "Co dostajesz w raporcie" },
    { id: "jak-to-dziala", etykieta: "Jak to działa" },
    { id: "faq", etykieta: "Najczęstsze pytania" },
  ];

  return (
    <>
      <BreadcrumbJsonLd elementy={[{ name: "Pomoc", url: "/pomoc" }, { name: s.nazwa, url: `/pomoc/${s.slug}` }]} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(faq) }} />
      <ZdarzenieWejscia temat={s.slug} />
      <Navbar />
      <main id="main-content" tabIndex={-1}>
        <header className="relative pt-[112px] pb-14 overflow-hidden bg-[var(--color-bg-hero)]">
          <TloNaglowka />
          <div className="relative mx-auto max-w-[var(--container-wide)] px-6">
            <OkruszekPomocy biezaca={s.nazwa} />
            <div className="max-w-3xl">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mb-6">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[var(--color-brand-gold-muted)] text-[var(--color-brand-gold)]">
                  <IkonaTematu slug={s.slug} size={13} aria-hidden="true" />
                  {s.nazwa}
                </span>
                <span className="flex items-center gap-1.5 text-sm text-[var(--color-text-light-muted)]">
                  <Clock size={14} aria-hidden="true" />
                  {HASLO_CZASU_ANALIZY}
                </span>
                <span className="flex items-center gap-1.5 text-sm text-[var(--color-text-light-muted)]">
                  <Tag size={14} aria-hidden="true" />
                  <span>{POMOC_WSPOLNE.cena}<DopisekNetto /></span>
                </span>
              </div>
              <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold font-display leading-[1.1] mb-6 text-[var(--color-text-light)]">
                {s.h1}
              </h1>
              {/* Strona docelowa reklam: na telefonie (390 px) przycisk do pytań kreatora stoi zaraz pod H1, wstęp pod nim. */}
              <div className="flex flex-col">
              <p className="order-2 sm:order-1 mt-6 sm:mt-0 text-lg leading-relaxed text-[var(--color-text-light-secondary)]">{s.lead}</p>
              <div className="order-1 sm:order-2 flex flex-wrap gap-3 sm:mt-8">
                <OdsylaczPomiaru href={kreator} temat={s.slug} ctaId="hero" className={PRZYCISK_GLOWNY}>
                  {POMOC_WSPOLNE.ctaGlowne}
                  <ArrowRight size={18} aria-hidden="true" />
                </OdsylaczPomiaru>
                <OdsylaczPomiaru
                  href="/przyklad-analizy"
                  temat={s.slug}
                  ctaId="przyklad"
                  className={`${PRZYCISK_DRUGI} bg-[var(--color-bg-surface)]`}
                >
                  {POMOC_WSPOLNE.ctaDrugie}
                </OdsylaczPomiaru>
              </div>
              </div>
            </div>
          </div>
        </header>
        <PasekZaufania />

        <div className="pt-16 pb-2">
          <div className="mx-auto max-w-[var(--container-wide)] px-6">
            <div className="flex flex-col lg:flex-row gap-12 lg:gap-16">
              <article className="flex-1 min-w-0 max-w-3xl">
                <section id="dla-kogo" className="mb-12 scroll-mt-32">
                  <h2 className={NAGLOWEK_SEKCJI}>Ta strona jest dla Ciebie, jeśli</h2>
                  <Lista punkty={s.dla} />
                </section>

                {s.termin && (
                  <section
                    id="termin"
                    aria-labelledby="ramka-termin"
                    className="mb-12 scroll-mt-32 flex gap-4 p-5 rounded-xl border bg-[var(--color-brand-gold)]/[0.06] border-[var(--color-gold-alpha-35)]"
                  >
                    <AlertTriangle size={22} className="shrink-0 mt-0.5 text-[var(--color-brand-gold-ink)]" aria-hidden="true" />
                    <div>
                      <h2 id="ramka-termin" className="font-semibold text-base mb-1 text-[var(--color-text-primary)]">
                        Termin
                      </h2>
                      <p className="text-base leading-relaxed text-[var(--color-text-secondary)]">{s.termin}</p>
                    </div>
                  </section>
                )}

                <section id="raport" className="mb-12 scroll-mt-32">
                  <h2 className={NAGLOWEK_SEKCJI}>Co dostajesz w raporcie</h2>
                  <Lista punkty={s.dostajesz} />
                  {s.ctaDodatkowe && (
                    <OdsylaczPomiaru
                      href={adresKreatoraPomocy(s.ctaDodatkowe.topic, s.ctaDodatkowe.podtyp)}
                      temat={s.slug}
                      ctaId="dodatkowy"
                      className={`${PRZYCISK_DRUGI} mt-6`}
                    >
                      {s.ctaDodatkowe.etykieta}
                      <ArrowRight size={18} aria-hidden="true" />
                    </OdsylaczPomiaru>
                  )}
                  {animacja && <AnimacjaMarki animacja={animacja} />}
                  {poradnik && (
                    <p className="text-base text-[var(--color-text-secondary)]">
                      Więcej w poradniku:{" "}
                      <Link
                        href={`/porady/${poradnik.slug}`}
                        className="inline-block py-0.5 font-semibold text-[var(--color-brand-primary)] underline underline-offset-2"
                      >
                        {poradnik.tytul}
                      </Link>
                    </p>
                  )}
                </section>

                <section id="jak-to-dziala" className="scroll-mt-32">
                  <h2 className={NAGLOWEK_SEKCJI}>Jak to działa</h2>
                  <ol className="space-y-4">
                    {POMOC_WSPOLNE.kroki.map(([tytul, opis], i) => (
                      <li
                        key={tytul}
                        className="flex gap-5 p-5 rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)]"
                      >
                        <span
                          aria-hidden="true"
                          className="w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold shrink-0 bg-[var(--color-brand-50)] text-[var(--color-brand-primary)]"
                        >
                          {String(i + 1).padStart(2, "0")}
                        </span>
                        <span>
                          <span className="block font-semibold text-base mb-1 text-[var(--color-text-primary)]">{tytul}</span>
                          <span className="block text-sm leading-relaxed text-[var(--color-text-secondary)]">{opis}</span>
                        </span>
                      </li>
                    ))}
                  </ol>
                </section>
              </article>

              <aside className="lg:w-72 shrink-0" aria-label="Zamów analizę">
                <div className="lg:sticky lg:top-32 space-y-6">
                  <div className="rounded-2xl p-6 border-2 bg-[var(--color-bg-hero)] border-[var(--color-gold-alpha-35)]">
                    <div className="flex items-center gap-2 mb-3 text-[var(--color-brand-gold)]">
                      <span aria-hidden="true" className="w-5 h-px bg-[var(--color-brand-gold)]" />
                      <span className="text-xs font-bold uppercase tracking-[0.12em]">Działaj teraz</span>
                    </div>
                    <h2 className="text-xl font-bold font-display mb-3 leading-snug text-[var(--color-text-light)]">
                      {s.nazwa}: opisz sprawę online
                    </h2>
                    <p className="text-sm leading-relaxed mb-5 text-[var(--color-text-light-secondary)]">
                      {POMOC_WSPOLNE.cena}<DopisekNetto />, z projektem pisma od {CENA_PISMA} zł<DopisekNetto />. Kwotę VAT i cenę brutto zobaczysz przed zamówieniem.
                    </p>
                    <OdsylaczPomiaru href={kreator} temat={s.slug} ctaId="panel" className={PRZYCISK_ZLOTY}>
                      {POMOC_WSPOLNE.ctaGlowne}
                      <ArrowRight size={15} aria-hidden="true" />
                    </OdsylaczPomiaru>
                    <ul className="mt-4 pt-4 border-t border-white/10 space-y-1.5">
                      {["Wynik zwykle do 15 minut", "Raport PDF z podstawami prawnymi", "Sprawa bez konta usuwana po 30 dniach"].map((p) => (
                        <li key={p} className="flex items-center gap-2 text-xs text-[var(--color-text-light-muted)]">
                          <CheckCircle2 size={13} className="shrink-0 text-[var(--color-brand-400)]" aria-hidden="true" />
                          {p}
                        </li>
                      ))}
                    </ul>
                  </div>

                  {poradnik && (
                    <Link
                      href={`/porady/${poradnik.slug}`}
                      className="group block rounded-2xl p-6 border bg-[var(--color-bg-surface)] border-[var(--color-border-subtle)] hover:border-[var(--color-brand-gold)] transition-colors"
                    >
                      <span className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.12em] mb-3 text-[var(--color-brand-gold-ink)]">
                        <BookOpen size={14} aria-hidden="true" />
                        Pełny poradnik
                      </span>
                      <span className="block font-semibold leading-snug text-[var(--color-text-primary)] group-hover:text-[var(--color-brand-primary)] transition-colors">
                        {poradnik.tytul}
                      </span>
                      <span className="mt-2 inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--color-brand-primary)]">
                        Czytaj poradnik
                        <ArrowRight size={14} aria-hidden="true" />
                      </span>
                    </Link>
                  )}

                  {wzor && (
                    <Link
                      href={`/wzory/${wzor.slug}`}
                      className="group block rounded-2xl p-6 border bg-[var(--color-bg-surface)] border-[var(--color-border-subtle)] hover:border-[var(--color-brand-gold)] transition-colors"
                    >
                      <span className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.12em] mb-3 text-[var(--color-brand-gold-ink)]">
                        <BookOpen size={14} aria-hidden="true" />
                        Instrukcja i wzór
                      </span>
                      <span className="block font-semibold leading-snug text-[var(--color-text-primary)] group-hover:text-[var(--color-brand-primary)] transition-colors">
                        {wzor.nazwa}: jak napisać samodzielnie
                      </span>
                      <span className="mt-2 inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--color-brand-primary)]">
                        Zobacz kroki i wzór
                        <ArrowRight size={14} aria-hidden="true" />
                      </span>
                    </Link>
                  )}

                  <nav aria-label="Na tej stronie" className="rounded-2xl p-6 border bg-[var(--color-bg-surface)] border-[var(--color-border-subtle)]">
                    <p className="text-xs font-bold uppercase tracking-[0.12em] mb-4 text-[var(--color-brand-gold-ink)]">Na tej stronie</p>
                    <ol className="space-y-1">
                      {spis.map((p, i) => (
                        <li key={p.id}>
                          <a
                            href={`#${p.id}`}
                            className="group flex items-start gap-2.5 py-1 text-sm text-[var(--color-text-secondary)]"
                          >
                            <span className="shrink-0 w-5 h-5 rounded-full text-xs flex items-center justify-center font-semibold mt-0.5 bg-[var(--color-brand-50)] text-[var(--color-brand-primary)]">
                              {i + 1}
                            </span>
                            <span className="leading-snug group-hover:text-[var(--color-brand-primary)] transition-colors">{p.etykieta}</span>
                          </a>
                        </li>
                      ))}
                    </ol>
                  </nav>
                </div>
              </aside>
            </div>
          </div>
        </div>

        <SekcjaFaq pytania={faq.mainEntity} />

        <section aria-labelledby="zamow-analize" className="mx-auto max-w-[var(--container-wide)] px-6 pt-4 pb-16">
          <div className="rounded-2xl p-6 sm:p-10 border-2 bg-[var(--color-bg-hero)] border-[var(--color-gold-alpha-35)]">
            <h2 id="zamow-analize" className="text-2xl md:text-3xl font-bold font-display mb-3 text-[var(--color-text-light)]">
              Opisz sprawę i sprawdź zakres analizy
            </h2>
            <p className="max-w-3xl text-base leading-relaxed text-[var(--color-text-light-secondary)]">Analiza sprawy od {CENA_ANALIZY} zł<DopisekNetto />, analiza z projektem pisma od {CENA_PISMA} zł<DopisekNetto />. {POMOC_WSPOLNE.zakres}</p>
            <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
              <OdsylaczPomiaru href={kreator} temat={s.slug} ctaId="koniec" className={PRZYCISK_GLOWNY}>
                {POMOC_WSPOLNE.ctaGlowne}
                <ArrowRight size={18} aria-hidden="true" />
              </OdsylaczPomiaru>
              <Link
                href="/cennik"
                className="inline-flex min-h-11 items-center text-sm font-semibold text-[var(--color-brand-gold)] underline underline-offset-2"
              >
                Zobacz cennik i zakres pakietów
              </Link>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
