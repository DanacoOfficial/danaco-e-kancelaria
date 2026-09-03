import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { AKTY_PRZEPISOW, znajdzAkt } from "@/data/przepisy";
import { pobierzMetryke } from "@/lib/przepisy";

export const revalidate = 86400;

export function generateStaticParams() {
  return AKTY_PRZEPISOW.map((a) => ({ akt: a.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ akt: string }> }): Promise<Metadata> {
  const { akt } = await params;
  const a = znajdzAkt(akt);
  if (!a) return { title: "Akt nie znaleziony" };
  return {
    // Przy dlugich nazwach kodeksow dopisek "— przepisy" wypycha tytul
    // ponad limit wyswietlania w wynikach wyszukiwania.
    title: a.nazwa.length > 30 ? a.nazwa : `${a.nazwa} — przepisy`,
    description: a.wprowadzenie.slice(0, 155),
    alternates: { canonical: `https://e-kancelaria.app/przepisy/${a.slug}` },
  };
}

export default async function StronaAktu({ params }: { params: Promise<{ akt: string }> }) {
  const { akt } = await params;
  const a = znajdzAkt(akt);
  if (!a) notFound();
  const metryka = await pobierzMetryke(a.skrot);
  return (
    <>
      <Navbar />
      <main className="min-h-dvh bg-[var(--color-bg)] px-4 pt-28 pb-20">
        <div className="max-w-3xl mx-auto">
          <nav aria-label="Ścieżka" className="text-sm text-[var(--color-text-muted)] mb-6">
            <Link href="/" className="hover:underline">Start</Link> ·{" "}
            <Link href="/przepisy" className="hover:underline">Danaco LEX</Link> · {a.nazwa}
          </nav>
          <span className="text-xs font-mono text-[var(--color-brand-gold)]">{a.skrot}</span>
          <h1 className="text-3xl font-semibold mt-1 mb-4">{a.nazwa}</h1>
          <p className="text-[var(--color-text-secondary)] mb-6">{a.wprowadzenie}</p>
          {metryka && (
            <dl className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm rounded-xl border border-[var(--color-border)] p-4 mb-10">
              {metryka.status && (<><dt className="text-[var(--color-text-muted)]">Stan</dt><dd>{metryka.status}</dd></>)}
              {metryka.wejscie_w_zycie && (<><dt className="text-[var(--color-text-muted)]">Wejście w życie</dt><dd>{metryka.wejscie_w_zycie}</dd></>)}
              {metryka.publikator && (<><dt className="text-[var(--color-text-muted)]">Publikator</dt><dd>{metryka.publikator}</dd></>)}
            </dl>
          )}
          <h2 className="text-lg font-semibold mb-3">Wybrane artykuły</h2>
          <ul className="divide-y divide-[var(--color-border)]">
            {a.artykuly.map((n) => (
              <li key={n}>
                <Link href={`/przepisy/${a.slug}/art-${n}`}
                  className="flex items-center justify-between py-3 hover:text-[var(--color-brand-gold)] transition-colors">
                  <span>Art. {n} — {a.nazwa}</span>
                  <span aria-hidden>→</span>
                </Link>
              </li>
            ))}
          </ul>
          <p className="text-xs text-[var(--color-text-muted)] mt-8">
            Stan prawny na podstawie bazy Danaco LEX. Treść ma charakter informacyjny i nie zastępuje porady prawnej.
          </p>
        </div>
      </main>
      <Footer />
    </>
  );
}
