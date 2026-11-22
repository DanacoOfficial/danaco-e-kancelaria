// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, FileText, FileCheck } from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { breadcrumbSchema } from "@/lib/schema";
import { HASLO_CZASU_ANALIZY, POCZATEK_LICZENIA } from "@/data/czas-realizacji";
import { StampIcon, ParagraphIcon } from "@/components/icons/LegalIcons";

export const metadata: Metadata = {
  title: "Przykład analizy prawnej",
  description:
    "Pełny przykład analizy prawnej generowanej przez e-kancelaria.app — sprzeciw od nakazu zapłaty, apelacja, pismo procesowe. Bez loginu, bez maila.",
  alternates: { canonical: "https://e-kancelaria.app/przyklad-analizy" },
  openGraph: {
    images: [{ url: "https://e-kancelaria.app/og-image.png", width: 1200, height: 630 }],
    title: "Przykład analizy prawnej — e-kancelaria.app",
    description: "Pełny przykład tego, co otrzymujesz po zgłoszeniu sprawy. Bez loginu.",
    url: "https://e-kancelaria.app/przyklad-analizy",
    siteName: "e-kancelaria.app",
    locale: "pl_PL",
    type: "website",
  },
};

const breadcrumbs = breadcrumbSchema([
  { name: "Start", url: "/" },
  { name: "Przykład analizy", url: "/przyklad-analizy" },
]);

export default function PrzykladAnalizyPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbs) }}
      />
      <Navbar />
      <main id="main-content" className="bg-[var(--color-bg-page)] pt-24 pb-16">
        <div className="mx-auto max-w-[var(--container-wide)] px-6">
          {/* Header */}
          <div className="mb-10">
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-sm text-[var(--color-text-secondary)] hover:text-[var(--color-brand-primary)] transition-colors mb-6"
            >
              <ArrowLeft size={14} />
              Wróć do strony głównej
            </Link>
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-px bg-[var(--color-brand-gold)]" />
              <span className="text-sm font-semibold uppercase tracking-[0.1em] text-[var(--color-brand-gold-ink)]">
                Przykład pełnej analizy
              </span>
            </div>
            <h1 className="text-4xl md:text-5xl font-bold font-display leading-[1.1] mb-4">
              Co dokładnie <span className="text-[var(--color-brand-gold-ink)]">otrzymujesz</span>
            </h1>
            {/* Strona docelowa reklam (Demand Gen, 92% telefonów): na telefonie przycisk do kreatora stoi zaraz pod H1. */}
            <div className="flex flex-col">
            <p className="order-2 sm:order-1 mt-6 sm:mt-0 text-lg text-[var(--color-text-secondary)] max-w-3xl leading-relaxed">
              To poglądowy przykład analizy prawnej dla sprzeciwu od nakazu zapłaty. Pokazujemy
              strukturę, głębokość argumentacji, orzecznictwo oraz pismo procesowe. Strony, sygnatura
              i kwoty są fikcyjne, a treść i układ rzeczywistej analizy zależą od sprawy i pakietu.
            </p>
            <div className="order-1 sm:order-2 sm:mt-6 flex flex-wrap items-center gap-3">
              <span className="w-full text-sm text-[var(--color-text-secondary)]">{HASLO_CZASU_ANALIZY} {POCZATEK_LICZENIA}</span>
              <Link
                href="/zgloszenie"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-[var(--radius-button)] bg-[var(--color-brand-primary)] text-white font-semibold hover:bg-[var(--color-brand-primary-hover)] transition-colors"
              >
                Zgłoś swoją sprawę — od 149 zł netto
              </Link>
              <Link
                href="/cennik"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-[var(--radius-button)] border border-[var(--color-border-default)] text-[var(--color-text-primary)] font-semibold hover:bg-[var(--color-bg-surface-2)] transition-colors"
              >
                Zobacz cennik
              </Link>
            </div>
            </div>
          </div>

          {/* Document 1 — Analiza */}
          <article className="bg-[var(--color-bg-surface)] rounded-2xl shadow-2xl border border-[var(--color-border-subtle)] overflow-hidden mb-10">
            {/* Header */}
            <header className="px-10 pt-10 pb-6 border-b border-[var(--color-border-subtle)]">
              <div className="flex items-start justify-between mb-6">
                <div>
                  <div className="mb-1">
                    <span className="text-lg font-bold text-[var(--color-brand-primary)]">e-kancelaria</span>
                    <span className="text-lg font-bold text-[var(--color-brand-gold-ink)]">.app</span>
                  </div>
                  <p className="text-xs text-[var(--color-text-muted)]">Pomoc prawna online 24/7</p>
                </div>
                <div className="text-right text-sm">
                  <p className="text-xs text-[var(--color-text-muted)]">Nr analizy</p>
                  <p className="font-bold">EK-2026/04/0847</p>
                  <p className="text-xs text-[var(--color-text-muted)]">Data: 12.04.2026</p>
                </div>
              </div>
              <div className="flex items-center gap-3 mb-3">
                <div className="inline-block px-3 py-1 rounded-full text-xs font-bold uppercase tracking-widest bg-[var(--color-brand-primary)]/10 text-[var(--color-brand-primary)]">
                  Dokument 1/3 · Analiza prawna
                </div>
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-[var(--color-brand-gold)]/30 bg-[var(--color-brand-gold)]/[0.04] text-[10px] font-bold uppercase tracking-widest text-[var(--color-brand-gold-ink)]">
                  <StampIcon size={12} />
                  Przykład poglądowy · dane fikcyjne
                </div>
              </div>
              <h2 className="text-2xl md:text-3xl font-bold font-display mb-2">
                Sprzeciw od nakazu zapłaty
              </h2>
              <p className="text-[var(--color-text-secondary)]">
                Sygn. akt I Nc 387/26 · Sąd Rejonowy w Krakowie · I Wydział Cywilny
              </p>
            </header>

            {/* Parties */}
            <section className="px-10 py-6 border-b border-[var(--color-border-subtle)]">
              <div className="grid md:grid-cols-2 gap-6">
                <div>
                  <p className="text-xs font-bold uppercase tracking-widest text-[var(--color-text-muted)] mb-2">
                    Powód
                  </p>
                  <p className="font-semibold text-base mb-1">Przykładowy Wierzyciel sp. z o.o.</p>
                  <p className="text-sm text-[var(--color-text-muted)]">
                    dane fikcyjne · ul. Przykładowa 1, 50-001 Wrocław
                  </p>
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-widest text-[var(--color-text-muted)] mb-2">
                    Pozwany
                  </p>
                  <p className="font-semibold text-base mb-1">Jan Kowalski</p>
                  <p className="text-sm text-[var(--color-text-muted)]">
                    zam. Kraków · PESEL: anonimizowany
                  </p>
                </div>
              </div>
            </section>

            {/* I. Ocena sytuacji */}
            <section className="px-10 py-6 border-b border-[var(--color-border-subtle)]">
              <p className="text-xs font-bold uppercase tracking-widest text-[var(--color-text-muted)] mb-3">
                I. Ocena sytuacji
              </p>
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[var(--color-bg-brand-subtle)] border border-[var(--color-brand-primary)]/30 text-sm font-semibold text-[var(--color-brand-primary)] mb-4">
                <FileCheck size={14} />
                Masz podstawy do złożenia sprzeciwu
              </div>
              <p className="text-base leading-relaxed text-[var(--color-text-secondary)]">
                Roszczenie powoda (4 287 zł z tytułu umowy cesji wierzytelności) jest{" "}
                <strong className="text-[var(--color-text-primary)]">częściowo przedawnione</strong>
                . Dodatkowo brakuje dowodów skuteczności cesji oraz wymaganych załączników,
                których dostarczenie spoczywa na powodzie zgodnie z art. 6 KC. Rekomendujemy
                złożenie sprzeciwu w ustawowym terminie 14 dni — Twoje szanse na oddalenie
                powództwa oceniamy jako wysokie.
              </p>
            </section>

            {/* II. Ustalenia */}
            <section className="px-10 py-6 border-b border-[var(--color-border-subtle)]">
              <p className="text-xs font-bold uppercase tracking-widest text-[var(--color-text-muted)] mb-4">
                II. Ustalenia — 3 podstawy zaskarżenia
              </p>
              <div className="space-y-4">
                {[
                  {
                    tag: "Silny",
                    tagBg: "bg-[var(--color-brand-primary)]/10",
                    tagText: "text-[var(--color-brand-primary)]",
                    title: "1. Przedawnienie roszczenia (częściowe)",
                    basis: "art. 118 KC w zw. z art. 120 § 1 KC",
                    desc:
                      "Termin 3-letni dla roszczeń związanych z prowadzeniem działalności gospodarczej. Pierwotne roszczenie stało się wymagalne 12.06.2021 r., zatem uległo przedawnieniu w zakresie kwoty 2 841 zł z końcem 2024 r. (koniec terminu przypada na ostatni dzień roku kalendarzowego — art. 118 zdanie drugie KC) Powód nie wykazał żadnej czynności z art. 123 §1 KC podjętej przed upływem terminu.",
                  },
                  {
                    tag: "Średni",
                    tagBg: "bg-[var(--color-brand-gold)]/15",
                    tagText: "text-[var(--color-brand-gold-ink)]",
                    title: "2. Brak dowodu skutecznej cesji",
                    basis: "art. 509 § 1 KC · art. 512 KC",
                    desc:
                      "Powód załączył umowę cesji, lecz brak zawiadomienia dłużnika oraz wyciągu z księgi funduszu sekurytyzacyjnego. Zarzut braku legitymacji czynnej — ciężar dowodu nabycia wierzytelności spoczywa na powodzie.",
                  },
                  {
                    tag: "Formalny",
                    tagBg: "bg-red-100",
                    tagText: "text-red-700",
                    title: "3. Brak wykazania wysokości roszczenia i odsetek",
                    basis: "art. 6 KC · art. 481 § 1 KC",
                    desc:
                      "Powód nie przedstawił wyliczenia należności głównej i odsetek za opóźnienie ani harmonogramu spłat pożyczki. Ciężar wykazania wysokości roszczenia spoczywa na powodzie.",
                  },
                ].map((f) => (
                  <div
                    key={f.title}
                    className="p-4 rounded-xl border border-[var(--color-border-subtle)]"
                  >
                    <div className="flex items-center gap-3 mb-2">
                      <span
                        className={`px-2 py-0.5 rounded text-xs font-bold ${f.tagBg} ${f.tagText}`}
                      >
                        {f.tag}
                      </span>
                      <h3 className="font-bold text-base">{f.title}</h3>
                    </div>
                    <p className="text-xs font-semibold text-[var(--color-brand-gold-ink)] mb-1">
                      Podstawa prawna: {f.basis}
                    </p>
                    <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">
                      {f.desc}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            {/* Orzecznictwo */}
            <section className="px-10 py-6 border-b border-[var(--color-border-subtle)]">
              <p className="text-xs font-bold uppercase tracking-widest text-[var(--color-text-muted)] mb-3">
                Powołane orzecznictwo
              </p>
              <ul className="space-y-2 text-sm text-[var(--color-text-secondary)]">
                <li>
                  W analizie rzeczywistej: sąd, data i sygnatura każdego orzeczenia z bazy Danaco LEX
                  wraz z tezą i wskazaniem, jak orzeczenie wiąże się z Twoją sprawą.
                </li>
                <li>
                  Przykład nie powołuje konkretnych orzeczeń, ponieważ dane sprawy są fikcyjne.
                </li>
              </ul>
            </section>

            {/* III. Zalecane działanie */}
            <section className="px-10 py-6">
              <div className="p-5 rounded-xl bg-[var(--color-brand-gold)]/10 border border-[var(--color-brand-gold)]/30">
                <p className="text-xs font-bold uppercase tracking-widest text-[var(--color-brand-gold-ink)] mb-2">
                  III. Zalecane działanie
                </p>
                <p className="text-base font-semibold mb-2">
                  Złóż sprzeciw od nakazu zapłaty w terminie <strong>14 dni</strong> od doręczenia
                  (termin: 26.04.2026 r.)
                </p>
                <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">
                  Gotowe pismo procesowe wraz z pełnym uzasadnieniem prawnym znajdziesz na
                  następnej stronie. Wydrukuj, podpisz, złóż w biurze podawczym Sądu Rejonowego
                  w Krakowie albo wyślij listem poleconym. Przekroczenie terminu oznacza
                  prawomocność nakazu zapłaty i otwiera drogę do egzekucji komorniczej.
                </p>
              </div>
            </section>

            {/* Download buttons */}
            <footer className="px-10 py-6 bg-[var(--color-bg-surface-2)] border-t border-[var(--color-border-subtle)] flex flex-wrap items-center gap-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
                Zawiera:
              </span>
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] text-sm">
                <FileText size={14} className="text-[var(--color-text-muted)]" />
                Analiza_I-Nc-387-26.pdf
                <span className="text-xs text-[var(--color-text-muted)]">3 str.</span>
              </div>
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] text-sm">
                <FileText size={14} className="text-[var(--color-text-muted)]" />
                Sprzeciw_I-Nc-387-26.pdf
                <span className="text-xs text-[var(--color-text-muted)]">4 str.</span>
              </div>
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] text-sm">
                <FileText size={14} className="text-[var(--color-text-muted)]" />
                Sprzeciw_I-Nc-387-26.pdf
                <span className="text-xs text-[var(--color-text-muted)]">edytowalny</span>
              </div>
            </footer>
          </article>

          {/* Document 2 — Pismo procesowe */}
          <article className="bg-[var(--color-bg-surface)] rounded-2xl shadow-2xl border border-[var(--color-border-subtle)] overflow-hidden mb-10">
            <header className="px-10 pt-8 pb-4 border-b border-[var(--color-border-subtle)]">
              <div className="inline-block px-3 py-1 rounded-full text-xs font-bold uppercase tracking-widest bg-[var(--color-brand-primary)]/10 text-[var(--color-brand-primary)] mb-2">
                Dokument 2/3 · Gotowe pismo procesowe
              </div>
              <h2 className="text-xl md:text-2xl font-bold font-display">
                Sprzeciw od nakazu zapłaty (treść pisma)
              </h2>
            </header>

            <div className="px-10 py-8 max-w-[720px] mx-auto">
              <div className="text-center mb-6 text-sm">
                <p className="mb-3 text-[var(--color-text-muted)]">Wrocław, dnia 26 kwietnia 2026 r.</p>
                <p className="font-bold">Sąd Rejonowy w Krakowie</p>
                <p className="text-[var(--color-text-secondary)]">I Wydział Cywilny</p>
                <p className="text-[var(--color-text-secondary)]">ul. Przy Rondzie 7, 31-547 Kraków</p>
              </div>

              <div className="mb-6 text-sm space-y-1">
                <p><strong>Sygn. akt:</strong> I Nc 387/26</p>
                <p><strong>Pozwany:</strong> Jan Kowalski, zam. Kraków</p>
                <p><strong>Powód:</strong> Przykładowy Wierzyciel sp. z o.o. (dane fikcyjne)</p>
              </div>

              <h3 className="text-lg font-bold text-center uppercase tracking-widest mb-6">
                Sprzeciw od nakazu zapłaty
              </h3>

              <div className="text-sm leading-relaxed space-y-4 text-[var(--color-text-secondary)]">
                <p>
                  Działając w imieniu własnym, na podstawie art. 505 § 1 KPC, wnoszę sprzeciw od
                  nakazu zapłaty wydanego w dniu 9 kwietnia 2026 r. przez Sąd Rejonowy w Krakowie
                  w sprawie o sygnaturze akt I Nc 387/26 i wnoszę o:
                </p>
                <div className="pl-6 font-medium text-[var(--color-text-primary)]">
                  <p>1. oddalenie powództwa w całości,</p>
                  <p>2. zasądzenie od powoda na rzecz pozwanego kosztów procesu według norm przepisanych.</p>
                </div>

                <p className="font-bold text-[var(--color-text-primary)] mt-6 uppercase text-xs tracking-widest">
                  Uzasadnienie
                </p>

                <p>
                  <strong className="text-[var(--color-text-primary)]">I. Zarzut przedawnienia roszczenia (art. 118 KC w zw. z art. 120 § 1 KC)</strong>
                </p>
                <p>
                  Roszczenie powoda wynika z umowy pożyczki z dnia 12 marca 2021 r. zawartej przez
                  pozwanego z pierwotnym wierzycielem. Termin przedawnienia dla roszczeń związanych
                  z prowadzeniem działalności gospodarczej wynosi 3 lata (art. 118 KC). Roszczenie
                  stało się wymagalne w dniu 12 czerwca 2021 r., a zatem uległo przedawnieniu w
                  zakresie kwoty 2 841 zł z końcem 2024 r. (art. 118 zdanie drugie KC). Nie doszło do skutecznego
                  przerwania biegu przedawnienia — powód nie wykazał żadnej czynności z art. 123
                  § 1 KC podjętej przed upływem terminu.
                </p>
                <p className="italic text-[var(--color-text-muted)] pl-4 border-l-2 border-[var(--color-brand-gold)]/40">
                  [W analizie rzeczywistej w tym miejscu: powołanie orzecznictwa z sygnaturą i tezą z bazy Danaco LEX.]
                </p>

                <p>
                  <strong className="text-[var(--color-text-primary)]">II. Zarzut braku legitymacji czynnej powoda (art. 509 § 1 KC)</strong>
                </p>
                <p>
                  Powód załączył umowę cesji wierzytelności, lecz nie przedstawił dowodu
                  zawiadomienia dłużnika o przelewie (art. 512 KC) ani wyciągu z księgi funduszu
                  sekurytyzacyjnego potwierdzającego nabycie wierzytelności. Brak tych dokumentów
                  uniemożliwia weryfikację, czy powód skutecznie nabył dochodzoną wierzytelność.
                  Pozwany kwestionuje legitymację czynną powoda w całości. Ciężar dowodu spoczywa
                  na powodzie zgodnie z art. 6 KC.
                </p>

                <p>
                  <strong className="text-[var(--color-text-primary)]">III. Brak wykazania wysokości roszczenia i odsetek (art. 6 KC, art. 481 § 1 KC)</strong>
                </p>
                <p>
                  Powód nie przedstawił wyliczenia należności głównej i odsetek za opóźnienie ani
                  harmonogramu spłat pożyczki. Pozwany kwestionuje wysokość dochodzonego roszczenia.
                  Ciężar wykazania wysokości roszczenia spoczywa na powodzie zgodnie z art. 6 KC.
                </p>

                <p>
                  Mając powyższe na uwadze, wnoszę jak na wstępie. Sprzeciw jest złożony w
                  ustawowym terminie 14 dni od doręczenia nakazu zapłaty (doręczenie: 12.04.2026 r.,
                  termin: 26.04.2026 r.).
                </p>
              </div>

              <div className="mt-8 pt-6 border-t border-[var(--color-border-subtle)] text-sm">
                <p className="font-semibold text-[var(--color-text-primary)] mb-2">Załączniki:</p>
                <ol className="list-decimal ml-5 space-y-1 text-[var(--color-text-secondary)]">
                  <li>Odpis sprzeciwu dla strony przeciwnej</li>
                  <li>Kopia nakazu zapłaty z dnia 9.04.2026 r.</li>
                  <li>Potwierdzenie doręczenia nakazu zapłaty</li>
                  <li>Wydruk z bazy CEIDG dot. pierwotnego wierzyciela</li>
                </ol>
              </div>

              <div className="mt-10 text-right">
                <p className="text-[var(--color-text-muted)] mb-4">____________________________</p>
                <p className="text-sm font-medium">Jan Kowalski — podpis pozwanego</p>
              </div>
            </div>
          </article>

          {/* Bottom CTA */}
          <div className="relative p-10 md:p-14 rounded-2xl text-[var(--color-text-light)] text-center overflow-hidden" style={{ background: "var(--color-bg-hero)" }}>
            <h2
              className="text-3xl md:text-4xl font-bold font-display mb-4"
              style={{ color: "var(--color-text-light)" }}
            >
              To tylko jeden przykład. Twoja sprawa będzie mieć swój.
            </h2>
            <p className="text-lg mb-8 max-w-2xl mx-auto" style={{ color: "var(--color-text-light-secondary)" }}>
              Każda analiza jest unikalna — dopasowana do Twoich dokumentów, Twojej sytuacji
              i Twoich pytań. Zgłoś sprawę, a otrzymasz taki pakiet do 15 minut od płatności.
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <Link
                href="/zgloszenie"
                className="inline-flex items-center gap-2 px-7 py-3.5 rounded-[var(--radius-button)] bg-[var(--color-brand-gold-dark)] text-white font-bold hover:opacity-90 transition-opacity"
              >
                Zgłoś swoją sprawę — od 149 zł netto
              </Link>
              <Link
                href="/cennik"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-[var(--radius-button)] border border-white/30 text-white font-semibold hover:bg-white/10 transition-colors"
              >
                Zobacz cennik
              </Link>
            </div>
            <p className="mt-6 text-xs" style={{ color: "var(--color-text-light-muted)" }}>
              Bez rejestracji · Bez abonamentu · Połączenie szyfrowane TLS 1.3
            </p>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
