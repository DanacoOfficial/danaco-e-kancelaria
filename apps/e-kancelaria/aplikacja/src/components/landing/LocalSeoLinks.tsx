// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import Link from "next/link";
import { MapPin, ArrowRight } from "lucide-react";
import { cities } from "@/data/cities";
import { topics } from "@/data/topics";

/**
 * Hub-and-spoke internal linking section for the homepage.
 *
 * Why: GSC raport "Strona wykryta — obecnie niezindeksowana" pokazywał
 * 18 stron, do których Google nie chciał przyznać indeksacji — głównie
 * /[topic]/[city] dla mniej popularnych kombinacji. To klasyczny sygnał
 * niskiej "link equity" — strony nie mają wystarczająco wewnętrznych
 * linków, więc Google uznaje je za niskoważne.
 *
 * Strategia: na home page (najwyższa link equity w całej witrynie)
 * linkujemy do WSZYSTKICH miast (huby miejskie), do wszystkich 7 kategorii
 * po 8 miast każda oraz polecamy /uslugi — który z kolei linkuje do
 * wszystkich kombinacji topic×city.
 *
 * Do 02.09.2026 kod renderował 4 kategorie × 6 miast, czyli 24 ze 105 stron.
 * Kategorie spadki, prawo-pracy i pisma-procesowe nie dostawały z tej sekcji
 * ani jednego odsyłacza.
 */
const WIDOCZNYCH_MIAST = 10;
const WIDOCZNYCH_W_TEMACIE = 4;
const ODSYLACZY_W_TEMACIE = 8;

function KafelMiasta({ slug, nazwa }: { slug: string; nazwa: string }) {
  return (
    <Link
      href={`/miasta/${slug}`}
      className="group flex items-center gap-2 px-3 py-2.5 rounded-[var(--radius-button)] bg-white border border-[var(--color-border-subtle)] hover:border-[var(--color-brand-primary)] hover:shadow-sm transition"
    >
      <MapPin size={14} className="shrink-0 text-[var(--color-brand-primary)] opacity-60 group-hover:opacity-100" />
      <span className="text-sm font-semibold text-[var(--color-text-primary)] group-hover:text-[var(--color-brand-primary)]">
        {nazwa}
      </span>
    </Link>
  );
}

export default function LocalSeoLinks() {
  const featuredTopics = topics; // wszystkie 7 kategorii — komentarz nizej deklarowal to od poczatku

  return (
    <section className="py-16 lg:py-20 bg-[var(--color-bg-card)] border-y border-[var(--color-border-subtle)]">
      <div className="mx-auto max-w-[var(--container-wide)] px-6">
        {/* Heading */}
        <div className="text-center mb-10">
          <p className="text-xs font-medium uppercase tracking-[0.2em] mb-3 text-[var(--color-brand-primary)]">
            Lokalna pomoc prawna
          </p>
          <h2 className="font-display text-3xl md:text-4xl font-bold text-[var(--color-text-primary)] mb-3">
            Pomoc prawna w {cities.length} największych miastach
          </h2>
          <p className="text-base md:text-lg text-[var(--color-text-secondary)] max-w-2xl mx-auto">
            Każda strona miejska zawiera adresy właściwych sądów, kontekst lokalny
            i FAQ dla mieszkańców tego miasta.
          </p>
        </div>

        {/* Kafle miast — dziesiec widocznych, reszta na zadanie.
            Element details chowa wizualnie, ale zostawia odsylacze w kodzie
            strony: cala sekcja istnieje po to, zeby przekazywac wage stronom
            miejskim, wiec usuniecie ich z dokumentu zniweczyloby jej cel. */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3 mb-4">
          {cities.slice(0, WIDOCZNYCH_MIAST).map((city) => (
            <KafelMiasta key={city.slug} slug={city.slug} nazwa={city.name} />
          ))}
        </div>
        {cities.length > WIDOCZNYCH_MIAST && (
          <details className="mb-12 group/miasta">
            <summary className="cursor-pointer list-none inline-flex items-center gap-1.5 text-sm font-medium text-[var(--color-brand-primary)] hover:underline">
              Pokaż pozostałe {cities.length - WIDOCZNYCH_MIAST} miast
              <ArrowRight size={14} className="transition-transform group-open/miasta:rotate-90" />
            </summary>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3 mt-3">
              {cities.slice(WIDOCZNYCH_MIAST).map((city) => (
                <KafelMiasta key={city.slug} slug={city.slug} nazwa={city.name} />
              ))}
            </div>
          </details>
        )}

        {/* Featured topic + city combinations — direct links to deep pages */}
        <div className="mb-10">
          <p className="text-sm font-semibold uppercase tracking-wide text-[var(--color-text-muted)] mb-4">
            Najczęściej szukane usługi
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
            {featuredTopics.map((topic) => (
              <div key={topic.slug}>
                <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-brand-primary)] mb-2">
                  {topic.name}
                </p>
                <ul className="space-y-1.5">
                  {cities.slice(0, WIDOCZNYCH_W_TEMACIE).map((city) => (
                    <li key={city.slug}>
                      <Link
                        href={`/${topic.slug}/${city.slug}`}
                        className="text-sm text-[var(--color-text-secondary)] hover:text-[var(--color-brand-primary)] hover:underline"
                      >
                        {topic.shortName} {city.name}
                      </Link>
                    </li>
                  ))}
                </ul>
                <details className="mt-1.5">
                  <summary className="cursor-pointer list-none text-xs font-medium text-[var(--color-text-muted)] hover:text-[var(--color-brand-primary)]">
                    jeszcze {ODSYLACZY_W_TEMACIE - WIDOCZNYCH_W_TEMACIE}
                  </summary>
                  <ul className="space-y-1.5 mt-1.5">
                    {cities.slice(WIDOCZNYCH_W_TEMACIE, ODSYLACZY_W_TEMACIE).map((city) => (
                      <li key={city.slug}>
                        <Link
                          href={`/${topic.slug}/${city.slug}`}
                          className="text-sm text-[var(--color-text-secondary)] hover:text-[var(--color-brand-primary)] hover:underline"
                        >
                          {topic.shortName} {city.name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </details>
                <Link
                  href="/uslugi"
                  className="mt-2 inline-block text-xs font-medium text-[var(--color-brand-primary)] hover:underline"
                >
                  Zobacz wszystkie {cities.length} miast
                </Link>
              </div>
            ))}
          </div>
        </div>

        {/* CTA do /uslugi */}
        <div className="text-center">
          <Link
            href="/uslugi"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-[var(--radius-button)] bg-[var(--color-brand-primary)] text-white font-semibold text-sm hover:bg-[var(--color-brand-primary-hover)] transition"
          >
            Zobacz wszystkie {topics.length * cities.length} usług lokalnych
            <ArrowRight size={16} />
          </Link>
        </div>
      </div>
    </section>
  );
}
