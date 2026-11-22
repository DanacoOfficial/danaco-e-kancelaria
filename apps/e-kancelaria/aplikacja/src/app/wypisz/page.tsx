// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import Link from "next/link";
import { CheckCircle2, XCircle } from "lucide-react";

export const dynamic = "force-dynamic";

const WORKER_URL = process.env.NEXT_PUBLIC_WORKER_URL || "https://api.e-kancelaria.app";

export const metadata = {
  title: "Wypisanie z newslettera",
  robots: { index: false, follow: false },
};

async function unsubscribe(userId: string): Promise<boolean> {
  try {
    const res = await fetch(`${WORKER_URL}/newsletter/unsubscribe`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId }),
      cache: "no-store",
    });
    return res.ok;
  } catch {
    return false;
  }
}

export default async function WypiszPage({
  searchParams,
}: {
  searchParams: Promise<{ u?: string }>;
}) {
  const sp = await searchParams;
  const userId = sp.u;
  const ok = userId ? await unsubscribe(userId) : false;

  return (
    <main id="main-content" tabIndex={-1} className="min-h-dvh flex items-center justify-center bg-[var(--color-bg-page)] px-6">
      <div className="max-w-md w-full text-center bg-[var(--color-bg-surface)] rounded-[var(--radius-card)] border border-[var(--color-border-subtle)] p-8">
        {ok ? (
          <>
            <div className="inline-flex w-14 h-14 rounded-full bg-[var(--color-brand-50)] items-center justify-center mb-4">
              <CheckCircle2 className="text-[var(--color-brand-primary)]" size={28} />
            </div>
            <h1 className="text-2xl font-bold mb-3 font-display">Wypisano z newslettera</h1>
            <p className="text-sm text-[var(--color-text-secondary)] mb-6">
              Nie będziemy wysyłać Ci więcej poradników i nowinek prawnych.
              Twoje konto i dostęp do spraw nie są zmienione.
            </p>
          </>
        ) : (
          <>
            <div className="inline-flex w-14 h-14 rounded-full bg-[var(--color-error-bg)] items-center justify-center mb-4">
              <XCircle className="text-[var(--color-error)]" size={28} />
            </div>
            <h1 className="text-2xl font-bold mb-3 font-display">Link nieprawidłowy</h1>
            <p className="text-sm text-[var(--color-text-secondary)] mb-6">
              Nie udało się wypisać z newslettera. Link mógł wygasnąć albo jest niepoprawny.
              Możesz wypisać się z panelu po zalogowaniu albo napisać do nas na support@e-kancelaria.app.
            </p>
          </>
        )}
        <Link
          href="/"
          className="inline-flex px-5 py-2.5 rounded-[var(--radius-button)] bg-[var(--color-brand-primary)] text-white text-sm font-semibold hover:bg-[var(--color-brand-primary-hover)] transition-colors"
        >
          Wróć na stronę główną
        </Link>
      </div>
    </main>
  );
}
