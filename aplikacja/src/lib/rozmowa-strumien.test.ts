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

vi.mock("@/lib/conversation-engine", async (oryginal) => ({
  ...(await oryginal<typeof import("@/lib/conversation-engine")>()),
  wywolajSilnik: vi.fn((dane: { sygnal?: AbortSignal }) => {
    if (dane.sygnal) sygnaly.push(dane.sygnal);
    return new Promise((ok) => dane.sygnal?.addEventListener("abort", () => ok({ ok: false, kod: "przerwane" })));
  }),
}));

import { utworzSesje } from "./rozmowa-sesja";
import { zbudujStrumien } from "./rozmowa-strumien";

describe("strumień rozmowy po rozłączeniu klienta", () => {
  it("anulowanie strumienia przerywa trwający bieg silnika", async () => {
    const strumien = zbudujStrumien(utworzSesje("przedawnienie roszczeń", false, "konto-a"));
    const czytnik = strumien.getReader();
    // Odczyt ramek do chwili wywołania silnika; ostatni odczyt może czekać, więc z limitem 20 ms na krok.
    for (let i = 0; i < 200 && sygnaly.length === 0; i++) {
      await Promise.race([czytnik.read(), new Promise((r) => setTimeout(r, 20))]);
    }
    expect(sygnaly).toHaveLength(1);
    expect(sygnaly[0].aborted).toBe(false);
    await czytnik.cancel();
    expect(sygnaly[0].aborted).toBe(true);
  });
});
