"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Mail, Shield, ArrowRight, ArrowUp, Lock, CheckCircle, Globe, Send, ChevronDown } from "lucide-react";
// Modal startuje zamkniety, wiec dynamic() nic nie usuwa z pierwszego renderu,
// a zdejmuje z kazdej strony lancuch react-markdown i pelne teksty prawne.
const LegalHubModal = dynamic(() => import("./LegalHubModal"));
import { cities } from "@/data/cities";
import { otworzUstawieniaCookies } from "@/lib/zgoda-cookies";
import dynamic from "next/dynamic";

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
      <h3 className="text-base font-bold uppercase tracking-wider text-[var(--color-brand-gold)] mb-4">{tytul}</h3>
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
  { label: "Roadmap — już wkrótce", type: "link" as const, href: "/wkrotce" },
  { label: "Kariera", type: "legal" as const, panel: "kariera" },
];

const PLATFORMA_LINKS = [
  { label: "Pomoc prawna", href: "/zgloszenie" },
  { label: "Jak to działa", href: "/jak-to-dziala" },
  { label: "Cennik", href: "/cennik" },
  { label: "Jakie sprawy", href: "/jakie-sprawy" },
  { label: "Wszystkie usługi", href: "/uslugi" },
  { label: "Konsultacja ekspercka", href: "/konsultacja" },
  { label: "Poradniki prawne", href: "/porady" },
  { label: "Danaco LEX — baza prawa", href: "/przepisy" },
  { label: "Danaco LEX — wyszukiwarka", href: "/przepisy/szukaj" },
  { label: "Repozytorium instytucji — sądy, prokuratury, komornicy", href: "/instytucje" },
  { label: "Biblioteka Precedensów", href: "/precedensy" },
  { label: "Legal Atlas", href: "/legal-atlas" },
  { label: "LexArena (wkrótce)", href: "/lexarena" },
  { label: "Pro Bono Layer (wkrótce)", href: "/pro-bono" },
];

const POLITYKA_LINKS: Array<{ label: string; href?: string; panel?: string }> = [
  { label: "Regulamin", href: "/regulamin" },
  { label: "OWU", href: "/owu" },
  { label: "Polityka prywatności", href: "/polityka-prywatnosci" },
  { label: "Polityka cookies", href: "/polityka-cookies" },
  { label: "Klauzula RODO", href: "/rodo" },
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
  const [legalModal, setLegalModal] = useState<{ open: boolean; panel: string }>({ open: false, panel: "regulamin" });
  const [showBackTop, setShowBackTop] = useState(false);
  const [newsletterEmail, setNewsletterEmail] = useState("");
  const [citiesExpanded, setCitiesExpanded] = useState(false);
  const VISIBLE_CITIES = 6;
  const [newsletterToast, setNewsletterToast] = useState(false);

  const openLegal = (panel: string) => setLegalModal({ open: true, panel });
  const closeLegal = () => setLegalModal({ open: false, panel: "regulamin" });
  const [newsletterError, setNewsletterError] = useState<string | null>(null);
  const handleNewsletter = (e: React.FormEvent) => {
    e.preventDefault();
    setNewsletterError(null);
    const email = newsletterEmail.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,63}$/.test(email) || email.length > 254) {
      setNewsletterError("Podaj prawidłowy adres email");
      return;
    }
    // Zapis do localStorage jako waitlist (będzie wysłane gdy backend gotowy)
    try {
      const existing = JSON.parse(localStorage.getItem("newsletter_waitlist") || "[]") as string[];
      if (!existing.includes(email)) {
        existing.push(email);
        localStorage.setItem("newsletter_waitlist", JSON.stringify(existing));
      }
    } catch { /* ignore */ }
    setNewsletterToast(true);
    setNewsletterEmail("");
    setTimeout(() => setNewsletterToast(false), 4000);
  };

  useEffect(() => {
    const onScroll = () => setShowBackTop(window.scrollY > 600);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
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
                <p className="text-sm text-[var(--color-text-light-muted)]">Poznaj Danaco Core — silnik analizy prawnej dla profesjonalistów. Integracja API, white-label, własny model.</p>
              </div>
              <Link href="/dla-kancelarii" className="inline-flex items-center gap-2 px-6 py-3 rounded-[var(--radius-button)] bg-[var(--color-brand-gold-dark)] text-white font-semibold text-sm hover:bg-[var(--color-brand-gold-hover)] transition-colors whitespace-nowrap shrink-0">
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
                Platforma pomocy prawnej online. Sprzeciw od nakazu zapłaty, analiza umów, pozew — gotowe pismo procesowe w 15 minut. Od 149 zł.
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
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-[var(--radius-button)] bg-[var(--color-brand-gold-dark)] text-white font-semibold text-sm hover:bg-[var(--color-brand-gold-hover)] transition-colors mb-4"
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
                <form onSubmit={handleNewsletter} className="flex gap-2">
                  <label htmlFor="newsletter-email" className="sr-only">Adres e-mail do newslettera</label>
                  <input
                    id="newsletter-email"
                    type="email"
                    value={newsletterEmail}
                    onChange={(e) => setNewsletterEmail(e.target.value)}
                    placeholder="Twój e-mail"
                    className="flex-1 min-w-0 px-3 py-2 text-xs rounded-lg bg-white/[0.07] border border-white/[0.12] text-[var(--color-text-light)] placeholder:text-[var(--color-text-light-muted)] focus:outline-none focus:border-[var(--color-brand-gold)]/60"
                  />
                  <button
                    type="submit"
                    className="shrink-0 p-2 rounded-lg bg-[var(--color-brand-primary)]/80 hover:bg-[var(--color-brand-primary)] transition-colors text-white"
                    aria-label="Zapisz się do newslettera"
                  >
                    <Send size={13} />
                  </button>
                </form>
                {newsletterError && (
                  <p className="mt-2 text-xs text-red-400">{newsletterError}</p>
                )}
                {newsletterToast && (
                  <p className="mt-2 text-xs text-[var(--color-brand-gold)]">Dziękujemy! Powiadomimy Cię gdy uruchomimy newsletter prawny.</p>
                )}
              </div>
            </div>

            {/* ── DESKTOP columns (hidden on mobile) ─────────────────── */}
            <nav className="hidden md:grid lg:ml-auto grid-cols-5 gap-x-10 gap-y-6 items-start" aria-label="Linki stopki">

              {/* Miasta — 1. kolumna (local SEO) */}
              <div>
                <h3 className="text-base font-bold uppercase tracking-wider text-[var(--color-brand-gold)] mb-4">
                  <Link href="/miasta" className="hover:underline">Miasta</Link>
                </h3>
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
                <h3 className="text-base font-bold uppercase tracking-wider text-[var(--color-brand-gold)] mb-4">Polityka</h3>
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
                <h3 className="text-base font-bold uppercase tracking-wider text-[var(--color-brand-gold)] mb-4">Pomoc</h3>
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

          {/* ── Bottom meta ──────────────────────────────────────────── */}
          <div className="border-t border-white/[0.08] pt-6 pb-2 space-y-3">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2">
              <p className="text-xs text-[var(--color-text-light-muted)] text-left">
                Płatności: Karta · BLIK · Google Pay · Apple Pay · MobilePay · Klarna · Operator: Stripe (PCI DSS Level 1)
              </p>
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={otworzUstawieniaCookies}
                  className="text-xs text-[var(--color-text-light-muted)] hover:text-[var(--color-text-light)] transition-colors"
                >
                  Ustawienia cookies
                </button>
                <Link href="/mapa-strony" className="text-xs text-[var(--color-text-light-muted)] hover:text-[var(--color-text-light)] transition-colors">
                  Mapa strony
                </Link>
              </div>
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

      <LegalHubModal isOpen={legalModal.open} onClose={closeLegal} initialPanel={legalModal.panel} />
    </>
  );
}
