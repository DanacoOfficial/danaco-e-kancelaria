import { redirect } from "next/navigation";
import Link from "next/link";
import type { ReactNode } from "react";
import { adresAdministratora } from "@/lib/admin";
import { adresStrefy } from "@/lib/strefa-klienta";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Administracja — e-kancelaria.app",
  robots: { index: false, follow: false },
};

const ZAKLADKI = [
  { href: "/administracja", etykieta: "Przegląd" },
  { href: "/administracja/lejek", etykieta: "Lejek i zdarzenia" },
  { href: "/administracja/sprawy", etykieta: "Sprawy" },
  { href: "/administracja/platnosci", etykieta: "Płatności" },
];

/**
 * Sekcja administracji. Osobne wejscie, a nie podstrona panelu klienta:
 * raportow bedzie wiecej niz jeden, a widok klienta nie ma z nimi nic wspolnego.
 *
 * Dostep: ta sama sesja co dla klienta (ciasteczko podpisane przez Workera)
 * plus wykaz adresow w ADMIN_EMAILE. Nie ma osobnego hasla — drugi mechanizm
 * logowania byłby dodatkowa powierzchnia ataku, a nie zabezpieczeniem.
 */
export default async function UkladAdministracji({ children }: { children: ReactNode }) {
  const admin = await adresAdministratora();
  if (!admin) redirect(adresStrefy("/panel"));

  return (
    <div className="min-h-screen bg-[var(--color-bg-page)]">
      <header className="bg-[var(--color-bg-hero)] text-[var(--color-text-light)]">
        <div className="mx-auto max-w-[var(--container-wide)] px-6 py-6">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <div>
              <p className="text-xs uppercase tracking-[0.18em] text-[var(--color-brand-gold)]">
                e-kancelaria.app
              </p>
              <h1 className="font-display text-2xl font-bold">Administracja</h1>
            </div>
            <p className="text-sm text-[var(--color-text-light-muted)]">
              {admin} · <Link href={adresStrefy("/panel")} className="underline hover:text-[var(--color-text-light)]">panel klienta</Link>
            </p>
          </div>
          <nav className="mt-5 flex flex-wrap gap-1">
            {ZAKLADKI.map((z) => (
              <Link
                key={z.href}
                href={z.href}
                className="px-4 py-2 rounded-full text-sm font-medium text-[var(--color-text-light-secondary)] hover:text-[var(--color-text-light)] hover:bg-white/[0.06] transition-colors"
              >
                {z.etykieta}
              </Link>
            ))}
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-[var(--container-wide)] px-6 py-8">{children}</main>
    </div>
  );
}
