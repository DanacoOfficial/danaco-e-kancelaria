// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import type { Metadata } from "next";
import Link from "next/link";

import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import SubpageHero from "@/components/layout/SubpageHero";

import { cities } from "@/data/cities";
import { topics } from "@/data/topics";
import { STRONY_POMOCY } from "@/data/landing-pomoc";
import { precedensy } from "@/data/precedensy";
import { PORADY } from "@/data/porady";
import { WZORY } from "@/data/tresci";
import { LEGAL_URLS } from "@/data/legal/url-mapping";
import { AKTY_PRZEPISOW, adresArtykulu, numerCzytelny } from "@/data/przepisy";
import { adresStrefy } from "@/lib/strefa-klienta";

export const metadata: Metadata = {
  title: "Mapa strony",
  description: "Pełna mapa strony e-kancelaria.app — wszystkie podstrony, miasta i tematy prawne.",
  alternates: { canonical: "https://e-kancelaria.app/mapa-strony" },
  // noindex, ale follow: robot ma przechodzić po linkach do podstron.
  robots: { index: false, follow: true },
};

const LINK_CLS =
  "text-sm text-[var(--color-text-secondary)] hover:text-[var(--color-brand-primary)] transition-colors";

const HEADING_CLS =
  "text-xs font-bold uppercase tracking-wider text-[var(--color-text-muted)] mb-3";

function SitemapSection({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-[var(--radius-card)] border border-[var(--color-border-subtle)] p-6">
      <h2 className="text-base font-bold text-[var(--color-text-primary)] mb-4 pb-2 border-b border-[var(--color-border-subtle)]">
        {title}
      </h2>
      {children}
    </div>
  );
}

export default function MapaStronyPage() {
  return (
    <>
      <Navbar />
      <main id="main-content">
        <SubpageHero
          variant="flat"
          breadcrumbs={[{ label: "Start", href: "/" }, { label: "Mapa strony" }]}
          label="Nawigacja"
          title="Mapa strony"
          description="Wszystkie podstrony e-kancelaria.app — usługi, miasta, tematy prawne i dokumenty."
        />

        <section className="mx-auto max-w-[var(--container-wide)] px-6 py-14 space-y-8">

          {/* Strony główne */}
          <SitemapSection title="Strony główne">
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {[
                { href: "/", label: "Strona główna" },
                { href: "/jak-to-dziala", label: "Jak to działa" },
                { href: "/cennik", label: "Cennik" },
                { href: "/przepisy", label: "Baza przepisów prawa polskiego" },
                { href: "/przepisy/szukaj", label: "Wyszukiwarka prawa Danaco LEX" },
                { href: "/instytucje", label: "Repozytorium instytucji — sądy, prokuratury, komornicy" },
                { href: "/jakie-sprawy", label: "Jakie sprawy obsługujemy" },
                { href: "/pomoc", label: "Pomoc według tematu sprawy" },
                { href: "/porady", label: "Poradniki prawne" },
                { href: "/wzory", label: "Wzory pism z instrukcją" },
                { href: "/uslugi", label: "Usługi prawne online" },
                { href: "/konsultacja", label: "Konsultacja ekspercka" },
                { href: "/zgloszenie", label: "Zgłoś sprawę" },
                { href: "/repozytorium", label: "Repozytorium bazy Danaco LEX" },
                { href: "/zagadnienia", label: "Zagadnienia prawne" },
                { href: "/komentarze", label: "Komentarze do przepisów" },
                { href: "/linie", label: "Linie orzecznicze" },
                { href: "/klauzule", label: "Klauzule niedozwolone" },
                { href: "/slownik", label: "Słownik bazy" },
                { href: "/precedensy", label: "Biblioteka Precedensów" },
                { href: "/legal-atlas", label: "Legal Atlas — wykaz sądów" },
                { href: "/przyklad-analizy", label: "Przykład analizy prawnej" },
                { href: "/lexarena", label: "LexArena — Symulator Rozprawy (wkrótce)" },
                { href: "/pro-bono", label: "Pomoc pro bono" },
                { href: "/wkrotce", label: "Już wkrótce — roadmap" },
                { href: "/dla-firm", label: "Dla firm" },
                { href: "/dla-kancelarii", label: "Dla kancelarii" },
                { href: "/dla-mediow", label: "Strefa dla mediów" },
                { href: "/o-nas", label: "O nas" },
                { href: "/kontakt", label: "Kontakt" },
                { href: "/miasta", label: "Pomoc prawna — wszystkie miasta" },
                { href: adresStrefy("/zaloguj"), label: "Logowanie" },
              ].map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className={LINK_CLS}>{l.label}</Link>
                </li>
              ))}
            </ul>
          </SitemapSection>

          <SitemapSection title="Pomoc według tematu sprawy">
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {STRONY_POMOCY.map((s) => (
                <li key={s.slug}>
                  <Link href={`/pomoc/${s.slug}`} className={LINK_CLS}>{s.nazwa}</Link>
                </li>
              ))}
            </ul>
          </SitemapSection>

          {/* Poradniki */}
          <SitemapSection title="Poradniki prawne">
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {[
                { href: "/porady", label: "Wszystkie poradniki" },
                ...PORADY.map((p) => ({ href: `/porady/${p.slug}`, label: p.tytul })),
              ].map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className={LINK_CLS}>{l.label}</Link>
                </li>
              ))}
            </ul>
          </SitemapSection>

          <SitemapSection title="Wzory pism">
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <li><Link href="/wzory" className={LINK_CLS}>Wszystkie wzory pism</Link></li>
              {WZORY.map((w) => (
                <li key={w.slug}>
                  <Link href={`/wzory/${w.slug}`} className={LINK_CLS}>{w.nazwa}</Link>
                </li>
              ))}
            </ul>
          </SitemapSection>

          {/* Przepisy: jedyna, poza mapą XML, ścieżka robota do artykułów (07.10.2026) */}
          <SitemapSection title="Przepisy z komentarzem praktycznym">
            <div className="space-y-5">
              {AKTY_PRZEPISOW.map((akt) => (
                <div key={akt.slug}>
                  <h3 className={HEADING_CLS}>
                    <Link href={`/przepisy/${akt.slug}`} className="hover:text-[var(--color-brand-primary)]">{akt.nazwa}</Link>
                  </h3>
                  <ul className="flex flex-wrap gap-x-4 gap-y-1">
                    {akt.artykuly.map((n) => (
                      <li key={n}>
                        <Link href={adresArtykulu(akt.slug, n)} className={LINK_CLS}>art. {numerCzytelny(n, akt.slug)} {akt.skrot}</Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </SitemapSection>

          {/* Biblioteka Precedensów */}
          <SitemapSection title="Biblioteka Precedensów">
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <li>
                <Link href="/precedensy" className={LINK_CLS}>
                  Wszystkie precedensy (hub)
                </Link>
              </li>
              {precedensy.map((p) => (
                <li key={p.slug}>
                  <Link href={`/precedensy/${p.slug}`} className={LINK_CLS}>
                    {p.signature} — {p.title}
                  </Link>
                </li>
              ))}
            </ul>
          </SitemapSection>

          {/* Miasta */}
          <SitemapSection title="Pomoc prawna według miast">
            <ul className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2">
              {cities.map((c) => (
                <li key={c.slug}>
                  <Link href={`/miasta/${c.slug}`} className={LINK_CLS}>
                    {c.name}
                  </Link>
                </li>
              ))}
            </ul>
          </SitemapSection>

          {/* Matrix miast × tematów */}
          <SitemapSection title="Pomoc prawna — tematy w miastach">
            <div className="space-y-6">
              {topics.map((t) => (
                <div key={t.slug}>
                  <p className={HEADING_CLS}>{t.name}</p>
                  <ul className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2">
                    {cities.map((c) => (
                      <li key={c.slug}>
                        <Link href={`/${t.slug}/${c.slug}`} className={LINK_CLS}>
                          {t.shortName} — {c.name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </SitemapSection>

          {/* Dokumenty prawne — publicznie indeksowalne */}
          <SitemapSection title="Dokumenty prawne i informacyjne">
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {LEGAL_URLS.map((entry) => (
                <li key={entry.url}>
                  <Link href={`/${entry.url}`} className={LINK_CLS}>
                    {entry.breadcrumbLabel}
                  </Link>
                </li>
              ))}
            </ul>
          </SitemapSection>

        </section>
      </main>
      <Footer />
    </>
  );
}
