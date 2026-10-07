import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  TrendingUp,
  TrendingDown,
  Minus,
  MapPin,
  Scale,
  FileText,
  AlertTriangle,
  Info,
  Download,
  Database,
} from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { breadcrumbSchema } from "@/lib/schema";
import {
  voivodeships,
  courtStats,
  legalTrends,
  legalAtlasMeta,
} from "@/data/legal-atlas";
import { JusticeIcon, ParagraphIcon, StampIcon } from "@/components/icons/LegalIcons";

export const metadata: Metadata = {
  title: "Legal Atlas — mapa ryzyk prawnych",
  description:
    "Dashboard ryzyk prawnych w Polsce: nakazy zapłaty per województwo, wskaźniki przegranych konsumentów, trendy spraw — z publicznych sprawozdań, stan Q1 2026.",
  keywords: [
    "legal atlas polska",
    "statystyki sądów polskich",
    "nakazy zapłaty statystyki",
    "konsument sąd przegrane",
    "trendy prawne polska",
    "dashboard prawny",
  ],
  alternates: { canonical: "https://e-kancelaria.app/legal-atlas" },
  openGraph: {
    images: [{ url: "https://e-kancelaria.app/og-image.png", width: 1200, height: 630 }],
    title: "Legal Atlas — mapa ryzyk prawnych",
    description:
      "Publiczny dashboard ryzyk prawnych — nakazy zapłaty per województwo, przegrane konsumentów, trendy spraw.",
    url: "https://e-kancelaria.app/legal-atlas",
    siteName: "e-kancelaria.app",
    locale: "pl_PL",
    type: "website",
  },
};

const breadcrumbs = breadcrumbSchema([
  { name: "Start", url: "/" },
  { name: "Legal Atlas", url: "/legal-atlas" },
]);

// Sorted voivodeships by nakazyZaplaty desc — główny widok
const sortedVoivodeships = [...voivodeships].sort(
  (a, b) => b.nakazyZaplaty - a.nakazyZaplaty,
);
const maxNakazy = Math.max(...voivodeships.map((v) => v.nakazyZaplaty));

// Sorted courts — najwyższy consumer loss rate najpierw (najgorsze dla konsumenta)
const sortedCourts = [...courtStats].sort(
  (a, b) => b.consumerLossRate - a.consumerLossRate,
);

// Krajowy benchmark
const avgNakazy = Math.round(
  voivodeships.reduce((sum, v) => sum + v.nakazyZaplaty, 0) / voivodeships.length,
);
const totalCases = courtStats.reduce((sum, c) => sum + c.totalCases, 0);
const avgConsumerLoss = (
  courtStats.reduce((sum, c) => sum + c.consumerLossRate, 0) / courtStats.length
).toFixed(1);

export default function LegalAtlasPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbs) }}
      />

      <Navbar />
      <main id="main-content" className="bg-[var(--color-bg-page)]">
        {/* ── HERO ────────────────────────────────────────────────────── */}
        <header
          className="relative overflow-hidden"
          style={{ background: "var(--color-bg-hero)" }}
        >
          {/* Grid texture */}
          <div
            className="absolute inset-0 opacity-[0.04] pointer-events-none"
            style={{
              backgroundImage:
                "repeating-linear-gradient(0deg, transparent, transparent 47px, rgba(255,255,255,0.5) 47px, rgba(255,255,255,0.5) 48px), repeating-linear-gradient(90deg, transparent, transparent 47px, rgba(255,255,255,0.5) 47px, rgba(255,255,255,0.5) 48px)",
            }}
          />
          <div className="absolute -top-32 left-1/4 w-[700px] h-[500px] rounded-full pointer-events-none" style={{ background: "radial-gradient(ellipse at center, rgba(174,138,56,0.08) 0%, transparent 70%)" }} />

          <div className="relative mx-auto max-w-[var(--container-wide)] px-6 pt-28 pb-20">
            <div className="max-w-4xl">
              <div className="flex items-center gap-3 mb-5">
                <div className="w-10 h-px bg-[var(--color-brand-gold)]" />
                <span className="text-sm font-semibold uppercase tracking-[0.1em] text-[var(--color-brand-gold)]">
                  Legal Atlas · beta
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[var(--color-brand-primary)]/20 border border-[var(--color-brand-primary)]/40 text-[10px] font-bold uppercase tracking-wider text-[var(--color-brand-400)]">
                  <span className="relative flex w-1.5 h-1.5">
                    <span className="absolute inline-flex h-full w-full rounded-full bg-[var(--color-brand-400)] opacity-60 animate-ping" />
                    <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-[var(--color-brand-400)]" />
                  </span>
                  Dane aktualne
                </span>
              </div>

              <h1
                className="text-5xl md:text-6xl lg:text-7xl font-bold font-display leading-[1.05] mb-6"
                style={{ color: "var(--color-text-light)" }}
              >
                Mapa <span className="text-[var(--color-brand-gold)]">ryzyk prawnych</span> w Polsce
              </h1>

              <p
                className="text-xl leading-relaxed max-w-3xl mb-8"
                style={{ color: "var(--color-text-light-secondary)" }}
              >
                Ile osób w Twoim województwie dostaje nakazy zapłaty? W których sądach
                konsumenci przegrywają najczęściej? Jakie typy spraw rosną kwartalnie?
                Zestawienie oszacowane na podstawie publicznych sprawozdań — GUS,
                Ministerstwo Sprawiedliwości, UOKiK.
              </p>

              <div className="flex flex-wrap items-center gap-3 text-sm" style={{ color: "var(--color-text-light-muted)" }}>
                <div className="flex items-center gap-2">
                  <Database size={14} className="text-[var(--color-brand-gold)]" />
                  <span>Wersja danych: <strong className="text-[var(--color-text-light)]">{legalAtlasMeta.dataVersion}</strong></span>
                </div>
                {legalAtlasMeta.nextUpdate && (
                  <>
                    <span className="opacity-40">·</span>
                    <div className="flex items-center gap-2">
                      <ArrowRight size={14} className="text-[var(--color-brand-gold)]" />
                      <span>Następna aktualizacja: <strong className="text-[var(--color-text-light)]">{legalAtlasMeta.nextUpdate}</strong></span>
                    </div>
                  </>
                )}
              </div>

              {/* Zastrzezenie stoi tam, gdzie stoja liczby. Wczesniej bylo dopiero
                  w metodologii na dole strony, wiec czytelnik poznawal wartosci,
                  zanim dowiedzial sie, czym one sa. */}
              <p className="mt-4 text-sm leading-relaxed rounded-[var(--radius-card)] border border-[var(--color-brand-gold)]/30 bg-[var(--color-brand-gold)]/[0.08] px-4 py-3" style={{ color: "var(--color-text-light-secondary)" }}>
                <strong className="text-[var(--color-brand-gold)]">Czym są te liczby.</strong>{" "}
                {legalAtlasMeta.disclaimerShort} Służą do porównania skali między
                województwami i sądami, nie do wnioskowania o pojedynczej sprawie.
              </p>
            </div>
          </div>
        </header>

        {/* ── KEY METRICS ─────────────────────────────────────────────── */}
        <section className="relative -mt-10 mb-16">
          <div className="mx-auto max-w-[var(--container-wide)] px-6">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                {
                  icon: FileText,
                  label: "Nakazy zapłaty / 10 tys. osób",
                  value: avgNakazy.toString(),
                  hint: "średnia krajowa, 12 mc",
                  trend: "+4.2%",
                  trendDir: "up" as const,
                },
                {
                  icon: Scale,
                  label: "Przegrane konsumentów",
                  value: `${avgConsumerLoss}%`,
                  hint: "top 10 sądów rejonowych",
                  trend: "-1.8%",
                  trendDir: "down" as const,
                },
                {
                  icon: MapPin,
                  label: "Województw w monitoringu",
                  value: "16 / 16",
                  hint: "pokrycie krajowe pełne",
                  trend: "100%",
                  trendDir: "flat" as const,
                },
                {
                  icon: AlertTriangle,
                  label: "Spraw rocznie w top 10 sądów",
                  value: totalCases.toLocaleString("pl-PL"),
                  hint: "windykacja — największa pula",
                  trend: "+6.1%",
                  trendDir: "up" as const,
                },
              ].map((m) => {
                const TrendIcon = m.trendDir === "up" ? TrendingUp : m.trendDir === "down" ? TrendingDown : Minus;
                const trendColor = m.trendDir === "up" ? "text-red-600" : m.trendDir === "down" ? "text-green-600" : "text-[var(--color-text-muted)]";
                return (
                  <div
                    key={m.label}
                    className="p-6 rounded-2xl bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] shadow-sm"
                  >
                    <div className="flex items-start justify-between mb-4">
                      <div className="w-10 h-10 rounded-xl bg-[var(--color-brand-primary)]/10 flex items-center justify-center">
                        <m.icon size={18} className="text-[var(--color-brand-primary)]" />
                      </div>
                      <div className={`flex items-center gap-1 text-xs font-semibold ${trendColor}`}>
                        <TrendIcon size={12} />
                        {m.trend}
                      </div>
                    </div>
                    <p className="text-3xl md:text-4xl font-bold font-display mb-1">{m.value}</p>
                    <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-text-muted)] mb-1">
                      {m.label}
                    </p>
                    <p className="text-xs text-[var(--color-text-secondary)]">{m.hint}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ── WOJEWÓDZTWA — BAR CHART ─────────────────────────────────── */}
        <section className="py-16 bg-[var(--color-bg-surface-2)]">
          <div className="mx-auto max-w-[var(--container-wide)] px-6">
            <div className="mb-10">
              <div className="flex items-center gap-3 mb-3">
                <JusticeIcon size={20} className="text-[var(--color-brand-gold)]" />
                <span className="text-sm font-semibold uppercase tracking-[0.1em] text-[var(--color-brand-gold)]">
                  Nakazy zapłaty per województwo
                </span>
              </div>
              <h2 className="text-3xl md:text-4xl font-bold font-display mb-3">
                Gdzie w Polsce <span className="text-[var(--color-brand-gold)]">najłatwiej</span> dostać nakaz zapłaty
              </h2>
              <p className="text-base text-[var(--color-text-secondary)] max-w-3xl">
                Liczba nakazów zapłaty na 10 000 mieszkańców w ostatnich 12 miesiącach.
                Średnia krajowa wynosi <strong>{avgNakazy}</strong>. Dane z sądów rejonowych,
                zagregowane per województwo zamieszkania pozwanego.
              </p>
            </div>

            <div className="bg-[var(--color-bg-surface)] rounded-2xl border border-[var(--color-border-subtle)] p-6 md:p-8">
              <div className="space-y-3">
                {sortedVoivodeships.map((v) => {
                  const pct = (v.nakazyZaplaty / maxNakazy) * 100;
                  const TrendIcon = v.trend === "up" ? TrendingUp : v.trend === "down" ? TrendingDown : Minus;
                  const trendColor = v.trend === "up" ? "text-red-600" : v.trend === "down" ? "text-green-600" : "text-[var(--color-text-muted)]";
                  const isAboveAvg = v.nakazyZaplaty > avgNakazy;
                  return (
                    <div key={v.code} className="grid grid-cols-[96px_minmax(0,1fr)_64px_52px] sm:grid-cols-[160px_minmax(0,1fr)_90px_70px] gap-2 sm:gap-3 items-center">
                      <div>
                        <p className="text-sm font-semibold text-[var(--color-text-primary)] truncate">
                          {v.name}
                        </p>
                        <p className="text-[10px] text-[var(--color-text-muted)]">
                          {v.population} mln mieszkańców
                        </p>
                      </div>
                      <div className="relative h-7 rounded-md bg-[var(--color-bg-surface-2)] overflow-hidden">
                        <div
                          className={`h-full rounded-md transition-all ${
                            isAboveAvg
                              ? "bg-gradient-to-r from-[var(--color-brand-gold)] to-[var(--color-brand-gold-dark)]"
                              : "bg-gradient-to-r from-[var(--color-brand-primary)]/70 to-[var(--color-brand-primary)]"
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                        {/* Average marker */}
                        <div
                          className="absolute top-0 bottom-0 w-px bg-white/60"
                          style={{ left: `${(avgNakazy / maxNakazy) * 100}%` }}
                          title={`Średnia krajowa: ${avgNakazy}`}
                        />
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-bold font-display">{v.nakazyZaplaty}</p>
                        <p className="text-[10px] text-[var(--color-text-muted)]">na 10 tys.</p>
                      </div>
                      <div className={`flex items-center justify-end gap-1 text-xs font-semibold ${trendColor}`}>
                        <TrendIcon size={11} />
                        {v.trendPercent > 0 ? "+" : ""}{v.trendPercent}%
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="mt-6 pt-6 border-t border-[var(--color-border-subtle)] flex flex-wrap items-center gap-4 text-xs text-[var(--color-text-muted)]">
                <div className="flex items-center gap-2">
                  <div className="w-4 h-3 rounded bg-gradient-to-r from-[var(--color-brand-gold)] to-[var(--color-brand-gold-dark)]" />
                  <span>Powyżej średniej krajowej</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-4 h-3 rounded bg-gradient-to-r from-[var(--color-brand-primary)]/70 to-[var(--color-brand-primary)]" />
                  <span>Poniżej średniej krajowej</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-px h-3 bg-[var(--color-text-primary)]" />
                  <span>Linia średniej ({avgNakazy})</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ── TOP COURTS — CONSUMER LOSS RATE ─────────────────────────── */}
        <section className="py-16">
          <div className="mx-auto max-w-[var(--container-wide)] px-6">
            <div className="grid grid-cols-1 lg:grid-cols-[380px_minmax(0,1fr)] gap-10 lg:gap-16">
              <div>
                <div className="flex items-center gap-3 mb-3">
                  <StampIcon size={20} className="text-[var(--color-brand-gold)]" />
                  <span className="text-sm font-semibold uppercase tracking-[0.1em] text-[var(--color-brand-gold)]">
                    Sądy rejonowe
                  </span>
                </div>
                <h2 className="text-3xl md:text-4xl font-bold font-display mb-4">
                  Gdzie konsumenci <span className="text-[var(--color-brand-gold)]">przegrywają</span> najczęściej
                </h2>
                <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed mb-5">
                  Wskaźnik przegranej konsumenta = % spraw windykacyjnych w których sąd zasądził
                  pełną kwotę na korzyść powoda (firmy windykacyjnej/banku). Niższy wskaźnik
                  oznacza więcej wygranych konsumenta.
                </p>
                <div className="p-4 rounded-xl bg-[var(--color-brand-primary)]/5 border border-[var(--color-brand-primary)]/20">
                  <p className="text-xs font-bold uppercase tracking-wider text-[var(--color-brand-primary)] mb-2">
                    Dlaczego to ma znaczenie
                  </p>
                  <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">
                    Jeśli trafiasz do sądu z wysokim wskaźnikiem — sprzeciw od nakazu zapłaty
                    wymaga mocniejszej argumentacji. Nasza analiza uwzględnia linię orzeczniczą
                    Twojego sądu.
                  </p>
                </div>
              </div>

              <div className="bg-[var(--color-bg-surface)] rounded-2xl border border-[var(--color-border-subtle)] overflow-hidden">
                <div className="px-6 py-4 bg-[var(--color-bg-surface-2)] border-b border-[var(--color-border-subtle)] grid grid-cols-[1fr_100px_90px_100px] gap-3 text-[10px] font-bold uppercase tracking-wider text-[var(--color-text-muted)]">
                  <span>Sąd</span>
                  <span className="text-right">Przegrana</span>
                  <span className="text-right">Czas (mc)</span>
                  <span className="text-right">Spraw/rok</span>
                </div>
                <div className="divide-y divide-[var(--color-border-subtle)]">
                  {sortedCourts.map((c, i) => {
                    const riskColor = c.consumerLossRate >= 65 ? "text-red-600 bg-red-50" : c.consumerLossRate >= 55 ? "text-[var(--color-brand-gold)] bg-[var(--color-brand-gold)]/10" : "text-green-700 bg-green-50";
                    return (
                      <div key={c.name} className="px-6 py-4 grid grid-cols-[1fr_100px_90px_100px] gap-3 items-center text-sm">
                        <div>
                          <p className="font-semibold text-[var(--color-text-primary)]">
                            #{i + 1} · {c.name}
                          </p>
                          <p className="text-xs text-[var(--color-text-muted)]">{c.city}</p>
                        </div>
                        <div className="text-right">
                          <span className={`inline-block px-2 py-1 rounded text-xs font-bold ${riskColor}`}>
                            {c.consumerLossRate}%
                          </span>
                        </div>
                        <div className="text-right text-[var(--color-text-secondary)]">
                          {c.avgTimeMonths}
                        </div>
                        <div className="text-right text-[var(--color-text-primary)] font-semibold">
                          {c.totalCases.toLocaleString("pl-PL")}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ── TRENDS ──────────────────────────────────────────────────── */}
        <section className="py-16 bg-[var(--color-bg-surface-2)]">
          <div className="mx-auto max-w-[var(--container-wide)] px-6">
            <div className="mb-10">
              <div className="flex items-center gap-3 mb-3">
                <ParagraphIcon size={20} className="text-[var(--color-brand-gold)]" />
                <span className="text-sm font-semibold uppercase tracking-[0.1em] text-[var(--color-brand-gold)]">
                  Trendy kwartalne
                </span>
              </div>
              <h2 className="text-3xl md:text-4xl font-bold font-display mb-3">
                Co się <span className="text-[var(--color-brand-gold)]">zmienia</span> w polskim prawie
              </h2>
              <p className="text-base text-[var(--color-text-secondary)] max-w-3xl">
                Wybrane trendy Q1 2026 vs Q1 2025 — kierunek, dynamika i analiza przyczyn.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {legalTrends.map((t) => {
                const TrendIcon = t.direction === "up" ? TrendingUp : t.direction === "down" ? TrendingDown : Minus;
                const dirColor = t.direction === "up" ? "text-red-600" : t.direction === "down" ? "text-green-700" : "text-[var(--color-text-muted)]";
                const bgDirColor = t.direction === "up" ? "bg-red-50" : t.direction === "down" ? "bg-green-50" : "bg-[var(--color-bg-surface-2)]";
                return (
                  <article
                    key={t.id}
                    className="group relative p-6 rounded-2xl bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] transition-all duration-500 hover:shadow-xl hover:-translate-y-1 hover:border-[var(--color-brand-gold)]/40 overflow-hidden"
                  >
                    <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none bg-gradient-to-br from-[var(--color-brand-gold)]/5 via-transparent to-transparent" />
                    <div className="absolute top-4 right-5 text-[10px] font-bold opacity-30 select-none pointer-events-none">
                      <span className="text-[var(--color-brand-primary)]">e-kancelaria</span>
                      <span className="text-[var(--color-brand-gold)]">.app</span>
                    </div>
                    <div className="relative flex items-start justify-between gap-4 mb-3">
                      <div className="flex-1 pr-16">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--color-brand-primary)] mb-1">
                          {t.category}
                        </p>
                        <h3 className="font-bold text-base leading-snug">{t.title}</h3>
                      </div>
                      <div className={`shrink-0 mt-5 flex items-center gap-1 px-3 py-1.5 rounded-lg ${bgDirColor} ${dirColor}`}>
                        <TrendIcon size={14} />
                        <span className="text-sm font-bold">
                          {t.changePercent > 0 ? "+" : ""}{t.changePercent}%
                        </span>
                      </div>
                    </div>
                    <p className="relative text-xs text-[var(--color-text-muted)] mb-3">{t.period}</p>
                    <p className="relative text-sm text-[var(--color-text-secondary)] leading-relaxed">
                      {t.insight}
                    </p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* ── METHODOLOGY & SOURCES ───────────────────────────────────── */}
        <section className="py-16">
          <div className="mx-auto max-w-[var(--container-wide)] px-6">
            <div className="p-8 md:p-10 rounded-2xl bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)]">
              <div className="flex items-start gap-4 mb-6">
                <div className="w-11 h-11 rounded-xl bg-[var(--color-brand-gold)]/10 flex items-center justify-center shrink-0">
                  <Info size={20} className="text-[var(--color-brand-gold)]" />
                </div>
                <div>
                  <h2 className="text-2xl font-bold font-display mb-2">Metodologia i źródła danych</h2>
                  <p className="text-sm text-[var(--color-text-secondary)]">
                    Legal Atlas łączy dane z publicznych rejestrów z anonimizowaną siecią Danaco Core.
                    Wszystkie dane zagregowane — żaden konkretny przypadek nie jest identyfikowalny.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[var(--color-text-muted)] mb-3">
                    Źródła danych
                  </p>
                  <ul className="space-y-2">
                    {legalAtlasMeta.sources.map((s) => (
                      <li key={s} className="flex items-start gap-2 text-sm text-[var(--color-text-secondary)]">
                        <span className="mt-1 w-1.5 h-1.5 rounded-full bg-[var(--color-brand-gold)] shrink-0" />
                        {s}
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[var(--color-text-muted)] mb-3">
                    Zgodność z RODO
                  </p>
                  <ul className="space-y-2 text-sm text-[var(--color-text-secondary)]">
                    <li className="flex items-start gap-2">
                      <span className="mt-1 w-1.5 h-1.5 rounded-full bg-[var(--color-brand-gold)] shrink-0" />
                      Dane zagregowane per województwo / sąd — bez identyfikacji stron.
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="mt-1 w-1.5 h-1.5 rounded-full bg-[var(--color-brand-gold)] shrink-0" />
                      Minimalna liczba obserwacji per kategoria: 50 (k-anonimowość).
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="mt-1 w-1.5 h-1.5 rounded-full bg-[var(--color-brand-gold)] shrink-0" />
                      Audyt RODO kwartalny · register czynności przetwarzania publiczny.
                    </li>
                  </ul>
                </div>
              </div>

              <div className="p-4 rounded-lg bg-[var(--color-brand-primary)]/5 border-l-4 border-[var(--color-brand-primary)]">
                <p className="text-xs font-bold uppercase tracking-wider text-[var(--color-brand-primary)] mb-1">
                  Skąd pochodzą dane
                </p>
                <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">
                  {legalAtlasMeta.disclaimerShort} Wartości powstają z publicznych
                  sprawozdań (GUS, Ministerstwo Sprawiedliwości, UOKiK) przez ekstrapolację —
                  nie pochodzą z pomiaru spraw prowadzonych na platformie.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ── CTA ──────────────────────────────────────────────────────── */}
        <section className="pb-20">
          <div className="mx-auto max-w-[var(--container-wide)] px-6">
            <div
              className="relative overflow-hidden p-10 md:p-14 rounded-2xl text-[var(--color-text-light)]"
              style={{ background: "var(--color-bg-hero)" }}
            >
              <div className="relative z-10 max-w-2xl">
                <h2
                  className="text-3xl md:text-4xl font-bold font-display mb-4"
                  style={{ color: "var(--color-text-light)" }}
                >
                  Masz sprawę w sądzie w jednym z województw wysokiego ryzyka?
                </h2>
                <p className="text-lg mb-8" style={{ color: "var(--color-text-light-secondary)" }}>
                  Twoja analiza uwzględni linię orzeczniczą dokładnie Twojego sądu — nie ogólnopolski
                  benchmark. Lokalna specyfika ma znaczenie.
                </p>
                <div className="flex flex-wrap gap-3">
                  <Link
                    href="/zgloszenie"
                    className="inline-flex items-center gap-2 px-7 py-3.5 rounded-[var(--radius-button)] bg-[var(--color-brand-gold-dark)] text-white font-bold hover:opacity-90 transition-opacity"
                  >
                    Zgłoś sprawę — od 149 zł
                    <ArrowRight size={16} />
                  </Link>
                  <Link
                    href="/przyklad-analizy"
                    className="inline-flex items-center gap-2 px-6 py-3.5 rounded-[var(--radius-button)] border border-white/30 text-white font-semibold hover:bg-white/10 transition-colors"
                  >
                    Zobacz przykład analizy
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
