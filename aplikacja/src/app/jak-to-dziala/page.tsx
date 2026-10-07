"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import {
  FileText,
  CreditCard,
  Download,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Scale,
  BookOpen,
  Clock,
  Shield,
  Layers,
  Search,
  FlaskConical,
  Crosshair,
  TrendingUp,
  Gavel,
  Lightbulb,
  BarChart3,
  Star,
  Zap,
  Lock,
  FileCheck,
  AlertCircle,
} from "lucide-react";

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
    desc: "Przed płatnością widzisz dokładną kwotę wyliczoną na podstawie objętości przesłanych dokumentów. Płacisz raz — bez abonamentu, bez ukrytych kosztów.",
    details: [
      "Karta Visa / Mastercard, BLIK, Google Pay, Apple Pay",
      "Bezpieczne płatności Stripe",
      "Cena: od 149 zł za dokument do 1 000 słów",
      "Każde dodatkowe 500 słów: +50% ceny bazowej",
      "Dokładna kwota widoczna przed kliknięciem Zapłać",
    ],
    note: "Płatność szyfrowana standardem PCI DSS. Nie przechowujemy danych kart płatniczych — obsługuje je wyłącznie operator Stripe.",
  },
  {
    num: "03",
    icon: Download,
    time: "~15 min",
    color: "from-[var(--color-brand-primary)]/15 to-[var(--color-brand-gold)]/10",
    borderColor: "border-[var(--color-brand-primary)]/30",
    iconBg: "bg-[var(--color-brand-primary)]/10",
    iconColor: "text-[var(--color-brand-primary)]",
    title: "Odbierz wynik",
    subtitle: "Pełna analiza, strategia i gotowe pismo",
    desc: "W ciągu 15 minut od zaksięgowania płatności otrzymujesz kompletny dokument prawny. Wynik trafia zarówno na email, jak i jest dostępny do pobrania ze strony w formatach PDF i DOCX.",
    details: [
      "Analiza prawna z oceną szans i ryzyk",
      "Podstawy prawne — przepisy z przypisami do ustaw",
      "Orzecznictwo Sądu Najwyższego z sygnaturami spraw",
      "Strategia działania — plan krok po kroku z terminami",
      "Gotowe pismo procesowe do podpisu i złożenia",
      "Wynik w PDF + DOCX + link na email",
    ],
    note: "Przy sprawach o niskiej złożoności czas realizacji jest zazwyczaj krótszy niż 15 minut. Przy bardzo obszernych dokumentach — do 30 minut.",
  },
];

const passes = [
  {
    num: "1",
    title: "Inwentaryzacja i klasyfikacja",
    icon: Search,
    color: "border-[var(--color-brand-primary)]/15",
    iconColor: "text-[var(--color-brand-primary)]",
    desc: "Identyfikacja typu dokumentu, stron postępowania, dat, numerów spraw i sygnatur oraz struktury formalnej pisma. Powstaje szczegółowa mapa każdego dokumentu.",
    bullets: [
      "Typ pisma (pozew, nakaz, decyzja, umowa…)",
      "Identyfikacja stron i ich ról",
      "Wydobycie kluczowych dat i terminów",
      "Struktura formalna i kompletność dokumentu",
    ],
  },
  {
    num: "2",
    title: "Ekstrakcja twardych danych",
    icon: FlaskConical,
    color: "border-[var(--color-brand-gold)]/15",
    iconColor: "text-[var(--color-brand-gold)]",
    desc: "Wydobywane są konkretne twierdzenia faktyczne, kwoty, zobowiązania, warunki umowy i zastrzeżenia. Każdy fakt jest przypisywany do strony, która go podniosła.",
    bullets: [
      "Kwoty, odsetki, terminy płatności",
      "Zobowiązania umowne i ich naruszenia",
      "Twierdzenia każdej ze stron",
      "Klauzule szczególne i warunki zawieszające",
    ],
  },
  {
    num: "3",
    title: "Weryfikacja krzyżowa",
    icon: Crosshair,
    color: "border-[#1A4D2E]/15",
    iconColor: "text-[var(--color-brand-dark)]",
    desc: "Dane ze wszystkich dokumentów są zestawiane wzajemnie. System wykrywa sprzeczności, luki dowodowe, pominięte terminy i niespójności istotne procesowo.",
    bullets: [
      "Sprzeczności między dokumentami",
      "Luki w materiale dowodowym",
      "Pominięte terminy procesowe",
      "Niespójności możliwe do wykorzystania procesowo",
    ],
  },
];

const layers = [
  {
    id: "W1",
    title: "Formalności i dopuszczalność",
    icon: FileCheck,
    desc: "Ocena właściwości sądu lub organu, terminów procesowych, wymogów formalnych pism, opłat sądowych i zdolności procesowej stron. To fundament — błąd formalny może zakończyć sprawę zanim się zacznie.",
    tags: ["Właściwość sądu", "Terminy", "Opłaty sądowe", "Wymogi formalne"],
  },
  {
    id: "W2",
    title: "Czynności procesowe",
    icon: Layers,
    desc: "Analiza dotychczas podjętych i możliwych do podjęcia czynności procesowych — kolejność ich wykonania, skutki prawne zaniechania oraz terminy, których przekroczenie zamyka drogę do obrony.",
    tags: ["Sprzeciw", "Apelacja", "Zarzuty", "Kolejność działań"],
  },
  {
    id: "W3",
    title: "Materiał dowodowy",
    icon: BookOpen,
    desc: "Ocena istniejących dowodów — ich mocy, dopuszczalności i wystarczalności. Identyfikacja dowodów kluczowych oraz brakujących. Wskazanie jak uzupełnić materiał dowodowy.",
    tags: ["Moc dowodów", "Dopuszczalność", "Luki dowodowe", "Uzupełnienie"],
  },
  {
    id: "W4",
    title: "Ustalenia faktyczne",
    icon: Scale,
    desc: "Rekonstrukcja stanu faktycznego na podstawie zebranych dokumentów. Wydzielenie faktów bezspornych, spornych i nieudowodnionych. To mapa sprawy — bez niej nie da się budować strategii.",
    tags: ["Stan faktyczny", "Fakty sporne", "Chronologia", "Weryfikacja"],
  },
  {
    id: "W5",
    title: "Wykładnia prawa",
    icon: Gavel,
    desc: "Identyfikacja właściwych przepisów prawa materialnego i procesowego. Analiza aktualnego orzecznictwa Sądu Najwyższego, NSA i sądów apelacyjnych. Zastosowanie przepisów do konkretnych ustaleń faktycznych.",
    tags: ["Przepisy", "Orzecznictwo SN", "Kodeks cywilny", "KPC / KPA"],
  },
  {
    id: "W6",
    title: "Nieoczywiste kierunki ataku",
    icon: Lightbulb,
    desc: "Poszukiwanie argumentów i podstaw prawnych niewynikających wprost z opisanej sytuacji — uchybień proceduralnych przeciwnej strony, alternatywnych podstaw roszczenia, możliwości zaskarżenia wcześniejszych decyzji lub przepisów szczególnych. To warstwa, która odróżnia dobrą analizę od szablonowej odpowiedzi.",
    tags: ["Uchybienia proceduralne", "Alternatywne podstawy", "Zaskarżenie", "Przepisy szczególne"],
    featured: true,
  },
  {
    id: "W7",
    title: "Proporcjonalność i spójność",
    icon: BarChart3,
    desc: "Weryfikacja czy zaproponowana strategia jest adekwatna do skali sprawy i potencjalnych korzyści. Ocena ryzyk, szacowanych kosztów postępowania i realnych szans na powodzenie każdego ze scenariuszy.",
    tags: ["Szanse powodzenia", "Koszty postępowania", "Ryzyka", "Rekomendacja"],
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
    title: "PDF + DOCX + email",
    desc: "Wynik w dwóch formatach: PDF do archiwizacji i złożenia, DOCX do własnej edycji. Kopia zawsze na email.",
  },
];

const faqItems = [
  {
    q: "Co jeśli moja sprawa jest bardzo złożona?",
    a: "Nasza metodologia była projektowana z myślą o złożonych przypadkach. Trójprzebiegowa analiza i 7 warstw diagnostycznych są szczególnie skuteczne w sprawach wielowątkowych, z wieloma dokumentami lub z niestandardowymi aspektami prawnymi. Przy sprawach wymagających analizy powyżej 50 stron dokumentów rekomendujemy Pakiet Sprawy (549 zł) lub kontakt z zespołem pod support@e-kancelaria.app.",
  },
  {
    q: "Czy mogę wgrać wiele dokumentów do jednej sprawy?",
    a: "Tak. W ramach jednego zgłoszenia możesz przesłać do 10 plików; łączny limit stron i megabajtów zależy od wybranego pakietu (od 15 stron / 10 MB w pakiecie „Sprawdź sytuację” do 30 stron / 25 MB w „Kompleksowej pomocy”). Każdy dokument jest analizowany osobno, a następnie dane ze wszystkich plików są wzajemnie weryfikowane w ramach trzeciego przebiegu analizy.",
  },
  {
    q: "W jakich formatach mogę przesyłać dokumenty?",
    a: "Akceptowane formaty to PDF, JPG, PNG, DOCX i DOC. Pliki JPG i PNG są automatycznie przetwarzane przez moduł OCR, który wydobywa tekst z zeskanowanych lub sfotografowanych dokumentów.",
  },
  {
    q: "Co jeśli nie mam wszystkich dokumentów?",
    a: "Nie musisz mieć kompletnego materiału dowodowego. Opisz sytuację słowami, wgraj to co masz — analiza uwzględni luki i wskaże jakich dokumentów brakuje oraz jak je zdobyć. Warstwa W3 jest zaprojektowana właśnie po to, żeby identyfikować braki i sugerować uzupełnienie.",
  },
  {
    q: "Czy wynik analizy nadaje się bezpośrednio do złożenia w sądzie?",
    a: "Gotowe pismo procesowe jest zredagowane w sposób odpowiadający standardom kancelarii prawnych i może być złożone bezpośrednio po podpisaniu. Zalecamy jednak zapoznanie się z treścią i — przy sprawach o dużej wartości — konsultację z adwokatem lub radcą prawnym przed złożeniem.",
  },
  {
    q: "Co się dzieje z moimi dokumentami po analizie?",
    a: "Twoje dokumenty są szyfrowane w transmisji (TLS 1.3) i w spoczynku (AES-256). Przechowywane na serwerach w UE. Nie są udostępniane osobom trzecim ani wykorzystywane w żadnym innym celu poza realizacją Twojego zlecenia.",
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
                <span className="text-[var(--color-brand-gold)]">w 15 minut</span>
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
                  className="inline-flex items-center gap-2 px-8 py-4 rounded-[var(--radius-button)] bg-[var(--color-brand-gold-dark)] text-white font-bold text-base hover:bg-[var(--color-brand-gold-hover)] transition-colors shadow-lg"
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
              <span className="text-base font-semibold uppercase tracking-[0.1em] text-[var(--color-brand-gold)]">Proces</span>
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

        {/* ── METODOLOGIA — FAKTY → PRAWO → STRATEGIA → PISMO ─────── */}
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
              Każde zlecenie przechodzi przez cały potok analizy — żaden etap nie jest pomijany niezależnie od objętości materiału.
            </p>
          </div>
        </section>

        {/* ── TRÓJPRZEBIEGOWA ANALIZA ───────────────────────────────── */}
        <section className="py-24 bg-[var(--color-bg-surface-2)]">
          <div className="mx-auto max-w-[var(--container-wide)] px-6">
            <div className="grid grid-cols-1 lg:grid-cols-[380px_minmax(0,1fr)] gap-12 lg:gap-20">
              {/* Lewy */}
              <div className="lg:sticky lg:top-32 lg:self-start">
                <div className="flex items-center gap-3 mb-5">
                  <div className="w-10 h-px bg-[var(--color-brand-gold)]" />
                  <span className="text-base font-semibold uppercase tracking-[0.1em] text-[var(--color-brand-gold)]">Analiza dokumentów</span>
                </div>
                <h2 className="text-5xl md:text-6xl font-bold font-display leading-[1.05] mb-5">
                  Trzy przebiegi. Jeden cel.
                </h2>
                <p className="text-xl text-[var(--color-text-secondary)] leading-relaxed mb-6">
                  Każdy wgrany dokument jest przetwarzany trzykrotnie — za każdym razem z innym celem i inną głębokością analizy.
                </p>
                <div className="p-4 rounded-xl bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] text-sm text-[var(--color-text-secondary)]">
                  <p className="font-bold text-[var(--color-text-primary)] mb-1">Dlaczego trzy przebiegi?</p>
                  <p className="leading-relaxed">Jeden przebieg generuje odpowiedź na pytanie. Trzy przebiegi pozwalają zbudować pełny obraz sprawy, wykryć wzajemne zależności i zidentyfikować to, co nie jest explicite powiedziane w żadnym dokumencie.</p>
                </div>
              </div>

              {/* Prawy */}
              <div className="space-y-5">
                {passes.map((pass) => (
                  <div key={pass.num} className={`p-8 rounded-2xl border ${pass.color} bg-[var(--color-bg-surface)]`}>
                    <div className="flex items-start gap-5">
                      <div className="w-12 h-12 rounded-xl bg-[var(--color-brand-primary)]/8 flex items-center justify-center shrink-0">
                        <pass.icon size={22} className={pass.iconColor} />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <span className="text-2xl font-bold text-[var(--color-brand-gold)]">
                            Przebieg {pass.num}
                          </span>
                          <span className="text-sm font-semibold text-[var(--color-text-primary)]">— {pass.title}</span>
                        </div>
                        <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed mb-4">{pass.desc}</p>
                        <div className="flex flex-wrap gap-2">
                          {pass.bullets.map((b) => (
                            <span key={b} className="text-[11px] font-medium px-2.5 py-1 rounded-full bg-[var(--color-bg-surface-2)] border border-[var(--color-border-subtle)] text-[var(--color-text-secondary)]">
                              {b}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ── 7 WARSTW ─────────────────────────────────────────────── */}
        <section className="py-24 bg-[var(--color-bg-page)]">
          <div className="mx-auto max-w-[var(--container-wide)] px-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-px bg-[var(--color-brand-gold)]" />
              <span className="text-base font-semibold uppercase tracking-[0.1em] text-[var(--color-brand-gold)]">Diagnostyka prawna</span>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-[380px_minmax(0,1fr)] gap-12 lg:gap-20 mb-12">
              <div>
                <h2 className="text-5xl md:text-6xl font-bold font-display leading-[1.05] mb-5">
                  7 warstw diagnostycznych
                </h2>
                <p className="text-xl text-[var(--color-text-secondary)] leading-relaxed">
                  Po analizie dokumentów sprawa przechodzi przez siedem niezależnych warstw. Każda bada inny aspekt — żadna nie jest pomijana.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
              {layers.map((layer) => (
                <div
                  key={layer.id}
                  className={`group relative p-7 rounded-2xl border transition-all duration-500 hover:shadow-xl hover:-translate-y-1 cursor-default overflow-hidden ${
                    layer.featured
                      ? "bg-gradient-to-br from-[var(--color-brand-gold)]/10 to-[var(--color-brand-gold)]/5 border-[var(--color-brand-gold)]/30 hover:border-[var(--color-brand-gold)]/50"
                      : "bg-[var(--color-bg-surface)] border-[var(--color-border-subtle)] hover:border-[var(--color-brand-primary)]/30"
                  }`}
                >
                  {layer.featured && (
                    <div className="absolute top-3 right-3 flex items-center gap-1 px-2 py-0.5 rounded-full bg-[var(--color-brand-gold)] text-[10px] font-bold uppercase tracking-wider text-white">
                      <Star size={9} />
                      Kluczowa
                    </div>
                  )}
                  <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none bg-gradient-to-br from-white/10 via-transparent to-transparent" />
                  {/* Znak wodny */}
                  <div
                    className="absolute right-3 top-2 pointer-events-none select-none font-bold leading-none opacity-[0.07]"
                    style={{ fontFamily: "var(--font-display)", fontSize: "7rem" }}
                  >
                    {layer.id}
                  </div>
                  <div className="relative z-10">
                    <div className="flex items-center gap-3 mb-4">
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                        layer.featured ? "bg-[var(--color-brand-gold)]/20" : "bg-[var(--color-brand-primary)]/8"
                      }`}>
                        <layer.icon size={18} className={layer.featured ? "text-[var(--color-brand-gold)]" : "text-[var(--color-brand-primary)]"} />
                      </div>
                    </div>
                    <h3 className="text-base font-bold mb-2 transition-colors duration-300 group-hover:text-[var(--color-brand-primary)]">
                      {layer.title}
                    </h3>
                    <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed mb-4">
                      {layer.desc}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {layer.tags.map((tag) => (
                        <span key={tag} className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-[var(--color-bg-surface-2)] border border-[var(--color-border-subtle)] text-[var(--color-text-muted)]">
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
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
                  <span className="text-base font-semibold uppercase tracking-[0.1em] text-[var(--color-brand-gold)]">Wynik</span>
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
                    <p className="font-bold text-[var(--color-text-primary)]">Do 15 minut</p>
                    <p className="text-sm text-[var(--color-text-secondary)]">od zaksięgowania płatności</p>
                  </div>
                </div>

                <Link
                  href="/zgloszenie"
                  className="block w-full py-4 rounded-[var(--radius-button)] bg-[var(--color-brand-primary)] text-white font-bold text-center hover:bg-[var(--color-brand-primary-hover)] transition-colors"
                >
                  Wyślij zgłoszenie →
                </Link>
                <p className="text-center text-xs text-[var(--color-text-muted)] mt-2">Karta, BLIK lub przelew · od 149 zł</p>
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
        <section className="py-24 bg-[var(--color-bg-page)]">
          <div className="mx-auto max-w-[var(--container-wide)] px-6">
            <div className="grid grid-cols-1 lg:grid-cols-[380px_minmax(0,1fr)] gap-12 lg:gap-20">
              <div className="lg:sticky lg:top-32 lg:self-start">
                <div className="flex items-center gap-3 mb-5">
                  <div className="w-10 h-px bg-[var(--color-brand-gold)]" />
                  <span className="text-base font-semibold uppercase tracking-[0.1em] text-[var(--color-brand-gold)]">FAQ</span>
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
        <section className="relative overflow-hidden">
          {/* Preload tla — ta strona renderuje ten sam obraz co strona glowna. */}
          <link rel="preload" href="/hero-bg.jpg" as="image" fetchPriority="high" />
          <div
            className="absolute inset-0 bg-cover bg-no-repeat"
            style={{ backgroundImage: "url('/hero-bg.jpg')", backgroundPosition: "center 60%" }}
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0c1f14]/97 via-[#0c1f14]/92 to-[#0c1f14]/80" />

          <div className="relative py-28 mx-auto max-w-[var(--container-wide)] px-6 text-center">
            <h2
              className="text-4xl md:text-5xl lg:text-6xl font-bold mb-4 text-[var(--color-text-light)] font-display"
            >
              Gotowy? Wynik czeka w{" "}
              <span className="text-[var(--color-brand-gold)]">~15 minut.</span>
            </h2>
            <p className="text-[var(--color-text-light-secondary)] mb-10 max-w-xl mx-auto text-lg">
              Opisz sprawę, wgraj dokumenty, zapłać raz. Analiza prawna, strategia i gotowe pismo procesowe trafiają na Twój email.
            </p>
            <Link
              href="/zgloszenie"
              className="inline-flex items-center gap-2 px-10 py-4 rounded-[var(--radius-button)] bg-[var(--color-brand-gold-dark)] text-white text-lg font-bold hover:bg-[var(--color-brand-gold-hover)] transition-colors shadow-lg"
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
