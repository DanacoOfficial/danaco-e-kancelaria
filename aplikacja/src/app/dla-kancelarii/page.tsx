import type { Metadata } from "next";
import Link from "next/link";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import ContactB2BForm from "@/components/form/ContactB2BForm";
import ZamowProdukt from "@/components/produkty/ZamowProdukt";
import {
  Zap,
  Code2,
  Shield,
  BarChart3,
  FileText,
  Layers,
  ArrowRight,
  Check,
} from "lucide-react";
import BreadcrumbJsonLd from "@/components/seo/BreadcrumbJsonLd";

export const metadata: Metadata = {
  title: "Dla kancelarii prawnych — Danaco Core",
  description:
    "Danaco Core — silnik analizy prawnej AI dla kancelarii adwokackich i radcowskich. Integracja API, white-label, własny model. Analiza dokumentów w sekundach.",
  alternates: {
    canonical: "https://e-kancelaria.app/dla-kancelarii",
  },
  openGraph: {
    images: [{ url: "https://e-kancelaria.app/og-image.png", width: 1200, height: 630 }],
    title: "Dla kancelarii prawnych",
    description:
      "Silnik analizy prawnej AI dla profesjonalistów. Integracja API, white-label, przetwarzanie setek dokumentów dziennie.",
    url: "https://e-kancelaria.app/dla-kancelarii",
    siteName: "e-kancelaria.app",
    locale: "pl_PL",
    type: "website",
  },
};

const features = [
  {
    icon: Zap,
    title: "Analiza w sekundach",
    desc: "Przetwarzaj setki dokumentów dziennie. Silnik Danaco Core analizuje pismo procesowe szybciej niż aplikant zdąży je otworzyć.",
  },
  {
    icon: Code2,
    title: "Integracja API",
    desc: "REST API z pełną dokumentacją. Wdrożenie w istniejący system kancelarii — bez zmiany workflow, bez szkoleń.",
  },
  {
    icon: Shield,
    title: "White-label",
    desc: "Twoje logo, Twoja domena, Twój system. Klient widzi markę kancelarii — nie platformy.",
  },
  {
    icon: Layers,
    title: "7-warstwowa diagnostyka",
    desc: "Ten sam silnik co w e-kancelaria.app — analiza formalna, merytoryczna, orzecznicza, strategiczna i procesowa.",
  },
  {
    icon: BarChart3,
    title: "Analityka i raporty",
    desc: "Panel kancelarii z pełną historią analiz, statystykami i zarządzaniem sprawami.",
  },
  {
    icon: FileText,
    title: "Generowanie pism",
    desc: "Automatyczne sprzeciwy, apelacje, odpowiedzi na pozew — z petitum, komparycją i uzasadnieniem w DOCX.",
  },
];

const plans = [
  {
    name: "Starter",
    produktId: "b2b-starter",
    desc: "Do 50 analiz miesięcznie",
    items: ["API access", "7-warstwowa diagnostyka", "Generowanie pism", "Wsparcie email"],
    cta: "Zapytaj o wycenę",
    highlight: false,
  },
  {
    name: "Professional",
    produktId: "b2b-professional",
    desc: "Do 500 analiz miesięcznie",
    items: ["Wszystko ze Starter", "White-label", "Priorytetowe wsparcie", "Dedykowany opiekun", "SLA 99.9%"],
    cta: "Umów demo",
    highlight: true,
  },
  {
    name: "Enterprise",
    produktId: "b2b-enterprise",
    desc: "Nielimitowane analizy",
    items: ["Wszystko z Professional", "Własny model (fine-tuning)", "On-premise opcja", "Integracja z systemem kancelarii", "Umowa NDA"],
    cta: "Kontakt bezpośredni",
    highlight: false,
  },
];

export default function DlaKancelariiPage() {
  return (
    <>
      <BreadcrumbJsonLd elementy={[{ name: "Dla kancelarii", url: "/dla-kancelarii" }]} />
      <Navbar />
      <main id="main-content">

        {/* ── HERO ─────────────────────────────────────────────────────────── */}
        <section className="relative pt-[112px] pb-24 overflow-hidden bg-[var(--color-bg-hero)]">
          <div
            className="absolute inset-0 pointer-events-none opacity-[0.04]"
            style={{
              backgroundImage:
                "radial-gradient(ellipse at 30% 60%, var(--color-brand-gold) 0%, transparent 55%), radial-gradient(ellipse at 80% 20%, var(--color-brand-primary) 0%, transparent 45%)",
            }}
          />
          <div className="relative z-10 mx-auto max-w-[var(--container-wide)] px-6">
            <div className="max-w-3xl">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-8 h-px bg-[var(--color-brand-gold)]" />
                <span className="text-sm font-semibold uppercase tracking-[0.12em] text-[var(--color-brand-gold)]">
                  Danaco Core — dla profesjonalistów
                </span>
              </div>

              <h1
                className="text-5xl md:text-6xl lg:text-7xl font-bold font-display leading-[1.05] mb-6"
                style={{
                  fontFamily: "var(--font-display)",
                  color: "var(--color-text-light)",
                }}
              >
                Silnik AI dla{" "}
                <span style={{ color: "var(--color-brand-gold)" }}>
                  Twojej kancelarii
                </span>
              </h1>

              <p
                className="text-xl leading-relaxed mb-10 max-w-2xl"
                style={{ color: "var(--color-text-light-secondary)" }}
              >
                Ten sam silnik analizy prawnej co w e-kancelaria.app — dostępny przez API lub white-label dla kancelarii adwokackich i radcowskich. Setki dokumentów dziennie, własna marka, pełna kontrola.
              </p>

              <div className="flex flex-wrap gap-4">
                <a
                  href="mailto:kancelarie@e-kancelaria.app"
                  className="inline-flex items-center gap-2 px-7 py-3.5 rounded-[var(--radius-button)] font-semibold text-[var(--color-text-primary)] transition-all hover:opacity-90"
                  style={{ background: "var(--color-brand-gold)" }}
                >
                  Umów demo
                  <ArrowRight size={18} />
                </a>
                <a
                  href="mailto:kancelarie@e-kancelaria.app"
                  className="inline-flex items-center gap-2 px-7 py-3.5 rounded-[var(--radius-button)] font-semibold border transition-colors"
                  style={{
                    borderColor: "rgba(245,240,232,0.2)",
                    color: "var(--color-text-light-secondary)",
                  }}
                >
                  Zapytaj o API
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* ── FEATURES ─────────────────────────────────────────────────────── */}
        <section className="py-24 bg-[var(--color-bg-page)]">
          <div className="mx-auto max-w-[var(--container-wide)] px-6">
            <div className="mb-16">
              <div className="flex items-center gap-3 mb-5">
                <div className="w-8 h-px bg-[var(--color-brand-gold)]" />
                <span className="text-sm font-semibold uppercase tracking-[0.12em] text-[var(--color-brand-gold)]">
                  Możliwości
                </span>
              </div>
              <h2
                className="text-4xl md:text-5xl font-bold font-display"
                style={{
                  fontFamily: "var(--font-display)",
                  color: "var(--color-text-primary)",
                }}
              >
                Co dostaje kancelaria
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {features.map((f, i) => (
                <div
                  key={f.title}
                  className="group p-6 rounded-2xl border transition-all duration-300 hover:-translate-y-1 hover:shadow-lg relative overflow-hidden"
                  style={{
                    background: "var(--color-bg-surface)",
                    borderColor: "var(--color-border-subtle)",
                  }}
                >
                  {/* Background number */}
                  <div
                    className="absolute -bottom-3 -right-1 text-[6rem] font-bold leading-none opacity-[0.04] transition-all duration-500 group-hover:opacity-[0.07] group-hover:scale-110"
                    style={{ fontFamily: "var(--font-display)", color: "var(--color-brand-primary)" }}
                  >
                    {String(i + 1).padStart(2, "0")}
                  </div>
                  {/* Hover glow */}
                  <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none bg-gradient-to-br from-[var(--color-brand-gold)]/[0.04] via-transparent to-transparent" />

                  <div className="relative z-10 w-11 h-11 rounded-xl flex items-center justify-center mb-5 transition-all duration-300 group-hover:scale-110"
                    style={{ background: "rgba(var(--color-brand-primary-rgb,20,60,30),0.08)" }}
                  >
                    <f.icon size={20} className="text-[var(--color-brand-primary)]" />
                  </div>
                  <h3
                    className="relative z-10 text-base font-bold mb-2 transition-colors duration-200 group-hover:text-[var(--color-brand-primary)]"
                    style={{ color: "var(--color-text-primary)" }}
                  >
                    {f.title}
                  </h3>
                  <p className="relative z-10 text-sm leading-relaxed" style={{ color: "var(--color-text-secondary)" }}>
                    {f.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── PLANS ────────────────────────────────────────────────────────── */}
        <section id="plany" className="py-24 bg-[var(--color-bg-hero)] relative overflow-hidden">
          <div
            className="absolute inset-0 opacity-[0.025] pointer-events-none"
            style={{ backgroundImage: "radial-gradient(ellipse at 70% 50%, var(--color-brand-gold) 0%, transparent 60%)" }}
          />
          <div className="relative z-10 mx-auto max-w-[var(--container-wide)] px-6">
            <div className="text-center mb-16">
              <div className="flex items-center justify-center gap-3 mb-5">
                <div className="w-8 h-px bg-[var(--color-brand-gold)]" />
                <span className="text-sm font-semibold uppercase tracking-[0.12em] text-[var(--color-brand-gold)]">
                  Plany B2B
                </span>
                <div className="w-8 h-px bg-[var(--color-brand-gold)]" />
              </div>
              <h2
                className="text-4xl md:text-5xl font-bold font-display mb-4"
                style={{ fontFamily: "var(--font-display)", color: "var(--color-text-light)" }}
              >
                Wybierz plan dla kancelarii
              </h2>
              <p style={{ color: "var(--color-text-light-secondary)" }}>
                Wycena indywidualna — skontaktuj się z nami.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl mx-auto">
              {plans.map((plan) => (
                <div
                  key={plan.name}
                  className="flex flex-col rounded-2xl border overflow-hidden transition-all duration-200 hover:-translate-y-1"
                  style={{
                    background: plan.highlight ? "rgba(255,255,255,0.06)" : "rgba(255,255,255,0.03)",
                    borderColor: plan.highlight ? "var(--color-brand-gold)" : "rgba(255,255,255,0.1)",
                    boxShadow: plan.highlight ? "0 0 0 1px var(--color-brand-gold)" : undefined,
                  }}
                >
                  {plan.highlight && (
                    <div className="h-1 w-full" style={{ background: "linear-gradient(90deg, var(--color-brand-primary), var(--color-brand-gold))" }} />
                  )}
                  <div className="p-6 flex flex-col flex-1">
                    <h3
                      className="text-xl font-bold mb-1"
                      style={{ fontFamily: "var(--font-display)", color: "var(--color-text-light)" }}
                    >
                      {plan.name}
                    </h3>
                    <p className="text-sm mb-5" style={{ color: "var(--color-text-light-muted)" }}>
                      {plan.desc}
                    </p>
                    <ul className="space-y-2.5 mb-8 flex-1">
                      {plan.items.map((item) => (
                        <li key={item} className="flex items-center gap-2 text-sm" style={{ color: "var(--color-text-light-secondary)" }}>
                          <Check size={14} className="shrink-0" style={{ color: "var(--color-brand-primary)" }} />
                          {item}
                        </li>
                      ))}
                    </ul>
                    <a
                      href="mailto:kancelarie@e-kancelaria.app"
                      className="inline-flex items-center justify-center gap-2 w-full py-3 rounded-[var(--radius-button)] text-sm font-semibold border transition-colors hover:bg-[var(--color-brand-primary)] hover:text-white hover:border-[var(--color-brand-primary)]"
                      style={{
                        borderColor: plan.highlight ? "var(--color-brand-gold)" : "rgba(255,255,255,0.15)",
                        color: plan.highlight ? "var(--color-brand-gold)" : "var(--color-text-light-secondary)",
                      }}
                    >
                      {plan.cta}
                    </a>
                    <div className="mt-3">
                      <ZamowProdukt produktId={plan.produktId} etykieta="Wykup abonament" kontur pokazCene akcent="var(--color-brand-gold)" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── FORMULARZ KONTAKTOWY ─────────────────────────────────────── */}
        <section className="py-20 bg-[var(--color-bg-page)]">
          <div className="mx-auto max-w-3xl px-6">
            <div className="text-center mb-10">
              <h2
                className="text-3xl md:text-4xl font-bold font-display mb-4"
                style={{ fontFamily: "var(--font-display)", color: "var(--color-text-primary)" }}
              >
                Gotowy na wdrożenie?
              </h2>
              <p className="max-w-xl mx-auto" style={{ color: "var(--color-text-secondary)" }}>
                Wypełnij formularz — odpowiemy w ciągu 24 godzin z ofertą dopasowaną do wielkości kancelarii.
              </p>
            </div>
            <ContactB2BForm type="kancelaria" />
          </div>
        </section>

      </main>
      <Footer />
    </>
  );
}
