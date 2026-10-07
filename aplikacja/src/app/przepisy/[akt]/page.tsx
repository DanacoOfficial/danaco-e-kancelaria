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
import { kontekstArtykulu } from "@/data/przepisy-kontekst";
import { pobierzMetryke } from "@/lib/przepisy";
import { breadcrumbSchema, jsonLdString } from "@/lib/schema";
import { spisJednostek, kluczDoSegmentu } from "@/app/repozytorium/most";

export const revalidate = 86400;

// Okno spisu jednostek dla aktów spoza bramki indeksacji — tyle, ile daje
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
    ? a.wprowadzenie.slice(0, 155)
    : `${w.nazwa} — jednostki redakcyjne czytane z bazy Danaco LEX.`;
  const adres = `https://e-kancelaria.app/przepisy/${w.slug}`;
  return {
    // Przy dlugich nazwach kodeksow dopisek "— przepisy" wypycha tytul
    // ponad limit wyswietlania w wynikach wyszukiwania.
    title: w.nazwa.length > 30 ? w.nazwa : `${w.nazwa} — przepisy`,
    description: opis,
    alternates: { canonical: adres },
    openGraph: { title: w.nazwa, description: opis, url: adres, siteName: "e-kancelaria.app", locale: "pl_PL", type: "website" },
    // Bramka indeksacji: do wyszukiwarek wchodzą wyłącznie akty z jawnej listy.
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
          <span className="text-xs font-mono text-[var(--color-brand-gold)]">{w.skrot}</span>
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
                  return (
                    <li key={n}>
                      <Link href={adresArtykulu(a.slug, n)}
                        className="flex items-center justify-between gap-4 py-3 hover:text-[var(--color-brand-gold-ink)] transition-colors">
                        <span>
                          Art. {numerCzytelny(n)} {a.skrot}
                          {opis && <span className="text-[var(--color-text-secondary)]"> — {opis}</span>}
                        </span>
                        <span aria-hidden>→</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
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
            Stan prawny na podstawie bazy Danaco LEX. Treść ma charakter informacyjny i nie zastępuje porady prawnej.
          </p>
        </div>
      </main>
      <Footer />
    </>
  );
}
