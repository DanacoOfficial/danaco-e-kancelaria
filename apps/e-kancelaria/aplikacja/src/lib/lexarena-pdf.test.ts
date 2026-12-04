// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { describe, expect, it } from "vitest";
import { wynikRaportuLexArena, type DaneRaportuLexArena } from "./lexarena-pdf";

const DANE: DaneRaportuLexArena = {
  sesjaId: "11111111-2222-4333-8444-555555555555",
  kategoria: "windykacja",
  utworzono: Date.UTC(2026, 9, 8, 10, 0),
  raport: {
    ocena: {
      scoring: 62,
      uzasadnienieScoringu: "Odpowiedzi spójne co do faktów, słabsze co do dowodów.",
      ryzyka: [{ tytul: "Brak dowodu doręczenia", opis: "Przeciwnik zakwestionuje doręczenie wezwania.", podstawa: "art. 6 KC" }],
      spojnosc: "Dobra.", ton: "Spokojny.", przepisyPowolane: ["art. 117 KC"], rekomendacje: ["Zgromadź potwierdzenia nadania."],
    },
    skrypt: {
      pytania: [{ pytanie: "Kiedy zawarto umowę?", sugerowanaOdpowiedz: "W 2019 r.", uwaga: "Wskaż dokument." }],
      kierunkiOrzecznicze: [{ przepis: "art. 118 KC", znaczenie: "Termin przedawnienia roszczeń." }],
    },
  },
};

describe("wynikRaportuLexArena: raport sesji w układzie raportu analizy", () => {
  const w = wynikRaportuLexArena(DANE) as {
    action: { title: string; description: string };
    findings: Array<{ number: string; description: string; legalBasis: string }>;
    layers: Array<{ name: string; items: string[] }>;
    metryka_wlasna: string[][];
    podtytul: string;
    _meta: { generatedAt: string };
  };

  it("scoring jest rekomendacją, a spójność i ton wchodzą do jej opisu", () => {
    expect(w.action.title).toBe("Scoring szans: 62/100");
    expect(w.action.description).toContain("Odpowiedzi spójne co do faktów");
    expect(w.action.description).toContain("Spójność odpowiedzi: Dobra.");
    expect(w.action.description).toContain("Ton wypowiedzi: Spokojny.");
  });

  it("ryzyka stają się ponumerowanymi ustaleniami z podstawą", () => {
    expect(w.findings).toEqual([{ number: "1", description: "Brak dowodu doręczenia. Przeciwnik zakwestionuje doręczenie wezwania.", legalBasis: "art. 6 KC" }]);
  });

  it("skrypt odpowiedzi, kierunki orzecznicze i przepisy to warstwy raportu; puste warstwy są pomijane", () => {
    expect(w.layers.map((l) => l.name)).toEqual([
      "Rekomendacje przed rozprawą",
      "Skrypt odpowiedzi na dziesięć najbardziej prawdopodobnych pytań",
      "Przepisy i kierunki orzecznicze do weryfikacji w Danaco LEX",
      "Przepisy powołane w sesji",
    ]);
    expect(w.layers[1].items[0]).toBe("1. Pytanie: Kiedy zawarto umowę? Sugerowana odpowiedź: W 2019 r. Uwaga: Wskaż dokument.");
    const bezPrzepisow = wynikRaportuLexArena({ ...DANE, raport: { ...DANE.raport, ocena: { ...DANE.raport.ocena, przepisyPowolane: [], rekomendacje: [] } } }) as typeof w;
    expect(bezPrzepisow.layers.map((l) => l.name)).toHaveLength(2);
  });

  it("kierunek orzeczniczy z sygnaturą ma postać „przepis (sygnatura) — znaczenie”, bez sygnatury dotychczasową", () => {
    const z = wynikRaportuLexArena({
      ...DANE,
      raport: { ...DANE.raport, skrypt: { ...DANE.raport.skrypt, kierunkiOrzecznicze: [
        { przepis: "art. 118 KC", sygnatura: "III CZP 53/04", znaczenie: "Termin przedawnienia." },
        { przepis: "art. 117 KC", sygnatura: "", znaczenie: "Zarzut przedawnienia." },
      ] } },
    }) as typeof w;
    expect(z.layers[2].items).toEqual([
      "art. 118 KC (III CZP 53/04) — Termin przedawnienia.",
      "art. 117 KC — Zarzut przedawnienia.",
    ]);
    expect(w.layers[2].items).toEqual(["art. 118 KC — Termin przedawnienia roszczeń."]);
  });

  it("metryka z datą sesji i rodzajem sprawy, data wytworzenia w znacznikach", () => {
    expect(w.metryka_wlasna[0]).toEqual(["Data sesji", "8 października 2026 r."]);
    expect(w.metryka_wlasna[1][0]).toBe("Rodzaj sprawy");
    expect(w.metryka_wlasna[1][1]).toContain("windykacja");
    expect(w._meta.generatedAt).toBe("2026-10-08T10:00:00.000Z");
    expect(w.podtytul).toBe("Symulacja rozprawy sądowej");
  });
});
