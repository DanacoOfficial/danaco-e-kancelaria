import { beforeEach, describe, expect, it, vi } from "vitest";

const sterowanie = vi.hoisted(() => ({
  dopytanie: null as null | Record<string, unknown>,
  silnikOk: true,
  kontrolaPrzeszla: true,
}));

vi.mock("@/lib/przepisy", async (oryginal) => ({
  ...(await oryginal<typeof import("@/lib/przepisy")>()),
  szukajWBazie: vi.fn(async () => ({
    fraza: "x", trasa: "hybryda", przepisy: [], orzecznictwo: [], komentarze: [], linie: [],
    stronicowanie: {}, filtry: {}, sortowanie: "trafnosc", zakresy_pobrane: [], zakresy_bez_odpowiedzi: [],
    uwaga_o_licznikach: "",
  })),
}));

vi.mock("@/lib/rozmowa-rejestr", async (oryginal) => ({
  ...(await oryginal<typeof import("@/lib/rozmowa-rejestr")>()),
  zbudujDopytanie: vi.fn(() => sterowanie.dopytanie),
}));

vi.mock("@/lib/conversation-engine", async (oryginal) => ({
  ...(await oryginal<typeof import("@/lib/conversation-engine")>()),
  wywolajSilnik: vi.fn(async () => sterowanie.silnikOk
    ? { ok: true, wynik: { odpowiedz: [], zapytania: [], przepisy: [], orzeczenia: [], dalej: [], brak_trafien: false } }
    : { ok: false, kod: "http_503" }),
}));

vi.mock("@/lib/rozmowa-walidator", async (oryginal) => ({
  ...(await oryginal<typeof import("@/lib/rozmowa-walidator")>()),
  sprawdzAnalize: vi.fn(() => sterowanie.kontrolaPrzeszla
    ? { przeszla: true, naruszenia: [] }
    : { przeszla: false, naruszenia: [{ kod: "brak_kotwicy", szczegol: "zdanie 1" }] }),
}));

import { utworzSesje } from "./rozmowa-sesja";
import { zbudujStrumien, type OpcjeStrumienia } from "./rozmowa-strumien";

async function przeczytaj(strumien: ReadableStream<Uint8Array>): Promise<string> {
  return new Response(strumien).text();
}

beforeEach(() => {
  sterowanie.dopytanie = null;
  sterowanie.silnikOk = true;
  sterowanie.kontrolaPrzeszla = true;
});

describe("zwrot zapytania AI rozmowy bez omówienia", () => {
  it("omówienie odrzucone przez kontrolę źródeł oddaje zapytanie", async () => {
    sterowanie.kontrolaPrzeszla = false;
    const zwrot = vi.fn();
    const tekst = await przeczytaj(zbudujStrumien(utworzSesje("najem okazjonalny", false, "konto-a"), { poNiepowodzeniu: zwrot }));
    expect(tekst).toContain("walidacja_nieudana");
    expect(zwrot).toHaveBeenCalledTimes(1);
  });

  it("omówienie przyjęte nie oddaje zapytania", async () => {
    const zwrot = vi.fn();
    const tekst = await przeczytaj(zbudujStrumien(utworzSesje("najem okazjonalny", false, "konto-a"), { poNiepowodzeniu: zwrot }));
    expect(tekst).toContain("event: lex.analiza");
    expect(zwrot).not.toHaveBeenCalled();
  });

  it("strumień zakończony pytaniem przekazuje zwrot do odpowiedzi; nieudane omówienie po odpowiedzi oddaje zapytanie", async () => {
    sterowanie.dopytanie = {
      tresc: "Który akt?", opcje: [{ wartosc: "KC", etykieta: "KC", skutek: "zawęzi" }], czym_zmienia: "rozdziela", wymiar: "akt",
    };
    const zwrot = vi.fn();
    const sesja = utworzSesje("zachowek", false, "konto-a");
    const pierwszy = await przeczytaj(zbudujStrumien(sesja, { poNiepowodzeniu: zwrot }));
    expect(pierwszy).toContain("event: lex.pytanie");
    expect(zwrot).not.toHaveBeenCalled();
    expect(sesja.zwrot_oczekujacy).toBe(zwrot);

    sterowanie.silnikOk = false;
    const opcje: OpcjeStrumienia = { kontynuacja: true, poNiepowodzeniu: sesja.zwrot_oczekujacy ?? undefined };
    const drugi = await przeczytaj(zbudujStrumien(sesja, opcje));
    expect(drugi).toContain("api_niedostepne");
    expect(zwrot).toHaveBeenCalledTimes(1);
  });
});
