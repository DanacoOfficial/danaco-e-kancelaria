// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowRight, FileCheck, Info, Mail } from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { breadcrumbSchema } from "@/lib/schema";

// Decyzja właściciela z 09.10.2026: pomoc pro bono jest uznaniowa i rozpatruje ją support, bez progów i kryteriów.
const ADRES_SUPPORTU = "support@e-kancelaria.app";
const ODSYLACZ_SUPPORTU = `mailto:${ADRES_SUPPORTU}?subject=${encodeURIComponent("Pomoc pro bono")}`;

export const metadata: Metadata = {
  title: "Pomoc pro bono",
  description:
    "Pomoc pro bono w e-kancelaria.app jest uznaniowa: każdą prośbę rozpatruje indywidualnie support. Napisz na support@e-kancelaria.app.",
  alternates: { canonical: "https://e-kancelaria.app/pro-bono" },
  openGraph: {
    images: [{ url: "https://e-kancelaria.app/og-image.png", width: 1200, height: 630 }],
    title: "Pomoc pro bono",
    description: "Pomoc pro bono jest uznaniowa i rozpatrywana indywidualnie przez support e-kancelaria.app.",
    url: "https://e-kancelaria.app/pro-bono",
    siteName: "e-kancelaria.app",
    locale: "pl_PL",
    type: "website",
  },
};

const breadcrumbs = breadcrumbSchema([
  { name: "Start", url: "/" },
  { name: "Pomoc pro bono", url: "/pro-bono" },
]);

const KROKI = [
  {
    tytul: "Napisz do supportu",
    tresc: `Wyślij wiadomość na ${ADRES_SUPPORTU} z tematem „Pomoc pro bono”. Opisz krótko sprawę, wskaż termin, jeśli biegnie, i napisz, dlaczego prosisz o pomoc nieodpłatną.`,
  },
  {
    tytul: "Support rozpatruje prośbę indywidualnie",
    tresc: "Nie stosujemy progów dochodowych ani automatycznych kryteriów. Każdą prośbę ocenia support; w razie potrzeby poprosi o uzupełnienie informacji.",
  },
  {
    tytul: "Odpowiedź przychodzi e-mailem",
    tresc: "Support odpowiada na adres, z którego napisano, i przekazuje decyzję. Jeżeli pomoc zostanie przyznana, wiadomość określa jej zakres i dalsze kroki.",
  },
];

export default function ProBonoPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbs) }}
      />
      <Navbar />
      <main id="main-content" className="bg-[var(--color-bg-page)]">
        <header className="relative overflow-hidden" style={{ background: "var(--color-bg-hero)" }}>
          <div className="relative mx-auto max-w-[var(--container-wide)] px-6 pt-28 pb-20">
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-sm mb-8 hover:underline"
              style={{ color: "var(--color-text-light-muted)" }}
            >
              <ArrowLeft size={14} />
              Strona główna
            </Link>

            <div className="max-w-4xl">
              <div className="flex items-center gap-3 mb-5">
                <div className="w-10 h-px bg-[var(--color-brand-gold)]" />
                <span className="text-sm font-semibold uppercase tracking-[0.1em] text-[var(--color-brand-gold)]">
                  Pomoc pro bono
                </span>
              </div>

              <h1
                className="text-4xl md:text-5xl lg:text-6xl font-bold font-display leading-[1.05] mb-6"
                style={{ color: "var(--color-text-light)" }}
              >
                Pomoc pro bono —{" "}
                <span className="text-[var(--color-brand-gold)]">rozpatrywana indywidualnie</span>
              </h1>

              <p className="text-xl leading-relaxed max-w-3xl" style={{ color: "var(--color-text-light-secondary)" }}>
                Pomoc pro bono nie jest pakietem ani programem z automatycznymi kryteriami. Jeżeli nie
                możesz opłacić analizy, napisz do supportu. Każdą prośbę rozpatrujemy indywidualnie,
                a decyzja o udzieleniu pomocy i jej zakresie ma charakter uznaniowy.
              </p>
            </div>
          </div>
        </header>

        <section className="py-16">
          <div className="mx-auto max-w-[var(--container-wide)] px-6">
            <div className="flex items-center gap-3 mb-4">
              <FileCheck size={20} className="text-[var(--color-brand-gold)]" />
              <span className="text-sm font-semibold uppercase tracking-[0.1em] text-[var(--color-brand-gold-ink)]">
                Jak poprosić o pomoc
              </span>
            </div>
            <h2 className="text-3xl md:text-4xl font-bold font-display mb-10 max-w-3xl">
              Prośbę kierujesz do supportu
            </h2>

            <ol className="space-y-6">
              {KROKI.map((krok, i) => (
                <li
                  key={krok.tytul}
                  className="flex gap-6 p-6 rounded-2xl bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)]"
                >
                  <div className="shrink-0 w-12 h-12 rounded-full bg-[var(--color-brand-gold)]/15 border-2 border-[var(--color-brand-gold)]/40 flex items-center justify-center text-xl font-bold font-display text-[var(--color-brand-gold-ink)]">
                    {i + 1}
                  </div>
                  <div className="flex-1">
                    <h3 className="text-lg font-bold mb-2">{krok.tytul}</h3>
                    <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">{krok.tresc}</p>
                  </div>
                </li>
              ))}
            </ol>

            <div className="mt-8 p-5 rounded-xl bg-[var(--color-brand-primary)]/5 border-l-4 border-[var(--color-brand-primary)] flex items-start gap-3">
              <Info size={18} className="text-[var(--color-brand-primary)] shrink-0 mt-0.5" />
              <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">
                Zgłoszenie prośby nie oznacza przyznania pomocy. Jeżeli w Twojej sprawie biegnie termin
                procesowy, nie czekaj na odpowiedź — termin biegnie niezależnie od rozpatrywania prośby.
              </p>
            </div>
          </div>
        </section>

        <section id="kontakt" className="pb-20 scroll-mt-24">
          <div className="mx-auto max-w-[var(--container-wide)] px-6">
            <div
              className="relative overflow-hidden p-10 md:p-14 rounded-2xl text-[var(--color-text-light)]"
              style={{ background: "var(--color-bg-hero)" }}
            >
              <div className="relative z-10 max-w-2xl">
                <div className="flex items-center gap-3 mb-4">
                  <Mail size={18} className="text-[var(--color-brand-gold)]" />
                  <span className="text-xs font-semibold uppercase tracking-[0.15em] text-[var(--color-brand-gold)]">
                    Kontakt z supportem
                  </span>
                </div>
                <h2 className="text-3xl md:text-4xl font-bold font-display mb-4" style={{ color: "var(--color-text-light)" }}>
                  Napisz na {ADRES_SUPPORTU}
                </h2>
                <p className="text-lg mb-8" style={{ color: "var(--color-text-light-secondary)" }}>
                  W temacie wpisz „Pomoc pro bono”. Opisz sprawę i swoją sytuację — support odpowie e-mailem.
                </p>
                <div className="flex flex-wrap gap-3">
                  <a
                    href={ODSYLACZ_SUPPORTU}
                    className="inline-flex items-center gap-2 px-7 py-3.5 rounded-[var(--radius-button)] bg-[var(--color-brand-gold-dark)] text-white font-bold hover:opacity-90 transition-opacity"
                  >
                    <Mail size={16} />
                    Napisz do supportu
                  </a>
                  <Link
                    href="/cennik"
                    className="inline-flex items-center gap-2 px-6 py-3.5 rounded-[var(--radius-button)] border border-white/30 text-white font-semibold hover:bg-white/10 transition-colors"
                  >
                    Zobacz cennik
                    <ArrowRight size={14} />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
