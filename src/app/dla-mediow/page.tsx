import type { Metadata } from "next";
import Link from "next/link";
import {
  Newspaper,
  Mic,
  BarChart3,
  Image as ImageIcon,
  Clock,
  Users,
  Scale,
  FileText,
  Mail,
  Download,
  CheckCircle2,
  Sparkles,
  Building,
  ArrowRight,
} from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import MediaContactForm from "@/components/form/MediaContactForm";
import { breadcrumbSchema } from "@/lib/schema";

export const metadata: Metadata = {
  title: "Strefa dla mediów — kontakt prasowy, press kit, wypowiedzi",
  description:
    "Kontakt prasowy e-kancelaria.app: wywiady z założycielem, komentarze eksperckie, press kit, dane rynkowe z Legal Atlas. Odpowiadamy w 24h, w pilnych sprawach w 4h.",
  keywords: [
    "kontakt prasowy e-kancelaria",
    "press kit legal-tech polska",
    "rzecznik prasowy e-kancelaria",
    "wywiad ai prawo",
    "danaco core media",
    "strefa dla mediów",
  ],
  alternates: { canonical: "https://e-kancelaria.app/dla-mediow" },
  openGraph: {
    title: "Strefa dla mediów — e-kancelaria.app",
    description:
      "Kontakt prasowy, press kit, wypowiedzi eksperckie, dane rynkowe. Formularz kontaktowy dla dziennikarzy.",
    url: "https://e-kancelaria.app/dla-mediow",
    siteName: "e-kancelaria.app",
    locale: "pl_PL",
    type: "website",
    images: [
      {
        url: "https://e-kancelaria.app/og-image.png",
        width: 1200,
        height: 630,
        alt: "Strefa dla mediów — e-kancelaria.app",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Strefa dla mediów — e-kancelaria.app",
    description: "Kontakt prasowy, press kit, wypowiedzi eksperckie.",
    images: ["https://e-kancelaria.app/og-image.png"],
  },
};

const breadcrumbs = breadcrumbSchema([
  { name: "Start", url: "/" },
  { name: "Strefa dla mediów", url: "/dla-mediow" },
]);

/* ─── DANE ──────────────────────────────────────────────────────────── */

const mediaOptions = [
  {
    Icon: Mic,
    title: "Wywiad / komentarz ekspercki",
    desc: "Założyciel, zespół prawny, CTO. Tematy: AI w prawie, dostępność pomocy prawnej, statystyki sądów, legal-tech w Polsce.",
  },
  {
    Icon: BarChart3,
    title: "Dane z Legal Atlas",
    desc: "Publiczne statystyki: nakazy zapłaty per województwo, consumer loss rate top 10 sądów, trendy kwartalne. Gotowe do cytowania z atrybucją.",
  },
  {
    Icon: ImageIcon,
    title: "Press kit",
    desc: "Logo (SVG/PNG), zdjęcia zespołu, fact sheet, zrzuty ekranu platformy. Warunki: atrybucja „e-kancelaria.app — platforma Danaco Holding Group”.",
  },
  {
    Icon: FileText,
    title: "Raporty branżowe",
    desc: "White papers: „Stan windykacji w Polsce 2026”, „AI w sądach: co jest legalne, co nie”, „Jak Polacy korzystają z pomocy prawnej online”.",
  },
];

const factSheet = [
  { label: "Rok założenia", value: "2025" },
  { label: "Spółka-matka", value: "Danaco Holding Group" },
  { label: "Technologia", value: "Danaco Core LexAI™" },
  { label: "Główne produkty", value: "Analiza sprawy, pismo procesowe, Legal Atlas, Biblioteka Precedensów" },
  { label: "Zasięg", value: "Cała Polska, 20+ miast z dedykowanymi stronami" },
  { label: "Ceny", value: "Od 99 zł (konsument), indywidualnie dla B2B" },
  { label: "Zgodność", value: "RODO, AES-256, serwery w UE" },
  { label: "Kontakt prasowy", value: "support@e-kancelaria.app" },
];

const tematyBadania = [
  "Czy AI może zastąpić prawnika — rzeczywistość vs marketing",
  "Statystyki nakazów zapłaty — gdzie w Polsce ludzie tracą pieniądze",
  "Pro Bono Layer: model 1-for-1 w legal-tech",
  "Dlaczego 76% Polaków nie korzysta z pomocy prawnej mimo, że jej potrzebuje",
  "Jak działa silnik analizy sprawy Danaco Core — case study",
  "Przyszłość automatyzacji pism procesowych w Polsce",
];

const zasady = [
  "Każda wypowiedź przed publikacją jest autoryzowana — zgodnie z prawem prasowym (art. 14 ust. 2).",
  "Dane z Legal Atlas można cytować bez zgody, z obowiązkową atrybucją „Źródło: Legal Atlas e-kancelaria.app”.",
  "Materiały z press kit (logo, zdjęcia) można używać w kontekście editorialnym bez pytania.",
  "W pilnych zapytaniach z deadline < 24h odpowiadamy w ciągu 4h roboczych.",
  "Nie komentujemy indywidualnych spraw klientów — nawet na anonimowej bazie.",
  "Nie publikujemy wypowiedzi „off the record” bez wyraźnej zgody w formie pisemnej.",
];

export default function DlaMediowPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbs) }}
      />

      <Navbar />

      <main className="min-h-screen" style={{ background: "var(--color-bg-page)" }}>
        {/* ── HERO ─────────────────────────────────────────────────── */}
        <section
          className="relative overflow-hidden py-20 md:py-28 px-6"
          style={{
            background:
              "linear-gradient(135deg, var(--color-bg-hero) 0%, #0c1f14 100%)",
          }}
        >
          {/* Grid texture */}
          <div
            className="absolute inset-0 opacity-[0.04]"
            style={{
              backgroundImage:
                "linear-gradient(rgba(255,255,255,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.5) 1px, transparent 1px)",
              backgroundSize: "56px 56px",
            }}
          />
          {/* Gold glow */}
          <div
            className="absolute top-0 left-1/2 -translate-x-1/2 w-[620px] h-[620px] rounded-full opacity-15"
            style={{
              background:
                "radial-gradient(circle, var(--color-brand-gold) 0%, transparent 65%)",
            }}
          />

          <div className="relative mx-auto max-w-[var(--container-wide)]">
            <div className="max-w-4xl">
            <div
              className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border mb-6"
              style={{
                background: "rgba(174,138,56,0.08)",
                borderColor: "rgba(174,138,56,0.3)",
              }}
            >
              <Newspaper size={14} style={{ color: "var(--color-brand-gold)" }} />
              <span
                className="text-xs font-semibold uppercase tracking-widest"
                style={{ color: "var(--color-brand-gold)" }}
              >
                Strefa dla mediów
              </span>
            </div>

            <h1
              className="text-4xl md:text-6xl font-bold font-display mb-6 leading-tight"
              style={{
                fontFamily: "var(--font-display)",
                color: "var(--color-text-light)",
              }}
            >
              Kontakt prasowy,{" "}
              <span style={{ color: "var(--color-brand-gold)" }}>dane rynkowe</span>,<br />
              wypowiedzi eksperckie.
            </h1>

            <p
              className="text-lg md:text-xl max-w-3xl mb-10 leading-relaxed"
              style={{ color: "var(--color-text-light-secondary)" }}
            >
              Jesteśmy dostępni dla dziennikarzy, redaktorów i freelancerów. Komentujemy rynek
              legal-tech, udostępniamy dane z Legal Atlas, umawiamy wywiady. Odpowiadamy
              w ciągu 24h roboczych.
            </p>

            <div className="flex flex-col sm:flex-row gap-4 mb-12">
              <a
                href="#formularz"
                className="inline-flex items-center justify-center gap-2 px-8 py-4 rounded-[var(--radius-button)] font-semibold text-base transition-colors"
                style={{
                  background: "var(--color-brand-gold)",
                  color: "#fff",
                }}
              >
                Formularz prasowy
                <ArrowRight size={18} />
              </a>
              <a
                href="mailto:support@e-kancelaria.app?subject=Zapytanie%20prasowe"
                className="inline-flex items-center justify-center gap-2 px-8 py-4 rounded-[var(--radius-button)] font-semibold text-base transition-colors"
                style={{
                  border: "1px solid rgba(174,138,56,0.4)",
                  color: "var(--color-brand-gold)",
                }}
              >
                <Mail size={16} /> Napisz bezpośrednio
              </a>
            </div>

            {/* Stats */}
            <div className="flex flex-wrap gap-6 md:gap-12">
              {[
                { Icon: Clock, value: "24h", label: "Czas odpowiedzi" },
                { Icon: Clock, value: "4h", label: "Deadline < 24h" },
                { Icon: Users, value: "5 000+", label: "przeanalizowanych spraw" },
                { Icon: Scale, value: "16/16", label: "województw w Legal Atlas" },
              ].map(({ Icon, value, label }) => (
                <div key={label}>
                  <Icon
                    size={18}
                    className="mb-1"
                    style={{ color: "var(--color-brand-gold)" }}
                  />
                  <div
                    className="text-2xl md:text-3xl font-bold font-display"
                    style={{
                      fontFamily: "var(--font-display)",
                      color: "var(--color-brand-gold)",
                    }}
                  >
                    {value}
                  </div>
                  <div
                    className="text-xs mt-0.5 tracking-wide uppercase"
                    style={{ color: "var(--color-text-light-muted)" }}
                  >
                    {label}
                  </div>
                </div>
              ))}
            </div>
            </div>
          </div>
        </section>

        {/* ── CO OFERUJEMY MEDIOM ───────────────────────────────────── */}
        <section
          className="py-20 px-6"
          style={{ background: "var(--color-bg-page)" }}
        >
          <div className="mx-auto max-w-[var(--container-wide)]">
            <div className="text-center mb-12">
              <p
                className="text-sm font-semibold tracking-widest uppercase mb-3"
                style={{ color: "var(--color-brand-primary)" }}
              >
                Co oferujemy redakcjom
              </p>
              <h2
                className="text-3xl md:text-4xl font-bold font-display"
                style={{
                  fontFamily: "var(--font-display)",
                  color: "var(--color-text-primary)",
                }}
              >
                Cztery rodzaje wsparcia dla mediów
              </h2>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              {mediaOptions.map(({ Icon, title, desc }) => (
                <div
                  key={title}
                  className="rounded-[var(--radius-card)] p-8"
                  style={{
                    background: "var(--color-bg-surface)",
                    border: "1px solid var(--color-border-subtle)",
                    boxShadow: "var(--shadow-sm)",
                  }}
                >
                  <div
                    className="w-12 h-12 rounded-xl flex items-center justify-center mb-5"
                    style={{ background: "var(--color-bg-brand-subtle)" }}
                  >
                    <Icon
                      size={22}
                      style={{ color: "var(--color-brand-primary)" }}
                    />
                  </div>
                  <h3
                    className="text-xl font-bold mb-3"
                    style={{
                      fontFamily: "var(--font-display)",
                      color: "var(--color-text-primary)",
                    }}
                  >
                    {title}
                  </h3>
                  <p
                    className="text-sm leading-relaxed"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    {desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── FACT SHEET ─────────────────────────────────────────────── */}
        <section
          className="py-20 px-6"
          style={{ background: "var(--color-bg-surface)" }}
        >
          <div className="mx-auto max-w-[var(--container-wide)] grid lg:grid-cols-2 gap-10">
            <div>
              <p
                className="text-sm font-semibold tracking-widest uppercase mb-3"
                style={{ color: "var(--color-brand-primary)" }}
              >
                Fact sheet
              </p>
              <h2
                className="text-3xl md:text-4xl font-bold font-display mb-4"
                style={{
                  fontFamily: "var(--font-display)",
                  color: "var(--color-text-primary)",
                }}
              >
                Najważniejsze fakty o platformie
              </h2>
              <p
                className="text-base leading-relaxed mb-6"
                style={{ color: "var(--color-text-secondary)" }}
              >
                Gotowe dane do cytowania. Wszystkie informacje można używać w materiałach
                redakcyjnych z atrybucją źródła.
              </p>
              <div className="flex flex-col sm:flex-row gap-3">
                <a
                  href="mailto:support@e-kancelaria.app?subject=Press%20kit%20%E2%80%94%20e-kancelaria.app"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-[var(--radius-button)] font-medium text-sm transition-colors"
                  style={{
                    background: "var(--color-brand-primary)",
                    color: "#fff",
                  }}
                >
                  <Download size={16} /> Poproś o press kit
                </a>
                <Link
                  href="/legal-atlas"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-[var(--radius-button)] font-medium text-sm border transition-colors"
                  style={{
                    borderColor: "var(--color-border-default)",
                    color: "var(--color-text-primary)",
                  }}
                >
                  <BarChart3 size={16} /> Zobacz Legal Atlas
                </Link>
              </div>
            </div>

            <div
              className="rounded-[var(--radius-card)] overflow-hidden"
              style={{
                background: "var(--color-bg-page)",
                border: "1px solid var(--color-border-subtle)",
              }}
            >
              <table className="w-full text-sm">
                <tbody>
                  {factSheet.map((r, i) => (
                    <tr
                      key={r.label}
                      style={{
                        borderBottom:
                          i < factSheet.length - 1
                            ? "1px solid var(--color-border-subtle)"
                            : undefined,
                      }}
                    >
                      <td
                        className="px-5 py-3 font-semibold align-top w-[42%]"
                        style={{ color: "var(--color-text-muted)" }}
                      >
                        {r.label}
                      </td>
                      <td
                        className="px-5 py-3"
                        style={{ color: "var(--color-text-primary)" }}
                      >
                        {r.value}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* ── PROPONOWANE TEMATY ─────────────────────────────────────── */}
        <section
          className="py-20 px-6"
          style={{ background: "var(--color-bg-page)" }}
        >
          <div className="mx-auto max-w-[var(--container-wide)]">
            <div className="text-center mb-12">
              <p
                className="text-sm font-semibold tracking-widest uppercase mb-3"
                style={{ color: "var(--color-brand-primary)" }}
              >
                Propozycje tematów
              </p>
              <h2
                className="text-3xl md:text-4xl font-bold font-display mb-3"
                style={{
                  fontFamily: "var(--font-display)",
                  color: "var(--color-text-primary)",
                }}
              >
                O czym chętnie rozmawiamy
              </h2>
              <p
                className="text-base max-w-2xl mx-auto"
                style={{ color: "var(--color-text-secondary)" }}
              >
                Sugerowane kąty ujęcia — oparte na naszych danych i doświadczeniu.
                Gotowi jesteśmy też do tematów, których tu nie ma.
              </p>
            </div>

            <ul className="grid md:grid-cols-2 gap-3">
              {tematyBadania.map((t) => (
                <li
                  key={t}
                  className="flex items-start gap-3 p-4 rounded-xl"
                  style={{
                    background: "var(--color-bg-surface)",
                    border: "1px solid var(--color-border-subtle)",
                  }}
                >
                  <Sparkles
                    size={16}
                    className="shrink-0 mt-0.5"
                    style={{ color: "var(--color-brand-gold)" }}
                  />
                  <span
                    className="text-sm leading-relaxed"
                    style={{ color: "var(--color-text-primary)" }}
                  >
                    {t}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* ── ZASADY WSPÓŁPRACY ──────────────────────────────────────── */}
        <section
          className="py-20 px-6"
          style={{ background: "var(--color-bg-surface)" }}
        >
          <div className="mx-auto max-w-[var(--container-wide)]">
            <div className="text-center mb-12">
              <p
                className="text-sm font-semibold tracking-widest uppercase mb-3"
                style={{ color: "var(--color-brand-primary)" }}
              >
                Zasady współpracy
              </p>
              <h2
                className="text-3xl md:text-4xl font-bold font-display"
                style={{
                  fontFamily: "var(--font-display)",
                  color: "var(--color-text-primary)",
                }}
              >
                Czego się po nas spodziewać
              </h2>
            </div>

            <ul className="grid md:grid-cols-2 gap-4 max-w-4xl mx-auto">
              {zasady.map((z) => (
                <li
                  key={z}
                  className="flex items-start gap-3 p-5 rounded-xl"
                  style={{
                    background: "var(--color-bg-page)",
                    border: "1px solid var(--color-border-subtle)",
                  }}
                >
                  <CheckCircle2
                    size={18}
                    className="shrink-0 mt-0.5"
                    style={{ color: "var(--color-brand-primary)" }}
                  />
                  <span
                    className="text-sm leading-relaxed"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    {z}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* ── FORMULARZ ──────────────────────────────────────────────── */}
        <section
          id="formularz"
          className="py-20 px-6 scroll-mt-20"
          style={{ background: "var(--color-bg-page)" }}
        >
          <div className="mx-auto max-w-3xl">
            <div className="text-center mb-10">
              <p
                className="text-sm font-semibold tracking-widest uppercase mb-3"
                style={{ color: "var(--color-brand-primary)" }}
              >
                Formularz kontaktowy
              </p>
              <h2
                className="text-3xl md:text-4xl font-bold font-display mb-3"
                style={{
                  fontFamily: "var(--font-display)",
                  color: "var(--color-text-primary)",
                }}
              >
                Napisz do zespołu komunikacji
              </h2>
              <p
                className="text-base"
                style={{ color: "var(--color-text-secondary)" }}
              >
                Wiadomość trafi bezpośrednio na{" "}
                <code
                  className="px-1.5 py-0.5 rounded text-sm"
                  style={{
                    background: "var(--color-bg-brand-subtle)",
                    color: "var(--color-brand-primary)",
                  }}
                >
                  support@e-kancelaria.app
                </code>
                .
              </p>
            </div>

            <MediaContactForm />
          </div>
        </section>

        {/* ── CROSS-LINK ────────────────────────────────────────────── */}
        <section
          className="py-12 px-6"
          style={{ background: "var(--color-bg-hero)" }}
        >
          <div className="mx-auto max-w-[var(--container-wide)] flex flex-col md:flex-row items-center justify-between gap-6">
            <div>
              <p
                className="text-xs font-semibold uppercase tracking-widest mb-1"
                style={{ color: "var(--color-brand-gold)" }}
              >
                Dla partnerów B2B
              </p>
              <p
                className="text-lg font-bold"
                style={{ color: "var(--color-text-light)" }}
              >
                Szukasz kontaktu innej natury?
              </p>
              <p
                className="text-sm mt-1"
                style={{ color: "var(--color-text-light-muted)" }}
              >
                Firmy i działy prawne → <Link href="/dla-firm" className="underline">/dla-firm</Link>.
                Kancelarie i prawnicy → <Link href="/dla-kancelarii" className="underline">/dla-kancelarii</Link>.
              </p>
            </div>
            <div className="flex gap-3">
              <Link
                href="/dla-firm"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-[var(--radius-button)] font-medium text-sm transition-colors"
                style={{
                  background: "var(--color-brand-gold-dark)",
                  color: "#fff",
                }}
              >
                <Building size={16} /> Dla firm
              </Link>
              <Link
                href="/dla-kancelarii"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-[var(--radius-button)] font-medium text-sm border transition-colors"
                style={{
                  borderColor: "rgba(174,138,56,0.4)",
                  color: "var(--color-brand-gold)",
                }}
              >
                <Scale size={16} /> Dla kancelarii
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}
