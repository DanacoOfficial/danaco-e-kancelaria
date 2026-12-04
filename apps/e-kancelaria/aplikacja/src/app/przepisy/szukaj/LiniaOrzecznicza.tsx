// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
"use client";

// Sekcja „Linia orzecznicza" (SPEC wyszukiwarki § 11.2, 05.09.2026).
// Diagram rysowany własnym SVG — bez bibliotek zewnętrznych. Wszystkie liczby,
// sygnatury i tezy pochodzą wyłącznie z trasy API /linia_orzecznicza; ten plik
// niczego nie dolicza i niczego nie skraca. Porządek członków nurtu ustala
// `dopasowanie_procent` z bazy, nigdy ranga sądu ani świeżość (§ 11.3).
// Nazwanie stanowiska dominującego i rozbieżności należy do modelu (§ 11.4).

import { useEffect, useState } from "react";
import { GitBranch, Loader2 } from "lucide-react";
import type { LiniaOrzecznicza as Linia, NurtLinii, Powolania } from "@/lib/przepisy";

function rok(data: string | null | undefined): number | null {
  const t = String(data || "").slice(0, 4);
  return /^\d{4}$/.test(t) ? Number(t) : null;
}

/** Pasek procentowy. `null` = baza nie podała procentu — mówimy to wprost. */
export function Pasek({ procent }: { procent: number | null }) {
  if (procent === null || procent === undefined) {
    return <span className="text-xs text-[var(--color-text-muted)]">brak danych</span>;
  }
  return (
    <span className="inline-flex items-center gap-2 min-w-[8rem]">
      <span className="h-2 flex-1 rounded bg-[var(--color-border-subtle)] overflow-hidden" aria-hidden="true">
        <span className="block h-full bg-[var(--color-brand-primary)]" style={{ width: `${procent}%` }} />
      </span>
      <span className="text-xs tabular-nums text-[var(--color-text-secondary)]">{procent}%</span>
    </span>
  );
}

type Punkt = { id: number; sygnatura: string | null; sad: string | null; data: string | null; procent: number | null; x: number; y: number; r: number; krycie: number };
type Pas = { i: number; y: number; nurt: NurtLinii; x: number | null; r: number };

function geometria(nurty: NurtLinii[]) {
  const lata: number[] = [];
  for (const n of nurty) {
    const rf = rok(n.filar?.data_wyroku);
    if (rf) lata.push(rf);
    for (const c of n.czlonkowie || []) {
      const rc = rok(c.data_wyroku);
      if (rc) lata.push(rc);
    }
  }
  if (!lata.length) return null;
  const rokMin = Math.min(...lata);
  const rokMax = Math.max(...lata) === rokMin ? rokMin + 1 : Math.max(...lata);

  const lewy = 118, prawyMargines = 34, szerokosc = 940, pas = 84, gora = 46;
  const wysokosc = gora + pas * nurty.length + 30;
  const szerOsi = szerokosc - lewy - prawyMargines;
  const x = (r: number) => lewy + (szerOsi * (r - rokMin)) / (rokMax - rokMin);
  const maksPowolan = Math.max(1, ...nurty.map((n) => Number(n.filar?.powolan || 0)));
  // Pierwiastek, żeby 1 142 powołania nie zasłoniły 330.
  const promien = (p: number | null) => 6 + 13 * Math.sqrt(Math.max(0, Number(p || 0)) / maksPowolan);

  const pasy: Array<Pas & { czlonkowie: Punkt[] }> = [];
  const lataCzlonkow = new Map<number, Set<number>>();
  nurty.forEach((n, i) => {
    const y = gora + pas * i + pas / 2;
    const czlonkowie: Punkt[] = [];
    for (const c of n.czlonkowie || []) {
      const rc = rok(c.data_wyroku);
      if (!rc) continue;
      const maProc = typeof c.dopasowanie_procent === "number";
      const proc = maProc ? (c.dopasowanie_procent as number) : null;
      czlonkowie.push({
        id: c.id, sygnatura: c.sygnatura, sad: c.sad, data: c.data_wyroku,
        procent: proc,
        x: Number(x(rc).toFixed(1)),
        y: Number((y - (proc !== null ? 18 * (proc / 100) : 9)).toFixed(1)),
        r: proc !== null ? 5.5 : 4.5,
        krycie: proc !== null ? Number((0.3 + 0.7 * (proc / 100)).toFixed(2)) : 0.45,
      });
      if (!lataCzlonkow.has(rc)) lataCzlonkow.set(rc, new Set());
      lataCzlonkow.get(rc)!.add(i);
    }
    const rf = rok(n.filar?.data_wyroku);
    pasy.push({
      i, y, nurt: n,
      x: rf ? Number(x(rf).toFixed(1)) : null,
      r: Number(promien(n.filar?.powolan ?? null).toFixed(1)),
      czlonkowie,
    });
  });

  // Rozbieżność: rok, w którym obok siebie stoją orzeczenia z RÓŻNYCH nurtów.
  // Wykres to zaznacza, a nie uśrednia; nazwanie należy do modelu.
  const zbiegi = [...lataCzlonkow.entries()]
    .filter(([, s]) => s.size > 1)
    .sort((a, b) => a[0] - b[0])
    .map(([r, s]) => ({ rok: r, x: Number(x(r).toFixed(1)), nurtow: s.size }));

  const krok = Math.max(1, Math.round((rokMax - rokMin) / 8) || 1);
  const znaczniki: Array<{ rok: number; x: number }> = [];
  for (let r = rokMin; r <= rokMax; r += krok) znaczniki.push({ rok: r, x: Number(x(r).toFixed(1)) });
  if (znaczniki[znaczniki.length - 1]?.rok !== rokMax) znaczniki.push({ rok: rokMax, x: Number(x(rokMax).toFixed(1)) });

  return { szerokosc, wysokosc, gora, lewy, prawy: szerokosc - prawyMargines, rokMin, rokMax, znaczniki, pasy, zbiegi };
}

function Diagram({ nurty, onOtworz }: { nurty: NurtLinii[]; onOtworz?: (sygnatura: string) => void }) {
  const d = geometria(nurty);
  if (!d) {
    return (
      <p className="text-sm text-[var(--color-text-secondary)]">
        Zwrócone orzeczenia nie mają dat wydania — osi czasu nie da się narysować. Pełne dane są w wykazie poniżej.
      </p>
    );
  }
  return (
    <>
      <div className="overflow-x-auto rounded-[var(--radius-card)] border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-2">
        <svg
          viewBox={`0 0 ${d.szerokosc} ${d.wysokosc}`}
          className="block h-auto w-full min-w-[640px]"
          role="img"
          aria-labelledby="linia-svg-tytul"
          aria-describedby="linia-wykaz"
        >
          <title id="linia-svg-tytul">
            Oś czasu linii orzeczniczej: {d.pasy.length} filarów i orzeczenia, które je powołały, od {d.rokMin} do {d.rokMax}.
            Pełny odpowiednik tekstowy jest w wykazie pod diagramem.
          </title>

          {d.zbiegi.map((z) => (
            <line key={`z${z.rok}`} x1={z.x} y1={d.gora} x2={z.x} y2={d.wysokosc - 20}
                  stroke="var(--color-warning, #c8791f)" strokeWidth={1} strokeDasharray="3 3">
              <title>{z.rok}: orzeczenia z {z.nurtow} różnych nurtów — miejsce możliwej rozbieżności.</title>
            </line>
          ))}

          <line x1={d.lewy} y1={d.gora - 16} x2={d.prawy} y2={d.gora - 16} stroke="var(--color-border-subtle)" />
          {d.znaczniki.map((z) => (
            <g key={`r${z.rok}`}>
              <line x1={z.x} y1={d.gora - 20} x2={z.x} y2={d.gora - 12} stroke="var(--color-border-subtle)" />
              <text x={z.x} y={d.gora - 24} textAnchor="middle" fontSize={12} fill="var(--color-text-muted)">{z.rok}</text>
            </g>
          ))}

          {d.pasy.map((p) => (
            <g key={`p${p.i}`}>
              <line x1={d.lewy} y1={p.y} x2={d.prawy} y2={p.y} stroke="var(--color-border-subtle)" />
              <text x={8} y={p.y + 4} fontSize={12} fill="var(--color-text-secondary)">
                {p.nurt.filar?.sygnatura || "bez sygnatury"}
              </text>
              {p.x !== null && p.czlonkowie.map((c) => (
                <line key={`l${c.id}`} x1={p.x as number} y1={p.y} x2={c.x} y2={c.y}
                      stroke="var(--color-border-subtle)" strokeWidth={1} />
              ))}
              {p.czlonkowie.map((c) => (
                <g key={`c${c.id}`} role="link" tabIndex={0} style={{ cursor: "pointer" }}
                   onClick={() => c.sygnatura && onOtworz?.(c.sygnatura)}
                   onKeyDown={(e) => { if ((e.key === "Enter" || e.key === " ") && c.sygnatura) { e.preventDefault(); onOtworz?.(c.sygnatura); } }}
                   aria-label={`${c.sygnatura || "orzeczenie"}${c.data ? `, ${c.data}` : ""}${c.sad ? `, ${c.sad}` : ""}, dopasowanie do frazy ${c.procent === null ? "nieustalone" : `${c.procent} procent`}, powołuje filar ${p.nurt.filar?.sygnatura || "bez sygnatury"}`}>
                  <circle cx={c.x} cy={c.y} r={c.r}
                          fill={c.procent === null ? "var(--color-text-muted)" : "var(--color-brand-primary)"}
                          fillOpacity={c.krycie} />
                  <title>{c.sygnatura} — {c.data || "brak daty"}{c.procent === null ? ", dopasowanie: brak danych" : `, dopasowanie ${c.procent}%`}</title>
                </g>
              ))}
              {p.x !== null && (
                <g role="link" tabIndex={0} style={{ cursor: "pointer" }}
                   onClick={() => p.nurt.filar?.sygnatura && onOtworz?.(p.nurt.filar.sygnatura)}
                   onKeyDown={(e) => { if ((e.key === "Enter" || e.key === " ") && p.nurt.filar?.sygnatura) { e.preventDefault(); onOtworz?.(p.nurt.filar.sygnatura); } }}
                   aria-label={`Filar ${p.nurt.filar?.sygnatura || "bez sygnatury"}${p.nurt.filar?.data_wyroku ? `, ${p.nurt.filar.data_wyroku}` : ""}${p.nurt.filar?.sad ? `, ${p.nurt.filar.sad}` : ""}, powołań: ${p.nurt.filar?.powolan ?? "brak danych"}`}>
                  <circle cx={p.x as number} cy={p.y} r={p.r} fill="var(--color-brand-primary)" />
                  <title>Filar {p.nurt.filar?.sygnatura} — {p.nurt.filar?.data_wyroku || "brak daty"}, powołań: {p.nurt.filar?.powolan ?? "brak danych"}</title>
                </g>
              )}
            </g>
          ))}
        </svg>
      </div>
      <p className="mt-2 text-xs leading-relaxed text-[var(--color-text-muted)]">
        Oś pozioma to czas. Pełny punkt to filar — jego wielkość odpowiada liczbie powołań. Jaśniejsze punkty to orzeczenia,
        które ten filar powołały; ich nasycenie i wysokość nad linią nurtu to procent dopasowania do wpisanej frazy.
        Linia przerywana wskazuje rok, w którym obok siebie stoją orzeczenia z różnych nurtów — miejsce możliwej rozbieżności.
        Kliknięcie punktu otwiera orzeczenie. Diagram powtarza dane z wykazu poniżej i niczego do nich nie dokłada.
      </p>
    </>
  );
}

export default function LiniaOrzeczniczaSekcja(
  { fraza, kolejnosc, onOtworz }:
  { fraza: string; kolejnosc?: number; onOtworz?: (sygnatura: string) => void },
) {
  const q = (fraza || "").trim();
  const aktywne = q.length >= 3;
  // Wynik zapamiętany z frazą, dla której przyszedł — stan ładowania wynika z porównania.
  const [wynik, setWynik] = useState<{ q: string; dane: Linia | null; blad: string } | null>(null);

  useEffect(() => {
    if (!aktywne) return;
    let porzucone = false;
    fetch("/api/przepisy/linia", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ zapytanie: q }),
    })
      .then((r) => r.json())
      .then((d: { ok?: boolean; wynik?: Linia; error?: string }) => {
        if (porzucone) return;
        if (!d.ok || !d.wynik) setWynik({ q, dane: null, blad: d.error || "Linii orzeczniczej nie udało się policzyć." });
        else setWynik({ q, dane: d.wynik, blad: "" });
      })
      .catch(() => { if (!porzucone) setWynik({ q, dane: null, blad: "Brak połączenia z bazą." }); });
    return () => { porzucone = true; };
  }, [q, aktywne]);

  const biezacy = aktywne && wynik?.q === q ? wynik : null;
  const ladowanie = aktywne && !biezacy;
  const dane = biezacy?.dane ?? null;
  const blad = biezacy?.blad ?? "";

  const nurty = dane?.nurty || [];

  return (
    <section style={kolejnosc !== undefined ? { order: kolejnosc } : undefined} aria-labelledby="linia-naglowek">
      <h2 id="linia-naglowek" className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-[var(--color-text-muted)] mb-3">
        <GitBranch size={15} aria-hidden="true" /> Linia orzecznicza ({nurty.length})
      </h2>

      {ladowanie && (
        <p className="flex items-center gap-2 text-sm text-[var(--color-text-muted)]">
          <Loader2 size={15} className="animate-spin" /> Liczę graf powołań dla tej frazy…
        </p>
      )}

      {!ladowanie && blad && (
        <p className="text-sm text-[var(--color-text-secondary)] rounded-[var(--radius-card)] border border-dashed border-[var(--color-border-subtle)] px-4 py-3">
          {blad}
        </p>
      )}

      {!ladowanie && !blad && nurty.length === 0 && (
        <p className="text-sm text-[var(--color-text-secondary)] rounded-[var(--radius-card)] border border-dashed border-[var(--color-border-subtle)] px-4 py-3">
          Brak trafień — dla tej frazy baza nie wskazała orzeczeń powoływanych na tyle często, by wyznaczyły filary linii orzeczniczej.
        </p>
      )}

      {!ladowanie && !blad && nurty.length > 0 && (
        <>
          <Diagram nurty={nurty} onOtworz={onOtworz} />
          <ol id="linia-wykaz" className="mt-4 grid gap-3">
            {nurty.map((n) => (
              <li key={n.filar?.id} className="rounded-[var(--radius-card)] border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-4">
                <h3 className="font-semibold">
                  <button type="button" className="hover:underline text-left"
                          onClick={() => n.filar?.sygnatura && onOtworz?.(n.filar.sygnatura)}>
                    {n.filar?.sygnatura || "Orzeczenie bez sygnatury"}
                  </button>
                </h3>
                <p className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[var(--color-text-muted)]">
                  <span>{n.filar?.sad || "brak danych"}</span>
                  <span>{n.filar?.data_wyroku || "brak danych"}</span>
                  <span>{n.filar?.rodzaj || "rodzaj: brak danych"}</span>
                  <span>powołań: {n.filar?.powolan ?? "brak danych"}</span>
                  <span>okres nurtu: {n.okres?.od ? `${n.okres.od}–${n.okres.do}` : "brak danych"}</span>
                </p>
                {n.filar?.teza ? (
                  <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-[var(--color-text-primary)]">{n.filar.teza}</p>
                ) : (
                  <p className="mt-2 text-sm text-[var(--color-text-muted)]">Tezy tego orzeczenia nie ma w bazie — brak danych.</p>
                )}
                <p className="mt-2 text-xs text-[var(--color-text-muted)]">
                  Powołań w bazie: {n.powolan_wszystkich ?? "brak danych"}; pokazano {(n.czlonkowie || []).length}.
                </p>
                <ul className="mt-2 divide-y divide-[var(--color-border-subtle)]">
                  {(n.czlonkowie || []).map((c) => (
                    <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 py-1.5">
                      <span className="text-sm">
                        <button type="button" className="hover:underline text-left"
                                onClick={() => c.sygnatura && onOtworz?.(c.sygnatura)}>{c.sygnatura || "bez sygnatury"}</button>
                        <span className="ml-2 text-xs text-[var(--color-text-muted)]">{c.data_wyroku || "brak danych"}</span>
                      </span>
                      <Pasek procent={c.dopasowanie_procent} />
                    </li>
                  ))}
                  {(n.czlonkowie || []).length === 0 && (
                    <li className="py-1.5 text-sm text-[var(--color-text-muted)]">Nie zwrócono żadnego orzeczenia powołującego ten filar.</li>
                  )}
                </ul>
              </li>
            ))}
          </ol>
          <p className="mt-2 text-xs leading-relaxed text-[var(--color-text-muted)]">
            {dane?.skala_frazy
              ? `Procent jest liczony w skali tej frazy: 100% to najlepsze dopasowanie, jakie fraza osiąga w bazie (wartość surowa ${dane.skala_frazy.gora}); dolna granica zbioru to ${dane.skala_frazy.dol}. Wartości surowych nie da się porównywać między frazami — dlatego na pasku jest procent.`
              : "Dla tego wywołania baza nie podała skali frazy — paski procentowe nie mają podstawy, a kolejność jest chronologiczna."}
          </p>
        </>
      )}
    </section>
  );
}

/** „Gdzie to orzeczenie było powoływane" — karta pojedynczego orzeczenia. */
export function Powolania(
  { id, sygnatura, fraza, onOtworz }:
  { id?: number; sygnatura?: string; fraza?: string; onOtworz?: (sygnatura: string) => void },
) {
  const aktywne = Boolean(id || sygnatura);
  const klucz = JSON.stringify([id ?? null, sygnatura ?? "", fraza || ""]);
  const [wynik, setWynik] = useState<{ klucz: string; dane: Powolania | null; blad: string } | null>(null);

  useEffect(() => {
    if (!aktywne) return;
    let porzucone = false;
    fetch("/api/przepisy/linia", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tryb: "powolania", id, sygnatura, zapytanie: fraza || "" }),
    })
      .then((r) => r.json())
      .then((d: { ok?: boolean; wynik?: Powolania; error?: string }) => {
        if (porzucone) return;
        if (!d.ok || !d.wynik) setWynik({ klucz, dane: null, blad: d.error || "Wykazu powołań nie udało się pobrać." });
        else setWynik({ klucz, dane: d.wynik, blad: "" });
      })
      .catch(() => { if (!porzucone) setWynik({ klucz, dane: null, blad: "Brak połączenia z bazą." }); });
    return () => { porzucone = true; };
  }, [aktywne, klucz, id, sygnatura, fraza]);

  const biezacy = aktywne && wynik?.klucz === klucz ? wynik : null;
  const ladowanie = aktywne && !biezacy;
  const dane = biezacy?.dane ?? null;
  const blad = biezacy?.blad ?? "";

  // Wyrok sadu rejonowego czy okregowego zwykle nie jest przez nikogo powolywany
  // i zero jest tu prawda o rekordzie, nie awaria grafu (5,69 mln krawedzi w bazie).
  // Nagłowek nad pustym wykazem nic nie wnosi, wiec przy zerze bloku nie ma wcale.
  const pusty = !ladowanie && !blad && (!dane || !dane.znaleziono || !(dane.liczba_wszystkich ?? 0));
  if (pusty) return null;

  return (
    <div className="mt-4 border-t border-[var(--color-border-subtle)] pt-3">
      <h4 className="text-sm font-semibold">Gdzie to orzeczenie było powoływane</h4>
      {ladowanie && (
        <p className="mt-1 flex items-center gap-2 text-xs text-[var(--color-text-muted)]">
          <Loader2 size={13} className="animate-spin" /> Pobieram wykaz powołań…
        </p>
      )}
      {!ladowanie && blad && <p className="mt-1 text-xs text-[var(--color-text-muted)]">{blad}</p>}
      {!ladowanie && !blad && dane && !dane.znaleziono && (
        <p className="mt-1 text-xs text-[var(--color-text-muted)]">Baza nie odnotowała powołań tego orzeczenia.</p>
      )}
      {!ladowanie && !blad && dane?.znaleziono && (
        <>
          <p className="mt-1 flex flex-wrap gap-x-4 text-xs text-[var(--color-text-muted)]">
            <span>powołań w bazie: {dane.liczba_wszystkich ?? "brak danych"}</span>
            <span>pokazano: {dane.pokazano}</span>
            <span>uszeregowane: {dane.uszeregowane || "brak danych"}</span>
          </p>
          {!dane.zapytanie && (
            <p className="mt-1 text-xs text-[var(--color-text-muted)]">
              To wejście nie niosło frazy wyszukiwania, więc procentu dopasowania nie ma z czego policzyć — lista jest ułożona chronologicznie.
            </p>
          )}
          <ul className="mt-2 divide-y divide-[var(--color-border-subtle)]">
            {(dane.pozycje || []).map((p) => (
              <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 py-1.5">
                <span className="text-sm">
                  <button type="button" className="hover:underline text-left"
                          onClick={() => p.sygnatura && onOtworz?.(p.sygnatura)}>{p.sygnatura || "bez sygnatury"}</button>
                  <span className="ml-2 text-xs text-[var(--color-text-muted)]">{p.sad || "brak danych"}, {p.data_wyroku || "brak danych"}</span>
                </span>
                <Pasek procent={p.dopasowanie_procent} />
              </li>
            ))}
            {(dane.pozycje || []).length === 0 && (
              <li className="py-1.5 text-xs text-[var(--color-text-muted)]">Baza nie zwróciła żadnej pozycji.</li>
            )}
          </ul>
        </>
      )}
    </div>
  );
}
