// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import type { Metadata } from "next";
import { dataMiastaTematu } from "@/lib/daty-zmian";
import { przepisyDlaTematu } from "@/data/przepisy-tematu";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowRight, Clock, FileCheck, Scale } from "lucide-react";

import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import SubpageHero from "@/components/layout/SubpageHero";
import LocalCourtCard from "@/components/city/LocalCourtCard";
import InstytucjeMiasta from "@/components/city/InstytucjeMiasta";
import { jednostkiMiasta } from "@/lib/jednostki-miasta";
import NearbyCitiesNav from "@/components/city/NearbyCitiesNav";

import { cities, citiesBySlug } from "@/data/cities";
import { adresZgloszeniaTematu } from "@/lib/kategoria-zgloszenia";
import { topics, topicsBySlug, fillTemplate, type Topic } from "@/data/topics";
import { cityProfiles } from "@/data/cityProfiles";
import { AKTY_PRZEPISOW, adresArtykulu, numerCzytelny } from "@/data/przepisy";
import type { City } from "@/data/cities";
import {
  breadcrumbSchema,
  articleSchema,
  serviceOfferSchema,
} from "@/lib/schema";
import PoradnikKategorii from "@/components/seo/PoradnikKategorii";
import AnimacjaMarki from "@/components/media/AnimacjaMarki";
import { animacjaTematu } from "@/data/media";
import { sadyTematu, odpowiedzOSadzie, kartaSadu, ZRODLO_SADOW, POBRANO_SADY, type SadyTematu } from "@/lib/sady-tematu";
import { MINUT_ANALIZY } from "@/data/czas-realizacji";
import { NAJTANSZY_PAKIET, NAJTANSZY_PAKIET_Z_PISMEM, planPoId } from "@/data/plans";

/* ─────────────────────────────────────────────────────────────────────────
   Route segment config
   ─────────────────────────────────────────────────────────────────────── */

// Wszystkie kombinacje temat × miasto budują się przy kompilacji; każda inna zwraca 404.
export const dynamicParams = false;

export async function generateStaticParams(): Promise<
  Array<{ topic: string; miasto: string }>
> {
  const params: Array<{ topic: string; miasto: string }> = [];
  for (const topic of topics) {
    for (const city of cities) {
      params.push({ topic: topic.slug, miasto: city.slug });
    }
  }
  return params;
}

/* ─────────────────────────────────────────────────────────────────────────
   Metadata
   ─────────────────────────────────────────────────────────────────────── */

type PageProps = {
  params: Promise<{ topic: string; miasto: string }>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { topic: topicSlug, miasto: citySlug } = await params;
  const topic = topicsBySlug[topicSlug];
  const city = citiesBySlug[citySlug];

  if (!topic || !city) {
    return { title: "Nie znaleziono strony — e-kancelaria.app" };
  }

  const ctx = { city: city.nameLocative, City: city.name, cityGenitive: city.nameGenitive };
  const title = fillTemplate(topic.titleTemplate, ctx);
  const description = fillTemplate(topic.descriptionTemplate, ctx);
  const url = `https://e-kancelaria.app/${topic.slug}/${city.slug}`;

  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      siteName: "e-kancelaria.app",
      locale: "pl_PL",
      type: "article",
      images: [
        { url: "https://e-kancelaria.app/og-image.png", width: 1200, height: 630, alt: title },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: ["https://e-kancelaria.app/og-image.png"],
    },
  };
}

/* ─────────────────────────────────────────────────────────────────────────
   Structured data builders
   ─────────────────────────────────────────────────────────────────────── */

function buildCityFaqs(topic: Topic, city: City, sady: SadyTematu | null) {
  const localFaqs = [
    {
      question: `Który sąd ${city.nameLocative} prowadzi sprawy ${topic.nazwaSpraw}?`,
      answer: sady
        ? odpowiedzOSadzie(sady)
        : topic.courtType === "okregowy"
          ? `Właściwy jest ${city.sadOkregowy.name}, ${city.sadOkregowy.address}, ${city.sadOkregowy.postalCode}.`
          : `Właściwy jest ${city.sadRejonowy.name}, ${city.sadRejonowy.address}, ${city.sadRejonowy.postalCode}.`,
    },
  ];
  // Pytanie o koszt bylo tu drugi raz, slowo w slowo tak samo jak naglowek
  // sekcji z tabela kosztow nizej. Sekcja odpowiada pelniej, wiec zostaje ona.
  return [...topic.faqs, ...localFaqs];
}

/* ─────────────────────────────────────────────────────────────────────────
   Page
   ─────────────────────────────────────────────────────────────────────── */

export default async function CityTopicPage({ params }: PageProps) {
  const { topic: topicSlug, miasto: citySlug } = await params;
  const topic = topicsBySlug[topicSlug];
  const city = citiesBySlug[citySlug];

  if (!topic || !city) {
    notFound();
  }

  const ctx = { city: city.nameLocative, City: city.name, cityGenitive: city.nameGenitive };
  const h1 = fillTemplate(topic.h1Template, ctx);
  const description = fillTemplate(topic.descriptionTemplate, ctx);
  const intro = fillTemplate(topic.intro, ctx);
  const url = `https://e-kancelaria.app/${topic.slug}/${city.slug}`;

  // Rich local profile — dostarcza unikalną treść lokalną żeby przebić "duplicate content"
  const profile = cityProfiles[citySlug];

  // Profil miasta opisuje wszystkie sprawy danego miasta. Podstawiony w calosci
  // na strone tematyczna dawal tresc nie na temat — pytania o szkody gornicze
  // na stronie o rozwodzie — i powtarzal sie identycznie na kazdej z siedmiu
  // stron tematycznych tego miasta. Zostaja tylko pozycje pasujace do tematu.
  // Slowa zbyt pospolite w tekstach prawniczych, zeby cokolwiek rozstrzygac.
  // Bez tej listy rdzen „prawo” z frazy kluczowej wpuszczal na strone o spadkach
  // pytanie zaczynajace sie od „Prawo do emerytury gorniczej”.
  // „przed” wchodzi tu jako przyimek z frazy kluczowej windykacji. Jako rdzen
  // wpuszczal na strony windykacji kazde slowo zaczynajace sie tak samo:
  // „przedmiotu sporu” w Warszawie, „przedsiebiorcami” w Poznaniu i pytanie
  // „kiedy sie przed nia pojawic” o Izbie Morskiej w Gdansku. Rdzen „przeda”
  // z przedawnienia zostaje — on rozstrzyga o temacie.
  const POSPOLITE = ["prawo", "prawa", "prawni", "sprawa", "sprawy", "sadow", "sądow",
    "koszt", "online", "wniose", "pismo", "pisma", "proced", "postep", "postęp",
    "termin", "oplata", "opłata", "umowa", "umowy", "sadu", "sądu", "przed"];
  const rdzenie = (t: Topic): string[] =>
    [t.shortName.toLowerCase(), t.nazwaSpraw.toLowerCase(), ...t.keywords.map((k) => k.toLowerCase())]
      .flatMap((s) => s.split(/\s+/))
      .filter((s) => s.length >= 5)
      .map((s) => s.slice(0, 6))
      .filter((s) => !POSPOLITE.includes(s));
  // Rdzen musi zaczynac slowo. Dopasowanie w srodku wyrazu wpuszczalo pytanie
  // „Co zrobic…” na strone nakazu zaplaty, bo fraza kluczowa zawiera „robic”.
  const ile = (tekst: string, t: Topic): number => {
    const slowa = tekst.toLowerCase().split(/[^a-ząćęłńóśźż]+/);
    return new Set(rdzenie(t).filter((s) => slowa.some((w) => w.startsWith(s)))).size;
  };
  // Samo trafienie w jeden rdzen nie wystarcza, zeby wpis nalezal do tematu:
  // tematy dziela rdzenie („nakazu”, „sprzec”, „zapłat” maja i nakaz zaplaty,
  // i pisma procesowe), wiec przy regule „dowolne trafienie” ten sam wpis szedl
  // na trzy strony tego samego miasta naraz. Wpis idzie tam, gdzie pasuje
  // najmocniej; przy remisie zostaje na wszystkich remisujacych tematach.
  const pasujeDoTematu = (tekst: string): boolean => {
    const moj = ile(tekst, topic);
    if (moj === 0) return false;
    return moj >= Math.max(...topics.map((t) => ile(tekst, t)));
  };
  const sprawyTematu = profile?.typicalCases?.filter(pasujeDoTematu) ?? [];
  // Tylko pytanie, nie odpowiedz. Odpowiedzi sa dlugie i pelne ogolnego
  // slownictwa prawniczego — odpowiedz o szkodach gorniczych mowi o spadku
  // wartosci i o roszczeniu, wiec trafiala na strony o spadkach i windykacji.
  const pytaniaTematu = profile?.faqs?.filter((f) => pasujeDoTematu(f.question)) ?? [];

  // Sądy i wydziały właściwe dla tematu z migawki otwartych danych Ministerstwa Sprawiedliwości.
  const sady = sadyTematu(topic.slug, city.slug, city.nameLocative);
  const court = sady ? kartaSadu(sady) : topic.courtType === "okregowy" ? city.sadOkregowy : city.sadRejonowy;
  const courtLabel =
    topic.courtType === "okregowy"
      ? "Sąd okręgowy — właściwość miejscowa"
      : "Sąd rejonowy — właściwość miejscowa";
  const courtUwaga =
    topic.courtType === "okregowy"
      ? `Właściwy jest sąd okręgowy ostatniego wspólnego miejsca zamieszkania małżonków, jeśli jedno z nich nadal tam mieszka; w przeciwnym razie sąd miejsca zamieszkania strony pozwanej. Poniższy sąd obsługuje ${city.name} — sprawdź swoją właściwość przed złożeniem pisma.`
      : `W większych miastach właściwość miejscowa może zależeć od dzielnicy, a przy nakazie zapłaty wiąże sąd wskazany w nakazie. Poniższy sąd obsługuje ${city.name} — sprawdź swoją właściwość przed złożeniem pisma.`;

  const cityFaqs = buildCityFaqs(topic, city, sady);
  const instytucje = await jednostkiMiasta(city.name, topic.slug, topics.findIndex((t) => t.slug === topic.slug));

  /* JSON-LD */
  // Poziomy 2 i 3 wskazywaly ten sam adres. Huby kategorii nie istnieja
  // (zwracaja 404), wiec poziomem posrednim jest hub miejski.
  const breadcrumb = breadcrumbSchema([
    { name: "Start", url: "/" },
    { name: city.name, url: `/miasta/${city.slug}` },
    { name: topic.name, url: `/${topic.slug}/${city.slug}` },
  ]);
  // HowTo zdjete 04.09.2026: Google nie pokazuje wynikow rozszerzonych HowTo od 2023 r.,
  // a kroki sa widoczne w tresci strony — schemat tylko powiekszal HTML o ~1,5 kB.
  const article = articleSchema({
    headline: h1,
    description,
    url,
    datePublished: "2026-04-12T00:00:00+02:00",
    dateModified: dataMiastaTematu(topic.slug),
  });
  const offer = serviceOfferSchema({
    serviceName: `${topic.name} ${city.nameLocative} — gotowe pismo procesowe`,
    description,
    url,
    cityName: city.name,
    price: NAJTANSZY_PAKIET_Z_PISMEM.price,
    filingFeePln: topic.filingFeePln,
    latitude: city.latitude,
    longitude: city.longitude,
  });

  // Data ostatniej zmiany treści (commit), a nie data budowy — ta zmieniała się przy każdym wydaniu.
  const aktualizacja = new Date(dataMiastaTematu(topic.slug)).toLocaleDateString("pl-PL", {
    day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Warsaw",
  });
  // Opis kosztów z profilu miasta dotyczy zwykle jednej dziedziny; pokazujemy go tylko na stronie pasującego tematu.
  const kosztyLokalne = profile?.localCostsNarrative && pasujeDoTematu(profile.localCostsNarrative)
    ? profile.localCostsNarrative
    : null;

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
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(offer) }}
      />

      <Navbar />
      <main id="main-content">
        <SubpageHero
          variant="flat"
          breadcrumbs={[
            { label: "Start", href: "/" },
            { label: city.name, href: `/miasta/${city.slug}` },
            { label: topic.name },
          ]}
          label={`${topic.name} — ${city.name}`}
          title={h1}
          description={description}
        />

        <section className="mx-auto max-w-[var(--container-wide)] px-6 py-16">
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-10">
            {/* Main column */}
            <div>
              <div className="prose max-w-none text-[var(--color-text-primary)]">
                <p className="text-lg leading-relaxed">{intro}</p>
              </div>
              <Link
                href={adresZgloszeniaTematu(topic.slug)}
                className="mt-6 inline-flex items-center gap-2 px-6 py-3 rounded-[var(--radius-button)] bg-[var(--color-brand-primary)] text-white font-semibold hover:bg-[var(--color-brand-primary-hover)] transition-colors"
              >
                Rozpocznij analizę
                <ArrowRight size={16} />
              </Link>

              {/* Key facts row */}
              <div className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="rounded-[var(--radius-button)] border border-[var(--color-border-subtle)] p-4">
                  <Clock size={16} className="text-[var(--color-brand-primary)] mb-2" />
                  <p className="text-xs uppercase tracking-wide text-[var(--color-text-muted)] mb-1">
                    Czas
                  </p>
                  <p className="text-sm font-semibold">Pismo w ~{MINUT_ANALIZY}</p>
                </div>
                <div className="rounded-[var(--radius-button)] border border-[var(--color-border-subtle)] p-4">
                  <FileCheck size={16} className="text-[var(--color-brand-primary)] mb-2" />
                  <p className="text-xs uppercase tracking-wide text-[var(--color-text-muted)] mb-1">
                    Koszt platformy
                  </p>
                  <p className="text-sm font-semibold">Od {NAJTANSZY_PAKIET_Z_PISMEM.price} zł netto</p>
                </div>
                <div className="rounded-[var(--radius-button)] border border-[var(--color-border-subtle)] p-4">
                  <Scale size={16} className="text-[var(--color-brand-primary)] mb-2" />
                  <p className="text-xs uppercase tracking-wide text-[var(--color-text-muted)] mb-1">
                    Opłata sądowa
                  </p>
                  <p className="text-sm font-semibold">
                    {topic.filingFeePln === 0 ? "Zwolnione" : `${topic.filingFeePln} zł`}
                  </p>
                  {topic.filingFeePln > 0 && (
                    <p className="text-xs text-[var(--color-text-muted)] mt-1">
                      płatna do sądu, nie do platformy
                    </p>
                  )}
                </div>
              </div>

              {/* How it works */}
              <h2
                className="text-2xl md:text-3xl font-bold mt-14 mb-6 text-[var(--color-text-primary)] font-display"
              >
                Jak uzyskać gotowe pismo — krok po kroku
              </h2>
              <ol className="space-y-4 counter-reset-[step]">
                {topic.steps.map((step, i) => (
                  <li key={i} className="flex gap-4">
                    <span className="shrink-0 w-8 h-8 rounded-full bg-[var(--color-brand-primary)] text-white font-semibold text-sm flex items-center justify-center">
                      {i + 1}
                    </span>
                    <p className="text-base leading-relaxed text-[var(--color-text-secondary)] pt-0.5">
                      {fillTemplate(step, ctx)}
                    </p>
                  </li>
                ))}
              </ol>

              {sady && (
                <section className="mt-14" id="sad-wlasciwy">
                  <h2 className="text-2xl md:text-3xl font-bold mb-5 text-[var(--color-text-primary)] font-display">
                    {sady.naglowek}
                  </h2>
                  <p className="text-base leading-relaxed text-[var(--color-text-secondary)] mb-5">{sady.podstawa}</p>
                  <ul className="space-y-4">
                    {sady.sady.map((s) => (
                      <li
                        key={s.sciezka}
                        className="rounded-[var(--radius-card)] border border-[var(--color-border-subtle)] p-5"
                      >
                        <p className="font-semibold text-[var(--color-text-primary)]">
                          <Link href={s.sciezka} className="hover:text-[var(--color-brand-primary)] underline-offset-2 hover:underline">
                            {s.nazwa}
                          </Link>
                        </p>
                        {s.wydzialy.length > 0 && (
                          <p className="mt-1 text-sm text-[var(--color-text-primary)]">{s.wydzialy.join(" · ")}</p>
                        )}
                        <p className="mt-1 text-sm text-[var(--color-text-secondary)]">{s.adres}</p>
                        {s.telefon && <p className="text-sm text-[var(--color-text-secondary)]">Biuro obsługi: {s.telefon}</p>}
                        {s.dzielnice.length > 0 && (
                          <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
                            Obszar w mieście: {s.dzielnice.join(", ")}
                          </p>
                        )}
                        {sady.komornicy && s.komornicy ? (
                          <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
                            Kancelarie komornicze przy tym sądzie: {s.komornicy}
                          </p>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                  {sady.uwaga && (
                    <p className="mt-4 text-sm leading-relaxed text-[var(--color-text-secondary)]">{sady.uwaga}</p>
                  )}
                  {sady.odwolanie && (
                    <p className="mt-4 text-base leading-relaxed text-[var(--color-text-secondary)]">{sady.odwolanie}</p>
                  )}
                  <p className="mt-4 text-xs text-[var(--color-text-muted)]">
                    Źródło: {ZRODLO_SADOW}; stan danych z {POBRANO_SADY}. Właściwość dla konkretnego adresu sprawdzisz w{" "}
                    <Link href="/instytucje" className="underline hover:no-underline">repozytorium instytucji</Link>.
                  </p>
                </section>
              )}

              {/* Koszty — dedykowana sekcja na bezpośrednie zapytania typu
                  "ile kosztuje sprawa spadkowa szczecin" */}
              <h2
                className="text-2xl md:text-3xl font-bold mt-14 mb-6 text-[var(--color-text-primary)] font-display"
                id="koszty"
              >
                Ile kosztują sprawy {topic.nazwaSpraw} {city.nameLocative}?
              </h2>
              <div className="overflow-hidden rounded-[var(--radius-card)] border border-[var(--color-border-subtle)]">
                <table className="w-full text-sm">
                  <thead className="bg-[var(--color-bg-card)]">
                    <tr>
                      <th className="text-left px-5 py-3 font-semibold text-[var(--color-text-primary)]">Pozycja</th>
                      <th className="text-right px-5 py-3 font-semibold text-[var(--color-text-primary)]">Koszt</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--color-border-subtle)]">
                    <tr>
                      <td className="px-5 py-3">
                        Opłata sądowa ({courtLabel.toLowerCase()})
                        {topic.filingFeePln > 0 && (
                          <span className="block text-xs text-[var(--color-text-muted)]">
                            uiszcza ją strona bezpośrednio do sądu, na jego wezwanie — platforma jej nie pobiera
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-3 text-right whitespace-nowrap font-semibold">
                        {topic.filingFeePln === 0 ? "zwolnione" : `${topic.filingFeePln} zł`}
                      </td>
                    </tr>
                    <tr>
                      <td className="px-5 py-3">
                        Analiza prawna (e-kancelaria.app)
                      </td>
                      <td className="px-5 py-3 text-right whitespace-nowrap font-semibold">od {NAJTANSZY_PAKIET.price} zł netto</td>
                    </tr>
                    <tr>
                      <td className="px-5 py-3">
                        Analiza + gotowe pismo procesowe
                      </td>
                      <td className="px-5 py-3 text-right whitespace-nowrap font-semibold">od {NAJTANSZY_PAKIET_Z_PISMEM.price} zł netto</td>
                    </tr>
                    <tr>
                      <td className="px-5 py-3">
                        Kompleksowa pomoc — analiza, strategia, pismo i orzecznictwo SN/SA
                      </td>
                      <td className="px-5 py-3 text-right whitespace-nowrap font-semibold">{planPoId("pakiet-sprawy").price} zł netto</td>
                    </tr>
                    <tr className="bg-[var(--color-bg-card)]">
                      <td className="px-5 py-3 font-semibold">
                        Łącznie minimum dla pełnego pisma ({city.nameLocative})
                      </td>
                      <td className="px-5 py-3 text-right whitespace-nowrap font-bold text-[var(--color-brand-primary)]">
                        {topic.filingFeePln === 0 ? `${NAJTANSZY_PAKIET_Z_PISMEM.price} zł netto` : `${NAJTANSZY_PAKIET_Z_PISMEM.price + topic.filingFeePln} zł (${NAJTANSZY_PAKIET_Z_PISMEM.price} zł netto + ${topic.filingFeePln} zł opłaty sądowej płatnej do sądu)`}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <p className="mt-4 text-sm text-[var(--color-text-secondary)] leading-relaxed">
                Koszty są stałe dla całej Polski — opłata sądowa wynika z Ustawy o kosztach sądowych
                w sprawach cywilnych (UKSC) i nie różni się między miastami. Nasza cena platformy
                również jest jednolita — {city.nameLocative} zapłacisz tyle samo co w Warszawie
                czy Krakowie. Nie pobieramy prowizji ani ukrytych opłat. Opłaty sądowej platforma
                nie pobiera — strona uiszcza ją samodzielnie na rachunek sądu, na jego wezwanie albo
                przy składaniu pisma; w kasie platformy płacisz wyłącznie za analizę i pismo.
              </p>

              <InstytucjeMiasta dane={instytucje} miastoMiejscownik={city.nameLocative} miastoNazwa={city.name} />

              {/* Kontekst lokalny (cityProfiles): opis miasta zawsze, sprawy i pytania tylko pasujące do tematu —
                  bez opisu /alimenty/gdansk była w 94% zgodna z /alimenty/bydgoszcz (04.09). */}
              {animacjaTematu[topic.slug] && <AnimacjaMarki animacja={animacjaTematu[topic.slug]} className="mt-14" />}
              {profile && (
                <section className="mt-14" id="lokalny-kontekst">
                  <h2
                    className="text-2xl md:text-3xl font-bold mb-5 text-[var(--color-text-primary)] font-display"
                  >
                    Sprawy {city.nameLocative} — kontekst lokalny
                  </h2>
                  <p className="text-base leading-relaxed text-[var(--color-text-secondary)] mb-5">
                    {profile.introNarrative}
                  </p>
                  {kosztyLokalne && (
                    <p className="text-base leading-relaxed text-[var(--color-text-secondary)] mb-5">
                      {kosztyLokalne}
                    </p>
                  )}

                  {sprawyTematu.length > 0 && (
                    <div className="mb-6">
                      <h3 className="text-lg font-semibold mb-3 text-[var(--color-text-primary)]">
                        Z czym najczęściej zgłaszają się mieszkańcy {city.nameGenitive}
                      </h3>
                      <ul className="list-disc pl-5 space-y-1.5 text-base text-[var(--color-text-secondary)]">
                        {sprawyTematu.map((sprawa) => (
                          <li key={sprawa}>{sprawa}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {pytaniaTematu.length > 0 && (
                    <div className="mb-6">
                      <h3 className="text-lg font-semibold mb-3 text-[var(--color-text-primary)]">
                        Pytania mieszkańców {city.nameGenitive}
                      </h3>
                      <dl className="space-y-4">
                        {pytaniaTematu.map((f) => (
                          <div key={f.question}>
                            <dt className="font-semibold text-[var(--color-text-primary)]">{f.question}</dt>
                            <dd className="mt-1 text-base leading-relaxed text-[var(--color-text-secondary)]">
                              {f.answer}
                            </dd>
                          </div>
                        ))}
                      </dl>
                    </div>
                  )}
                  {przepisyDlaTematu(topic.slug).length > 0 && (
                    <div className="mb-8">
                      <h3 className="text-lg font-semibold mb-3">Przepisy w tej sprawie</h3>
                      <ul className="grid gap-2 sm:grid-cols-2">
                        {przepisyDlaTematu(topic.slug).map((p) => (
                          <li key={`${p.akt}-${p.numer}`}>
                            <Link
                              href={adresArtykulu(p.akt, p.numer)}
                              className="block rounded-xl border border-[var(--color-border)] p-3.5 hover:border-[var(--color-brand-gold)] transition-colors h-full"
                            >
                              <span className="block text-sm font-semibold text-[var(--color-brand-primary)]">
                                Art. {numerCzytelny(p.numer)} — {AKTY_PRZEPISOW.find((a) => a.slug === p.akt)?.nazwa ?? p.skrot}
                              </span>
                              <span className="block text-sm text-[var(--color-text-secondary)] mt-0.5">
                                {p.opis}
                              </span>
                            </Link>
                          </li>
                        ))}
                      </ul>
                      <p className="text-sm text-[var(--color-text-muted)] mt-3">
                        Pełne brzmienie z metryką aktu w{" "}
                        <Link href="/przepisy" className="text-[var(--color-brand-primary)] underline hover:no-underline font-medium">
                          bazie przepisów
                        </Link>
                        , a szerzej —{" "}
                        <Link href="/przepisy/szukaj" className="text-[var(--color-brand-primary)] underline hover:no-underline font-medium">
                          w wyszukiwarce Danaco LEX
                        </Link>
                        .
                      </p>
                    </div>
                  )}
                  <p className="text-sm text-[var(--color-text-muted)]">
                    Więcej o specyfice spraw {city.nameLocative}:{" "}
                    <Link
                      href={`/miasta/${city.slug}`}
                      className="text-[var(--color-brand-primary)] underline hover:no-underline font-medium"
                    >
                      pełen przegląd pomocy prawnej {city.nameLocative}
                    </Link>
                    .
                  </p>
                </section>
              )}

              {/* FAQ */}
              <h2
                className="text-2xl md:text-3xl font-bold mt-14 mb-6 text-[var(--color-text-primary)] font-display"
              >
                Najczęstsze pytania — {topic.shortName.toLowerCase()} {city.nameLocative}
              </h2>
              <dl className="space-y-4">
                {cityFaqs.map((f, i) => (
                  <div
                    key={i}
                    className="rounded-[var(--radius-card)] border border-[var(--color-border-subtle)] p-5"
                  >
                    <dt className="font-semibold text-[var(--color-text-primary)] mb-2">
                      {f.question}
                    </dt>
                    <dd className="text-sm text-[var(--color-text-secondary)] leading-relaxed">
                      {f.answer}
                    </dd>
                  </div>
                ))}
              </dl>

              {/* CTA */}
              <div className="mt-12 rounded-[var(--radius-card)] bg-[var(--color-bg-hero)] text-[var(--color-text-light)] p-8 md:p-10">
                <h3
                  className="text-2xl md:text-3xl font-bold mb-3 font-display"
                >
                  Potrzebujesz gotowego pisma {city.nameLocative}?
                </h3>
                <p className="text-base text-[var(--color-text-light-secondary)] mb-6 max-w-xl">
                  Wypełnij krótki formularz, a platforma przygotuje kompletne pismo procesowe
                  w ~{MINUT_ANALIZY}. Bez rejestracji, bez wizyty u prawnika.
                </p>
                <Link
                  href={adresZgloszeniaTematu(topic.slug)}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-[var(--radius-button)] bg-[var(--color-brand-primary)] text-white font-semibold hover:bg-[var(--color-brand-primary-hover)] transition-colors"
                >
                  Rozpocznij — od {NAJTANSZY_PAKIET_Z_PISMEM.price} zł netto
                  <ArrowRight size={16} />
                </Link>
              </div>

              <NearbyCitiesNav
                origin={city}
                topicSlug={topic.slug}
                topicLabel={topic.shortName}
                count={4}
              />

              {/* Cross-topic links in the same city */}
              <div className="mt-10 rounded-[var(--radius-card)] border border-[var(--color-border-subtle)] p-6">
                <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--color-brand-primary)] mb-3">
                  Inne sprawy {city.nameLocative}
                </p>
                <ul className="flex flex-wrap gap-2">
                  {topics
                    .filter((t) => t.slug !== topic.slug)
                    .map((t) => (
                      <li key={t.slug}>
                        <Link
                          href={`/${t.slug}/${city.slug}`}
                          className="inline-block px-4 py-2 text-sm rounded-full border border-[var(--color-border-subtle)] hover:border-[var(--color-brand-primary)] hover:bg-[var(--color-bg-card)] transition-colors"
                        >
                          {t.shortName} {city.nameLocative}
                        </Link>
                      </li>
                    ))}
                </ul>
              </div>

              <PoradnikKategorii topicSlug={topic.slug} topicName={topic.name} />

              <p className="mt-8 text-xs text-[var(--color-text-muted)]">
                Ostatnia aktualizacja: {aktualizacja}.
              </p>
            </div>

            {/* Sidebar */}
            <aside className="lg:sticky lg:top-24 self-start space-y-6">
              <LocalCourtCard court={court} label={courtLabel} uwaga={courtUwaga} />
            </aside>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
