import Link from "next/link";
import { AKTY_PRZEPISOW, adresArtykulu, numerCzytelny } from "@/data/przepisy";
import { przepisyPoradnika } from "@/data/przepisy-porad";

/** Odsyłacze z poradnika do brzmienia przepisów, na które się powołuje. */
export default function PrzepisyPoradnika({ slug }: { slug: string }) {
  const przepisy = przepisyPoradnika(slug);
  if (przepisy.length === 0) return null;

  return (
    <section className="mx-auto max-w-[var(--container-text)] px-6 py-10">
      <div className="rounded-[var(--radius-card)] border border-[var(--color-border-subtle)] p-6">
        <h2 className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--color-brand-primary)] mb-3">
          Przepisy omówione w poradniku
        </h2>
        <ul className="grid gap-2 sm:grid-cols-2">
          {przepisy.map((p) => (
            <li key={`${p.akt}-${p.numer}`}>
              <Link
                href={adresArtykulu(p.akt, p.numer)}
                className="block rounded-xl border border-[var(--color-border)] p-3.5 hover:border-[var(--color-brand-gold)] transition-colors h-full"
              >
                <span className="block text-sm font-semibold text-[var(--color-brand-primary)]">
                  Art. {numerCzytelny(p.numer)} {AKTY_PRZEPISOW.find((a) => a.slug === p.akt)?.nazwaDopelniacz ?? p.skrot}
                </span>
                <span className="block text-sm text-[var(--color-text-secondary)] mt-0.5">{p.opis}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
