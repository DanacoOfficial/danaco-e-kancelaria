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
import { breadcrumbSchema } from "@/lib/schema";
import PomocPrawnaWMiescie from "@/components/seo/PomocPrawnaWMiescie";
import SekcjaFaq from "@/components/seo/SekcjaFaq";

/* ─── METADATA ──────────────────────────────────────────────────────────── */

export const metadata: Metadata = {
  title: "Wezwanie za parking pod marketem",
  description:
    "APCOA, City Parking Group wysyła wezwanie na 500 zł za parking pod Lidlem czy Biedronką? W większości przypadków nie musisz płacić. Poznaj swoje prawa.",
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
      "APCOA, City Parking Group wysyła wezwanie na 500 zł? W większości przypadków nie musisz płacić. Poznaj swoje prawa.",
    url: "https://e-kancelaria.app/porady/wezwanie-do-zaplaty-parking-market",
    siteName: "e-kancelaria.app",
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
    description: "Wezwanie na 500 zł? W większości przypadków nie musisz płacić. Poznaj prawa.",
    images: ["https://e-kancelaria.app/og-image.png"],
  },
};

/* ─── JSON-LD ───────────────────────────────────────────────────────────── */

const articleSchema = {
  "@context": "https://schema.org",
  "@type": "Article",
  headline: "Wezwanie za parking pod marketem — czy musisz płacić?",
  description:
    "APCOA, City Parking Group wysyła wezwanie na 500 zł za parking pod Lidlem czy Biedronką? W większości przypadków nie musisz płacić. Poznaj swoje prawa.",
  datePublished: "2026-04-22T00:00:00+02:00",
  dateModified: dataStrony("/porady/wezwanie-do-zaplaty-parking-market"),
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
        text: "W większości przypadków nie. Firmy parkingowe muszą udowodnić, że doszło do zawarcia umowy — samo wjechanie na parking nie jest równoznaczne z akceptacją regulaminu, jeśli ten nie był widoczny i czytelny. Sąd Najwyższy wielokrotnie oddalał takie powództwa.",
      },
    },
    {
      "@type": "Question",
      name: "Co się stanie, jeśli nie zapłacę wezwania?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Firma parkingowa może wysyłać kolejne monity, skierować sprawę do firmy windykacyjnej lub pozwać Cię do sądu. W praktyce większość spraw nigdy nie trafia do sądu, bo koszty procesowe przewyższają kwotę roszczenia. Jeśli trafi — masz 14 dni na sprzeciw od nakazu zapłaty.",
      },
    },
    {
      "@type": "Question",
      name: "Czy komornik może zająć konto za niezapłacone wezwanie za parking?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Tylko po wyroku sądu i klauzuli wykonalności. Samo wezwanie do zapłaty lub monit firmy windykacyjnej nie daje takich uprawnień. Straszenie komornikiem bez wyroku to częsta praktyka firm windykacyjnych i nie ma umocowania prawnego.",
      },
    },
    {
      "@type": "Question",
      name: "Kiedy roszczenie za parking się przedawnia?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Zgodnie z art. 118 KC roszczenia z działalności gospodarczej przedawniają się po 3 latach. Po tym terminie możesz powołać się na przedawnienie i sąd oddali powództwo. Przedawnienie liczy się od daty naruszenia (pozostawienia pojazdu).",
      },
    },
    {
      "@type": "Question",
      name: "Jak napisać odpowiedź na wezwanie do zapłaty?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "W odpowiedzi należy zakwestionować: (1) zawarcie umowy — brak dowodu akceptacji regulaminu, (2) wysokość opłaty — abuzywna kara umowna, (3) podstawę prawną — brak wykazania szkody. Wezwanie nie wymaga formalnej odpowiedzi — można zignorować, ale profesjonalne pismo zmniejsza ryzyko pozwu.",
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
                z żądaniem zapłaty 250, 500 albo 2000 zł za „nieuprawniony postój”,
                najprawdopodobniej <strong>nie musisz go uregulować</strong>. Sprawdź
                dlaczego i co zrobić.
              </p>
            </div>
          </div>
        </header>

        {/* ── CONTENT ──────────────────────────────────────────── */}
        <article className="mx-auto max-w-3xl px-6 py-16">
          <div className="prose prose-lg max-w-none text-[var(--color-text-primary)]">

            {/* Intro / problem */}
            <p className="text-lg leading-relaxed mb-6">
              Parkingi pod supermarketami w Polsce coraz częściej są zarządzane przez
              zewnętrzne firmy parkingowe — APCOA, City Parking Group, Mobilet, Dust Parking,
              Parking Solutions. Ich model biznesowy polega na skanowaniu tablic rejestracyjnych
              i wysyłaniu wezwań do zapłaty kierowcom, którzy rzekomo przekroczyli dozwolony czas
              postoju lub nie zarejestrowali pojazdu.
            </p>
            <p className="text-lg leading-relaxed mb-10">
              Kwoty: najczęściej od <strong>250 do 500 zł</strong>, przy ponownym wezwaniu
              rosnące do 1000-2000 zł. Masowa praktyka — co miesiąc wysyłanych są dziesiątki
              tysięcy takich pism. Większość jest <strong>bezpodstawna</strong>.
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
                  W <strong>większości przypadków nie musisz płacić</strong>. Firmy parkingowe
                  muszą udowodnić przed sądem, że doszło do zawarcia umowy — a samo wjechanie
                  na parking nie jest równoznaczne z akceptacją regulaminu, jeśli ten nie był
                  widoczny i czytelny. Sądy powszechne w Polsce masowo oddalają takie powództwa.
                </p>
              </div>
            </div>

            <h2 id="podstawa-prawna" className="text-2xl md:text-3xl font-bold mt-14 mb-5 font-display">
              Podstawa prawna — co mówi Kodeks Cywilny
            </h2>
            <p className="mb-4">
              Firmy parkingowe próbują skonstruować swoje roszczenie jako <strong>stosunek
              umowny</strong>: regulamin parkingu na tablicy = oferta (art. 66 KC), wjazd pojazdem
              = przyjęcie oferty w sposób dorozumiany (art. 69 KC). Na tej podstawie żądają
              „kary umownej” za naruszenie regulaminu.
            </p>
            <p className="mb-4">
              Problem: aby umowa została skutecznie zawarta, osoba przystępująca musi mieć
              <strong> realną możliwość zapoznania się z regulaminem</strong> (art. 384 KC).
              W praktyce:
            </p>
            <ul className="list-disc ml-6 space-y-2 mb-6">
              <li>Tablica z regulaminem jest często umieszczona zbyt wysoko, zbyt daleko
                od wjazdu, albo zasłonięta.</li>
              <li>Regulamin ma drobną czcionkę nieczytelną z samochodu.</li>
              <li>Kierowca fizycznie nie ma jak przeczytać 2-stronicowego regulaminu
                zanim wjedzie — nie ma na to czasu ani miejsca.</li>
            </ul>
            <p className="mb-4">
              Sąd Najwyższy w uchwale <strong>III CZP 19/19</strong> oraz linia orzecznicza
              sądów okręgowych jednoznacznie wskazują, że <strong>brak zawarcia umowy</strong>
              {" "}oznacza brak podstawy do żądania kary umownej. Firma parkingowa może co najwyżej
              dochodzić roszczenia na zasadach ogólnych — wykazując rzeczywistą szkodę.
              Czego zazwyczaj nie robi, bo żadnej szkody nie ma.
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
                    Firma parkingowa nie może zająć Twojego konta ani pensji bez wyroku sądu.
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
                    Wezwania często zawierają błędy (niewłaściwy numer, niewłaściwa data),
                    które same w sobie są podstawą do uchylenia.
                  </p>
                </div>
              </li>
              <li className="flex gap-4">
                <span className="shrink-0 w-8 h-8 rounded-full bg-[var(--color-brand-primary)] text-white font-semibold text-sm flex items-center justify-center">4</span>
                <div>
                  <p className="font-semibold mb-1">Możesz odpowiedzieć lub zignorować</p>
                  <p className="text-[var(--color-text-secondary)]">
                    Dwie strategie działają w praktyce:{" "}
                    <strong>a) zignorować</strong> — większość wezwań kończy się ponowami,
                    ale nigdy nie trafia do sądu (koszty procesu przewyższają roszczenie).{" "}
                    <strong>b) napisać odpowiedź</strong> — profesjonalne pismo kwestionujące
                    podstawę prawną znacznie zmniejsza szansę na pozew.
                  </p>
                </div>
              </li>
              <li className="flex gap-4">
                <span className="shrink-0 w-8 h-8 rounded-full bg-[var(--color-brand-primary)] text-white font-semibold text-sm flex items-center justify-center">5</span>
                <div>
                  <p className="font-semibold mb-1">Jeśli dostaniesz nakaz zapłaty — sprzeciw w 14 dni</p>
                  <p className="text-[var(--color-text-secondary)]">
                    Rzadko, ale się zdarza. W takim przypadku masz <strong>14 dni</strong> na
                    złożenie sprzeciwu — przekroczenie terminu oznacza prawomocność nakazu
                    i możliwość egzekucji komorniczej.{" "}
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
                <p className="font-semibold mb-2">Uwaga — straszak „BUP”</p>
                <p className="text-base leading-relaxed">
                  Firma parkingowa po kilku miesiącach często przekazuje sprawę do{" "}
                  <strong>Biura Usług Pozasądowych (BUP)</strong> lub innej firmy windykacyjnej.
                  Monity BUP brzmią groźnie („sprawa zostanie skierowana na drogę sądową”)
                  — ale są to w 99% straszaki. Firma windykacyjna nie ma żadnych dodatkowych
                  uprawnień w stosunku do firmy parkingowej. Tylko sąd może nakazać zapłatę.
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
              Ale wezwania „masowe” od firm typu APCOA rzadko spełniają te warunki.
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
                Platforma e-kancelaria.app przygotuje profesjonalną odpowiedź kwestionującą
                podstawę prawną wezwania lub pełny sprzeciw od nakazu zapłaty — gotowy do
                wysłania. Od 399 zł, w ~15 minut od zgłoszenia.
              </p>
              <Link
                href="/zgloszenie?category=windykacja"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-[var(--radius-button)] bg-[var(--color-brand-primary)] text-white font-semibold hover:bg-[var(--color-brand-primary-hover)] transition-colors"
              >
                Rozpocznij — od 399 zł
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
              Ostatnia aktualizacja: kwiecień 2026. Artykuł ma charakter informacyjny i nie
              stanowi porady prawnej. e-kancelaria.app nie jest kancelarią adwokacką —
              jest platformą pomocy prawnej online, która na podstawie Twojej sprawy
              przygotowuje gotowe pisma procesowe.
            </p>
          </div>
        </article>
        <PomocPrawnaWMiescie kategoria="windykacja" />
        <SekcjaFaq pytania={faqSchema.mainEntity} />
      </main>
      <PrzepisyPoradnika slug="wezwanie-do-zaplaty-parking-market" />
      <Footer />
    </>
  );
}
