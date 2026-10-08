import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import BreadcrumbJsonLd from "@/components/seo/BreadcrumbJsonLd";
import { POMOC_WSPOLNE, STRONY_POMOCY } from "@/data/landing-pomoc";

const OPIS =
  "Nakaz zapłaty, windykacja, rozwód, alimenty, spadek, praca, najem, umowy i reklamacje. Wybierz temat i sprawdź, jak wygląda analiza sprawy online.";

export const metadata: Metadata = {
  title: "Pomoc prawna online według tematu sprawy",
  description: OPIS,
  alternates: { canonical: "https://e-kancelaria.app/pomoc" },
  openGraph: {
    images: [{ url: "https://e-kancelaria.app/og-image.png", width: 1200, height: 630 }],
    title: "Pomoc prawna online według tematu sprawy | e-kancelaria.app",
    description: OPIS,
    url: "https://e-kancelaria.app/pomoc",
    siteName: "e-kancelaria.app",
    locale: "pl_PL",
    type: "website",
  },
};

export default function PomocPage() {
  return (
    <>
      <BreadcrumbJsonLd elementy={[{ name: "Pomoc", url: "/pomoc" }]} />
      <Navbar />
      <main id="main-content" tabIndex={-1}>
        <section className="bg-[var(--color-bg-hero)]">
          <div className="max-w-[var(--container-wide)] mx-auto px-6 pt-28 pb-14 lg:pt-36">
            <p className="text-xs font-semibold tracking-[0.15em] uppercase text-[var(--color-brand-gold)] mb-4">
              {POMOC_WSPOLNE.eyebrow}
            </p>
            <h1 className="max-w-3xl text-3xl md:text-5xl font-bold font-display text-[var(--color-text-light)] leading-tight">
              W jakiej sprawie potrzebujesz pomocy?
            </h1>
            <p className="max-w-2xl mt-5 text-lg text-[var(--color-text-light-muted)]">
              Wybierz temat. Na stronie tematu sprawdzisz terminy, zawartość raportu i od razu opiszesz sprawę.
            </p>
          </div>
        </section>
        <section className="max-w-[var(--container-wide)] mx-auto px-6 py-12">
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {STRONY_POMOCY.map((s) => (
              <li key={s.slug}>
                <Link
                  href={`/pomoc/${s.slug}`}
                  className="flex h-full flex-col rounded-[var(--radius-card)] border border-[var(--color-border-subtle)] p-5 hover:border-[var(--color-brand-gold)] transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-brand-gold)]"
                >
                  <span className="font-semibold text-[var(--color-text-primary)]">{s.h1}</span>
                  <span className="mt-1.5 flex-1 text-sm text-[var(--color-text-secondary)]">{s.lead}</span>
                  <span className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-[var(--color-brand-primary)]">
                    Przejdź do tematu
                    <ArrowRight size={16} aria-hidden="true" />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-10 text-xs leading-relaxed text-[var(--color-text-muted)]">{POMOC_WSPOLNE.zastrzezenie}</p>
        </section>
      </main>
      <Footer />
    </>
  );
}
