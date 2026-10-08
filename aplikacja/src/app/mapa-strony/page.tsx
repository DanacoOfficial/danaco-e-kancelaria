import type { Metadata } from "next";
import Link from "next/link";

import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import SubpageHero from "@/components/layout/SubpageHero";

import { cities } from "@/data/cities";
import { topics } from "@/data/topics";
import { STRONY_POMOCY } from "@/data/landing-pomoc";
import { precedensy } from "@/data/precedensy";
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
                { href: "/precedensy", label: "Biblioteka Precedensów" },
                { href: "/legal-atlas", label: "Legal Atlas — mapa ryzyk" },
                { href: "/przyklad-analizy", label: "Przykład analizy prawnej" },
                { href: "/lexarena", label: "LexArena — Symulator Rozprawy AI (wkrótce)" },
                { href: "/pro-bono", label: "Pro Bono Layer (wkrótce)" },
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
                { href: "/porady/sprzeciw-od-nakazu-zaplaty", label: "Sprzeciw od nakazu zapłaty" },
                { href: "/porady/wezwanie-do-zaplaty-parking-market", label: "Wezwanie za parking pod marketem" },
                { href: "/porady/mandat-za-przekroczenie-predkosci", label: "Mandat za prędkość — przyjąć czy nie?" },
                { href: "/porady/kontrola-drogowa-prawa-kierowcy", label: "Kontrola drogowa — prawa kierowcy" },
                { href: "/porady/windykacja-jak-sie-bronic", label: "Windykacja — jak się bronić" },
                { href: "/porady/wypowiedzenie-umowy-o-prace", label: "Wypowiedzenie umowy o pracę" },
                { href: "/porady/analiza-umowy-online", label: "Analiza umowy online" },
                { href: "/porady/reklamacja-konsumenta", label: "Reklamacja towaru" },
                { href: "/porady/odszkodowanie-za-wypadek", label: "Odszkodowanie za wypadek" },
                { href: "/porady/alimenty-jak-uzyskac", label: "Alimenty — jak uzyskać" },
                { href: "/porady/rozwod-krok-po-kroku", label: "Rozwód krok po kroku" },
                { href: "/porady/egzekucja-komornicza-w-pigulce", label: "Egzekucja komornicza" },
                { href: "/porady/upadlosc-konsumencka", label: "Upadłość konsumencka" },
                { href: "/porady/e-sad-elektroniczny-nakaz-zaplaty", label: "E-Sąd (EPU)" },
              ].map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className={LINK_CLS}>{l.label}</Link>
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
