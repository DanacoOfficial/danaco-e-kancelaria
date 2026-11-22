// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import {
  AKTY_PRZEPISOW,
  znajdzAkt,
  wpisPoSlugu,
  segmentJednostki,
  jednostkaCzytelnie,
  adresArtykulu,
  numerCzytelny,
} from "@/data/przepisy";
import { kontekstArtykulu, MIASTA_LINKOW_TEMATU } from "@/data/przepisy-kontekst";
import { PytaniaArtykulu } from "@/components/przepisy/SekcjeArtykulu";
import { citiesBySlug } from "@/data/cities";
import { pobierzMetryke } from "@/lib/przepisy";
import { podsumowanieAktu } from "@/lib/przepisy-akt";
import { liczbaPl, schematFaq } from "@/lib/przepisy-tresc";
import { breadcrumbSchema, jsonLdString } from "@/lib/schema";
import { spisJednostek, kluczDoSegmentu } from "@/app/repozytorium/przepisy-proxy";

export const revalidate = 86400;

// Okno spisu jednostek dla aktów spoza listy indeksacji — tyle, ile daje
// jeden odczyt z bazy w około sekundę; dalsze jednostki są w repozytorium.
const OKNO_POZA_INDEKSEM = 24;

export function generateStaticParams() {
  return AKTY_PRZEPISOW.map((a) => ({ akt: a.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ akt: string }> }): Promise<Metadata> {
  const { akt } = await params;
  const w = wpisPoSlugu(akt);
  if (!w) return { title: "Akt nie znaleziony" };
  const a = znajdzAkt(akt);
  const opis = a
    ? podsumowanieAktu(a, w.nazwaDopelniacz).opis
    : `${w.nazwa} — jednostki redakcyjne czytane z bazy Danaco LEX.`;
  const adres = `https://e-kancelaria.app/przepisy/${w.slug}`;
  return {
    // Przy dlugich nazwach kodeksow dopisek "— przepisy" wypycha tytul
    // ponad limit wyswietlania w wynikach wyszukiwania.
    title: w.nazwa.length > 30 ? w.nazwa : `${w.nazwa} online — przepisy`,
    description: opis,
    alternates: { canonical: adres },
    openGraph: { title: w.nazwa, description: opis, url: adres, siteName: "e-kancelaria.app", locale: "pl_PL", type: "website", images: [{ url: "https://e-kancelaria.app/og-image.png", width: 1200, height: 630, alt: w.nazwa }] },
    // Kontrola indeksacji: do wyszukiwarek wchodzą wyłącznie akty z jawnej listy.
    // Pozostałe mają stronę, bo karta wyniku prowadzi do nich odsyłaczem —
    // ale nie wchodzą do indeksu i nie ma ich w sitemapie.
    robots: w.indeksowany ? { index: true, follow: true } : { index: false, follow: true },
  };
}

export default async function StronaAktu({ params }: { params: Promise<{ akt: string }> }) {
  const { akt } = await params;
  const w = wpisPoSlugu(akt);
  if (!w) notFound();
  const a = znajdzAkt(akt);
  const podsumowanie = a ? podsumowanieAktu(a, w.nazwaDopelniacz) : null;

  const [metryka, jednostki] = await Promise.all([
    pobierzMetryke(w.kluczBazy),
    a ? Promise.resolve([]) : spisJednostek(w.kluczBazy, 1, OKNO_POZA_INDEKSEM),
  ]);

  const sciezkaRepozytorium = `/repozytorium/akt/${encodeURIComponent(kluczDoSegmentu(w.kluczBazy))}`;
  const ldjson = [
    {
      "@context": "https://schema.org", "@type": "Legislation",
      name: w.nazwa, legislationIdentifier: w.skrot, legislationJurisdiction: "PL", inLanguage: "pl",
      url: `https://e-kancelaria.app/przepisy/${w.slug}`,
      ...(metryka?.wejscie_w_zycie ? { legislationDate: metryka.wejscie_w_zycie } : {}),
    },
    breadcrumbSchema([
      { name: "Start", url: "/" },
      { name: "Przepisy", url: "/przepisy" },
      { name: w.nazwa, url: `/przepisy/${w.slug}` },
    ]),
    ...(podsumowanie && podsumowanie.pytania.length ? [schematFaq(podsumowanie.pytania)] : []),
  ];

  return (
    <>
      <Navbar />
      <main id="main-content" tabIndex={-1} className="min-h-dvh bg-[var(--color-bg)] px-4 pt-28 pb-20">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(ldjson) }} />
        <div className="max-w-3xl mx-auto">
          <nav aria-label="Ścieżka" className="text-sm text-[var(--color-text-muted)] mb-6">
            <Link href="/" className="hover:underline">Start</Link> ·{" "}
            <Link href="/przepisy" className="hover:underline">Danaco LEX</Link> · {w.nazwa}
          </nav>
          <span className="text-xs font-mono text-[var(--color-brand-gold-ink)]">{w.skrot}</span>
          <h1 className="text-3xl font-semibold mt-1 mb-4">{w.nazwa}</h1>
          {a && <p className="text-[var(--color-text-secondary)] mb-6">{a.wprowadzenie}</p>}
          {metryka && (
            <dl className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm rounded-xl border border-[var(--color-border)] p-4 mb-10">
              {metryka.status && (<><dt className="text-[var(--color-text-muted)]">Stan</dt><dd>{metryka.status}</dd></>)}
              {metryka.wejscie_w_zycie && (<><dt className="text-[var(--color-text-muted)]">Wejście w życie</dt><dd>{metryka.wejscie_w_zycie}</dd></>)}
              {metryka.publikator && (<><dt className="text-[var(--color-text-muted)]">Publikator</dt><dd>{metryka.publikator}</dd></>)}
            </dl>
          )}

          {a ? (
            <>
              <h2 className="text-lg font-semibold mb-3">Wybrane artykuły</h2>
              <ul className="divide-y divide-[var(--color-border)]">
                {a.artykuly.map((n) => {
                  const opis = kontekstArtykulu(a.slug, n).opisy[0];
                  const poz = podsumowanie?.pozycje.find((p) => p.numer === n);
                  return (
                    <li key={n}>
                      <Link href={adresArtykulu(a.slug, n)}
                        className="flex items-center justify-between gap-4 py-3 hover:text-[var(--color-brand-gold-ink)] transition-colors">
                        <span>
                          Art. {numerCzytelny(n, a.slug)} {a.skrot}
                          {(opis || poz?.temat) && <span className="text-[var(--color-text-secondary)]"> — {opis ?? poz?.temat}</span>}
                          {poz && (
                            <span className="block text-xs text-[var(--color-text-muted)] mt-0.5">
                              W bazie: {liczbaPl(poz.orzeczen)} orzeczeń, {poz.komentarzy} komentarzy
                              {poz.przyklad ? `; przykład: ${poz.przyklad}` : ""}
                            </span>
                          )}
                        </span>
                        <span aria-hidden>→</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
              {podsumowanie && podsumowanie.jakCzytac.length > 0 && (
                <section className="mt-10">
                  <h2 className="text-lg font-semibold mb-3">Jak korzystać z przepisów {w.nazwaDopelniacz}</h2>
                  <div className="space-y-3">
                    {podsumowanie.jakCzytac.map((p) => (
                      <p key={p.slice(0, 40)} className="text-[var(--color-text-secondary)] leading-relaxed">{p}</p>
                    ))}
                  </div>
                </section>
              )}
              {podsumowanie && podsumowanie.sprawy.length > 0 && (
                <section className="mt-10">
                  <h2 className="text-lg font-semibold mb-3">Sprawy, w których najczęściej powołuje się te przepisy</h2>
                  <ul className="space-y-3">
                    {podsumowanie.sprawy.map((s) => (
                      <li key={s.slug} className="rounded-xl border border-[var(--color-border)] p-3.5">
                        <span className="block text-sm font-semibold mb-1.5">{s.nazwa}</span>
                        <span className="block text-sm text-[var(--color-text-secondary)] mb-1.5">
                          Przepisy: {s.artykuly.map((n, i) => (
                            <span key={n}>
                              {i > 0 && ", "}
                              <Link href={adresArtykulu(a.slug, n)} className="text-[var(--color-brand-primary)] underline underline-offset-2">
                                art. {numerCzytelny(n, a.slug)} {a.skrot}
                              </Link>
                            </span>
                          ))}
                        </span>
                        <Link href={`/${s.slug}/${MIASTA_LINKOW_TEMATU[0]}`} className="text-sm text-[var(--color-brand-primary)] underline underline-offset-2">
                          {s.nazwa} — {citiesBySlug[MIASTA_LINKOW_TEMATU[0]]?.name ?? MIASTA_LINKOW_TEMATU[0]}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
              {podsumowanie && <PytaniaArtykulu pytania={podsumowanie.pytania} />}
            </>
          ) : (
            <>
              <h2 className="text-lg font-semibold mb-1">Jednostki redakcyjne — od art. 1</h2>
              <p className="text-xs text-[var(--color-text-muted)] mb-4">
                Ten akt jest w bazie w całości, ale poza listą stron wpuszczonych do
                wyszukiwarek. Poniżej pierwsze {OKNO_POZA_INDEKSEM} jednostek czytanych
                z bazy; pełne przeglądanie — w{" "}
                <Link href={sciezkaRepozytorium} className="underline">repozytorium bazy</Link>{" "}
                (dla zalogowanych).
              </p>
              {jednostki.length === 0 ? (
                <p className="rounded-xl border border-[var(--color-border)] p-4 text-sm">
                  Baza nie odpowiedziała spisem jednostek tego aktu. Treść pojedynczego
                  artykułu jest osiągalna adresem /przepisy/{w.slug}/art-numer oraz w{" "}
                  <Link href={sciezkaRepozytorium} className="underline">repozytorium bazy</Link>.
                </p>
              ) : (
                <ul className="divide-y divide-[var(--color-border)]">
                  {jednostki.map((j) => (
                    <li key={j.numerKanon || j.numer}>
                      <Link
                        href={`/przepisy/${w.slug}/${segmentJednostki(j.numer, j.numerKanon)}`}
                        className="flex items-center justify-between gap-4 py-3 hover:text-[var(--color-brand-gold)] transition-colors"
                      >
                        <span>
                          Art. {jednostkaCzytelnie(j.numer, j.numerKanon)}
                          {j.tytul ? ` — ${j.tytul}` : ""}
                        </span>
                        <span aria-hidden>→</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
              <p className="mt-6 text-sm">
                <Link href={sciezkaRepozytorium} className="hover:underline">
                  Dalsze jednostki w repozytorium bazy →
                </Link>
              </p>
            </>
          )}

          <p className="text-xs text-[var(--color-text-muted)] mt-8">
            Stan prawny na podstawie bazy Danaco LEX.
          </p>
        </div>
      </main>
      <Footer />
    </>
  );
}
