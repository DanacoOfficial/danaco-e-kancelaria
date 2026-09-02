import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Library, FileText, Calendar, Tag } from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { breadcrumbSchema } from "@/lib/schema";
import { precedensy, precedensyMeta } from "@/data/precedensy";
import { ParagraphIcon, JusticeIcon } from "@/components/icons/LegalIcons";

export const metadata: Metadata = {
  title: "Biblioteka Precedensów — baza wiedzy prawnej z sygnaturami",
  description:
    "Strukturyzowana baza precedensów prawa polskiego: sygnatura, teza, stan faktyczny, uzasadnienie, praktyczne wnioski. Orzecznictwo SN, SA, ETPC, TSUE.",
  keywords: [
    "biblioteka precedensów",
    "baza orzecznictwa polska",
    "wyroki SN z sygnaturą",
    "precedensy prawne",
    "orzecznictwo TSUE frankowe",
    "III CZP 45/19",
  ],
  alternates: { canonical: "https://e-kancelaria.app/precedensy" },
  openGraph: {
    title: "Biblioteka Precedensów — orzecznictwo z sygnaturami",
    description:
      "Strukturyzowana baza: sygnatura, teza, uzasadnienie, praktyczne wnioski. SN, SA, ETPC, TSUE.",
    url: "https://e-kancelaria.app/precedensy",
    siteName: "e-kancelaria.app",
    locale: "pl_PL",
    type: "website",
  },
};

const breadcrumbs = breadcrumbSchema([
  { name: "Start", url: "/" },
  { name: "Biblioteka Precedensów", url: "/precedensy" },
]);

export default function PrecedensyHubPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbs) }}
      />
      <Navbar />
      <main id="main-content" className="bg-[var(--color-bg-page)]">
        {/* ── HERO ─────────────────────────────────────────────────────── */}
        <header
          className="relative overflow-hidden"
          style={{ background: "var(--color-bg-hero)" }}
        >
          <div
            className="absolute inset-0 opacity-[0.04] pointer-events-none"
            style={{
              backgroundImage:
                "repeating-linear-gradient(0deg, transparent, transparent 47px, rgba(255,255,255,0.5) 47px, rgba(255,255,255,0.5) 48px), repeating-linear-gradient(90deg, transparent, transparent 47px, rgba(255,255,255,0.5) 47px, rgba(255,255,255,0.5) 48px)",
            }}
          />
          <div className="absolute -top-32 left-1/4 w-[700px] h-[500px] rounded-full pointer-events-none" style={{ background: "radial-gradient(ellipse at center, rgba(174,138,56,0.08) 0%, transparent 70%)" }} />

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
                  Biblioteka Precedensów
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[var(--color-brand-primary)]/20 border border-[var(--color-brand-primary)]/40 text-[10px] font-bold uppercase tracking-wider text-[var(--color-brand-400)]">
                  {precedensy.length} wpisów · {precedensyMeta.plannedTotal} planowane
                </span>
              </div>

              <h1
                className="text-5xl md:text-6xl lg:text-7xl font-bold font-display leading-[1.05] mb-6"
                style={{ color: "var(--color-text-light)" }}
              >
                Orzecznictwo <span className="text-[var(--color-brand-gold)]">z sygnaturą</span>
              </h1>

              <p
                className="text-xl leading-relaxed max-w-3xl"
                style={{ color: "var(--color-text-light-secondary)" }}
              >
                Nie blog, nie porady — strukturyzowana baza precedensów prawa polskiego.
                Każdy wpis: sygnatura akt, sąd, teza, stan faktyczny, uzasadnienie,
                praktyczne wnioski. Linki do pełnych orzeczeń w ISAP / orzeczenia.ms.gov.pl
                / HUDOC przy każdej pozycji.
              </p>
            </div>
          </div>
        </header>

        {/* ── LIST ─────────────────────────────────────────────────────── */}
        <section className="py-16">
          <div className="mx-auto max-w-[var(--container-wide)] px-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {precedensy.map((p) => (
                <Link
                  key={p.slug}
                  href={`/precedensy/${p.slug}`}
                  className="group flex flex-col p-7 rounded-2xl bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] hover:border-[var(--color-brand-gold)]/40 hover:shadow-lg transition-all"
                >
                  {/* Header */}
                  <div className="flex items-start justify-between gap-3 mb-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap mb-2">
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[var(--color-brand-primary)]/10 text-[var(--color-brand-primary)] text-[10px] font-bold uppercase tracking-widest">
                          <ParagraphIcon size={10} />
                          {p.signature}
                        </span>
                        <span className="text-[10px] text-[var(--color-text-muted)] font-semibold uppercase tracking-wider">
                          {p.category}
                        </span>
                      </div>
                      <p className="text-xs text-[var(--color-text-muted)] flex items-center gap-1.5">
                        <Calendar size={11} />
                        {p.dateDisplay} · {p.court}
                      </p>
                    </div>
                    <ArrowRight
                      size={18}
                      className="shrink-0 text-[var(--color-text-muted)] group-hover:text-[var(--color-brand-gold)] group-hover:translate-x-1 transition-all"
                    />
                  </div>

                  <h2 className="text-xl font-bold font-display leading-snug mb-3 group-hover:text-[var(--color-brand-primary)] transition-colors">
                    {p.title}
                  </h2>

                  {/* Thesis */}
                  <div className="mb-4 pl-4 border-l-2 border-[var(--color-brand-gold)]/40">
                    <p className="text-xs font-bold uppercase tracking-wider text-[var(--color-brand-gold)] mb-1">
                      Teza
                    </p>
                    <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed line-clamp-3">
                      {p.thesis}
                    </p>
                  </div>

                  {/* Tags */}
                  <div className="mt-auto flex flex-wrap gap-1.5">
                    {p.tags.slice(0, 4).map((t) => (
                      <span
                        key={t}
                        className="text-[10px] px-2 py-0.5 rounded bg-[var(--color-bg-surface-2)] text-[var(--color-text-muted)]"
                      >
                        {t}
                      </span>
                    ))}
                    {p.tags.length > 4 && (
                      <span className="text-[10px] px-2 py-0.5 text-[var(--color-text-muted)]">
                        +{p.tags.length - 4}
                      </span>
                    )}
                  </div>
                </Link>
              ))}

              {/* Coming soon card */}
              <div className="flex flex-col p-7 rounded-2xl bg-[var(--color-bg-surface-2)] border border-dashed border-[var(--color-border-subtle)]">
                <div className="w-12 h-12 rounded-xl bg-[var(--color-brand-gold)]/10 flex items-center justify-center mb-4">
                  <Library size={20} className="text-[var(--color-brand-gold)]" />
                </div>
                <h3 className="text-lg font-bold font-display mb-2">
                  Kolejne 495 precedensów w przygotowaniu
                </h3>
                <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed mb-4">
                  Systematyczne rozszerzanie bazy — co tydzień 10-20 nowych wpisów.
                  Plan na rok: <strong>500 precedensów</strong> w 7 kategoriach prawa.
                </p>
                <p className="text-xs text-[var(--color-text-muted)]">
                  Najbliższe kategorie: prawo pracy, upadłość konsumencka, sprawy spadkowe,
                  odszkodowania z ubezpieczeń komunikacyjnych.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ── METHODOLOGY ─────────────────────────────────────────────── */}
        <section className="py-16 bg-[var(--color-bg-surface-2)]">
          <div className="mx-auto max-w-[var(--container-wide)] px-6">
            <div className="grid grid-cols-1 lg:grid-cols-[1fr_1fr] gap-10">
              <div>
                <div className="flex items-center gap-3 mb-3">
                  <JusticeIcon size={20} className="text-[var(--color-brand-gold)]" />
                  <span className="text-sm font-semibold uppercase tracking-[0.1em] text-[var(--color-brand-gold)]">
                    Metodologia
                  </span>
                </div>
                <h2 className="text-3xl md:text-4xl font-bold font-display mb-4">
                  Jak <span className="text-[var(--color-brand-gold)]">budujemy</span> bazę
                </h2>
                <p className="text-base text-[var(--color-text-secondary)] leading-relaxed mb-4">
                  Każdy wpis trafia do biblioteki dopiero po przejściu weryfikacji redakcyjnej.
                  Bazujemy na wyrokach Sądu Najwyższego, sądów apelacyjnych, Trybunału Konstytucyjnego,
                  ETPC i TSUE — ze ścisłym linkowaniem do źródeł oryginalnych.
                </p>
                <p className="text-base text-[var(--color-text-secondary)] leading-relaxed">
                  Celem nie jest powielanie treści LEX czy Legalis — lecz destylacja praktycznych
                  wniosków. „Co z tego wynika dla czytelnika?" jest częścią każdego wpisu.
                </p>
              </div>

              <div className="p-7 rounded-2xl bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)]">
                <p className="text-xs font-bold uppercase tracking-wider text-[var(--color-brand-primary)] mb-3">
                  Struktura wpisu
                </p>
                <ol className="space-y-3 text-sm">
                  {[
                    "Sygnatura akt + sąd + data",
                    "Kategoria prawa i tagi tematyczne",
                    "Teza — 1-3 zdania syntezujące rozstrzygnięcie",
                    "Stan faktyczny — zwięzły kontekst sprawy",
                    "Uzasadnienie — parafraza głównych argumentów sądu",
                    "Praktyczne wnioski — co to oznacza dla czytelnika",
                    "Powiązane przepisy + link do pełnego orzeczenia",
                  ].map((step, i) => (
                    <li key={step} className="flex gap-3">
                      <span className="shrink-0 w-6 h-6 rounded-full bg-[var(--color-brand-primary)]/10 text-[var(--color-brand-primary)] text-xs font-bold flex items-center justify-center">
                        {i + 1}
                      </span>
                      <span className="text-[var(--color-text-primary)]">{step}</span>
                    </li>
                  ))}
                </ol>
              </div>
            </div>

            <div className="mt-10 p-5 rounded-xl bg-[var(--color-brand-primary)]/5 border-l-4 border-[var(--color-brand-primary)]">
              <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">
                <strong>Wersja danych:</strong> {precedensyMeta.dataVersion}. {precedensyMeta.disclaimer}
              </p>
            </div>
          </div>
        </section>

        {/* ── CTA ─────────────────────────────────────────────────────── */}
        <section className="py-16">
          <div className="mx-auto max-w-[var(--container-wide)] px-6">
            <div
              className="p-10 md:p-14 rounded-2xl text-[var(--color-text-light)]"
              style={{ background: "var(--color-bg-hero)" }}
            >
              <div className="max-w-2xl">
                <h2
                  className="text-3xl md:text-4xl font-bold font-display mb-4"
                  style={{ color: "var(--color-text-light)" }}
                >
                  Twoja sprawa ma podobny stan faktyczny?
                </h2>
                <p className="text-lg mb-8" style={{ color: "var(--color-text-light-secondary)" }}>
                  Każda analiza w e-kancelaria.app uwzględnia relevantne orzecznictwo dopasowane
                  do faktów Twojej sprawy. Otrzymujesz nie tylko pismo, ale również listę
                  orzeczeń do powołania się z sygnaturami.
                </p>
                <div className="flex flex-wrap gap-3">
                  <Link
                    href="/zgloszenie"
                    className="inline-flex items-center gap-2 px-7 py-3.5 rounded-[var(--radius-button)] bg-[var(--color-brand-gold-dark)] text-white font-bold hover:opacity-90 transition-opacity"
                  >
                    Zgłoś sprawę — od 99 zł
                    <ArrowRight size={16} />
                  </Link>
                  <Link
                    href="/legal-atlas"
                    className="inline-flex items-center gap-2 px-6 py-3.5 rounded-[var(--radius-button)] border border-white/30 text-white font-semibold hover:bg-white/10 transition-colors"
                  >
                    Zobacz Legal Atlas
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
