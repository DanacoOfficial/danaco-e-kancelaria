// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
/**
 * Przepisy powołane w poradnikach — linkowanie w obie strony: poradnik → artykuł
 * i artykuł → poradnik. Do 07.10.2026 strony artykułów miały tylko odsyłacze do
 * aktu i /przepisy, więc Google nie miał do nich ścieżki skanowania.
 * Wyłącznie artykuły z AKTY_PRZEPISOW (inaczej powstałby odsyłacz do noindex).
 */

import { PORADY, type PoradaWpis } from "@/data/porady";
import { przepisyDlaTematu, type PrzepisTematu } from "@/data/przepisy-tematu";
import { czyArtykulIndeksowany } from "@/data/przepisy";

const KC = "kodeks-cywilny";
const KPC = "kodeks-postepowania-cywilnego";

/** Dobór ręczny tam, gdzie kategoria poradnika nie pasuje albo jej brak. */
export const WLASNE: Record<string, PrzepisTematu[]> = {
  "analiza-umowy-online": [
    { akt: KC, numer: "353", skrot: "KC", opis: "czym jest zobowiązanie i świadczenie" },
    { akt: KC, numer: "385", skrot: "KC", opis: "wzorce umowne" },
    { akt: KC, numer: "65", skrot: "KC", opis: "jak tłumaczyć postanowienia umowy" },
  ],
  "reklamacja-konsumenta": [
    { akt: KC, numer: "535", skrot: "KC", opis: "umowa sprzedaży" },
    { akt: KC, numer: "471", skrot: "KC", opis: "odpowiedzialność za nienależyte wykonanie umowy" },
  ],
  "odszkodowanie-za-wypadek": [
    { akt: KC, numer: "415", skrot: "KC", opis: "odpowiedzialność za szkodę wyrządzoną z winy" },
    { akt: KC, numer: "118", skrot: "KC", opis: "terminy przedawnienia roszczeń" },
  ],
  "egzekucja-komornicza-w-pigulce": [
    { akt: KPC, numer: "758", skrot: "KPC", opis: "komornik i jego właściwość" },
    { akt: KPC, numer: "777", skrot: "KPC", opis: "tytuły egzekucyjne" },
    { akt: KPC, numer: "840", skrot: "KPC", opis: "powództwo przeciwegzekucyjne" },
  ],
  "upadlosc-konsumencka": [
    { akt: KC, numer: "118", skrot: "KC", opis: "przedawnienie długów" },
    { akt: KPC, numer: "777", skrot: "KPC", opis: "tytuły egzekucyjne" },
  ],
  "e-sad-elektroniczny-nakaz-zaplaty": [
    { akt: KPC, numer: "505", skrot: "KPC", opis: "sprzeciw od nakazu zapłaty" },
    { akt: KPC, numer: "480(2)", skrot: "KPC", opis: "termin na zaskarżenie nakazu zapłaty" },
    { akt: KC, numer: "118", skrot: "KC", opis: "terminy przedawnienia roszczeń" },
  ],
  "wezwanie-do-zaplaty-parking-market": [
    { akt: KC, numer: "384", skrot: "KC", opis: "regulamin parkingu jako wzorzec umowy" },
    { akt: KC, numer: "385", skrot: "KC", opis: "wzorce umowne" },
    { akt: KC, numer: "6", skrot: "KC", opis: "kto musi udowodnić roszczenie" },
  ],
};

export function przepisyPoradnika(slug: string): PrzepisTematu[] {
  const porada = PORADY.find((p) => p.slug === slug);
  const lista = WLASNE[slug] ?? (porada?.kategoria ? przepisyDlaTematu(porada.kategoria) : []);
  return lista.filter((p) => czyArtykulIndeksowany(p.akt, p.numer));
}

export function poradnikiArtykulu(akt: string, numer: string): PoradaWpis[] {
  return PORADY.filter((p) => przepisyPoradnika(p.slug).some((x) => x.akt === akt && x.numer === numer));
}
