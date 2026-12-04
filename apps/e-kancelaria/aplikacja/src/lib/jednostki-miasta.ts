// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { przegladajJednostki, type JednostkaSkrot } from "@/lib/instytucje";

// Jednostki z repozytorium instytucji dla strony miasto×temat: sądy w mieście i kancelarie komornicze (linki do stron jednostek).
const TEMATY_EGZEKUCJI = ["windykacja", "nakaz-zaplaty", "alimenty"];
const KOLEJNOSC_SZCZEBLI = ["apelacyjny", "okregowy", "rejonowy", "wojewodzki", "inny", "najwyzszy"];

export type JednostkiMiasta = { sady: JednostkaSkrot[]; komornicy: JednostkaSkrot[]; komornikowRazem: number };

export function liczbaKomornikow(tematSlug: string): number {
  return TEMATY_EGZEKUCJI.includes(tematSlug) ? 12 : 6;
}

/** Wybór kancelarii dla tematu: kolejne okno listy (posortowanej po id), żeby strony tematów jednego miasta nie powtarzały listy. */
export function wybierzKomornikow(wszyscy: JednostkaSkrot[], tematSlug: string, indeksTematu: number): JednostkaSkrot[] {
  const n = liczbaKomornikow(tematSlug);
  const lista = [...wszyscy].sort((a, b) => Number(a.id) - Number(b.id));
  if (lista.length <= n) return lista;
  const start = (indeksTematu * n) % lista.length;
  return [...lista, ...lista].slice(start, start + n).sort((a, b) => a.nazwa.localeCompare(b.nazwa, "pl"));
}

export function sadyMiasta(wyniki: JednostkaSkrot[], miasto: string): JednostkaSkrot[] {
  return wyniki
    .filter((j) => j.miejscowosc === miasto)
    .sort((a, b) => KOLEJNOSC_SZCZEBLI.indexOf(a.szczebel ?? "inny") - KOLEJNOSC_SZCZEBLI.indexOf(b.szczebel ?? "inny") || a.nazwa.localeCompare(b.nazwa, "pl"));
}

export async function jednostkiMiasta(miasto: string, tematSlug: string, indeksTematu: number): Promise<JednostkiMiasta | null> {
  const [s, k] = await Promise.all([
    przegladajJednostki({ q: miasto, rodzaj: "sad", limit: 100 }),
    przegladajJednostki({ q: miasto, rodzaj: "kancelaria_komornicza", limit: 100 }),
  ]);
  if (!s.dane && !k.dane) return null;
  const komornicyMiasta = (k.dane?.wyniki ?? []).filter((j) => j.miejscowosc === miasto);
  return {
    sady: sadyMiasta(s.dane?.wyniki ?? [], miasto),
    komornicy: wybierzKomornikow(komornicyMiasta, tematSlug, indeksTematu),
    komornikowRazem: komornicyMiasta.length,
  };
}
