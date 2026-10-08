import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, CheckCircle2, Clock } from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import BreadcrumbJsonLd from "@/components/seo/BreadcrumbJsonLd";
import SekcjaFaq from "@/components/seo/SekcjaFaq";
import { OdsylaczPomiaru, ZdarzenieWejscia } from "@/components/pomoc/PomiarStronyPomocy";
import { POMOC_WSPOLNE, STRONY_POMOCY, adresKreatoraPomocy, stronaPomocy } from "@/data/landing-pomoc";
import { PORADY } from "@/data/porady";
import { faqPageSchema, jsonLdString } from "@/lib/schema";

export const dynamicParams = false;

export function generateStaticParams(): Array<{ temat: string }> {
  return STRONY_POMOCY.map((s) => ({ temat: s.slug }));
}

type PageProps = { params: Promise<{ temat: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { temat } = await params;
  const s = stronaPomocy(temat);
  if (!s) return {};
  const url = `https://e-kancelaria.app/pomoc/${s.slug}`;
  return {
    title: { absolute: s.title },
    description: s.meta,
    alternates: { canonical: url },
    robots: { index: true, follow: true },
    openGraph: {
      images: [{ url: "https://e-kancelaria.app/og-image.png", width: 1200, height: 630 }],
      title: s.title,
      description: s.meta,
      url,
      siteName: "e-kancelaria.app",
      locale: "pl_PL",
      type: "website",
    },
  };
}

const PRZYCISK_GLOWNY =
  "inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-[var(--radius-button)] bg-[var(--color-brand-primary)] text-white font-semibold hover:bg-[var(--color-brand-primary-hover)] transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-brand-gold)]";
const PRZYCISK_DRUGI =
  "inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-[var(--radius-button)] border border-[var(--color-border-default)] text-[var(--color-text-primary)] font-semibold hover:border-[var(--color-brand-gold)] transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-brand-gold)]";

function Lista({ punkty }: { punkty: string[] }) {
  return (
    <ul className="space-y-2.5">
      {punkty.map((p) => (
        <li key={p} className="flex items-start gap-2.5 text-base text-[var(--color-text-secondary)]">
          <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-[var(--color-brand-primary)]" aria-hidden="true" />
          <span>{p}</span>
        </li>
      ))}
    </ul>
  );
}

export default async function StronaTematu({ params }: PageProps) {
  const { temat } = await params;
  const s = stronaPomocy(temat);
  if (!s) notFound();

  const kreator = adresKreatoraPomocy(s.topic, s.podtyp);
  const poradnik = s.poradnik ? PORADY.find((p) => p.slug === s.poradnik) : undefined;
  const faq = faqPageSchema(s.faq.map(([question, answer]) => ({ question, answer })));

  return (
    <>
      <BreadcrumbJsonLd elementy={[{ name: "Pomoc", url: "/pomoc" }, { name: s.h1, url: `/pomoc/${s.slug}` }]} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(faq) }} />
      <ZdarzenieWejscia temat={s.slug} />
      <Navbar />
      <main id="main-content" tabIndex={-1}>
        <section className="bg-[var(--color-bg-hero)]">
          <div className="max-w-[var(--container-wide)] mx-auto px-6 pt-28 pb-14 lg:pt-36">
            <nav aria-label="Ścieżka" className="text-xs text-[var(--color-text-light-muted)] mb-5">
              <Link href="/" className="hover:underline">Start</Link>
              <span aria-hidden="true"> / </span>
              <Link href="/pomoc" className="hover:underline">Pomoc</Link>
            </nav>
            <p className="text-xs font-semibold tracking-[0.15em] uppercase text-[var(--color-brand-gold)] mb-4">
              {POMOC_WSPOLNE.eyebrow}
            </p>
            <h1 className="max-w-3xl text-3xl md:text-5xl font-bold font-display text-[var(--color-text-light)] leading-tight">
              {s.h1}
            </h1>
            <p className="max-w-2xl mt-5 text-lg text-[var(--color-text-light-muted)]">{s.lead}</p>
            <div className="flex flex-wrap gap-3 mt-8">
              <OdsylaczPomiaru href={kreator} temat={s.slug} ctaId="hero" className={PRZYCISK_GLOWNY}>
                {POMOC_WSPOLNE.ctaGlowne}
                <ArrowRight size={18} aria-hidden="true" />
              </OdsylaczPomiaru>
              <OdsylaczPomiaru
                href="/przyklad-analizy"
                temat={s.slug}
                ctaId="przyklad"
                className={`${PRZYCISK_DRUGI} bg-[var(--color-bg-surface)]`}
              >
                {POMOC_WSPOLNE.ctaDrugie}
              </OdsylaczPomiaru>
            </div>
          </div>
        </section>

        <section className="max-w-[var(--container-narrow)] mx-auto px-6 py-12 space-y-10">
          <div>
            <h2 className="text-2xl font-bold font-display mb-4">Ta strona jest dla Ciebie, jeśli</h2>
            <Lista punkty={s.dla} />
          </div>

          <aside
            aria-labelledby="ramka-termin"
            className="rounded-[var(--radius-card)] border-2 border-[var(--color-brand-gold)] bg-[var(--color-bg-surface)] p-6"
          >
            <h2 id="ramka-termin" className="flex items-center gap-2 text-lg font-bold mb-2">
              <Clock size={20} className="text-[var(--color-brand-gold-ink)]" aria-hidden="true" />
              Termin
            </h2>
            <p className="text-base text-[var(--color-text-secondary)]">{s.termin}</p>
            {poradnik && (
              <p className="mt-3 text-sm">
                Więcej w poradniku:{" "}
                <Link href={`/porady/${poradnik.slug}`} className="text-[var(--color-brand-primary)] underline underline-offset-2">
                  {poradnik.tytul}
                </Link>
              </p>
            )}
          </aside>

          <div>
            <h2 className="text-2xl font-bold font-display mb-4">Co dostajesz w raporcie</h2>
            <Lista punkty={s.dostajesz} />
            {s.ctaDodatkowe && (
              <OdsylaczPomiaru
                href={adresKreatoraPomocy(s.ctaDodatkowe.topic, s.ctaDodatkowe.podtyp)}
                temat={s.slug}
                ctaId="dodatkowy"
                className={`${PRZYCISK_DRUGI} mt-6`}
              >
                {s.ctaDodatkowe.etykieta}
                <ArrowRight size={18} aria-hidden="true" />
              </OdsylaczPomiaru>
            )}
          </div>

          <div>
            <h2 className="text-2xl font-bold font-display mb-5">Jak to działa</h2>
            <ol className="grid gap-4 sm:grid-cols-3">
              {POMOC_WSPOLNE.kroki.map(([tytul, opis], i) => (
                <li key={tytul} className="rounded-[var(--radius-card)] border border-[var(--color-border-subtle)] p-5">
                  <span className="block text-xs font-bold tracking-widest text-[var(--color-brand-gold-ink)] mb-2">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span className="block font-semibold mb-1">{tytul}</span>
                  <span className="block text-sm text-[var(--color-text-secondary)]">{opis}</span>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <div className="max-w-[var(--container-narrow)] mx-auto">
          <SekcjaFaq pytania={faq.mainEntity} />
        </div>

        <section className="max-w-[var(--container-narrow)] mx-auto px-6 pb-14">
          <div className="rounded-[var(--radius-card)] bg-[var(--color-bg-surface-2)] p-6 sm:p-8">
            <p className="text-base text-[var(--color-text-secondary)]">{POMOC_WSPOLNE.zakres}</p>
            <Link href="/cennik" className="inline-block mt-3 text-sm font-semibold text-[var(--color-brand-primary)] underline underline-offset-2">
              Zobacz zakres i kwoty
            </Link>
            <div className="mt-6">
              <OdsylaczPomiaru href={kreator} temat={s.slug} ctaId="koniec" className={PRZYCISK_GLOWNY}>
                {POMOC_WSPOLNE.ctaGlowne}
                <ArrowRight size={18} aria-hidden="true" />
              </OdsylaczPomiaru>
            </div>
          </div>
          <p className="mt-8 text-xs leading-relaxed text-[var(--color-text-muted)]">{POMOC_WSPOLNE.zastrzezenie}</p>
        </section>
      </main>
      <Footer />
    </>
  );
}
