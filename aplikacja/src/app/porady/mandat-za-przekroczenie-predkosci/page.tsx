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
  Gauge,
  ChevronRight,
} from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import PrzepisyPoradnika from "@/components/seo/PrzepisyPoradnika";
import { breadcrumbSchema } from "@/lib/schema";
import SekcjaFaq from "@/components/seo/SekcjaFaq";

/* ─── METADATA ──────────────────────────────────────────────────────────── */

export const metadata: Metadata = {
  title: "Mandat za prędkość — przyjąć czy odmówić?",
  description:
    "Mandat za prędkość 2026 — kiedy odmówić, kiedy przyjąć. Taryfikator, punkty karne, sprawa w sądzie. Poznaj obowiązujące prawo i podejmij świadomą decyzję.",
  keywords: [
    "mandat za przekroczenie prędkości",
    "przyjąć mandat czy nie",
    "odmowa przyjęcia mandatu",
    "mandat punkty karne",
    "taryfikator mandatów 2026",
    "sprzeciw od mandatu",
    "kiedy odmówić mandatu",
  ],
  alternates: {
    canonical: "https://e-kancelaria.app/porady/mandat-za-przekroczenie-predkosci",
  },
  openGraph: {
    title: "Mandat za prędkość — przyjąć czy odmówić?",
    description:
      "Kiedy odmówić mandatu, kiedy przyjąć. Taryfikator, punkty karne, sprawa w sądzie. Poznaj obowiązujące prawo.",
    url: "https://e-kancelaria.app/porady/mandat-za-przekroczenie-predkosci",
    siteName: "e-kancelaria.app",
    locale: "pl_PL",
    type: "article",
    images: [
      {
        url: "https://e-kancelaria.app/og-image.png",
        width: 1200,
        height: 630,
        alt: "Mandat za przekroczenie prędkości — przyjmować czy nie",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Przyjmować mandat za prędkość?",
    description: "Kiedy odmówić, kiedy przyjąć. Poznaj prawo.",
    images: ["https://e-kancelaria.app/og-image.png"],
  },
};

/* ─── JSON-LD ───────────────────────────────────────────────────────────── */

const articleSchema = {
  "@context": "https://schema.org",
  "@type": "Article",
  headline: "Mandat za prędkość — przyjąć czy odmówić? Kiedy tak, kiedy nie",
  description:
    "Mandat za prędkość 2026 — kiedy odmówić, kiedy przyjąć. Taryfikator, punkty karne, sprawa w sądzie.",
  datePublished: "2026-04-22T00:00:00+02:00",
  dateModified: dataStrony("/porady/mandat-za-przekroczenie-predkosci"),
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
    "@id": "https://e-kancelaria.app/porady/mandat-za-przekroczenie-predkosci",
  },
  image: "https://e-kancelaria.app/og-image.png",
  articleSection: "Prawo drogowe",
  inLanguage: "pl",
};

const breadcrumbs = breadcrumbSchema([
  { name: "Start", url: "/" },
  { name: "Porady prawne", url: "/porady" },
  { name: "Mandat za przekroczenie prędkości", url: "/porady/mandat-za-przekroczenie-predkosci" },
]);

const faqSchema = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: [
    {
      "@type": "Question",
      name: "Czy mogę odmówić przyjęcia mandatu?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Tak. Zgodnie z art. 97 § 2 Kodeksu postępowania w sprawach o wykroczenia możesz odmówić przyjęcia mandatu — wtedy policjant kieruje wniosek o ukaranie do sądu. Odmowa nie jest wykroczeniem i nie pogarsza Twojej sytuacji — wręcz odwrotnie, daje możliwość obrony przed sądem.",
      },
    },
    {
      "@type": "Question",
      name: "Ile wynosi mandat za przekroczenie prędkości w 2026 r.?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Zgodnie z taryfikatorem: przekroczenie do 10 km/h — 50 zł, 11-15 km/h — 100 zł, 16-20 km/h — 200 zł, 21-25 km/h — 300 zł, 26-30 km/h — 400 zł, 31-40 km/h — 800 zł (1600 zł przy recydywie), 41-50 km/h — 1000 zł (2000 zł recydywa), 51-60 km/h — 1500 zł (3000 zł recydywa), 61-70 km/h — 2000 zł (4000 zł recydywa), powyżej 71 km/h — 2500 zł (5000 zł recydywa).",
      },
    },
    {
      "@type": "Question",
      name: "Ile punktów karnych za przekroczenie prędkości?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Do 10 km/h — 1 punkt, 11-15 km/h — 2 pkt, 16-20 km/h — 3 pkt, 21-25 km/h — 5 pkt, 26-30 km/h — 7 pkt, 31-40 km/h — 9 pkt, 41-50 km/h — 11 pkt, 51 km/h i więcej — 13-15 pkt. Skumulowanie 24 punktów (dla kierowców z prawem jazdy ponad 1 rok) skutkuje zatrzymaniem prawa jazdy.",
      },
    },
    {
      "@type": "Question",
      name: "Kiedy warto odmówić przyjęcia mandatu?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Gdy: (1) nie masz pewności, czy prędkość naprawdę została przekroczona, (2) pomiar był wątpliwy (brak kalibracji, duża odległość, pojazd o podobnym wyglądzie), (3) zagrożenie utraty prawa jazdy (zbliżanie się do 24 punktów), (4) zarzut mógłby być niesłuszny (np. wykroczenie nie zostało popełnione przez Ciebie, tylko przez inną osobę prowadzącą). Sąd ma możliwość uznać czyn za mniejszej wagi (art. 39 KW) i odstąpić od ukarania.",
      },
    },
    {
      "@type": "Question",
      name: "Co jeśli mandat wystawił fotoradar?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Mandat z fotoradaru wysyłany jest pocztą. Masz 7 dni od odbioru na oświadczenie — przyjmujesz mandat albo wskazujesz osobę, która prowadziła pojazd w momencie wykroczenia (art. 96 § 3 KW). Brak oświadczenia = wykroczenie zagrożone grzywną do 8000 zł. Zawsze odpowiedz, nawet jeśli odmawiasz przyjęcia mandatu.",
      },
    },
  ],
};

/* ─── PAGE ──────────────────────────────────────────────────────────────── */

export default function MandatPrzekroczeniePredkosciPage() {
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
                Mandat za przekroczenie prędkości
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
                Mandat za prędkość — przyjąć czy odmówić? Kiedy tak, a kiedy nie
              </h1>

              <p
                className="text-lg md:text-xl leading-relaxed max-w-2xl"
                style={{ color: "var(--color-text-light-secondary)" }}
              >
                Masz 2 minuty na decyzję. Po akceptacji mandatu — brak odwołania. Po odmowie —
                sprawa trafia do sądu, gdzie masz szanse na obronę. Poznaj obowiązujące
                prawo i podejmij świadomą decyzję.
              </p>
            </div>
          </div>
        </header>

        {/* ── CONTENT ──────────────────────────────────────────── */}
        <article className="mx-auto max-w-3xl px-6 py-16">
          <div className="prose prose-lg max-w-none text-[var(--color-text-primary)]">

            <p className="text-lg leading-relaxed mb-10">
              Policjant zatrzymuje Cię, pokazuje wynik pomiaru, wypełnia druk i pyta:{" "}
              <em>„Przyjmuje pan mandat?”</em>. To moment, w którym wielu kierowców podpisuje
              automatycznie, chcąc jak najszybciej skończyć sytuację. To błąd — zwłaszcza przy
              wysokim mandacie lub zagrożeniu utraty prawa jazdy. Zanim podpiszesz, wiedz co
              wybierasz.
            </p>

            <h2 id="dwie-sciezki" className="text-2xl md:text-3xl font-bold mt-14 mb-5 font-display">
              Dwie ścieżki — dwie różne konsekwencje
            </h2>
            <div className="grid md:grid-cols-2 gap-6 mb-10">
              <div className="rounded-[var(--radius-card)] border border-[var(--color-border-subtle)] p-6">
                <p className="text-xs uppercase tracking-wide text-[var(--color-text-muted)] mb-2">
                  Opcja A
                </p>
                <h3 className="text-xl font-bold mb-3">Przyjmujesz mandat</h3>
                <ul className="space-y-2 text-sm text-[var(--color-text-secondary)]">
                  <li>✓ Sprawa kończy się od razu</li>
                  <li>✓ Brak kosztów sądowych</li>
                  <li>✗ Brak możliwości odwołania</li>
                  <li>✗ Punkty karne nakładane natychmiast</li>
                  <li>✗ Grzywna płatna w 7 dni</li>
                </ul>
              </div>
              <div className="rounded-[var(--radius-card)] border border-[var(--color-brand-primary)] p-6">
                <p className="text-xs uppercase tracking-wide text-[var(--color-brand-primary)] mb-2">
                  Opcja B
                </p>
                <h3 className="text-xl font-bold mb-3">Odmawiasz przyjęcia</h3>
                <ul className="space-y-2 text-sm text-[var(--color-text-secondary)]">
                  <li>✓ Możliwość obrony przed sądem</li>
                  <li>✓ Sąd może odstąpić od ukarania</li>
                  <li>✓ Punkty karne tylko po prawomocnym wyroku</li>
                  <li>✓ Możliwość zakwestionowania pomiaru</li>
                  <li>✗ Ryzyko wyższej kary + koszty sądowe przy przegranej</li>
                </ul>
              </div>
            </div>

            <h2 id="taryfikator" className="text-2xl md:text-3xl font-bold mt-14 mb-5 font-display">
              Taryfikator 2026 — mandat i punkty
            </h2>
            <div className="overflow-hidden rounded-[var(--radius-card)] border border-[var(--color-border-subtle)]">
              <table className="w-full text-sm">
                <thead className="bg-[var(--color-bg-card)]">
                  <tr>
                    <th className="text-left px-5 py-3 font-semibold">Przekroczenie</th>
                    <th className="text-right px-5 py-3 font-semibold">Mandat</th>
                    <th className="text-right px-5 py-3 font-semibold">Recydywa</th>
                    <th className="text-right px-5 py-3 font-semibold">Punkty</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--color-border-subtle)]">
                  <tr><td className="px-5 py-3">do 10 km/h</td><td className="px-5 py-3 text-right">50 zł</td><td className="px-5 py-3 text-right">—</td><td className="px-5 py-3 text-right">1</td></tr>
                  <tr><td className="px-5 py-3">11-15 km/h</td><td className="px-5 py-3 text-right">100 zł</td><td className="px-5 py-3 text-right">—</td><td className="px-5 py-3 text-right">2</td></tr>
                  <tr><td className="px-5 py-3">16-20 km/h</td><td className="px-5 py-3 text-right">200 zł</td><td className="px-5 py-3 text-right">—</td><td className="px-5 py-3 text-right">3</td></tr>
                  <tr><td className="px-5 py-3">21-25 km/h</td><td className="px-5 py-3 text-right">300 zł</td><td className="px-5 py-3 text-right">—</td><td className="px-5 py-3 text-right">5</td></tr>
                  <tr><td className="px-5 py-3">26-30 km/h</td><td className="px-5 py-3 text-right">400 zł</td><td className="px-5 py-3 text-right">—</td><td className="px-5 py-3 text-right">7</td></tr>
                  <tr><td className="px-5 py-3">31-40 km/h</td><td className="px-5 py-3 text-right">800 zł</td><td className="px-5 py-3 text-right">1 600 zł</td><td className="px-5 py-3 text-right">9</td></tr>
                  <tr><td className="px-5 py-3">41-50 km/h</td><td className="px-5 py-3 text-right">1 000 zł</td><td className="px-5 py-3 text-right">2 000 zł</td><td className="px-5 py-3 text-right">11</td></tr>
                  <tr><td className="px-5 py-3">51-60 km/h</td><td className="px-5 py-3 text-right">1 500 zł</td><td className="px-5 py-3 text-right">3 000 zł</td><td className="px-5 py-3 text-right">13</td></tr>
                  <tr><td className="px-5 py-3">61-70 km/h</td><td className="px-5 py-3 text-right">2 000 zł</td><td className="px-5 py-3 text-right">4 000 zł</td><td className="px-5 py-3 text-right">14</td></tr>
                  <tr className="bg-[var(--color-bg-card)]"><td className="px-5 py-3 font-semibold">71+ km/h</td><td className="px-5 py-3 text-right font-semibold">2 500 zł</td><td className="px-5 py-3 text-right font-semibold">5 000 zł</td><td className="px-5 py-3 text-right font-semibold">15</td></tr>
                </tbody>
              </table>
            </div>
            <p className="mt-4 text-sm text-[var(--color-text-secondary)]">
              Recydywa dotyczy powtórnego popełnienia wykroczenia w ciągu 2 lat. Suma 24 punktów
              (dla kierowcy z prawem jazdy ponad 1 rok) lub 20 punktów (młody kierowca)
              skutkuje zatrzymaniem prawa jazdy.
            </p>

            <h2 id="kiedy-odmowic" className="text-2xl md:text-3xl font-bold mt-14 mb-5 font-display">
              Kiedy warto odmówić mandatu
            </h2>
            <ul className="space-y-3 mb-6">
              <li className="flex gap-3">
                <CheckCircle2 size={20} className="text-[var(--color-brand-primary)] shrink-0 mt-1" />
                <div>
                  <strong>Gdy masz już dużo punktów karnych</strong> — lepiej walczyć w sądzie
                  niż stracić prawo jazdy.
                </div>
              </li>
              <li className="flex gap-3">
                <CheckCircle2 size={20} className="text-[var(--color-brand-primary)] shrink-0 mt-1" />
                <div>
                  <strong>Gdy kwota mandatu jest wysoka (800 zł +)</strong> — koszt obrony
                  prawnej zwraca się, a sąd może znacząco obniżyć karę.
                </div>
              </li>
              <li className="flex gap-3">
                <CheckCircle2 size={20} className="text-[var(--color-brand-primary)] shrink-0 mt-1" />
                <div>
                  <strong>Gdy pomiar jest wątpliwy</strong> — brak aktualnej legalizacji
                  radaru, duża odległość, pojazdy obok siebie, światło słoneczne zakłócające
                  pomiar.
                </div>
              </li>
              <li className="flex gap-3">
                <CheckCircle2 size={20} className="text-[var(--color-brand-primary)] shrink-0 mt-1" />
                <div>
                  <strong>Gdy wykroczenie popełnił ktoś inny</strong> — z fotoradaru można
                  wskazać inną osobę prowadzącą pojazd.
                </div>
              </li>
              <li className="flex gap-3">
                <CheckCircle2 size={20} className="text-[var(--color-brand-primary)] shrink-0 mt-1" />
                <div>
                  <strong>Gdy była sytuacja wyższej konieczności</strong> — np. transport
                  osoby do szpitala, stan zagrożenia życia. Sąd może uznać czyn za mniejszej
                  wagi i odstąpić od ukarania (art. 39 KW).
                </div>
              </li>
            </ul>

            <div
              className="my-10 p-6 rounded-[var(--radius-card)] border-l-4 flex gap-4"
              style={{
                borderLeftColor: "var(--color-warning)",
                background: "var(--color-bg-card)",
              }}
            >
              <AlertTriangle size={24} className="text-[var(--color-warning)] shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold mb-2">Kiedy mandatu lepiej nie odmawiać</p>
                <p className="text-base leading-relaxed">
                  Odmowa mandatu ma sens, gdy masz argumenty obrony. Jeśli pomiar był
                  jednoznaczny, recydywy nie masz, kwota jest mała (do 300 zł) i nie grozisz
                  utratą prawa jazdy — sąd prawdopodobnie utrzyma zarzut i dodatkowo obciąży
                  Cię kosztami postępowania (ok. 100-200 zł). W takiej sytuacji przyjęcie
                  mandatu to rozsądniejsza decyzja.
                </p>
              </div>
            </div>

            <h2 id="mandat-z-poczty" className="text-2xl md:text-3xl font-bold mt-14 mb-5 font-display">
              Mandat z fotoradaru — odpowiedź w 7 dni
            </h2>
            <p className="mb-4">
              Mandat wysłany pocztą wymaga <strong>odpowiedzi w 7 dni</strong> od odbioru.
              Masz 3 opcje:
            </p>
            <ol className="list-decimal ml-6 space-y-3 mb-6">
              <li>
                <strong>Przyjąć mandat</strong> — wypełnić zwrotkę, wpłacić grzywnę w 7 dni.
              </li>
              <li>
                <strong>Odmówić przyjęcia</strong> — wtedy sprawa trafia do sądu.
              </li>
              <li>
                <strong>Wskazać inną osobę prowadzącą</strong> — jeśli wykroczenie popełnił
                ktoś inny (art. 96 § 3 KW). Wtedy mandat trafia do niej.
              </li>
            </ol>
            <p className="mb-6">
              <strong>Brak reakcji = wykroczenie samo w sobie</strong> (art. 96 § 3 KW,
              grzywna do 8000 zł). Nawet jeśli nie wiesz, kto prowadził, musisz na to
              odpowiedzieć (z uzasadnieniem).
            </p>

            {/* CTA */}
            <div
              className="mt-12 rounded-[var(--radius-card)] text-[var(--color-text-light)] p-8 md:p-10"
              style={{ background: "var(--color-bg-hero)" }}
            >
              <h3
                className="text-2xl md:text-3xl font-bold mb-3 font-display"
                style={{ color: "var(--color-text-light)" }}
              >
                Odmowa mandatu — potrzebujesz gotowej obrony?
              </h3>
              <p className="text-base mb-6 max-w-xl" style={{ color: "var(--color-text-light-secondary)" }}>
                Platforma e-kancelaria.app przygotuje komplet: analizę prawną pomiaru,
                argumentację obrony, gotowy wniosek/odpowiedź do sądu z orzecznictwem —
                w ~15 minut. Od 399 zł.
              </p>
              <Link
                href="/zgloszenie?category=wykroczenie"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-[var(--radius-button)] bg-[var(--color-brand-primary)] text-white font-semibold hover:bg-[var(--color-brand-primary-hover)] transition-colors"
              >
                Rozpocznij — od 399 zł
                <ArrowRight size={16} />
              </Link>
            </div>

            <div className="mt-12 rounded-[var(--radius-card)] border border-[var(--color-border-subtle)] p-6">
              <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--color-brand-primary)] mb-3">
                Powiązane porady
              </p>
              <ul className="space-y-2">
                <li>
                  <Link href="/porady/kontrola-drogowa-prawa-kierowcy" className="flex items-center justify-between gap-3 text-sm hover:text-[var(--color-brand-primary)] transition-colors">
                    <span>Kontrola drogowa — Twoje prawa jako kierowcy</span>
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
              Ostatnia aktualizacja: kwiecień 2026. Stawki taryfikatora zgodne z rozporządzeniem
              Prezesa Rady Ministrów w sprawie wysokości grzywien nakładanych w drodze mandatów
              karnych. Artykuł ma charakter informacyjny — nie stanowi porady prawnej.
              e-kancelaria.app nie jest kancelarią adwokacką.
            </p>
          </div>
        </article>
        <SekcjaFaq pytania={faqSchema.mainEntity} />
      </main>
      <PrzepisyPoradnika slug="mandat-za-przekroczenie-predkosci" />
      <Footer />
    </>
  );
}
