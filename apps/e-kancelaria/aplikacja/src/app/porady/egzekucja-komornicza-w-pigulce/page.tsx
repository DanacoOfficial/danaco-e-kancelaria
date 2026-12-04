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
  Shield,
  ChevronRight,
} from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import PrzepisyPoradnika from "@/components/seo/PrzepisyPoradnika";
import ZastrzezeniePrawne from "@/components/ZastrzezeniePrawne";
import { breadcrumbSchema, ORGANIZACJA_ID } from "@/lib/schema";
import PomocPrawnaWMiescie from "@/components/seo/PomocPrawnaWMiescie";
import SekcjaFaq from "@/components/seo/SekcjaFaq";
import AnimacjaMarki from "@/components/media/AnimacjaMarki";
import FilmPoradnika from "@/components/media/FilmPoradnika";
import { animacje, filmyPoradnikow } from "@/data/media";
import { MINUT_ANALIZY } from "@/data/czas-realizacji";

/* ─── METADATA ───────────────────────────────────────────────── */

export const metadata: Metadata = {
  title: { absolute: tytulZMarka("Egzekucja komornicza — zajęcie konta, skarga na komornika") },
  description:
    "Egzekucja komornicza 2026: co komornik może zająć, kwoty wolne, skarga na czynności komornika (7 dni), przedawnienie, powództwo przeciwegzekucyjne.",
  keywords: [
    "egzekucja komornicza",
    "co komornik może zająć",
    "kwota wolna od egzekucji 2026",
    "skarga na czynności komornika",
    "art. 767 KPC",
    "art. 829 KPC",
    "powództwo przeciwegzekucyjne",
    "przedawnienie roszczenia egzekucja",
    "umorzenie egzekucji",
    "prawa dłużnika komornik",
  ],
  alternates: {
    canonical: "https://e-kancelaria.app/porady/egzekucja-komornicza-w-pigulce",
  },
  openGraph: {
    title: "Egzekucja komornicza w pigułce",
    description:
      "Kompletny przewodnik: kwoty wolne od egzekucji, skarga na komornika w 7 dni, powództwo przeciwegzekucyjne, przedawnienie roszczeń.",
    url: "https://e-kancelaria.app/porady/egzekucja-komornicza-w-pigulce",
    siteName: "e-kancelaria.app — Kancelaria pomocy prawnej online",
    locale: "pl_PL",
    type: "article",
    images: [
      {
        url: "https://e-kancelaria.app/og-image.png",
        width: 1200,
        height: 630,
        alt: "Egzekucja komornicza — przewodnik dla dłużnika",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Egzekucja komornicza w pigułce",
    description:
      "Co komornik może zająć, kwoty wolne od egzekucji 2026, skarga w 7 dni — wszystko w jednym miejscu.",
    images: ["https://e-kancelaria.app/og-image.png"],
  },
};

/* ─── JSON-LD SCHEMA ────────────────────────────────────────────── */

const articleSchema = {
  "@context": "https://schema.org",
  "@type": "Article",
  headline:
    "Egzekucja komornicza w pigułce — prawa dłużnika, kwoty wolne, skarga na komornika",
  description:
    "Przewodnik po postępowaniu egzekucyjnym w Polsce: tytuł wykonawczy, zajęcia, kwoty wolne, skarga z art. 767 KPC, powództwo przeciwegzekucyjne, przedawnienie.",
  datePublished: "2026-04-21T00:00:00+02:00",
  dateModified: dataStrony("/porady/egzekucja-komornicza-w-pigulce"),
  author: {
    "@type": "Organization",
    name: "Zespół e-kancelaria.app",
    url: "https://e-kancelaria.app",
  },
  publisher: { "@id": ORGANIZACJA_ID },
  mainEntityOfPage: {
    "@type": "WebPage",
    "@id": "https://e-kancelaria.app/porady/egzekucja-komornicza-w-pigulce",
  },
  image: "https://e-kancelaria.app/og-image.png",
  keywords:
    "egzekucja komornicza, komornik, kwoty wolne od egzekucji, skarga na komornika, art. 767 KPC, art. 829 KPC, powództwo przeciwegzekucyjne, przedawnienie",
  articleSection: "Prawo cywilne",
  inLanguage: "pl",
};

const breadcrumbs = breadcrumbSchema([
  { name: "Start", url: "/" },
  { name: "Porady prawne", url: "/porady" },
  {
    name: "Egzekucja komornicza w pigułce",
    url: "/porady/egzekucja-komornicza-w-pigulce",
  },
]);

const faqSchema = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: [
    {
      "@type": "Question",
      name: "Ile czasu mam na skargę na czynności komornika?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Zgodnie z art. 767 § 4 KPC skargę na czynności komornika wnosi się w terminie tygodniowym (7 dni) od dnia dokonania czynności, gdy strona była przy niej obecna lub była zawiadomiona o jej terminie; w innych przypadkach — od dnia zawiadomienia o dokonaniu czynności, a w braku zawiadomienia — od dnia powzięcia wiadomości o niej. Skargę wnosi się do komornika, który dokonał czynności, a rozpoznaje ją sąd rejonowy właściwy ze względu na siedzibę kancelarii komornika (art. 767 § 1 i 5 KPC). Opłata sądowa od skargi wynosi 50 zł (art. 25 ust. 1 ustawy o kosztach sądowych w sprawach cywilnych). Uchybienie terminu zwykle oznacza utratę prawa do skargi; w uzasadnionych przypadkach można wnioskować o przywrócenie terminu (art. 168 KPC).",
      },
    },
    {
      "@type": "Question",
      name: "Czego komornik nie może zająć?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Artykuł 829 KPC wyłącza spod egzekucji między innymi: przedmioty urządzenia domowego niezbędne dla dłużnika i jego domowników (w szczególności lodówkę, pralkę, odkurzacz, piekarnik lub kuchenkę mikrofalową, płytę grzewczą, łóżka, stół i krzesła w liczbie niezbędnej), pościel, bieliznę i ubranie codzienne, zapasy żywności i opału na okres jednego miesiąca, jedną krowę lub dwie kozy albo trzy owce, narzędzia i inne przedmioty niezbędne do osobistej pracy zarobkowej (z wyłączeniem pojazdów mechanicznych), a także przedmioty niezbędne do nauki, papiery osobiste i odznaczenia. Nie podlegają egzekucji również między innymi świadczenia alimentacyjne, świadczenia rodzinne, dodatki rodzinne i pielęgnacyjne, świadczenia z pomocy społecznej oraz świadczenie wychowawcze (art. 833 § 6 KPC).",
      },
    },
    {
      "@type": "Question",
      name: "Czy po uzyskaniu tytułu wykonawczego roszczenie się przedawnia?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Tak. Zgodnie z art. 125 § 1 KC roszczenie stwierdzone prawomocnym orzeczeniem sądu lub ugodą zawartą przed sądem przedawnia się z upływem sześciu lat; roszczenie o świadczenie okresowe należne w przyszłości przedawnia się z upływem trzech lat. Jeżeli przedawnienie nastąpiło przed dniem złożenia wniosku o wszczęcie egzekucji, a wierzyciel nie wykaże dokumentem, że przed tym dniem nastąpiło zdarzenie przerywające bieg przedawnienia, dłużnik może żądać umorzenia postępowania (art. 825 pkt 1¹ KPC). W innych sytuacjach może wytoczyć powództwo opozycyjne z art. 840 § 1 pkt 2 KPC. Wszczęcie egzekucji przerywa bieg przedawnienia (art. 123 § 1 pkt 1 KC), a po przerwaniu przez czynność w postępowaniu przed organem egzekucyjnym przedawnienie nie biegnie na nowo, dopóki postępowanie nie zostanie zakończone (art. 124 § 2 KC).",
      },
    },
  ],
};

/* ─── RELATED ARTICLES ────────────────────────────────────────────── */

const relatedArticles = [
  {
    slug: "sprzeciw-od-nakazu-zaplaty",
    title: "Jak napisać sprzeciw od nakazu zapłaty",
    category: "Nakaz zapłaty",
    readTime: "8 min",
    Icon: Scale,
  },
  {
    slug: "windykacja-jak-sie-bronic",
    title: "Windykacja — jak skutecznie się bronić",
    category: "Prawo cywilne",
    readTime: "7 min",
    Icon: Shield,
  },
  {
    slug: "rozwod-krok-po-kroku",
    title: "Rozwód krok po kroku — jak złożyć pozew",
    category: "Prawo rodzinne",
    readTime: "9 min",
    Icon: Gavel,
  },
];

/* ─── TOC DATA ─────────────────────────────────────────────────── */

const tocItems = [
  { id: "kiedy-komornik", label: "Kiedy komornik wchodzi do akcji" },
  { id: "co-moze-zajac", label: "Co komornik może zająć" },
  { id: "kwoty-wolne", label: "Kwoty wolne od egzekucji 2026" },
  { id: "czego-nie-moze", label: "Czego komornik NIE może zająć" },
  { id: "przedawnienie", label: "Przedawnienie roszczenia" },
  { id: "skarga", label: "Skarga na czynności komornika" },
  { id: "powodztwa", label: "Powództwa przeciwegzekucyjne" },
  { id: "zawieszenie-umorzenie", label: "Zawieszenie i umorzenie egzekucji" },
  { id: "plan-dzialania", label: "Co robić po zawiadomieniu od komornika" },
  { id: "bledy-dluznikow", label: "Najczęstsze błędy dłużników" },
];

/* ─── PAGE ────────────────────────────────────────────────────── */

export default function EgzekucjaKomorniczaPage() {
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

        {/* ── ARTICLE HERO ───────────────────────────────────────────── */}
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
            <nav
              className="flex items-center gap-2 mb-8 text-sm"
              aria-label="Nawigacja okruszkowa"
            >
              <Link
                href="/"
                className="transition-colors"
                style={{ color: "var(--color-text-light-muted)" }}
              >
                Strona główna
              </Link>
              <ChevronRight
                size={14}
                style={{ color: "var(--color-text-light-muted)" }}
              />
              <Link
                href="/porady"
                className="transition-colors"
                style={{ color: "var(--color-text-light-muted)" }}
              >
                Porady prawne
              </Link>
              <ChevronRight
                size={14}
                style={{ color: "var(--color-text-light-muted)" }}
              />
              <span style={{ color: "var(--color-text-light-secondary)" }}>
                Egzekucja komornicza w pigułce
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
                  Prawo cywilne
                </span>
                <span
                  className="flex items-center gap-1.5 text-sm"
                  style={{ color: "var(--color-text-light-muted)" }}
                >
                  <Clock size={14} />
                  8 min czytania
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
                Egzekucja komornicza w pigułce — prawa dłużnika i co komornik może zająć
              </h1>

              <p
                className="text-lg leading-relaxed"
                style={{ color: "var(--color-text-light-secondary)" }}
              >
                List od komornika nie oznacza, że jesteś bezbronny. Masz konkretne{" "}
                <strong style={{ color: "var(--color-brand-gold)" }}>
                  prawa, terminy i środki obrony
                </strong>{" "}
                — od kwot wolnych od egzekucji, przez skargę na czynności komornika w 7 dni, po powództwo przeciwegzekucyjne. W tym przewodniku wyjaśniamy, co komornik może zająć, czego mu nie wolno i jak działać, gdy dostaniesz zawiadomienie.
              </p>
            </div>
          </div>
        </header>

        {/* ── ARTICLE BODY + SIDEBAR ───────────────────────────── */}
        <div
          className="py-16"
          style={{ background: "var(--color-bg-page)" }}
        >
          <div className="mx-auto max-w-[var(--container-wide)] px-6">
            <div className="flex flex-col lg:flex-row gap-12 lg:gap-16">

              {/* ── MAIN CONTENT ─────────────────────── */}
              <article className="flex-1 min-w-0 max-w-3xl">
                <FilmPoradnika film={filmyPoradnikow["egzekucja-komornicza-w-pigulce"]} className="mt-0 mb-12" />

                {/* SECTION 1 — Kiedy komornik wchodzi do akcji */}
                <section id="kiedy-komornik" className="mb-12 scroll-mt-32">
                  <h2
                    className="text-3xl md:text-4xl font-bold font-display mb-5"
                    style={{
                      fontFamily: "var(--font-display)",
                      color: "var(--color-text-primary)",
                    }}
                  >
                    Kiedy komornik wchodzi do akcji
                  </h2>
                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Egzekucja komornicza nie spada z nieba. Zgodnie z art. 758 KPC sprawy egzekucyjne należą do właściwości sądów rejonowych i działających przy tych sądach komorników; egzekucję prowadzi się na wniosek wierzyciela (albo na żądanie sądu lub uprawnionego organu — art. 797 § 1 KPC), a nie z własnej inicjatywy komornika. Komornik jest funkcjonariuszem publicznym działającym przy sądzie rejonowym i podlega nadzorowi sądu (art. 2 ustawy o komornikach sądowych).
                  </p>
                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Aby wierzyciel mógł ruszyć do komornika, potrzebuje{" "}
                    <strong>tytułu wykonawczego</strong> — czyli tytułu egzekucyjnego zaopatrzonego w klauzulę wykonalności (art. 776 KPC). Tytułem egzekucyjnym może być orzeczenie sądu prawomocne lub podlegające natychmiastowemu wykonaniu (np. wyrok, nakaz zapłaty), ugoda zawarta przed sądem, akt notarialny z poddaniem się egzekucji albo inne orzeczenia, ugody i akty, które z mocy ustawy podlegają wykonaniu w drodze egzekucji sądowej (art. 777 KPC).
                  </p>
                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    <strong>Co to znaczy dla Ciebie jako dłużnika?</strong> Jeśli otrzymujesz zawiadomienie od komornika, to znaczy, że wierzyciel dysponuje tytułem wykonawczym (np. wyrokiem lub nakazem zapłaty zaopatrzonym w klauzulę wykonalności). Zdarza się, że dłużnik dowiaduje się o długu dopiero z zajęcia konta — bo nakaz zapłaty został doręczony na stary adres i wrócił jako „podwójnie awizowany”. To nie przekreśla Twoich praw, ale wymaga szybkiego działania (patrz: sekcja o powództwie przeciwegzekucyjnym).
                  </p>
                  <ul className="space-y-2.5 mb-4">
                    {[
                      {
                        label: "Tytuł egzekucyjny",
                        desc: "Wyrok, nakaz zapłaty, ugoda, akt notarialny (art. 777 KPC) — dokument stwierdzający Twój dług.",
                      },
                      {
                        label: "Klauzula wykonalności",
                        desc: "Pieczęć sądu nadająca dokumentowi moc wykonalności — tytuł + klauzula = tytuł wykonawczy.",
                      },
                      {
                        label: "Wniosek wierzyciela",
                        desc: "Formalne pismo wszczynające postępowanie, wskazujące sposób egzekucji i majątek dłużnika.",
                      },
                    ].map((item, i) => (
                      <li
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
                          <span
                            className="text-sm ml-2"
                            style={{ color: "var(--color-text-muted)" }}
                          >
                            — {item.desc}
                          </span>
                        </div>
                      </li>
                    ))}
                  </ul>
                  <p
                    className="text-base leading-relaxed"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    <strong>Przykład poglądowy (postać fikcyjna).</strong> Pan Krzysztof z Wrocławia dostał pismo o zajęciu wynagrodzenia za pożyczkę z 2014 r. O nakazie zapłaty nie wiedział — wysłano go na adres, pod którym mieszkał jego brat. Po sprawdzeniu akt w sądzie okazało się, że nakaz uznano za doręczony na ten adres. Dłużnik może wtedy złożyć wniosek o przywrócenie terminu do wniesienia sprzeciwu (art. 168 KPC) oraz wniosek o zawieszenie egzekucji (art. 820³ KPC, jeżeli przedstawi zaświadczenie z art. 139 § 5 KPC), a w razie skutecznego sprzeciwu nakaz zapłaty traci moc w zaskarżonej części (art. 505 § 2 KPC).
                  </p>
                </section>

                {/* SECTION 2 — Co komornik może zająć */}
                <section id="co-moze-zajac" className="mb-12 scroll-mt-32">
                  <h2
                    className="text-3xl md:text-4xl font-bold font-display mb-5"
                    style={{
                      fontFamily: "var(--font-display)",
                      color: "var(--color-text-primary)",
                    }}
                  >
                    Co komornik może zająć
                  </h2>
                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Katalog sposobów egzekucji jest bogaty. W praktyce komornik sięga przede wszystkim po te źródła, do których ma najłatwiejszy dostęp — wynagrodzenie, rachunek bankowy, świadczenia ZUS. Dopiero w dalszej kolejności ruchomości i nieruchomości. Każdy ze sposobów ma własny reżim prawny i ograniczenia.
                  </p>

                  <ul className="space-y-2.5 mb-5">
                    {[
                      {
                        label: "Wynagrodzenie za pracę (art. 881 KPC w zw. z art. 87 KP)",
                        desc: "Zajęcie u pracodawcy. Pracodawca nie wypłaca dłużnikowi zajętej części wynagrodzenia (ponad część wolną od zajęcia), lecz przekazuje ją wierzycielowi albo komornikowi (art. 881 § 3 KPC). Zajęcie dotyczy także wynagrodzenia za prace zlecone oraz nagród i premii przysługujących za okres zatrudnienia (art. 881 § 2 KPC).",
                      },
                      {
                        label: "Rachunek bankowy (art. 889 KPC)",
                        desc: "Komornik przesyła do banku zawiadomienie o zajęciu; bank nie dokonuje wypłat z rachunku bez zgody komornika do wysokości zajętej wierzytelności (art. 889 § 1 KPC). Środki wolne od zajęcia określa art. 54 Prawa bankowego (patrz niżej).",
                      },
                      {
                        label: "Ruchomości (art. 845 KPC)",
                        desc: "Samochód, sprzęt AGD/RTV, wyposażenie firmy, zapasy handlowe. Komornik sporządza protokół zajęcia; zajęte rzeczy co do zasady pozostają pod dozorem osoby, u której je zajęto, a z ważnych przyczyn komornik może oddać je pod dozór innej osoby (art. 855 § 1 KPC).",
                      },
                      {
                        label: "Nieruchomość (art. 921 i nast. KPC)",
                        desc: "Mieszkanie, dom, działka. Egzekucja wieloetapowa: opis i oszacowanie, licytacja, przysądzenie własności. Cena wywołania na pierwszej licytacji wynosi trzy czwarte sumy oszacowania (art. 965 KPC).",
                      },
                      {
                        label: "Inne prawa majątkowe (art. 896 i 910 KPC)",
                        desc: "Wierzytelności przysługujące dłużnikowi od osób trzecich (art. 896 KPC), udziały w spółce z o.o. i akcje (art. 911³ KPC), inne prawa majątkowe (art. 910 KPC).",
                      },
                      {
                        label: "Emerytura i renta (art. 139-141 ustawy o emeryturach i rentach z FUS)",
                        desc: "Zajęcie u organu rentowego (ZUS). Odrębne reguły kwoty wolnej i maksymalnego potrącenia: do 25% świadczenia przy innych egzekwowanych należnościach niż alimentacyjne i do 60% przy alimentach (art. 140 ust. 1 pkt 1 i 3 ustawy).",
                      },
                    ].map((item, i) => (
                      <li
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
                          <span
                            className="text-sm ml-2"
                            style={{ color: "var(--color-text-muted)" }}
                          >
                            — {item.desc}
                          </span>
                        </div>
                      </li>
                    ))}
                  </ul>

                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Wierzyciel może wskazać wybrane przez siebie sposoby egzekucji (art. 799 § 1 KPC), a komornik — w ramach poszukiwania majątku (art. 801 KPC) — może żądać informacji o stanie majątkowym dłużnika m.in. od organów podatkowych, organów rentowych, banków i biur informacji gospodarczej (art. 761 § 1¹ KPC).
                  </p>

                  <p
                    className="text-base leading-relaxed"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    <strong>Przykład poglądowy (postać fikcyjna).</strong> Pani Anna, prowadząca jednoosobową działalność, dostała jednocześnie zajęcie rachunku firmowego, prywatnego i wynagrodzenia za zlecenia. Taka kumulacja bywa możliwa, ale nie jest dowolna — dla wynagrodzenia i dla rachunku bankowego obowiązują odrębne przepisy o części wolnej od zajęcia (art. 87¹ KP i art. 54 ust. 1 Prawa bankowego), a organ egzekucyjny stosuje sposób egzekucji najmniej uciążliwy dla dłużnika (art. 799 § 1 KPC). Dłużnik może zwrócić się do komornika o ustalenie prawidłowej części wolnej od zajęcia, a w razie odmowy złożyć skargę na czynności komornika.
                  </p>
                </section>

                {/* SECTION 3 — Kwoty wolne od egzekucji 2026 */}
                <section id="kwoty-wolne" className="mb-12 scroll-mt-32">
                  <h2
                    className="text-3xl md:text-4xl font-bold font-display mb-5"
                    style={{
                      fontFamily: "var(--font-display)",
                      color: "var(--color-text-primary)",
                    }}
                  >
                    Kwoty wolne od egzekucji 2026
                  </h2>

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
                        Zasada: pensja jest chroniona „u źródła”
                      </p>
                      <p
                        className="text-sm leading-relaxed"
                        style={{ color: "var(--color-text-secondary)" }}
                      >
                        Pracodawca (albo bank, ZUS) sam odlicza kwotę wolną — nie musisz o to wnioskować. Ale jeśli widzisz, że potrącono zbyt wiele, masz 7 dni na skargę na czynności komornika.
                      </p>
                    </div>
                  </div>

                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    <strong>Wynagrodzenie za pracę — art. 87¹ KP.</strong> Przy zobowiązaniach niealimentacyjnych wolna od potrąceń jest kwota <em>minimalnego wynagrodzenia</em> za pracę, przysługującego pracownikom zatrudnionym w pełnym wymiarze czasu pracy, po odliczeniu składek na ubezpieczenia społeczne, zaliczki na podatek dochodowy i wpłat do pracowniczego planu kapitałowego (przy niepełnym wymiarze czasu pracy kwota ta zmniejsza się proporcjonalnie — art. 87¹ § 2 KP). Wysokość minimalnego wynagrodzenia jest ustalana na podstawie odrębnych przepisów — sprawdź aktualną kwotę w obowiązującym rozporządzeniu. Maksymalne potrącenie przy innych należnościach niż alimentacyjne to połowa wynagrodzenia (art. 87 § 3 pkt 2 KP).
                  </p>
                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Przy <strong>alimentach</strong> (art. 87 § 3 pkt 1 KP) reżim jest surowszy: można potrącić do trzech piątych (60%) wynagrodzenia, a kwota wolna z art. 87¹ § 1 pkt 1 KP dotyczy należności innych niż świadczenia alimentacyjne. Przepisy art. 87 i 87¹ KP stosuje się odpowiednio do wszystkich świadczeń powtarzających się, których celem jest zapewnienie utrzymania albo stanowiących jedyne źródło dochodu dłużnika będącego osobą fizyczną (art. 833 § 2¹ KPC).
                  </p>
                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    <strong>Rachunek bankowy.</strong> Środki na rachunkach oszczędnościowych, oszczędnościowo-rozliczeniowych i terminowych lokatach oszczędnościowych jednej osoby, niezależnie od liczby zawartych umów, są wolne od zajęcia w każdym miesiącu kalendarzowym, w którym obowiązuje zajęcie, do wysokości 75% minimalnego wynagrodzenia za pracę (art. 54 ust. 1 Prawa bankowego). Aktualną wysokość minimalnego wynagrodzenia ustala się na podstawie odrębnych przepisów. Jest to „koszyk miesięczny” — dotyczy każdego miesiąca, w którym obowiązuje zajęcie.
                  </p>

                  <p
                    className="text-base leading-relaxed mb-3"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    <strong>Świadczenia całkowicie wyłączone (art. 833 § 6 KPC):</strong>
                  </p>
                  <ul className="space-y-2.5 mb-4">
                    {[
                      {
                        label: "Świadczenie wychowawcze 500+/800+",
                        desc: "Świadczenie wychowawcze nie podlega egzekucji (art. 833 § 6 KPC); środki z tego świadczenia na rachunkach oszczędnościowych i oszczędnościowo-rozliczeniowych są wolne od zajęcia (art. 54a Prawa bankowego).",
                      },
                      {
                        label: "Zasiłki rodzinne, pielęgnacyjny, dodatek mieszkaniowy",
                        desc: "Świadczenia rodzinne, dodatki rodzinne i pielęgnacyjne nie podlegają egzekucji (art. 833 § 6 KPC), podobnie jak dodatki mieszkaniowe (art. 833 § 8 KPC). Środki ze świadczeń z art. 833 § 6 KPC na rachunkach oszczędnościowych i oszczędnościowo-rozliczeniowych są wolne od zajęcia (art. 54a Prawa bankowego).",
                      },
                      {
                        label: "Świadczenia z pomocy społecznej",
                        desc: "Świadczenia z pomocy społecznej (np. zasiłki stałe, okresowe, celowe) nie podlegają egzekucji (art. 833 § 6 KPC).",
                      },
                      {
                        label: "Alimenty otrzymywane (nie: płacone)",
                        desc: "Świadczenia alimentacyjne nie podlegają egzekucji (art. 833 § 6 KPC) — dotyczy to także alimentów, które dłużnik otrzymuje na dziecko.",
                      },
                    ].map((item, i) => (
                      <li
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
                          <span
                            className="text-sm ml-2"
                            style={{ color: "var(--color-text-muted)" }}
                          >
                            — {item.desc}
                          </span>
                        </div>
                      </li>
                    ))}
                  </ul>

                  <p
                    className="text-base leading-relaxed"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    <strong>Emerytura i renta.</strong> Zgodnie z art. 140 ust. 1 ustawy o emeryturach i rentach z FUS potrącenia mogą być dokonywane do wysokości 60% świadczenia przy należnościach alimentacyjnych i do 25% przy innych egzekwowanych należnościach (z zastrzeżeniem odrębnych granic dla pozostałych kategorii należności). Kwotę emerytury i renty wolną od egzekucji i potrąceń określa art. 141 ust. 1 tej ustawy — kwoty te podlegają corocznej waloryzacji od 1 marca, a aktualną wysokość ogłasza Prezes ZUS komunikatem w Monitorze Polskim.
                  </p>
                </section>

                {/* CTA BOX - IN-ARTICLE */}
                <section className="mb-12">
                  <div
                    className="rounded-2xl p-8 border-2"
                    style={{
                      background: "var(--color-bg-hero)",
                      borderColor: "var(--color-brand-gold)",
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
                        Nie zostawaj sam z komornikiem
                      </span>
                    </div>
                    <h3
                      className="text-2xl font-bold mb-3 leading-snug"
                      style={{
                        fontFamily: "var(--font-display)",
                        color: "var(--color-text-light)",
                      }}
                    >
                      Potrzebujesz pomocy w sprawie egzekucyjnej?
                    </h3>
                    <p
                      className="text-base leading-relaxed mb-5"
                      style={{ color: "var(--color-text-light-secondary)" }}
                    >
                      Przygotujemy skargę na czynności komornika, wniosek o umorzenie egzekucji lub powództwo przeciwegzekucyjne — od {NAJTANSZY_PAKIET.price} zł netto. Opiszesz sytuację, wgrasz zawiadomienia od komornika, a my dostarczymy gotowe pismo z podstawami prawnymi.
                    </p>
                    <Link
                      href="/zgloszenie?topic=windykacja&podtyp=komornik"
                      className="inline-flex items-center gap-2 px-7 py-3.5 rounded-[var(--radius-button)] font-semibold text-white text-sm transition-all hover:scale-[1.02]"
                      style={{ background: "var(--color-brand-gold-dark)" }}
                    >
                      Złóż sprawę online — od {NAJTANSZY_PAKIET.price} zł netto
                      <ArrowRight size={16} />
                    </Link>
                  </div>
                </section>

                {/* SECTION 4 — Czego komornik NIE może zająć */}
                <section id="czego-nie-moze" className="mb-12 scroll-mt-32">
                  <h2
                    className="text-3xl md:text-4xl font-bold font-display mb-5"
                    style={{
                      fontFamily: "var(--font-display)",
                      color: "var(--color-text-primary)",
                    }}
                  >
                    Czego komornik NIE może zająć
                  </h2>
                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Artykuł 829 KPC zawiera katalog przedmiotów wyłączonych z egzekucji. Zrozumienie tego przepisu jest kluczowe: wielu dłużników nie zdaje sobie sprawy, że komornik nie ma prawa zabrać lodówki, łóżka ani narzędzi pracy. Jeśli to zrobi — masz podstawę do skargi na czynności.
                  </p>

                  <ul className="space-y-2.5 mb-5">
                    {[
                      "Przedmioty urządzenia domowego niezbędne dla dłużnika i jego domowników, w szczególności lodówka, pralka, odkurzacz, piekarnik lub kuchenka mikrofalowa, płyta grzewcza, łóżka, stół i krzesła — w liczbie niezbędnej dla dłużnika i jego domowników, chyba że ich wartość znacznie przekracza przeciętną wartość nowych przedmiotów danego rodzaju (art. 829 pkt 1 KPC).",
                      "Pościel, bielizna i ubranie codzienne — w liczbie niezbędnej dla dłużnika i jego domowników, a także ubranie niezbędne do pełnienia służby lub wykonywania zawodu (art. 829 pkt 1¹ KPC).",
                      "Zapasy żywności i opału niezbędne na okres jednego miesiąca (art. 829 pkt 2 KPC).",
                      "Jedna krowa lub dwie kozy albo trzy owce potrzebne do wyżywienia dłużnika i będących na jego utrzymaniu członków jego rodziny, wraz z zapasem paszy i ściółki do najbliższych zbiorów (art. 829 pkt 3 KPC).",
                      "Narzędzia i inne przedmioty niezbędne do osobistej pracy zarobkowej dłużnika, a także surowce niezbędne do produkcji na okres jednego tygodnia — z wyłączeniem pojazdów mechanicznych (art. 829 pkt 4 KPC).",
                      "Przedmioty niezbędne do nauki, papiery osobiste, odznaczenia i przedmioty służące do wykonywania praktyk religijnych oraz przedmioty codziennego użytku, które mogą być sprzedane tylko znacznie poniżej ich wartości, a dla dłużnika mają znaczną wartość użytkową (art. 829 pkt 6 KPC).",
                      "Przedmioty niezbędne ze względu na niepełnosprawność dłużnika lub członków jego rodziny (art. 829 pkt 9 KPC).",
                      "U dłużnika pobierającego periodyczną stałą płacę — pieniądze w kwocie odpowiadającej niepodlegającej egzekucji części płacy za czas do najbliższego terminu wypłaty, a u dłużnika nieotrzymującego stałej płacy lub będącego osobą fizyczną wykonującą działalność gospodarczą — pieniądze niezbędne dla niego i jego rodziny na utrzymanie przez dwa tygodnie (art. 829 pkt 5 KPC).",
                    ].map((item, i) => (
                      <li key={i} className="flex items-start gap-2.5">
                        <Shield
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

                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    <strong>Narzędzia pracy — granica interpretacyjna.</strong> Ochronie podlegają „narzędzia i inne przedmioty niezbędne do osobistej pracy zarobkowej dłużnika” (art. 829 pkt 4 KPC). Laptop grafika, aparat fotografa czy profesjonalna maszyna do szycia krawcowej mogą być objęte ochroną, jeżeli są rzeczywiście niezbędne do osobistej pracy zarobkowej dłużnika — decyduje konkretna sytuacja. Przepis wyłącza jednak z tej ochrony pojazdy mechaniczne.
                  </p>

                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    <strong>Art. 833 § 6 KPC — świadczenia niepodlegające egzekucji.</strong> Nie podlegają egzekucji m.in. świadczenia alimentacyjne, świadczenia pieniężne wypłacane w przypadku bezskuteczności egzekucji alimentów, świadczenia rodzinne, dodatki rodzinne, pielęgnacyjne, świadczenia z pomocy społecznej i świadczenie wychowawcze (500+/800+). Środki z tych świadczeń zgromadzone na rachunkach oszczędnościowych i oszczędnościowo-rozliczeniowych są wolne od zajęcia (art. 54a Prawa bankowego).
                  </p>

                  <p
                    className="text-base leading-relaxed"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    <strong>Przykład poglądowy (postać fikcyjna).</strong> Pan Tomasz prowadzący warsztat samochodowy dostał zajęcie komornicze na wszystkie narzędzia — od podnośników po klucze dynamometryczne. Dłużnik może wnieść skargę na czynności komornika z art. 767 KPC, wskazując art. 829 pkt 4 KPC i dokumentując, że narzędzia są niezbędne do jego osobistej pracy zarobkowej. Jeżeli sąd uwzględni skargę, zajęcie narzędzi może zostać uchylone, a egzekucja skierowana do innych składników majątku.
                  </p>
                </section>

                {/* SECTION 5 — Przedawnienie */}
                <section id="przedawnienie" className="mb-12 scroll-mt-32">
                  <h2
                    className="text-3xl md:text-4xl font-bold font-display mb-5"
                    style={{
                      fontFamily: "var(--font-display)",
                      color: "var(--color-text-primary)",
                    }}
                  >
                    Jak sprawdzić, czy roszczenie nie jest przedawnione
                  </h2>
                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Przedawnienie to jeden z najważniejszych zarzutów w rękach dłużnika. Po upływie terminu przedawnienia dłużnik może uchylić się od zaspokojenia roszczenia (art. 117 § 2 KC), a roszczenia przysługującego przeciwko konsumentowi nie można już dochodzić (art. 117 § 2¹ KC). W postępowaniu egzekucyjnym przedawnienie ma jednak znaczenie w ograniczonym zakresie (art. 797 § 1¹ i art. 825 pkt 1¹ KPC), a co do zasady zarzut podnosi się w powództwie przeciwegzekucyjnym (art. 840 § 1 pkt 2 KPC).
                  </p>

                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    <strong>Podstawowe terminy (art. 118 KC):</strong>
                  </p>
                  <ul className="space-y-2.5 mb-4">
                    {[
                      {
                        label: "6 lat — zasada ogólna",
                        desc: "Dla roszczeń majątkowych. Termin upływa z końcem roku kalendarzowego.",
                      },
                      {
                        label: "3 lata — świadczenia okresowe i związane z działalnością gospodarczą",
                        desc: "Np. czynsze oraz roszczenia przedsiębiorców związane z prowadzoną działalnością (art. 118 KC) — przedawnienie trzyletnie.",
                      },
                      {
                        label: "6 lat — roszczenia stwierdzone wyrokiem (art. 125 § 1 KC)",
                        desc: "Roszczenie stwierdzone prawomocnym orzeczeniem sądu (np. wyrokiem lub nakazem zapłaty, który się uprawomocnił) albo ugodą zawartą przed sądem przedawnia się z upływem sześciu lat.",
                      },
                      {
                        label: "3 lata — świadczenia okresowe po wyroku",
                        desc: "Jeżeli roszczenie stwierdzone w ten sposób obejmuje świadczenia okresowe, roszczenie o świadczenie okresowe należne w przyszłości przedawnia się z upływem trzech lat (art. 125 § 1 KC).",
                      },
                    ].map((item, i) => (
                      <li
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
                          <span
                            className="text-sm ml-2"
                            style={{ color: "var(--color-text-muted)" }}
                          >
                            — {item.desc}
                          </span>
                        </div>
                      </li>
                    ))}
                  </ul>

                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    <strong>Bieg przedawnienia po egzekucji.</strong> Wszczęcie egzekucji przerywa bieg przedawnienia (art. 123 § 1 pkt 1 KC). Po przerwaniu przez czynność w postępowaniu przed organem egzekucyjnym przedawnienie nie biegnie na nowo, dopóki postępowanie nie zostanie zakończone (art. 124 § 2 KC), a po jego zakończeniu biegnie na nowo (art. 124 § 1 KC). Skutki umorzenia egzekucji (w szczególności na wniosek wierzyciela albo z powodu jego bezczynności) dla biegu przedawnienia bywają różnie oceniane w orzecznictwie — przed podniesieniem zarzutu sprawdź aktualną linię orzeczniczą.
                  </p>

                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    <strong>Jak to wykorzystać?</strong> Jeżeli dłużnik zorientuje się, że roszczenie jest przedawnione, ma dwie drogi:
                  </p>
                  <ul className="space-y-2.5 mb-4">
                    {[
                      {
                        label: "Wniosek o umorzenie egzekucji — art. 825 pkt 1¹ KPC",
                        desc: "Składany do komornika przez dłużnika, jeżeli przed dniem złożenia wniosku o wszczęcie egzekucji roszczenie objęte tytułem wykonawczym uległo przedawnieniu, a wierzyciel nie wykaże dokumentem urzędowym lub prywatnym, że przed tym dniem nastąpiło zdarzenie, wskutek którego bieg terminu przedawnienia został przerwany.",
                      },
                      {
                        label: "Powództwo opozycyjne — art. 840 § 1 pkt 2 KPC",
                        desc: "Wnosi się do sądu rzeczowo właściwego, w którego okręgu prowadzi się egzekucję (art. 843 § 1 KPC). Żądanie: pozbawienie tytułu wykonawczego wykonalności z powodu przedawnienia. Opłata od pozwu zależy od wartości przedmiotu sporu (art. 13 i 13c ustawy o kosztach sądowych w sprawach cywilnych).",
                      },
                    ].map((item, i) => (
                      <li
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
                          <span
                            className="text-sm ml-2"
                            style={{ color: "var(--color-text-muted)" }}
                          >
                            — {item.desc}
                          </span>
                        </div>
                      </li>
                    ))}
                  </ul>

                  <p
                    className="text-base leading-relaxed"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    <strong>Przykład poglądowy (postać fikcyjna).</strong> Pani Joanna z Poznania dostała w 2026 r. zawiadomienie o egzekucji z nakazu zapłaty z 2012 r. Egzekucja była już dwukrotnie wszczynana i umarzana na wniosek wierzyciela w 2015 i 2019 r. Dłużniczka może rozważyć powództwo przeciwegzekucyjne z art. 840 § 1 pkt 2 KPC, powołując się na przedawnienie; o jego powodzeniu zdecyduje ustalenie, czy i kiedy bieg przedawnienia został przerwany oraz od kiedy biegnie na nowo (art. 123–124 KC).
                  </p>
                </section>

                {/* SECTION 6 — Skarga na czynności komornika */}
                <section id="skarga" className="mb-12 scroll-mt-32">
                  <h2
                    className="text-3xl md:text-4xl font-bold font-display mb-5"
                    style={{
                      fontFamily: "var(--font-display)",
                      color: "var(--color-text-primary)",
                    }}
                  >
                    Skarga na czynności komornika — art. 767 KPC
                  </h2>
                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Skarga na czynności komornika to podstawowy środek zaskarżenia w postępowaniu egzekucyjnym. Służy zarówno dłużnikowi, wierzycielowi, jak i osobom trzecim, których prawa zostały naruszone. Zasady:
                  </p>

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
                        Termin: 7 dni — liczy się każdy dzień
                      </p>
                      <p
                        className="text-sm leading-relaxed"
                        style={{ color: "var(--color-text-secondary)" }}
                      >
                        Liczysz od dnia dokonania czynności, gdy byłeś przy niej obecny lub zawiadomiony o jej terminie; w innych przypadkach — od dnia zawiadomienia o dokonaniu czynności, a w braku zawiadomienia — od dnia powzięcia wiadomości o niej (art. 767 § 4 KPC). Spóźnienie zwykle oznacza utratę prawa do skargi. Wyjątkowo można wnioskować o przywrócenie terminu (art. 168 KPC) — ale tylko w uzasadnionych przypadkach.
                      </p>
                    </div>
                  </div>

                  <ul className="space-y-2.5 mb-5">
                    {[
                      {
                        label: "Właściwy sąd",
                        desc: "Skargę rozpoznaje sąd rejonowy właściwy ze względu na siedzibę kancelarii komornika (art. 767 § 1 KPC), ale wnosi się ją do komornika, który dokonał zaskarżonej czynności (art. 767 § 5 KPC). Komornik w terminie trzech dni od otrzymania skargi sporządza uzasadnienie i przekazuje ją sądowi wraz z aktami, chyba że skargę w całości uwzględnia.",
                      },
                      {
                        label: "Opłata sądowa",
                        desc: "50 zł (art. 25 ust. 1 ustawy o kosztach sądowych w sprawach cywilnych). Dowód uiszczenia dołącza się do skargi.",
                      },
                      {
                        label: "Termin rozpoznania",
                        desc: "Sąd rozpoznaje skargę w terminie tygodniowym od dnia jej wpływu do sądu (art. 767² § 1 KPC). Wniesienie skargi nie wstrzymuje postępowania egzekucyjnego ani wykonania zaskarżonej czynności, chyba że sąd zawiesi postępowanie lub wstrzyma dokonanie czynności (art. 767² § 2 KPC).",
                      },
                      {
                        label: "Co można skarżyć",
                        desc: "Czynności komornika, a także zaniechanie przez komornika dokonania czynności (art. 767 § 1 KPC): np. zajęcie przedmiotu wyłączonego z egzekucji, nieprawidłowe wyliczenie części wolnej od zajęcia, błędne doręczenie, wadliwą licytację.",
                      },
                      {
                        label: "Treść skargi",
                        desc: "Skarga powinna czynić zadość wymaganiom pisma procesowego oraz określać zaskarżoną czynność (lub czynność, której zaniechano), jak również wniosek o zmianę, uchylenie lub dokonanie czynności wraz z uzasadnieniem (art. 767 § 3 KPC). Może być wniesiona na urzędowym formularzu (art. 767 § 3¹ KPC).",
                      },
                    ].map((item, i) => (
                      <li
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
                          <span
                            className="text-sm ml-2"
                            style={{ color: "var(--color-text-muted)" }}
                          >
                            — {item.desc}
                          </span>
                        </div>
                      </li>
                    ))}
                  </ul>

                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    <strong>Co NIE podlega skardze.</strong> Skarga nie przysługuje na zarządzenie komornika o wezwaniu do usunięcia braków pisma, na zawiadomienie o terminie czynności oraz na uiszczenie przez komornika podatku od towarów i usług (art. 767 § 1¹ KPC). Nie przysługuje też tam, gdzie ustawa przewiduje inny środek zaskarżenia (art. 767 § 1 KPC).
                  </p>

                  <p
                    className="text-base leading-relaxed"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    <strong>Przykład poglądowy (postać fikcyjna).</strong> Pan Maciej otrzymał zajęcie samochodu potrzebnego mu jako dojazdu do pracy — pojazdu wartego 8 tys. zł przy długu 3 tys. zł. W skardze na czynności komornika można powołać się na zasadę, że organ egzekucyjny stosuje sposób egzekucji najmniej uciążliwy dla dłużnika (art. 799 § 1 KPC), a nie zajmuje więcej ruchomości, niż potrzeba do zaspokojenia należności i kosztów egzekucyjnych (art. 845 § 3 KPC).
                  </p>
                </section>

                {/* SECTION 7 — Powództwa przeciwegzekucyjne */}
                <section id="powodztwa" className="mb-12 scroll-mt-32">
                  <h2
                    className="text-3xl md:text-4xl font-bold font-display mb-5"
                    style={{
                      fontFamily: "var(--font-display)",
                      color: "var(--color-text-primary)",
                    }}
                  >
                    Powództwa przeciwegzekucyjne
                  </h2>
                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Gdy skarga na czynności to za mało, a sam tytuł wykonawczy jest problematyczny, sięgamy po poważniejsze narzędzia — powództwa przeciwegzekucyjne. KPC przewiduje powództwo o pozbawienie tytułu wykonawczego wykonalności (art. 840), powództwo osoby trzeciej o zwolnienie zajętego przedmiotu od egzekucji (art. 841) oraz szczególny wariant powództwa opozycyjnego dla małżonka (art. 840 § 1 pkt 3), każde z inną funkcją.
                  </p>

                  <div className="space-y-5 mb-5">
                    {[
                      {
                        num: "01",
                        title: "Powództwo opozycyjne (przeciwegzekucyjne)",
                        desc: "Dłużnik może w drodze powództwa żądać pozbawienia tytułu wykonawczego wykonalności w całości lub części albo jego ograniczenia, jeżeli: (1) przeczy zdarzeniom, na których oparto wydanie klauzuli wykonalności, (2) po powstaniu tytułu egzekucyjnego nastąpiło zdarzenie, wskutek którego zobowiązanie wygasło albo nie może być egzekwowane; gdy tytułem jest orzeczenie sądowe, powództwo można oprzeć także na zdarzeniach, które nastąpiły po zamknięciu rozprawy, oraz na zarzucie potrącenia, (3) małżonek, przeciwko któremu sąd nadał klauzulę wykonalności na podstawie art. 787 KPC, wykaże, że egzekwowane świadczenie wierzycielowi nie należy się (art. 840 § 1 KPC).",
                      },
                      {
                        num: "02",
                        title: "Powództwo ekscydencyjne (ekskludencyjne)",
                        desc: "Środek osoby trzeciej. Osoba trzecia może w drodze powództwa żądać zwolnienia zajętego przedmiotu od egzekucji, jeżeli skierowanie do niego egzekucji narusza jej prawa (art. 841 § 1 KPC). Powództwo można wnieść w terminie miesiąca od dnia dowiedzenia się o naruszeniu prawa, chyba że inny termin jest przewidziany w przepisach odrębnych (art. 841 § 3 KPC). Przykład: żona dłużnika, której samochód stanowi jej majątek osobisty (nabyty przed powstaniem wspólności ustawowej — art. 33 pkt 1 KRO), a został zajęty u męża.",
                      },
                      {
                        num: "03",
                        title: "Powództwo małżonka dłużnika (art. 840 § 1 pkt 3 KPC)",
                        desc: "Małżonek, przeciwko któremu sąd nadał klauzulę wykonalności na podstawie art. 787 KPC, może wykazać, że egzekwowane świadczenie wierzycielowi nie należy się. Przysługują mu zarzuty nie tylko z własnego prawa, lecz także zarzuty, których jego małżonek wcześniej nie mógł podnieść.",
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

                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    <strong>Opłata sądowa:</strong> zależy od wartości przedmiotu sporu (art. 13 ustawy o kosztach sądowych w sprawach cywilnych); w sprawach o pozbawienie tytułu wykonawczego wykonalności i o zwolnienie zajętego przedmiotu od egzekucji przy wartości przekraczającej 40 000 zł pobiera się opłatę stałą w kwocie 2000 zł (art. 13c tej ustawy). W pozwie należy przytoczyć wszystkie zarzuty, jakie można było wówczas zgłosić, pod rygorem utraty prawa korzystania z nich w dalszym postępowaniu (art. 843 § 3 KPC). Zawieszenia egzekucji na wniosek dłużnika można żądać m.in., gdy sąd wstrzymał wykonanie tytułu wykonawczego albo dłużnik złożył zabezpieczenie (art. 820 § 2 KPC) — warto rozważyć taki wniosek od razu w pozwie.
                  </p>

                  <p
                    className="text-base leading-relaxed"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    <strong>Różnica między skargą a powództwem.</strong> Skargę wnosi się na konkretną czynność komornika (zajął za dużo, zajął rzecz wyłączoną, źle wyliczył kwotę). Powództwo opozycyjne godzi w sam tytuł wykonawczy — twierdzi, że obowiązku już nie ma albo nigdy nie było. Skarga: tanio (50 zł) i szybko. Powództwo: drożej, dłużej, ale rozstrzyga merytorycznie.
                  </p>
                </section>

                {/* SECTION 8 — Zawieszenie i umorzenie egzekucji */}
                <section id="zawieszenie-umorzenie" className="mb-12 scroll-mt-32">
                  <h2
                    className="text-3xl md:text-4xl font-bold font-display mb-5"
                    style={{
                      fontFamily: "var(--font-display)",
                      color: "var(--color-text-primary)",
                    }}
                  >
                    Zawieszenie i umorzenie egzekucji
                  </h2>
                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Zawieszenie (art. 818–821 KPC) to „pauza” w postępowaniu egzekucyjnym. Umorzenie (art. 824–825 KPC) kończy postępowanie i powoduje uchylenie dokonanych czynności egzekucyjnych, lecz nie pozbawia wierzyciela możności wszczęcia ponownej egzekucji, chyba że z innych przyczyn egzekucja jest niedopuszczalna (art. 826 § 1 KPC). Skutki są różne.
                  </p>

                  <p
                    className="text-base leading-relaxed mb-3"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    <strong>Zawieszenie — typowe podstawy:</strong>
                  </p>
                  <ul className="space-y-2.5 mb-4">
                    {[
                      "Na wniosek wierzyciela (art. 820 § 1 KPC), chyba że wniosek zmierza jedynie do przedłużenia postępowania — wierzyciel wstrzymuje egzekucję, często podczas negocjacji ugody.",
                      "Na wniosek dłużnika — gdy sąd zawiesił natychmiastową wykonalność tytułu lub wstrzymał jego wykonanie albo dłużnik złożył zabezpieczenie konieczne według orzeczenia sądowego do zwolnienia go od egzekucji (art. 820 § 2 KPC).",
                      "Z urzędu — m.in. gdy okaże się, że wierzyciel lub dłużnik nie ma zdolności procesowej ani przedstawiciela ustawowego (art. 818 § 1 KPC) albo w razie śmierci wierzyciela lub dłużnika (art. 819 § 1 KPC).",
                      "Na wniosek, przez sąd — jeżeli złożono skargę na czynności komornika lub zażalenie na postanowienie sądu; sąd może uzależnić zawieszenie od złożenia przez dłużnika zabezpieczenia (art. 821 § 1 KPC).",
                    ].map((item, i) => (
                      <li key={i} className="flex items-start gap-2.5">
                        <AlertTriangle
                          size={16}
                          className="shrink-0 mt-0.5"
                          style={{ color: "var(--color-brand-gold)" }}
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

                  <p
                    className="text-base leading-relaxed mb-3"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    <strong>Umorzenie — kluczowe podstawy (art. 824–825 KPC):</strong>
                  </p>
                  <ul className="space-y-2.5 mb-4">
                    {[
                      {
                        label: "Art. 824 § 1 pkt 1 KPC",
                        desc: "Z urzędu, jeżeli okaże się, że egzekucja nie należy do organów sądowych.",
                      },
                      {
                        label: "Art. 824 § 1 pkt 2 KPC",
                        desc: "Z urzędu, jeżeli wierzyciel lub dłużnik nie ma zdolności sądowej albo gdy egzekucja ze względu na jej przedmiot lub na osobę dłużnika jest niedopuszczalna.",
                      },
                      {
                        label: "Art. 824 § 1 pkt 3 KPC",
                        desc: "Z urzędu, jeżeli jest oczywiste, że z egzekucji nie uzyska się sumy wyższej od kosztów egzekucyjnych.",
                      },
                      {
                        label: "Art. 824 § 1 pkt 4 KPC",
                        desc: "Z urzędu, jeżeli wierzyciel w ciągu sześciu miesięcy nie dokonał czynności potrzebnej do dalszego prowadzenia postępowania lub nie zażądał podjęcia zawieszonego postępowania.",
                      },
                      {
                        label: "Art. 825 pkt 1 KPC",
                        desc: "Na żądanie wierzyciela (np. po zawarciu ugody). Skutki takiego umorzenia dla biegu przedawnienia bywają różnie oceniane w orzecznictwie — sprawdź aktualną linię orzeczniczą.",
                      },
                      {
                        label: "Art. 825 pkt 1¹ KPC",
                        desc: "Na żądanie dłużnika, jeżeli przed dniem złożenia wniosku o wszczęcie egzekucji roszczenie objęte tytułem wykonawczym uległo przedawnieniu, a wierzyciel nie wykaże dokumentem, że przed tym dniem nastąpiło zdarzenie przerywające bieg przedawnienia.",
                      },
                    ].map((item, i) => (
                      <li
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
                          <span
                            className="text-sm ml-2"
                            style={{ color: "var(--color-text-muted)" }}
                          >
                            — {item.desc}
                          </span>
                        </div>
                      </li>
                    ))}
                  </ul>

                  <p
                    className="text-base leading-relaxed"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    <strong>Umorzenie z powodu bezczynności wierzyciela — art. 824 § 1 pkt 4 KPC.</strong> Jeżeli wierzyciel w ciągu sześciu miesięcy nie dokona czynności potrzebnej do dalszego prowadzenia postępowania lub nie zażąda podjęcia zawieszonego postępowania, organ egzekucyjny umarza postępowanie z urzędu. Termin biegnie od dnia dokonania ostatniej czynności egzekucyjnej, a w razie zawieszenia postępowania — od dnia ustania przyczyny zawieszenia (art. 824 § 1¹ KPC). Warto monitorować, czy wierzyciel nie pozostaje bezczynny — skutki takiego umorzenia dla przedawnienia sprawdź w aktualnym orzecznictwie.
                  </p>
                </section>

                {/* SECTION 9 — Plan działania */}
                <section id="plan-dzialania" className="mb-12 scroll-mt-32">
                  <h2
                    className="text-3xl md:text-4xl font-bold font-display mb-6"
                    style={{
                      fontFamily: "var(--font-display)",
                      color: "var(--color-text-primary)",
                    }}
                  >
                    Co robić, gdy przychodzi zawiadomienie od komornika
                  </h2>

                  <div className="space-y-5">
                    {[
                      {
                        num: "01",
                        title: "Odbierz korespondencję",
                        desc: "Nieodbieranie listów nie chroni. Pismo awizowane i nieodebrane może zostać uznane za doręczone (art. 139 KPC), a wtedy terminy biegną. Czytaj dokładnie, sprawdź sygnaturę Km, datę czynności, wierzyciela i podstawę egzekucji (numer tytułu wykonawczego).",
                      },
                      {
                        num: "02",
                        title: "Ustal, co jest tytułem wykonawczym",
                        desc: "W zawiadomieniu od komornika powinien być wskazany tytuł. Jeśli nie pamiętasz sprawy — możesz zażądać od komornika wyjaśnień o stanie sprawy (art. 763 § 1 KPC) albo przejrzeć akta sprawy w sądzie, w której nadano klauzulę wykonalności (art. 9 § 1 KPC).",
                      },
                      {
                        num: "03",
                        title: "Sprawdź terminy — najważniejszy to 7 dni",
                        desc: "Od dnia dokonania czynności lub zawiadomienia o niej (zajęcia konta, rzeczy, wynagrodzenia — art. 767 § 4 KPC) biegnie 7-dniowy termin na skargę z art. 767 KPC. Zapisz datę na kalendarzu z dwudniowym buforem — jeśli masz wątpliwości, wnieś skargę prewencyjnie; braki formalne można uzupełnić (art. 767² § 1 KPC).",
                      },
                      {
                        num: "04",
                        title: "Zidentyfikuj kwoty wolne i świadczenia",
                        desc: "Jeśli na Twój rachunek wpływa 500+/800+, alimenty, zasiłek rodzinny, świadczenie z pomocy społecznej — złóż do komornika wniosek o zwolnienie tych świadczeń spod zajęcia. Dołącz decyzje i potwierdzenia. Komornik ma obowiązek je uwzględnić (art. 833 § 6 KPC).",
                      },
                      {
                        num: "05",
                        title: "Rozważ zarzut przedawnienia",
                        desc: "Sprawdź datę uprawomocnienia tytułu. Jeśli minęło 6 lat (art. 125 § 1 KC), a bieg przedawnienia nie został w tym czasie przerwany (np. czynnością w postępowaniu egzekucyjnym) — możesz mieć zarzut przedawnienia. Rozważ wniosek o umorzenie egzekucji z art. 825 pkt 1¹ KPC lub powództwo z art. 840 KPC.",
                      },
                      {
                        num: "06",
                        title: "Rozważ pomoc prawną",
                        desc: `W sprawach egzekucyjnych nawet kilka dni zwłoki kosztuje. Kancelaria pomocy prawnej online (e-kancelaria.app) w ~${MINUT_ANALIZY} przygotuje pismo dopasowane do Twojej sytuacji — od skargi na czynności po pełne powództwo przeciwegzekucyjne. Koszt zaczyna się od ${NAJTANSZY_PAKIET.price} zł netto.`,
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

                {/* SECTION 10 — Najczęstsze błędy dłużników */}
                <section id="bledy-dluznikow" className="mb-12 scroll-mt-32">
                  <h2
                    className="text-3xl md:text-4xl font-bold font-display mb-5"
                    style={{
                      fontFamily: "var(--font-display)",
                      color: "var(--color-text-primary)",
                    }}
                  >
                    Najczęstsze błędy dłużników
                  </h2>
                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Poniżej typowe błędy popełniane przez dłużników. Większość z nich można naprawić — ale łatwiej jest nie popełnić ich od razu.
                  </p>

                  <ul className="space-y-2.5 mb-5">
                    {[
                      {
                        label: "Ignorowanie korespondencji",
                        desc: "„Nie odbiorę — to nie będzie doręczone” to mit. Pismo awizowane i nieodebrane może zostać uznane za doręczone (art. 139 KPC). Każdy list z sądu i od komornika odbieraj, skanuj i zapisuj datę.",
                      },
                      {
                        label: "Przekroczenie 7-dniowego terminu na skargę",
                        desc: "Częsty błąd. „Zajmę się tym w przyszłym tygodniu” — i termin upływa. Po jego upływie skarga na daną czynność jest co do zasady spóźniona, a czynność pozostaje w mocy.",
                      },
                      {
                        label: "Rezygnacja z zarzutu przedawnienia",
                        desc: "Niektórzy dłużnicy, w przekonaniu, że „i tak muszą zapłacić”, nie podnoszą zarzutu przedawnienia. Tymczasem nawet wobec długu sprzed 10 lat przedawnienie może uwolnić z egzekucji — trzeba tylko aktywnie zgłosić.",
                      },
                      {
                        label: "Spłata długu bez potwierdzenia i rozliczenia",
                        desc: "Płacenie wierzycielowi z pominięciem komornika samo przez się nie kończy egzekucji. Wpłaty kieruj bezpośrednio do komornika albo informuj go o wpłatach do wierzyciela i żądaj potwierdzenia rozliczenia.",
                      },
                      {
                        label: "Brak reakcji na zajęcie świadczeń chronionych",
                        desc: "Dłużnik może nie wiedzieć, że świadczenie wychowawcze (500+/800+), świadczenia rodzinne czy alimenty są wyłączone z egzekucji (art. 833 § 6 KPC). Przy zajęciu rachunku składaj wniosek do komornika o zwolnienie tych świadczeń — z załączeniem decyzji.",
                      },
                      {
                        label: "Zawieranie ugód bez analizy skutków",
                        desc: "Ugoda z wierzycielem, uznanie długu albo wznowienie spłaty może przerwać bieg przedawnienia (art. 123 § 1 pkt 2 KC). Zanim uznasz dług — sprawdź, czy nie jest już przedawniony.",
                      },
                    ].map((item, i) => (
                      <li
                        key={i}
                        className="flex gap-3 p-4 rounded-xl border"
                        style={{
                          background: "var(--color-bg-surface)",
                          borderColor: "var(--color-border-subtle)",
                        }}
                      >
                        <AlertTriangle
                          size={18}
                          className="shrink-0 mt-0.5"
                          style={{ color: "var(--color-brand-gold)" }}
                        />
                        <div>
                          <span
                            className="font-semibold text-sm"
                            style={{ color: "var(--color-text-primary)" }}
                          >
                            {item.label}
                          </span>
                          <span
                            className="text-sm ml-2"
                            style={{ color: "var(--color-text-muted)" }}
                          >
                            — {item.desc}
                          </span>
                        </div>
                      </li>
                    ))}
                  </ul>

                  <p
                    className="text-base leading-relaxed"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Egzekucja komornicza wydaje się nieuchronna, ale prawo daje dłużnikowi wiele narzędzi. Kluczem jest szybkość, świadomość terminów i znajomość przepisów — albo współpraca z kimś, kto je zna.
                  </p>
                </section>

                {/* FINAL CTA */}
                <section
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
                    W sprawach egzekucyjnych liczą się dni. Nasza platforma analizuje dokumenty otrzymane od komornika, weryfikuje terminy, bada przedawnienie i dobiera środek obrony — skargę z art. 767 KPC, wniosek o umorzenie z art. 824–825 KPC albo powództwo przeciwegzekucyjne z art. 840 KPC. Gotowe pismo dostaniesz w ~{MINUT_ANALIZY}.
                  </p>

                  <ul className="space-y-2.5 mb-7">
                    {[
                      "Analiza zawiadomienia od komornika i akt sprawy",
                      "Weryfikacja tytułu wykonawczego i klauzuli",
                      "Obliczenie terminów (7 dni, miesiąc, 6 lat przedawnienia)",
                      "Przygotowanie skargi na czynności komornika (art. 767 KPC)",
                      "Powództwo opozycyjne z art. 840 KPC lub ekscydencyjne z art. 841 KPC",
                      "Wniosek o umorzenie egzekucji (art. 824–825 KPC)",
                      "Wniosek o zwolnienie świadczeń chronionych (art. 833 § 6 KPC)",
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
                    href="/zgloszenie?topic=windykacja&podtyp=komornik"
                    className="inline-flex items-center gap-2 px-7 py-3.5 rounded-[var(--radius-button)] font-semibold text-white transition-colors shadow-md text-sm"
                    style={{ background: "var(--color-brand-primary)" }}
                  >
                    Przygotuj pismo egzekucyjne online
                    <ArrowRight size={16} />
                  </Link>
                  <p
                    className="text-xs mt-3"
                    style={{ color: "var(--color-text-muted)" }}
                  >
                    Analiza prawna od {NAJTANSZY_PAKIET.price} zł netto · Płatność po zapoznaniu się z wyceną
                  </p>
                </section>

                <AnimacjaMarki animacja={animacje.komornik} />
              </article>

              {/* ── SIDEBAR ──────────────────────────── */}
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
                        Zadbaj o swoją sprawę
                      </span>
                    </div>
                    <h3
                      className="text-xl font-bold mb-3 leading-snug"
                      style={{
                        fontFamily: "var(--font-display)",
                        color: "var(--color-text-light)",
                      }}
                    >
                      Skarga, umorzenie, powództwo — od {NAJTANSZY_PAKIET.price} zł netto
                    </h3>
                    <p
                      className="text-sm leading-relaxed mb-5"
                      style={{ color: "var(--color-text-light-secondary)" }}
                    >
                      Opisz sprawę, wgraj zawiadomienie od komornika. Dostaniesz gotowe pismo z podstawami prawnymi w ~{MINUT_ANALIZY}.
                    </p>
                    <Link
                      href="/zgloszenie?topic=windykacja&podtyp=komornik"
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
                          "Gotowe pismo do sądu / komornika",
                          "Weryfikacja przedawnienia",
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

        {/* ── FINAL CTA SECTION ───────────────────────────────── */}
        <section
          className="py-20 relative overflow-hidden"
          style={{ background: "var(--color-bg-hero)" }}
        >
          <div
            className="absolute -top-32 right-1/4 w-[500px] h-[400px] rounded-full pointer-events-none"
            style={{
              background:
                "radial-gradient(ellipse at center, rgba(174,138,56,0.08) 0%, transparent 70%)",
            }}
          />
          <div className="relative mx-auto max-w-[var(--container-wide)] px-6 text-center">
            <div
              className="inline-flex items-center gap-2 mb-6"
              style={{ color: "var(--color-brand-gold)" }}
            >
              <div
                className="w-8 h-px"
                style={{ background: "var(--color-brand-gold)" }}
              />
              <span className="text-xs font-bold uppercase tracking-[0.14em]">
                Działaj zanim upłynie termin
              </span>
              <div
                className="w-8 h-px"
                style={{ background: "var(--color-brand-gold)" }}
              />
            </div>

            <h2
              className="text-3xl md:text-5xl font-bold font-display mb-5 max-w-3xl mx-auto leading-tight"
              style={{
                fontFamily: "var(--font-display)",
                color: "var(--color-text-light)",
              }}
            >
              Komornik czeka nie będzie — a Ty masz tylko 7 dni
            </h2>
            <p
              className="text-lg max-w-2xl mx-auto mb-8 leading-relaxed"
              style={{ color: "var(--color-text-light-secondary)" }}
            >
              Skarga na czynności, wniosek o umorzenie, powództwo przeciwegzekucyjne. Gotowe pismo w ~{MINUT_ANALIZY}. Od {NAJTANSZY_PAKIET.price} zł netto.
            </p>

            <div className="flex flex-wrap justify-center gap-4">
              <Link
                href="/zgloszenie?topic=windykacja&podtyp=komornik"
                className="inline-flex items-center gap-2 px-8 py-4 rounded-[var(--radius-button)] font-semibold text-white transition-all hover:scale-[1.02] shadow-lg"
                style={{ background: "var(--color-brand-gold-dark)" }}
              >
                Złóż sprawę online
                <ArrowRight size={16} />
              </Link>
              <Link
                href="/porady"
                className="inline-flex items-center gap-2 px-8 py-4 rounded-[var(--radius-button)] font-semibold border-2 transition-all hover:bg-white/5"
                style={{
                  borderColor: "rgba(255,255,255,0.2)",
                  color: "var(--color-text-light)",
                }}
              >
                Więcej poradników
              </Link>
            </div>
          </div>
        </section>

        {/* ── RELATED ARTICLES ───────────────────────────────── */}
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

        <PomocPrawnaWMiescie kategoria="windykacja" />
        <SekcjaFaq pytania={faqSchema.mainEntity} />
      </main>
      <ZastrzezeniePrawne />
      <PrzepisyPoradnika slug="egzekucja-komornicza-w-pigulce" />
      <Footer />
    </>
  );
}
