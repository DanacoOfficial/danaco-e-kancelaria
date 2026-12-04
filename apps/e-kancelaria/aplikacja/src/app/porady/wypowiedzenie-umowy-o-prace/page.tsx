// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { NAJTANSZY_PAKIET } from "@/data/plans";
import { tytulZMarka } from "../tytul-z-marka";
import type { Metadata } from "next";
import { dataStrony } from "@/lib/daty-zmian";
import Link from "next/link";
import {
  Clock,
  Tag,
  Calendar,
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  Gavel,
  Scale,
  FileText,
  ChevronRight,
} from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import PrzepisyPoradnika from "@/components/seo/PrzepisyPoradnika";
import PismoWPoradniku from "@/components/wzory/PismoWPoradniku";
import ZastrzezeniePrawne from "@/components/ZastrzezeniePrawne";
import { breadcrumbSchema, ORGANIZACJA_ID } from "@/lib/schema";
import PomocPrawnaWMiescie from "@/components/seo/PomocPrawnaWMiescie";
import AnimacjaMarki from "@/components/media/AnimacjaMarki";
import FilmPoradnika from "@/components/media/FilmPoradnika";
import { animacje, filmyPoradnikow } from "@/data/media";
import { MINUT_ANALIZY } from "@/data/czas-realizacji";

/* ─── METADATA ──────────────────────────────────────────────────────────── */

export const metadata: Metadata = {
  title: { absolute: tytulZMarka("Odwołanie od wypowiedzenia umowy o pracę — prawa pracownika") },
  description:
    "Wypowiedzenie z pracy? Masz 21 dni na odwołanie do sądu pracy. Sprawdź prawa pracownika i dowiedz się, kiedy zwolnienie jest niezgodne z prawem.",
  keywords: [
    "wypowiedzenie umowy o pracę",
    "odwołanie od wypowiedzenia",
    "odwołanie do sądu pracy",
    "21 dni na odwołanie",
    "prawa pracownika",
    "odszkodowanie za zwolnienie",
    "niezgodne z prawem wypowiedzenie",
    "przywrócenie do pracy",
  ],
  alternates: {
    canonical: "https://e-kancelaria.app/porady/wypowiedzenie-umowy-o-prace",
  },
  openGraph: {
    title: "Wypowiedzenie umowy o pracę",
    description:
      "Odwołanie od wypowiedzenia wnosi się w terminie 21 dni. Sposoby ochrony praw pracownika i dochodzenie odszkodowania.",
    url: "https://e-kancelaria.app/porady/wypowiedzenie-umowy-o-prace",
    siteName: "e-kancelaria.app — Kancelaria pomocy prawnej online",
    locale: "pl_PL",
    type: "article",
    images: [
      {
        url: "https://e-kancelaria.app/og-image.png",
        width: 1200,
        height: 630,
        alt: "Wypowiedzenie umowy o pracę — Twoje prawa",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Wypowiedzenie umowy o pracę — Twoje prawa",
    description: "21 dni na odwołanie. Sprawdź swoje prawa i uzyskaj odszkodowanie.",
    images: ["https://e-kancelaria.app/og-image.png"],
  },
};

/* ─── JSON-LD SCHEMA ────────────────────────────────────────────────────── */

const articleSchema = {
  "@context": "https://schema.org",
  "@type": "Article",
  headline: "Wypowiedzenie umowy o pracę — Twoje prawa",
  description:
    "Wypowiedzenie umowy o pracę? Odwołanie do sądu pracy wnosi się w terminie 21 dni. Przesłanki niezgodności wypowiedzenia z prawem i uprawnienia pracownika.",
  datePublished: "2026-04-16T00:00:00+02:00",
  dateModified: dataStrony("/porady/wypowiedzenie-umowy-o-prace"),
  author: {
    "@type": "Organization",
    name: "Zespół e-kancelaria.app",
    url: "https://e-kancelaria.app",
  },
  publisher: { "@id": ORGANIZACJA_ID },
  mainEntityOfPage: {
    "@type": "WebPage",
    "@id": "https://e-kancelaria.app/porady/wypowiedzenie-umowy-o-prace",
  },
  image: "https://e-kancelaria.app/og-image.png",
  keywords:
    "wypowiedzenie umowy o pracę, odwołanie do sądu pracy, 21 dni, prawa pracownika, odszkodowanie",
  articleSection: "Prawo pracy",
  inLanguage: "pl",
};

const breadcrumbs = breadcrumbSchema([
  { name: "Start", url: "/" },
  { name: "Porady prawne", url: "/porady" },
  { name: "Wypowiedzenie umowy o pracę", url: "/porady/wypowiedzenie-umowy-o-prace" },
]);

const faqSchema = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: [
    {
      "@type": "Question",
      name: "Ile mam czasu na odwołanie od wypowiedzenia?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "21 dni od dnia doręczenia pisma wypowiadającego umowę (art. 264 § 1 KP). Jeżeli pracownik bez swojej winy uchybił terminowi, może w ciągu 7 dni od ustania przyczyny uchybienia złożyć wniosek o przywrócenie terminu (art. 265 KP).",
      },
    },
    {
      "@type": "Question",
      name: "Czy mogę dostać odszkodowanie za bezprawne zwolnienie?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Tak, jeżeli wypowiedzenie jest nieuzasadnione lub narusza przepisy o wypowiadaniu umów o pracę. Sąd pracy, stosownie do żądania pracownika, orzeka o bezskuteczności wypowiedzenia, a jeżeli umowa uległa już rozwiązaniu — o przywróceniu do pracy na poprzednich warunkach albo o odszkodowaniu (art. 45 § 1 KP). Odszkodowanie przysługuje w wysokości wynagrodzenia za okres od 2 tygodni do 3 miesięcy, nie niższej jednak od wynagrodzenia za okres wypowiedzenia (art. 47¹ KP).",
      },
    },
    {
      "@type": "Question",
      name: "Czy pracodawca musi uzasadnić wypowiedzenie?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Tak. Pracodawca musi wskazać przyczynę uzasadniającą wypowiedzenie umowy o pracę zarówno na czas nieokreślony, jak i na czas określony (art. 30 § 4 KP).",
      },
    },
  ],
};

/* ─── RELATED ARTICLES ──────────────────────────────────────────────────── */

const relatedArticles = [
  {
    slug: "sprzeciw-od-nakazu-zaplaty",
    title: "Jak napisać sprzeciw od nakazu zapłaty",
    category: "Nakaz zapłaty",
    readTime: "8 min",
    Icon: Gavel,
  },
  {
    slug: "windykacja-jak-sie-bronic",
    title: "Windykacja — jak się bronić skutecznie",
    category: "Prawo cywilne",
    readTime: "6 min",
    Icon: Scale,
  },
  {
    slug: "analiza-umowy-online",
    title: "Analiza umowy online — na co uważać",
    category: "Umowy",
    readTime: "5 min",
    Icon: FileText,
  },
];

/* ─── TOC DATA ──────────────────────────────────────────────────────────── */

const tocItems = [
  { id: "rodzaje-wypowiedzenia", label: "Rodzaje wypowiedzenia" },
  { id: "21-dni", label: "21 dni na odwołanie" },
  { id: "kiedy-niezgodne", label: "Kiedy wypowiedzenie jest niezgodne z prawem" },
  { id: "krok-po-kroku", label: "Jak odwołać się do sądu pracy" },
  { id: "najczestsze-bledy", label: "Najczęstsze błędy pracowników" },
  { id: "jak-pomozemy", label: "Jak e-kancelaria.app może pomóc?" },
  { id: "pismo-krok-po-kroku", label: "Jak przygotować pismo krok po kroku" },
  { id: "wzor", label: "Przykładowy wzór pisma" },
];

/* ─── PAGE ──────────────────────────────────────────────────────────────── */

export default function WypowiedzenieUmowyOPracePage() {
  return (
    <>
      {/* JSON-LD */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbs) }}
      />

      <Navbar />
      <main id="main-content">

        {/* ── ARTICLE HERO ─────────────────────────────────────────────── */}
        <header
          className="relative pt-[112px] pb-14 overflow-hidden"
          style={{ background: "var(--color-bg-hero)" }}
        >
          {/* Grid texture */}
          <div
            className="absolute inset-0 opacity-[0.03] pointer-events-none"
            style={{
              backgroundImage:
                "repeating-linear-gradient(0deg, transparent, transparent 47px, rgba(255,255,255,0.5) 47px, rgba(255,255,255,0.5) 48px), repeating-linear-gradient(90deg, transparent, transparent 47px, rgba(255,255,255,0.5) 47px, rgba(255,255,255,0.5) 48px)",
            }}
          />
          {/* Gold glow */}
          <div
            className="absolute -top-32 left-1/3 w-[600px] h-[400px] rounded-full pointer-events-none"
            style={{
              background:
                "radial-gradient(ellipse at center, rgba(174,138,56,0.07) 0%, transparent 70%)",
            }}
          />

          <div className="relative mx-auto max-w-[var(--container-wide)] px-6">
            {/* Breadcrumb */}
            <nav className="flex items-center gap-2 mb-8 text-sm" aria-label="Nawigacja okruszkowa">
              <Link
                href="/"
                className="transition-colors"
                style={{ color: "var(--color-text-light-muted)" }}
              >
                Strona główna
              </Link>
              <ChevronRight size={14} style={{ color: "var(--color-text-light-muted)" }} />
              <Link
                href="/porady"
                className="transition-colors"
                style={{ color: "var(--color-text-light-muted)" }}
              >
                Porady prawne
              </Link>
              <ChevronRight size={14} style={{ color: "var(--color-text-light-muted)" }} />
              <span style={{ color: "var(--color-text-light-secondary)" }}>
                Wypowiedzenie umowy o pracę
              </span>
            </nav>

            <div className="max-w-3xl">
              {/* Meta row */}
              <div className="flex flex-wrap items-center gap-4 mb-6">
                <span
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold"
                  style={{
                    background: "rgba(174,138,56,0.12)",
                    color: "var(--color-brand-gold)",
                  }}
                >
                  <Tag size={12} />
                  Prawo pracy
                </span>
                <span
                  className="flex items-center gap-1.5 text-sm"
                  style={{ color: "var(--color-text-light-muted)" }}
                >
                  <Clock size={14} />
                  7 min czytania
                </span>
                <span
                  className="flex items-center gap-1.5 text-sm"
                  style={{ color: "var(--color-text-light-muted)" }}
                >
                  <Calendar size={14} />
                  Kwiecień 2026
                </span>
              </div>

              {/* H1 */}
              <h1
                className="text-4xl md:text-5xl lg:text-6xl font-bold font-display leading-[1.1] mb-6"
                style={{
                  fontFamily: "var(--font-display)",
                  color: "var(--color-text-light)",
                }}
              >
                Wypowiedzenie umowy o pracę — Twoje prawa
              </h1>

              <p
                className="text-lg leading-relaxed"
                style={{ color: "var(--color-text-light-secondary)" }}
              >
                Wypowiedzenie z pracy? Masz{" "}
                <strong style={{ color: "var(--color-brand-gold)" }}>
                  21 dni na odwołanie
                </strong>{" "}
                do sądu pracy. Ten artykuł wyjaśni Ci rodzaje wypowiedzeń,
                Twoje prawa i krok po kroku — jak odwołać się skutecznie
                i uzyskać odszkodowanie lub przywrócenie do pracy.
              </p>
            </div>
          </div>
        </header>

        {/* ── ARTICLE BODY + SIDEBAR ───────────────────────────────────── */}
        <div
          className="py-16"
          style={{ background: "var(--color-bg-page)" }}
        >
          <div className="mx-auto max-w-[var(--container-wide)] px-6">
            <div className="flex flex-col lg:flex-row gap-12 lg:gap-16">

              {/* ── MAIN CONTENT ─────────────────────────────────────── */}
              <article className="flex-1 min-w-0 max-w-3xl">
                <FilmPoradnika film={filmyPoradnikow["wypowiedzenie-umowy-o-prace"]} className="mt-0 mb-12" />

                {/* SECTION 1 — Rodzaje wypowiedzenia */}
                <section id="rodzaje-wypowiedzenia" className="mb-12 scroll-mt-32">
                  <h2
                    className="text-3xl md:text-4xl font-bold font-display mb-5"
                    style={{
                      fontFamily: "var(--font-display)",
                      color: "var(--color-text-primary)",
                    }}
                  >
                    Rodzaje wypowiedzenia umowy o pracę
                  </h2>
                  <p
                    className="text-base leading-relaxed mb-6"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Polskie prawo pracy wyróżnia kilka sposobów rozwiązania
                    stosunku pracy. Każdy z nich rządzi się innymi zasadami,
                    terminami i konsekwencjami dla pracownika. Zrozumienie
                    różnic jest kluczowe, by wiedzieć, jakie przysługują Ci
                    prawa i czy masz podstawy do odwołania.
                  </p>

                  <div className="space-y-4">
                    {[
                      {
                        title: "Wypowiedzenie z zachowaniem okresu",
                        desc: "Najczęstszy tryb. Pracodawca składa pisemne oświadczenie o rozwiązaniu umowy, a stosunek pracy trwa jeszcze przez okres wypowiedzenia, zależny od okresu zatrudnienia u danego pracodawcy: 2 tygodnie (zatrudnienie krócej niż 6 miesięcy), 1 miesiąc (co najmniej 6 miesięcy) lub 3 miesiące (co najmniej 3 lata) — art. 36 § 1 KP. W okresie co najmniej dwutygodniowego wypowiedzenia dokonanego przez pracodawcę pracownikowi przysługuje zwolnienie na poszukiwanie pracy z zachowaniem prawa do wynagrodzenia (art. 37 KP).",
                      },
                      {
                        title: "Rozwiązanie bez wypowiedzenia z winy pracownika",
                        desc: "Pracodawca może rozwiązać umowę bez wypowiedzenia z winy pracownika w trzech przypadkach (art. 52 § 1 KP): ciężkie naruszenie podstawowych obowiązków pracowniczych; popełnienie w czasie trwania umowy przestępstwa, które uniemożliwia dalsze zatrudnianie na zajmowanym stanowisku, jeżeli przestępstwo jest oczywiste lub zostało stwierdzone prawomocnym wyrokiem; zawiniona utrata uprawnień koniecznych do wykonywania pracy. Rozwiązanie nie może nastąpić po upływie 1 miesiąca od uzyskania przez pracodawcę wiadomości o okoliczności uzasadniającej rozwiązanie umowy (art. 52 § 2 KP).",
                      },
                      {
                        title: "Rozwiązanie bez wypowiedzenia bez winy pracownika",
                        desc: "Dotyczy m.in. długotrwałej niezdolności do pracy wskutek choroby (art. 53 § 1 pkt 1 KP). Pracodawca może rozwiązać umowę, gdy niezdolność trwa dłużej niż 3 miesiące (zatrudnienie krócej niż 6 miesięcy) albo dłużej niż łączny okres pobierania wynagrodzenia i zasiłku oraz świadczenia rehabilitacyjnego przez pierwsze 3 miesiące (zatrudnienie co najmniej 6 miesięcy lub niezdolność spowodowana wypadkiem przy pracy albo chorobą zawodową). Pracodawca powinien w miarę możliwości ponownie zatrudnić pracownika, który w ciągu 6 miesięcy od rozwiązania umowy zgłosi swój powrót do pracy niezwłocznie po ustaniu przyczyny (art. 53 § 5 KP).",
                      },
                      {
                        title: "Rozwiązanie za porozumieniem stron",
                        desc: "Obie strony uzgadniają warunki zakończenia stosunku pracy — datę, ewentualne odprawy, zwolnienie z obowiązku świadczenia pracy (art. 30 § 1 pkt 1 KP). Uwaga: porozumienie stron nie jest wypowiedzeniem, więc nie przysługuje od niego odwołanie z art. 264 KP. Można je kwestionować jako dotknięte wadą oświadczenia woli — pracownik może uchylić się od skutków oświadczenia złożonego pod wpływem błędu, podstępu lub bezprawnej groźby (art. 300 KP w zw. z art. 84, 86 i 87 KC).",
                      },
                      {
                        title: "Wygaśnięcie umowy o pracę",
                        desc: "Stosunek pracy kończy się bez oświadczenia stron w określonych sytuacjach: z upływem czasu, na który umowa została zawarta (art. 30 § 1 pkt 4 KP), albo wskutek wygaśnięcia — m.in. ze śmiercią pracownika (art. 63¹ KP), ze śmiercią pracodawcy (art. 63² KP, z zastrzeżeniami) lub z upływem 3 miesięcy nieobecności pracownika z powodu tymczasowego aresztowania, chyba że pracodawca rozwiązał wcześniej umowę bez wypowiedzenia z winy pracownika (art. 66 § 1 KP). Wygaśnięcie nie jest wypowiedzeniem, ale pracownik, który kwestionuje wygaśnięcie umowy, może żądać przywrócenia do pracy lub odszkodowania w ciągu 21 dni od dnia wygaśnięcia umowy (art. 264 § 2 KP).",
                      },
                    ].map((item, i) => (
                      <div
                        key={i}
                        className="flex gap-4 p-5 rounded-xl border"
                        style={{
                          background: "var(--color-bg-surface)",
                          borderColor: "var(--color-border-subtle)",
                        }}
                      >
                        <CheckCircle2
                          size={18}
                          className="shrink-0 mt-1"
                          style={{ color: "var(--color-brand-primary)" }}
                        />
                        <div>
                          <p
                            className="font-semibold text-base mb-1"
                            style={{ color: "var(--color-text-primary)" }}
                          >
                            {item.title}
                          </p>
                          <p
                            className="text-sm leading-relaxed"
                            style={{ color: "var(--color-text-secondary)" }}
                          >
                            {item.desc}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>

                {/* SECTION 2 — 21 dni na odwołanie */}
                <section id="21-dni" className="mb-12 scroll-mt-32">
                  <h2
                    className="text-3xl md:text-4xl font-bold font-display mb-5"
                    style={{
                      fontFamily: "var(--font-display)",
                      color: "var(--color-text-primary)",
                    }}
                  >
                    21 dni na odwołanie — termin, którego nie wolno przegapić
                  </h2>

                  {/* Warning box */}
                  <div
                    className="flex gap-4 p-5 rounded-xl mb-6 border"
                    style={{
                      background: "rgba(174,138,56,0.06)",
                      borderColor: "rgba(174,138,56,0.25)",
                    }}
                  >
                    <AlertTriangle
                      size={22}
                      className="shrink-0 mt-0.5"
                      style={{ color: "var(--color-brand-gold)" }}
                    />
                    <div>
                      <p
                        className="font-semibold text-sm mb-1"
                        style={{ color: "var(--color-text-primary)" }}
                      >
                        Krótki termin — art. 264 Kodeksu pracy
                      </p>
                      <p
                        className="text-sm leading-relaxed"
                        style={{ color: "var(--color-text-secondary)" }}
                      >
                        Masz <strong>21 dni</strong> od dnia doręczenia pisma
                        wypowiadającego umowę na wniesienie odwołania do sądu
                        pracy (art. 264 § 1 KP). Jeżeli uchybisz terminowi bez
                        swojej winy (np. z powodu hospitalizacji), możesz w ciągu
                        7 dni od dnia ustania przyczyny uchybienia złożyć wniosek
                        o przywrócenie terminu, w którym trzeba uprawdopodobnić
                        okoliczności uzasadniające jego przywrócenie (art. 265 KP).
                        W przeciwnym razie spóźnione odwołanie może zostać
                        nieuwzględnione.
                      </p>
                    </div>
                  </div>

                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Termin 21 dni liczy się od dnia doręczenia pisma
                    wypowiadającego umowę o pracę, przy czym samego dnia
                    doręczenia nie wlicza się do terminu (art. 165 § 1 KPC
                    w zw. z art. 111 § 2 KC). Jeśli ostatni dzień terminu
                    przypada na dzień ustawowo wolny od pracy lub na sobotę,
                    termin upływa następnego dnia, który nie jest dniem
                    wolnym od pracy ani sobotą (art. 115 KC). Oświadczenie
                    jest złożone z chwilą, gdy doszło do pracownika w taki
                    sposób, że mógł zapoznać się z jego treścią (art. 61 § 1
                    KC w zw. z art. 300 KP) — przy wręczeniu osobistym jest to
                    dzień wręczenia pisma. Przy wysyłce pocztą decyduje moment,
                    w którym pismo doszło do pracownika w taki sposób, że mógł
                    zapoznać się z jego treścią; zachowaj kopertę i
                    potwierdzenie doręczenia.
                  </p>
                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Odwołanie składasz do sądu rejonowego — wydziału pracy
                    — bez względu na wartość przedmiotu sporu (art. 461 § 1¹
                    KPC). Pozew możesz wnieść do sądu ogólnie właściwego dla
                    pozwanego pracodawcy albo do sądu, w którego obszarze
                    właściwości praca jest, była lub miała być wykonywana
                    (art. 461 § 1 KPC). Pracownik wnoszący powództwo w sprawie
                    z zakresu prawa pracy nie ma obowiązku uiszczenia kosztów
                    sądowych, z zastrzeżeniem opłaty od apelacji w sprawach,
                    w których wartość przedmiotu sporu przewyższa 50 000 zł —
                    pobiera się ją od wartości ponad tę kwotę (art. 96 ust. 1
                    pkt 4 i art. 35 ust. 1 ustawy o kosztach sądowych
                    w sprawach cywilnych).
                  </p>
                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Do odwołania trzeba dołączyć: kopię wypowiedzenia,
                    umowę o pracę, świadectwa pracy potwierdzające staż,
                    korespondencję z pracodawcą (e-maile, SMS-y),
                    dokumentację medyczną (jeśli dotyczy ochrony zdrowotnej)
                    oraz inne dowody potwierdzające bezprawność wypowiedzenia.
                  </p>
                  <p
                    className="text-base leading-relaxed"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Warto pamiętać, że złożenie odwołania nie wstrzymuje
                    biegu okresu wypowiedzenia — umowa może się rozwiązać w
                    terminie wskazanym w wypowiedzeniu. Sąd pracy orzeka
                    stosownie do żądania pracownika o bezskuteczności
                    wypowiedzenia, a jeżeli umowa uległa już rozwiązaniu —
                    o przywróceniu do pracy na poprzednich warunkach albo
                    o odszkodowaniu (art. 45 § 1 KP).
                  </p>
                </section>

                {/* SECTION 3 — Kiedy niezgodne z prawem */}
                <section id="kiedy-niezgodne" className="mb-12 scroll-mt-32">
                  <h2
                    className="text-3xl md:text-4xl font-bold font-display mb-5"
                    style={{
                      fontFamily: "var(--font-display)",
                      color: "var(--color-text-primary)",
                    }}
                  >
                    Kiedy wypowiedzenie jest niezgodne z prawem?
                  </h2>
                  <p
                    className="text-base leading-relaxed mb-6"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Nie każde wypowiedzenie jest skuteczne i zgodne z prawem.
                    Kodeks pracy przewiduje szereg wymogów formalnych i
                    materialnych, których naruszenie daje pracownikowi
                    podstawę do skutecznego odwołania. Oto najważniejsze
                    przesłanki niezgodności:
                  </p>

                  <div className="space-y-3">
                    {[
                      {
                        label: "Brak formy pisemnej",
                        desc: "Oświadczenie o wypowiedzeniu powinno nastąpić na piśmie (art. 30 § 3 KP). Ustne oświadczenie o zwolnieniu narusza przepisy o wypowiadaniu umów o pracę i może stanowić podstawę do odwołania (art. 45 § 1 KP). W oświadczeniu pracodawcy powinno być też zawarte pouczenie o prawie odwołania do sądu pracy (art. 30 § 5 KP).",
                      },
                      {
                        label: "Brak uzasadnienia wypowiedzenia",
                        desc: "W oświadczeniu o wypowiedzeniu umowy o pracę zawartej na czas określony lub nieokreślony pracodawca powinien wskazać przyczynę uzasadniającą wypowiedzenie (art. 30 § 4 KP). Jeżeli wypowiedzenie jest nieuzasadnione lub narusza przepisy o wypowiadaniu umów, sąd pracy — stosownie do żądania pracownika — orzeka o jego bezskuteczności, przywróceniu do pracy albo odszkodowaniu (art. 45 § 1 KP). Przyczyna powinna być wskazana na tyle jasno, aby pracownik mógł się do niej odnieść — ogólnikowe sformułowania typu „utrata zaufania” bez opisu okoliczności mogą nie spełniać tego wymogu.",
                      },
                      {
                        label: "Ochrona w okresie ciąży i urlopu macierzyńskiego",
                        desc: "W okresie ciąży oraz urlopu macierzyńskiego, a także od dnia złożenia wniosku o urlop macierzyński, ojcowski lub rodzicielski do dnia zakończenia tego urlopu pracodawca nie może prowadzić przygotowań do wypowiedzenia ani wypowiedzieć lub rozwiązać stosunku pracy, chyba że zachodzą przyczyny uzasadniające rozwiązanie umowy bez wypowiedzenia z winy pracownicy lub pracownika i reprezentująca ich zakładowa organizacja związkowa wyraziła zgodę (art. 177 § 1 KP). Wypowiedzenie umowy w tym okresie może nastąpić tylko w razie ogłoszenia upadłości lub likwidacji pracodawcy (art. 177 § 4 KP).",
                      },
                      {
                        label: "Ochrona w trakcie zwolnienia lekarskiego (L4)",
                        desc: "Pracodawca nie może wypowiedzieć umowy o pracę w czasie urlopu pracownika, a także w czasie innej usprawiedliwionej nieobecności w pracy (w tym niezdolności do pracy z powodu choroby), jeżeli nie upłynął jeszcze okres uprawniający do rozwiązania umowy bez wypowiedzenia (art. 41 KP); okresy te dla choroby określa art. 53 § 1 pkt 1 KP.",
                      },
                      {
                        label: "Ochrona w czasie urlopu wypoczynkowego",
                        desc: "Pracownik przebywający na urlopie wypoczynkowym jest chroniony przed wypowiedzeniem (art. 41 KP). Ochrona obejmuje również inne usprawiedliwione nieobecności w pracy.",
                      },
                      {
                        label: "Ochrona przedemerytalna (4 lata przed emeryturą)",
                        desc: "Pracodawca nie może wypowiedzieć umowy pracownikowi, któremu brakuje nie więcej niż 4 lata do osiągnięcia wieku emerytalnego, jeżeli okres zatrudnienia umożliwia uzyskanie prawa do emerytury z osiągnięciem tego wieku (art. 39 KP).",
                      },
                      {
                        label: "Ochrona działaczy związkowych",
                        desc: "Pracodawca nie może bez zgody zarządu zakładowej organizacji związkowej wypowiedzieć ani rozwiązać stosunku prawnego ze wskazanym uchwałą zarządu jego członkiem lub z inną osobą wykonującą pracę zarobkową, będącą członkiem tej organizacji i upoważnioną do reprezentowania jej wobec pracodawcy (art. 32 ust. 1 pkt 1 ustawy o związkach zawodowych), z wyjątkiem ogłoszenia upadłości lub likwidacji pracodawcy oraz przypadków dopuszczonych przepisami odrębnymi.",
                      },
                      {
                        label: "Umowa na czas określony również wymaga uzasadnienia",
                        desc: "Obowiązek wskazania przyczyny uzasadniającej wypowiedzenie dotyczy zarówno umowy o pracę zawartej na czas nieokreślony, jak i na czas określony (art. 30 § 4 KP). Wypowiedzenie nieuzasadnione lub naruszające przepisy o wypowiadaniu umów może być podstawą roszczeń z art. 45 § 1 KP.",
                      },
                    ].map((item, i) => (
                      <div
                        key={i}
                        className="flex gap-3 p-4 rounded-xl border"
                        style={{
                          background: "var(--color-bg-surface)",
                          borderColor: "var(--color-border-subtle)",
                        }}
                      >
                        <CheckCircle2
                          size={18}
                          className="shrink-0 mt-0.5"
                          style={{ color: "var(--color-brand-primary)" }}
                        />
                        <div>
                          <span
                            className="font-semibold text-sm"
                            style={{ color: "var(--color-text-primary)" }}
                          >
                            {item.label}
                          </span>
                          <p
                            className="text-sm mt-1 leading-relaxed"
                            style={{ color: "var(--color-text-secondary)" }}
                          >
                            {item.desc}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>

                {/* SECTION 4 — Krok po kroku */}
                <section id="krok-po-kroku" className="mb-12 scroll-mt-32">
                  <h2
                    className="text-3xl md:text-4xl font-bold font-display mb-6"
                    style={{
                      fontFamily: "var(--font-display)",
                      color: "var(--color-text-primary)",
                    }}
                  >
                    Jak odwołać się do sądu pracy — krok po kroku
                  </h2>

                  <div className="space-y-5">
                    {[
                      {
                        num: "01",
                        title: "Ustal datę doręczenia wypowiedzenia",
                        desc: "Sprawdź, kiedy dokładnie doręczono Ci wypowiedzenie — podpis na kopii, data odbioru listu poleconego, data wręczenia w obecności świadków. Od tego dnia liczysz 21 dni kalendarzowych. Wpisz datę graniczną w kalendarzu i ustaw przypomnienie na 3 dni przed terminem.",
                      },
                      {
                        num: "02",
                        title: "Zbierz dokumenty i dowody",
                        desc: "Zgromadź: wypowiedzenie, umowę o pracę, aneksy, regulamin pracy, korespondencję e-mailową z przełożonymi, oceny okresowe, zaświadczenia lekarskie, potwierdzenia urlopów. Każdy dokument podważający przyczynę wypowiedzenia lub potwierdzający Twoje prawo do ochrony jest kluczowy.",
                      },
                      {
                        num: "03",
                        title: "Przeanalizuj przyczyny wypowiedzenia",
                        desc: "Oceń, czy wskazana przez pracodawcę przyczyna jest: konkretna (nie ogólnikowa), rzeczywista (nie pozorna), prawdziwa (zgodna z faktami) i aktualna (nie sprzed wielu miesięcy). Jeśli choćby jeden z tych warunków nie jest spełniony — może to stanowić podstawę odwołania.",
                      },
                      {
                        num: "04",
                        title: "Sporządź pozew — odwołanie od wypowiedzenia",
                        desc: "Pozew powinien zawierać: oznaczenie sądu (sąd rejonowy — wydział pracy), dane pracownika i pracodawcy, żądanie (przywrócenie do pracy lub odszkodowanie), uzasadnienie z opisem naruszeń, listę dowodów i załączników. Sąd pracy orzeka stosownie do żądania pracownika: o bezskuteczności wypowiedzenia, a jeżeli umowa uległa już rozwiązaniu — o przywróceniu do pracy na poprzednich warunkach albo o odszkodowaniu (art. 45 § 1 KP); może nie uwzględnić żądania przywrócenia do pracy, jeżeli jest ono niemożliwe lub niecelowe — wtedy orzeka o odszkodowaniu (art. 45 § 2 KP).",
                      },
                      {
                        num: "05",
                        title: "Złóż pozew w sądzie pracy",
                        desc: "Pozew składasz w biurze podawczym sądu rejonowego albo oddajesz w placówce operatora świadczącego pocztowe usługi powszechne — oddanie pisma procesowego w takiej placówce jest równoznaczne z wniesieniem go do sądu (art. 165 § 2 KPC); zachowaj potwierdzenie nadania. Sprawę prowadzi wydział pracy sądu ogólnie właściwego dla pracodawcy albo sądu miejsca wykonywania pracy (art. 461 § 1 KPC). Pracownik wnoszący powództwo nie ma obowiązku uiszczenia kosztów sądowych, z zastrzeżeniem opłaty od apelacji od wartości sporu ponad 50 000 zł (art. 96 ust. 1 pkt 4 i art. 35 ust. 1 ustawy o kosztach sądowych w sprawach cywilnych).",
                      },
                    ].map((step) => (
                      <div
                        key={step.num}
                        className="flex gap-5 p-5 rounded-xl border"
                        style={{
                          background: "var(--color-bg-surface)",
                          borderColor: "var(--color-border-subtle)",
                        }}
                      >
                        <div
                          className="w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold shrink-0"
                          style={{
                            background: "var(--color-brand-50)",
                            color: "var(--color-brand-primary)",
                          }}
                        >
                          {step.num}
                        </div>
                        <div>
                          <p
                            className="font-semibold text-base mb-1"
                            style={{ color: "var(--color-text-primary)" }}
                          >
                            {step.title}
                          </p>
                          <p
                            className="text-sm leading-relaxed"
                            style={{ color: "var(--color-text-secondary)" }}
                          >
                            {step.desc}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>

                {/* SECTION 5 — Najczęstsze błędy */}
                <section id="najczestsze-bledy" className="mb-12 scroll-mt-32">
                  <h2
                    className="text-3xl md:text-4xl font-bold font-display mb-5"
                    style={{
                      fontFamily: "var(--font-display)",
                      color: "var(--color-text-primary)",
                    }}
                  >
                    Najczęstsze błędy pracowników
                  </h2>

                  <div className="space-y-4">
                    {[
                      {
                        title: "Przekroczenie 21-dniowego terminu na odwołanie",
                        desc: "To najpoważniejszy i niestety najczęstszy błąd. Wielu pracowników odkłada decyzję o odwołaniu, konsultuje się z rodziną, szuka prawnika — i termin mija. Spóźnione odwołanie może zostać nieuwzględnione, chyba że sąd pracy przywróci termin na wniosek pracownika złożony w ciągu 7 dni od ustania przyczyny uchybienia — we wniosku trzeba uprawdopodobnić brak winy w opóźnieniu (art. 265 KP).",
                      },
                      {
                        title: "Podpisanie porozumienia stron pod presją",
                        desc: "Pracodawcy często proponują \"polubowne\" rozstanie — porozumienie stron zamiast wypowiedzenia. Jeśli podpiszesz porozumienie pod presją lub bez czasu na zastanowienie, nie przysługuje Ci odwołanie od wypowiedzenia, bo porozumienie nie jest wypowiedzeniem. Zakwestionowanie porozumienia w sądzie wymaga wykazania wady oświadczenia woli (np. błędu, podstępu lub bezprawnej groźby — art. 300 KP w zw. z art. 84, 86 i 87 KC) i jest znacznie trudniejsze niż odwołanie od wypowiedzenia.",
                      },
                      {
                        title: "Brak dokumentacji i dowodów",
                        desc: "Pracownicy często nie zabezpieczają dowodów: nie kopiują e-maili, nie zapisują rozmów, nie gromadzą ocen okresowych. Po odejściu z firmy dostęp do systemów zostaje zablokowany. Zbieraj dokumenty od pierwszego sygnału problemów — nawet jeśli nie planujesz jeszcze odwołania.",
                      },
                      {
                        title: "Nieznajomość przysługujących praw",
                        desc: "Wielu pracowników nie wie, że przysługuje im ochrona przedemerytalna (art. 39 KP), że pracodawca nie może wypowiedzieć umowy w czasie usprawiedliwionej nieobecności, np. choroby, dopóki nie upłynie okres ochronny (art. 41 KP), ani że wypowiedzenie umowy na czas określony również wymaga wskazania przyczyny (art. 30 § 4 KP). Nieznajomość praw prowadzi do bierności — a bierność do utraty roszczeń.",
                      },
                    ].map((item, i) => (
                      <div
                        key={i}
                        className="flex gap-4 p-5 rounded-xl border"
                        style={{
                          background: "rgba(196,57,42,0.03)",
                          borderColor: "rgba(196,57,42,0.15)",
                        }}
                      >
                        <AlertTriangle
                          size={18}
                          className="shrink-0 mt-0.5"
                          style={{ color: "var(--color-error)" }}
                        />
                        <div>
                          <p
                            className="font-semibold text-sm mb-1"
                            style={{ color: "var(--color-text-primary)" }}
                          >
                            {item.title}
                          </p>
                          <p
                            className="text-sm leading-relaxed"
                            style={{ color: "var(--color-text-secondary)" }}
                          >
                            {item.desc}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>

                {/* SECTION 6 — Jak pomagamy */}
                <section
                  id="jak-pomozemy"
                  className="scroll-mt-32 rounded-2xl p-8 border-2"
                  style={{
                    background: "var(--color-bg-surface)",
                    borderColor: "var(--color-brand-gold)",
                  }}
                >
                  <div
                    className="flex items-center gap-3 mb-2"
                    style={{ color: "var(--color-brand-gold-ink)" }}
                  >
                    <div
                      className="w-6 h-px"
                      style={{ background: "var(--color-brand-gold)" }}
                    />
                    <span className="text-xs font-bold uppercase tracking-[0.12em]">
                      Platforma
                    </span>
                  </div>
                  <h2
                    className="text-2xl md:text-3xl font-bold font-display mb-4"
                    style={{
                      fontFamily: "var(--font-display)",
                      color: "var(--color-text-primary)",
                    }}
                  >
                    Jak e-kancelaria.app może pomóc?
                  </h2>
                  <p
                    className="text-base leading-relaxed mb-6"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Zamiast samodzielnie pisać odwołanie od zera — opisz
                    swoją sytuację w formularzu, wgraj wypowiedzenie i
                    dokumenty potwierdzające Twoje stanowisko. Platforma
                    przeanalizuje przyczyny wypowiedzenia, oceni przesłanki
                    ochrony pracowniczej i wygeneruje kompletne odwołanie
                    do sądu pracy — z prawidłowym oznaczeniem stron,
                    żądaniem i uzasadnieniem, gotowe do wydruku i złożenia.
                  </p>

                  <ul className="space-y-2.5 mb-7">
                    {[
                      `Odwołanie gotowe w ~${MINUT_ANALIZY} od złożenia zlecenia`,
                      "Analiza przyczyn wypowiedzenia pod kątem zasadności",
                      "Ocena przesłanek ochrony: ciąża, L4, wiek przedemerytalny",
                      "Wskazanie właściwego sądu pracy i sposobu doręczenia",
                      "Bez rejestracji — wystarczy adres email",
                    ].map((item, i) => (
                      <li key={i} className="flex items-start gap-2.5">
                        <CheckCircle2
                          size={16}
                          className="shrink-0 mt-0.5"
                          style={{ color: "var(--color-brand-primary)" }}
                        />
                        <span
                          className="text-sm"
                          style={{ color: "var(--color-text-secondary)" }}
                        >
                          {item}
                        </span>
                      </li>
                    ))}
                  </ul>

                  <Link
                    href="/zgloszenie?topic=praca&podtyp=zwolnienie"
                    className="inline-flex items-center gap-2 px-7 py-3.5 rounded-[var(--radius-button)] font-semibold text-white transition-colors shadow-md text-sm"
                    style={{ background: "var(--color-brand-primary)" }}
                  >
                    Odwołaj się online
                    <ArrowRight size={16} />
                  </Link>
                  <p
                    className="text-xs mt-3"
                    style={{ color: "var(--color-text-muted)" }}
                  >
                    Analiza prawna od {NAJTANSZY_PAKIET.price} zł netto · Płatność po zapoznaniu się z wyceną
                  </p>
                </section>

                {/* ── FAQ ──────────────────────────────────────────────── */}
                <section className="mt-14 mb-12">
                  <h2
                    className="text-2xl md:text-3xl font-bold font-display mb-6"
                    style={{
                      fontFamily: "var(--font-display)",
                      color: "var(--color-text-primary)",
                    }}
                  >
                    Najczęściej zadawane pytania
                  </h2>

                  <div className="space-y-4">
                    {[
                      {
                        q: "Ile mam czasu na odwołanie od wypowiedzenia?",
                        a: "21 dni od dnia doręczenia pisma wypowiadającego umowę (art. 264 § 1 KP). Jeżeli pracownik bez swojej winy uchybił terminowi, może w ciągu 7 dni od ustania przyczyny uchybienia złożyć wniosek o przywrócenie terminu (art. 265 KP).",
                      },
                      {
                        q: "Czy mogę dostać odszkodowanie za bezprawne zwolnienie?",
                        a: "Tak, jeżeli wypowiedzenie jest nieuzasadnione lub narusza przepisy o wypowiadaniu umów o pracę. Sąd pracy, stosownie do żądania pracownika, orzeka o bezskuteczności wypowiedzenia, a jeżeli umowa uległa już rozwiązaniu — o przywróceniu do pracy na poprzednich warunkach albo o odszkodowaniu (art. 45 § 1 KP). Odszkodowanie przysługuje w wysokości wynagrodzenia za okres od 2 tygodni do 3 miesięcy, nie niższej jednak od wynagrodzenia za okres wypowiedzenia (art. 47¹ KP).",
                      },
                      {
                        q: "Czy pracodawca musi uzasadnić wypowiedzenie?",
                        a: "Tak. Pracodawca musi wskazać przyczynę uzasadniającą wypowiedzenie umowy o pracę zarówno na czas nieokreślony, jak i na czas określony (art. 30 § 4 KP). Wypowiedzenie nieuzasadnione lub naruszające przepisy o wypowiadaniu umów może być podstawą roszczeń z art. 45 § 1 KP.",
                      },
                    ].map((item, i) => (
                      <div
                        key={i}
                        className="p-5 rounded-xl border"
                        style={{
                          background: "var(--color-bg-surface)",
                          borderColor: "var(--color-border-subtle)",
                        }}
                      >
                        <p
                          className="font-semibold text-base mb-2"
                          style={{ color: "var(--color-text-primary)" }}
                        >
                          {item.q}
                        </p>
                        <p
                          className="text-sm leading-relaxed"
                          style={{ color: "var(--color-text-secondary)" }}
                        >
                          {item.a}
                        </p>
                      </div>
                    ))}
                  </div>
                </section>

                <AnimacjaMarki animacja={animacje.prawoPracy} />
              </article>

              {/* ── SIDEBAR ──────────────────────────────────────────── */}
              <aside className="lg:w-72 shrink-0">
                <div className="sticky top-32 space-y-6">

                  {/* CTA Card */}
                  <div
                    className="rounded-2xl p-6 border-2"
                    style={{
                      background: "var(--color-bg-hero)",
                      borderColor: "rgba(174,138,56,0.3)",
                    }}
                  >
                    <div
                      className="flex items-center gap-2 mb-3"
                      style={{ color: "var(--color-brand-gold)" }}
                    >
                      <div
                        className="w-5 h-px"
                        style={{ background: "var(--color-brand-gold)" }}
                      />
                      <span className="text-xs font-bold uppercase tracking-[0.12em]">
                        Działaj teraz
                      </span>
                    </div>
                    <h3
                      className="text-xl font-bold mb-3 leading-snug"
                      style={{
                        fontFamily: "var(--font-display)",
                        color: "var(--color-text-light)",
                      }}
                    >
                      Odwołaj się online
                    </h3>
                    <p
                      className="text-sm leading-relaxed mb-5"
                      style={{ color: "var(--color-text-light-secondary)" }}
                    >
                      Opisz sprawę, wgraj wypowiedzenie. Gotowe odwołanie do
                      sądu pracy w ~{MINUT_ANALIZY}. Od {NAJTANSZY_PAKIET.price} zł netto.
                    </p>
                    <Link
                      href="/zgloszenie?topic=praca&podtyp=zwolnienie"
                      className="flex items-center justify-center gap-2 w-full px-5 py-3 rounded-[var(--radius-button)] font-semibold text-white text-sm transition-all hover:scale-[1.02]"
                      style={{ background: "var(--color-brand-gold-dark)" }}
                    >
                      Złóż sprawę online
                      <ArrowRight size={15} />
                    </Link>
                    <div
                      className="mt-4 pt-4 border-t"
                      style={{ borderColor: "rgba(255,255,255,0.06)" }}
                    >
                      <ul className="space-y-1.5">
                        {[
                          "Bez rejestracji",
                          `Wynik w ~${MINUT_ANALIZY}`,
                          "Gotowe do złożenia w sądzie",
                        ].map((item, i) => (
                          <li
                            key={i}
                            className="flex items-center gap-2 text-xs"
                            style={{ color: "var(--color-text-light-muted)" }}
                          >
                            <CheckCircle2
                              size={13}
                              style={{ color: "var(--color-brand-primary)" }}
                            />
                            {item}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* TOC */}
                  <nav
                    className="rounded-2xl p-6 border"
                    style={{
                      background: "var(--color-bg-surface)",
                      borderColor: "var(--color-border-subtle)",
                    }}
                    aria-label="Spis treści"
                  >
                    <p
                      className="text-xs font-bold uppercase tracking-[0.12em] mb-4"
                      style={{ color: "var(--color-brand-gold-ink)" }}
                    >
                      Spis treści
                    </p>
                    <ol className="space-y-2">
                      {tocItems.map((item, i) => (
                        <li key={item.id}>
                          <a
                            href={`#${item.id}`}
                            className="flex items-start gap-2.5 text-sm transition-colors group"
                            style={{ color: "var(--color-text-secondary)" }}
                          >
                            <span
                              className="shrink-0 w-5 h-5 rounded-full text-xs flex items-center justify-center font-semibold mt-0.5"
                              style={{
                                background: "var(--color-brand-50)",
                                color: "var(--color-brand-primary)",
                              }}
                            >
                              {i + 1}
                            </span>
                            <span className="group-hover:text-[var(--color-brand-primary)] transition-colors leading-snug">
                              {item.label}
                            </span>
                          </a>
                        </li>
                      ))}
                    </ol>
                  </nav>

                </div>
              </aside>

            </div>
          </div>
        </div>

        <PismoWPoradniku slug="wypowiedzenie-umowy-o-prace" />

        {/* ── RELATED ARTICLES ─────────────────────────────────────────── */}
        <section
          className="py-16"
          style={{ background: "var(--color-bg-surface)" }}
        >
          <div className="mx-auto max-w-[var(--container-wide)] px-6">
            <div className="flex items-center gap-3 mb-8">
              <div
                className="w-8 h-px"
                style={{ background: "var(--color-brand-gold)" }}
              />
              <h2
                className="text-2xl md:text-3xl font-bold font-display"
                style={{
                  fontFamily: "var(--font-display)",
                  color: "var(--color-text-primary)",
                }}
              >
                Powiązane porady
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {relatedArticles.map((article) => (
                <Link
                  key={article.slug}
                  href={`/porady/${article.slug}`}
                  className="group flex flex-col gap-4 p-6 rounded-2xl border transition-all duration-200 hover:shadow-lg hover:-translate-y-0.5"
                  style={{
                    background: "var(--color-bg-page)",
                    borderColor: "var(--color-border-subtle)",
                  }}
                >
                  <div
                    className="w-11 h-11 rounded-xl flex items-center justify-center"
                    style={{ background: "var(--color-brand-50)" }}
                  >
                    <article.Icon
                      size={20}
                      style={{ color: "var(--color-brand-primary)" }}
                    />
                  </div>

                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <span
                        className="text-xs font-semibold px-2.5 py-0.5 rounded-full"
                        style={{
                          background: "var(--color-brand-50)",
                          color: "var(--color-brand-primary)",
                        }}
                      >
                        {article.category}
                      </span>
                      <span
                        className="flex items-center gap-1 text-xs"
                        style={{ color: "var(--color-text-muted)" }}
                      >
                        <Clock size={11} />
                        {article.readTime}
                      </span>
                    </div>
                    <h3
                      className="font-bold leading-snug group-hover:text-[var(--color-brand-primary)] transition-colors"
                      style={{
                        fontFamily: "var(--font-display)",
                        color: "var(--color-text-primary)",
                      }}
                    >
                      {article.title}
                    </h3>
                  </div>

                  <span
                    className="mt-auto inline-flex items-center gap-1.5 text-xs font-semibold transition-all group-hover:gap-2.5"
                    style={{ color: "var(--color-brand-primary)" }}
                  >
                    Czytaj więcej
                    <ArrowRight size={13} />
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>

        <PomocPrawnaWMiescie kategoria="prawo-pracy" />
      </main>
      <ZastrzezeniePrawne />
      <PrzepisyPoradnika slug="wypowiedzenie-umowy-o-prace" />
      <Footer />
    </>
  );
}
