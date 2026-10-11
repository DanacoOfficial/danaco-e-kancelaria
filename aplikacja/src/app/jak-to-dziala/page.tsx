"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import ObrazTla from "@/components/ui/ObrazTla";
import {
  FileText,
  CreditCard,
  Download,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Scale,
  BookOpen,
  Shield,
  TrendingUp,
  Gavel,
  Zap,
  FileCheck,
  AlertCircle,
} from "lucide-react";
import BreadcrumbJsonLd from "@/components/seo/BreadcrumbJsonLd";
import SekcjaAnimacji from "@/components/media/SekcjaAnimacji";
import SiatkaAnimacji from "@/components/media/SiatkaAnimacji";
import FilmMarki from "@/components/media/FilmMarki";
import { animacje, filmy } from "@/data/media";
import { CZAS_ANALIZY, HASLO_CZASU_ANALIZY, KROTKO_CZAS_ANALIZY, OPIS_CZASU_ANALIZY, POCZATEK_LICZENIA } from "@/data/czas-realizacji";
import { METODY_PLATNOSCI_PASEK } from "@/data/metody-platnosci";

/* ─── DATA ─────────────────────────────────────────────────────────────── */

const steps = [
  {
    num: "01",
    icon: FileText,
    time: "~2 min",
    color: "from-[var(--color-brand-primary)]/10 to-[var(--color-brand-primary)]/5",
    borderColor: "border-[var(--color-brand-primary)]/20",
    iconBg: "bg-[var(--color-brand-primary)]/10",
    iconColor: "text-[var(--color-brand-primary)]",
    title: "Wyślij zgłoszenie",
    subtitle: "Opisz sprawę swoimi słowami",
    desc: "Wypełniasz formularz krok po kroku. Wybierasz kategorię sprawy, odpowiadasz na kilka ukierunkowanych pytań i wgrywasz dokumenty. Nie musisz znać terminów prawnych — opisz co się stało tak, jak byś opowiadał znajomemu.",
    details: [
      "Formularz dostępny 24h / 7 dni w tygodniu",
      "Pytania dopasowane do rodzaju sprawy",
      "Obsługiwane formaty: PDF, JPG, PNG, DOCX, DOC",
      "Do 10 plików · limit zależny od pakietu",
      "Brak rejestracji — wystarczy adres email",
    ],
    note: "System rozpoznaje typ dokumentu i zadaje pytania specyficzne dla Twojej sytuacji — nakaz zapłaty, umowa, pismo urzędowe, akt notarialny i dziesiątki innych.",
  },
  {
    num: "02",
    icon: CreditCard,
    time: "~1 min",
    color: "from-[var(--color-brand-gold)]/10 to-[var(--color-brand-gold)]/5",
    borderColor: "border-[var(--color-brand-gold)]/20",
    iconBg: "bg-[var(--color-brand-gold)]/10",
    iconColor: "text-[var(--color-brand-gold)]",
    title: "Opłać analizę",
    subtitle: "Jednorazowa opłata, bez niespodzianek",
    desc: "Cena zależy wyłącznie od wybranego pakietu — bez dopłat za liczbę stron czy słów. Płacisz raz — bez abonamentu, bez ukrytych kosztów.",
    details: [
      METODY_PLATNOSCI_PASEK,
      "Bezpieczne płatności Stripe",
      "Analiza od 149 zł netto, gotowe pismo procesowe od 399 zł netto",
      "Dokładna kwota widoczna przed kliknięciem Zapłać",
    ],
    note: "Płatność szyfrowana standardem PCI DSS. Nie przechowujemy danych kart płatniczych — obsługuje je wyłącznie operator Stripe.",
  },
  {
    num: "03",
    icon: Download,
    time: `do ${CZAS_ANALIZY.minuty} min`,
    color: "from-[var(--color-brand-primary)]/15 to-[var(--color-brand-gold)]/10",
    borderColor: "border-[var(--color-brand-primary)]/30",
    iconBg: "bg-[var(--color-brand-primary)]/10",
    iconColor: "text-[var(--color-brand-primary)]",
    title: "Odbierz wynik",
    subtitle: "Pełna analiza, strategia i gotowe pismo",
    desc: `${OPIS_CZASU_ANALIZY} Wynik trafia zarówno na email, jak i jest dostępny do pobrania ze strony w formacie PDF.`,
    details: [
      "Analiza prawna z oceną szans i ryzyk",
      "Podstawy prawne — przepisy z przypisami do ustaw",
      "Orzecznictwo Sądu Najwyższego z sygnaturami spraw",
      "Strategia działania — plan krok po kroku z terminami",
      "Gotowe pismo procesowe do podpisu i złożenia",
      "Wynik w PDF + link na email",
    ],
    note: CZAS_ANALIZY.opoznienie,
  },
];

const outputItems = [
  {
    icon: Scale,
    title: "Ocena sytuacji prawnej",
    desc: "Jasne stanowisko co do szans i ryzyk — bez ogólników. Wiesz czy masz mocną czy słabą pozycję i dlaczego.",
  },
  {
    icon: BookOpen,
    title: "Podstawy prawne z przypisami",
    desc: "Konkretne artykuły ustaw i rozporządzeń właściwych dla Twojej sprawy. Przytoczone dosłownie, z datą wejścia w życie.",
  },
  {
    icon: Gavel,
    title: "Orzecznictwo z sygnaturami",
    desc: "Wyroki Sądu Najwyższego, NSA i sądów apelacyjnych bezpośrednio odnoszące się do Twojego rodzaju sprawy.",
  },
  {
    icon: TrendingUp,
    title: "Strategia krok po kroku",
    desc: "Dokładny plan działania z kolejnością czynności, terminami i wskazaniem konsekwencji zaniechania każdego kroku.",
  },
  {
    icon: FileText,
    title: "Gotowe pismo procesowe",
    desc: "Spersonalizowany dokument gotowy do podpisu i złożenia — sprzeciw, odwołanie, wezwanie, pozew lub inne pismo stosowne do sprawy.",
  },
  {
    icon: Download,
    title: "PDF + email",
    desc: "Wynik w PDF — do archiwizacji, wydruku i złożenia. Kopia zawsze na email.",
  },
];

const faqItems = [
  {
    q: "Co jeśli moja sprawa jest bardzo złożona?",
    a: "System analizuje sprawę etapami i nadaje się do spraw wielowątkowych, ale zakres i limit stron zależą od pakietu. Przy sprawach wymagających analizy większej liczby dokumentów rekomendujemy Kompleksową pomoc (549 zł netto, do 30 stron) albo Konsultację ekspercką (do 50 stron); w razie wątpliwości napisz na support@e-kancelaria.app.",
  },
  {
    q: "Czy mogę wgrać wiele dokumentów do jednej sprawy?",
    a: "Tak. W ramach jednego zgłoszenia możesz przesłać do 10 plików; łączny limit stron i megabajtów zależy od wybranego pakietu (od 15 stron / 10 MB w pakiecie „Sprawdź sytuację” do 30 stron / 25 MB w „Kompleksowej pomocy”). System uwzględnia wszystkie przesłane pliki przy opracowywaniu analizy.",
  },
  {
    q: "W jakich formatach mogę przesyłać dokumenty?",
    a: "Akceptowane formaty to PDF, JPG, PNG, DOCX i DOC; jeden plik może mieć do 20 MB.",
  },
  {
    q: "Co jeśli nie mam wszystkich dokumentów?",
    a: "Nie musisz mieć kompletnego materiału dowodowego. Opisz sytuację słowami, wgraj to co masz — analiza uwzględni luki i wskaże jakich dokumentów brakuje oraz jak je zdobyć.",
  },
  {
    q: "Czy wynik analizy nadaje się bezpośrednio do złożenia w sądzie?",
    a: "Gotowe pismo procesowe jest zredagowane w sposób odpowiadający standardom kancelarii prawnych i może być złożone bezpośrednio po podpisaniu. Zalecamy jednak zapoznanie się z treścią i — przy sprawach o dużej wartości — konsultację z adwokatem lub radcą prawnym przed złożeniem.",
  },
  {
    q: "Co się dzieje z moimi dokumentami po analizie?",
    a: "Połączenie jest szyfrowane (TLS 1.3), a dane w usługach Cloudflare — w spoczynku (AES-256). Aplikacja działa na serwerach w UE; do analizy treść zgłoszenia trafia do modelu Claude (Anthropic, USA). Dokumentów nie sprzedajemy i nie wykorzystujemy do trenowania własnych modeli. Okresy przechowywania opisuje Polityka prywatności, a dane możesz usunąć w panelu konta.",
  },
  {
    q: "Czy mogę złożyć nowe zgłoszenie jeśli sprawa się rozwinie?",
    a: "Tak. Każde zgłoszenie jest niezależnym zleceniem. Jeśli w sprawie pojawią się nowe dokumenty lub okoliczności, składasz nowe zgłoszenie — w polu opisu możesz wskazać że jest to kontynuacja wcześniejszej sprawy.",
  },
  {
    q: "Co jeśli nie jestem zadowolony z wyniku?",
    a: "Jeśli analiza zawiera błąd merytoryczny — czyli wskazuje przepisy nieadekwatne do sprawy lub pomija kluczowe aspekty prawne — przysługuje Ci zwrot opłaty. Zgłoszenia reklamacyjne rozpatrujemy w ciągu 3 dni roboczych.",
  },
];

/* ─── COMPONENT ────────────────────────────────────────────────────────── */

export default function HowItWorksPage() {
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  return (
    <>
      <BreadcrumbJsonLd elementy={[{ name: "Jak to działa", url: "/jak-to-dziala" }]} />
      <Navbar />
      <main id="main-content">

        {/* ── HERO ─────────────────────────────────────────────────── */}
        <section className="relative bg-[var(--color-bg-hero)] overflow-hidden pt-32 pb-20">
          {/* dot grid */}
          <div
            className="absolute inset-0 opacity-[0.04]"
            style={{
              backgroundImage: "radial-gradient(circle at 1px 1px, var(--color-brand-gold) 1px, transparent 0)",
              backgroundSize: "28px 28px",
            }}
          />
          <div className="absolute top-0 right-0 w-[600px] h-[600px] rounded-full bg-[var(--color-brand-primary)]/10 blur-[140px] pointer-events-none" />
          <div className="absolute bottom-0 left-0 w-[400px] h-[400px] rounded-full bg-[var(--color-brand-gold)]/5 blur-[100px] pointer-events-none" />

          <div className="relative mx-auto max-w-[var(--container-wide)] px-6">
            {/* breadcrumb */}
            <motion.nav
              aria-label="Breadcrumb"
              className="flex items-center gap-1.5 text-xs text-[var(--color-text-light-muted)] mb-8"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
            >
              <Link href="/" className="hover:text-[var(--color-text-light)] transition-colors">Strona główna</Link>
              <span className="opacity-40">›</span>
              <span className="text-[var(--color-brand-gold)] font-medium">Jak to działa</span>
            </motion.nav>

            <div className="max-w-3xl">
              <motion.h1
                className="font-bold leading-[1.0] mb-5 text-[var(--color-text-light)]"
                style={{ fontFamily: "var(--font-display)", fontSize: "clamp(3rem, 6vw, 5.5rem)" }}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.08 }}
              >
                Od problemu do pisma
                <br />
                <span className="text-[var(--color-brand-gold)]">{KROTKO_CZAS_ANALIZY}</span>
              </motion.h1>

              <motion.p
                className="text-lg text-[var(--color-text-light-secondary)] leading-relaxed mb-10 max-w-xl"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.16 }}
              >
                Trzy kroki. Formularz, płatność, wynik — pełna analiza prawna, strategia i gotowe pismo procesowe. Bez rejestracji, bez wizyty.
              </motion.p>

              <motion.div
                className="flex flex-wrap items-center gap-x-6 gap-y-3"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.28 }}
              >
                <Link
                  href="/zgloszenie"
                  className="inline-flex items-center gap-2 px-8 py-4 rounded-[var(--radius-button)] bg-[var(--color-brand-gold-dark)] text-white font-bold text-base hover:bg-[var(--color-brand-gold-darker)] transition-colors shadow-lg"
                >
                  Rozpocznij analizę
                  <ArrowRight size={18} />
                </Link>
                <Link
                  href="/cennik"
                  className="text-sm font-semibold text-[var(--color-text-light-muted)] hover:text-[var(--color-text-light)] transition-colors underline underline-offset-4 decoration-white/20"
                >
                  Zobacz cennik →
                </Link>
              </motion.div>
            </div>
          </div>
        </section>

        {/* ── 3 KROKI ──────────────────────────────────────────────── */}
        <section className="py-24 bg-[var(--color-bg-page)]">
          <div className="mx-auto max-w-[var(--container-wide)] px-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-px bg-[var(--color-brand-gold)]" />
              <span className="text-base font-semibold uppercase tracking-[0.1em] text-[var(--color-brand-gold-ink)]">Proces</span>
            </div>
            <h2 className="text-5xl md:text-6xl font-bold font-display leading-[1.05] mb-16 max-w-lg">
              Trzy kroki — bez komplikacji
            </h2>

            <div className="space-y-8">
              {steps.map((step, i) => (
                <div
                  key={step.num}
                  id={`step-${i + 1}`}
                  className={`relative rounded-3xl border bg-gradient-to-br ${step.color} ${step.borderColor} overflow-hidden`}
                >
                  <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-0">
                    {/* Lewa — treść */}
                    <div className="p-8 md:p-12">
                      <div className="flex items-start gap-5 mb-6">
                        <div className={`w-14 h-14 rounded-2xl ${step.iconBg} flex items-center justify-center shrink-0`}>
                          <step.icon size={26} className={step.iconColor} />
                        </div>
                        <div>
                          <div className="flex items-center gap-3 mb-1">
                            <span className="text-xs font-bold uppercase tracking-widest text-[var(--color-text-muted)]">Krok {step.num}</span>
                            <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${step.iconBg} ${step.iconColor}`}>
                              ⚡ {step.time}
                            </span>
                          </div>
                          <h3 className="text-2xl md:text-3xl font-bold font-display leading-tight">
                            {step.title}
                          </h3>
                          <p className="text-sm text-[var(--color-text-muted)] font-medium mt-0.5">{step.subtitle}</p>
                        </div>
                      </div>
                      <p className="text-base text-[var(--color-text-secondary)] leading-relaxed mb-6 max-w-xl">
                        {step.desc}
                      </p>
                      {step.note && (
                        <div className="flex items-start gap-3 p-4 rounded-xl bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] text-sm text-[var(--color-text-secondary)] leading-relaxed">
                          <AlertCircle size={16} className="text-[var(--color-brand-gold)] shrink-0 mt-0.5" />
                          {step.note}
                        </div>
                      )}
                    </div>

                    {/* Prawa — lista szczegółów */}
                    <div className="p-8 md:p-12 lg:pl-0 lg:flex lg:items-center">
                      <div className="w-full p-6 rounded-2xl bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)]">
                        <p className="text-[11px] font-bold uppercase tracking-widest text-[var(--color-text-muted)] mb-4">Szczegóły</p>
                        <ul className="space-y-3">
                          {step.details.map((d) => (
                            <li key={d} className="flex items-start gap-2.5 text-sm">
                              <CheckCircle2 size={15} className={`${step.iconColor} shrink-0 mt-0.5`} />
                              <span className="text-[var(--color-text-primary)] font-medium">{d}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>

                  {/* Watermark */}
                  <div
                    className="absolute bottom-0 right-8 text-[8rem] md:text-[10rem] font-bold leading-none opacity-[0.04] pointer-events-none select-none font-display"
                  >
                    {step.num}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <SiatkaAnimacji
          naglowek="Od opisu sprawy do planu działania"
          animacje={[animacje.opisSprawy, animacje.raport, animacje.strategia, animacje.listaDowodow]}
        />

        {/* ── METODOLOGIA — FAKTY → PRAWO → STRATEGIA → PISMO ─────── */}
        <SekcjaAnimacji animacja={animacje.coDostajesz} tlo="var(--color-bg-page)" />
        <section className="py-24 bg-[var(--color-bg-surface-2)]">
          <div className="mx-auto max-w-[var(--container-wide)] px-6">
            <div className="text-center mb-16">
              <h2
                className="text-5xl md:text-6xl font-bold leading-[1.05] mb-5 text-[var(--color-text-primary)] font-display"
              >
                Metodologia stosowana przez{" "}
                <span className="text-[var(--color-brand-gold)]">kancelarie prawne</span>
              </h2>
              <p className="text-xl text-[var(--color-text-secondary)] max-w-2xl mx-auto">
                Zamiast ogólnej odpowiedzi — rekonstrukcja Twojej sprawy, właściwe prawo i gotowe pismo.
              </p>
            </div>

            {/* Flow architektoniczny */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4 mb-12">
              {[
                { label: "FAKTY", sub: "Rekonstrukcja stanu faktycznego", icon: FileText },
                { label: "PRAWO", sub: "Przepisy + orzecznictwo", icon: Gavel },
                { label: "STRATEGIA", sub: "Plan działania krok po kroku", icon: TrendingUp },
                { label: "PISMO", sub: "Gotowy dokument procesowy", icon: FileCheck },
              ].map((item, i) => (
                <div key={item.label} className="relative">
                  <div className="p-6 rounded-2xl border border-[var(--color-brand-primary)]/15 bg-[var(--color-bg-surface)] text-center">
                    <item.icon size={28} className="mx-auto mb-3 text-[var(--color-brand-primary)]" />
                    <p className="text-lg font-bold text-[var(--color-text-primary)] mb-1">
                      {item.label}
                    </p>
                    <p className="text-[11px] text-[var(--color-text-muted)]">{item.sub}</p>
                  </div>
                  {i < 3 && (
                    <div className="hidden md:flex absolute -right-2 top-1/2 -translate-y-1/2 z-10 w-4 items-center justify-center">
                      <ArrowRight size={16} className="text-[var(--color-brand-gold)]/50" />
                    </div>
                  )}
                </div>
              ))}
            </div>

            <p className="text-center text-sm text-[var(--color-text-muted)] max-w-xl mx-auto">
              Zakres etapów zależy od wybranego pakietu — projekt pisma procesowego powstaje w pakietach, które go obejmują.
            </p>
          </div>
        </section>

        {/* ── CO OTRZYMUJESZ ───────────────────────────────────────── */}
        <section className="py-24 bg-[var(--color-bg-surface-2)]">
          <div className="mx-auto max-w-[var(--container-wide)] px-6">
            <div className="grid grid-cols-1 lg:grid-cols-[380px_minmax(0,1fr)] gap-12 lg:gap-20">
              {/* Lewy */}
              <div className="lg:sticky lg:top-32 lg:self-start">
                <div className="flex items-center gap-3 mb-5">
                  <div className="w-10 h-px bg-[var(--color-brand-gold)]" />
                  <span className="text-base font-semibold uppercase tracking-[0.1em] text-[var(--color-brand-gold-ink)]">Wynik</span>
                </div>
                <h2 className="text-5xl md:text-6xl font-bold font-display leading-[1.05] mb-5">
                  Co otrzymujesz
                </h2>
                <p className="text-xl text-[var(--color-text-secondary)] leading-relaxed mb-8">
                  Jeden dokument. Wszystko czego potrzebujesz żeby podjąć decyzję i działać.
                </p>

                <div className="flex items-center gap-4 p-5 rounded-2xl bg-[var(--color-brand-primary)]/[0.07] border border-[var(--color-brand-primary)]/20 mb-6">
                  <div className="w-12 h-12 rounded-xl bg-[var(--color-brand-primary)]/15 flex items-center justify-center shrink-0">
                    <Zap size={22} className="text-[var(--color-brand-primary)]" />
                  </div>
                  <div>
                    <p className="font-bold text-[var(--color-text-primary)]">{HASLO_CZASU_ANALIZY}</p>
                    <p className="text-sm text-[var(--color-text-secondary)]">{POCZATEK_LICZENIA}</p>
                  </div>
                </div>

                <Link
                  href="/zgloszenie"
                  className="block w-full py-4 rounded-[var(--radius-button)] bg-[var(--color-brand-primary)] text-white font-bold text-center hover:bg-[var(--color-brand-primary-hover)] transition-colors"
                >
                  Wyślij zgłoszenie →
                </Link>
                <p className="text-center text-xs text-[var(--color-text-muted)] mt-2">Karta, BLIK, Google Pay, Apple Pay · od 149 zł netto</p>
              </div>

              {/* Prawy */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                {outputItems.map((item) => (
                  <div
                    key={item.title}
                    className="group p-6 rounded-2xl bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] transition-all duration-500 hover:shadow-xl hover:-translate-y-1 hover:border-[var(--color-brand-primary)]/30 cursor-default relative overflow-hidden"
                  >
                    <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none bg-gradient-to-br from-[var(--color-brand-primary)]/5 via-transparent to-transparent" />
                    <div className="relative z-10 w-10 h-10 rounded-xl bg-[var(--color-brand-primary)]/8 flex items-center justify-center mb-4 transition-all duration-500 group-hover:scale-110 group-hover:bg-[var(--color-brand-primary)]/15">
                      <item.icon size={18} className="text-[var(--color-brand-primary)]" />
                    </div>
                    <h3 className="relative z-10 text-sm font-bold mb-2 transition-colors duration-300 group-hover:text-[var(--color-brand-primary)]">
                      {item.title}
                    </h3>
                    <p className="relative z-10 text-sm text-[var(--color-text-secondary)] leading-relaxed">
                      {item.desc}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ── FAQ ──────────────────────────────────────────────────── */}
        <SekcjaAnimacji animacja={animacje.przepisy} />
        <section className="py-24 bg-[var(--color-bg-page)]">
          <div className="mx-auto max-w-[var(--container-wide)] px-6">
            <div className="grid grid-cols-1 lg:grid-cols-[380px_minmax(0,1fr)] gap-12 lg:gap-20">
              <div className="lg:sticky lg:top-32 lg:self-start">
                <div className="flex items-center gap-3 mb-5">
                  <div className="w-10 h-px bg-[var(--color-brand-gold)]" />
                  <span className="text-base font-semibold uppercase tracking-[0.1em] text-[var(--color-brand-gold-ink)]">FAQ</span>
                </div>
                <h2 className="text-5xl md:text-6xl font-bold font-display leading-[1.1] mb-5">
                  Pytania o proces
                </h2>
                <p className="text-lg text-[var(--color-text-secondary)] leading-relaxed mb-8">
                  Brak odpowiedzi na Twoje pytanie? Napisz do nas — jesteśmy dostępni całą dobę.
                </p>
                <div className="space-y-3">
                  <Link
                    href="/zgloszenie"
                    className="block w-full py-3 rounded-xl bg-[var(--color-brand-primary)] text-white text-sm font-bold text-center hover:bg-[var(--color-brand-primary-hover)] transition-colors"
                  >
                    Złóż zlecenie →
                  </Link>
                  <div className="flex items-center gap-1.5 text-xs text-[var(--color-text-muted)] justify-center">
                    <Shield size={11} />
                    Zwrot przy błędzie merytorycznym
                  </div>
                </div>
              </div>

              <div className="divide-y divide-[var(--color-border-subtle)]">
                {faqItems.map((item, i) => (
                  <div key={i}>
                    <button
                      onClick={() => setOpenFaq(openFaq === i ? null : i)}
                      className="w-full flex items-center justify-between py-5 text-left group"
                      aria-expanded={openFaq === i}
                    >
                      <span className="text-base font-semibold pr-4 group-hover:text-[var(--color-brand-primary)] transition-colors">
                        {item.q}
                      </span>
                      <ChevronDown
                        size={18}
                        className={`shrink-0 text-[var(--color-text-muted)] transition-transform duration-200 ${openFaq === i ? "rotate-180" : ""}`}
                      />
                    </button>
                    <div className={`overflow-hidden transition-all duration-250 ${openFaq === i ? "max-h-96 pb-5" : "max-h-0"}`}>
                      <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">{item.a}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ── FINAL CTA ────────────────────────────────────────────── */}
        <FilmMarki film={filmy.film15} naglowek="e-kancelaria.app w 15 sekund" />
        <section className="relative overflow-hidden">
          {/* Tło sekcji na dole strony — ładowane leniwie, bez wywłaszczania zasobów LCP. */}
          <ObrazTla pozycja="center 60%" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0c1f14]/97 via-[#0c1f14]/92 to-[#0c1f14]/80" />

          <div className="relative py-28 mx-auto max-w-[var(--container-wide)] px-6 text-center">
            <h2
              className="text-4xl md:text-5xl lg:text-6xl font-bold mb-4 text-[var(--color-text-light)] font-display"
            >
              Gotowy? Wynik{" "}
              <span className="text-[var(--color-brand-gold)]">{KROTKO_CZAS_ANALIZY}.</span>
            </h2>
            <p className="text-[var(--color-text-light-secondary)] mb-10 max-w-xl mx-auto text-lg">
              Opisz sprawę, wgraj dokumenty, zapłać raz. Analiza prawna, strategia i gotowe pismo procesowe trafiają na Twój email.
            </p>
            <Link
              href="/zgloszenie"
              className="inline-flex items-center gap-2 px-10 py-4 rounded-[var(--radius-button)] bg-[var(--color-brand-gold-dark)] text-white text-lg font-bold hover:bg-[var(--color-brand-gold-darker)] transition-colors shadow-lg"
            >
              Rozpocznij analizę
              <ArrowRight size={20} />
            </Link>
            <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 mt-6">
              {["Bez rejestracji", "Płatność jednorazowa", "Zwrot przy błędzie merytorycznym"].map((o) => (
                <div key={o} className="flex items-center gap-1.5 text-sm text-[var(--color-text-light-muted)]">
                  <CheckCircle2 size={14} className="text-[var(--color-brand-400)] shrink-0" />
                  {o}
                </div>
              ))}
            </div>
          </div>
        </section>

      </main>
      <Footer />
    </>
  );
}
