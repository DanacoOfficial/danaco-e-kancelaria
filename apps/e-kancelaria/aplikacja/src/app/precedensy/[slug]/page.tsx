// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { NAJTANSZY_PAKIET } from "@/data/plans";
import type { Metadata } from "next";
import { DATA_STANU } from "@/data/data-stanu";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Tag,
  ExternalLink,
  FileText,
  CheckCircle2,
} from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import {
  breadcrumbSchema,
  articleSchema,
} from "@/lib/schema";
import { precedensy, precedensyBySlug } from "@/data/precedensy";
import { poradnikiPrecedensu } from "@/data/powiazania-tresci";
import PowiazaneTresci from "@/components/seo/PowiazaneTresci";
import { ParagraphIcon, StampIcon, JusticeIcon } from "@/components/icons/LegalIcons";

export const dynamicParams = false;

export async function generateStaticParams(): Promise<Array<{ slug: string }>> {
  return precedensy.map((p) => ({ slug: p.slug }));
}

type PageProps = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const p = precedensyBySlug[slug];
  if (!p) return { title: "Precedens nie znaleziony" };

  // Sufiks marki dokleja szablon w layoutcie — tu go nie powtarzamy.
  // Sygnatura bywa opisem ("linia orzecznicza TSUE · SN · 2019-2026"), a nie
  // numerem sprawy. Postawiona z przodu zjadała cały limit i tytuł urywał się
  // po kilku znakach, w dodatku od małej litery. Numer sprawy zostaje z przodu,
  // opis wędruje na koniec, a skrót idzie po granicy słowa.
  const numerSprawy = /\d/.test(p.signature) && /(\/|nr\s)/.test(p.signature)
    && p.signature.length <= 22;
  const skroc = (s: string, n: number) => {
    if (s.length <= n) return s;
    const ciecie = s.slice(0, n).lastIndexOf(" ");
    return `${s.slice(0, ciecie > n * 0.5 ? ciecie : n).replace(/[\s,;:·—-]+$/, "")}…`;
  };
  const pelny = numerSprawy
    ? `${p.signature} — ${p.title}`
    : `${p.title} — ${p.signature}`;
  const title = pelny.length > 42
    ? (numerSprawy
        ? `${p.signature} — ${skroc(p.title, 39 - p.signature.length)}`
        : skroc(p.title, 42))
    : pelny;
  const description = skroc(p.thesis, 155);
  const url = `https://e-kancelaria.app/precedensy/${slug}`;

  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
    images: [{ url: "https://e-kancelaria.app/og-image.png", width: 1200, height: 630 }],
      title,
      description,
      url,
      siteName: "e-kancelaria.app",
      locale: "pl_PL",
      type: "article",
    },
  };
}

export default async function PrecedensPage({ params }: PageProps) {
  const { slug } = await params;
  const p = precedensyBySlug[slug];
  if (!p) notFound();

  const url = `https://e-kancelaria.app/precedensy/${slug}`;

  const breadcrumb = breadcrumbSchema([
    { name: "Start", url: "/" },
    { name: "Biblioteka Precedensów", url: "/precedensy" },
    { name: p.signature, url: `/precedensy/${slug}` },
  ]);

  const article = articleSchema({
    headline: `${p.signature} — ${p.title}`,
    description: p.thesis,
    url,
    datePublished: p.dateISO + "T00:00:00+02:00",
    dateModified: DATA_STANU,
  });

  const related = (p.relatedSlugs ?? [])
    .map((s) => precedensyBySlug[s])
    .filter(Boolean);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumb) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(article) }}
      />

      <Navbar />
      <main id="main-content" className="bg-[var(--color-bg-page)]">
        {/* ── HEADER ──────────────────────────────────────────────────── */}
        <header
          className="relative overflow-hidden"
          style={{ background: "var(--color-bg-hero)" }}
        >
          <div
            className="absolute inset-0 opacity-[0.04] pointer-events-none"
            style={{
              backgroundImage:
                "repeating-linear-gradient(0deg, transparent, transparent 47px, rgba(255,255,255,0.5) 47px, rgba(255,255,255,0.5) 48px), repeating-linear-gradient(90deg, transparent, transparent 47px, rgba(255,255,255,0.5) 47px, rgba(255,255,255,0.5) 48px)",
            }}
          />

          <div className="relative mx-auto max-w-[var(--container-wide)] px-6 pt-24 pb-12">
            {/* Breadcrumbs */}
            <nav className="flex items-center gap-2 mb-8 text-sm" aria-label="Nawigacja okruszkowa">
              <Link href="/" style={{ color: "var(--color-text-light-muted)" }}>
                Start
              </Link>
              <span style={{ color: "var(--color-text-light-muted)" }}>›</span>
              <Link href="/precedensy" style={{ color: "var(--color-text-light-muted)" }}>
                Biblioteka Precedensów
              </Link>
              <span style={{ color: "var(--color-text-light-muted)" }}>›</span>
              <span style={{ color: "var(--color-text-light-secondary)" }}>{p.signature}</span>
            </nav>

            <div className="max-w-4xl">
              <div className="flex items-center gap-3 mb-4 flex-wrap">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--color-brand-gold)]/20 border border-[var(--color-brand-gold)]/40 text-xs font-bold uppercase tracking-widest text-[var(--color-brand-gold)]">
                  <ParagraphIcon size={12} />
                  {p.signature}
                </span>
                <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--color-text-light-muted)" }}>
                  {p.category}
                </span>
              </div>

              <h1
                className="text-4xl md:text-5xl lg:text-6xl font-bold font-display leading-[1.1] mb-6"
                style={{ color: "var(--color-text-light)" }}
              >
                {p.title}
              </h1>

              <div className="flex flex-wrap items-center gap-4 text-sm" style={{ color: "var(--color-text-light-muted)" }}>
                <div className="flex items-center gap-2">
                  <JusticeIcon size={14} className="text-[var(--color-brand-gold)]" />
                  <span>{p.court}</span>
                </div>
                <span className="opacity-40">·</span>
                <div className="flex items-center gap-2">
                  <Calendar size={13} />
                  <span>{p.dateDisplay}</span>
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* ── BODY ────────────────────────────────────────────────────── */}
        <article className="py-16">
          <div className="mx-auto max-w-[var(--container-wide)] px-6">
            <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-10 lg:gap-14">
              {/* Main column */}
              <div>
                {/* Thesis — featured */}
                <section className="mb-10 p-7 rounded-2xl bg-[var(--color-brand-gold)]/[0.06] border-l-4 border-[var(--color-brand-gold)]">
                  <div className="flex items-center gap-2 mb-3">
                    <StampIcon size={16} className="text-[var(--color-brand-gold)]" />
                    <span className="text-xs font-bold uppercase tracking-widest text-[var(--color-brand-gold-darker)]">
                      Teza orzeczenia
                    </span>
                  </div>
                  <p className="text-lg leading-relaxed text-[var(--color-text-primary)] font-medium">
                    {p.thesis}
                  </p>
                </section>

                {/* Tags */}
                <div className="flex flex-wrap gap-2 mb-10">
                  {p.tags.map((t) => (
                    <span
                      key={t}
                      className="inline-flex items-center gap-1 text-xs px-3 py-1 rounded-full bg-[var(--color-bg-surface-2)] text-[var(--color-text-muted)]"
                    >
                      <Tag size={10} />
                      {t}
                    </span>
                  ))}
                </div>

                {/* Stan faktyczny */}
                <section className="mb-10">
                  <h2 className="text-2xl md:text-3xl font-bold font-display mb-4">
                    Stan faktyczny
                  </h2>
                  <p className="text-base text-[var(--color-text-primary)] leading-relaxed">
                    {p.factsSummary}
                  </p>
                </section>

                {p.background && p.background.length > 0 && (
                  <section className="mb-10">
                    <h2 className="text-2xl md:text-3xl font-bold font-display mb-4">
                      Tło prawne
                    </h2>
                    <div className="space-y-4">
                      {p.background.map((akapit, i) => (
                        <p key={i} className="text-base text-[var(--color-text-primary)] leading-relaxed">
                          {akapit}
                        </p>
                      ))}
                    </div>
                  </section>
                )}

                {/* Uzasadnienie */}
                <section className="mb-10">
                  <h2 className="text-2xl md:text-3xl font-bold font-display mb-4">
                    Uzasadnienie — argumentacja sądu
                  </h2>
                  <p className="text-base text-[var(--color-text-primary)] leading-relaxed">
                    {p.reasoning}
                  </p>
                </section>

                {p.development && p.development.length > 0 && (
                  <section className="mb-10">
                    <h2 className="text-2xl md:text-3xl font-bold font-display mb-4">
                      Dalsze orzecznictwo i zakres zastosowania
                    </h2>
                    <div className="space-y-4">
                      {p.development.map((akapit, i) => (
                        <p key={i} className="text-base text-[var(--color-text-primary)] leading-relaxed">
                          {akapit}
                        </p>
                      ))}
                    </div>
                  </section>
                )}

                {/* Praktyczne wnioski */}
                <section className="mb-10">
                  <h2 className="text-2xl md:text-3xl font-bold font-display mb-4">
                    Co z tego wynika dla Ciebie
                  </h2>
                  <ul className="space-y-4">
                    {p.practicalImplications.map((imp, i) => (
                      <li
                        key={i}
                        className="flex items-start gap-3 p-4 rounded-xl bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)]"
                      >
                        <CheckCircle2
                          size={20}
                          className="text-[var(--color-brand-primary)] shrink-0 mt-0.5"
                        />
                        <p className="text-base text-[var(--color-text-primary)] leading-relaxed">
                          {imp}
                        </p>
                      </li>
                    ))}
                  </ul>
                </section>

                {p.questions && p.questions.length > 0 && (
                  <section className="mb-10">
                    <h2 className="text-2xl md:text-3xl font-bold font-display mb-4">
                      Pytania i odpowiedzi
                    </h2>
                    <dl className="space-y-4">
                      {p.questions.map((q) => (
                        <div
                          key={q.question}
                          className="p-5 rounded-xl bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)]"
                        >
                          <dt className="font-semibold text-[var(--color-text-primary)] mb-2">{q.question}</dt>
                          <dd className="text-base text-[var(--color-text-secondary)] leading-relaxed">{q.answer}</dd>
                        </div>
                      ))}
                    </dl>
                  </section>
                )}

                {/* Powiązane przepisy */}
                <section className="mb-10 p-6 rounded-2xl bg-[var(--color-bg-surface-2)] border border-[var(--color-border-subtle)]">
                  <h2 className="text-lg font-bold font-display mb-3">
                    Powołane przepisy
                  </h2>
                  <div className="flex flex-wrap gap-2">
                    {p.relatedRegulations.map((r) => (
                      <span
                        key={r}
                        className="inline-flex items-center gap-1 text-sm px-3 py-1.5 rounded-lg bg-[var(--color-bg-surface)] border border-[var(--color-brand-primary)]/20 text-[var(--color-brand-primary)] font-medium"
                      >
                        <ParagraphIcon size={12} />
                        {r}
                      </span>
                    ))}
                  </div>
                </section>

                {/* Source link */}
                {p.sourceUrl && (
                  <section className="mb-10">
                    <a
                      href={p.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-5 py-3 rounded-[var(--radius-button)] border border-[var(--color-border-default)] text-sm font-semibold hover:bg-[var(--color-bg-surface-2)] transition-colors"
                    >
                      <ExternalLink size={14} />
                      Wyszukaj orzeczenie w bazie zewnętrznej
                    </a>
                  </section>
                )}

                {/* CTA */}
                <section
                  className="p-8 md:p-10 rounded-2xl text-[var(--color-text-light)]"
                  style={{ background: "var(--color-bg-hero)" }}
                >
                  <h3
                    className="text-2xl md:text-3xl font-bold font-display mb-3"
                    style={{ color: "var(--color-text-light)" }}
                  >
                    Twoja sprawa może opierać się na tym precedensie
                  </h3>
                  <p className="text-base mb-6 max-w-xl" style={{ color: "var(--color-text-light-secondary)" }}>
                    Platforma e-kancelaria.app automatycznie dopasowuje właściwe orzecznictwo
                    do faktów Twojej sprawy. Dostaniesz gotowe pismo z powołanymi wyrokami.
                  </p>
                  <Link
                    href="/zgloszenie"
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-[var(--radius-button)] bg-[var(--color-brand-gold-dark)] text-white font-bold hover:opacity-90 transition-opacity"
                  >
                    Zgłoś sprawę — od {NAJTANSZY_PAKIET.price} zł netto
                    <ArrowRight size={16} />
                  </Link>
                </section>
              </div>

              {/* Sidebar */}
              <aside className="lg:sticky lg:top-24 self-start space-y-5">
                {/* Signature card */}
                <div className="p-6 rounded-2xl bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)]">
                  <p className="text-xs font-bold uppercase tracking-widest text-[var(--color-brand-gold-ink)] mb-3">
                    Metadane
                  </p>
                  <dl className="space-y-3 text-sm">
                    <div>
                      <dt className="text-[10px] font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
                        Sygnatura
                      </dt>
                      <dd className="font-bold font-display text-base">{p.signature}</dd>
                    </div>
                    <div>
                      <dt className="text-[10px] font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
                        Sąd
                      </dt>
                      <dd className="text-[var(--color-text-primary)] leading-snug">{p.court}</dd>
                    </div>
                    <div>
                      <dt className="text-[10px] font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
                        Data
                      </dt>
                      <dd className="text-[var(--color-text-primary)]">{p.dateDisplay}</dd>
                    </div>
                    <div>
                      <dt className="text-[10px] font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
                        Kategoria
                      </dt>
                      <dd className="text-[var(--color-text-primary)]">{p.category}</dd>
                    </div>
                  </dl>
                </div>

                {/* Related precedensy */}
                {related.length > 0 && (
                  <div className="p-6 rounded-2xl bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)]">
                    <p className="text-xs font-bold uppercase tracking-widest text-[var(--color-brand-primary)] mb-3">
                      Powiązane precedensy
                    </p>
                    <ul className="space-y-3">
                      {related.map((r) => (
                        <li key={r.slug}>
                          <Link
                            href={`/precedensy/${r.slug}`}
                            className="block group"
                          >
                            <p className="text-[10px] font-bold uppercase tracking-widest text-[var(--color-brand-gold-ink)] mb-0.5">
                              {r.signature}
                            </p>
                            <p className="text-sm font-semibold text-[var(--color-text-primary)] leading-snug group-hover:text-[var(--color-brand-primary)] transition-colors">
                              {r.title}
                            </p>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <PowiazaneTresci
                  naglowek="Poradniki powołujące to orzeczenie"
                  odsylacze={poradnikiPrecedensu(p.slug)}
                  className="bg-[var(--color-bg-surface)]"
                />

                {/* Back to library */}
                <Link
                  href="/precedensy"
                  className="flex items-center gap-2 px-5 py-3 rounded-[var(--radius-button)] text-sm font-semibold text-[var(--color-text-secondary)] hover:text-[var(--color-brand-primary)] transition-colors"
                >
                  <ArrowLeft size={14} />
                  Wróć do biblioteki
                </Link>
              </aside>
            </div>
          </div>
        </article>
      </main>
      <Footer />
    </>
  );
}
