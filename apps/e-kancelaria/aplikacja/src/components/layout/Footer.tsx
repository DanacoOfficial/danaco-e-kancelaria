// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Mail, Shield, ArrowRight, ArrowUp, Lock, CheckCircle, Globe, ChevronDown } from "lucide-react";
import { cities } from "@/data/cities";
import { otworzUstawieniaCookies } from "@/lib/zgoda-cookies";
import { METODY_PLATNOSCI_PASEK } from "@/data/metody-platnosci";
import { NAJTANSZY_PAKIET, NAJTANSZY_PAKIET_Z_PISMEM } from "@/data/plans";
import { otworzDokumentPrawny } from "./legal-hub-zdarzenie";
import { czyNachodzi, prostokatyChronionych } from "@/lib/omijanie-przyciskow";

const CENA_ANALIZY = NAJTANSZY_PAKIET.price;
const CENA_PISMA = NAJTANSZY_PAKIET_Z_PISMEM.price;

const LINK_CLASS = "text-sm text-[var(--color-text-light-muted)] hover:text-[var(--color-text-light)] transition-colors py-0.5 inline-block text-left";

// Ile pozycji widac, zanim kolumna sie zwinie. Szesc, bo tyle ma najkrotsza
// kolumna stopki — dzieki temu wszystkie konczą sie na tej samej wysokosci,
// a nadmiar chowa sie za rozwinieciem zamiast ciagnac stopke w dol.
const WIDOCZNYCH_W_KOLUMNIE = 6;

/** Kolumna odsylaczy zrownana do pozostalych, z nadmiarem na zadanie. */
function KolumnaOdsylaczy({
  tytul,
  pozycje,
}: {
  tytul: string;
  pozycje: Array<{ klucz: string; element: React.ReactNode }>;
}) {
  const [rozwinieta, setRozwinieta] = useState(false);
  const ukryte = pozycje.length - WIDOCZNYCH_W_KOLUMNIE;
  return (
    <div>
      <h2 className="text-base font-bold uppercase tracking-wider text-[var(--color-brand-gold)] mb-4">{tytul}</h2>
      <ul className="space-y-2">
        {pozycje.map((p, i) => (
          <li key={p.klucz} className={!rozwinieta && i >= WIDOCZNYCH_W_KOLUMNIE ? "hidden" : ""}>
            {p.element}
          </li>
        ))}
      </ul>
      {ukryte > 0 && (
        <button
          onClick={() => setRozwinieta(!rozwinieta)}
          aria-expanded={rozwinieta}
          className="mt-2 inline-flex items-center gap-1 text-sm text-[var(--color-brand-gold)] hover:text-[var(--color-brand-gold-hover)] transition-colors"
        >
          {rozwinieta ? "Pokaż mniej" : `Pokaż więcej (${ukryte})`}
          <ChevronDown size={14} className={`transition-transform duration-300 ${rozwinieta ? "rotate-180" : ""}`} />
        </button>
      )}
    </div>
  );
}

// ── Section data ──────────────────────────────────────────────────────
const FIRMA_LINKS = [
  { label: "O nas", type: "link" as const, href: "/o-nas" },
  { label: "Kontakt", type: "link" as const, href: "/kontakt" },
  { label: "Dla kancelarii", type: "link" as const, href: "/dla-kancelarii" },
  { label: "Dla firm", type: "link" as const, href: "/dla-firm" },
  { label: "Strefa dla mediów", type: "link" as const, href: "/dla-mediow" },
  { label: "Przykład analizy", type: "link" as const, href: "/przyklad-analizy" },
  { label: "Co nowego", type: "link" as const, href: "/wkrotce" },
  { label: "Kariera", type: "legal" as const, panel: "kariera" },
];

const PLATFORMA_LINKS = [
  { label: "Pomoc prawna", href: "/zgloszenie" },
  { label: "Jak to działa", href: "/jak-to-dziala" },
  { label: "Cennik", href: "/cennik" },
  { label: "Jakie sprawy", href: "/jakie-sprawy" },
  { label: "Pomoc według tematu sprawy", href: "/pomoc" },
  { label: "Wszystkie usługi", href: "/uslugi" },
  { label: "Konsultacja ekspercka", href: "/konsultacja" },
  { label: "Poradniki prawne", href: "/porady" },
  { label: "Wzory pism z instrukcją", href: "/wzory" },
  { label: "Danaco LEX — baza prawa", href: "/przepisy" },
  { label: "Danaco LEX — wyszukiwarka", href: "/przepisy/szukaj" },
  { label: "Repozytorium instytucji — sądy, prokuratury, komornicy", href: "/instytucje" },
  { label: "Biblioteka Precedensów", href: "/precedensy" },
  { label: "Legal Atlas", href: "/legal-atlas" },
  { label: "LexArena (wkrótce)", href: "/lexarena" },
  { label: "Pomoc pro bono", href: "/pro-bono" },
];

// Strony tematów pomocy widoczne w stopce każdej podstrony (wewnętrzne linkowanie, SEO 12.10.2026: strony /pomoc/<temat> miały
// 1–2 odsyłacze przychodzące i Google ich nie znał). Lista zgodna ze STRONY_POMOCY (data/landing-pomoc.ts); osobna stała, bo plik
// z treścią stron jest duży i nie wchodzi do skryptów stopki.
// Kodeksy z indeksu Google (`indeksowany: true` w data/przepisy.ts): odsyłacze ze stopki do stron „kodeks … online”.
const KODEKSY_ONLINE: Array<{ slug: string; nazwa: string }> = [
  { slug: "kodeks-cywilny", nazwa: "Kodeks cywilny" },
  { slug: "kodeks-postepowania-cywilnego", nazwa: "Kodeks postępowania cywilnego" },
  { slug: "kodeks-karny", nazwa: "Kodeks karny" },
  { slug: "kodeks-pracy", nazwa: "Kodeks pracy" },
  { slug: "kodeks-rodzinny-i-opiekunczy", nazwa: "Kodeks rodzinny i opiekuńczy" },
  { slug: "kodeks-postepowania-administracyjnego", nazwa: "Kodeks postępowania administracyjnego" },
];

const TEMATY_POMOCY: Array<{ slug: string; nazwa: string }> = [
  { slug: "nakaz-zaplaty", nazwa: "Nakaz zapłaty" },
  { slug: "wezwanie-parking", nazwa: "Wezwanie z parkingu" },
  { slug: "windykacja-komornik", nazwa: "Windykacja i komornik" },
  { slug: "pismo-procesowe", nazwa: "Pismo do sądu" },
  { slug: "rozwod", nazwa: "Rozwód" },
  { slug: "alimenty", nazwa: "Alimenty" },
  { slug: "spadek", nazwa: "Spadek i zachowek" },
  { slug: "wypowiedzenie-praca", nazwa: "Wypowiedzenie umowy o pracę" },
  { slug: "umowa", nazwa: "Umowa przed podpisem" },
  { slug: "najem", nazwa: "Najem" },
  { slug: "konsument", nazwa: "Reklamacja i zwrot" },
];

const POLITYKA_LINKS: Array<{ label: string; href?: string; panel?: string }> = [
  { label: "Regulamin", href: "/regulamin" },
  { label: "OWU", href: "/owu" },
  { label: "Polityka prywatności", href: "/polityka-prywatnosci" },
  { label: "Polityka cookies", href: "/polityka-cookies" },
  { label: "Klauzula RODO", href: "/rodo" },
  { label: "Ustawienia cookies", panel: "ustawienia-cookies" },
  { label: "Szyfrowanie danych", panel: "szyfrowanie" },
];

const POMOC_LINKS: Array<{ label: string; href?: string; panel?: string }> = [
  { label: "Prawa autorskie", href: "/prawa-autorskie" },
  { label: "Odstąpienie od umowy", href: "/odstapienie-od-umowy" },
  { label: "Reklamacje", href: "/reklamacje" },
  { label: "Licencja", href: "/licencja" },
  { label: "Ochrona danych", href: "/ochrona-danych" },
  { label: "Najczęstsze pytania", panel: "faq-usluga" },
];

export default function Footer() {
  const [showBackTop, setShowBackTop] = useState(false);
  const [citiesExpanded, setCitiesExpanded] = useState(false);
  const VISIBLE_CITIES = 6;

  const openLegal = (panel: string) => {
    if (panel === "ustawienia-cookies") {
      otworzUstawieniaCookies();
      return;
    }
    otworzDokumentPrawny(panel);
  };
  // „Na górę” (fixed bottom-24 left-6, 42 px) chowa się nad przyciskami kreatora i kasy.
  useEffect(() => {
    // Jedno przeliczenie na ramkę: scroll i resize potrafią wołać handler wielokrotnie w ramce.
    let oczekuje = false;
    let ramka = 0;
    const przelicz = () => {
      oczekuje = false;
      const obszar = new DOMRect(24, window.innerHeight - 96 - 42, 42, 42);
      setShowBackTop(window.scrollY > 600 && !czyNachodzi([obszar], prostokatyChronionych()));
    };
    const onScroll = () => {
      if (oczekuje) return;
      oczekuje = true;
      ramka = window.requestAnimationFrame(przelicz);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.cancelAnimationFrame(ramka);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <>
      <footer className="bg-[var(--color-bg-hero)] text-[var(--color-text-light)]">

        {/* ── B2B Banner (hidden on mobile) ─────────────────────────── */}
        <div className="border-b border-white/[0.06] hidden md:block">
          <div className="mx-auto max-w-[var(--container-wide)] px-6 py-8">
            <div className="flex items-center justify-between gap-6 p-8 rounded-2xl bg-gradient-to-r from-[var(--color-brand-gold)]/10 to-transparent border border-[var(--color-brand-gold)]/20">
              <div>
                <p className="text-lg font-bold text-[var(--color-text-light)] mb-1">Prowadzisz kancelarię?</p>
                <p className="text-sm text-[var(--color-text-light-muted)]">Poznaj Danaco Core — silnik analizy prawnej dla profesjonalistów. Panel kancelarii, REST API i pakiety kredytów.</p>
              </div>
              <Link href="/dla-kancelarii" className="inline-flex items-center gap-2 px-6 py-3 rounded-[var(--radius-button)] bg-[var(--color-brand-gold-dark)] text-white font-semibold text-sm hover:bg-[var(--color-brand-gold-darker)] transition-colors whitespace-nowrap shrink-0">
                Strefa prawnika <ArrowRight size={16} />
              </Link>
            </div>
          </div>
        </div>

        {/* ── Main footer ───────────────────────────────────────────── */}
        <div className="mx-auto max-w-[var(--container-wide)] px-6 pt-12 pb-8">
          <div className="flex flex-col lg:flex-row gap-y-8 mb-12">

            {/* ── Brand column ───────────────────────────────────────── */}
            <div className="lg:w-[320px] shrink-0">
              <div className="mb-5 font-display">
                <img
                  src="/logo-poziomy.svg"
                  alt="e-kancelaria.app"
                  width={369}
                  height={64}
                  className="h-12 w-auto"
                />
              </div>
              <p className="text-sm text-[var(--color-text-light-muted)] leading-relaxed mb-5 max-w-md">
                Kancelaria pomocy prawnej online. Sprzeciw od nakazu zapłaty, analiza umów, pozew. Analiza sprawy od {CENA_ANALIZY} zł netto, gotowe pismo procesowe od {CENA_PISMA} zł netto.
              </p>

              <div className="space-y-2.5 mb-5">
                <a href="mailto:support@e-kancelaria.app" className="group flex items-center gap-2 text-sm text-[var(--color-text-light-muted)] hover:text-[var(--color-text-light)] transition-colors">
                  <Mail size={14} className="text-[var(--color-brand-400)] group-hover:text-[var(--color-brand-gold)] transition-colors" />
                  support@e-kancelaria.app
                </a>
                <a href="https://e-kancelaria.app" className="group flex items-center gap-2 text-sm text-[var(--color-text-light-muted)] hover:text-[var(--color-text-light)] transition-colors">
                  <Globe size={14} className="text-[var(--color-brand-400)] group-hover:text-[var(--color-brand-gold)] transition-colors" />
                  e-kancelaria.app
                </a>
              </div>

              {/* Trust badges */}
              <div className="flex flex-wrap items-center gap-3 text-[11px] text-[var(--color-text-light-muted)] mb-5">
                <span className="flex items-center gap-1"><Lock size={11} /> SSL/TLS</span>
                <span className="flex items-center gap-1"><Shield size={11} /> RODO</span>
                <span className="flex items-center gap-1"><CheckCircle size={11} /> AES-256 w Cloudflare</span>
                <span className="flex items-center gap-1">🇪🇺 Aplikacja w UE</span>
              </div>

              {/* CTA */}
              <Link
                href="/zgloszenie"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-[var(--radius-button)] bg-[var(--color-brand-gold-dark)] text-white font-semibold text-sm hover:bg-[var(--color-brand-gold-darker)] transition-colors mb-4"
              >
                Rozpocznij analizę <ArrowRight size={14} />
              </Link>

              {/* Social proof */}
              <p className="text-sm text-[var(--color-text-light-muted)] mb-5">
                <span className="text-[var(--color-brand-gold)] font-bold">2,8 mln</span> orzeczeń w bazie prawa
              </p>

              {/* Newsletter UI-shell */}
              <div>
                <p className="text-xs font-semibold text-[var(--color-text-light-muted)] uppercase tracking-wider mb-2">
                  Newsletter prawny
                </p>
                <p className="text-xs text-[var(--color-text-light-muted)]">
                  Zapisy przez stronę są chwilowo niedostępne. Jeśli chcesz zapytać o newsletter, napisz do nas.
                </p>
                <a
                  href="mailto:support@e-kancelaria.app?subject=Newsletter%20prawny"
                  className="mt-2 inline-flex items-center gap-2 text-xs text-[var(--color-brand-gold)] hover:text-[var(--color-brand-gold-hover)] transition-colors"
                >
                  Napisz do zespołu <ArrowRight size={12} />
                </a>
              </div>
            </div>

            {/* ── DESKTOP columns (hidden on mobile) ─────────────────── */}
            <nav className="hidden md:grid lg:ml-auto grid-cols-5 gap-x-10 gap-y-6 items-start" aria-label="Linki stopki">

              {/* Miasta — 1. kolumna (local SEO) */}
              <div>
                <h2 className="text-base font-bold uppercase tracking-wider text-[var(--color-brand-gold)] mb-4">
                  <Link href="/miasta" className="hover:underline">Miasta</Link>
                </h2>
                <ul className="space-y-2">
                  {cities.map((city, i) => (
                    <li
                      key={city.slug}
                      className={!citiesExpanded && i >= VISIBLE_CITIES ? "hidden" : ""}
                    >
                      <Link href={`/miasta/${city.slug}`} className={LINK_CLASS}>{city.name}</Link>
                    </li>
                  ))}
                </ul>
                {cities.length > VISIBLE_CITIES && (
                  <button
                    onClick={() => setCitiesExpanded(!citiesExpanded)}
                    aria-expanded={citiesExpanded}
                    className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-[var(--color-brand-gold)] hover:text-[var(--color-brand-gold-hover,var(--color-brand-gold))] transition-colors cursor-pointer"
                  >
                    {citiesExpanded ? "Pokaż mniej" : `Pokaż więcej (${cities.length - VISIBLE_CITIES})`}
                    <ChevronDown
                      size={14}
                      className={`transition-transform duration-300 ${citiesExpanded ? "rotate-180" : ""}`}
                    />
                  </button>
                )}
              </div>

              <KolumnaOdsylaczy
                tytul="Firma"
                pozycje={FIRMA_LINKS.map((l) => ({
                  klucz: l.label,
                  element: l.type === "link"
                    ? <Link href={l.href!} className={LINK_CLASS}>{l.label}</Link>
                    : <button onClick={() => openLegal(l.panel!)} className={LINK_CLASS}>{l.label}</button>,
                }))}
              />

              <KolumnaOdsylaczy
                tytul="Platforma"
                pozycje={PLATFORMA_LINKS.map((l) => ({
                  klucz: l.href,
                  element: <Link href={l.href} className={LINK_CLASS}>{l.label}</Link>,
                }))}
              />

              {/* Polityka */}
              <div>
                <h2 className="text-base font-bold uppercase tracking-wider text-[var(--color-brand-gold)] mb-4">Polityka</h2>
                <ul className="space-y-2">
                  {POLITYKA_LINKS.map((l) => (
                    <li key={l.label}>
                      {l.href
                        ? <Link href={l.href} className={LINK_CLASS}>{l.label}</Link>
                        : <button onClick={() => openLegal(l.panel!)} className={LINK_CLASS}>{l.label}</button>}
                    </li>
                  ))}
                </ul>
              </div>

              {/* Pomoc */}
              <div>
                <h2 className="text-base font-bold uppercase tracking-wider text-[var(--color-brand-gold)] mb-4">Pomoc</h2>
                <ul className="space-y-2">
                  {POMOC_LINKS.map((l) => (
                    <li key={l.label}>
                      {l.href
                        ? <Link href={l.href} className={LINK_CLASS}>{l.label}</Link>
                        : <button onClick={() => openLegal(l.panel!)} className={LINK_CLASS}>{l.label}</button>}
                    </li>
                  ))}
                </ul>
              </div>
            </nav>

            {/* ── MOBILE grid (hidden on desktop) ────────────────────── */}
            <nav className="md:hidden grid grid-cols-2 gap-x-6 gap-y-6" aria-label="Linki stopki">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[var(--color-brand-gold)] mb-2">
                  <Link href="/miasta" className="hover:underline">Miasta</Link>
                </p>
                <ul className="space-y-1.5">
                  {cities.map((city, i) => (
                    <li
                      key={city.slug}
                      className={!citiesExpanded && i >= VISIBLE_CITIES ? "hidden" : ""}
                    >
                      <Link href={`/miasta/${city.slug}`} className={LINK_CLASS}>{city.name}</Link>
                    </li>
                  ))}
                </ul>
                {cities.length > VISIBLE_CITIES && (
                  <button
                    onClick={() => setCitiesExpanded(!citiesExpanded)}
                    aria-expanded={citiesExpanded}
                    className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-[var(--color-brand-gold)] transition-colors cursor-pointer"
                  >
                    {citiesExpanded ? "Mniej" : `Więcej (${cities.length - VISIBLE_CITIES})`}
                    <ChevronDown
                      size={12}
                      className={`transition-transform duration-300 ${citiesExpanded ? "rotate-180" : ""}`}
                    />
                  </button>
                )}
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[var(--color-brand-gold)] mb-2">Platforma</p>
                <ul className="space-y-1.5">
                  {PLATFORMA_LINKS.map((l) => (
                    <li key={l.href}><Link href={l.href} className={LINK_CLASS}>{l.label}</Link></li>
                  ))}
                </ul>
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[var(--color-brand-gold)] mb-2">Firma</p>
                <ul className="space-y-1.5">
                  {FIRMA_LINKS.map((l) => (
                    <li key={l.label}>
                      {l.type === "link"
                        ? <Link href={l.href!} className={LINK_CLASS}>{l.label}</Link>
                        : <button onClick={() => openLegal(l.panel!)} className={LINK_CLASS}>{l.label}</button>}
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[var(--color-brand-gold)] mb-2">Polityka</p>
                <ul className="space-y-1.5">
                  {POLITYKA_LINKS.map((l) => (
                    <li key={l.label}>
                      {l.href
                        ? <Link href={l.href} className={LINK_CLASS}>{l.label}</Link>
                        : <button onClick={() => openLegal(l.panel!)} className={LINK_CLASS}>{l.label}</button>}
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[var(--color-brand-gold)] mb-2">Pomoc</p>
                <ul className="space-y-1.5">
                  {POMOC_LINKS.map((l) => (
                    <li key={l.label}>
                      {l.href
                        ? <Link href={l.href} className={LINK_CLASS}>{l.label}</Link>
                        : <button onClick={() => openLegal(l.panel!)} className={LINK_CLASS}>{l.label}</button>}
                    </li>
                  ))}
                </ul>
              </div>
            </nav>

          </div>

          {/* ── Pomoc według tematu (odsyłacze do /pomoc/<temat>) ────── */}
          <nav aria-label="Pomoc według tematu sprawy" className="border-t border-white/[0.08] pt-5 pb-5">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--color-brand-gold)] mb-2">
              <Link href="/pomoc" className="hover:underline">Pomoc według tematu sprawy</Link>
            </h2>
            <ul className="flex flex-wrap gap-x-5 gap-y-0.5">
              {TEMATY_POMOCY.map((t) => (
                <li key={t.slug}>
                  <Link href={`/pomoc/${t.slug}`} className={LINK_CLASS}>{t.nazwa}</Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* ── Kodeksy i akty prawne online (odsyłacze do /przepisy/<akt>; tylko akty z indeksu Google) ── */}
          <nav aria-label="Kodeksy i akty prawne online" className="border-t border-white/[0.08] pt-5 pb-5">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--color-brand-gold)] mb-2">
              <Link href="/przepisy" className="hover:underline">Kodeksy i akty prawne online</Link>
            </h2>
            <ul className="flex flex-wrap gap-x-5 gap-y-0.5">
              {KODEKSY_ONLINE.map((k) => (
                <li key={k.slug}>
                  <Link href={`/przepisy/${k.slug}`} className={LINK_CLASS}>{k.nazwa}</Link>
                </li>
              ))}
              <li>
                <Link href="/precedensy" className={LINK_CLASS}>Orzeczenia sądowe</Link>
              </li>
            </ul>
          </nav>

          {/* ── Bottom meta ──────────────────────────────────────────── */}
          <div className="border-t border-white/[0.08] pt-6 pb-2 space-y-3">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2">
              <p className="text-xs text-[var(--color-text-light-muted)] text-left">
                Płatności: {METODY_PLATNOSCI_PASEK} · Operator: Stripe (PCI DSS Level 1)
              </p>
              <Link href="/mapa-strony" className="text-xs text-[var(--color-text-light-muted)] hover:text-[var(--color-text-light)] transition-colors">
                Mapa strony
              </Link>
            </div>
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-1">
              <p className="text-xs text-[var(--color-text-light-muted)] text-left">
                e-kancelaria.app · Danaco Core Case Reasoning System · &copy; {new Date().getFullYear()} Wszelkie prawa zastrzeżone.
              </p>
              <p className="text-xs text-[var(--color-text-light-muted)] md:text-right">
                Powered by Danaco Core LexAI&trade;
              </p>
            </div>
          </div>
        </div>
      </footer>

      {/* ── Back to top ───────────────────────────────────────────── */}
      {showBackTop && (
        <button
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          className="fixed bottom-24 left-6 z-50 p-3 rounded-xl bg-[var(--color-brand-primary)] text-white shadow-lg hover:bg-[var(--color-brand-primary-hover)] transition-all opacity-80 hover:opacity-100"
          aria-label="Wróć na górę strony"
        >
          <ArrowUp size={18} />
        </button>
      )}
    </>
  );
}
