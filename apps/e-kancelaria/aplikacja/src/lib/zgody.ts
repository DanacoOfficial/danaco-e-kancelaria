import { WERSJE_DOKUMENTOW } from "@/data/legal/wersje";

export interface ZgodyFormularza {
  regulamin: boolean;
  owu: boolean;
  rodo: boolean;
  zadanieSwiadczenia: boolean;
  utrataOdstapienia: boolean;
  newsletter: boolean;
  przypomnienie: boolean;
}

export type KluczZgody = keyof ZgodyFormularza;

export const ZGODY_POCZATKOWE: ZgodyFormularza = {
  regulamin: false,
  owu: false,
  rodo: false,
  zadanieSwiadczenia: false,
  utrataOdstapienia: false,
  newsletter: false,
  przypomnienie: false,
};

export const ZGODY_WYMAGANE: readonly KluczZgody[] = [
  "regulamin",
  "owu",
  "rodo",
  "zadanieSwiadczenia",
  "utrataOdstapienia",
];

export function zgodyKompletne(z: ZgodyFormularza): boolean {
  return ZGODY_WYMAGANE.every((k) => z[k] === true);
}

// Format przyjmowany przez Worker: nazwa:RRRR-MM-DD;nazwa:RRRR-MM-DD
export function wersjaDokumentow(): string {
  return Object.entries(WERSJE_DOKUMENTOW)
    .map(([nazwa, data]) => `${nazwa}:${data}`)
    .join(";");
}

export function zgodyDoZapisu(z: ZgodyFormularza) {
  return {
    regulamin: z.regulamin,
    owu: z.owu,
    rodo: z.rodo,
    zadanieSwiadczenia: z.zadanieSwiadczenia,
    utrataOdstapienia: z.utrataOdstapienia,
    newsletter: z.newsletter,
    wersja: wersjaDokumentow(),
  };
}
