// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { sprawdzWlasciwosc, czytelnyZakres, czytelnaFunkcja, type KartaWlasciwosci } from "@/lib/instytucje";

export const dynamic = "force-dynamic";

interface Props {
  searchParams: Promise<{ miejsce?: string }>;
}

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { miejsce = "" } = await searchParams;
  const m = miejsce.trim().slice(0, 200);
  return {
    title: m ? `Sąd i prokuratura właściwe dla: ${m}` : "Właściwość sądu i prokuratury",
    description: m
      ? `Który sąd rejonowy, okręgowy i apelacyjny oraz która prokuratura są właściwe dla ${m} — z wydziałami i komornikami rewiru.`
      : "Sprawdź, który sąd i która prokuratura są właściwe dla Twojej miejscowości.",
    robots: { index: false, follow: true },
    alternates: { canonical: "https://e-kancelaria.app/instytucje/wlasciwosc" },
  };
}

const POZIOMY_SADOW = [
  ["rejonowy", "Sąd rejonowy — pierwsza instancja"],
  ["okregowy", "Sąd okręgowy — odwołania i sprawy zastrzeżone"],
  ["apelacyjny", "Sąd apelacyjny"],
] as const;
const POZIOMY_PROK = [
  ["rejonowy", "Prokuratura rejonowa"],
  ["okregowy", "Prokuratura okręgowa"],
  ["regionalny", "Prokuratura regionalna"],
] as const;

function Karta({ x, poziom }: { x: KartaWlasciwosci; poziom: string }) {
  const zakres = czytelnyZakres(x.zakres_spraw?.zakres_spraw);
  const grupy = Object.entries(x.wydzialy_wg_rodzaju_spraw || {});
  return (
    <article className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-5">
      <span className="block text-xs uppercase tracking-wide text-[var(--color-text-muted)]">{x.etykieta}</span>
      <h3 className="font-semibold text-lg mt-0.5">
        <Link href={`/instytucje/jednostka/${x.id}`} className="hover:underline">{x.nazwa}</Link>
      </h3>
      <p className="text-sm text-[var(--color-text-secondary)] mt-1">
        {[x.adres, x.telefon ? `tel. ${x.telefon}` : null, x.email, x.epuap ? `ePUAP: ${x.epuap}` : null].filter(Boolean).join(" · ")}
      </p>
      {x.dopasowane_obszary?.length > 0 && (
        <p className="text-sm mt-2">
          Dopasowanie: {x.dopasowane_obszary.map((o) => `${o.rodzaj_obszaru} ${o.nazwa_obszaru}`).join(", ")}
          {x.dzielnice?.length ? ` · obejmuje dzielnice: ${x.dzielnice.join(", ")}` : ""}
        </p>
      )}
      {zakres && (
        <p className="text-sm mt-2"><strong>Zakres spraw:</strong> {zakres}</p>
      )}
      {x.osoby_funkcyjne?.length > 0 && (
        <p className="text-sm mt-2">
          {x.osoby_funkcyjne.map((o) => `${czytelnaFunkcja(o.funkcja)}: ${[o.imie, o.nazwisko].filter(Boolean).join(" ")}`).join("; ")}
        </p>
      )}
      {grupy.length > 0 ? (
        <details className="mt-3 text-sm">
          <summary className="cursor-pointer font-medium">Właściwość rzeczowa — wydziały według rodzaju spraw ({x.liczba_wydzialow})</summary>
          <div className="overflow-x-auto mt-2">
            <table className="w-full text-left text-sm">
              <thead><tr className="text-[var(--color-text-muted)]"><th className="py-1 pr-3">Rodzaj spraw</th><th className="py-1 pr-3">Wydział</th><th className="py-1 pr-3">Telefon</th><th className="py-1">Adres e-mail</th></tr></thead>
              <tbody>
                {grupy.map(([rodzaj, lista]) => lista.map((w) => (
                  <tr key={w.id} className="border-t border-[var(--color-border)]">
                    <td className="py-1 pr-3">{rodzaj}</td>
                    <td className="py-1 pr-3">{w.numer ? `${w.numer} ` : ""}{w.nazwa}</td>
                    <td className="py-1 pr-3">{w.telefon || "—"}</td>
                    <td className="py-1">{w.email ? <a href={`mailto:${w.email}`} className="hover:underline">{w.email}</a> : "—"}</td>
                  </tr>
                )))}
              </tbody>
            </table>
          </div>
        </details>
      ) : x.rodzaj === "sad" && poziom === "rejonowy" ? (
        <p className="text-xs text-[var(--color-text-muted)] mt-2">
          Wykaz wydziałów niedostępny w źródłach otwartych — właściwość rzeczową wyznacza zakres spraw z rozporządzenia; kontakt przez dane ogólne sądu.
        </p>
      ) : null}
      {x.komornicy && x.komornicy.liczba > 0 && (
        <details className="mt-3 text-sm">
          <summary className="cursor-pointer font-medium">Komornicy sądowi rewiru ({x.komornicy.liczba})</summary>
          <ul className="mt-2 space-y-1">
            {x.komornicy.kancelarie.map((k) => (
              <li key={k.jednostka_id}>
                <Link href={`/instytucje/jednostka/${k.jednostka_id}`} className="hover:underline font-medium">{k.imie_nazwisko}</Link>
                {" — "}kancelaria {k.numer_kancelarii || ""}, {[k.ulica, k.nr_domu].filter(Boolean).join(" ")}, {k.kod_pocztowy} {k.miejscowosc}
                {k.telefon ? `, tel. ${k.telefon}` : ""}{k.status_kancelarii ? ` (${k.status_kancelarii})` : ""}
              </li>
            ))}
            {x.komornicy.ucieto && <li className="italic">… lista skrócona — pełny wykaz na karcie sądu.</li>}
          </ul>
        </details>
      )}
    </article>
  );
}

export default async function StronaWlasciwosci({ searchParams }: Props) {
  const { miejsce = "" } = await searchParams;
  const m = miejsce.trim().slice(0, 200);
  const wynik = m.length >= 2 ? await sprawdzWlasciwosc(m) : null;
  const w = wynik?.dane ?? null;

  return (
    <>
      <Navbar />
      <main id="main-content" className="min-h-dvh bg-[var(--color-bg-page)] px-4 pt-28 pb-20">
        <div className="max-w-4xl mx-auto">
          <Link href="/instytucje" className="inline-flex items-center gap-1.5 text-sm text-[var(--color-text-muted)] hover:text-[var(--color-brand-primary)] transition-colors mb-6">
            <ArrowLeft size={14} aria-hidden="true" /> Repozytorium instytucji
          </Link>
          <h1 className="text-3xl md:text-4xl font-bold font-display leading-tight">
            {m ? <>Właściwość dla: {m}</> : "Właściwość sądu i prokuratury"}
          </h1>
          <p className="text-[var(--color-text-secondary)] mt-1.5">
            Sądy i prokuratury właściwe według rozporządzeń Ministra Sprawiedliwości, komornicy według rewiru.
          </p>

          <form action="/instytucje/wlasciwosc" method="get" className="mt-6 flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              name="miejsce"
              defaultValue={m}
              maxLength={200}
              required
              placeholder="Miejscowość, gmina lub dzielnica"
              className="flex-1 rounded-xl border border-[var(--color-border)] bg-white px-4 py-3 text-base"
              aria-label="Miejscowość, gmina lub dzielnica"
            />
            <button type="submit" className="inline-flex items-center justify-center px-6 py-3 rounded-[var(--radius-button)] bg-[var(--color-brand-primary)] text-white font-semibold text-sm hover:bg-[var(--color-brand-primary-hover)] transition-colors">
              Sprawdź właściwość
            </button>
          </form>

          {m.length > 0 && m.length < 2 && <p className="mt-4 text-sm">Wpisz co najmniej dwa znaki.</p>}
          {wynik?.blad && <p className="mt-6 text-sm text-[var(--color-text-secondary)]">{wynik.blad}</p>}

          {w && !w.znaleziono && (
            <section className="mt-8 rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-5 text-sm">
              <p>{w.uwaga}</p>
              {w.propozycje && w.propozycje.length > 0 && (
                <p className="mt-3">
                  Podobne nazwy obszarów:{" "}
                  {w.propozycje.map((p) => (
                    <Link key={`${p.rodzaj_obszaru}-${p.nazwa_obszaru}`} href={`/instytucje/wlasciwosc?miejsce=${encodeURIComponent(p.nazwa_obszaru)}`} className="inline-block mr-2 mb-1 px-2.5 py-1 rounded-full border border-[var(--color-border)] hover:border-[var(--color-brand-gold)]">
                      {p.nazwa_obszaru} <span className="text-[var(--color-text-muted)]">({p.rodzaj_obszaru})</span>
                    </Link>
                  ))}
                </p>
              )}
            </section>
          )}

          {w && w.znaleziono && (
            <>
              {w.uwagi.map((u) => (
                <p key={u} className="mt-6 rounded-xl border border-[var(--color-brand-gold)]/40 bg-[var(--color-bg-surface)] p-3 text-sm">{u}</p>
              ))}

              <h2 className="font-semibold text-xl mt-10">Sądy powszechne</h2>
              {POZIOMY_SADOW.map(([poziom, etykieta]) => (w.sady[poziom]?.length ? (
                <section key={poziom} className="mt-5">
                  <h3 className="font-medium text-[var(--color-text-secondary)] mb-2">{etykieta}</h3>
                  <div className="grid gap-3">{w.sady[poziom].map((x) => <Karta key={x.id} x={x} poziom={poziom} />)}</div>
                </section>
              ) : null))}

              <h2 className="font-semibold text-xl mt-10">Prokuratury</h2>
              {POZIOMY_PROK.map(([poziom, etykieta]) => (w.prokuratury[poziom]?.length ? (
                <section key={poziom} className="mt-5">
                  <h3 className="font-medium text-[var(--color-text-secondary)] mb-2">{etykieta}</h3>
                  <div className="grid gap-3">{w.prokuratury[poziom].map((x) => <Karta key={x.id} x={x} poziom={poziom} />)}</div>
                </section>
              ) : null))}
              {!w.prokuratury.rejonowy?.length && (
                <p className="mt-4 text-sm text-[var(--color-text-secondary)]">Brak prokuratury rejonowej dopasowanej do tej nazwy obszaru.</p>
              )}

              {w.zrodla?.length > 0 && (
                <p className="mt-10 text-xs text-[var(--color-text-muted)]">
                  Źródła właściwości: {w.zrodla.map((z) => (
                    <a key={z} href={z} rel="nofollow noopener" target="_blank" className="underline mr-2">{z.replace("https://", "")}</a>
                  ))}
                  Dane teleadresowe i wydziały — ze źródeł zapisanych przy każdej jednostce (karta jednostki).
                </p>
              )}
            </>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}
