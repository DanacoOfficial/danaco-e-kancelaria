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
import { breadcrumbSchema } from "@/lib/schema";
import PomocPrawnaWMiescie from "@/components/seo/PomocPrawnaWMiescie";
import SekcjaFaq from "@/components/seo/SekcjaFaq";

/* ─── METADATA ───────────────────────────────────────────────── */

export const metadata: Metadata = {
  title: "Egzekucja komornicza w pigułce",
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
    siteName: "e-kancelaria.app",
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
  publisher: {
    "@type": "Organization",
    name: "e-kancelaria.app",
    url: "https://e-kancelaria.app",
    logo: {
      "@type": "ImageObject",
      url: "https://e-kancelaria.app/og-image.png",
    },
  },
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
        text: "Zgodnie z art. 767 § 4 KPC skargę na czynności komornika wnosi się do sądu rejonowego w terminie tygodniowym (7 dni) od dnia dokonania czynności, a gdy strona nie była przy czynności obecna i nie została o niej zawiadomiona — od dnia zawiadomienia o dokonaniu czynności. Opłata sądowa od skargi wynosi 100 zł (art. 25 ust. 1 pkt 1 UKSC). Termin jest materialnoprawny i nie podlega przywróceniu na zwykłych zasadach — spóźnienie oznacza utratę prawa.",
      },
    },
    {
      "@type": "Question",
      name: "Czego komornik nie może zająć?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Artykuł 829 KPC wyłącza spod egzekucji między innymi: przedmioty urządzenia domowego niezbędne dla dłużnika i jego domowników (w szczególności lodówkę, pralkę, odkurzacz, piekarnik, kuchenkę mikrofalową, łóżka, stół z krzesłami), pościel, ubranie codzienne, zapasy żywności i opału na miesiąc, jedną krowę lub dwie kozy, narzędzia i przedmioty niezbędne do osobistej pracy zarobkowej, a także książki i przedmioty osobiste (ordery, pamiątki). Wyłączone są również świadczenia z pomocy społecznej, alimenty, świadczenia 500+/800+, zasiłki rodzinne i pielęgnacyjne (art. 833 § 6 KPC).",
      },
    },
    {
      "@type": "Question",
      name: "Czy po uzyskaniu tytułu wykonawczego roszczenie się przedawnia?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Tak. Zgodnie z art. 125 § 1 KC roszczenie stwierdzone prawomocnym orzeczeniem sądu lub ugodą sądową przedawnia się z upływem sześciu lat. Jeżeli dłużnik ma zarzut przedawnienia, powinien złożyć do komornika wniosek o umorzenie egzekucji na podstawie art. 824 § 1 pkt 2 KPC albo wytoczyć powództwo opozycyjne z art. 840 § 1 pkt 2 KPC. Uchwała SN III CZP 45/19 z 29 października 2019 r. potwierdziła, że bieg przedawnienia po wszczęciu egzekucji liczy się od nowa po jej umorzeniu (z wyjątkami dotyczącymi umorzenia na wniosek wierzyciela).",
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
                — od kwot wolnych od egzekucji, przez skargę na czynności komornika w 7 dni, po powództwo przeciwegzekucyjne. W tym przewodniku tłumaczę, co komornik może zająć, czego mu nie wolno i jak działać, gdy dostaniesz zawiadomienie.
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
                    Egzekucja komornicza nie spada z nieba. Zgodnie z art. 758 KPC organem egzekucyjnym w sprawach cywilnych jest komornik sądowy, który działa na wniosek wierzyciela — nigdy z własnej inicjatywy. Komornik to funkcjonariusz publiczny przy sądzie rejonowym, jego czynności podlegają kontroli sądu.
                  </p>
                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Aby wierzyciel mógł ruszyć do komornika, potrzebuje{" "}
                    <strong>tytułu wykonawczego</strong> — czyli tytułu egzekucyjnego zaopatrzonego w klauzulę wykonalności (art. 776 KPC). Tytułem egzekucyjnym może być prawomocny wyrok sądu, nakaz zapłaty, ugoda sądowa, akt notarialny z poddaniem się egzekucji (art. 777 KPC) albo np. bankowy tytuł egzekucyjny — choć ten ostatni jest już historyczny dla umów zawartych po 2016 r.
                  </p>
                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    <strong>Co to znaczy dla Ciebie jako dłużnika?</strong> Jeśli otrzymujesz zawiadomienie od komornika, to znaczy, że gdzieś wcześniej zapadł wyrok lub nakaz zapłaty, który się uprawomocnił. W praktyce wielu moich klientów dowiaduje się o długu dopiero z zajęcia konta — bo nakaz zapłaty został doręczony na stary adres i wrócił jako „podwójnie awizowany”. To nie przekreśla Twoich praw, ale wymaga szybkiego działania (patrz: sekcja o powództwie przeciwegzekucyjnym).
                  </p>
                  <ul className="space-y-2.5 mb-4">
                    {[
                      {
                        label: "Tytuł egzekucyjny",
                        desc: "Wyrok, nakaz zapłaty, ugoda, akt notarialny 777 KPC — dokument stwierdzający Twój dług.",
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
                    <strong>Przykład z praktyki.</strong> Pan Krzysztof z Wrocławia dostał pismo o zajęciu wynagrodzenia za pożyczkę z 2014 r. O nakazie zapłaty nie wiedział — wysłano go na adres, pod którym mieszkał jego brat. Po sprawdzeniu akt w sądzie okazało się, że doręczenie było fikcyjne. Złożyliśmy wniosek o przywrócenie terminu do wniesienia zarzutów i jednocześnie wniosek o zawieszenie egzekucji — sąd zawiesił postępowanie, a po skutecznym sprzeciwie nakaz upadł.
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
                        desc: "Zajęcie u pracodawcy. Pracodawca przekazuje komornikowi część pensji ponad kwotę wolną. Zajęcie dotyczy także ekwiwalentów, premii, nagród.",
                      },
                      {
                        label: "Rachunek bankowy (art. 889 KPC)",
                        desc: "Najszybszy sposób. Bank blokuje środki ponad kwotę wolną (75% minimalnego wynagrodzenia miesięcznie) w ciągu jednego dnia roboczego od doręczenia zajęcia.",
                      },
                      {
                        label: "Ruchomości (art. 845 KPC)",
                        desc: "Samochód, sprzęt AGD/RTV, wyposażenie firmy, zapasy handlowe. Komornik sporządza protokół zajęcia, zostawia rzeczy pod dozorem dłużnika albo odbiera.",
                      },
                      {
                        label: "Nieruchomość (art. 921 i nast. KPC)",
                        desc: "Mieszkanie, dom, działka. Egzekucja wieloetapowa: opis i oszacowanie, licytacja, przysądzenie własności. Cena wywoławcza na pierwszej licytacji to 3/4 wartości.",
                      },
                      {
                        label: "Inne prawa majątkowe (art. 896 KPC)",
                        desc: "Udziały w spółce z o.o., wierzytelności przysługujące dłużnikowi od osób trzecich, akcje, prawa z umów.",
                      },
                      {
                        label: "Emerytura i renta (art. 139-141 ustawy o emeryturach i rentach z FUS)",
                        desc: "Zajęcie u ZUS. Odrębne reguły kwoty wolnej i maksymalnego potrącenia (25% przy długach pozaalimentacyjnych, 60% przy alimentach).",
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
                    Wierzyciel sam wybiera sposób egzekucji i wskazuje go we wniosku, ale komornik — w ramach poszukiwania majątku (art. 801 KPC) — może zwrócić się do US, ZUS, Ośrodka Informacji Gospodarczej (OGNIVO), banków i organów rejestrowych. System OGNIVO pozwala w kilka dni ustalić, w którym banku dłużnik ma rachunek.
                  </p>

                  <p
                    className="text-base leading-relaxed"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    <strong>Przykład z praktyki.</strong> Pani Anna, prowadząca jednoosobową działalność, dostała jednocześnie zajęcie rachunku firmowego, prywatnego i wynagrodzenia za zlecenia. Taka kumulacja bywa częsta, ale nie jest dowolna — kwoty wolne liczą się osobno dla każdego źródła, a przy rachunku bankowym 75% minimalnego wynagrodzenia stanowi miesięczną ochronę (art. 54 ust. 1 Prawa bankowego). Po złożeniu wniosku o ograniczenie egzekucji komornik ustalił prawidłową kwotę wolną i zwolnił nadwyżkę.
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
                    <strong>Wynagrodzenie za pracę — art. 87¹ KP.</strong> Przy zobowiązaniach niealimentacyjnych wolne od potrąceń jest <em>minimalne wynagrodzenie</em> za pracę (po odliczeniach). W 2026 r. minimalne wynagrodzenie wynosi 4 666 zł brutto (około 3 510 zł netto) — i dokładnie ta kwota stanowi ochronę pracownika zatrudnionego na pełny etat. Maksymalne potrącenie to połowa wynagrodzenia (art. 87 § 3 pkt 2 KP).
                  </p>
                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Przy <strong>alimentach</strong> (art. 87 § 3 pkt 1 KP) reżim jest surowszy: można potrącić do 60% wynagrodzenia, a kwota wolna wynosi 75% minimalnego wynagrodzenia — nieco niżej niż przy długach zwykłych. W przypadku umów cywilnoprawnych (zlecenie, dzieło) zastosowanie znajduje art. 833 § 2¹ KPC — ochrona równa pensji minimalnej, jeśli wynagrodzenie ma charakter regularny i stanowi jedyne źródło utrzymania.
                  </p>
                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    <strong>Rachunek bankowy.</strong> Niezależnie od źródła wpływów, kwota wolna na rachunku wynosi 75% minimalnego wynagrodzenia w skali miesiąca (art. 54 Prawa bankowego) — w 2026 r. około 3 500 zł. Jest to „koszyk miesięczny” — co miesiąc się odnawia, nadwyżki z poprzednich miesięcy nie kumulują się.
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
                        desc: "Nie podlega egzekucji — ani z rachunku, ani u wypłacającego. Jedyny wyjątek: egzekucja alimentów nie korzysta z tego wyłączenia w ograniczonym zakresie.",
                      },
                      {
                        label: "Zasiłki rodzinne, pielęgnacyjny, dodatek mieszkaniowy",
                        desc: "Wyłączone z egzekucji. Jeżeli wpływają na rachunek bankowy, bank ma obowiązek je zwolnić na wniosek dłużnika.",
                      },
                      {
                        label: "Świadczenia z pomocy społecznej",
                        desc: "Zasiłki stałe, okresowe, celowe — zawsze poza egzekucją.",
                      },
                      {
                        label: "Alimenty otrzymywane (nie: płacone)",
                        desc: "Alimenty, które dłużnik otrzymuje na dziecko, nie mogą być zajęte na poczet jego własnych długów.",
                      },
                      {
                        label: "Diety, zwroty kosztów podróży służbowych",
                        desc: "Nie są wynagrodzeniem — nie podlegają potrąceniom z art. 87 KP.",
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
                    <strong>Emerytura i renta.</strong> Zgodnie z art. 141 ustawy o emeryturach i rentach z FUS kwota wolna wynosi 50% najniższej emerytury przy egzekucji świadczeń alimentacyjnych, 60% przy innych długach, a 75% przy pokryciu kosztów odpłatnego pobytu w DPS. W 2026 r. najniższa emerytura to 1 878,91 zł — kwota wolna przy zwykłych długach wynosi więc około 1 127 zł.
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
                      Przygotujemy skargę na czynności komornika, wniosek o umorzenie egzekucji lub powództwo przeciwegzekucyjne — od 149 zł. Opiszesz sytuację, wgrasz zawiadomienia od komornika, a my dostarczymy gotowe pismo z podstawami prawnymi.
                    </p>
                    <Link
                      href="/zgloszenie?category=pismo-sad"
                      className="inline-flex items-center gap-2 px-7 py-3.5 rounded-[var(--radius-button)] font-semibold text-white text-sm transition-all hover:scale-[1.02]"
                      style={{ background: "var(--color-brand-gold)" }}
                    >
                      Złóż sprawę online — od 149 zł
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
                      "Przedmioty urządzenia domowego niezbędne dla dłużnika i jego domowników, w tym lodówka, pralka, odkurzacz, piekarnik, kuchenka mikrofalowa, łóżka, stół, krzesła — w liczbie niezbędnej dla domowników (art. 829 pkt 1 KPC).",
                      "Pościel, bielizna, ubranie codzienne — w liczbie niezbędnej dla dłużnika i jego rodziny.",
                      "Zapasy żywności i opału niezbędne na miesiąc.",
                      "Jedna krowa lub dwie kozy albo trzy owce potrzebne do wyżywienia dłużnika i jego rodziny, wraz z zapasem paszy i ściółki do najbliższych zbiorów.",
                      "Narzędzia i inne przedmioty niezbędne do osobistej pracy zarobkowej dłużnika, a także surowce w ilości potrzebnej do produkcji na tydzień — z wyłączeniem pojazdów mechanicznych.",
                      "Przedmioty niezbędne do nauki, papiery osobiste, odznaczenia i przedmioty kultu religijnego oraz przedmioty codziennego użytku, które mogą być sprzedane tylko znacznie poniżej ich wartości, a dla dłużnika mają znaczną wartość użytkową.",
                      "Leki i przyrządy konieczne ze względu na stan zdrowia dłużnika i jego rodziny (w tym wózki inwalidzkie, protezy).",
                      "Środki pieniężne, w tym wypłacone dłużnikowi tytułem pomocy finansowej — w granicach określonych odrębnymi przepisami.",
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
                    <strong>Narzędzia pracy — granica interpretacyjna.</strong> Sądy coraz szerzej interpretują pojęcie „narzędzi niezbędnych do osobistej pracy zarobkowej”. Laptop grafika, aparat fotografa, profesjonalna maszyna do szycia krawcowej — wszystko to podlega ochronie. W orzecznictwie przyjmuje się, że samochód kuriera może być narzędziem pracy zarobkowej, ale tylko wtedy, gdy jest rzeczywiście wykorzystywany do uzyskiwania jedynego lub głównego dochodu — nie wystarczy sam charakter pojazdu.
                  </p>

                  <p
                    className="text-base leading-relaxed mb-4"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    <strong>Art. 833 § 6 KPC — świadczenia niepodlegające egzekucji.</strong> Niezależnie od tego, czy są na rachunku bankowym, czy w kasie — świadczenia alimentacyjne, świadczenia wychowawcze (500+/800+), zasiłki rodzinne i pielęgnacyjne, pomoc społeczna, świadczenia z funduszu alimentacyjnego są w całości wyłączone spod egzekucji z długów innych niż te, na które zostały przyznane.
                  </p>

                  <p
                    className="text-base leading-relaxed"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    <strong>Przykład z praktyki.</strong> Pan Tomasz prowadzący warsztat samochodowy dostał zajęcie komornicze na wszystkie narzędzia — od podnośników po klucze dynamometryczne. Złożyliśmy skargę na czynności komornika z art. 767 KPC, wskazując art. 829 pkt 5 KPC i dokumentując, że narzędzia są wyłącznym źródłem utrzymania rodziny. Sąd uchylił zajęcie narzędzi, zostawiając egzekucję z rachunku bankowego i zapasu części.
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
                    Przedawnienie to jeden z najpotężniejszych zarzutów w rękach dłużnika. Po nowelizacji z 2018 r. sądy badają przedawnienie z urzędu w sprawach konsumenckich (art. 117 § 2¹ KC) — to rewolucja. Ale w postępowaniu egzekucyjnym zarzut trzeba podnieść: komornik przedawnienia nie bada samodzielnie.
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
                        desc: "Czynsze, odsetki, raty, długi z umów B2B — przedawnienie trzyletnie.",
                      },
                      {
                        label: "6 lat — roszczenia stwierdzone wyrokiem (art. 125 § 1 KC)",
                        desc: "Po prawomocnym wyroku / nakazie zapłaty od nowa biegnie sześcioletnie przedawnienie. Wcześniejsze krótsze terminy „przekształcają się” w ten sześcioletni.",
                      },
                      {
                        label: "3 lata — świadczenia okresowe po wyroku",
                        desc: "Raty alimentacyjne, odsetki narastające po dacie wyroku — dla nich dalej obowiązuje trzyletni termin.",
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
                    <strong>Bieg przedawnienia po egzekucji.</strong> Wszczęcie egzekucji przerywa bieg przedawnienia (art. 123 § 1 pkt 1 KC). Po umorzeniu egzekucji termin zaczyna biec od nowa. Kluczowa jest <strong>uchwała SN III CZP 45/19 z 29 października 2019 r.</strong> — Sąd Najwyższy rozstrzygnął, że umorzenie egzekucji na wniosek wierzyciela (art. 825 pkt 1 KPC) skutkuje tym, iż przerwa biegu przedawnienia uznawana jest za niebyłą. Innymi słowy: jeśli wierzyciel sam wycofał egzekucję, przedawnienie biegnie tak, jakby egzekucji nigdy nie było.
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
                        label: "Wniosek o umorzenie egzekucji — art. 824 § 1 pkt 2 KPC",
                        desc: "Składany do komornika, jeśli przedawnienie wynika wprost z dokumentów w sprawie. Komornik umarza postępowanie z urzędu, gdy oczywiste jest, że egzekucja jest bezskuteczna lub niedopuszczalna.",
                      },
                      {
                        label: "Powództwo opozycyjne — art. 840 § 1 pkt 2 KPC",
                        desc: "Wnosi się do sądu rejonowego lub okręgowego (zależnie od wartości). Żądanie: pozbawienie tytułu wykonawczego wykonalności z powodu przedawnienia. Opłata 5% wartości, min. 30 zł.",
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
                    <strong>Przykład z praktyki.</strong> Pani Joanna z Poznania dostała w 2026 r. zawiadomienie o egzekucji z nakazu zapłaty z 2012 r. Egzekucja była już dwukrotnie wszczynana i umarzana na wniosek wierzyciela w 2015 i 2019 r. Złożyliśmy powództwo przeciwegzekucyjne z art. 840 KPC — powołując się na uchwałę SN III CZP 45/19. Sąd pozbawił tytuł wykonawczy wykonalności, a pani Joanna odzyskała zajęte środki.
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
                        Termin: 7 dni — bezwzględny
                      </p>
                      <p
                        className="text-sm leading-relaxed"
                        style={{ color: "var(--color-text-secondary)" }}
                      >
                        Liczysz od dnia dokonania czynności (przy Twojej obecności) albo od dnia zawiadomienia. Spóźnienie = utrata prawa. Wyjątkowo można wnioskować o przywrócenie terminu (art. 168 KPC) — ale tylko w uzasadnionych przypadkach.
                      </p>
                    </div>
                  </div>

                  <ul className="space-y-2.5 mb-5">
                    {[
                      {
                        label: "Właściwy sąd",
                        desc: "Sąd rejonowy, przy którym działa komornik (art. 767 § 1 KPC). Skargę składasz w tym sądzie — NIE u komornika.",
                      },
                      {
                        label: "Opłata sądowa",
                        desc: "100 zł (art. 25 ust. 1 pkt 1 ustawy o kosztach sądowych w sprawach cywilnych). Dowód uiszczenia dołącza się do skargi.",
                      },
                      {
                        label: "Termin rozpoznania",
                        desc: "Sąd ma 7 dni od wpływu skargi (art. 767⁴ KPC). W praktyce bywa dłużej — 2–6 tygodni. Do czasu rozstrzygnięcia czynność pozostaje w mocy, chyba że sąd ją wstrzyma.",
                      },
                      {
                        label: "Co można skarżyć",
                        desc: "Każdą czynność komornika: zajęcie przedmiotu wyłączonego, nieprawidłowe wyliczenie kwoty wolnej, błędne doręczenie, wadliwą licytację, zawyżone koszty, bezzasadność egzekucji.",
                      },
                      {
                        label: "Treść skargi",
                        desc: "Oznaczenie sądu, sygnatura komornicza (Km), strony, opis zaskarżonej czynności, zarzuty, żądanie (uchylenia/zmiany czynności), uzasadnienie, podpis.",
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
                    <strong>Co NIE podlega skardze.</strong> Skargi nie można złożyć na zarządzenie komornika o wezwaniu do usunięcia braków, na zawiadomienie i na uiszczenie opłat (tu właściwa jest inna droga — sprzeciw od postanowienia o kosztach, art. 767⁴ KPC).
                  </p>

                  <p
                    className="text-base leading-relaxed"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    <strong>Przykład z praktyki.</strong> Pan Maciej otrzymał zajęcie samochodu potrzebnego mu jako dojazdu do pracy — pojazdu wartego 8 tys. zł przy długu 3 tys. zł. Skarga na czynności komornika z powołaniem się na zasadę proporcjonalności (art. 799 KPC — najmniej uciążliwy sposób egzekucji) doprowadziła do uchylenia zajęcia i skierowania egzekucji do rachunku bankowego.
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
                    Gdy skarga na czynności to za mało, a sam tytuł wykonawczy jest problematyczny, sięgamy po poważniejsze narzędzia — powództwa przeciwegzekucyjne. KPC przewiduje trzy rodzaje, każde z inną funkcją.
                  </p>

                  <div className="space-y-5 mb-5">
                    {[
                      {
                        num: "01",
                        title: "Powództwo opozycyjne (przeciwegzekucyjne)",
                        desc: "Dłużnik może w drodze powództwa żądać pozbawienia tytułu wykonawczego wykonalności w całości lub części albo jego ograniczenia, jeżeli: (1) przeczy zdarzeniom, na których oparto klauzulę wykonalności (np. doręczenie nakazu było fikcyjne), (2) po powstaniu tytułu egzekucyjnego nastąpiło zdarzenie, wskutek którego zobowiązanie wygasło albo nie może być egzekwowane (np. spłata, potrącenie, przedawnienie), (3) tytułem jest akt notarialny, a dłużnik zaprzecza zdarzeniom, które stanowiły podstawę.",
                      },
                      {
                        num: "02",
                        title: "Powództwo ekscydencyjne (ekskludencyjne)",
                        desc: "Środek osoby trzeciej. Jeżeli osoba trzecia twierdzi, że zajęta rzecz należy do niej, a nie do dłużnika, może żądać zwolnienia rzeczy spod egzekucji. Termin: miesiąc od dnia dowiedzenia się o zajęciu. Przykład: żona dłużnika, której samochód stanowi jej majątek osobisty (sprzed małżeństwa), a został zajęty u męża.",
                      },
                      {
                        num: "03",
                        title: "Powództwo o ustalenie nieistnienia obowiązku",
                        desc: "Małżonek dłużnika może żądać ograniczenia egzekucji do określonych składników majątkowych albo pozbawienia jej dopuszczalności, powołując się np. na rozdzielność majątkową albo na fakt, że dług powstał bez jego zgody.",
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
                    <strong>Opłata sądowa:</strong> 5% wartości przedmiotu sporu (min. 30 zł, maks. 200 tys. zł). Sąd na wniosek strony może wstrzymać egzekucję albo jej ograniczenie zabezpieczyć (art. 843 § 4 KPC) — warto o to wnioskować od razu w pozwie.
                  </p>

                  <p
                    className="text-base leading-relaxed"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    <strong>Różnica między skargą a powództwem.</strong> Skargę wnosi się na konkretną czynność komornika (zajął za dużo, zajął rzecz wyłączoną, źle wyliczył kwotę). Powództwo opozycyjne godzi w sam tytuł wykonawczy — twierdzi, że obowiązku już nie ma albo nigdy nie było. Skarga: tanio (100 zł) i szybko. Powództwo: drożej, dłużej, ale rozstrzyga merytorycznie.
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
                    Zawieszenie (art. 820 KPC) to „pauza” — egzekucja trwa, ale komornik nie podejmuje nowych czynności. Umorzenie (art. 823–825 KPC) to definitywne zakończenie postępowania. Skutki są różne.
                  </p>

                  <p
                    className="text-base leading-relaxed mb-3"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    <strong>Zawieszenie — typowe podstawy:</strong>
                  </p>
                  <ul className="space-y-2.5 mb-4">
                    {[
                      "Na wniosek wierzyciela (art. 820 KPC) — wierzyciel wstrzymuje egzekucję, często podczas negocjacji ugody.",
                      "Na wniosek dłużnika przy zabezpieczeniu roszczenia — np. gdy wniesiono powództwo opozycyjne z art. 840 KPC, a sąd udzielił zabezpieczenia.",
                      "Z urzędu — m.in. gdy komornik stwierdzi brak zdolności procesowej dłużnika albo śmierć strony (do czasu ustalenia następców prawnych).",
                      "Zawieszenie przez sąd orzekający o skardze — jeśli sąd rozpoznający skargę z art. 767 KPC stwierdzi potrzebę wstrzymania czynności.",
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
                    <strong>Umorzenie — kluczowe podstawy (art. 824 KPC):</strong>
                  </p>
                  <ul className="space-y-2.5 mb-4">
                    {[
                      {
                        label: "Art. 824 § 1 pkt 1 KPC",
                        desc: "Egzekucja okazała się niedopuszczalna z mocy ustawy (np. dłużnik ma immunitet, tytuł utracił moc).",
                      },
                      {
                        label: "Art. 824 § 1 pkt 2 KPC",
                        desc: "Wierzyciel lub dłużnik nie ma zdolności sądowej, a pełnomocnicy nie mogą ustanowić następców prawnych w określonym czasie.",
                      },
                      {
                        label: "Art. 824 § 1 pkt 3 KPC",
                        desc: "Jest oczywiste, że z egzekucji nie uzyska się kwoty przewyższającej koszty — bezskuteczność egzekucji.",
                      },
                      {
                        label: "Art. 825 pkt 1 KPC",
                        desc: "Na wniosek wierzyciela (np. po zawarciu ugody). Pamiętaj: takie umorzenie może skutkować uznaniem przerwy przedawnienia za niebyłą — uchwała SN III CZP 45/19.",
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
                    <strong>Umorzenie automatyczne — art. 823 KPC.</strong> Jeżeli wierzyciel w ciągu sześciu miesięcy nie dokona czynności potrzebnej do dalszego prowadzenia postępowania, egzekucja umarza się z mocy prawa. To częsta sytuacja, gdy wierzyciel „zapomni” o sprawie. Warto monitorować — umorzenie z art. 823 KPC ma ten sam skutek co umorzenie na wniosek wierzyciela (przerwa przedawnienia uznana za niebyłą).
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
                        desc: "Nieodbieranie listów nie chroni. Awizo uznane za doręczone (podwójne awizo) skutkuje tym, że terminy biegną. Czytaj dokładnie, sprawdź sygnaturę Km, datę czynności, wierzyciela i podstawę egzekucji (numer tytułu wykonawczego).",
                      },
                      {
                        num: "02",
                        title: "Ustal, co jest tytułem wykonawczym",
                        desc: "W zawiadomieniu od komornika powinien być wskazany tytuł. Jeśli nie pamiętasz sprawy — złóż wniosek do komornika o udostępnienie akt (masz prawo — art. 763 KPC) albo pójdź do sądu i poproś o wgląd do akt sprawy, w której nadano klauzulę wykonalności.",
                      },
                      {
                        num: "03",
                        title: "Sprawdź terminy — najważniejszy to 7 dni",
                        desc: "Od dnia dokonania czynności (zajęcia konta, rzeczy, wynagrodzenia) biegnie 7-dniowy termin na skargę z art. 767 KPC. Zapisz datę na kalendarzu z dwudniowym buforem — jeśli masz wątpliwości, wnieś skargę prewencyjnie, można ją później uzupełnić.",
                      },
                      {
                        num: "04",
                        title: "Zidentyfikuj kwoty wolne i świadczenia",
                        desc: "Jeśli na Twój rachunek wpływa 500+/800+, alimenty, zasiłek rodzinny, świadczenie z pomocy społecznej — złóż do komornika wniosek o zwolnienie tych świadczeń spod zajęcia. Dołącz decyzje i potwierdzenia. Komornik ma obowiązek je uwzględnić (art. 833 § 6 KPC).",
                      },
                      {
                        num: "05",
                        title: "Rozważ zarzut przedawnienia",
                        desc: "Sprawdź datę uprawomocnienia tytułu. Jeśli minęło 6 lat od prawomocności (a egzekucja była wcześniej umarzana na wniosek wierzyciela albo z art. 823 KPC) — masz mocny zarzut przedawnienia. Przygotuj wniosek o umorzenie egzekucji z art. 824 § 1 pkt 2 KPC lub powództwo z art. 840 KPC.",
                      },
                      {
                        num: "06",
                        title: "Skontaktuj się z prawnikiem",
                        desc: "W sprawach egzekucyjnych nawet kilka dni zwłoki kosztuje. Platforma e-kancelaria.app w 24–48 h przygotuje pismo dopasowane do Twojej sytuacji — od skargi na czynności po pełne powództwo przeciwegzekucyjne. Koszt zaczyna się od 149 zł.",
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
                    Przez 15 lat pracy obserwowałem te same błędy powtarzające się u dziesiątek klientów. Większość z nich można naprawić — ale łatwiej jest nie popełnić ich od razu.
                  </p>

                  <ul className="space-y-2.5 mb-5">
                    {[
                      {
                        label: "Ignorowanie korespondencji",
                        desc: "„Nie odbiorę — to nie będzie doręczone” to mit. Podwójne awizo (art. 139 KPC) oznacza skuteczne doręczenie. Każdy list z sądu i od komornika odbieraj, skanuj i zapisuj datę.",
                      },
                      {
                        label: "Przekroczenie 7-dniowego terminu na skargę",
                        desc: "Najczęstszy błąd. „Zajmę się tym w przyszłym tygodniu” — i termin wygasa. Po upływie 7 dni czynność staje się prawomocna i pozostaje w mocy.",
                      },
                      {
                        label: "Rezygnacja z zarzutu przedawnienia",
                        desc: "Niektórzy dłużnicy, w przekonaniu, że „i tak muszą zapłacić”, nie podnoszą zarzutu przedawnienia. Tymczasem nawet wobec długu sprzed 10 lat przedawnienie może uwolnić z egzekucji — trzeba tylko aktywnie zgłosić.",
                      },
                      {
                        label: "Spłata długu bez potwierdzenia i rozliczenia",
                        desc: "Płacenie wierzycielowi z pominięciem komornika nie zatrzymuje egzekucji — kosztów komorniczych i tak zapłacisz. Wpłaty kieruj bezpośrednio do komornika albo informuj go o wpłatach do wierzyciela.",
                      },
                      {
                        label: "Brak reakcji na zajęcie świadczeń chronionych",
                        desc: "Wielu dłużników nie wie, że 500+, zasiłek rodzinny czy alimenty są wyłączone. Przy zajęciu rachunku składaj wniosek do komornika o zwolnienie tych świadczeń — z załączeniem decyzji.",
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
                    style={{ color: "var(--color-brand-gold)" }}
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
                    W sprawach egzekucyjnych liczą się dni. Nasza platforma analizuje dokumenty otrzymane od komornika, weryfikuje terminy, bada przedawnienie i dobiera środek obrony — skargę z art. 767 KPC, wniosek o umorzenie z art. 824 KPC albo powództwo przeciwegzekucyjne z art. 840 KPC. Gotowe pismo dostaniesz w 24–48 h.
                  </p>

                  <ul className="space-y-2.5 mb-7">
                    {[
                      "Analiza zawiadomienia od komornika i akt sprawy",
                      "Weryfikacja tytułu wykonawczego i klauzuli",
                      "Obliczenie terminów (7 dni, miesiąc, 6 lat przedawnienia)",
                      "Przygotowanie skargi na czynności komornika (art. 767 KPC)",
                      "Powództwo opozycyjne z art. 840 KPC lub ekscydencyjne z art. 841 KPC",
                      "Wniosek o umorzenie egzekucji (art. 824 KPC)",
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
                    href="/zgloszenie?category=pismo-sad"
                    className="inline-flex items-center gap-2 px-7 py-3.5 rounded-[var(--radius-button)] font-semibold text-white transition-colors shadow-md text-sm"
                    style={{ background: "var(--color-brand-primary)" }}
                  >
                    Przygotuj pismo egzekucyjne z AI
                    <ArrowRight size={16} />
                  </Link>
                  <p
                    className="text-xs mt-3"
                    style={{ color: "var(--color-text-muted)" }}
                  >
                    Analiza prawna od 149 zł · Płatność po zapoznaniu się z wyceną
                  </p>
                </section>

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
                      Skarga, umorzenie, powództwo — od 149 zł
                    </h3>
                    <p
                      className="text-sm leading-relaxed mb-5"
                      style={{ color: "var(--color-text-light-secondary)" }}
                    >
                      Opisz sprawę, wgraj zawiadomienie od komornika. Dostaniesz gotowe pismo z podstawami prawnymi w 24–48 h.
                    </p>
                    <Link
                      href="/zgloszenie?category=pismo-sad"
                      className="flex items-center justify-center gap-2 w-full px-5 py-3 rounded-[var(--radius-button)] font-semibold text-white text-sm transition-all hover:scale-[1.02]"
                      style={{ background: "var(--color-brand-gold)" }}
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
                      style={{ color: "var(--color-brand-gold)" }}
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
              Skarga na czynności, wniosek o umorzenie, powództwo przeciwegzekucyjne. Gotowe pismo w 24–48 h. Od 149 zł.
            </p>

            <div className="flex flex-wrap justify-center gap-4">
              <Link
                href="/zgloszenie?category=pismo-sad"
                className="inline-flex items-center gap-2 px-8 py-4 rounded-[var(--radius-button)] font-semibold text-white transition-all hover:scale-[1.02] shadow-lg"
                style={{ background: "var(--color-brand-gold)" }}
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
