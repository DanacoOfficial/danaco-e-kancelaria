import type { Metadata } from "next";
import Link from "next/link";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { PREMIUM_PLAN } from "@/data/plans";

export const metadata: Metadata = {
  title: "Konsultacja ekspercka — analiza osobista",
  description:
    "Pisemna konsultacja prawna dla spraw o najwyższej stawce: indywidualna analiza, weryfikacja wyników platformy, rekomendacje taktyczne. Odpowiedź w 24 godziny.",
  alternates: { canonical: "https://e-kancelaria.app/konsultacja" },
  openGraph: {
    title: "Konsultacja ekspercka | e-kancelaria.app",
    description: "Analiza prowadzona osobiście, odpowiedź w 24 godziny.",
    url: "https://e-kancelaria.app/konsultacja",
    siteName: "e-kancelaria.app",
    locale: "pl_PL",
    type: "website",
    images: [{ url: "https://e-kancelaria.app/og-image.png", width: 1200, height: 630, alt: "Konsultacja ekspercka" }],
  },
};

export default function KonsultacjaPage() {
  return (
    <>
      <Navbar />
      <main id="main-content" tabIndex={-1} className="min-h-dvh bg-[var(--color-bg)] px-4 pt-28 pb-20">
        <div className="max-w-3xl mx-auto">
          <nav aria-label="Ścieżka" className="text-sm text-[var(--color-text-muted)] mb-6">
            <Link href="/" className="hover:underline">Start</Link> ·{" "}
            <Link href="/cennik" className="hover:underline">Cennik</Link> · Konsultacja ekspercka
          </nav>
          <span className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--color-brand-gold)]">
            Pakiet premium
          </span>
          <h1 className="text-3xl sm:text-4xl font-semibold mt-2 mb-3">{PREMIUM_PLAN.name}</h1>
          <p className="text-lg text-[var(--color-text-secondary)] mb-2">{PREMIUM_PLAN.tagline}</p>
          <p className="text-2xl font-semibold mb-8">{PREMIUM_PLAN.price} zł</p>

          <div className="rounded-2xl border border-[var(--color-border)] p-6 mb-8">
            <h2 className="text-lg font-semibold mb-4">Co obejmuje</h2>
            <ul className="space-y-2">
              {PREMIUM_PLAN.features.map((f) => (
                <li key={f} className="flex gap-2 text-[var(--color-text-secondary)]">
                  <span aria-hidden className="text-[var(--color-brand-gold)]">✓</span>{f}
                </li>
              ))}
            </ul>
            <p className="text-sm text-[var(--color-text-muted)] mt-4">
              Zakres dokumentów: do {PREMIUM_PLAN.docLimit.pages} stron / {PREMIUM_PLAN.docLimit.mb} MB.
            </p>
          </div>

          <div className="rounded-2xl bg-[var(--color-surface)] border border-[var(--color-border)] p-6 mb-8">
            <h2 className="text-lg font-semibold mb-2">Jak zamówić</h2>
            <p className="text-[var(--color-text-secondary)] mb-4">
              Konsultacja ekspercka jest prowadzona indywidualnie. Napisz na adres poniżej z krótkim opisem sprawy —
              odezwiemy się z potwierdzeniem i dalszymi krokami. Odpowiedź na konsultację w ciągu 24 godzin od kompletu materiałów.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link href="/zgloszenie?pakiet=konsultacja-ekspercka"
                className="inline-block rounded-xl bg-[var(--color-brand-gold-dark)] text-white px-6 py-3 font-medium">
                Zamów konsultację — 1 000 zł
              </Link>
              <a href="mailto:support@e-kancelaria.app?subject=Konsultacja%20ekspercka"
                className="inline-block rounded-xl bg-[var(--color-brand-primary)] text-white px-6 py-3 font-medium">
                Napisz: support@e-kancelaria.app
              </a>
            </div>
          </div>

          <p className="text-sm text-[var(--color-text-muted)]">
            Potrzebujesz szybciej i taniej? <Link href="/zgloszenie" className="text-[var(--color-brand-gold)] hover:underline">Zamów analizę online od 149 zł</Link> —
            wynik w 15 minut.
          </p>
        </div>
      </main>
      <Footer />
    </>
  );
}
