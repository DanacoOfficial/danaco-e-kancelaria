import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import {
  wpisPoSlugu,
  znajdzAkt,
  czyArtykulIndeksowany,
  jednostkaZSegmentu,
  segmentJednostki,
  jednostkaCzytelnie,
  oznaczenieCzytelne,
} from "@/data/przepisy";
import { pobierzArtykulScisle, pobierzMetryke } from "@/lib/przepisy";
import { poradnikiArtykulu } from "@/data/przepisy-porad";
import { breadcrumbSchema, jsonLdString } from "@/lib/schema";

// ISR jak strona aktu: Googlebot dostaje stronę z pamięci, a nie zależy przy każdej
// wizycie od mostu. Awaria zaplecza rzuca błąd (5xx), nigdy notFound (07.10.2026).
export const revalidate = 86400;

export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: { params: Promise<{ akt: string; artykul: string }> }): Promise<Metadata> {
  const { akt, artykul } = await params;
  const w = wpisPoSlugu(akt);
  if (!w) return { title: "Nie znaleziono" };
  const n = jednostkaZSegmentu(artykul);
  // Postać z adresu („44(1)") nie niesie daszka, więc bez odtworzenia postaci
  // kanonicznej tytuł strony pokazywał „Art. 44(1)" zamiast „Art. 44¹" (§ 7).
  const czytelny = jednostkaCzytelnie(n, n.includes("(") ? n.replace(/\((\w+)\)/g, "^$1") : null);
  // Do indeksu wchodzi wyłącznie artykuł z jawnej listy w akcie z jawnej listy.
  const indeks = w.indeksowany && czyArtykulIndeksowany(akt, n);
  // Szablon Next dokleja " | e-kancelaria.app" (19 znakow). Pelna nazwa aktu
  // jest wazniejsza od dopisku, wiec dopisek odpada, gdy tytul nie miescilby sie w 60.
  const podstawa = `Art. ${czytelny} ${w.nazwaDopelniacz}`;
  const zDopiskiem = `${podstawa} — treść przepisu`;
  const tytul = zDopiskiem.length + 19 <= 60 ? zDopiskiem : podstawa;
  const opis = `Pełne brzmienie art. ${czytelny} ${w.nazwaDopelniacz} (${w.skrot}). Stan prawny z bazy Danaco LEX.`;
  const adres = `https://e-kancelaria.app/przepisy/${w.slug}/${segmentJednostki(n)}`;
  return {
    title: tytul,
    description: opis,
    alternates: { canonical: adres },
    openGraph: { title: podstawa, description: opis, url: adres, siteName: "e-kancelaria.app", locale: "pl_PL", type: "article" },
    robots: indeks ? { index: true, follow: true } : { index: false, follow: true },
  };
}

export default async function StronaArtykulu({ params }: { params: Promise<{ akt: string; artykul: string }> }) {
  const { akt, artykul } = await params;
  const w = wpisPoSlugu(akt);
  if (!w) notFound();
  const n = jednostkaZSegmentu(artykul);
  if (!n) notFound();
  // Postać kanoniczna numeru odtworzona z adresu: „505(37)” → „505^37”.
  // Baza podaje oznaczenie z numerem sklejonym, więc bez tego nagłówek
  // art. 505(37) wyglądałby jak nieistniejący art. 50537.
  const kanon = n.includes("(") ? n.replace(/\((\w+)\)/g, "^$1") : null;
  const czytelny = jednostkaCzytelnie(n, kanon);
  const [art, metryka] = await Promise.all([
    pobierzArtykulScisle(w.kluczBazy, n),
    pobierzMetryke(w.kluczBazy),
  ]);
  if (!art.znaleziono) notFound();
  const aktJawny = znajdzAkt(w.slug);
  const sasiednie = (aktJawny?.artykuly ?? []).filter((x) => x !== n);
  const poradniki = poradnikiArtykulu(w.slug, n);

  const ldjson = {
    "@context": "https://schema.org", "@type": "Legislation",
    legislationIdentifier: `${w.nazwa} art. ${czytelny}`,
    name: art.tytul || `Art. ${czytelny} ${w.nazwaDopelniacz}`,
    legislationJurisdiction: "PL",
    ...(metryka?.wejscie_w_zycie ? { legislationDate: metryka.wejscie_w_zycie } : {}),
    isPartOf: { "@type": "Legislation", name: w.nazwa, legislationIdentifier: w.skrot, url: `https://e-kancelaria.app/przepisy/${w.slug}` },
    url: `https://e-kancelaria.app/przepisy/${w.slug}/${segmentJednostki(n)}`,
    inLanguage: "pl",
  };
  const okruchy = breadcrumbSchema([
    { name: "Start", url: "/" },
    { name: "Przepisy", url: "/przepisy" },
    { name: w.nazwa, url: `/przepisy/${w.slug}` },
    { name: `Art. ${czytelny}`, url: `/przepisy/${w.slug}/${segmentJednostki(n)}` },
  ]);

  return (
    <>
      <Navbar />
      <main className="min-h-dvh bg-[var(--color-bg)] px-4 pt-28 pb-20">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(ldjson) }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(okruchy) }} />
        <div className="max-w-3xl mx-auto">
          <nav aria-label="Ścieżka" className="text-sm text-[var(--color-text-muted)] mb-6">
            <Link href="/" className="hover:underline">Start</Link> ·{" "}
            <Link href="/przepisy" className="hover:underline">Przepisy</Link> ·{" "}
            <Link href={`/przepisy/${w.slug}`} className="hover:underline">{w.nazwa}</Link> · Art. {czytelny}
          </nav>
          <h1 className="text-2xl sm:text-3xl font-semibold mb-2">
            {oznaczenieCzytelne(art.oznaczenie, n, kanon) ||
              `Art. ${czytelny} ${w.nazwaDopelniacz}`}
          </h1>
          {art.tytul && <p className="text-[var(--color-text-secondary)] mb-6">{art.tytul}</p>}
          <div className="rounded-2xl border border-[var(--color-border)] p-6 whitespace-pre-line leading-relaxed">
            {art.tekst}
          </div>
          {metryka && (
            <p className="text-xs text-[var(--color-text-muted)] mt-4">
              {w.nazwa}{metryka.status ? ` — ${metryka.status}` : ""}
              {metryka.wejscie_w_zycie ? `, w mocy od ${metryka.wejscie_w_zycie}` : ""}. Źródło: baza Danaco LEX.
            </p>
          )}
          <div className="mt-10 rounded-2xl bg-[var(--color-surface)] border border-[var(--color-border)] p-6">
            <p className="font-medium mb-1">Masz sprawę na tle art. {czytelny} {w.nazwaDopelniacz}?</p>
            <p className="text-sm text-[var(--color-text-muted)] mb-4">
              Analiza dokumentu z podstawą prawną i orzecznictwem — gotowe pismo procesowe w 15 minut.
            </p>
            <Link href="/zgloszenie" className="inline-block rounded-xl bg-[var(--color-brand-primary)] text-white px-6 py-3 font-medium">
              Zamów analizę — od 149 zł
            </Link>
          </div>
          {poradniki.length > 0 && (
            <section className="mt-10">
              <h2 className="text-lg font-semibold mb-3">Poradniki, w których omawiamy ten przepis</h2>
              <ul className="grid gap-2 sm:grid-cols-2">
                {poradniki.map((p) => (
                  <li key={p.slug}>
                    <Link href={`/porady/${p.slug}`} className="block rounded-xl border border-[var(--color-border)] p-3.5 text-sm font-medium text-[var(--color-brand-primary)] hover:border-[var(--color-brand-gold)] transition-colors h-full">
                      {p.tytul}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {sasiednie.length > 0 && (
            <nav aria-label={`Inne artykuły ${w.nazwaDopelniacz}`} className="mt-10">
              <h2 className="text-lg font-semibold mb-3">Inne artykuły {w.nazwaDopelniacz}</h2>
              <ul className="flex flex-wrap gap-2">
                {sasiednie.map((x) => (
                  <li key={x}>
                    <Link href={`/przepisy/${w.slug}/${segmentJednostki(x)}`} className="inline-block rounded-full border border-[var(--color-border)] px-3.5 py-1.5 text-sm hover:border-[var(--color-brand-gold)] transition-colors">
                      Art. {x} {w.skrot}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          )}
          <p className="text-xs text-[var(--color-text-muted)] mt-6">
            Treść ma charakter informacyjny i nie zastępuje porady prawnej.
          </p>
        </div>
      </main>
      <Footer />
    </>
  );
}
