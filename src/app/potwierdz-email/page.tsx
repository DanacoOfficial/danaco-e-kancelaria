import { redirect } from "next/navigation";
import Link from "next/link";

export const dynamic = "force-dynamic";

const WORKER_URL = process.env.NEXT_PUBLIC_WORKER_URL || "https://api.e-kancelaria.app";

export default async function PotwierdzEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string; purpose?: string }>;
}) {
  const sp = await searchParams;
  const token = sp.token;
  const purpose = sp.purpose || "login";

  if (token) {
    const params = new URLSearchParams({ token, purpose });
    redirect(`${WORKER_URL}/auth/verify?${params.toString()}`);
  }

  return (
    <main className="min-h-dvh flex items-center justify-center bg-[var(--color-bg-page)] px-6">
      <div className="max-w-md w-full text-center bg-[var(--color-bg-surface)] rounded-[var(--radius-card)] border border-[var(--color-border-subtle)] p-8">
        <h1 className="text-2xl font-bold mb-3 font-display">Brak tokenu</h1>
        <p className="text-sm text-[var(--color-text-secondary)] mb-6">
          Ten adres działa tylko z linkiem przesłanym na email. Sprawdź skrzynkę
          albo poproś o nowy link logowania.
        </p>
        <Link
          href="/zaloguj"
          className="inline-flex px-5 py-2.5 rounded-[var(--radius-button)] bg-[var(--color-brand-primary)] text-white text-sm font-semibold hover:bg-[var(--color-brand-primary-hover)] transition-colors"
        >
          Przejdź do logowania
        </Link>
      </div>
    </main>
  );
}
