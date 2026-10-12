import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { pobierzJednostke, czytelnyZakres, czytelnaFunkcja } from "@/lib/instytucje";

export const revalidate = 3600;

interface Props {
  params: Promise<{ id: string }>;
}

function idZ(params: { id: string }): number | null {
  const n = Number(params.id);
  return Number.isInteger(n) && n > 0 && n < 10_000_000 ? n : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const id = idZ(await params);
  if (!id) return { title: "Jednostka nie znaleziona", robots: { index: false, follow: true } };
  const { dane } = await pobierzJednostke(id);
  // Awaria repozytorium daje stronę 200 bez treści — bez noindex Google brał ją za soft 404.
  if (!dane) return { title: "Jednostka nie znaleziona", robots: { index: false, follow: true } };
  const opis = `${dane.nazwa} — dane teleadresowe, wydziały, obszar właściwości. Repozytorium instytucji e-kancelaria.app.`;
  const adres = `https://e-kancelaria.app/instytucje/jednostka/${id}`;
  return {
    // Długie nazwy sądów i urzędów: bez dopisku witryny, by nazwa nie była ucinana w wynikach.
    title: dane.nazwa.length > 41 ? { absolute: dane.nazwa } : dane.nazwa,
    description: opis,
    alternates: { canonical: adres },
    openGraph: { title: dane.nazwa, description: opis, url: adres, siteName: "e-kancelaria.app", locale: "pl_PL", type: "website" },
  };
}

// Rejestry podają adresy bez schematu ("www.x.pl") lub opis zamiast URL — bez tego link staje się względny.
function adresZewnetrzny(url: string | null | undefined): string | null {
  const t = (url || "").trim();
  if (/^https?:\/\//i.test(t)) return t;
  if (/^(www\.)?[a-z0-9-]+(\.[a-z0-9-]+)+(\/\S*)?$/i.test(t)) return `https://${t}`;
  return null;
}

// Rejestr KRK zwraca flagi jako tekst ("0"/"1"), więc "0" nie może znaczyć "tak".
function tak(v: unknown): boolean {
  return v === true || v === 1 || v === "1" || v === "t" || v === "true" || v === "tak";
}

function Wiersz({ dt, dd }: { dt: string; dd: ReactNode }) {
  if (dd === null || dd === undefined || dd === "") return null;
  return (
    <>
      <dt className="text-[var(--color-text-muted)]">{dt}</dt>
      <dd className="break-words">{dd}</dd>
    </>
  );
}

export default async function StronaJednostki({ params }: Props) {
  const id = idZ(await params);
  if (!id) notFound();
  const { dane: j, blad } = await pobierzJednostke(id);
  if (!j && blad === "nie_znaleziono") notFound();

  if (!j) {
    return (
      <>
        <Navbar />
        <main id="main-content" className="min-h-dvh bg-[var(--color-bg-page)] px-4 pt-28 pb-20">
          <div className="max-w-3xl mx-auto">
            <Link href="/instytucje" className="inline-flex items-center gap-1.5 text-sm text-[var(--color-text-muted)] hover:text-[var(--color-brand-primary)] mb-6"><ArrowLeft size={14} aria-hidden="true" /> Repozytorium instytucji</Link>
            <h1 className="text-2xl font-bold">Repozytorium chwilowo niedostępne</h1>
            <p className="mt-3 text-[var(--color-text-secondary)]">
              {blad && /\s/.test(blad) && !/^kod \d+$/.test(blad) ? blad : "Dane tej jednostki nie zostały odczytane. Odśwież stronę za chwilę."}
            </p>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  const zakres = czytelnyZakres(j.zakres_spraw?.zakres_spraw);
  const obsz = j.rewir ?? j.wlasciwosc_miejscowa;
  const komornik = j.komornik as Record<string, string | number | null> | null | undefined;
  const wwwUrl = adresZewnetrzny(j.www);
  const zrodloUrl = adresZewnetrzny(j.zrodlo_url);

  return (
    <>
      <Navbar />
      <main id="main-content" className="min-h-dvh bg-[var(--color-bg-page)] px-4 pt-28 pb-20">
        <div className="max-w-4xl mx-auto">
          <nav aria-label="Ścieżka" className="text-sm text-[var(--color-text-muted)] mb-6 flex flex-wrap gap-x-1">
            <Link href="/instytucje" className="hover:underline">Repozytorium instytucji</Link>
            {[...j.lancuch_nadrzednych].reverse().map((n) => (
              <span key={n.id}> · <Link href={`/instytucje/jednostka/${n.id}`} className="hover:underline">{n.nazwa}</Link></span>
            ))}
          </nav>
          <span className="text-xs uppercase tracking-wide text-[var(--color-brand-gold)]">{j.etykieta}{j.wojewodztwo ? ` · województwo ${j.wojewodztwo}` : ""}</span>
          <h1 className="text-3xl md:text-4xl font-bold font-display leading-tight mt-1 mb-6">{j.nazwa}</h1>

          <div className="grid gap-6 md:grid-cols-[1fr_2fr]">
            <aside className="space-y-4">
              <section className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-5 text-sm">
                <h2 className="font-semibold mb-3">Dane teleadresowe</h2>
                <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5">
                  <Wiersz dt="Adres" dd={j.adres || "—"} />
                  <Wiersz dt="Telefon" dd={j.telefon} />
                  <Wiersz dt="Faks" dd={j.faks} />
                  <Wiersz dt="E-mail" dd={j.email ? <a href={`mailto:${j.email}`} className="hover:underline">{j.email}</a> : null} />
                  <Wiersz dt="Strona" dd={j.www ? (wwwUrl ? <a href={wwwUrl} rel="nofollow noopener" target="_blank" className="hover:underline">{j.www}</a> : j.www) : null} />
                  <Wiersz dt="ePUAP" dd={j.epuap} />
                  <Wiersz dt="NIP" dd={j.nip} />
                  <Wiersz dt="REGON" dd={j.regon} />
                  <Wiersz dt="Jednostka nadrzędna" dd={j.jednostka_nadrzedna ? <Link href={`/instytucje/jednostka/${j.jednostka_nadrzedna.id}`} className="hover:underline">{j.jednostka_nadrzedna.nazwa}</Link> : null} />
                  <Wiersz dt="Sąd rejonowy (rewir)" dd={j.sad_rejonowy ? <Link href={`/instytucje/jednostka/${j.sad_rejonowy.id}`} className="hover:underline">{j.sad_rejonowy.nazwa}</Link> : null} />
                </dl>
              </section>
              <section className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-5 text-sm">
                <h2 className="font-semibold mb-3">Źródło danych</h2>
                <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5">
                  <Wiersz dt="Źródło" dd={zrodloUrl ? <a href={zrodloUrl} rel="nofollow noopener" target="_blank" className="hover:underline break-all">{zrodloUrl.replace("https://", "").slice(0, 70)}</a> : j.zrodlo_url || "—"} />
                  <Wiersz dt="Pobrano" dd={(j.pobrano || "—").replace("T", " ").replace("Z", " UTC")} />
                </dl>
              </section>
              {komornik && (
                <section className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-5 text-sm">
                  <h2 className="font-semibold mb-3">Kancelaria komornicza</h2>
                  <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5">
                    <Wiersz dt="Komornik" dd={komornik.imie_nazwisko || "—"} />
                    <Wiersz dt="Zastępca komornika" dd={tak(komornik.czy_zastepca) ? `tak${komornik.zastepowany_komornik ? ` (za: ${komornik.zastepowany_komornik})` : ""}` : null} />
                    <Wiersz dt="Numer kancelarii" dd={komornik.numer_kancelarii || "—"} />
                    <Wiersz dt="Sąd okręgowy" dd={komornik.sad_okregowy} />
                    <Wiersz dt="Izba komornicza" dd={komornik.izba_komornicza} />
                    <Wiersz dt="Rachunek bankowy" dd={komornik.rachunek_bankowy} />
                    <Wiersz dt="Status" dd={komornik.status_kancelarii} />
                    <Wiersz dt="Sprawy z wyboru wierzyciela" dd={komornik.wybor_wierzyciela === null || komornik.wybor_wierzyciela === undefined || komornik.wybor_wierzyciela === "" ? "brak danych w rejestrze (wzmiankę publikuje prezes sądu rejonowego — art. 8 ust. 9 ustawy o komornikach sądowych)" : tak(komornik.wybor_wierzyciela) ? "przyjmuje" : "nie przyjmuje"} />
                  </dl>
                </section>
              )}
            </aside>

            <div className="space-y-8">
              {zakres && (
                <section>
                  <h2 className="font-semibold text-lg mb-2">Zakres rozpoznawanych spraw</h2>
                  <p className="text-sm">{zakres}</p>
                  {j.zakres_spraw?.rodzaje_spraw?.length ? (
                    <p className="mt-2 flex flex-wrap gap-1.5">
                      {j.zakres_spraw.rodzaje_spraw.map((r) => <span key={r} className="px-2 py-0.5 rounded-full border border-[var(--color-border)] text-xs">{r}</span>)}
                    </p>
                  ) : null}
                </section>
              )}

              {j.wydzialy.length > 0 ? (
                <section>
                  <h2 className="font-semibold text-lg mb-2">Wydziały i komórki organizacyjne ({j.wydzialy.length})</h2>
                  <div className="overflow-x-auto rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg-surface)]">
                    <table className="w-full text-left text-sm">
                      <thead><tr className="text-[var(--color-text-muted)]"><th className="p-3">Nr</th><th className="p-3">Nazwa</th><th className="p-3">Rodzaj spraw</th><th className="p-3">Telefon</th><th className="p-3">E-mail</th></tr></thead>
                      <tbody>
                        {j.wydzialy.map((w) => (
                          <tr key={w.id} className="border-t border-[var(--color-border)]">
                            <td className="p-3 font-mono text-xs">{w.numer || ""}</td>
                            <td className="p-3">{w.nazwa}{w.przewodniczacy ? <span className="block text-xs text-[var(--color-text-muted)]">Przewodniczący: {w.przewodniczacy}</span> : null}</td>
                            <td className="p-3">{w.rodzaj_spraw_nazwa || "—"}</td>
                            <td className="p-3">{w.telefon || "—"}</td>
                            <td className="p-3">{w.email ? <a href={`mailto:${w.email}`} className="hover:underline">{w.email}</a> : "—"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <p className="mt-2 text-xs text-[var(--color-text-muted)]">Puste pole oznacza, że dane wydziału nie były dostępne w źródle; obowiązuje wtedy kontakt ogólny jednostki.</p>
                </section>
              ) : j.rodzaj === "sad" ? (
                <section>
                  <h2 className="font-semibold text-lg mb-2">Wydziały</h2>
                  <p className="text-sm text-[var(--color-text-secondary)]">Wykazu wydziałów tego sądu nie ma w repozytorium — wydziały zbieramy z serwisów sądów powszechnych. Obowiązuje kontakt ogólny jednostki i jej własny serwis.</p>
                </section>
              ) : null}

              {j.osoby_funkcyjne.length > 0 && (
                <section>
                  <h2 className="font-semibold text-lg mb-2">Osoby funkcyjne</h2>
                  <ul className="text-sm space-y-1">
                    {j.osoby_funkcyjne.map((o, i) => (
                      <li key={i}><strong>{czytelnaFunkcja(o.funkcja)}</strong>: {[o.imie, o.nazwisko].filter(Boolean).join(" ")}{adresZewnetrzny(o.zrodlo_url) ? <> — <a href={adresZewnetrzny(o.zrodlo_url)!} rel="nofollow noopener" target="_blank" className="underline text-xs">źródło</a></> : null}</li>
                    ))}
                  </ul>
                </section>
              )}

              {j.podlegle.length > 0 && (
                <section>
                  <h2 className="font-semibold text-lg mb-2">Jednostki podległe ({j.podlegle.length})</h2>
                  <ul className="text-sm space-y-1">
                    {j.podlegle.map((p) => <li key={p.id}><Link href={`/instytucje/jednostka/${p.id}`} className="hover:underline">{p.nazwa}</Link>{p.miejscowosc ? ` — ${p.miejscowosc}` : ""}</li>)}
                  </ul>
                </section>
              )}

              {obsz && obsz.liczba > 0 && (
                <section>
                  <h2 className="font-semibold text-lg mb-2">{j.rewir ? "Rewir (obszar właściwości sądu rejonowego)" : "Obszar właściwości miejscowej"} — {obsz.liczba} pozycji</h2>
                  <p className="flex flex-wrap gap-1.5">
                    {obsz.obszary.map((o, i) => <span key={i} title={o.rodzaj_obszaru} className="px-2 py-0.5 rounded-full border border-[var(--color-border)] text-xs">{o.nazwa_obszaru}</span>)}
                    {obsz.ucieto && <em className="text-xs">… (lista skrócona)</em>}
                  </p>
                  {j.rewir && <p className="mt-2 text-xs text-[var(--color-text-muted)]">Podstawa: art. 8 ust. 2 ustawy o komornikach sądowych — rewirem jest obszar właściwości sądu rejonowego, przy którym działa komornik.</p>}
                </section>
              )}

              {j.komornicy && j.komornicy.liczba > 0 && (
                <section>
                  <h2 className="font-semibold text-lg mb-2">Komornicy sądowi przy tym sądzie ({j.komornicy.liczba})</h2>
                  <ul className="text-sm space-y-1.5">
                    {j.komornicy.kancelarie.map((k) => (
                      <li key={k.jednostka_id}>
                        <Link href={`/instytucje/jednostka/${k.jednostka_id}`} className="font-medium hover:underline">{k.imie_nazwisko}</Link>
                        {" — "}kancelaria {k.numer_kancelarii || ""}, {[k.ulica, k.nr_domu].filter(Boolean).join(" ")}, {k.kod_pocztowy} {k.miejscowosc}
                        {k.telefon ? `, tel. ${k.telefon}` : ""}{k.email ? `, ${k.email}` : ""}{k.status_kancelarii ? ` (${k.status_kancelarii})` : ""}
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
