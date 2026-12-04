// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import {
  LiteraturaArtykulu,
  OrzecznictwoArtykulu,
  PytaniaArtykulu,
  SkutekArtykulu,
} from "@/components/przepisy/SekcjeArtykulu";
import {
  wpisPoSlugu,
  znajdzAkt,
  czyArtykulIndeksowany,
  jednostkaZSegmentu,
  segmentJednostki,
  jednostkaCzytelnie,
  adresArtykulu,
  numerCzytelny,
} from "@/data/przepisy";
import { BladZapleczaPrzepisow, pobierzArtykulScisle, pobierzMetryke, type TrescArtykulu } from "@/lib/przepisy";
import { poradnikiArtykulu } from "@/data/przepisy-porad";
import { kontekstArtykulu, MIASTA_LINKOW_TEMATU } from "@/data/przepisy-kontekst";
import { zrodlaArtykulu } from "@/data/przepisy-zrodla";
import { praktykaArtykulu } from "@/data/przepisy-praktyka";
import { citiesBySlug } from "@/data/cities";
import { oczyscTekstPrzepisu } from "@/lib/tekst-przepisu";
import { opisArtykulu, schematFaq, tytulArtykulu, zbudujTrescArtykulu } from "@/lib/przepisy-tresc";
import { breadcrumbSchema, jsonLdString } from "@/lib/schema";
import { BASE_PLANS } from "@/data/plans";

// Cena i pakiet z pismem z katalogu oferty: przy „od 149 zł” nie obiecujemy zakresu droższych pakietów (UI05).
const CENA_ANALIZY = Math.min(...BASE_PLANS.map((p) => p.price));
const PAKIET_PISMA = BASE_PLANS.find((p) => p.id === "pro") ?? BASE_PLANS[BASE_PLANS.length - 1];

// ISR jak strona aktu: Googlebot dostaje stronę z pamięci, a nie zależy przy każdej
// wizycie od proxy. Orzecznictwo, pytania i skutki czytamy z plików w repozytorium
// (scripts/odswiez-przepisy-lex.mjs), więc baza jest potrzebna tylko do brzmienia przepisu.
// Gdy proxy nie odpowiada, a mamy zapisane brzmienie, strona się renderuje z zapisanej kopii;
// bez kopii błąd zaplecza daje 5xx (nigdy notFound, 07.10.2026).
export const revalidate = 86400;

export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: { params: Promise<{ akt: string; artykul: string }> }): Promise<Metadata> {
  const { akt, artykul } = await params;
  const w = wpisPoSlugu(akt);
  if (!w) return { title: "Nie znaleziono" };
  const n = jednostkaZSegmentu(artykul);
  // Postać z adresu („44(1)") nie niesie daszka, więc bez odtworzenia postaci
  // kanonicznej tytuł strony pokazywał „Art. 44(1)" zamiast „Art. 44¹" (§ 7).
  const czytelny = jednostkaCzytelnie(n, n.includes("(") ? n.replace(/\((\w+)\)/g, "^$1") : null);
  // Do indeksu wchodzi wyłącznie artykuł z jawnej listy w akcie z jawnej listy.
  const indeks = w.indeksowany && czyArtykulIndeksowany(akt, n);
  const praktyka = indeks ? praktykaArtykulu(akt, n) : undefined;
  const dane = {
    skrot: w.skrot,
    numerCzytelny: numerCzytelny(n, akt),
    nazwaDopelniacz: w.nazwaDopelniacz,
    zrodla: indeks ? zrodlaArtykulu(akt, n) : undefined,
    praktyka,
  };
  // Szablon Next dokleja " | e-kancelaria.app" (19 znakow). Pelna nazwa aktu
  // jest wazniejsza od dopisku, wiec dopisek odpada, gdy tytul nie miescilby sie w 60.
  const podstawa = `Art. ${czytelny} ${w.nazwaDopelniacz}`;
  const zDopiskiem = `${podstawa} — treść przepisu`;
  const tytul = praktyka ? tytulArtykulu(dane) : zDopiskiem.length + 19 <= 60 ? zDopiskiem : podstawa;
  const czego = indeks ? kontekstArtykulu(akt, n).opisy[0] : undefined;
  const opis = praktyka
    ? opisArtykulu(dane)
    : czego
      ? `Art. ${czytelny} ${w.skrot} — ${czego}. Pełne brzmienie przepisu ze stanem prawnym z bazy Danaco LEX.`
      : `Pełne brzmienie art. ${czytelny} ${w.nazwaDopelniacz} (${w.skrot}). Stan prawny z bazy Danaco LEX.`;
  const adres = `https://e-kancelaria.app/przepisy/${w.slug}/${segmentJednostki(n)}`;
  return {
    title: tytul,
    description: opis,
    alternates: { canonical: adres },
    openGraph: { title: praktyka ? tytulArtykulu(dane) : podstawa, description: opis, url: adres, siteName: "e-kancelaria.app", locale: "pl_PL", type: "article", images: [{ url: "https://e-kancelaria.app/og-image.png", width: 1200, height: 630, alt: podstawa }] },
    robots: indeks ? { index: true, follow: true } : { index: false, follow: true },
  };
}

export default async function StronaArtykulu({ params }: { params: Promise<{ akt: string; artykul: string }> }) {
  const { akt, artykul } = await params;
  const w = wpisPoSlugu(akt);
  if (!w) notFound();
  const n = jednostkaZSegmentu(artykul);
  if (!n) notFound();
  // Postać kanoniczna numeru odtworzona z adresu: „505(37)” → „505^37”.
  // Baza podaje oznaczenie z numerem sklejonym, więc bez tego nagłówek
  // art. 505(37) wyglądałby jak nieistniejący art. 50537.
  const kanon = n.includes("(") ? n.replace(/\((\w+)\)/g, "^$1") : null;
  const aktJawny = znajdzAkt(w.slug);
  const jawny = Boolean(aktJawny?.artykuly.includes(n));
  const czytelny = numerCzytelny(n, w.slug);
  const zrodla = jawny ? zrodlaArtykulu(w.slug, n) : undefined;
  const praktyka = jawny ? praktykaArtykulu(w.slug, n) : undefined;

  const [odczyt, metryka] = await Promise.all([
    // Baza przyjmuje numer z indeksem górnym w postaci kanonicznej („480^2”), nie z adresu („480(2)”).
    pobierzArtykulScisle(w.kluczBazy, kanon ?? n).then(
      (a) => ({ art: a, zZapasu: false }),
      (blad: unknown) => {
        const zapas = zrodla?.baza?.tekst;
        if (!(blad instanceof BladZapleczaPrzepisow) || !zapas) throw blad;
        const kopia: TrescArtykulu = { znaleziono: true, tekst: zapas };
        return { art: kopia, zZapasu: true };
      },
    ),
    pobierzMetryke(w.kluczBazy),
  ]);
  const { art, zZapasu } = odczyt;
  if (!art.znaleziono) notFound();
  const sasiednie = (aktJawny?.artykuly ?? []).filter((x) => x !== n);
  const poradniki = poradnikiArtykulu(w.slug, n);
  const kontekst = aktJawny ? kontekstArtykulu(w.slug, n) : { opisy: [], tematy: [], powiazane: [] };
  const tekst = oczyscTekstPrzepisu(art.tekst);
  const tresc = zbudujTrescArtykulu({
    skrot: w.skrot,
    numerCzytelny: czytelny,
    nazwaDopelniacz: w.nazwaDopelniacz,
    zrodla,
    praktyka,
    publikator: metryka?.publikator,
  });
  const maTresc = Boolean(praktyka || zrodla);
  const adresStrony = `https://e-kancelaria.app/przepisy/${w.slug}/${segmentJednostki(n)}`;
  const uchylony = /\(uchylony\)\s*$/i.test(tekst);

  const ldjson = {
    "@context": "https://schema.org", "@type": "Legislation",
    legislationIdentifier: `${w.nazwa} art. ${czytelny}`,
    name: art.tytul || `Art. ${czytelny} ${w.nazwaDopelniacz}`,
    legislationJurisdiction: "PL",
    ...(metryka?.wejscie_w_zycie ? { legislationDate: metryka.wejscie_w_zycie } : {}),
    ...(uchylony ? {} : { legislationLegalForce: "https://schema.org/InForce" }),
    isPartOf: { "@type": "Legislation", name: w.nazwa, legislationIdentifier: w.skrot, url: `https://e-kancelaria.app/przepisy/${w.slug}` },
    url: adresStrony,
    inLanguage: "pl",
  };
  const okruchy = breadcrumbSchema([
    { name: "Start", url: "/" },
    { name: "Przepisy", url: "/przepisy" },
    { name: w.nazwa, url: `/przepisy/${w.slug}` },
    { name: `Art. ${czytelny}`, url: `/przepisy/${w.slug}/${segmentJednostki(n)}` },
  ]);
  const wyszukiwarka = `/przepisy/szukaj?q=${encodeURIComponent(`art. ${czytelny} ${w.skrot}`)}`;

  return (
    <>
      <Navbar />
      <main id="main-content" tabIndex={-1} className="min-h-dvh bg-[var(--color-bg)] px-4 pt-28 pb-20">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(ldjson) }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(okruchy) }} />
        {tresc.pytania.length > 0 && (
          <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(schematFaq(tresc.pytania)) }} />
        )}
        <div className="max-w-3xl mx-auto">
          <nav aria-label="Ścieżka" className="text-sm text-[var(--color-text-muted)] mb-6">
            <Link href="/" className="hover:underline">Start</Link> ·{" "}
            <Link href="/przepisy" className="hover:underline">Przepisy</Link> ·{" "}
            <Link href={`/przepisy/${w.slug}`} className="hover:underline">{w.nazwa}</Link> · Art. {czytelny}
          </nav>
          <h1 className="text-2xl sm:text-3xl font-semibold mb-2">
            Art. {czytelny} {w.nazwaDopelniacz}
          </h1>
          {art.tytul && <p className="text-[var(--color-text-secondary)] mb-2">{art.tytul}</p>}
          {kontekst.opisy.length > 0 && (
            <p className="text-[var(--color-text-secondary)] mb-6">
              Czego dotyczy: {kontekst.opisy.join("; ")}.
              {kontekst.tematy.length > 0 && <> Powołujemy go w sprawach: {kontekst.tematy.map((t) => t.nazwa.toLowerCase()).join(", ")}.</>}
            </p>
          )}
          <h2 className="sr-only">Brzmienie przepisu</h2>
          <div data-brzmienie className="rounded-2xl border border-[var(--color-border)] p-6 whitespace-pre-line leading-relaxed mt-4">
            {tekst}
          </div>
          {zZapasu && zrodla?.baza && (
            <p className="text-xs text-[var(--color-text-muted)] mt-4">
              Baza Danaco LEX chwilowo nie odpowiedziała, dlatego pokazujemy brzmienie z kopii zapisanej w dniu {zrodla.baza.pobrano}. Aktualne brzmienie pojawi się po odświeżeniu strony.
            </p>
          )}
          {metryka && (
            <p className="text-xs text-[var(--color-text-muted)] mt-4">
              {w.nazwa}{metryka.status ? ` — ${metryka.status}` : ""}
              {metryka.wejscie_w_zycie ? `, w mocy od ${metryka.wejscie_w_zycie}` : ""}. Źródło: baza Danaco LEX.
            </p>
          )}
          {maTresc && (
            <>
              <SkutekArtykulu
                akapity={tresc.skutek}
                dodatek={
                  (poradniki.length > 0 || kontekst.tematy.length > 0) && (
                    <p className="mt-4 text-sm text-[var(--color-text-secondary)]">
                      Zobacz też:{" "}
                      {poradniki.slice(0, 2).map((p, i) => (
                        <span key={p.slug}>
                          {i > 0 && ", "}
                          <Link href={`/porady/${p.slug}`} className="text-[var(--color-brand-primary)] underline underline-offset-2">{p.tytul}</Link>
                        </span>
                      ))}
                      {poradniki.length > 0 && kontekst.tematy.length > 0 && " oraz "}
                      {kontekst.tematy.slice(0, 2).map((t, i) => (
                        <span key={t.slug}>
                          {i > 0 && ", "}
                          <Link href={`/${t.slug}/${MIASTA_LINKOW_TEMATU[0]}`} className="text-[var(--color-brand-primary)] underline underline-offset-2">
                            {t.nazwa.toLowerCase()} — {citiesBySlug[MIASTA_LINKOW_TEMATU[0]]?.name ?? MIASTA_LINKOW_TEMATU[0]}
                          </Link>
                        </span>
                      ))}
                      .
                    </p>
                  )
                }
              />
              <OrzecznictwoArtykulu wstep={tresc.orzecznictwoWstep} karty={tresc.orzecznictwo} uwaga={tresc.orzecznictwoUwaga} adresWyszukiwarki={wyszukiwarka} />
              <LiteraturaArtykulu akapity={tresc.literatura} />
              <PytaniaArtykulu pytania={tresc.pytania} />
            </>
          )}
          <div className="mt-10 rounded-2xl bg-[var(--color-surface)] border border-[var(--color-border)] p-6">
            <p className="font-medium mb-1">Masz sprawę na tle art. {czytelny} {w.nazwaDopelniacz}?</p>
            <p className="text-sm text-[var(--color-text-muted)] mb-4">
              Analiza sytuacji z podstawą prawną — od {CENA_ANALIZY} zł netto. Gotowe pismo procesowe — w pakiecie
              „{PAKIET_PISMA.name}” od {PAKIET_PISMA.price} zł netto.
            </p>
            <Link href="/zgloszenie" className="inline-block rounded-xl bg-[var(--color-brand-primary)] text-white px-6 py-3 font-medium">
              Zamów analizę — od {CENA_ANALIZY} zł netto
            </Link>
          </div>
          {kontekst.tematy.length > 0 && (
            <section className="mt-10">
              <h2 className="text-lg font-semibold mb-3">Sprawy, w których stosuje się ten przepis</h2>
              <ul className="space-y-3">
                {kontekst.tematy.map((t) => (
                  <li key={t.slug} className="rounded-xl border border-[var(--color-border)] p-3.5">
                    <span className="block text-sm font-semibold mb-1.5">{t.nazwa}</span>
                    <span className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
                      {MIASTA_LINKOW_TEMATU.map((m) => (
                        <Link key={m} href={`/${t.slug}/${m}`} className="text-[var(--color-brand-primary)] underline underline-offset-2">
                          {t.nazwa} — {citiesBySlug[m]?.name ?? m}
                        </Link>
                      ))}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {kontekst.powiazane.length > 0 && (
            <section className="mt-10">
              <h2 className="text-lg font-semibold mb-3">Przepisy powiązane w tych sprawach</h2>
              <ul className="grid gap-2 sm:grid-cols-2">
                {kontekst.powiazane.map((p) => (
                  <li key={`${p.akt}-${p.numer}`}>
                    <Link href={adresArtykulu(p.akt, p.numer)} className="block rounded-xl border border-[var(--color-border)] p-3.5 hover:border-[var(--color-brand-gold)] transition-colors h-full">
                      <span className="block text-sm font-semibold text-[var(--color-brand-primary)]">Art. {numerCzytelny(p.numer, p.akt)} {p.skrot}</span>
                      <span className="block text-sm text-[var(--color-text-secondary)] mt-0.5">{p.opis}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {poradniki.length > 0 && (
            <section className="mt-10">
              <h2 className="text-lg font-semibold mb-3">Poradniki, w których omawiamy ten przepis</h2>
              <ul className="grid gap-2 sm:grid-cols-2">
                {poradniki.map((p) => (
                  <li key={p.slug}>
                    <Link href={`/porady/${p.slug}`} className="block rounded-xl border border-[var(--color-border)] p-3.5 text-sm font-medium text-[var(--color-brand-primary)] hover:border-[var(--color-brand-gold)] transition-colors h-full">
                      {p.tytul}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {sasiednie.length > 0 && (
            <nav aria-label={`Inne artykuły ${w.nazwaDopelniacz}`} className="mt-10">
              <h2 className="text-lg font-semibold mb-3">Inne artykuły {w.nazwaDopelniacz}</h2>
              <ul className="flex flex-wrap gap-2">
                {sasiednie.map((x) => (
                  <li key={x}>
                    <Link href={adresArtykulu(w.slug, x)} className="inline-block rounded-full border border-[var(--color-border)] px-3.5 py-2 text-sm hover:border-[var(--color-brand-gold)] transition-colors">
                      Art. {numerCzytelny(x, w.slug)} {w.skrot}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          )}        </div>
      </main>
      <Footer />
    </>
  );
}
