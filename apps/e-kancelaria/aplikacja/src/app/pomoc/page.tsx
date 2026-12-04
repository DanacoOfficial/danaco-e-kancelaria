// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, MessageSquare } from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import BreadcrumbJsonLd from "@/components/seo/BreadcrumbJsonLd";
import { OkruszekPomocy, PasekZaufania, TloNaglowka, IkonaTematu } from "@/components/pomoc/ElementyPomocy";
import { POMOC_WSPOLNE, STRONY_POMOCY } from "@/data/landing-pomoc";
import { DopisekNetto } from "@/components/ui/CenaNetto";

const OPIS =
  "Szybka pomoc prawna online: sprzeciw od nakazu zapłaty, pozew o rozwód, alimenty, spadek, wypowiedzenie, komornik, reklamacja. Wybierz temat sprawy.";

export const metadata: Metadata = {
  title: "Pomoc prawna online według tematu sprawy",
  description: OPIS,
  alternates: { canonical: "https://e-kancelaria.app/pomoc" },
  openGraph: {
    images: [{ url: "https://e-kancelaria.app/og-image.png", width: 1200, height: 630 }],
    title: "Pomoc prawna online według tematu sprawy | e-kancelaria.app",
    description: OPIS,
    url: "https://e-kancelaria.app/pomoc",
    siteName: "e-kancelaria.app — Kancelaria pomocy prawnej online",
    locale: "pl_PL",
    type: "website",
  },
};

const KARTA_UKLAD =
  "group flex h-full flex-col gap-4 p-6 rounded-2xl border transition-all duration-200 hover:shadow-lg hover:-translate-y-0.5 hover:border-[var(--color-brand-gold)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-brand-gold)]";
const KARTA = `${KARTA_UKLAD} border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)]`;
const KARTA_CIEMNA = `${KARTA_UKLAD} border-[var(--color-gold-alpha-35)] bg-[var(--color-bg-hero)]`;

export default function PomocPage() {
  return (
    <>
      <BreadcrumbJsonLd elementy={[{ name: "Pomoc", url: "/pomoc" }]} />
      <Navbar />
      <main id="main-content" tabIndex={-1}>
        <header className="relative pt-[112px] pb-14 overflow-hidden bg-[var(--color-bg-hero)]">
          <TloNaglowka />
          <div className="relative mx-auto max-w-[var(--container-wide)] px-6">
            <OkruszekPomocy />
            <div className="max-w-3xl">
              <p className="text-xs font-semibold tracking-[0.15em] uppercase text-[var(--color-brand-gold)] mb-4">
                {POMOC_WSPOLNE.eyebrow}
              </p>
              <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold font-display leading-[1.1] mb-6 text-[var(--color-text-light)]">
                W jakiej sprawie potrzebujesz pomocy?
              </h1>
              <p className="text-lg leading-relaxed text-[var(--color-text-light-secondary)]">
                Wybierz temat. Na stronie tematu sprawdzisz terminy, zawartość raportu i od razu opiszesz sprawę. {POMOC_WSPOLNE.cena}<DopisekNetto />.
              </p>
            </div>
          </div>
        </header>
        <PasekZaufania />

        <section aria-labelledby="tematy" className="mx-auto max-w-[var(--container-wide)] px-6 pt-16 pb-24">
          <h2 id="tematy" className="text-3xl md:text-4xl font-bold font-display mb-8 text-[var(--color-text-primary)]">
            Tematy spraw
          </h2>
          <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {STRONY_POMOCY.map((s) => (
              <li key={s.slug}>
                <Link href={`/pomoc/${s.slug}`} className={KARTA}>
                  <span aria-hidden="true" className="w-11 h-11 rounded-xl flex items-center justify-center bg-[var(--color-brand-50)]">
                    <IkonaTematu slug={s.slug} size={20} className="text-[var(--color-brand-primary)]" />
                  </span>
                  <div className="flex-1">
                    <h3 className="text-xl font-bold font-display leading-snug text-[var(--color-text-primary)] group-hover:text-[var(--color-brand-primary)] transition-colors">
                      {s.nazwa}
                    </h3>
                    <span className="block mt-1.5 text-sm leading-relaxed text-[var(--color-text-secondary)]">{s.opis}</span>
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--color-brand-primary)]">
                    Przejdź do tematu
                    <ArrowRight size={16} aria-hidden="true" />
                  </span>
                </Link>
              </li>
            ))}
            <li>
              <Link href="/zgloszenie" className={KARTA_CIEMNA}>
                <span aria-hidden="true" className="w-11 h-11 rounded-xl flex items-center justify-center bg-[var(--color-brand-gold-muted)]">
                  <MessageSquare size={20} className="text-[var(--color-brand-gold)]" />
                </span>
                <div className="flex-1">
                  <h3 className="text-xl font-bold font-display leading-snug text-[var(--color-text-light)]">Inna sprawa</h3>
                  <span className="block mt-1.5 text-sm leading-relaxed text-[var(--color-text-light-secondary)]">
                    Nie widzisz swojego tematu? Opisz sprawę, a dobierzemy rodzaj analizy.
                  </span>
                </div>
                <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--color-brand-gold)]">
                  {POMOC_WSPOLNE.ctaGlowne}
                  <ArrowRight size={16} aria-hidden="true" />
                </span>
              </Link>
            </li>
          </ul>
        </section>
      </main>
      <Footer />
    </>
  );
}
