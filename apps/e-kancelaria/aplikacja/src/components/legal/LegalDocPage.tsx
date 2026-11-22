// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import ReactMarkdown from "react-markdown";

import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import SubpageHero from "@/components/layout/SubpageHero";
import { legalContent } from "@/data/legal/content";
import { LEGAL_URLS_BY_SLUG } from "@/data/legal/url-mapping";
import { breadcrumbSchema, jsonLdString } from "@/lib/schema";

const SITE_URL = "https://e-kancelaria.app";

export function legalPageMetadata(slug: string): Metadata {
  const entry = LEGAL_URLS_BY_SLUG[slug];
  if (!entry) return { title: "Nie znaleziono — e-kancelaria.app" };
  const url = `${SITE_URL}/${entry.url}`;
  const jestKontakt = entry.url === "kontakt";
  // Kontakt: tytuł z marką wpisany jawnie (absolute), bez podwójnego sufiksu z szablonu layoutu.
  const tytul: Metadata["title"] = jestKontakt ? { absolute: "Kontakt – e-kancelaria.app" } : entry.title;
  return {
    title: tytul,
    description: entry.description,
    alternates: { canonical: url },
    openGraph: {
      title: jestKontakt ? "Kontakt – e-kancelaria.app" : entry.title,
      description: entry.description,
      url,
      siteName: "e-kancelaria.app — Kancelaria pomocy prawnej online",
      locale: "pl_PL",
      type: jestKontakt ? "website" : "article",
      images: [{ url: `${SITE_URL}/og-image.png`, width: 1200, height: 630, alt: entry.title }],
    },
  };
}

export default function LegalDocPage({ slug }: { slug: string }) {
  const entry = LEGAL_URLS_BY_SLUG[slug];
  if (!entry) notFound();

  const markdown = legalContent[entry.panelKey];
  if (!markdown) notFound();

  const breadcrumb = breadcrumbSchema([
    { name: "Start", url: "/" },
    { name: entry.breadcrumbLabel, url: `/${entry.url}` },
  ]);

  // Strip leading "# TITLE\n" because we render H1 separately in hero
  const body = markdown.replace(/^#\s+[^\n]+\n+/, "");

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdString(breadcrumb) }}
      />
      <Navbar />
      <main id="main-content">
        <SubpageHero
          variant="flat"
          breadcrumbs={[
            { label: "Start", href: "/" },
            { label: entry.breadcrumbLabel },
          ]}
          label={entry.url === "kontakt" ? "Kontakt" : "Dokument prawny"}
          title={entry.title}
          description={entry.description}
        />
        <section className="mx-auto max-w-3xl px-6 py-16">
          <article className="prose prose-slate max-w-none prose-headings:font-display prose-h2:text-2xl prose-h3:text-xl prose-a:text-[var(--color-brand-primary)]">
            <ReactMarkdown>{body}</ReactMarkdown>
          </article>

          <div className="mt-12 rounded-[var(--radius-card)] border border-[var(--color-border-subtle)] p-6 bg-[var(--color-bg-card)]">
            <p className="text-xs uppercase tracking-[0.08em] text-[var(--color-text-muted)] mb-2">
              Dokumenty powiązane
            </p>
            <ul className="flex flex-wrap gap-2">
              {Object.values(LEGAL_URLS_BY_SLUG)
                .filter((e) => e.url !== entry.url)
                .slice(0, 6)
                .map((e) => (
                  <li key={e.url}>
                    <Link
                      href={`/${e.url}`}
                      className="inline-block px-4 py-2 text-sm rounded-full border border-[var(--color-border-subtle)] hover:border-[var(--color-brand-primary)] hover:bg-white transition-colors"
                    >
                      {e.breadcrumbLabel}
                    </Link>
                  </li>
                ))}
            </ul>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
