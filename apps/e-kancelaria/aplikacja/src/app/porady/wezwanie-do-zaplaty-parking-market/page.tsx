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
  ShoppingCart,
  ChevronRight,
} from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import PrzepisyPoradnika from "@/components/seo/PrzepisyPoradnika";
import PismoWPoradniku from "@/components/wzory/PismoWPoradniku";
import { breadcrumbSchema, ORGANIZACJA_ID } from "@/lib/schema";
import ZastrzezeniePrawne from "@/components/ZastrzezeniePrawne";
import PomocPrawnaWMiescie from "@/components/seo/PomocPrawnaWMiescie";
import SekcjaFaq from "@/components/seo/SekcjaFaq";
import AnimacjaMarki from "@/components/media/AnimacjaMarki";
import FilmPoradnika from "@/components/media/FilmPoradnika";
import { animacje, filmyPoradnikow } from "@/data/media";
import { MINUT_ANALIZY } from "@/data/czas-realizacji";

/* ─── METADATA ──────────────────────────────────────────────────────────── */

export const metadata: Metadata = {
  title: { absolute: tytulZMarka("Wezwanie do zapłaty za parking pod marketem") },
  description:
    "Wezwanie do zapłaty za parking pod Lidlem czy Biedronką od APCOA, City Parking Group lub innej firmy? Sprawdź, czy doszło do zawarcia umowy i jak odpowiedzieć na wezwanie.",
  keywords: [
    "wezwanie do zapłaty parking",
    "opłata dodatkowa parking lidl",
    "wezwanie do zapłaty biedronka parking",
    "apcoa wezwanie do zapłaty",
    "city parking group wezwanie",
    "parking pod marketem opłata",
    "nieuprawniony postój parking market",
  ],
  alternates: {
    canonical: "https://e-kancelaria.app/porady/wezwanie-do-zaplaty-parking-market",
  },
  openGraph: {
    title: "Wezwanie za parking pod marketem",
    description:
      "Wezwanie do zapłaty za parking pod marketem? Sprawdź, czy doszło do zawarcia umowy i jak odpowiedzieć.",
    url: "https://e-kancelaria.app/porady/wezwanie-do-zaplaty-parking-market",
    siteName: "e-kancelaria.app — Kancelaria pomocy prawnej online",
    locale: "pl_PL",
    type: "article",
    images: [
      {
        url: "https://e-kancelaria.app/og-image.png",
        width: 1200,
        height: 630,
        alt: "Wezwanie za parking pod marketem",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Wezwanie za parking pod marketem",
    description: "Wezwanie do zapłaty za parking pod marketem? Sprawdź, na jakiej podstawie roszczenie jest dochodzone.",
    images: ["https://e-kancelaria.app/og-image.png"],
  },
};

/* ─── JSON-LD ───────────────────────────────────────────────────────────── */

const articleSchema = {
  "@context": "https://schema.org",
  "@type": "Article",
  headline: "Wezwanie za parking pod marketem — czy musisz płacić?",
  description:
    "Wezwanie do zapłaty za parking pod Lidlem czy Biedronką od APCOA, City Parking Group lub innej firmy? Sprawdź, czy doszło do zawarcia umowy i jak odpowiedzieć na wezwanie.",
  datePublished: "2026-04-22T00:00:00+02:00",
  dateModified: dataStrony("/porady/wezwanie-do-zaplaty-parking-market"),
  author: {
    "@type": "Organization",
    name: "Zespół e-kancelaria.app",
    url: "https://e-kancelaria.app",
  },
  publisher: { "@id": ORGANIZACJA_ID },
  mainEntityOfPage: {
    "@type": "WebPage",
    "@id": "https://e-kancelaria.app/porady/wezwanie-do-zaplaty-parking-market",
  },
  image: "https://e-kancelaria.app/og-image.png",
  articleSection: "Prawo konsumenckie",
  inLanguage: "pl",
};

const breadcrumbs = breadcrumbSchema([
  { name: "Start", url: "/" },
  { name: "Porady prawne", url: "/porady" },
  { name: "Wezwanie za parking pod marketem", url: "/porady/wezwanie-do-zaplaty-parking-market" },
]);

const faqSchema = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: [
    {
      "@type": "Question",
      name: "Czy muszę zapłacić wezwanie od APCOA / City Parking Group?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "To zależy od okoliczności sprawy. Firma parkingowa, która dochodzi roszczenia, musi wykazać jego podstawę, w tym zawarcie umowy (art. 6 KC). Regulamin wiąże drugą stronę, jeżeli został jej doręczony przed zawarciem umowy (art. 384 § 1 KC), a w umowach z konsumentami powszechnie zawieranych w drobnych, bieżących sprawach życia codziennego — jeżeli konsument mógł się z łatwością dowiedzieć o jego treści (art. 384 § 2 KC). Samo wjechanie na parking nie przesądza więc automatycznie o akceptacji regulaminu.",
      },
    },
    {
      "@type": "Question",
      name: "Co się stanie, jeśli nie zapłacę wezwania?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Firma parkingowa może wysyłać kolejne monity, skierować sprawę do firmy windykacyjnej lub pozwać Cię do sądu. Jeśli otrzymasz nakaz zapłaty wydany w postępowaniu upominawczym, masz dwa tygodnie od jego doręczenia na wniesienie sprzeciwu (art. 480² § 2 pkt 1 i art. 505 § 1 KPC); nakaz zapłaty, od którego nie wniesiono środka zaskarżenia, ma skutki prawomocnego wyroku (art. 480² § 4 KPC). W postępowaniu nakazowym środkiem zaskarżenia są zarzuty (art. 493 KPC).",
      },
    },
    {
      "@type": "Question",
      name: "Czy komornik może zająć konto za niezapłacone wezwanie za parking?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Podstawą egzekucji jest tytuł wykonawczy, czyli tytuł egzekucyjny (np. orzeczenie sądu prawomocne lub podlegające natychmiastowemu wykonaniu) zaopatrzony w klauzulę wykonalności (art. 776 i 777 KPC). Samo wezwanie do zapłaty lub monit firmy windykacyjnej nie jest tytułem wykonawczym i nie daje takich uprawnień.",
      },
    },
    {
      "@type": "Question",
      name: "Kiedy roszczenie za parking się przedawnia?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Zgodnie z art. 118 KC roszczenia związane z prowadzeniem działalności gospodarczej przedawniają się z upływem trzech lat, a koniec terminu przypada na ostatni dzień roku kalendarzowego. Bieg przedawnienia rozpoczyna się od dnia, w którym roszczenie stało się wymagalne (art. 120 § 1 KC). Po upływie terminu przedawnienia dłużnik może uchylić się od zaspokojenia roszczenia (art. 117 § 2 KC), a roszczenia przysługującego przeciwko konsumentowi nie można już dochodzić (art. 117 § 2¹ KC).",
      },
    },
    {
      "@type": "Question",
      name: "Jak napisać odpowiedź na wezwanie do zapłaty?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "W odpowiedzi można zakwestionować: (1) zawarcie umowy — brak dowodu akceptacji regulaminu (art. 384 KC), (2) wysokość opłaty — kara umowna rażąco wygórowana może zostać zmniejszona (art. 484 § 2 KC), a postanowienia umowne nieuzgodnione indywidualnie, rażąco naruszające interesy konsumenta, nie wiążą go (art. 385¹ § 1 KC), (3) podstawę roszczenia — jeżeli nie opiera się ono na umowie, firma musi wykazać jego przesłanki (art. 6 KC). Odpowiedź na wezwanie przedsądowe zwykle nie jest wymagana formalnie, ale uporządkowane pismo pomaga zabezpieczyć Twoje stanowisko.",
      },
    },
  ],
};

/* ─── PAGE ──────────────────────────────────────────────────────────────── */

export default function WezwanieParkingMarketPage() {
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
                Wezwanie za parking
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
                  Prawo konsumenckie
                </span>
                <span className="flex items-center gap-1.5 text-sm" style={{ color: "var(--color-text-light-muted)" }}>
                  <Clock size={14} />
                  7 min czytania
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
                Wezwanie do zapłaty za parking pod Lidlem, Biedronką czy Carrefourem — czy musisz płacić?
              </h1>

              <p
                className="text-lg md:text-xl leading-relaxed max-w-2xl"
                style={{ color: "var(--color-text-light-secondary)" }}
              >
                APCOA Parking, City Parking Group, Mobilet, BUP — jeśli przyszedł list
                z żądaniem zapłaty kilkuset złotych albo więcej za „nieuprawniony postój”,
                <strong> nie płać automatycznie</strong>. Sprawdź, na jakiej podstawie
                roszczenie jest dochodzone i co zrobić.
              </p>
            </div>
          </div>
        </header>

        {/* ── CONTENT ──────────────────────────────────────────── */}
        <article className="mx-auto max-w-3xl px-6 py-16">
          <FilmPoradnika film={filmyPoradnikow["wezwanie-do-zaplaty-parking-market"]} className="mt-0 mb-12" />
          <div className="prose prose-lg max-w-none text-[var(--color-text-primary)]">

            {/* Intro / problem */}
            <p className="text-lg leading-relaxed mb-6">
              Parkingi pod supermarketami w Polsce bywają zarządzane przez
              zewnętrzne firmy parkingowe — APCOA, City Parking Group, Mobilet, Dust Parking,
              Parking Solutions. Część z nich identyfikuje pojazdy na podstawie tablic rejestracyjnych
              i wysyła wezwania do zapłaty kierowcom, którzy według nadawcy przekroczyli dozwolony czas
              postoju lub nie zarejestrowali pojazdu.
            </p>
            <p className="text-lg leading-relaxed mb-10">
              Wezwania opiewają zwykle na <strong>kilkaset złotych</strong>, a w kolejnych
              monitach kwota bywa podwyższana. Samo wezwanie nie jest jednak
              orzeczeniem sądu ani <strong>tytułem wykonawczym</strong>, a podstawę roszczenia
              można sprawdzić i zakwestionować.
            </p>

            {/* Short answer */}
            <div
              className="my-10 p-6 rounded-[var(--radius-card)] border-l-4 flex gap-4"
              style={{
                borderLeftColor: "var(--color-brand-primary)",
                background: "var(--color-bg-card)",
              }}
            >
              <CheckCircle2 size={24} className="text-[var(--color-brand-primary)] shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold mb-2">Krótka odpowiedź</p>
                <p className="text-base leading-relaxed">
                  To, <strong>czy musisz płacić, zależy od okoliczności</strong>. Firma
                  parkingowa, która dochodzi roszczenia, musi wykazać jego podstawę, w tym
                  zawarcie umowy (art. 6 KC) — a samo wjechanie na parking nie przesądza
                  automatycznie o akceptacji regulaminu, jeśli ten nie był doręczony przed
                  zawarciem umowy, a konsument nie mógł się z łatwością zapoznać z jego treścią
                  (art. 384 KC).
                </p>
              </div>
            </div>

            <h2 id="podstawa-prawna" className="text-2xl md:text-3xl font-bold mt-14 mb-5 font-display">
              Podstawa prawna — co mówi Kodeks Cywilny
            </h2>
            <p className="mb-4">
              Firmy parkingowe próbują skonstruować swoje roszczenie jako <strong>stosunek
              umowny</strong>: regulamin parkingu na tablicy = oferta (art. 66 KC), wjazd pojazdem
              = przyjęcie oferty przez przystąpienie do wykonania umowy (art. 69 KC). Na tej podstawie żądają
              „kary umownej” za naruszenie regulaminu.
            </p>
            <p className="mb-4">
              Problem: regulamin <strong>wiąże drugą stronę, jeżeli został jej doręczony przed
              zawarciem umowy</strong> (art. 384 § 1 KC). W umowach z konsumentami powszechnie
              zawieranych w drobnych, bieżących sprawach życia codziennego wystarczy, że konsument
              mógł się z łatwością dowiedzieć o treści regulaminu (art. 384 § 2 KC). Dlatego
              znaczenie ma, czy regulamin był faktycznie dostępny i czytelny. Wątpliwości mogą
              budzić na przykład:
            </p>
            <ul className="list-disc ml-6 space-y-2 mb-6">
              <li>Tablica z regulaminem umieszczona zbyt wysoko, zbyt daleko
                od wjazdu albo zasłonięta.</li>
              <li>Regulamin zapisany drobną czcionką, nieczytelną z samochodu.</li>
              <li>Brak realnej możliwości przeczytania wielostronicowego regulaminu
                przed wjazdem.</li>
            </ul>
            <p className="mb-4">
              <strong>Brak zawarcia umowy</strong> oznacza brak podstawy do żądania kary umownej,
              którą zastrzega się w umowie (art. 483 § 1 KC). Jeżeli umowa została zawarta,
              kara umowna rażąco wygórowana może zostać zmniejszona (art. 484 § 2 KC), a postanowienia
              nieuzgodnione indywidualnie, rażąco naruszające interesy konsumenta, nie wiążą go
              (art. 385¹ § 1 KC). Gdy umowy brak, firma parkingowa może co najwyżej
              próbować dochodzić roszczenia na innych podstawach — a wówczas to na niej spoczywa
              ciężar wykazania jego przesłanek (art. 6 KC).
            </p>

            <h2 id="co-robic" className="text-2xl md:text-3xl font-bold mt-14 mb-5 font-display">
              Co zrobić po otrzymaniu wezwania — 5 kroków
            </h2>
            <ol className="space-y-5 mb-6">
              <li className="flex gap-4">
                <span className="shrink-0 w-8 h-8 rounded-full bg-[var(--color-brand-primary)] text-white font-semibold text-sm flex items-center justify-center">1</span>
                <div>
                  <p className="font-semibold mb-1">Nie panikuj i nie płać od razu</p>
                  <p className="text-[var(--color-text-secondary)]">
                    Wezwanie do zapłaty to nie nakaz zapłaty i nie tytuł wykonawczy.
                    Zajęcia konta lub pensji dokonuje komornik na podstawie tytułu
                    wykonawczego (art. 776 KPC), a nie firma parkingowa na podstawie samego wezwania.
                  </p>
                </div>
              </li>
              <li className="flex gap-4">
                <span className="shrink-0 w-8 h-8 rounded-full bg-[var(--color-brand-primary)] text-white font-semibold text-sm flex items-center justify-center">2</span>
                <div>
                  <p className="font-semibold mb-1">Zachowaj wszystkie dokumenty</p>
                  <p className="text-[var(--color-text-secondary)]">
                    Zdjęcia parkingu (jeśli masz), paragon ze sklepu, kopia wezwania.
                    Te dowody mogą być potrzebne, jeśli sprawa trafi do sądu.
                  </p>
                </div>
              </li>
              <li className="flex gap-4">
                <span className="shrink-0 w-8 h-8 rounded-full bg-[var(--color-brand-primary)] text-white font-semibold text-sm flex items-center justify-center">3</span>
                <div>
                  <p className="font-semibold mb-1">Sprawdź szczegóły wezwania</p>
                  <p className="text-[var(--color-text-secondary)]">
                    Data, godzina, miejsce, numer rejestracyjny — musi się zgadzać.
                    Wezwania mogą zawierać błędy (niewłaściwy numer, niewłaściwa data),
                    które świadczą o tym, że roszczenie nie dotyczy Ciebie albo nie zostało
                    należycie wykazane.
                  </p>
                </div>
              </li>
              <li className="flex gap-4">
                <span className="shrink-0 w-8 h-8 rounded-full bg-[var(--color-brand-primary)] text-white font-semibold text-sm flex items-center justify-center">4</span>
                <div>
                  <p className="font-semibold mb-1">Możesz odpowiedzieć lub zignorować</p>
                  <p className="text-[var(--color-text-secondary)]">
                    Możliwe są dwie strategie:{" "}
                    <strong>a) nie odpowiadać</strong> — samo wezwanie przedsądowe nie jest
                    orzeczeniem sądu, ale nie wyklucza wniesienia pozwu.{" "}
                    <strong>b) napisać odpowiedź</strong> — uporządkowane pismo kwestionujące
                    podstawę roszczenia pozwala zabezpieczyć Twoje stanowisko. W odpowiedzi
                    nie uznawaj roszczenia — uznanie przerywa bieg przedawnienia (art. 123 § 1 pkt 2 KC).
                  </p>
                </div>
              </li>
              <li className="flex gap-4">
                <span className="shrink-0 w-8 h-8 rounded-full bg-[var(--color-brand-primary)] text-white font-semibold text-sm flex items-center justify-center">5</span>
                <div>
                  <p className="font-semibold mb-1">Jeśli dostaniesz nakaz zapłaty — sprzeciw w 2 tygodnie</p>
                  <p className="text-[var(--color-text-secondary)]">
                    Jeśli sprawa trafi do sądu, możesz otrzymać nakaz zapłaty. W postępowaniu
                    upominawczym masz <strong>dwa tygodnie</strong> od doręczenia nakazu na
                    złożenie sprzeciwu (art. 480² § 2 pkt 1 KPC) — nakaz zapłaty, od którego
                    nie wniesiono środka zaskarżenia, ma skutki prawomocnego wyroku (art. 480² § 4 KPC),
                    co otwiera drogę do egzekucji komorniczej.{" "}
                    <Link
                      href="/porady/sprzeciw-od-nakazu-zaplaty"
                      className="text-[var(--color-brand-primary)] underline hover:no-underline"
                    >
                      Czytaj jak napisać sprzeciw →
                    </Link>
                  </p>
                </div>
              </li>
            </ol>

            <div
              className="my-10 p-6 rounded-[var(--radius-card)] border-l-4 flex gap-4"
              style={{
                borderLeftColor: "var(--color-warning)",
                background: "var(--color-bg-card)",
              }}
            >
              <AlertTriangle size={24} className="text-[var(--color-warning)] shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold mb-2">Uwaga — monity „BUP” i firm windykacyjnych</p>
                <p className="text-base leading-relaxed">
                  Firma parkingowa po pewnym czasie może przekazać sprawę do{" "}
                  <strong>Biura Usług Pozasądowych (BUP)</strong> lub innej firmy windykacyjnej.
                  Monity takich firm brzmią groźnie („sprawa zostanie skierowana na drogę sądową”)
                  — ale firma windykacyjna działająca na zlecenie nie jest organem egzekucyjnym
                  i nie ma uprawnień wykraczających poza uprawnienia wierzyciela. Zajęcie majątku
                  wymaga tytułu wykonawczego (art. 776 KPC) i dokonuje go komornik; o obowiązku
                  zapłaty rozstrzyga sąd.
                </p>
              </div>
            </div>

            <h2 id="kiedy-placic" className="text-2xl md:text-3xl font-bold mt-14 mb-5 font-display">
              Kiedy warto jednak zapłacić
            </h2>
            <p className="mb-4">
              Uczciwość wymaga uwagi: nie każde wezwanie jest bezzasadne. Zapłata jest
              racjonalna, gdy:
            </p>
            <ul className="list-disc ml-6 space-y-2 mb-6">
              <li>Regulamin parkingu był jednoznaczny i dobrze widoczny (np. szlaban z czytnikiem,
                konieczność pobrania biletu przy wjeździe).</li>
              <li>Czas postoju rzeczywiście został przekroczony o wiele godzin lub dni.</li>
              <li>Kwota jest niska (np. 50-100 zł) i nie warto angażować się w spór.</li>
              <li>Parking był prywatny i oznakowany wyraźnie („parking płatny”, tabliczki
                z regulaminem przy każdym miejscu).</li>
            </ul>
            <p className="mb-6">
              Jeśli regulamin był niewątpliwy i faktycznie doszło do jego naruszenia — zapłata zamyka sprawę.
              Ocena zależy od tego, czy w Twojej sprawie warunki te rzeczywiście zostały spełnione.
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
                Gotowe pismo — odpowiedź na wezwanie albo sprzeciw od nakazu zapłaty
              </h3>
              <p className="text-base mb-6 max-w-xl" style={{ color: "var(--color-text-light-secondary)" }}>
                Kancelaria pomocy prawnej online (e-kancelaria.app) przygotuje profesjonalną odpowiedź kwestionującą
                podstawę prawną wezwania lub pełny sprzeciw od nakazu zapłaty — gotowy do
                wysłania. Od {NAJTANSZY_PAKIET_Z_PISMEM.price} zł netto, w ~{MINUT_ANALIZY} od zgłoszenia.
              </p>
              <Link
                href="/zgloszenie?topic=windykacja&podtyp=wezwanie-zaplaty"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-[var(--radius-button)] bg-[var(--color-brand-primary)] text-white font-semibold hover:bg-[var(--color-brand-primary-hover)] transition-colors"
              >
                Rozpocznij — od {NAJTANSZY_PAKIET_Z_PISMEM.price} zł netto
                <ArrowRight size={16} />
              </Link>
            </div>

            {/* Related */}
            <div className="mt-12 rounded-[var(--radius-card)] border border-[var(--color-border-subtle)] p-6">
              <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--color-brand-primary)] mb-3">
                Powiązane porady
              </p>
              <ul className="space-y-2">
                <li>
                  <Link
                    href="/porady/sprzeciw-od-nakazu-zaplaty"
                    className="flex items-center justify-between gap-3 text-sm hover:text-[var(--color-brand-primary)] transition-colors"
                  >
                    <span>Jak napisać sprzeciw od nakazu zapłaty</span>
                    <ArrowRight size={14} className="shrink-0 opacity-50" />
                  </Link>
                </li>
                <li>
                  <Link
                    href="/porady/windykacja-jak-sie-bronic"
                    className="flex items-center justify-between gap-3 text-sm hover:text-[var(--color-brand-primary)] transition-colors"
                  >
                    <span>Windykacja — jak się bronić skutecznie</span>
                    <ArrowRight size={14} className="shrink-0 opacity-50" />
                  </Link>
                </li>
                <li>
                  <Link
                    href="/porady/reklamacja-konsumenta"
                    className="flex items-center justify-between gap-3 text-sm hover:text-[var(--color-brand-primary)] transition-colors"
                  >
                    <span>Reklamacja towaru — jak skutecznie złożyć</span>
                    <ArrowRight size={14} className="shrink-0 opacity-50" />
                  </Link>
                </li>
              </ul>
            </div>

            <p className="mt-12 text-xs text-[var(--color-text-muted)]">
              Ostatnia aktualizacja: kwiecień 2026.
            </p>
          </div>
          <AnimacjaMarki animacja={animacje.mandatyParking} />
        </article>
        <PismoWPoradniku slug="wezwanie-do-zaplaty-parking-market" />
        <PomocPrawnaWMiescie kategoria="windykacja" />
        <SekcjaFaq pytania={faqSchema.mainEntity} />
      </main>
      <ZastrzezeniePrawne />
      <PrzepisyPoradnika slug="wezwanie-do-zaplaty-parking-market" />
      <Footer />
    </>
  );
}
