import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowRight, Clock, Banknote, Laptop, ChevronDown, TrendingUp, TrendingDown, Minus, CheckCircle2, Scale } from "lucide-react";

import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import SubpageHero from "@/components/layout/SubpageHero";
import LocalCourtCard from "@/components/city/LocalCourtCard";

import { cities, citiesBySlug } from "@/data/cities";
import { topics } from "@/data/topics";
import { voivodeships, courtStats } from "@/data/legal-atlas";
import { cityProfiles } from "@/data/cityProfiles";
import { breadcrumbSchema, localBusinessSchema, faqPageSchema } from "@/lib/schema";
import { MINUT_ANALIZY } from "@/data/czas-realizacji";
import { PORADY } from "@/data/porady";
import { PORADNIK_KATEGORII, WZORY_KATEGORII, wzorPoSlugu } from "@/data/tresci";

/* ─── Route segment config ──────────────────────────────────────────────── */

export const dynamicParams = false;

export async function generateStaticParams(): Promise<Array<{ miasto: string }>> {
  return cities.map((c) => ({ miasto: c.slug }));
}

/* ─── Metadata ──────────────────────────────────────────────────────────── */

type PageProps = { params: Promise<{ miasto: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { miasto: citySlug } = await params;
  const city = citiesBySlug[citySlug];
  if (!city) return { title: "Nie znaleziono miasta — e-kancelaria.app" };

  const profile = cityProfiles[citySlug];
  const title = profile?.metaTitle
    ?? `Pomoc prawna ${city.nameLocative} — pozew, rozwód, alimenty, nakaz zapłaty`;
  const description = profile?.metaDescription
    ?? `Pomoc prawna ${city.nameLocative} online. Gotowe pismo procesowe w ${MINUT_ANALIZY}: rozwód, sprzeciw od nakazu zapłaty, alimenty i więcej. Od 399 zł netto.`;
  const url = `https://e-kancelaria.app/miasta/${city.slug}`;

  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      siteName: "e-kancelaria.app",
      locale: "pl_PL",
      type: "website",
      images: [{ url: "https://e-kancelaria.app/og-image.png", width: 1200, height: 630, alt: title }],
    },
  };
}

/* ─── Helpers — lokalne dane różnicujące strony ─────────────────────────── */

/**
 * Dopasowanie miasta do województwa po nazwie województwa z `cities.ts`.
 * Pozwala wstawić unikalną statystykę nakazów zapłaty per region.
 */
function findVoivodeshipStat(voivodeship: string) {
  const normalized = voivodeship.toLowerCase().trim();
  return voivodeships.find((v) => v.name.toLowerCase() === normalized);
}

/** Lokalny sąd z danymi consumerLossRate, jeśli mamy dla tego miasta. */
function findLocalCourtStat(cityName: string) {
  return courtStats.find((c) => c.city.toLowerCase() === cityName.toLowerCase());
}

/** Najbliższe miasta — proste sortowanie po geograficznej odległości. */
function nearestCities(citySlug: string, lat: number, lng: number, count = 4) {
  return cities
    .filter((c) => c.slug !== citySlug)
    .map((c) => ({
      city: c,
      distance: Math.sqrt((c.latitude - lat) ** 2 + (c.longitude - lng) ** 2),
    }))
    .sort((a, b) => a.distance - b.distance)
    .slice(0, count)
    .map((x) => x.city);
}

/* ─── Page ──────────────────────────────────────────────────────────────── */

export default async function CityHubPage({ params }: PageProps) {
  const { miasto: citySlug } = await params;
  const city = citiesBySlug[citySlug];
  if (!city) notFound();

  const profile = cityProfiles[citySlug];
  const url = `https://e-kancelaria.app/miasta/${city.slug}`;
  const voivStat = findVoivodeshipStat(city.voivodeship);
  const courtStat = findLocalCourtStat(city.name);
  const nearby = nearestCities(city.slug, city.latitude, city.longitude, 4);
  const populationFmt = new Intl.NumberFormat("pl-PL").format(city.population);

  // City profile narrative — gdy brak, fallback do generycznej introdukcji
  const introText = profile?.introNarrative
    ?? `Platforma e-kancelaria.app generuje gotowe pisma procesowe dla mieszkańców ${city.nameLocative} — pozew rozwodowy, sprzeciw od nakazu zapłaty, alimenty, analizę umowy — w ~${MINUT_ANALIZY}, bez wizyty u prawnika.`;

  // FAQ — preferuj specyficzne dla miasta z profile, fallback do generycznych
  const cityFaqs = profile?.faqs ?? [
    { question: `Ile kosztuje analiza prawna ${city.nameLocative}?`, answer: "Od 149 zł netto za dokument. Cenę zobaczysz przed płatnością — zależy od objętości dokumentów." },
    { question: `Jak szybko dostanę wynik analizy ${city.nameLocative}?`, answer: `Zazwyczaj do ${MINUT_ANALIZY} od płatności. Przy prostszych sprawach szybciej.` },
    { question: `Czy muszę jechać do sądu ${city.nameLocative}?`, answer: "Nie. e-kancelaria.app działa w 100% online — wystarczy przesłać dokumenty." },
  ];

  const breadcrumb = breadcrumbSchema([
    { name: "Start", url: "/" },
    { name: "Miasta", url: "/miasta" },
    { name: city.name, url: `/miasta/${city.slug}` },
  ]);
  const local = localBusinessSchema({
    cityName: city.name,
    cityUrl: `/miasta/${city.slug}`,
    serviceType: "Pomoc prawna online",
    serviceTypes: profile?.schemaServiceTypes,
    description: profile?.metaDescription
      ?? `Pomoc prawna online ${city.nameLocative}: rozwód, alimenty, sprzeciw od nakazu zapłaty, analiza umów.`,
    latitude: city.latitude,
    longitude: city.longitude,
  });
  const faqLd = faqPageSchema(cityFaqs);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumb) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(local) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }}
      />

      <Navbar />
      <main id="main-content">
        <SubpageHero
          variant="flat"
          breadcrumbs={[
            { label: "Start", href: "/" },
            { label: "Miasta", href: "/miasta" },
            { label: city.name },
          ]}
          label={`Pomoc prawna — ${city.name}`}
          title={`Pomoc prawna ${city.nameLocative}`}
          description={`Sąd rejonowy i okręgowy ${city.nameLocative}, ich adresy oraz tematy spraw, w których pomagamy mieszkańcom: rozwód, alimenty, nakaz zapłaty, windykacja, spadki i prawo pracy.`}
        />

        <section className="mx-auto max-w-[var(--container-wide)] px-6 py-16">
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-10">
            <div>
              {/* Krótka linia kontekstowa — populacja + statystyki województwa */}
              <p className="text-sm text-[var(--color-text-muted)] mb-4">
                {city.name} · {populationFmt} mieszkańców · województwo {city.voivodeship}
                {voivStat && ` · ${voivStat.nakazyZaplaty} nakazów zapłaty / 10 tys. mieszkańców (woj.)`}
              </p>

              {/* Intro narrative — lokalna treść per miasto (z cityProfiles) */}
              <p className="text-lg leading-relaxed text-[var(--color-text-secondary)] mb-8">
                {introText}
              </p>

              {/* Stats bar */}
              <div className="flex flex-wrap gap-4 mb-10">
                {[
                  { icon: <Clock size={16} />, label: `~${MINUT_ANALIZY}`, sub: "czas przygotowania pisma" },
                  { icon: <Banknote size={16} />, label: "Od 149 zł netto", sub: "analiza dokumentu" },
                  { icon: <Laptop size={16} />, label: "100% online", sub: "bez wizyty w kancelarii" },
                ].map((s) => (
                  <div key={s.label} className="flex items-center gap-3 px-4 py-3 rounded-[var(--radius-card)] border border-[var(--color-border-subtle)] bg-[var(--color-bg-card)]">
                    <span className="text-[var(--color-brand-primary)]">{s.icon}</span>
                    <div>
                      <p className="text-sm font-bold text-[var(--color-text-primary)]">{s.label}</p>
                      <p className="text-xs text-[var(--color-text-muted)]">{s.sub}</p>
                    </div>
                  </div>
                ))}
              </div>

              <h2
                className="text-2xl md:text-3xl font-bold mb-6 text-[var(--color-text-primary)] font-display"
              >
                Sprawy prawne {city.nameLocative}
              </h2>

              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {topics.map((t) => (
                  <li key={t.slug}>
                    <Link
                      href={`/${t.slug}/${city.slug}`}
                      className="flex items-start justify-between gap-4 rounded-[var(--radius-card)] border border-[var(--color-border-subtle)] p-5 hover:border-[var(--color-brand-primary)] hover:bg-[var(--color-bg-card)] transition-colors group"
                    >
                      <div>
                        <p className="font-semibold text-[var(--color-text-primary)] mb-1">
                          {t.shortName} {city.nameLocative}
                        </p>
                        <p className="text-xs text-[var(--color-text-muted)]">
                          {t.courtType === "okregowy" ? "Sąd okręgowy" : "Sąd rejonowy"}
                          {" · "}
                          {t.filingFeePln === 0 ? "bez opłaty sądowej" : `opłata ${t.filingFeePln} zł`}
                        </p>
                      </div>
                      <ArrowRight
                        size={16}
                        className="mt-1 shrink-0 opacity-40 group-hover:opacity-100 group-hover:text-[var(--color-brand-primary)]"
                      />
                    </Link>
                  </li>
                ))}
              </ul>

              {/* CTA banner */}
              <div className="mt-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-6 rounded-2xl bg-gradient-to-r from-[var(--color-brand-primary)]/10 to-transparent border border-[var(--color-brand-primary)]/20">
                <div>
                  {/* Fraza „pisma procesowe” prowadzi do strony usługi: hub miasta i strona
                      /pisma-procesowe/<miasto> konkurowały o to samo zapytanie (SEO-GOOGLE-6). */}
                  <p className="font-bold text-[var(--color-text-primary)] mb-1">
                    Potrzebujesz pomocy prawnej {city.nameLocative}?
                  </p>
                  <p className="text-sm text-[var(--color-text-secondary)]">
                    Gotowe pismo w ~{MINUT_ANALIZY} — bez wizyty u prawnika. Szczegóły:{" "}
                    <Link href={`/pisma-procesowe/${city.slug}`} className="text-[var(--color-brand-primary)] underline underline-offset-2">
                      pisma procesowe {city.nameLocative}
                    </Link>
                    .
                  </p>
                </div>
                <Link
                  href="/zgloszenie"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-[var(--radius-button)] bg-[var(--color-brand-primary)] text-white font-semibold text-sm hover:bg-[var(--color-brand-primary-hover)] transition-colors whitespace-nowrap shrink-0"
                >
                  Rozpocznij analizę <ArrowRight size={14} />
                </Link>
              </div>

              {/* ── Najczęstsze sprawy w mieście (z cityProfiles) ──────────── */}
              {profile && profile.typicalCases.length > 0 && (
                <div className="mt-12">
                  <h2 className="text-xl font-bold text-[var(--color-text-primary)] font-display mb-4">
                    Najczęstsze sprawy {city.nameLocative}
                  </h2>
                  <ul className="space-y-3">
                    {profile.typicalCases.map((c, i) => (
                      <li
                        key={i}
                        className="flex gap-3 p-4 rounded-[var(--radius-card)] border border-[var(--color-border-subtle)] bg-white"
                      >
                        <CheckCircle2
                          size={18}
                          className="shrink-0 mt-0.5 text-[var(--color-brand-primary)]"
                        />
                        <span className="text-sm text-[var(--color-text-secondary)] leading-relaxed">
                          {c}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* ── Koszty lokalne — specyfika regionu (z cityProfiles) ────── */}
              {profile && profile.localCostsNarrative && (
                <div className="mt-12">
                  <h2 className="text-xl font-bold text-[var(--color-text-primary)] font-display mb-4">
                    Koszty i opłaty — specyfika {city.nameLocative}
                  </h2>
                  <div className="rounded-[var(--radius-card)] border border-[var(--color-border-subtle)] p-6 bg-white">
                    <div className="flex gap-3">
                      <Scale
                        size={18}
                        className="shrink-0 mt-0.5 text-[var(--color-brand-gold)]"
                      />
                      <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">
                        {profile.localCostsNarrative}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Statystyki prawne — unikalne per miasto/województwo */}
              {(voivStat || courtStat) && (
                <div className="mt-12">
                  <h2 className="text-xl font-bold text-[var(--color-text-primary)] font-display mb-4">
                    Sytuacja prawna {city.nameLocative} — kluczowe wskaźniki
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {voivStat && (
                      <div className="rounded-[var(--radius-card)] border border-[var(--color-border-subtle)] p-5 bg-white">
                        <div className="flex items-start justify-between mb-2">
                          <p className="text-xs uppercase tracking-wide text-[var(--color-text-muted)]">
                            Nakazy zapłaty (woj. {city.voivodeship})
                          </p>
                          {voivStat.trend === "up" && <TrendingUp size={14} className="text-red-500" />}
                          {voivStat.trend === "down" && <TrendingDown size={14} className="text-green-600" />}
                          {voivStat.trend === "flat" && <Minus size={14} className="text-[var(--color-text-muted)]" />}
                        </div>
                        <p className="text-2xl font-bold text-[var(--color-text-primary)]">
                          {voivStat.nakazyZaplaty} <span className="text-sm font-normal text-[var(--color-text-muted)]">/ 10 tys. mieszkańców</span>
                        </p>
                        <p className="text-xs text-[var(--color-text-secondary)] mt-1">
                          {voivStat.trend === "up" && `+${voivStat.trendPercent.toFixed(1)}% rok do roku`}
                          {voivStat.trend === "down" && `${voivStat.trendPercent.toFixed(1)}% rok do roku`}
                          {voivStat.trend === "flat" && "Stabilny trend"}
                        </p>
                      </div>
                    )}
                    {courtStat && (
                      <div className="rounded-[var(--radius-card)] border border-[var(--color-border-subtle)] p-5 bg-white">
                        <p className="text-xs uppercase tracking-wide text-[var(--color-text-muted)] mb-2">
                          Przegrane konsumenta — {courtStat.name}
                        </p>
                        <p className="text-2xl font-bold text-[var(--color-text-primary)]">
                          {courtStat.consumerLossRate.toFixed(1)}%
                        </p>
                        <p className="text-xs text-[var(--color-text-secondary)] mt-1">
                          {new Intl.NumberFormat("pl-PL").format(courtStat.totalCases)} spraw windykacyjnych rocznie · śr. {courtStat.avgTimeMonths} mc
                        </p>
                      </div>
                    )}
                  </div>
                  <p className="mt-3 text-xs text-[var(--color-text-muted)]">
                    Źródło: GUS BDL, sprawozdania Ministerstwa Sprawiedliwości, agregacja Danaco Core LexAI (Q1 2026).
                    Pełny dashboard: <Link href="/legal-atlas" className="underline hover:text-[var(--color-brand-primary)]">Legal Atlas</Link>.
                  </p>
                </div>
              )}

              {/* Podobne miasta tematycznie — z cityProfiles.relatedCities */}
              {profile && profile.relatedCities.length > 0 && (
                <div className="mt-12 rounded-[var(--radius-card)] border border-[var(--color-brand-gold)]/30 p-6 bg-white">
                  <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--color-brand-gold-ink)] mb-3">
                    Podobne tematycznie miasta
                  </p>
                  <ul className="flex flex-wrap gap-2">
                    {profile.relatedCities
                      .map((slug) => citiesBySlug[slug])
                      .filter(Boolean)
                      .map((c) => (
                        <li key={c.slug}>
                          <Link
                            href={`/miasta/${c.slug}`}
                            className="inline-flex items-center gap-2 px-4 py-2 text-sm rounded-full border border-[var(--color-brand-gold)]/40 bg-[var(--color-brand-gold)]/5 hover:bg-[var(--color-brand-gold)]/10 hover:border-[var(--color-brand-gold)] transition-colors font-medium text-[var(--color-text-primary)]"
                          >
                            Pomoc prawna {c.nameLocative}
                          </Link>
                        </li>
                      ))}
                  </ul>
                </div>
              )}

              {/* Sąsiednie miasta — local link graph (geograficznie) */}
              {nearby.length > 0 && (
                <div className="mt-6 rounded-[var(--radius-card)] border border-[var(--color-border-subtle)] p-6 bg-[var(--color-bg-card)]">
                  <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--color-brand-primary)] mb-3">
                    Najbliższe miasta
                  </p>
                  <ul className="flex flex-wrap gap-2">
                    {nearby.map((c) => (
                      <li key={c.slug}>
                        <Link
                          href={`/miasta/${c.slug}`}
                          className="inline-block px-4 py-2 text-sm rounded-full border border-[var(--color-border-subtle)] bg-white hover:border-[var(--color-brand-primary)] hover:bg-white transition-colors"
                        >
                          {c.name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* FAQ — preferuje specyficzne dla miasta z cityProfiles */}
              <div className="mt-10">
                <h2 className="text-xl font-bold text-[var(--color-text-primary)] font-display mb-4">
                  Najczęstsze pytania {city.nameLocative}
                </h2>
                <div className="divide-y divide-[var(--color-border-subtle)] border border-[var(--color-border-subtle)] rounded-[var(--radius-card)] overflow-hidden">
                  {cityFaqs.map((item) => (
                    <details key={item.question} className="group">
                      <summary className="flex items-center justify-between gap-4 px-5 py-4 cursor-pointer list-none hover:bg-[var(--color-bg-card)] transition-colors">
                        <span className="text-sm font-medium text-[var(--color-text-primary)]">{item.question}</span>
                        <ChevronDown size={16} className="shrink-0 text-[var(--color-text-muted)] group-open:rotate-180 transition-transform" />
                      </summary>
                      <div className="px-5 pb-4 text-sm text-[var(--color-text-secondary)]">{item.answer}</div>
                    </details>
                  ))}
                </div>
              </div>

              {/* ── Powiązane usługi i miasta (z cityProfiles.crossLinks) ──── */}
              {profile && profile.crossLinks.length > 0 && (
                <div className="mt-10 rounded-[var(--radius-card)] border border-[var(--color-border-subtle)] p-6 bg-white">
                  <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--color-brand-primary)] mb-3">
                    Powiązane usługi i materiały {city.nameLocative}
                  </p>
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {profile.crossLinks.map((link) => (
                      <li key={link.url}>
                        <Link
                          href={link.url}
                          className="flex items-center gap-2 text-sm text-[var(--color-text-secondary)] hover:text-[var(--color-brand-primary)] transition-colors group"
                        >
                          <ArrowRight
                            size={14}
                            className="text-[var(--color-brand-gold)] group-hover:translate-x-0.5 transition-transform"
                          />
                          {link.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Poradniki i wzory pism według tematów: ścieżka poradnik → instrukcja → wzór (architektura 12.10.2026) */}
              <div className="mt-10 rounded-[var(--radius-card)] border border-[var(--color-border-subtle)] p-6 bg-white">
                <h2 className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--color-brand-primary)] mb-4">
                  Poradniki i wzory pism według tematu sprawy
                </h2>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 text-sm">
                  {Object.entries(PORADNIK_KATEGORII).map(([kategoria, slugPoradnika]) => {
                    const poradnik = PORADY.find((p) => p.slug === slugPoradnika);
                    const wzor = wzorPoSlugu((WZORY_KATEGORII[kategoria] ?? [])[0] ?? "");
                    if (!poradnik) return null;
                    return (
                      <li key={kategoria} className="space-y-1">
                        <Link href={`/porady/${poradnik.slug}`} className="block font-semibold text-[var(--color-brand-primary)] hover:underline">
                          {poradnik.tytul}
                        </Link>
                        {wzor && (
                          <Link href={`/wzory/${wzor.slug}`} className="block text-[var(--color-text-secondary)] hover:text-[var(--color-brand-primary)] hover:underline">
                            Wzór: {wzor.nazwa.toLowerCase()}
                          </Link>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>

              <p className="mt-8 text-xs text-[var(--color-text-muted)]">
                Adres URL tej strony: <code>{url}</code>. Dane sądów: Ministerstwo Sprawiedliwości.
              </p>
            </div>

            <aside className="lg:sticky lg:top-24 self-start space-y-4">
              <LocalCourtCard court={city.sadRejonowy} label="Sąd rejonowy" />
              <LocalCourtCard court={city.sadOkregowy} label="Sąd okręgowy" />
            </aside>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
