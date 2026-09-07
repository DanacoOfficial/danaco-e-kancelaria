import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { AKTY_PRZEPISOW, znajdzAkt, czyArtykulIndeksowany } from "@/data/przepisy";
import { pobierzArtykul, pobierzMetryke } from "@/lib/przepisy";

export const dynamic = "force-dynamic";

function numerZParametru(p: string): string {
  return p.startsWith("art-") ? p.slice(4) : p;
}

export async function generateMetadata({ params }: { params: Promise<{ akt: string; artykul: string }> }): Promise<Metadata> {
  const { akt, artykul } = await params;
  const a = znajdzAkt(akt);
  const n = numerZParametru(artykul);
  if (!a) return { title: "Nie znaleziono" };
  const indeks = czyArtykulIndeksowany(akt, n);
  return {
    // Szablon Next dokleja " | e-kancelaria.app" (19 znakow). Pelna nazwa aktu
    // jest wazniejsza od dopisku, wiec dopisek odpada, gdy tytul nie miescilby sie w 60.
    title: (() => {
      const podstawa = `Art. ${n} ${a.nazwaDopelniacz}`;
      const zDopiskiem = `${podstawa} \u2014 tre\u015b\u0107 przepisu`;
      return zDopiskiem.length + 19 <= 60 ? zDopiskiem : podstawa;
    })(),
    description: `Pełne brzmienie art. ${n} ${a.nazwaDopelniacz} (${a.skrot}). Stan prawny z bazy Danaco LEX.`,
    alternates: { canonical: `https://e-kancelaria.app/przepisy/${a.slug}/art-${n}` },
    robots: indeks ? { index: true, follow: true } : { index: false, follow: true },
  };
}

export default async function StronaArtykulu({ params }: { params: Promise<{ akt: string; artykul: string }> }) {
  const { akt, artykul } = await params;
  const a = znajdzAkt(akt);
  if (!a) notFound();
  const n = numerZParametru(artykul);
  const [art, metryka] = await Promise.all([pobierzArtykul(a.skrot, n), pobierzMetryke(a.skrot)]);
  if (!art || !art.znaleziono) notFound();

  const ldjson = {
    "@context": "https://schema.org", "@type": "Legislation",
    legislationIdentifier: `${a.nazwa} art. ${n}`,
    name: art.tytul || `Art. ${n} ${a.nazwaDopelniacz}`,
    legislationJurisdiction: "PL",
    ...(metryka?.wejscie_w_zycie ? { legislationDate: metryka.wejscie_w_zycie } : {}),
    isPartOf: { "@type": "Legislation", name: a.nazwa, legislationIdentifier: a.skrot },
  };

  return (
    <>
      <Navbar />
      <main className="min-h-dvh bg-[var(--color-bg)] px-4 pt-28 pb-20">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ldjson) }} />
        <div className="max-w-3xl mx-auto">
          <nav aria-label="Ścieżka" className="text-sm text-[var(--color-text-muted)] mb-6">
            <Link href="/" className="hover:underline">Start</Link> ·{" "}
            <Link href="/przepisy" className="hover:underline">Przepisy</Link> ·{" "}
            <Link href={`/przepisy/${a.slug}`} className="hover:underline">{a.nazwa}</Link> · Art. {n}
          </nav>
          <h1 className="text-2xl sm:text-3xl font-semibold mb-2">{art.oznaczenie || `Art. ${n} ${a.nazwaDopelniacz}`}</h1>
          {art.tytul && <p className="text-[var(--color-text-secondary)] mb-6">{art.tytul}</p>}
          <div className="rounded-2xl border border-[var(--color-border)] p-6 whitespace-pre-line leading-relaxed">
            {art.tekst}
          </div>
          {metryka && (
            <p className="text-xs text-[var(--color-text-muted)] mt-4">
              {a.nazwa}{metryka.status ? ` — ${metryka.status}` : ""}
              {metryka.wejscie_w_zycie ? `, w mocy od ${metryka.wejscie_w_zycie}` : ""}. Źródło: baza Danaco LEX.
            </p>
          )}
          <div className="mt-10 rounded-2xl bg-[var(--color-surface)] border border-[var(--color-border)] p-6">
            <p className="font-medium mb-1">Masz sprawę na tle art. {n} {a.nazwaDopelniacz}?</p>
            <p className="text-sm text-[var(--color-text-muted)] mb-4">
              Analiza dokumentu z podstawą prawną i orzecznictwem — gotowe pismo procesowe w 15 minut.
            </p>
            <Link href="/zgloszenie" className="inline-block rounded-xl bg-[var(--color-brand-primary)] text-white px-6 py-3 font-medium">
              Zamów analizę — od 149 zł
            </Link>
          </div>
          <p className="text-xs text-[var(--color-text-muted)] mt-6">
            Treść ma charakter informacyjny i nie zastępuje porady prawnej.
          </p>
        </div>
      </main>
      <Footer />
    </>
  );
}
