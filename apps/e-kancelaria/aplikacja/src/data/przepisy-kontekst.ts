// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
/**
 * Warstwa objaśnień strony artykułu i bloki linków do strefy /przepisy.
 * Źródłem są wyłącznie opisy dobrane ręcznie w PRZEPISY_TEMATU i przepisach poradników
 * (te same, które są już na stronach usług i poradników) — bez treści generowanej o prawie.
 */

import { PRZEPISY_TEMATU, type PrzepisTematu } from "@/data/przepisy-tematu";
import { WLASNE } from "@/data/przepisy-porad";
import { topics } from "@/data/topics";
import { czyArtykulIndeksowany } from "@/data/przepisy";

export type TematArtykulu = { slug: string; nazwa: string };

export type KontekstArtykulu = {
  /** Czego dotyczy przepis — opisy z doboru ręcznego, bez powtórzeń. */
  opisy: string[];
  /** Rodzaje spraw (strony usług), w których przepis jest powoływany. */
  tematy: TematArtykulu[];
  /** Inne przepisy powoływane w tych samych sprawach. */
  powiazane: PrzepisTematu[];
};

/** Miasta, do których strona artykułu linkuje strony usług (największe ośrodki z mapy usług). */
export const MIASTA_LINKOW_TEMATU = ["warszawa", "krakow", "wroclaw"] as const;

const ten = (p: PrzepisTematu, akt: string, numer: string) => p.akt === akt && p.numer === numer;

export function kontekstArtykulu(akt: string, numer: string, limitPowiazanych = 6): KontekstArtykulu {
  const listy: { temat?: string; lista: PrzepisTematu[] }[] = [
    ...Object.entries(PRZEPISY_TEMATU).map(([temat, lista]) => ({ temat, lista })),
    ...Object.values(WLASNE).map((lista) => ({ lista })),
  ].filter(({ lista }) => lista.some((p) => ten(p, akt, numer)));

  const wszystkie = [...new Set(listy.flatMap(({ lista }) => lista.filter((p) => ten(p, akt, numer)).map((p) => p.opis)))];
  // Opis zawarty w dłuższym („sprzeciw od nakazu zapłaty” w „… w postępowaniu upominawczym”) jest pomijany.
  const opisy = wszystkie.filter((o) => !wszystkie.some((inny) => inny !== o && inny.includes(o)));

  const tematy = listy
    .map(({ temat }) => topics.find((t) => t.slug === temat))
    .filter((t): t is (typeof topics)[number] => Boolean(t))
    .map((t) => ({ slug: t.slug, nazwa: t.name }));

  const widziane = new Set<string>([`${akt}/${numer}`]);
  const powiazane: PrzepisTematu[] = [];
  for (const p of listy.flatMap(({ lista }) => lista)) {
    const klucz = `${p.akt}/${p.numer}`;
    if (widziane.has(klucz) || !czyArtykulIndeksowany(p.akt, p.numer)) continue;
    widziane.add(klucz);
    powiazane.push(p);
  }

  return { opisy, tematy, powiazane: powiazane.slice(0, limitPowiazanych) };
}

/** Przepisy pogrupowane według rodzaju sprawy — blok linków na stronach często odwiedzanych przez Google. */
export function przepisyWSprawach(): { temat: TematArtykulu; przepisy: PrzepisTematu[] }[] {
  return topics
    .map((t) => ({
      temat: { slug: t.slug, nazwa: t.name },
      przepisy: (PRZEPISY_TEMATU[t.slug] ?? []).filter((p) => czyArtykulIndeksowany(p.akt, p.numer)),
    }))
    .filter((g) => g.przepisy.length > 0);
}
