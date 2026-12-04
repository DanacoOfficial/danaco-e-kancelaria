// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
/** Odczyt panelu: awaria (5xx, czas, sieć, zły JSON) to „niedostepny”, nigdy pusta lista (UI06). */
export type Odczyt<T> =
  | { stan: "ok"; dane: T }
  | { stan: "brak_dostepu" }
  | { stan: "niedostepny" };

export async function odczytKonta<T>(zadanie: () => Promise<Response>): Promise<Odczyt<T>> {
  try {
    const res = await zadanie();
    if (res.status === 401 || res.status === 403) return { stan: "brak_dostepu" };
    if (!res.ok) return { stan: "niedostepny" };
    return { stan: "ok", dane: (await res.json()) as T };
  } catch {
    return { stan: "niedostepny" };
  }
}

export async function odczytListy<T>(zadanie: () => Promise<Response>, pole: string): Promise<Odczyt<T[]>> {
  const wynik = await odczytKonta<Record<string, unknown>>(zadanie);
  if (wynik.stan !== "ok") return wynik;
  const lista = wynik.dane?.[pole];
  return Array.isArray(lista) ? { stan: "ok", dane: lista as T[] } : { stan: "niedostepny" };
}
