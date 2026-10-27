import { przegladajJednostki, stanRepozytorium } from "@/lib/instytucje";

// Segmenty map ze stronami /instytucje/jednostka/<id>: segment 7 = jednostki 0–4999, 8 = 5000–9999 itd. (27.10.2026: 3 306).
export const PIERWSZY_SEGMENT_JEDNOSTEK = 7;
export const LIMIT_SEGMENTU = 5000;
export const SEGMENTY_JEDNOSTEK = [PIERWSZY_SEGMENT_JEDNOSTEK];
const STRONA = 100;

export type WpisJednostki = { id: number };

/** Identyfikatory jednostek z repozytorium, z którego renderuje się strona jednostki; przy awarii pusta lista. */
export async function idJednostek(): Promise<WpisJednostki[]> {
  const lista: WpisJednostki[] = [];
  for (let offset = 0; ; offset += STRONA) {
    const { dane } = await przegladajJednostki({ limit: STRONA, offset });
    if (!dane) return lista;
    for (const j of dane.wyniki) {
      const id = Number(j.id);
      if (Number.isInteger(id) && id > 0) lista.push({ id });
    }
    if (dane.wyniki.length < STRONA || offset + STRONA >= dane.razem) return lista;
  }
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
