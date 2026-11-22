// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { categories, subtypes } from "@/data/categories";

// Nazwy tematów używane w odsyłaczach witryny (?category=, ?topic=) różnią się od identyfikatorów kategorii kreatora.
const ALIASY_KATEGORII: Record<string, string> = {
  rodzina: "rozwod",
  alimenty: "rozwod",
  spadki: "spadek",
  karne: "podejrzany",
  "prawo-pracy": "praca",
  "nakaz-zaplaty": "pismo-sad",
  "pisma-procesowe": "pismo-sad",
};

const ZGLOSZENIE_TEMATU: Record<string, { kategoria: string; podtyp?: string }> = {
  rozwod: { kategoria: "rozwod" },
  alimenty: { kategoria: "rozwod", podtyp: "alimenty" },
  "nakaz-zaplaty": { kategoria: "pismo-sad", podtyp: "nakaz-zaplaty" },
  windykacja: { kategoria: "windykacja" },
  "prawo-pracy": { kategoria: "praca" },
  spadki: { kategoria: "spadek" },
  "pisma-procesowe": { kategoria: "pismo-sad" },
};

export function kategoriaZAdresu(...wartosci: Array<string | null | undefined>): string | null {
  for (const w of wartosci) {
    const id = w ? ALIASY_KATEGORII[w] ?? w : "";
    if (id && categories.some((c) => c.id === id)) return id;
  }
  return null;
}

export function podtypZAdresu(kategoria: string | null, podtyp: string | null | undefined): string | null {
  if (!kategoria || !podtyp) return null;
  return (subtypes[kategoria] ?? []).some((s) => s.id === podtyp) ? podtyp : null;
}

// Adres kreatora z kategorią (i podtypem) dopasowanymi do tematu strony /<temat>/<miasto>.
export function adresZgloszeniaTematu(slugTematu: string): string {
  const cel = ZGLOSZENIE_TEMATU[slugTematu];
  if (!cel) return "/zgloszenie";
  const q = new URLSearchParams({ topic: cel.kategoria });
  if (cel.podtyp) q.set("podtyp", cel.podtyp);
  return `/zgloszenie?${q.toString()}`;
}
