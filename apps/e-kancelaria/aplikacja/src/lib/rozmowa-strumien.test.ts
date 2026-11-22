// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { describe, expect, it, vi } from "vitest";

const sygnaly: AbortSignal[] = [];

vi.mock("@/lib/przepisy", async (oryginal) => ({
  ...(await oryginal<typeof import("@/lib/przepisy")>()),
  szukajWBazie: vi.fn(async () => ({
    fraza: "x", trasa: "hybryda", przepisy: [], orzecznictwo: [], komentarze: [], linie: [],
    stronicowanie: {}, filtry: {}, sortowanie: "trafnosc", zakresy_pobrane: [], zakresy_bez_odpowiedzi: [],
    uwaga_o_licznikach: "",
  })),
}));

vi.mock("@/lib/lex-analysis-client", async (oryginal) => ({
  ...(await oryginal<typeof import("@/lib/lex-analysis-client")>()),
  wywolajEngine: vi.fn((dane: { sygnal?: AbortSignal }) => {
    if (dane.sygnal) sygnaly.push(dane.sygnal);
    return new Promise((ok) => dane.sygnal?.addEventListener("abort", () => ok({ ok: false, kod: "przerwane" })));
  }),
}));

import { utworzSesje } from "./rozmowa-sesja";
import { zbudujStrumien } from "./rozmowa-strumien";

describe("strumień rozmowy po rozłączeniu klienta", () => {
  it("anulowanie strumienia przerywa trwający bieg engine", async () => {
    const strumien = zbudujStrumien(utworzSesje("przedawnienie roszczeń", false, "konto-a"));
    const czytnik = strumien.getReader();
    // Odczyt ramek do chwili wywołania engine; ostatni odczyt może czekać, więc z limitem 20 ms na krok.
    for (let i = 0; i < 200 && sygnaly.length === 0; i++) {
      await Promise.race([czytnik.read(), new Promise((r) => setTimeout(r, 20))]);
    }
    expect(sygnaly).toHaveLength(1);
    expect(sygnaly[0].aborted).toBe(false);
    await czytnik.cancel();
    expect(sygnaly[0].aborted).toBe(true);
  });
});
