// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { NAJTANSZY_PAKIET_Z_PISMEM } from "@/data/plans";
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
  Car,
  ChevronRight,
} from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import PrzepisyPoradnika from "@/components/seo/PrzepisyPoradnika";
import ZastrzezeniePrawne from "@/components/ZastrzezeniePrawne";
import { breadcrumbSchema, ORGANIZACJA_ID } from "@/lib/schema";
import SekcjaFaq from "@/components/seo/SekcjaFaq";
import FilmPoradnika from "@/components/media/FilmPoradnika";
import { filmyPoradnikow } from "@/data/media";
import { MINUT_ANALIZY } from "@/data/czas-realizacji";

/* ─── METADATA ──────────────────────────────────────────────────────────── */

export const metadata: Metadata = {
  title: { absolute: tytulZMarka("Kontrola drogowa — prawa i obowiązki kierowcy") },
  description:
    "Kontrola drogowa 2026 — co policjant musi, a co może? Jakie masz prawa, czy musisz dmuchać, kiedy możesz odmówić wyjaśnień. Kompletny przewodnik kierowcy.",
  keywords: [
    "kontrola drogowa prawa",
    "prawa kierowcy kontrola",
    "co może policjant na kontroli",
    "kontrola drogowa alkomat",
    "odmowa badania alkomatem",
    "nagrywanie kontroli drogowej",
    "legitymowanie przez policję",
  ],
  alternates: {
    canonical: "https://e-kancelaria.app/porady/kontrola-drogowa-prawa-kierowcy",
  },
  openGraph: {
    title: "Kontrola drogowa — Twoje prawa jako kierowcy",
    description:
      "Co policjant może, a czego nie? Jakie masz prawa, czy musisz dmuchać, kiedy odmówić wyjaśnień. Kompletny przewodnik.",
    url: "https://e-kancelaria.app/porady/kontrola-drogowa-prawa-kierowcy",
    siteName: "e-kancelaria.app — Kancelaria pomocy prawnej online",
    locale: "pl_PL",
    type: "article",
    images: [
      {
        url: "https://e-kancelaria.app/og-image.png",
        width: 1200,
        height: 630,
        alt: "Kontrola drogowa — prawa kierowcy",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Kontrola drogowa — Twoje prawa jako kierowcy",
    description: "Co policjant może, a czego nie. Kompletny przewodnik.",
    images: ["https://e-kancelaria.app/og-image.png"],
  },
};

/* ─── JSON-LD ───────────────────────────────────────────────────────────── */

const articleSchema = {
  "@context": "https://schema.org",
  "@type": "Article",
  headline: "Kontrola drogowa — Twoje prawa jako kierowcy",
  description:
    "Kontrola drogowa 2026 — co policjant musi, a co może? Jakie masz prawa, czy musisz dmuchać, kiedy możesz odmówić wyjaśnień.",
  datePublished: "2026-04-22T00:00:00+02:00",
  dateModified: dataStrony("/porady/kontrola-drogowa-prawa-kierowcy"),
  author: {
    "@type": "Organization",
    name: "Zespół e-kancelaria.app",
    url: "https://e-kancelaria.app",
  },
  publisher: { "@id": ORGANIZACJA_ID },
  mainEntityOfPage: {
    "@type": "WebPage",
    "@id": "https://e-kancelaria.app/porady/kontrola-drogowa-prawa-kierowcy",
  },
  image: "https://e-kancelaria.app/og-image.png",
  articleSection: "Prawo drogowe",
  inLanguage: "pl",
};

const breadcrumbs = breadcrumbSchema([
  { name: "Start", url: "/" },
  { name: "Porady prawne", url: "/porady" },
  { name: "Kontrola drogowa — prawa kierowcy", url: "/porady/kontrola-drogowa-prawa-kierowcy" },
]);

const faqSchema = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: [
    {
      "@type": "Question",
      name: "Czy muszę podać swoje dane policjantowi?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Tak. Policjant jest uprawniony do legitymowania uczestnika ruchu, sprawdzania dokumentów wymaganych na podstawie art. 38 Prawa o ruchu drogowym oraz ustalenia tożsamości kierującego na podstawie danych z Rejestru Dowodów Osobistych (art. 129 ust. 2 pkt 1, 1a i 2 tej ustawy). Kto umyślnie wprowadza w błąd organ uprawniony do legitymowania co do swojej tożsamości albo wbrew obowiązkowi nie udziela mu wiadomości lub dokumentów w tym zakresie, popełnia wykroczenie z art. 65 Kodeksu wykroczeń zagrożone karą ograniczenia wolności albo grzywny. Zakres dokumentów, które kierujący musi mieć przy sobie i okazywać na żądanie uprawnionego organu, zależy od rodzaju pojazdu i kierującego (art. 38 ust. 1 Prawa o ruchu drogowym).",
      },
    },
    {
      "@type": "Question",
      name: "Czy muszę dmuchać w alkomat?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Tak. Policjant jest uprawniony żądać poddania się badaniu w celu ustalenia zawartości alkoholu w organizmie (art. 129 ust. 2 pkt 3 Prawa o ruchu drogowym). Badanie przeprowadza się przy użyciu urządzenia elektronicznego mierzącego stężenie alkoholu w wydychanym powietrzu; jeżeli osoba odmawia takiego badania albo jej stan je uniemożliwia, zawartość alkoholu ustala się na podstawie badania krwi, a badanie może być przeprowadzone także bez jej zgody, o czym należy ją uprzedzić (art. 129i ust. 1–3). Warunki i sposób przeprowadzania badań oraz ich dokumentowania i weryfikacji określają przepisy wykonawcze (art. 129i ust. 4 oraz art. 47 ust. 2 ustawy o wychowaniu w trzeźwości i przeciwdziałaniu alkoholizmowi). Samo prowadzenie pojazdu mechanicznego w stanie nietrzeźwości lub pod wpływem środka odurzającego jest przestępstwem z art. 178a § 1 Kodeksu karnego.",
      },
    },
    {
      "@type": "Question",
      name: "Czy mogę nagrywać kontrolę drogową?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Możesz dokumentować przebieg kontroli, np. nagraniem. Inaczej wygląda rozpowszechnianie nagrania: rozpowszechnianie wizerunku wymaga zezwolenia osoby na nim przedstawionej, z wyjątkami, m.in. dla osoby powszechnie znanej, jeżeli wizerunek wykonano w związku z pełnieniem przez nią funkcji publicznych, oraz dla osoby stanowiącej jedynie szczegół całości (art. 81 ustawy o prawie autorskim i prawach pokrewnych); wizerunek jest też dobrem osobistym chronionym przepisami Kodeksu cywilnego (art. 23 KC). Jeżeli funkcjonariusz żąda zaprzestania nagrywania lub usunięcia nagrania, możesz zapytać o podstawę prawną takiego żądania.",
      },
    },
    {
      "@type": "Question",
      name: "Czy muszę odpowiadać na pytania policjanta?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Obowiązek, o którym mowa w art. 65 Kodeksu wykroczeń, dotyczy informacji o tożsamości, obywatelstwie, zawodzie, miejscu zatrudnienia lub zamieszkania; pytania o cel i trasę przejazdu nie są w nim wymienione. Jeżeli wobec Ciebie prowadzone są czynności wyjaśniające w sprawie o wykroczenie, masz prawo odmówić złożenia wyjaśnień i zgłosić wnioski dowodowe, o czym należy Cię pouczyć (art. 54 § 6 Kodeksu postępowania w sprawach o wykroczenia). W postępowaniu karnym świadek może uchylić się od odpowiedzi na pytanie, jeżeli udzielenie odpowiedzi mogłoby narazić jego lub osobę dla niego najbliższą na odpowiedzialność za przestępstwo lub przestępstwo skarbowe (art. 183 § 1 Kodeksu postępowania karnego).",
      },
    },
    {
      "@type": "Question",
      name: "Czy policjant musi mi okazać legitymację?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Obowiązek okazania legitymacji służbowej dotyczy policjanta, który w czasie czynności nie nosi munduru (art. 60 ust. 2 i art. 61 ustawy o Policji). Taki policjant, wykonując czynności dochodzeniowo-śledcze albo zatrzymując osoby lub przeszukując, jest obowiązany okazać legitymację w taki sposób, aby można było odczytać numer, organ, który ją wydał, oraz nazwisko policjanta (art. 61 ust. 1), a przy innych czynnościach administracyjno-porządkowych — okazać legitymację lub znak identyfikacyjny na żądanie obywatela (art. 61 ust. 2). Szczegółowy sposób postępowania policjanta przy wykonywaniu uprawnień określają przepisy wykonawcze (art. 15 ust. 8 ustawy o Policji). Na sposób prowadzenia czynności legitymowania, zatrzymywania i przeszukiwania przysługuje zażalenie do właściwego miejscowo prokuratora (art. 15 ust. 7 ustawy o Policji).",
      },
    },
  ],
};

/* ─── PAGE ──────────────────────────────────────────────────────────────── */

export default function KontrolaDrogowaPage() {
  return (
    <>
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
        {/* ── HERO ─────────────────────────────────────────────── */}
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
            <nav className="flex items-center gap-2 mb-8 text-sm" aria-label="Nawigacja okruszkowa">
              <Link href="/" style={{ color: "var(--color-text-light-muted)" }}>
                Strona główna
              </Link>
              <ChevronRight size={14} style={{ color: "var(--color-text-light-muted)" }} />
              <Link href="/porady" style={{ color: "var(--color-text-light-muted)" }}>
                Porady prawne
              </Link>
              <ChevronRight size={14} style={{ color: "var(--color-text-light-muted)" }} />
              <span style={{ color: "var(--color-text-light-secondary)" }}>
                Kontrola drogowa — prawa kierowcy
              </span>
            </nav>

            <div className="max-w-3xl">
              <div className="flex flex-wrap items-center gap-4 mb-6">
                <span
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold"
                  style={{
                    background: "rgba(174,138,56,0.12)",
                    color: "var(--color-brand-gold)",
                  }}
                >
                  <Tag size={12} />
                  Prawo drogowe
                </span>
                <span className="flex items-center gap-1.5 text-sm" style={{ color: "var(--color-text-light-muted)" }}>
                  <Clock size={14} />
                  6 min czytania
                </span>
                <span className="flex items-center gap-1.5 text-sm" style={{ color: "var(--color-text-light-muted)" }}>
                  <Calendar size={14} />
                  Kwiecień 2026
                </span>
              </div>

              <h1
                className="text-4xl md:text-5xl lg:text-6xl font-bold font-display leading-[1.1] mb-6"
                style={{ color: "var(--color-text-light)" }}
              >
                Kontrola drogowa — Twoje prawa jako kierowcy
              </h1>

              <p
                className="text-lg md:text-xl leading-relaxed max-w-2xl"
                style={{ color: "var(--color-text-light-secondary)" }}
              >
                Co policjant może, a czego nie. Czy musisz dmuchać, odpowiadać na pytania,
                udostępniać telefon. Kompletny przewodnik po prawach i obowiązkach kierowcy
                zatrzymanego do kontroli.
              </p>
            </div>
          </div>
        </header>

        {/* ── CONTENT ──────────────────────────────────────────── */}
        <article className="mx-auto max-w-3xl px-6 py-16">
          <FilmPoradnika film={filmyPoradnikow["kontrola-drogowa-prawa-kierowcy"]} className="mt-0 mb-12" />
          <div className="prose prose-lg max-w-none text-[var(--color-text-primary)]">

            <p className="text-lg leading-relaxed mb-10">
              Kontrola drogowa to sytuacja, w której nawet doświadczony kierowca bywa
              zdezorientowany. Policjant pełni funkcję publiczną, ale nie ma nieograniczonej
              władzy — Kodeks postępowania karnego, Kodeks postępowania w sprawach o wykroczenia,
              Prawo o ruchu drogowym i ustawa o Policji określają, co wolno jednemu i drugiemu. Warto znać te granice — zwłaszcza
              jeśli kontrola przeradza się w postępowanie mandatowe.
            </p>

            <h2 id="co-musi-policjant" className="text-2xl md:text-3xl font-bold mt-14 mb-5 font-display">
              Co policjant MUSI zrobić
            </h2>
            <ul className="space-y-3 mb-6">
              <li className="flex gap-3">
                <CheckCircle2 size={20} className="text-[var(--color-brand-primary)] shrink-0 mt-1" />
                <div>
                  <strong>Okazać legitymację służbową</strong> w przypadkach przewidzianych
                  w art. 61 ustawy o Policji — obowiązek ten dotyczy policjanta, który w czasie
                  czynności nie nosi munduru (art. 60 ust. 2); przy czynnościach
                  administracyjno-porządkowych okazuje ją na Twoje żądanie. Sposób postępowania
                  policjanta określają przepisy wykonawcze (art. 15 ust. 8 ustawy o Policji).
                </div>
              </li>
              <li className="flex gap-3">
                <CheckCircle2 size={20} className="text-[var(--color-brand-primary)] shrink-0 mt-1" />
                <div>
                  <strong>Działać w granicach uprawnień</strong> — art. 129 ust. 2 Prawa o ruchu
                  drogowym wylicza, co policjant może robić podczas kontroli ruchu (m.in.
                  legitymowanie, sprawdzanie dokumentów, żądanie badania na zawartość alkoholu,
                  sprawdzanie stanu technicznego pojazdu). Czynności wykraczające poza ten
                  katalog wymagają innej podstawy prawnej.
                </div>
              </li>
              <li className="flex gap-3">
                <CheckCircle2 size={20} className="text-[var(--color-brand-primary)] shrink-0 mt-1" />
                <div>
                  <strong>Wykonywać czynności w sposób możliwie najmniej naruszający Twoje
                  dobra osobiste</strong> (art. 15 ust. 6 ustawy o Policji). Funkcjonariusz
                  publiczny, który przekraczając uprawnienia lub nie dopełniając obowiązków
                  działa na szkodę interesu publicznego lub prywatnego, popełnia przestępstwo
                  (art. 231 § 1 KK).
                </div>
              </li>
              <li className="flex gap-3">
                <CheckCircle2 size={20} className="text-[var(--color-brand-primary)] shrink-0 mt-1" />
                <div>
                  <strong>Pouczyć Cię o prawach</strong>, gdy wobec Ciebie podejmowane są
                  czynności procesowe — m.in. o prawie odmowy przyjęcia mandatu i skutkach
                  odmowy (art. 97 § 3 Kodeksu postępowania w sprawach o wykroczenia, dalej
                  KPW) oraz o prawie odmowy złożenia wyjaśnień i zgłaszania wniosków dowodowych
                  w czynnościach wyjaśniających (art. 54 § 6 KPW).
                </div>
              </li>
            </ul>

            <h2 id="co-musisz" className="text-2xl md:text-3xl font-bold mt-14 mb-5 font-display">
              Co TY musisz zrobić
            </h2>
            <ul className="space-y-3 mb-6">
              <li className="flex gap-3">
                <CheckCircle2 size={20} className="text-[var(--color-brand-primary)] shrink-0 mt-1" />
                <div>
                  <strong>Zastosować się do polecenia zatrzymania pojazdu</strong> wydanego przez
                  osobę uprawnioną do kontroli ruchu drogowego. Niezastosowanie się do jej sygnału
                  lub polecenia to wykroczenie (art. 92 § 1 KW); jeśli następuje w celu uniknięcia
                  kontroli — wykroczenie zagrożone karą aresztu albo grzywny (art. 92 § 2 KW).
                  Kontynuowanie jazdy mimo polecenia zatrzymania pojazdu wydanego sygnałami
                  dźwiękowymi i świetlnymi przez osobę poruszającą się pojazdem jest przestępstwem
                  (art. 178b KK).
                </div>
              </li>
              <li className="flex gap-3">
                <CheckCircle2 size={20} className="text-[var(--color-brand-primary)] shrink-0 mt-1" />
                <div>
                  <strong>Dać się wylegitymować i okazać wymagane dokumenty</strong> — policjant
                  jest uprawniony do legitymowania, sprawdzania dokumentów, o których mowa
                  w art. 38 Prawa o ruchu drogowym, oraz do weryfikacji danych o kierującym
                  i pojeździe w centralnych ewidencjach (art. 129 ust. 2 pkt 1, 2, 2¹ i 2² tej
                  ustawy). Zakres dokumentów, które musisz mieć przy sobie, zależy od rodzaju
                  pojazdu i kierującego (art. 38 ust. 1).
                </div>
              </li>
              <li className="flex gap-3">
                <CheckCircle2 size={20} className="text-[var(--color-brand-primary)] shrink-0 mt-1" />
                <div>
                  <strong>Poddać się badaniu na zawartość alkoholu</strong> na żądanie policjanta
                  (art. 129 ust. 2 pkt 3 Prawa o ruchu drogowym). Badanie można przeprowadzić także
                  bez Twojej zgody, o czym należy Cię uprzedzić, a w razie odmowy badania
                  urządzeniem elektronicznym zawartość alkoholu ustala się na podstawie badania
                  krwi (art. 129i ust. 2 i 3).
                </div>
              </li>
              <li className="flex gap-3">
                <CheckCircle2 size={20} className="text-[var(--color-brand-primary)] shrink-0 mt-1" />
                <div>
                  <strong>Nie wprowadzać w błąd co do tożsamości</strong> i udzielać organowi
                  uprawnionemu do legitymowania wiadomości lub dokumentów co do tożsamości,
                  obywatelstwa, zawodu, miejsca zatrudnienia lub zamieszkania — za wprowadzenie
                  w błąd lub nieudzielenie ich wbrew obowiązkowi grozi kara ograniczenia wolności
                  albo grzywny (art. 65 Kodeksu wykroczeń).
                </div>
              </li>
            </ul>

            <h2 id="czego-nie-musisz" className="text-2xl md:text-3xl font-bold mt-14 mb-5 font-display">
              Czego NIE musisz robić
            </h2>
            <ul className="space-y-3 mb-6">
              <li className="flex gap-3">
                <AlertTriangle size={20} className="text-[var(--color-warning)] shrink-0 mt-1" />
                <div>
                  <strong>Odpowiadać na pytania „dokąd jedziesz, skąd wracasz”</strong>
                  {" "}— obowiązek z art. 65 KW dotyczy tożsamości, obywatelstwa, zawodu, miejsca
                  zatrudnienia lub zamieszkania. Gdy prowadzone są czynności wyjaśniające
                  w sprawie o wykroczenie, masz prawo odmówić złożenia wyjaśnień (art. 54 § 6
                  KPW); świadek w postępowaniu karnym może uchylić się od odpowiedzi na pytanie,
                  jeżeli odpowiedź mogłaby narazić jego lub osobę dla niego najbliższą na
                  odpowiedzialność za przestępstwo (art. 183 § 1 KPK).
                </div>
              </li>
              <li className="flex gap-3">
                <AlertTriangle size={20} className="text-[var(--color-warning)] shrink-0 mt-1" />
                <div>
                  <strong>Wyrażać zgody na przeszukanie pojazdu</strong> bez podstawy prawnej.
                  W postępowaniu karnym przeszukania dokonuje prokurator albo na polecenie sądu
                  lub prokuratora Policja, a postanowienie należy okazać osobie, u której
                  przeszukanie ma być przeprowadzone; w wypadkach niecierpiących zwłoki wystarcza
                  nakaz kierownika jednostki lub legitymacja służbowa, po czym zwraca się
                  niezwłocznie o zatwierdzenie przeszukania (art. 220 § 1–3 KPK). Czynności
                  kontrolne z art. 129 ust. 2 Prawa o ruchu drogowym, np. sprawdzenie stanu
                  technicznego, wyposażenia czy ładunku pojazdu, to co innego niż przeszukanie.
                </div>
              </li>
              <li className="flex gap-3">
                <AlertTriangle size={20} className="text-[var(--color-warning)] shrink-0 mt-1" />
                <div>
                  <strong>Udostępniać telefonu ani PIN-u</strong> w ramach zwykłej kontroli
                  drogowej — art. 129 ust. 2 Prawa o ruchu drogowym nie przewiduje uprawnienia do
                  przeglądania zawartości telefonu. Dostęp do telefonu jako dowodu w postępowaniu
                  karnym może nastąpić na podstawie przepisów KPK (m.in. art. 217 i 220); jeśli
                  Policja żąda wydania rzeczy we własnym zakresie, masz prawo niezwłocznie złożyć
                  wniosek o sporządzenie i doręczenie postanowienia o zatwierdzeniu zatrzymania
                  (art. 217 § 4 KPK).
                </div>
              </li>
              <li className="flex gap-3">
                <AlertTriangle size={20} className="text-[var(--color-warning)] shrink-0 mt-1" />
                <div>
                  <strong>Przyjmować mandatu</strong>. Sprawca wykroczenia może odmówić
                  przyjęcia mandatu karnego (art. 97 § 2 KPW) — wtedy organ występuje do sądu
                  z wnioskiem o ukaranie (art. 99 KPW), a Ty możesz kwestionować zarzut. Odmowa
                  wiąże się jednak z ryzykiem: sąd wymierza grzywnę w granicach ustawowego
                  zagrożenia, a w razie skazania obciąża opłatą i wydatkami postępowania.
                </div>
              </li>
              <li className="flex gap-3">
                <AlertTriangle size={20} className="text-[var(--color-warning)] shrink-0 mt-1" />
                <div>
                  <strong>Tłumaczyć, dlaczego doszło do przekroczenia prędkości</strong> — jakiekolwiek
                  Twoje wyjaśnienie może zostać wykorzystane w postępowaniu: wyjaśnienia złożone
                  w czynnościach wyjaśniających mogą być odczytane przed sądem, jeśli obwiniony
                  odmówi ich złożenia albo wyjaśni odmiennie (art. 74 § 1 KPW). Masz prawo odmówić
                  złożenia wyjaśnień (art. 54 § 6 KPW) — możesz powiedzieć „odmawiam składania
                  wyjaśnień”.
                </div>
              </li>
            </ul>

            <div
              className="my-10 p-6 rounded-[var(--radius-card)] border-l-4 flex gap-4"
              style={{
                borderLeftColor: "var(--color-brand-primary)",
                background: "var(--color-bg-card)",
              }}
            >
              <CheckCircle2 size={24} className="text-[var(--color-brand-primary)] shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold mb-2">Twoje prawo: nagrywanie kontroli</p>
                <p className="text-base leading-relaxed">
                  Możesz dokumentować przebieg kontroli drogowej, np. nagraniem. Inaczej
                  wygląda rozpowszechnianie nagrania: rozpowszechnianie wizerunku wymaga
                  zezwolenia osoby na nim przedstawionej, z wyjątkami, m.in. dla osoby powszechnie
                  znanej, jeżeli wizerunek wykonano w związku z pełnieniem przez nią funkcji
                  publicznych, oraz dla osoby stanowiącej jedynie szczegół całości (art. 81 ustawy
                  o prawie autorskim i prawach pokrewnych); wizerunek jest też dobrem osobistym
                  chronionym przepisami Kodeksu cywilnego (art. 23 KC). Jeżeli funkcjonariusz
                  żąda zaprzestania nagrywania lub usunięcia nagrania, możesz zapytać o podstawę
                  prawną takiego żądania.
                </p>
              </div>
            </div>

            <h2 id="kiedy-mandat" className="text-2xl md:text-3xl font-bold mt-14 mb-5 font-display">
              Jak zachować się po otrzymaniu mandatu
            </h2>
            <p className="mb-4">
              Policjant wystawia mandat — co dalej? Masz dwie opcje:
            </p>
            <ol className="list-decimal ml-6 space-y-3 mb-6">
              <li>
                <strong>Przyjąć mandat</strong> — mandat karny staje się prawomocny (np. mandat
                kredytowany z chwilą pokwitowania jego odbioru — art. 98 § 3 KPW), a punkty
                karne wpisuje się z dniem uprawomocnienia się mandatu (art. 98 ust. 1 ustawy
                o kierujących pojazdach). Prawomocny mandat nie podlega zwykłemu odwołaniu; może
                zostać uchylony tylko w wyjątkowych przypadkach, m.in. gdy grzywnę nałożono za
                czyn niebędący wykroczeniem — wniosek składa się nie później niż w terminie 7 dni
                od uprawomocnienia się mandatu (art. 101 § 1 KPW).
              </li>
              <li>
                <strong>Odmówić przyjęcia</strong> — organ, którego funkcjonariusz nałożył
                grzywnę, występuje do sądu z wnioskiem o ukaranie (art. 99 KPW). Tam możesz
                przedstawić dowody, zakwestionować wysokość kary albo samą zasadność zarzutu.{" "}
                <Link
                  href="/porady/mandat-za-przekroczenie-predkosci"
                  className="text-[var(--color-brand-primary)] underline hover:no-underline"
                >
                  Kiedy odmówić mandatu →
                </Link>
              </li>
            </ol>

            {/* CTA */}
            <div
              className="mt-12 rounded-[var(--radius-card)] text-[var(--color-text-light)] p-8 md:p-10"
              style={{ background: "var(--color-bg-hero)" }}
            >
              <h3
                className="text-2xl md:text-3xl font-bold mb-3 font-display"
                style={{ color: "var(--color-text-light)" }}
              >
                Sprawa w sądzie po kontroli drogowej?
              </h3>
              <p className="text-base mb-6 max-w-xl" style={{ color: "var(--color-text-light-secondary)" }}>
                Kancelaria pomocy prawnej online (e-kancelaria.app) przygotuje kompletną analizę postępowania mandatowego
                i gotowy wniosek/odpowiedź do sądu — z argumentacją prawną i orzecznictwem.
                Od {NAJTANSZY_PAKIET_Z_PISMEM.price} zł netto, w ~{MINUT_ANALIZY}.
              </p>
              <Link
                href="/zgloszenie?category=inne"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-[var(--radius-button)] bg-[var(--color-brand-primary)] text-white font-semibold hover:bg-[var(--color-brand-primary-hover)] transition-colors"
              >
                Rozpocznij — od {NAJTANSZY_PAKIET_Z_PISMEM.price} zł netto
                <ArrowRight size={16} />
              </Link>
            </div>

            <div className="mt-12 rounded-[var(--radius-card)] border border-[var(--color-border-subtle)] p-6">
              <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--color-brand-primary)] mb-3">
                Powiązane porady
              </p>
              <ul className="space-y-2">
                <li>
                  <Link href="/porady/mandat-za-przekroczenie-predkosci" className="flex items-center justify-between gap-3 text-sm hover:text-[var(--color-brand-primary)] transition-colors">
                    <span>Przyjmować mandat czy nie — kiedy warto odmówić</span>
                    <ArrowRight size={14} className="shrink-0 opacity-50" />
                  </Link>
                </li>
                <li>
                  <Link href="/porady/odszkodowanie-za-wypadek" className="flex items-center justify-between gap-3 text-sm hover:text-[var(--color-brand-primary)] transition-colors">
                    <span>Odszkodowanie za wypadek — ile i jak</span>
                    <ArrowRight size={14} className="shrink-0 opacity-50" />
                  </Link>
                </li>
              </ul>
            </div>

            <p className="mt-12 text-xs text-[var(--color-text-muted)]">
              Ostatnia aktualizacja: kwiecień 2026.
            </p>
          </div>
        </article>
        <SekcjaFaq pytania={faqSchema.mainEntity} />
      </main>
      <ZastrzezeniePrawne />
      <PrzepisyPoradnika slug="kontrola-drogowa-prawa-kierowcy" />
      <Footer />
    </>
  );
}
