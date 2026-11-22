// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, MapPin } from "lucide-react";

import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import SubpageHero from "@/components/layout/SubpageHero";
import { cities } from "@/data/cities";
import { topics } from "@/data/topics";
import { breadcrumbSchema } from "@/lib/schema";
import { MINUT_ANALIZY, MIN_ANALIZY } from "@/data/czas-realizacji";

const URL = "https://e-kancelaria.app/miasta";

export const metadata: Metadata = {
  title: "Pomoc prawna online w 15 miastach — wybierz miasto",
  description:
    "Pomoc prawna online w 15 miastach: Warszawa, Kraków, Wrocław, Poznań, Gdańsk i inne. Kancelaria pomocy prawnej online, bez wizyty: analiza od 149 zł netto, pismo od 399 zł netto.",
  alternates: { canonical: URL },
  openGraph: {
    title: "Pomoc prawna online — wybierz miasto",
    description:
      `Pomoc prawna online dla 15 polskich miast. Pozew, rozwód, alimenty, sprzeciw od nakazu zapłaty — gotowe pismo w ${MINUT_ANALIZY}.`,
    url: URL,
    siteName: "e-kancelaria.app",
    locale: "pl_PL",
    type: "website",
    images: [{ url: "https://e-kancelaria.app/og-image.png", width: 1200, height: 630, alt: "Pomoc prawna online — miasta" }],
  },
};

export default function MiastaHubPage() {
  const breadcrumb = breadcrumbSchema([
    { name: "Start", url: "/" },
    { name: "Miasta", url: "/miasta" },
  ]);

  // Sortuj po populacji malejąco — większe miasta na górze
  const sortedCities = [...cities].sort((a, b) => b.population - a.population);

  // Suma populacji wspieranych miast
  const totalPopulation = cities.reduce((sum, c) => sum + c.population, 0);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumb) }}
      />
      <Navbar />
      <main id="main-content">
        <SubpageHero
          variant="flat"
          breadcrumbs={[
            { label: "Start", href: "/" },
            { label: "Miasta" },
          ]}
          label="Pomoc prawna lokalnie"
          title="Wybierz swoje miasto"
          description={`Pomoc prawna online w ${cities.length} polskich miastach. Analiza od 149 zł netto, gotowe pisma procesowe dostosowane do lokalnego sądu od 399 zł netto.`}
        />

        <section className="mx-auto max-w-[var(--container-wide)] px-6 py-16">
          {/* Stats bar */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-12">
            <div className="rounded-[var(--radius-card)] border border-[var(--color-border-subtle)] bg-[var(--color-bg-card)] p-5">
              <p className="text-3xl font-bold text-[var(--color-brand-primary)]">{cities.length}</p>
              <p className="text-xs text-[var(--color-text-muted)] uppercase tracking-wide mt-1">obsługiwanych miast</p>
            </div>
            <div className="rounded-[var(--radius-card)] border border-[var(--color-border-subtle)] bg-[var(--color-bg-card)] p-5">
              <p className="text-3xl font-bold text-[var(--color-brand-primary)]">{topics.length}</p>
              <p className="text-xs text-[var(--color-text-muted)] uppercase tracking-wide mt-1">rodzajów spraw</p>
            </div>
            <div className="rounded-[var(--radius-card)] border border-[var(--color-border-subtle)] bg-[var(--color-bg-card)] p-5">
              <p className="text-3xl font-bold text-[var(--color-brand-primary)]">
                {new Intl.NumberFormat("pl-PL").format(totalPopulation)}
              </p>
              <p className="text-xs text-[var(--color-text-muted)] uppercase tracking-wide mt-1">mieszkańców w zasięgu</p>
            </div>
            <div className="rounded-[var(--radius-card)] border border-[var(--color-border-subtle)] bg-[var(--color-bg-card)] p-5">
              <p className="text-3xl font-bold text-[var(--color-brand-primary)]">~{MIN_ANALIZY}</p>
              <p className="text-xs text-[var(--color-text-muted)] uppercase tracking-wide mt-1">do gotowego pisma</p>
            </div>
          </div>

          <h2 className="text-2xl md:text-3xl font-bold mb-2 text-[var(--color-text-primary)] font-display">
            Wszystkie miasta
          </h2>
          <p className="text-sm text-[var(--color-text-secondary)] mb-8">
            Każde miasto ma własną stronę z listą spraw oraz adresem sądu rejonowego i okręgowego.
          </p>

          <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {sortedCities.map((city) => (
              <li key={city.slug}>
                <Link
                  href={`/miasta/${city.slug}`}
                  className="group flex items-start justify-between gap-4 rounded-[var(--radius-card)] border border-[var(--color-border-subtle)] bg-white p-5 hover:border-[var(--color-brand-primary)] hover:bg-[var(--color-bg-card)] transition-colors"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <MapPin size={14} className="text-[var(--color-brand-primary)] shrink-0" />
                      <p className="font-semibold text-[var(--color-text-primary)] truncate">
                        {city.name}
                      </p>
                    </div>
                    <p className="text-xs text-[var(--color-text-muted)] mb-2">
                      {city.voivodeship}
                    </p>
                    <p className="text-xs text-[var(--color-text-secondary)]">
                      {new Intl.NumberFormat("pl-PL").format(city.population)} mieszkańców
                    </p>
                  </div>
                  <ArrowRight
                    size={16}
                    className="mt-1 shrink-0 opacity-40 group-hover:opacity-100 group-hover:text-[var(--color-brand-primary)] transition-opacity"
                  />
                </Link>
              </li>
            ))}
          </ul>

          <h2 className="text-2xl md:text-3xl font-bold mb-2 mt-16 text-[var(--color-text-primary)] font-display">
            Sprawy obsługiwane w każdym mieście
          </h2>
          <p className="text-sm text-[var(--color-text-secondary)] mb-6">
            Przejdź do dedykowanej strony tematu, by zobaczyć opłaty sądowe i właściwe sądy w wybranym mieście.
          </p>

          <ul className="flex flex-wrap gap-2">
            {topics.map((t) => (
              <li key={t.slug}>
                <Link
                  href={`/${t.slug}/${sortedCities[0].slug}`}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm rounded-full border border-[var(--color-border-subtle)] hover:border-[var(--color-brand-primary)] hover:bg-[var(--color-bg-card)] transition-colors"
                >
                  {t.shortName}
                  <ArrowRight size={12} className="opacity-50" />
                </Link>
              </li>
            ))}
          </ul>

          <div className="mt-16 rounded-[var(--radius-card)] bg-[var(--color-bg-hero)] text-[var(--color-text-light)] p-8 md:p-10">
            <h3 className="text-2xl md:text-3xl font-bold mb-3 font-display">
              Twojego miasta nie ma na liście?
            </h3>
            <p className="text-base text-[var(--color-text-light-secondary)] mb-6 max-w-xl">
              Platforma działa w całej Polsce — gotowe pismo procesowe otrzymasz niezależnie od miejsca
              zamieszkania, a system sam wskaże właściwy sąd. Wypełnij krótki formularz.
            </p>
            <Link
              href="/zgloszenie"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-[var(--radius-button)] bg-[var(--color-brand-primary)] text-white font-semibold hover:bg-[var(--color-brand-primary-hover)] transition-colors"
            >
              Rozpocznij — od 149 zł netto
              <ArrowRight size={16} />
            </Link>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
