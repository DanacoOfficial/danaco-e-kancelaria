// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import type { Metadata } from "next";
import Link from "next/link";
import { Landmark, MapPin, Search } from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { przegladajJednostki, slownikiRepozytorium, stanRepozytorium, type JednostkaSkrot } from "@/lib/instytucje";
import BreadcrumbJsonLd from "@/components/seo/BreadcrumbJsonLd";

const METADANE_BAZOWE: Metadata = {
  title: "Instytucje: sądy, prokuratury, komornicy",
  description:
    "Który sąd, prokuratura i kancelaria komornicza są właściwe dla Twojej miejscowości? Dane teleadresowe i właściwość ze źródeł urzędowych.",
  alternates: { canonical: "https://e-kancelaria.app/instytucje" },
  openGraph: {
    title: "Repozytorium instytucji | e-kancelaria.app",
    description: "Sądy, prokuratury i komornicy właściwi dla Twojego miejsca — z wydziałami i danymi kontaktowymi.",
    url: "https://e-kancelaria.app/instytucje",
    siteName: "e-kancelaria.app",
    locale: "pl_PL",
    type: "website",
    images: [{ url: "https://e-kancelaria.app/og-image.png", width: 1200, height: 630, alt: "Repozytorium instytucji — e-kancelaria.app" }],
  },
};

/**
 * Strona 1 listy ma stałe metadane; kolejne strony (?strona>1) dostają noindex,follow:
 * to wycinek tej samej listy, bez własnej wartości dla wyszukiwarki, a linki z niej nadal są śledzone.
 */
export async function generateMetadata({ searchParams }: { searchParams: Promise<{ strona?: string }> }): Promise<Metadata> {
  const { strona = "1" } = await searchParams;
  const nr = parseInt(strona, 10) || 1;
  if (nr > 1) return { ...METADANE_BAZOWE, robots: { index: false, follow: true } };
  return METADANE_BAZOWE;
}

export const dynamic = "force-dynamic";

const RODZAJE = [
  { kod: "", etykieta: "Wszystkie" },
  { kod: "sad", etykieta: "Sądy" },
  { kod: "prokuratura", etykieta: "Prokuratury" },
  { kod: "kancelaria_komornicza", etykieta: "Komornicy" },
];

interface Props {
  searchParams: Promise<{ q?: string; rodzaj?: string; szczebel?: string; wojewodztwo?: string; wydzial?: string; strona?: string }>;
}

function Wynik({ w }: { w: JednostkaSkrot }) {
  return (
    <li>
      <Link
        href={`/instytucje/jednostka/${w.id}`}
        className="block rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-4 hover:border-[var(--color-brand-gold)] transition-colors"
      >
        <span className="block text-xs uppercase tracking-wide text-[var(--color-text-muted)]">{w.etykieta}</span>
        <span className="block font-semibold mt-0.5">{w.nazwa}</span>
        <span className="block text-sm text-[var(--color-text-secondary)] mt-1">
          {[w.adres, w.telefon ? `tel. ${w.telefon}` : null, w.email].filter(Boolean).join(" · ")}
        </span>
      </Link>
    </li>
  );
}

export default async function RepozytoriumInstytucji({ searchParams }: Props) {
  const { q = "", rodzaj = "", szczebel = "", wojewodztwo = "", wydzial = "", strona = "1" } = await searchParams;
  const zapytanie = q.trim().slice(0, 200);
  const rodzajBezpieczny = RODZAJE.some((r) => r.kod === rodzaj) ? rodzaj : "";
  const NA_STRONE = 25;
  const nrStrony = Math.min(Math.max(parseInt(strona, 10) || 1, 1), 400);
  const [stan, slowniki, wyniki] = await Promise.all([
    stanRepozytorium(),
    slownikiRepozytorium(),
    zapytanie.length === 1
      ? Promise.resolve(null)
      : przegladajJednostki({
          q: zapytanie || undefined,
          rodzaj: rodzajBezpieczny || undefined,
          szczebel: szczebel.slice(0, 30) || undefined,
          wojewodztwo: wojewodztwo.slice(0, 60) || undefined,
          wydzial: wydzial.slice(0, 120) || undefined,
          limit: NA_STRONE,
          offset: (nrStrony - 1) * NA_STRONE,
        }),
  ]);
  const d = wyniki?.dane ?? null;
  const razem = d?.razem ?? 0;
  const od = d && d.pokazano ? (nrStrony - 1) * NA_STRONE + 1 : 0;
  const doPoz = d ? (nrStrony - 1) * NA_STRONE + d.pokazano : 0;
  const stron = Math.max(1, Math.ceil(razem / NA_STRONE));
  const pytanie = new URLSearchParams(
    Object.entries({ q: zapytanie, rodzaj: rodzajBezpieczny, szczebel, wojewodztwo, wydzial })
      .filter(([, v]) => v) as [string, string][],
  ).toString();
  const link = (n: number) => `/instytucje?${pytanie}${pytanie ? "&" : ""}strona=${n}`;
  const szczebleFiltru = (slowniki.dane?.szczeble ?? []).filter(
    (x) => !rodzajBezpieczny || x.rodzaj === rodzajBezpieczny,
  );

  return (
    <>
      <BreadcrumbJsonLd elementy={[{ name: "Repozytorium instytucji", url: "/instytucje" }]} />
      <Navbar />
      <main id="main-content" className="min-h-dvh bg-[var(--color-bg-page)] px-4 pt-28 pb-20">
        <div className="max-w-4xl mx-auto">
          <nav aria-label="Ścieżka" className="text-sm text-[var(--color-text-muted)] mb-6">
            <Link href="/" className="hover:underline">Start</Link> · Repozytorium instytucji
          </nav>
          <div className="flex items-start gap-3 mb-3">
            <div className="hidden sm:inline-flex w-11 h-11 rounded-full bg-[var(--color-brand-50)] items-center justify-center shrink-0">
              <Landmark size={20} className="text-[var(--color-brand-primary)]" aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-3xl md:text-4xl font-bold font-display leading-tight">Repozytorium instytucji</h1>
              <p className="text-[var(--color-text-secondary)] mt-1.5">
                Sądy powszechne z wydziałami, prokuratury wszystkich szczebli i kancelarie komornicze — z właściwością miejscową i rzeczową.
              </p>
            </div>
          </div>

          {/* Właściwość dla miejsca — pytanie, z którym przychodzi klient */}
          <section className="rounded-2xl border border-[var(--color-brand-primary)]/30 bg-[var(--color-brand-50)] p-5 mt-8">
            <h2 className="font-semibold text-lg flex items-center gap-2">
              <MapPin size={18} className="text-[var(--color-brand-primary)]" aria-hidden="true" />
              Który sąd i która prokuratura są właściwe dla mojego miejsca?
            </h2>
            <form action="/instytucje/wlasciwosc" method="get" className="mt-3 flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                name="miejsce"
                maxLength={200}
                required
                placeholder="Miejscowość, gmina lub dzielnica, np. Nowy Sącz, Choroszcz, Mokotów"
                className="flex-1 rounded-xl border border-[var(--color-border)] bg-white px-4 py-3 text-base"
                aria-label="Miejscowość, gmina lub dzielnica"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-[var(--radius-button)] bg-[var(--color-brand-primary)] text-white font-semibold text-sm hover:bg-[var(--color-brand-primary-hover)] transition-colors"
              >
                Sprawdź właściwość
              </button>
            </form>
            <p className="text-sm text-[var(--color-text-secondary)] mt-3">
              Wynik: sąd rejonowy, okręgowy i apelacyjny oraz prokuratura rejonowa, okręgowa i regionalna właściwe dla wskazanego miejsca,
              z podziałem na rodzaje spraw (wydziały) i komornikami rewiru. Podstawa: rozporządzenia Ministra Sprawiedliwości o siedzibach
              i obszarach właściwości sądów (Dz.U. 2026 poz. 492) i prokuratur (Dz.U. 2026 poz. 351).
            </p>
          </section>

          {/* Wyszukiwarka jednostek */}
          <section className="mt-10">
            <h2 className="font-semibold text-lg flex items-center gap-2">
              <Search size={18} className="text-[var(--color-brand-primary)]" aria-hidden="true" />
              Wyszukiwarka jednostek
            </h2>
            <form action="/instytucje" method="get" className="mt-3 flex flex-col gap-3">
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  name="q"
                  defaultValue={zapytanie}
                  maxLength={200}
                  placeholder="Nazwa jednostki, miejscowość lub nazwisko komornika, np. Sąd Okręgowy w Krakowie"
                  className="flex-1 rounded-xl border border-[var(--color-border)] bg-white px-4 py-3 text-base"
                  aria-label="Nazwa jednostki lub miejscowość"
                />
                <button
                  type="submit"
                  className="inline-flex items-center justify-center px-6 py-3 rounded-[var(--radius-button)] border border-[var(--color-brand-primary)] text-[var(--color-brand-primary)] font-semibold text-sm hover:bg-[var(--color-brand-50)] transition-colors"
                >
                  Szukaj
                </button>
              </div>
              <div className="flex flex-wrap gap-2 text-sm">
                {RODZAJE.map((r) => (
                  <label
                    key={r.kod}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border cursor-pointer ${
                      rodzajBezpieczny === r.kod
                        ? "border-[var(--color-brand-primary)] bg-[var(--color-brand-50)]"
                        : "border-[var(--color-border)]"
                    }`}
                  >
                    <input type="radio" name="rodzaj" value={r.kod} defaultChecked={rodzajBezpieczny === r.kod} className="sr-only" />
                    {r.etykieta}
                  </label>
                ))}
              </div>
              <div className="flex flex-wrap items-end gap-3 text-sm">
                <label className="flex flex-col gap-1">
                  <span className="text-[var(--color-text-secondary)]">Szczebel</span>
                  <select name="szczebel" defaultValue={szczebel} className="rounded-xl border border-[var(--color-border)] bg-white px-3 py-2">
                    <option value="">wszystkie</option>
                    {szczebleFiltru.map((x) => (
                      <option key={`${x.rodzaj}-${x.szczebel}`} value={x.szczebel}>{x.szczebel} ({x.liczba})</option>
                    ))}
                  </select>
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-[var(--color-text-secondary)]">Województwo</span>
                  <select name="wojewodztwo" defaultValue={wojewodztwo} className="rounded-xl border border-[var(--color-border)] bg-white px-3 py-2">
                    <option value="">wszystkie</option>
                    {(slowniki.dane?.wojewodztwa ?? []).map((x) => (
                      <option key={x.wojewodztwo} value={x.wojewodztwo}>{x.wojewodztwo} ({x.liczba})</option>
                    ))}
                  </select>
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-[var(--color-text-secondary)]">Wydział (sądy)</span>
                  <select name="wydzial" defaultValue={wydzial} className="rounded-xl border border-[var(--color-border)] bg-white px-3 py-2 max-w-[18rem]">
                    <option value="">wszystkie</option>
                    {(slowniki.dane?.wydzialy ?? []).map((x) => (
                      <option key={x.nazwa} value={x.nazwa}>{x.nazwa} ({x.liczba})</option>
                    ))}
                  </select>
                </label>
                <button type="submit" className="px-4 py-2 rounded-[var(--radius-button)] border border-[var(--color-border)] font-semibold">Zastosuj filtry</button>
                <Link href="/instytucje" className="px-4 py-2 rounded-[var(--radius-button)] border border-[var(--color-border)]">Wyczyść</Link>
              </div>
              <p className="text-xs text-[var(--color-text-secondary)]">
                Województwo jest wypełnione dla prokuratur; dla sądów i kancelarii komorniczych żadne źródło urzędowe nie wiąże jednostki z województwem.
              </p>
            </form>

            {zapytanie.length > 0 && zapytanie.length < 2 && (
              <p className="mt-4 text-sm text-[var(--color-text-secondary)]">Wpisz co najmniej dwa znaki.</p>
            )}
            {wyniki?.blad && (
              <p className="mt-4 text-sm text-[var(--color-text-secondary)]">{wyniki.blad}</p>
            )}
            {d && (
              <>
                <p className="mt-6 text-sm text-[var(--color-text-secondary)]">
                  Pokazano {od}–{doPoz} z {razem}
                  {zapytanie ? <> dla frazy: <strong>{zapytanie}</strong></> : null}
                </p>
                {d.wyniki.length === 0 ? (
                  <p className="mt-2 text-sm">Brak jednostek odpowiadających zapytaniu i filtrom. Spróbuj krótszej frazy albo zdejmij filtr.</p>
                ) : (
                  <ul className="mt-3 grid gap-3">
                    {d.wyniki.map((w) => <Wynik key={w.id} w={w} />)}
                  </ul>
                )}
                {stron > 1 && (
                  <nav aria-label="Stronicowanie" className="mt-5 flex items-center justify-between gap-3 text-sm">
                    {nrStrony > 1 ? (
                      <Link href={link(nrStrony - 1)} className="px-4 py-2 rounded-[var(--radius-button)] border border-[var(--color-border)]">&larr; Poprzednia</Link>
                    ) : <span />}
                    <span className="text-[var(--color-text-secondary)]">Strona {nrStrony} z {stron}</span>
                    {nrStrony < stron ? (
                      <Link href={link(nrStrony + 1)} className="px-4 py-2 rounded-[var(--radius-button)] border border-[var(--color-border)]">Następna &rarr;</Link>
                    ) : <span />}
                  </nav>
                )}
              </>
            )}
          </section>

          {/* Co zawiera repozytorium */}
          <section className="mt-12 grid gap-6 md:grid-cols-[2fr_1fr]">
            <div className="prose prose-sm max-w-none">
              <h2 className="font-semibold text-lg">Co zawiera repozytorium</h2>
              <ul>
                <li>
                  <strong>Sądy powszechne</strong> — 11 sądów apelacyjnych, 47 okręgowych i 319 rejonowych: adres, telefon, adres e-mail,
                  skrytka ePUAP, jednostka nadrzędna, zakres rozpoznawanych spraw i obszar właściwości (gminy, miejscowości, dzielnice)
                  z rozporządzenia Ministra Sprawiedliwości; wydziały z numerem, nazwą, rodzajem spraw i kontaktem tam, gdzie serwis sądu
                  udostępnia je robotom.
                </li>
                <li>
                  <strong>Sądy administracyjne i najwyższe</strong> — Sąd Najwyższy, Naczelny Sąd Administracyjny i 16 wojewódzkich sądów administracyjnych: adres siedziby i adres serwisu sądu. Wykazu wydziałów i obszaru właściwości tych sądów repozytorium jeszcze nie obejmuje.
                </li>
                <li>
                  <strong>Prokuratury</strong> — Prokuratura Krajowa, 11 prokuratur regionalnych, 46 okręgowych i 357 rejonowych: adres, telefon,
                  adres e-mail, ePUAP, komórki organizacyjne, kierownik jednostki i obszar właściwości z rozporządzenia.
                </li>
                <li>
                  <strong>Komornicy sądowi</strong> — wszystkie kancelarie komornicze z rejestru Krajowej Rady Komorniczej: komornik, sąd rejonowy
                  (rewir), sąd okręgowy i izba komornicza, adres, telefon, adres e-mail, ePUAP.
                </li>
              </ul>
              <p>
                Każdy rekord ma zapisane źródło (adres) i datę pobrania. Braki w źródle pozostają puste — nic nie jest uzupełniane szacunkowo.
                Baza jest odświeżana automatycznie raz w miesiącu. Dane pochodzą z repozytorium instytucji Danaco LEX.
              </p>
            </div>
            <aside className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-5 text-sm">
              <h2 className="font-semibold mb-3">Repozytorium w liczbach</h2>
              {stan.dane ? (
                <dl className="grid grid-cols-[1fr_auto] gap-y-1.5 gap-x-4">
                  <dt className="text-[var(--color-text-muted)]">Sądy powszechne</dt><dd className="font-semibold text-right">{stan.dane.pokrycie_procent.sady_powszechne?.jednostki}</dd>
                  <dt className="text-[var(--color-text-muted)]">Sądy administracyjne i najwyższe</dt><dd className="font-semibold text-right">{stan.dane.pokrycie_procent.sady_administracyjne_i_najwyzsze?.jednostki}</dd>
                  <dt className="text-[var(--color-text-muted)]">Prokuratury</dt><dd className="font-semibold text-right">{stan.dane.pokrycie_procent.prokuratura?.jednostki}</dd>
                  <dt className="text-[var(--color-text-muted)]">Kancelarie komornicze</dt><dd className="font-semibold text-right">{stan.dane.pokrycie_procent.kancelaria_komornicza?.jednostki}</dd>
                  <dt className="text-[var(--color-text-muted)]">Wydziały i komórki</dt><dd className="text-right">{stan.dane.wydzialy}</dd>
                  <dt className="text-[var(--color-text-muted)]">Obszary właściwości</dt><dd className="text-right">{stan.dane.obszary_wlasciwosci}</dd>
                  <dt className="text-[var(--color-text-muted)]">Ostatnia aktualizacja</dt><dd className="text-right">{(stan.dane.ostatnia_udana_aktualizacja || "—").slice(0, 10)}</dd>
                </dl>
              ) : (
                <p className="text-[var(--color-text-secondary)]">Dane o liczbach są chwilowo niedostępne.</p>
              )}
            </aside>
          </section>
        </div>
      </main>
      <Footer />
    </>
  );
}
