import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Heart,
  Users,
  FileCheck,
  Clock,
  Shield,
  Mail,
  AlertTriangle,
  CheckCircle2,
  Info,
} from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { breadcrumbSchema } from "@/lib/schema";
import { JusticeIcon, StampIcon, ScrollIcon } from "@/components/icons/LegalIcons";

export const metadata: Metadata = {
  title: "Pro Bono Layer — bezpłatna pomoc prawna dla osób w trudnej sytuacji",
  description:
    "Darmowy pakiet „Pierwsza pomoc prawna” finansowany z marży na pakietach Enterprise i Konsultacji eksperckiej. Start Q2 2026. Poznaj program 1-for-1.",
  keywords: [
    "pro bono prawne",
    "darmowa pomoc prawna",
    "pomoc prawna dla ubogich",
    "nieodpłatna pomoc prawna",
    "1-for-1 legal",
    "pro bono layer",
  ],
  alternates: { canonical: "https://e-kancelaria.app/pro-bono" },
  openGraph: {
    title: "Pro Bono Layer — bezpłatna pomoc prawna dla osób w trudnej sytuacji",
    description:
      "Model 1-for-1: każdy płatny pakiet Enterprise lub Konsultacja finansuje 3-10 darmowych analiz dla osób w potrzebie. Start Q2 2026.",
    url: "https://e-kancelaria.app/pro-bono",
    siteName: "e-kancelaria.app",
    locale: "pl_PL",
    type: "website",
  },
};

const breadcrumbs = breadcrumbSchema([
  { name: "Start", url: "/" },
  { name: "Pro Bono Layer", url: "/pro-bono" },
]);

export default function ProBonoPage() {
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
              <div className="flex items-center gap-3 mb-5 flex-wrap">
                <div className="w-10 h-px bg-[var(--color-brand-gold)]" />
                <span className="text-sm font-semibold uppercase tracking-[0.1em] text-[var(--color-brand-gold)]">
                  Pro Bono Layer
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--color-brand-gold)]/20 border border-[var(--color-brand-gold)]/40 text-[11px] font-bold uppercase tracking-widest text-[var(--color-brand-gold)]">
                  <Clock size={11} />
                  Start Q2 2026 — już wkrótce
                </span>
              </div>

              <h1
                className="text-5xl md:text-6xl lg:text-7xl font-bold font-display leading-[1.05] mb-6"
                style={{ color: "var(--color-text-light)" }}
              >
                Pomoc prawna dla{" "}
                <span className="text-[var(--color-brand-gold)]">tych, których na nią nie stać</span>
              </h1>

              <p
                className="text-xl leading-relaxed max-w-3xl mb-6"
                style={{ color: "var(--color-text-light-secondary)" }}
              >
                Każda analiza w pakiecie <strong>Enterprise</strong> (349 zł) finansuje
                <strong> 3 bezpłatne pakiety „Pierwsza pomoc prawna"</strong> dla osób,
                które nie mogą sobie na nią pozwolić. Każda{" "}
                <strong>Konsultacja ekspercka</strong> (1 000 zł) — <strong>10 pakietów</strong>.
                Pierwszy model 1-for-1 w polskim legaltechu.
              </p>

              <div className="flex flex-wrap items-center gap-4 text-sm" style={{ color: "var(--color-text-light-muted)" }}>
                <div className="flex items-center gap-2">
                  <Heart size={14} className="text-[var(--color-brand-gold)]" />
                  <span>Inspirowane modelami TOMS i Warby Parker</span>
                </div>
                <span className="opacity-40">·</span>
                <div className="flex items-center gap-2">
                  <Users size={14} className="text-[var(--color-brand-gold)]" />
                  <span>We współpracy z organizacjami pozarządowymi</span>
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* ── STATUS NOTICE — „już wkrótce" ────────────────────────────── */}
        <section className="py-10 bg-[var(--color-brand-gold)]/5 border-y border-[var(--color-brand-gold)]/20">
          <div className="mx-auto max-w-[var(--container-wide)] px-6">
            <div className="flex items-start gap-4">
              <div className="w-11 h-11 rounded-xl bg-[var(--color-brand-gold)]/15 border border-[var(--color-brand-gold)]/30 flex items-center justify-center shrink-0">
                <AlertTriangle size={20} className="text-[var(--color-brand-gold)]" />
              </div>
              <div className="flex-1">
                <p className="text-base font-bold text-[var(--color-text-primary)] mb-1">
                  Program Pro Bono ruszy w II kwartale 2026 roku
                </p>
                <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">
                  Obecnie finalizujemy proces weryfikacji dochodów oraz porozumienia z organizacjami
                  partnerskimi. Aplikacje nie są jeszcze przyjmowane. Jeśli chcesz być pierwszy
                  w kolejce lub jesteś NGO zainteresowaną partnerstwem —{" "}
                  <a href="#kontakt" className="text-[var(--color-brand-primary)] font-semibold underline hover:no-underline">
                    zostaw nam swój email
                  </a>
                  .
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ── MODEL 1-FOR-1 ────────────────────────────────────────────── */}
        <section className="py-16">
          <div className="mx-auto max-w-[var(--container-wide)] px-6">
            <div className="flex items-center gap-3 mb-4">
              <JusticeIcon size={20} className="text-[var(--color-brand-gold)]" />
              <span className="text-sm font-semibold uppercase tracking-[0.1em] text-[var(--color-brand-gold)]">
                Jak to działa
              </span>
            </div>
            <h2 className="text-4xl md:text-5xl font-bold font-display leading-[1.05] mb-10 max-w-3xl">
              Model <span className="text-[var(--color-brand-gold)]">1-for-1</span> — sprawdzony w branży
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Enterprise → 3 pro bono */}
              <div className="group relative p-8 rounded-2xl bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] transition-all duration-500 hover:shadow-xl hover:-translate-y-1 hover:border-[var(--color-brand-gold)]/40 overflow-hidden">
                <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none bg-gradient-to-br from-[var(--color-brand-gold)]/5 via-transparent to-transparent" />
                <div className="absolute top-5 right-6 text-[10px] font-bold opacity-30 select-none pointer-events-none">
                  <span className="text-[var(--color-brand-primary)]">e-kancelaria</span>
                  <span className="text-[var(--color-brand-gold)]">.app</span>
                </div>
                <div className="relative">
                  <div className="flex items-center gap-4 mb-5">
                    <div className="px-4 py-3 rounded-xl bg-[var(--color-brand-primary)]/10 border border-[var(--color-brand-primary)]/20">
                      <p className="text-xs font-semibold uppercase tracking-wider text-[var(--color-brand-primary)] mb-0.5">Enterprise</p>
                      <p className="text-2xl font-bold font-display text-[var(--color-brand-primary)]">349 zł</p>
                    </div>
                    <ArrowRight size={24} className="text-[var(--color-brand-gold)] shrink-0" />
                    <div className="px-4 py-3 rounded-xl bg-[var(--color-brand-gold)]/10 border border-[var(--color-brand-gold)]/20">
                      <p className="text-xs font-semibold uppercase tracking-wider text-[var(--color-brand-gold)] mb-0.5">Pro Bono</p>
                      <p className="text-2xl font-bold font-display text-[var(--color-brand-gold)]">× 3 pakiety</p>
                    </div>
                  </div>
                  <h3 className="text-xl font-bold mb-2 font-display">Każdy Enterprise = 3 analizy bezpłatne</h3>
                  <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">
                    Około 22% marży pakietu Enterprise trafia do puli Pro Bono. Każda sprzedana
                    analiza Enterprise finansuje trzy kompletne pakiety „Pierwsza pomoc prawna"
                    (wartość 249 zł każdy) dla osób z dochodem poniżej progu socjalnego.
                  </p>
                </div>
              </div>

              {/* Konsultacja → 10 pro bono */}
              <div className="group relative p-8 rounded-2xl bg-[var(--color-bg-surface)] border-2 border-[var(--color-brand-gold)]/40 transition-all duration-500 hover:shadow-xl hover:-translate-y-1 overflow-hidden">
                <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none bg-gradient-to-br from-[var(--color-brand-gold)]/10 via-transparent to-transparent" />
                <div className="absolute top-5 right-6 text-[10px] font-bold opacity-30 select-none pointer-events-none">
                  <span className="text-[var(--color-brand-primary)]">e-kancelaria</span>
                  <span className="text-[var(--color-brand-gold)]">.app</span>
                </div>
                <div className="relative">
                  <div className="flex items-center gap-4 mb-5">
                    <div className="px-4 py-3 rounded-xl bg-[var(--color-brand-gold)]/15 border border-[var(--color-brand-gold)]/30">
                      <p className="text-xs font-semibold uppercase tracking-wider text-[var(--color-brand-gold)] mb-0.5">Konsultacja</p>
                      <p className="text-2xl font-bold font-display text-[var(--color-brand-gold)]">1 000 zł</p>
                    </div>
                    <ArrowRight size={24} className="text-[var(--color-brand-gold)] shrink-0" />
                    <div className="px-4 py-3 rounded-xl bg-[var(--color-brand-gold-dark)]/15 border border-[var(--color-brand-gold-dark)]/30">
                      <p className="text-xs font-semibold uppercase tracking-wider text-[var(--color-brand-gold-dark)] mb-0.5">Pro Bono</p>
                      <p className="text-2xl font-bold font-display text-[var(--color-brand-gold-dark)]">× 10 pakietów</p>
                    </div>
                  </div>
                  <h3 className="text-xl font-bold mb-2 font-display">Każda Konsultacja = 10 analiz bezpłatnych</h3>
                  <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">
                    Konsultacja ekspercka ma wyższą marżę i bardziej wspiera model pro bono.
                    Jedna konsultacja finansuje dziesięć kompletnych pakietów „Pierwsza pomoc
                    prawna" — to realny wpływ dla dziesięciu rodzin.
                  </p>
                </div>
              </div>
            </div>

            <p className="mt-8 text-sm text-[var(--color-text-muted)] italic max-w-3xl">
              Model inspirowany sprawdzonymi rozwiązaniami z branży konsumenckiej — TOMS Shoes
              („One for One"), Warby Parker („Buy a Pair, Give a Pair"). W polskim legaltechu
              e-kancelaria.app jest pierwszą marką wprowadzającą ten mechanizm.
            </p>
          </div>
        </section>

        {/* ── CO OTRZYMUJESZ — PAKIET ────────────────────────────────── */}
        <section className="py-16 bg-[var(--color-bg-surface-2)]">
          <div className="mx-auto max-w-[var(--container-wide)] px-6">
            <div className="grid grid-cols-1 lg:grid-cols-[380px_1fr] gap-10 lg:gap-14">
              <div>
                <div className="flex items-center gap-3 mb-3">
                  <ScrollIcon size={20} className="text-[var(--color-brand-gold)]" />
                  <span className="text-sm font-semibold uppercase tracking-[0.1em] text-[var(--color-brand-gold)]">
                    Co otrzymujesz
                  </span>
                </div>
                <h2 className="text-3xl md:text-4xl font-bold font-display mb-4">
                  Pakiet „<span className="text-[var(--color-brand-gold)]">Pierwsza pomoc prawna</span>"
                </h2>
                <p className="text-base text-[var(--color-text-secondary)] leading-relaxed mb-4">
                  W ramach programu Pro Bono osoby zakwalifikowane otrzymują <strong>bezpłatnie</strong>{" "}
                  pełnowartościowy pakiet „Analiza + Pismo" — standardowo wyceniany na 249 zł.
                </p>
                <p className="text-sm text-[var(--color-text-muted)] leading-relaxed">
                  To nie jest uproszczona wersja — to dokładnie ten sam produkt, który otrzymują
                  klienci płacący. Ta sama jakość analizy, to samo pismo procesowe, to samo
                  orzecznictwo.
                </p>
              </div>

              <div className="group relative p-7 rounded-2xl bg-[var(--color-bg-surface)] border-2 border-[var(--color-brand-gold)] shadow-lg transition-all duration-500 hover:shadow-xl hover:-translate-y-1 overflow-hidden">
                <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none bg-gradient-to-br from-[var(--color-brand-gold)]/10 via-transparent to-transparent" />
                <div className="absolute top-4 right-5 text-[10px] font-bold opacity-30 select-none pointer-events-none">
                  <span className="text-[var(--color-brand-primary)]">e-kancelaria</span>
                  <span className="text-[var(--color-brand-gold)]">.app</span>
                </div>
                <div className="relative">
                  <div className="flex items-center gap-3 mb-4">
                    <span className="inline-block text-[10px] font-bold uppercase tracking-widest px-2.5 py-1 rounded-full bg-[var(--color-brand-gold)]/20 text-[var(--color-brand-gold-dark)]">
                      Pro Bono · Wartość 249 zł
                    </span>
                  </div>
                  <h3 className="text-2xl font-bold font-display mb-2">
                    Pierwsza pomoc prawna
                  </h3>
                  <p className="text-sm text-[var(--color-text-muted)] mb-5">
                    Standardowy pakiet Analiza + Pismo, w pełnej wersji, bezpłatnie dla
                    kwalifikujących się.
                  </p>
                  <div className="py-5 border-t border-b border-[var(--color-border-subtle)] space-y-3 mb-5">
                    {[
                      "Analiza prawna Twojej sprawy (3-5 stron PDF)",
                      "Identyfikacja wszystkich możliwych podstaw działania",
                      "Orzecznictwo SN/SA powiązane ze stanem faktycznym",
                      "Gotowe pismo procesowe (DOCX + PDF)",
                      "Rekomendacja kroków — co zrobić, kiedy, gdzie złożyć",
                      "Analiza terminów procesowych i przedawnienia",
                    ].map((f) => (
                      <div key={f} className="flex items-start gap-2.5">
                        <CheckCircle2 size={16} className="text-[var(--color-brand-gold)] shrink-0 mt-0.5" />
                        <span className="text-sm text-[var(--color-text-primary)]">{f}</span>
                      </div>
                    ))}
                  </div>
                  <div className="p-4 rounded-lg bg-[var(--color-brand-primary)]/5 border border-[var(--color-brand-primary)]/20">
                    <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">
                      <strong className="text-[var(--color-text-primary)]">Ograniczenia:</strong> jedna
                      sprawa na rok per osoba (licznik wspólny z puli Pro Bono). Dla spraw
                      wymagających kolejnych kroków (apelacja, kasacja) — możliwe ponowne
                      kwalifikacje co 12 miesięcy.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ── KWALIFIKACJA — KTO MOŻE ──────────────────────────────────── */}
        <section className="py-16">
          <div className="mx-auto max-w-[var(--container-wide)] px-6">
            <div className="flex items-center gap-3 mb-4">
              <StampIcon size={20} className="text-[var(--color-brand-gold)]" />
              <span className="text-sm font-semibold uppercase tracking-[0.1em] text-[var(--color-brand-gold)]">
                Kto może skorzystać
              </span>
            </div>
            <h2 className="text-4xl md:text-5xl font-bold font-display leading-[1.05] mb-6 max-w-3xl">
              Pomoc dla osób z <span className="text-[var(--color-brand-gold)]">niskim dochodem</span>
            </h2>
            <p className="text-base text-[var(--color-text-secondary)] max-w-3xl mb-10">
              Próg dochodowy ustalamy w odniesieniu do kryterium dochodowego przyjętego w ustawie
              o pomocy społecznej — z tolerancją na indywidualną sytuację życiową (np. wielodzietność,
              choroba, opieka nad osobą niepełnosprawną).
            </p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                {
                  title: "Osoby samotnie gospodarujące",
                  threshold: "≤ 776 zł/mc",
                  note: "zgodnie z progiem pomocy społecznej 2024/2025",
                  docs: ["Zaświadczenie MOPS/MOPR", "Decyzja o świadczeniu 500+/rodzinnym"],
                },
                {
                  title: "Osoby w rodzinie",
                  threshold: "≤ 600 zł/mc/osoba",
                  note: "liczone na każdego członka rodziny",
                  docs: ["Zaświadczenie MOPS/MOPR", "Decyzja o świadczeniu rodzinnym", "Oświadczenie o składzie rodziny"],
                },
                {
                  title: "Osoby bezrobotne",
                  threshold: "Status bezrobotny",
                  note: "zarejestrowane w PUP co najmniej 3 miesiące",
                  docs: ["Wyciąg z PUP", "Zaświadczenie o statusie bezrobotnego"],
                },
              ].map((group) => (
                <div
                  key={group.title}
                  className="group relative p-7 rounded-2xl bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] transition-all duration-500 hover:shadow-xl hover:-translate-y-1 hover:border-[var(--color-brand-gold)]/40 overflow-hidden"
                >
                  <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none bg-gradient-to-br from-[var(--color-brand-gold)]/5 via-transparent to-transparent" />
                  <div className="absolute top-4 right-5 text-[10px] font-bold opacity-30 select-none pointer-events-none">
                    <span className="text-[var(--color-brand-primary)]">e-kancelaria</span>
                    <span className="text-[var(--color-brand-gold)]">.app</span>
                  </div>
                  <div className="relative">
                    <p className="text-xs font-bold uppercase tracking-widest text-[var(--color-brand-gold)] mb-2">
                      {group.title}
                    </p>
                    <p className="text-3xl font-bold font-display text-[var(--color-brand-primary)] mb-1">
                      {group.threshold}
                    </p>
                    <p className="text-xs text-[var(--color-text-muted)] mb-5">{group.note}</p>
                    <p className="text-xs font-semibold uppercase tracking-wider text-[var(--color-text-muted)] mb-2">
                      Wymagane dokumenty
                    </p>
                    <ul className="space-y-1.5">
                      {group.docs.map((d) => (
                        <li key={d} className="flex items-start gap-2 text-sm">
                          <CheckCircle2 size={14} className="text-[var(--color-brand-primary)] shrink-0 mt-0.5" />
                          <span className="text-[var(--color-text-secondary)]">{d}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-8 p-5 rounded-xl bg-[var(--color-brand-primary)]/5 border-l-4 border-[var(--color-brand-primary)]">
              <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">
                <strong>Wyjątki i sytuacje szczególne:</strong> wielodzietność, choroba przewlekła,
                opieka nad osobą niepełnosprawną, utrata pracy z przyczyn niezawinionych —
                rozpatrywane indywidualnie przez zespół weryfikacyjny po konsultacji z organizacją
                partnerską.
              </p>
            </div>
          </div>
        </section>

        {/* ── PROCES ──────────────────────────────────────────────────── */}
        <section className="py-16 bg-[var(--color-bg-surface-2)]">
          <div className="mx-auto max-w-[var(--container-wide)] px-6">
            <div className="flex items-center gap-3 mb-4">
              <FileCheck size={20} className="text-[var(--color-brand-gold)]" />
              <span className="text-sm font-semibold uppercase tracking-[0.1em] text-[var(--color-brand-gold)]">
                Proces aplikacji
              </span>
            </div>
            <h2 className="text-3xl md:text-4xl font-bold font-display mb-10 max-w-3xl">
              Jak będzie wyglądał proces — <span className="text-[var(--color-brand-gold)]">4 kroki</span>
            </h2>

            <div className="space-y-6">
              {[
                {
                  step: "1",
                  title: "Zgłoszenie przez formularz",
                  desc: "Wypełniasz krótki formularz kwalifikacyjny — rodzaj sprawy, krótki opis, kategoria dochodowa. Formularz zachowuje pełną anonimowość do czasu weryfikacji.",
                  time: "5 minut",
                },
                {
                  step: "2",
                  title: "Weryfikacja dokumentów",
                  desc: "Wgrywasz zaświadczenie MOPS/MOPR lub inny dokument potwierdzający dochód. Weryfikacja dokonywana jest przez organizację partnerską — nie mamy dostępu do danych wrażliwych.",
                  time: "2-5 dni roboczych",
                },
                {
                  step: "3",
                  title: "Akceptacja sprawy",
                  desc: "Po pozytywnej weryfikacji dostajesz link do złożenia sprawy — bez kroku płatności. Platforma traktuje Twoją sprawę identycznie jak płatną.",
                  time: "natychmiast po weryfikacji",
                },
                {
                  step: "4",
                  title: "Otrzymanie wyniku",
                  desc: "W ciągu 15 minut od złożenia dostajesz pełną analizę prawną + gotowe pismo procesowe. Wszystko jest Twoje — możesz z tego korzystać bez ograniczeń.",
                  time: "15 minut",
                },
              ].map((s) => (
                <div
                  key={s.step}
                  className="group relative flex gap-6 p-6 rounded-2xl bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] transition-all duration-500 hover:shadow-xl hover:-translate-y-1 hover:border-[var(--color-brand-gold)]/40 overflow-hidden"
                >
                  <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none bg-gradient-to-br from-[var(--color-brand-gold)]/5 via-transparent to-transparent" />
                  <div className="relative shrink-0 w-14 h-14 rounded-full bg-[var(--color-brand-gold)]/15 border-2 border-[var(--color-brand-gold)]/40 flex items-center justify-center text-2xl font-bold font-display text-[var(--color-brand-gold)]">
                    {s.step}
                  </div>
                  <div className="relative flex-1">
                    <div className="flex items-center justify-between gap-4 mb-2 flex-wrap">
                      <h3 className="text-lg font-bold">{s.title}</h3>
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--color-brand-primary)]">
                        <Clock size={12} />
                        {s.time}
                      </span>
                    </div>
                    <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">
                      {s.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── NGO PATRONAT ────────────────────────────────────────────── */}
        <section className="py-16">
          <div className="mx-auto max-w-[var(--container-wide)] px-6">
            <div className="grid grid-cols-1 lg:grid-cols-[1fr_1fr] gap-10 lg:gap-14 items-start">
              <div>
                <div className="flex items-center gap-3 mb-4">
                  <Shield size={20} className="text-[var(--color-brand-gold)]" />
                  <span className="text-sm font-semibold uppercase tracking-[0.1em] text-[var(--color-brand-gold)]">
                    Patronat NGO
                  </span>
                </div>
                <h2 className="text-3xl md:text-4xl font-bold font-display mb-5 leading-tight">
                  Nie robimy tego sami — <span className="text-[var(--color-brand-gold)]">razem z partnerami</span>
                </h2>
                <p className="text-base text-[var(--color-text-secondary)] leading-relaxed mb-4">
                  Program Pro Bono prowadzimy we współpracy z organizacjami pozarządowymi
                  działającymi na rzecz ochrony praw człowieka, pomocy prawnej i interwencji
                  społecznej. Partnerzy pełnią rolę weryfikatora dochodowego oraz doradcy
                  merytorycznego.
                </p>
                <p className="text-base text-[var(--color-text-secondary)] leading-relaxed">
                  Trwają rozmowy z kilkoma wiodącymi organizacjami — ogłoszenie partnerstwa
                  nastąpi razem ze startem programu w II kwartale 2026.
                </p>
              </div>

              <div className="group relative p-7 rounded-2xl bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] transition-all duration-500 hover:shadow-xl hover:-translate-y-1 hover:border-[var(--color-brand-gold)]/40 overflow-hidden">
                <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none bg-gradient-to-br from-[var(--color-brand-gold)]/5 via-transparent to-transparent" />
                <div className="absolute top-4 right-5 text-[10px] font-bold opacity-30 select-none pointer-events-none">
                  <span className="text-[var(--color-brand-primary)]">e-kancelaria</span>
                  <span className="text-[var(--color-brand-gold)]">.app</span>
                </div>
                <div className="relative">
                  <p className="text-xs font-bold uppercase tracking-widest text-[var(--color-brand-primary)] mb-3">
                    Zapraszamy do partnerstwa
                  </p>
                  <h3 className="text-xl font-bold mb-3 font-display">
                    Twoja organizacja działa w obszarze pomocy prawnej?
                  </h3>
                  <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed mb-5">
                    Szukamy partnerów — fundacji i stowarzyszeń weryfikujących sytuację
                    dochodową aplikantów, rekomendujących kategorie spraw oraz wspólnie
                    opracowujących materiały informacyjne dla beneficjentów.
                  </p>
                  <div className="space-y-3 mb-5">
                    {[
                      "Weryfikacja kwalifikacji dochodowej",
                      "Rekomendacja spraw priorytetowych",
                      "Współpraca przy materiałach edukacyjnych",
                      "Transparentne raportowanie liczby obsłużonych spraw",
                    ].map((b) => (
                      <div key={b} className="flex items-start gap-2.5 text-sm">
                        <CheckCircle2 size={15} className="text-[var(--color-brand-primary)] shrink-0 mt-0.5" />
                        <span className="text-[var(--color-text-secondary)]">{b}</span>
                      </div>
                    ))}
                  </div>
                  <a
                    href="mailto:support@e-kancelaria.app?subject=Partnerstwo%20Pro%20Bono"
                    className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--color-brand-primary)] hover:underline"
                  >
                    Napisz do nas: support@e-kancelaria.app
                    <ArrowRight size={14} />
                  </a>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ── FAQ ─────────────────────────────────────────────────────── */}
        <section className="py-16 bg-[var(--color-bg-surface-2)]">
          <div className="mx-auto max-w-[var(--container-wide)] px-6">
            <div className="flex items-center gap-3 mb-4">
              <Info size={20} className="text-[var(--color-brand-gold)]" />
              <span className="text-sm font-semibold uppercase tracking-[0.1em] text-[var(--color-brand-gold)]">
                Najczęstsze pytania
              </span>
            </div>
            <h2 className="text-3xl md:text-4xl font-bold font-display mb-10">
              Wątpliwości i pytania
            </h2>

            <div className="space-y-4 max-w-4xl">
              {[
                {
                  q: "Kiedy dokładnie ruszycie?",
                  a: "Plan startu: II kwartał 2026 roku. Przed startem potrzebujemy zakończyć: (1) formalizację partnerstwa z organizacją NGO, (2) testy procesu weryfikacji dochodu, (3) zbudowanie puli finansowej z pierwszych sprzedaży Enterprise. Konkretną datę podamy 2 tygodnie przed uruchomieniem.",
                },
                {
                  q: "Czy pakiet Pro Bono jest słabszej jakości niż płatny?",
                  a: "Nie. To dokładnie ten sam produkt „Analiza + Pismo” (wartość 249 zł). Ten sam silnik analityczny, te same źródła orzecznictwa, to samo pismo procesowe. Jedyna różnica to sposób finansowania.",
                },
                {
                  q: "Co się stanie, jeśli zostanę zakwalifikowany, a moja sytuacja się zmieni?",
                  a: "Nic. Raz przyznane wsparcie jest Twoje — niezależnie od późniejszych zmian sytuacji dochodowej. Ponownie zakwalifikować się możesz dopiero po 12 miesiącach.",
                },
                {
                  q: "Czy mogę się zakwalifikować na sprawę, która już trwa?",
                  a: "Tak, pod warunkiem że nie upłynęły jeszcze terminy procesowe (np. 14 dni na sprzeciw od nakazu zapłaty). Program obejmuje wszystkie kategorie spraw, które obsługuje e-kancelaria.app — cywilne, pracownicze, rodzinne, konsumenckie, karne wykroczeniowe.",
                },
                {
                  q: "Czy mogę ufundować pakiet pro bono samodzielnie (poza zakupem Enterprise)?",
                  a: "Planowana jest taka opcja — bezpośrednie wsparcie puli Pro Bono za dowolną kwotę. Szczegóły udostępnimy w ramach uruchomienia programu. Zapisz się do listy oczekujących, aby dostać informację jako pierwszy.",
                },
                {
                  q: "Jak zapewniacie, że program nie będzie nadużywany?",
                  a: "Weryfikacja dochodu dokonywana jest przez organizację NGO — nie przez nas. Wymagamy oficjalnego zaświadczenia (MOPS/MOPR, decyzja 500+, wyciąg z PUP). Limit 1 sprawa/rok chroni przed nadużyciami. Dane wrażliwe pozostają u partnera NGO, my otrzymujemy tylko informację o zakwalifikowaniu.",
                },
              ].map((item) => (
                <details
                  key={item.q}
                  className="group rounded-xl bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] overflow-hidden transition-all hover:border-[var(--color-brand-gold)]/40"
                >
                  <summary className="flex items-center justify-between gap-4 p-5 cursor-pointer list-none hover:bg-[var(--color-brand-gold)]/[0.02]">
                    <h3 className="font-semibold text-base text-[var(--color-text-primary)]">
                      {item.q}
                    </h3>
                    <span className="shrink-0 w-7 h-7 rounded-full bg-[var(--color-brand-gold)]/10 flex items-center justify-center text-[var(--color-brand-gold)] font-bold text-lg group-open:rotate-45 transition-transform">
                      +
                    </span>
                  </summary>
                  <div className="px-5 pb-5 pt-0 text-sm text-[var(--color-text-secondary)] leading-relaxed">
                    {item.a}
                  </div>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* ── KONTAKT / WAITLIST ──────────────────────────────────────── */}
        <section id="kontakt" className="py-20 scroll-mt-24">
          <div className="mx-auto max-w-[var(--container-wide)] px-6">
            <div
              className="relative overflow-hidden p-10 md:p-14 rounded-2xl text-[var(--color-text-light)]"
              style={{ background: "var(--color-bg-hero)" }}
            >
              <div
                className="absolute inset-0 opacity-[0.04] pointer-events-none"
                style={{
                  backgroundImage:
                    "repeating-linear-gradient(0deg, transparent, transparent 47px, rgba(255,255,255,0.5) 47px, rgba(255,255,255,0.5) 48px), repeating-linear-gradient(90deg, transparent, transparent 47px, rgba(255,255,255,0.5) 47px, rgba(255,255,255,0.5) 48px)",
                }}
              />
              <div className="relative z-10 max-w-2xl">
                <div className="flex items-center gap-3 mb-4">
                  <Mail size={18} className="text-[var(--color-brand-gold)]" />
                  <span className="text-xs font-semibold uppercase tracking-[0.15em] text-[var(--color-brand-gold)]">
                    Lista oczekujących
                  </span>
                </div>
                <h2
                  className="text-3xl md:text-4xl font-bold font-display mb-4"
                  style={{ color: "var(--color-text-light)" }}
                >
                  Chcesz być pierwszy, gdy ruszymy?
                </h2>
                <p className="text-lg mb-8" style={{ color: "var(--color-text-light-secondary)" }}>
                  Zostaw email — poinformujemy Cię bezpośrednio o starcie programu Pro Bono,
                  procesie aplikacji i partnerskich organizacjach. Żadnego spamu, żadnych
                  automatycznych wiadomości.
                </p>
                <div className="flex flex-wrap gap-3">
                  <a
                    href="mailto:support@e-kancelaria.app?subject=Pro%20Bono%20%E2%80%94%20lista%20oczekuj%C4%85cych&body=Chc%C4%99%20zosta%C4%87%20powiadomiony/a%20o%20starcie%20programu%20Pro%20Bono%20Layer."
                    className="inline-flex items-center gap-2 px-7 py-3.5 rounded-[var(--radius-button)] bg-[var(--color-brand-gold-dark)] text-white font-bold hover:opacity-90 transition-opacity"
                  >
                    <Mail size={16} />
                    Zostaw email — start Q2 2026
                  </a>
                  <Link
                    href="/wkrotce"
                    className="inline-flex items-center gap-2 px-6 py-3.5 rounded-[var(--radius-button)] border border-white/30 text-white font-semibold hover:bg-white/10 transition-colors"
                  >
                    Zobacz inne inicjatywy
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
