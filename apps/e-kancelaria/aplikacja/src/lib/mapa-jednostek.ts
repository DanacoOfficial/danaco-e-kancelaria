// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { komornicySadu, przegladajJednostki, slownikiRepozytorium, stanRepozytorium, type JednostkaSkrot } from "@/lib/instytucje";

// Segmenty map ze stronami /instytucje/jednostka/<id>: segment 7 = jednostki 0–4999, 8 = 5000–9999 itd. (27.10.2026: 3 306).
export const PIERWSZY_SEGMENT_JEDNOSTEK = 7;
export const LIMIT_SEGMENTU = 5000;
export const SEGMENTY_JEDNOSTEK = [PIERWSZY_SEGMENT_JEDNOSTEK];

// API stronicuje płytko (limit ≤ 100, offset ≤ 200 → 300 na filtr; głębszy offset zawija): komplet przez
// rodzaj × województwo (× szczebel), komornicy rewirami sądów rejonowych; równoległość mała, bo sufit API to 32 żądania.
const STRONA = 100;
export const MAKS_WYKAZU = 300;
const ROWNOLEGLOSC = 4;

const WOJEWODZTWA_ZAPASOWE = [
  "dolnoslaskie", "kujawsko-pomorskie", "lodzkie", "lubelskie", "lubuskie", "malopolskie", "mazowieckie", "opolskie",
  "podkarpackie", "podlaskie", "pomorskie", "slaskie", "swietokrzyskie", "warminsko-mazurskie", "wielkopolskie",
  "zachodniopomorskie",
];

export type WpisJednostki = { id: number };
type Filtr = { rodzaj?: string; wojewodztwo?: string; szczebel?: string };

function idZ(wartosc: unknown): number | null {
  const id = Number(wartosc);
  return Number.isInteger(id) && id > 0 ? id : null;
}

/** Strony 0/100/200 jednego filtru; stop bez nowych id; `razem` = Infinity po awarii pierwszej strony (schodzimy niżej). */
async function wykaz(filtr: Filtr): Promise<{ wpisy: JednostkaSkrot[]; razem: number }> {
  const widziane = new Set<number>();
  const wpisy: JednostkaSkrot[] = [];
  let razem = Number.POSITIVE_INFINITY;
  for (let offset = 0; offset < MAKS_WYKAZU; offset += STRONA) {
    const { dane } = await przegladajJednostki({ ...filtr, limit: STRONA, offset });
    if (!dane) break;
    razem = dane.razem;
    let nowe = 0;
    for (const j of dane.wyniki) {
      const id = idZ(j.id);
      if (id === null || widziane.has(id)) continue;
      widziane.add(id);
      wpisy.push({ ...j, id });
      nowe++;
    }
    if (nowe === 0 || dane.wyniki.length < STRONA || offset + STRONA >= razem) break;
  }
  return { wpisy, razem };
}

async function rownolegle<T, R>(lista: T[], ile: number, praca: (x: T) => Promise<R>): Promise<R[]> {
  const wyniki: R[] = new Array(lista.length);
  let i = 0;
  await Promise.all(Array.from({ length: Math.min(ile, lista.length) }, async () => {
    for (;;) {
      const k = i++;
      if (k >= lista.length) return;
      wyniki[k] = await praca(lista[k]);
    }
  }));
  return wyniki;
}

/** Jednostki rodzaju: cały rodzaj, gdy mieści się w wykazie; inaczej województwami, a za duże województwo szczeblami. */
async function jednostkiRodzaju(rodzaj: string, wojewodztwa: string[], szczeble: string[]): Promise<JednostkaSkrot[]> {
  const calosc = await wykaz({ rodzaj });
  if (calosc.razem <= MAKS_WYKAZU) return calosc.wpisy;
  const czesci = await rownolegle(wojewodztwa, ROWNOLEGLOSC, async (wojewodztwo) => {
    const w = await wykaz({ rodzaj, wojewodztwo });
    if (w.razem <= MAKS_WYKAZU || szczeble.length === 0) return w.wpisy;
    const poSzczeblach = await rownolegle(szczeble, ROWNOLEGLOSC, (szczebel) => wykaz({ rodzaj, wojewodztwo, szczebel }));
    return [...w.wpisy, ...poSzczeblach.flatMap((x) => x.wpisy)];
  });
  return [...calosc.wpisy, ...czesci.flat()];
}

/** Identyfikatory jednostek z repozytorium, z którego renderuje się strona jednostki; bez powtórzeń, przy awarii to, co się udało zebrać. */
export async function idJednostek(): Promise<WpisJednostki[]> {
  const { dane: slowniki } = await slownikiRepozytorium();
  const wojewodztwa = slowniki?.wojewodztwa.map((w) => w.wojewodztwo).filter(Boolean) ?? [];
  const lista = wojewodztwa.length > 0 ? wojewodztwa : WOJEWODZTWA_ZAPASOWE;
  const szczebleRodzaju = (rodzaj: string) =>
    [...new Set((slowniki?.szczeble ?? []).filter((s) => s.rodzaj === rodzaj && s.szczebel).map((s) => s.szczebel))];

  const zbior = new Set<number>();
  const dodaj = (id: unknown) => { const n = idZ(id); if (n !== null) zbior.add(n); };

  const [sady, prokuratury, komornicyWykaz] = await Promise.all([
    jednostkiRodzaju("sad", lista, szczebleRodzaju("sad")),
    jednostkiRodzaju("prokuratura", lista, szczebleRodzaju("prokuratura")),
    jednostkiRodzaju("kancelaria_komornicza", lista, []),
  ]);
  for (const j of [...sady, ...prokuratury, ...komornicyWykaz]) dodaj(j.id);

  // Komornicy rewirami sądów rejonowych — pełne pokrycie niezależnie od liczności województwa.
  const sadyRejonowe = sady.filter((s) => s.szczebel === "rejonowy");
  const rewiry = await rownolegle(sadyRejonowe, ROWNOLEGLOSC, (s) => komornicySadu(s.id));
  for (const { dane } of rewiry) for (const k of dane?.kancelarie ?? []) dodaj(k.jednostka_id);

  return [...zbior].sort((a, b) => a - b).map((id) => ({ id }));
}

/** Koniec ostatniego udanego biegu aktualizacji repozytorium (data zmiany danych jednostek) albo null. */
export async function dataDanychJednostek(): Promise<string | null> {
  const { dane } = await stanRepozytorium();
  const biegi = (dane as { biegi?: { koniec?: string | null; blad?: string | null }[] } | null)?.biegi ?? [];
  const daty = biegi.filter((b) => b.koniec && !b.blad).map((b) => new Date(b.koniec as string).toISOString()).sort();
  return daty.pop() ?? dane?.ostatnia_udana_aktualizacja ?? null;
}

export function jednostkiSegmentu(wszystkie: WpisJednostki[], segment: number): WpisJednostki[] {
  const k = segment - PIERWSZY_SEGMENT_JEDNOSTEK;
  return [...wszystkie].sort((a, b) => a.id - b.id).slice(k * LIMIT_SEGMENTU, (k + 1) * LIMIT_SEGMENTU);
}
