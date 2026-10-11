import type { Metadata } from "next";
import Link from "next/link";
import { DopisekNetto } from "@/components/ui/CenaNetto";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { NAJTANSZY_PAKIET, PREMIUM_PLAN } from "@/data/plans";
import { CZAS_KONSULTACJI, KROTKO_CZAS_ANALIZY, POCZATEK_LICZENIA } from "@/data/czas-realizacji";
import BreadcrumbJsonLd from "@/components/seo/BreadcrumbJsonLd";

// Jedna kolejność zamówienia: formularz zgłoszenia; e-mail tylko na pytania przed zamówieniem (SALES-10).
const ADRES_ZAMOWIENIA_KONSULTACJI = `/zgloszenie?pakiet=${PREMIUM_PLAN.id}`;

export const metadata: Metadata = {
  title: "Konsultacja ekspercka — analiza osobista",
  description:
    `Pisemna konsultacja prawna dla spraw o najwyższej stawce: indywidualna analiza, weryfikacja wyników platformy, rekomendacje taktyczne. Odpowiedź ${CZAS_KONSULTACJI.odpowiedz}.`,
  alternates: { canonical: "https://e-kancelaria.app/konsultacja" },
  openGraph: {
    title: "Konsultacja ekspercka | e-kancelaria.app",
    description: `Analiza prowadzona osobiście, odpowiedź ${CZAS_KONSULTACJI.odpowiedz}.`,
    url: "https://e-kancelaria.app/konsultacja",
    siteName: "e-kancelaria.app",
    locale: "pl_PL",
    type: "website",
    images: [{ url: "https://e-kancelaria.app/og-image.png", width: 1200, height: 630, alt: "Konsultacja ekspercka" }],
  },
};


const KROKI_KONSULTACJI = [
  "Zamawiasz konsultację i opłacasz ją na stronie zgłoszenia; sprawę opisujesz tak samo jak w analizie online i dołączasz dokumenty.",
  "W wiadomości e-mail dostajesz odsyłacz do wyboru terminu: proponujesz do trzech terminów i formę konsultacji (pisemna, telefoniczna albo wideo).",
  `Ekspert potwierdza dostępność, a ustalony termin przychodzi do Ciebie e-mailem. Odpowiedź na konsultację dostajesz ${CZAS_KONSULTACJI.odpowiedz}.`,
  "Po konsultacji możesz zadać dodatkowe pytania do tej samej sprawy; wynik i pismo otrzymujesz w formacie PDF.",
];

const PYTANIA_KONSULTACJI = [
  {
    pytanie: "Czym konsultacja różni się od analizy online?",
    odpowiedz:
      "Analizę online przygotowuje system na podstawie bazy prawa Danaco LEX, od 149 zł netto. Konsultacja ekspercka obejmuje pełną Kompleksową pomoc oraz indywidualną analizę i weryfikację wyników przez eksperta.",
  },
  {
    pytanie: "Dla jakich spraw jest przeznaczona?",
    odpowiedz:
      "Dla spraw o najwyższej stawce, w których oprócz analizy platformy potrzebujesz indywidualnej oceny eksperta. Obejmuje te same rodzaje spraw, które obsługuje platforma.",
  },
  {
    pytanie: "Ile dokumentów mogę dołączyć?",
    odpowiedz: `Do ${PREMIUM_PLAN.docLimit.pages} stron i ${PREMIUM_PLAN.docLimit.mb} MB materiałów do jednej sprawy.`,
  },
  {
    pytanie: "Czy konsultacja zastępuje adwokata albo radcę prawnego?",
    odpowiedz:
      "Nie. Konsultacja pomaga zrozumieć sytuację i przygotować dokumenty; reprezentowanie w sądzie pozostaje po stronie adwokata lub radcy prawnego.",
  },
];

export default function KonsultacjaPage() {
  return (
    <>
      <BreadcrumbJsonLd elementy={[{ name: "Konsultacja ekspercka", url: "/konsultacja" }]} />
      <Navbar />
      <main id="main-content" tabIndex={-1} className="min-h-dvh bg-[var(--color-bg)] px-4 pt-28 pb-20">
        <div className="max-w-3xl mx-auto">
          <nav aria-label="Ścieżka" className="text-sm text-[var(--color-text-muted)] mb-6">
            <Link href="/" className="hover:underline">Start</Link> ·{" "}
            <Link href="/cennik" className="hover:underline">Cennik</Link> · Konsultacja ekspercka
          </nav>
          <span className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--color-brand-gold-ink)]">
            Pakiet premium
          </span>
          <h1 className="text-3xl sm:text-4xl font-semibold mt-2 mb-3">{PREMIUM_PLAN.name}</h1>
          <p className="text-lg text-[var(--color-text-secondary)] mb-2">{PREMIUM_PLAN.tagline}</p>
          <p className="text-2xl font-semibold mb-8">{PREMIUM_PLAN.price} zł<DopisekNetto className="text-[var(--color-text-muted)]" /></p>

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
              Konsultację zamawiasz formularzem zgłoszenia: opisujesz sprawę, dołączasz dokumenty i opłacasz zamówienie.
              Odpowiedź na konsultację dostajesz {CZAS_KONSULTACJI.odpowiedz}.
            </p>
            <Link href={ADRES_ZAMOWIENIA_KONSULTACJI}
              className="inline-block rounded-xl bg-[var(--color-brand-gold-dark)] text-white px-6 py-3 font-medium">
              Zamów konsultację — {PREMIUM_PLAN.price.toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ")} zł netto
            </Link>
            <p className="text-sm text-[var(--color-text-muted)] mt-4">
              Masz pytanie przed zamówieniem? Napisz na{" "}
              <a href="mailto:support@e-kancelaria.app?subject=Konsultacja%20ekspercka" className="text-[var(--color-brand-gold-ink)] underline hover:no-underline">
                support@e-kancelaria.app
              </a>.
            </p>
          </div>


          <div className="rounded-2xl border border-[var(--color-border)] p-6 mb-8">
            <h2 className="text-lg font-semibold mb-4">Jak przebiega konsultacja</h2>
            <ol className="space-y-3 text-[var(--color-text-secondary)] list-decimal pl-5">
              {KROKI_KONSULTACJI.map((k) => (
                <li key={k}>{k}</li>
              ))}
            </ol>
          </div>

          <div className="rounded-2xl border border-[var(--color-border)] p-6 mb-8">
            <h2 className="text-lg font-semibold mb-4">Najczęstsze pytania o konsultację</h2>
            <dl className="space-y-4">
              {PYTANIA_KONSULTACJI.map((p) => (
                <div key={p.pytanie}>
                  <dt className="font-medium">{p.pytanie}</dt>
                  <dd className="text-[var(--color-text-secondary)] mt-1">{p.odpowiedz}</dd>
                </div>
              ))}
            </dl>
          </div>

          <p className="text-sm text-[var(--color-text-muted)]">
            Potrzebujesz szybciej i taniej? <Link href="/zgloszenie" className="text-[var(--color-brand-gold-ink)] underline hover:no-underline">Zamów analizę online od {NAJTANSZY_PAKIET.price} zł netto</Link> —
            wynik {KROTKO_CZAS_ANALIZY} {POCZATEK_LICZENIA}.
          </p>
        </div>
      </main>
      <Footer />
    </>
  );
}
