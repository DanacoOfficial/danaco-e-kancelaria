import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Shield,
  Scale,
  Building,
  Target,
  Sparkles,
  Users,
  Lock,
  CheckCircle2,
  Globe,
  Zap,
} from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { breadcrumbSchema } from "@/lib/schema";
import { stronaONas } from "@/lib/marka";
import SekcjaAnimacji from "@/components/media/SekcjaAnimacji";
import FilmMarki from "@/components/media/FilmMarki";
import { animacje, filmy } from "@/data/media";

export const metadata: Metadata = {
  title: "O nas — kto stoi za e-kancelaria.app",
  description:
    "Danaco Holding Group — operator platformy e-kancelaria.app. Technologia Danaco Core LexAI i baza prawa Danaco LEX. Dane firmy, misja, wartości.",
  keywords: [
    "o nas e-kancelaria",
    "danaco holding group",
    "kto stoi za e-kancelaria",
    "zespół e-kancelaria",
    "danaco core lexai",
  ],
  alternates: { canonical: "https://e-kancelaria.app/o-nas" },
  openGraph: {
    title: "O nas — e-kancelaria.app",
    description: "Kto stoi za platformą e-kancelaria.app. Dane firmy, misja, technologia.",
    url: "https://e-kancelaria.app/o-nas",
    siteName: "e-kancelaria.app",
    locale: "pl_PL",
    type: "website",
    images: [{ url: "https://e-kancelaria.app/og-image.png", width: 1200, height: 630, alt: "O nas — e-kancelaria.app" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "O nas — e-kancelaria.app",
    description: "Kto stoi za platformą e-kancelaria.app.",
    images: ["https://e-kancelaria.app/og-image.png"],
  },
};

const breadcrumbs = breadcrumbSchema([
  { name: "Start", url: "/" },
  { name: "O nas", url: "/o-nas" },
]);

const aboutPage = stronaONas(
  "https://e-kancelaria.app/o-nas",
  "O nas — kto stoi za e-kancelaria.app",
  "Danaco Holding Group — operator platformy e-kancelaria.app. Technologia Danaco Core LexAI i baza prawa Danaco LEX. Dane firmy, misja, wartości.",
);

const values = [
  {
    Icon: Scale,
    title: "Precyzja prawna",
    desc: "Każda analiza oparta na aktualnych przepisach i orzecznictwie z bazy Danaco LEX. Wynik wskazuje przepisy i orzeczenia, na których się opiera.",
  },
  {
    Icon: Shield,
    title: "Bezpieczeństwo danych",
    desc: "Połączenie szyfrowane TLS 1.3, dane w Cloudflare szyfrowane w spoczynku (AES-256), aplikacja na serwerach w UE. Nie trenujemy własnych modeli na Twoich dokumentach i nie sprzedajemy danych.",
  },
  {
    Icon: Users,
    title: "Dostępność",
    desc: "Pomoc prawna w zasięgu ręki — bez wizyty u prawnika, bez rejestracji, bez subskrypcji. Jedna opłata, konkretny wynik.",
  },
  {
    Icon: Sparkles,
    title: "Transparentność",
    desc: "Pełna widoczność cen i zakresu usługi. Nie jesteśmy kancelarią — jesteśmy platformą analityczną. Zawsze to podkreślamy.",
  },
];

const stats = [
  { value: "2,8 mln", label: "orzeczeń w bazie prawa" },
  { value: "1,9 mln", label: "artykułów aktów prawnych" },
  { value: "<15 min", label: "średni czas analizy" },
  { value: "24/7", label: "dostępność" },
];

export default function ONasPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbs) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(aboutPage) }}
      />
      <Navbar />
      <main id="main-content">
        {/* HERO */}
        <section
          className="relative pt-[112px] pb-20 overflow-hidden"
          style={{ background: "var(--color-bg-hero)" }}
        >
          <div
            className="absolute inset-0 opacity-[0.03] pointer-events-none"
            style={{
              backgroundImage:
                "repeating-linear-gradient(0deg, transparent, transparent 47px, rgba(255,255,255,0.5) 47px, rgba(255,255,255,0.5) 48px), repeating-linear-gradient(90deg, transparent, transparent 47px, rgba(255,255,255,0.5) 47px, rgba(255,255,255,0.5) 48px)",
            }}
          />
          <div
            className="absolute -top-40 left-1/2 -translate-x-1/2 w-[800px] h-[500px] rounded-full pointer-events-none"
            style={{
              background:
                "radial-gradient(ellipse at center, rgba(174,138,56,0.08) 0%, transparent 70%)",
            }}
          />

          <div className="relative mx-auto max-w-[var(--container-wide)] px-6">
            <div className="max-w-3xl">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-8 h-px bg-[var(--color-brand-gold)]" />
                <span
                  className="text-sm font-semibold uppercase tracking-[0.12em]"
                  style={{ color: "var(--color-brand-gold)" }}
                >
                  O nas
                </span>
              </div>

              <h1
                className="text-5xl md:text-6xl lg:text-7xl font-bold font-display leading-[1.05] mb-6"
                style={{ fontFamily: "var(--font-display)", color: "var(--color-text-light)" }}
              >
                Prawo dostępne dla{" "}
                <span style={{ color: "var(--color-brand-gold)" }}>każdego</span>
              </h1>

              <p
                className="text-lg md:text-xl leading-relaxed mb-10 max-w-2xl"
                style={{ color: "var(--color-text-light-secondary)" }}
              >
                Jesteśmy platformą analizy prawnej online. Łączymy autorską technologię Danaco Core LexAI z bazą prawa Danaco LEX: przepisami i orzecznictwem sądów. Nasz cel: dać każdemu Polakowi dostęp do rzetelnej analizy prawnej — bez barier, bez kolejek, bez stresu.
              </p>

              <div className="flex flex-wrap gap-4">
                <Link
                  href="/zgloszenie"
                  className="inline-flex items-center gap-2 px-7 py-3.5 rounded-[var(--radius-button)] font-semibold text-white transition-colors shadow-lg"
                  style={{ background: "var(--color-brand-primary)" }}
                >
                  Rozpocznij analizę
                  <ArrowRight size={18} />
                </Link>
                <Link
                  href="/jak-to-dziala"
                  className="inline-flex items-center gap-2 px-7 py-3.5 rounded-[var(--radius-button)] font-semibold transition-colors border"
                  style={{
                    borderColor: "rgba(174,138,56,0.5)",
                    color: "var(--color-brand-gold)",
                  }}
                >
                  Jak to działa
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* MISJA */}
        <section className="py-20" style={{ background: "var(--color-bg-page)" }}>
          <div className="mx-auto max-w-[var(--container-wide)] px-6">
            <div className="grid grid-cols-1 lg:grid-cols-[380px_minmax(0,1fr)] gap-12 lg:gap-20">
              <div>
                <div className="flex items-center gap-3 mb-5">
                  <div className="w-8 h-px" style={{ background: "var(--color-brand-gold)" }} />
                  <span
                    className="text-sm font-semibold uppercase tracking-[0.12em]"
                    style={{ color: "var(--color-brand-gold-ink)" }}
                  >
                    Misja
                  </span>
                </div>
                <h2
                  className="text-4xl md:text-5xl font-bold font-display leading-[1.1] mb-5"
                  style={{ fontFamily: "var(--font-display)", color: "var(--color-text-primary)" }}
                >
                  Demokratyzujemy dostęp do prawa
                </h2>
                <p
                  className="text-base leading-relaxed"
                  style={{ color: "var(--color-text-secondary)" }}
                >
                  Profesjonalna pomoc prawna w Polsce kosztuje średnio 500–2000 zł za konsultację. My obniżamy próg do 149 zł netto — bez rezygnacji z jakości.
                </p>
              </div>

              <div className="space-y-6">
                <p
                  className="text-lg leading-relaxed"
                  style={{ color: "var(--color-text-primary)" }}
                >
                  Platforma e-kancelaria.app powstała z przekonania, że dostęp do rzetelnej analizy prawnej nie powinien być przywilejem. Każdy Polak — niezależnie od dochodu, miasta zamieszkania czy złożoności sprawy — zasługuje na konkretną, zrozumiałą i natychmiastową odpowiedź na pytanie „co zrobić?”.
                </p>
                <p
                  className="text-base leading-relaxed"
                  style={{ color: "var(--color-text-secondary)" }}
                >
                  Wykorzystujemy autorską technologię Danaco Core LexAI — silnik analityczny opracowany specjalnie pod polskie prawo, oparty na aktualnych przepisach Kodeksu cywilnego, Kodeksu postępowania cywilnego, Kodeksu pracy i orzecznictwie Sądu Najwyższego. System nie jest prostym czatem — to strukturyzowany potok analizy, który prowadzi sprawę etapami i generuje raport z rekomendacjami oraz, w pakietach obejmujących pismo, projekt pisma procesowego.
                </p>
                <p
                  className="text-base leading-relaxed"
                  style={{ color: "var(--color-text-secondary)" }}
                >
                  Nie zastępujemy adwokata w trudnych sporach sądowych. Dajemy Ci coś innego: pierwszy krok — analizę sytuacji, identyfikację terminów procesowych, konkretne rekomendacje i — w pakietach z pismem — projekt pisma do sprawdzenia, złożenia lub przedłożenia adwokatowi do weryfikacji. W 15 minut. Za 149–549 zł netto.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* WARTOŚCI */}
        <section className="py-20" style={{ background: "var(--color-bg-surface)" }}>
          <div className="mx-auto max-w-[var(--container-wide)] px-6">
            <div className="flex items-center gap-3 mb-5">
              <div className="w-8 h-px" style={{ background: "var(--color-brand-gold)" }} />
              <span
                className="text-sm font-semibold uppercase tracking-[0.12em]"
                style={{ color: "var(--color-brand-gold-ink)" }}
              >
                Wartości
              </span>
            </div>
            <h2
              className="text-4xl md:text-5xl font-bold font-display mb-12"
              style={{ fontFamily: "var(--font-display)", color: "var(--color-text-primary)" }}
            >
              Na czym stoimy
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {values.map((v) => (
                <div
                  key={v.title}
                  className="flex gap-5 p-6 rounded-2xl border transition-colors"
                  style={{
                    background: "var(--color-bg-page)",
                    borderColor: "var(--color-border-subtle)",
                  }}
                >
                  <div
                    className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0"
                    style={{ background: "rgba(174,138,56,0.1)" }}
                  >
                    <v.Icon size={22} style={{ color: "var(--color-brand-gold)" }} />
                  </div>
                  <div>
                    <h3
                      className="text-xl font-bold mb-2"
                      style={{
                        fontFamily: "var(--font-display)",
                        color: "var(--color-text-primary)",
                      }}
                    >
                      {v.title}
                    </h3>
                    <p
                      className="text-sm leading-relaxed"
                      style={{ color: "var(--color-text-secondary)" }}
                    >
                      {v.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <SekcjaAnimacji animacja={animacje.waga} />

        {/* STATYSTYKI */}
        <SekcjaAnimacji animacja={animacje.bezpieczenstwo} />
        <section className="py-16" style={{ background: "var(--color-bg-surface-2)" }}>
          <div className="mx-auto max-w-[var(--container-wide)] px-6">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
              {stats.map((s) => (
                <div key={s.label} className="text-center">
                  <p
                    className="text-4xl md:text-5xl font-bold font-display mb-2"
                    style={{
                      fontFamily: "var(--font-display)",
                      color: "var(--color-brand-gold)",
                    }}
                  >
                    {s.value}
                  </p>
                  <p
                    className="text-sm"
                    style={{ color: "var(--color-text-muted)" }}
                  >
                    {s.label}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* TECHNOLOGIA */}
        <section className="py-20" style={{ background: "var(--color-bg-page)" }}>
          <div className="mx-auto max-w-[var(--container-wide)] px-6">
            <div className="grid grid-cols-1 lg:grid-cols-[380px_minmax(0,1fr)] gap-12 lg:gap-20">
              <div>
                <div className="flex items-center gap-3 mb-5">
                  <div className="w-8 h-px" style={{ background: "var(--color-brand-gold)" }} />
                  <span
                    className="text-sm font-semibold uppercase tracking-[0.12em]"
                    style={{ color: "var(--color-brand-gold-ink)" }}
                  >
                    Technologia
                  </span>
                </div>
                <h2
                  className="text-4xl md:text-5xl font-bold font-display leading-[1.1] mb-5"
                  style={{ fontFamily: "var(--font-display)", color: "var(--color-text-primary)" }}
                >
                  Danaco Core LexAI
                </h2>
                <p
                  className="text-base leading-relaxed"
                  style={{ color: "var(--color-text-secondary)" }}
                >
                  Autorski silnik analizy prawnej. Nie czat z AI — strukturyzowany system diagnostyczny, zaprojektowany specjalnie pod polskie prawo.
                </p>
              </div>

              <div className="space-y-5">
                {[
                  {
                    Icon: Zap,
                    title: "Analiza etapami",
                    desc: "Każda sprawa przechodzi etapy: ustalenie stanu faktycznego, dobór podstaw prawnych i orzecznictwa, strategia oraz — w pakietach z pismem — projekt pisma.",
                  },
                  {
                    Icon: Scale,
                    title: "Kontrola jakości wyniku",
                    desc: "Wynik przechodzi automatyczną kontrolę, m.in. sprawdzenie, czy powołane przepisy i orzeczenia znajdują się w bazie Danaco LEX.",
                  },
                  {
                    Icon: Shield,
                    title: "Baza orzecznictwa",
                    desc: "Baza Danaco LEX z orzecznictwem Sądu Najwyższego, sądów apelacyjnych i innych sądów, z cytatami i wskazaniem sygnatur.",
                  },
                  {
                    Icon: Lock,
                    title: "Prywatność by design",
                    desc: "Nie trenujemy własnych modeli na Twoich dokumentach. Połączenie szyfrowane (TLS 1.3), dane w Cloudflare szyfrowane w spoczynku (AES-256), aplikacja na serwerach w UE.",
                  },
                ].map((item) => (
                  <div
                    key={item.title}
                    className="flex gap-4 p-5 rounded-xl border"
                    style={{
                      background: "var(--color-bg-surface)",
                      borderColor: "var(--color-border-subtle)",
                    }}
                  >
                    <div
                      className="w-10 h-10 rounded-lg flex items-center justify-center shrink-0"
                      style={{ background: "rgba(45,107,72,0.1)" }}
                    >
                      <item.Icon size={18} style={{ color: "var(--color-brand-primary)" }} />
                    </div>
                    <div>
                      <p
                        className="font-semibold mb-1"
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
            </div>
          </div>
        </section>

        {/* DANE FIRMY */}
        <section className="py-16" style={{ background: "var(--color-bg-surface)" }}>
          <div className="mx-auto max-w-[var(--container-wide)] px-6">
            <div className="flex items-center gap-3 mb-8">
              <div className="w-8 h-px" style={{ background: "var(--color-brand-gold)" }} />
              <span
                className="text-sm font-semibold uppercase tracking-[0.12em]"
                style={{ color: "var(--color-brand-gold-ink)" }}
              >
                Dane firmy
              </span>
            </div>

            <div
              className="rounded-2xl p-8 border"
              style={{
                background: "var(--color-bg-page)",
                borderColor: "var(--color-border-subtle)",
              }}
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <p
                    className="text-xs font-semibold uppercase tracking-wider mb-2"
                    style={{ color: "var(--color-text-muted)" }}
                  >
                    Operator platformy
                  </p>
                  <p
                    className="text-xl font-bold mb-1"
                    style={{
                      fontFamily: "var(--font-display)",
                      color: "var(--color-text-primary)",
                    }}
                  >
                    Danaco Holding Group sp. z o.o.
                  </p>
                  <p className="text-sm" style={{ color: "var(--color-text-secondary)" }}>
                    ul. gen. J. Hallera 81<br />
                    43-400 Cieszyn
                  </p>
                </div>

                <div className="space-y-3">
                  <div className="flex gap-4">
                    <div className="min-w-[80px]">
                      <p
                        className="text-xs font-semibold uppercase tracking-wider"
                        style={{ color: "var(--color-text-muted)" }}
                      >
                        KRS
                      </p>
                    </div>
                    <p className="text-sm font-mono" style={{ color: "var(--color-text-primary)" }}>
                      0000882447
                    </p>
                  </div>
                  <div className="flex gap-4">
                    <div className="min-w-[80px]">
                      <p
                        className="text-xs font-semibold uppercase tracking-wider"
                        style={{ color: "var(--color-text-muted)" }}
                      >
                        NIP
                      </p>
                    </div>
                    <p className="text-sm font-mono" style={{ color: "var(--color-text-primary)" }}>
                      5482734802
                    </p>
                  </div>
                  <div className="flex gap-4">
                    <div className="min-w-[80px]">
                      <p
                        className="text-xs font-semibold uppercase tracking-wider"
                        style={{ color: "var(--color-text-muted)" }}
                      >
                        REGON
                      </p>
                    </div>
                    <p className="text-sm font-mono" style={{ color: "var(--color-text-primary)" }}>
                      388115432
                    </p>
                  </div>
                  <div className="flex gap-4">
                    <div className="min-w-[80px]">
                      <p
                        className="text-xs font-semibold uppercase tracking-wider"
                        style={{ color: "var(--color-text-muted)" }}
                      >
                        Kapitał
                      </p>
                    </div>
                    <p className="text-sm" style={{ color: "var(--color-text-primary)" }}>
                      555 000,00 zł
                    </p>
                  </div>
                </div>
              </div>

              <div
                className="mt-6 pt-6 border-t flex flex-col sm:flex-row sm:items-center gap-4"
                style={{ borderColor: "var(--color-border-subtle)" }}
              >
                <a
                  href="mailto:support@e-kancelaria.app"
                  className="inline-flex items-center gap-2 text-sm font-medium"
                  style={{ color: "var(--color-brand-primary)" }}
                >
                  <Target size={16} />
                  support@e-kancelaria.app
                </a>
                <span className="hidden sm:inline text-[var(--color-border-default)]">|</span>
                <a
                  href="mailto:kancelarie@e-kancelaria.app"
                  className="inline-flex items-center gap-2 text-sm font-medium"
                  style={{ color: "var(--color-brand-primary)" }}
                >
                  <Building size={16} />
                  kancelarie@e-kancelaria.app
                </a>
                <span className="hidden sm:inline text-[var(--color-border-default)]">|</span>
                <a
                  href="mailto:b2b@e-kancelaria.app"
                  className="inline-flex items-center gap-2 text-sm font-medium"
                  style={{ color: "var(--color-brand-primary)" }}
                >
                  <Globe size={16} />
                  b2b@e-kancelaria.app
                </a>
              </div>
            </div>

            <div
              className="mt-6 flex gap-4 p-4 rounded-xl"
              style={{
                background: "rgba(174,138,56,0.06)",
                borderColor: "rgba(174,138,56,0.2)",
                borderWidth: "1px",
              }}
            >
              <CheckCircle2
                size={20}
                className="shrink-0 mt-0.5"
                style={{ color: "var(--color-brand-gold)" }}
              />
              <div>
                <p
                  className="font-semibold text-sm mb-1"
                  style={{ color: "var(--color-text-primary)" }}
                >
                  Ważne
                </p>
                <p
                  className="text-sm leading-relaxed"
                  style={{ color: "var(--color-text-secondary)" }}
                >
                  e-kancelaria.app jest platformą analityczną, nie kancelarią adwokacką ani radcowską. Dostarczamy analizę prawną i pisma procesowe oparte na aktualnych przepisach — użyj ich jako materiału pomocniczego lub punkt wyjścia do konsultacji z prawnikiem.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* CTA */}
        <FilmMarki film={filmy.film30} naglowek="Kancelaria pomocy prawnej online – film 30 sekund" />
        <section className="py-20" style={{ background: "var(--color-bg-hero)" }}>
          <div className="mx-auto max-w-[var(--container-wide)] px-6 text-center">
            <div className="flex items-center justify-center gap-3 mb-6">
              <div className="w-8 h-px" style={{ background: "var(--color-brand-gold)" }} />
              <span
                className="text-sm font-semibold uppercase tracking-[0.12em]"
                style={{ color: "var(--color-brand-gold)" }}
              >
                Działaj teraz
              </span>
              <div className="w-8 h-px" style={{ background: "var(--color-brand-gold)" }} />
            </div>

            <h2
              className="text-4xl md:text-5xl lg:text-6xl font-bold font-display leading-[1.1] mb-6"
              style={{ fontFamily: "var(--font-display)", color: "var(--color-text-light)" }}
            >
              Masz sprawę prawną?{" "}
              <span style={{ color: "var(--color-brand-gold)" }}>
                Zacznij od analizy
              </span>
            </h2>
            <p
              className="text-lg mb-10 max-w-xl mx-auto"
              style={{ color: "var(--color-text-light-secondary)" }}
            >
              Opisz sprawę, odbierz analizę z rekomendacjami i gotowe pismo procesowe w 15 minut.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-4">
              <Link
                href="/zgloszenie"
                className="inline-flex items-center gap-2 px-8 py-4 rounded-[var(--radius-button)] font-bold text-white transition-all hover:scale-105 shadow-xl text-base"
                style={{ background: "var(--color-brand-gold-dark)" }}
              >
                Rozpocznij analizę
                <ArrowRight size={18} />
              </Link>
              <Link
                href="/cennik"
                className="inline-flex items-center gap-2 px-8 py-4 rounded-[var(--radius-button)] font-semibold text-base transition-colors border"
                style={{
                  borderColor: "rgba(243,241,235,0.2)",
                  color: "var(--color-text-light-secondary)",
                }}
              >
                Zobacz cennik
              </Link>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
