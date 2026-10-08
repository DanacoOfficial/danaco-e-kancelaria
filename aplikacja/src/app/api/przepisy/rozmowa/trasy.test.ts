import { afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const konto = vi.hoisted(() => ({ id: "konto-a" as string | null }));
vi.mock("@/lib/sesja", () => ({ uzytkownikSesji: vi.fn(async () => konto.id) }));
vi.mock("@/lib/limit-lex-ai", () => ({
  zuzyjZapytanieAi: vi.fn(async () => ({ ok: true, id: "zapytanie-1", zwroc: async () => {} })),
}));
vi.mock("@/lib/rozmowa-strumien", () => ({
  zbudujStrumien: vi.fn(() => new ReadableStream({ start: (k) => k.close() })),
}));

import { POST as otworz } from "./route";
import { POST as odpowiedz } from "./odpowiedz/route";
import { zbudujStrumien } from "@/lib/rozmowa-strumien";

let ip = 0;
const zadanie = (trasa: string, cialo: unknown) =>
  new NextRequest(`https://e-kancelaria.app/api/przepisy/${trasa}`, {
    method: "POST",
    body: JSON.stringify(cialo),
    // Osobny adres na każde żądanie: limit tras rozmowy liczy się per adres.
    headers: { "Content-Type": "application/json", "x-real-ip": `198.51.100.${++ip}` },
  });

afterEach(() => { konto.id = "konto-a"; vi.clearAllMocks(); });

describe("rozmowa LEX należy do konta, które ją otworzyło (SEC-06)", () => {
  it("inne konto znające identyfikator nie kontynuuje cudzej rozmowy", async () => {
    konto.id = "konto-a";
    const start = await otworz(zadanie("rozmowa", { fraza: "najem okazjonalny lokalu" }));
    expect(start.status).toBe(200);
    const id = start.headers.get("X-Id-Sesji");
    expect(id).toBeTruthy();

    konto.id = "konto-b";
    const obca = await odpowiedz(zadanie("rozmowa/odpowiedz", { id_sesji: id, doprecyzowanie: "kaucja" }));
    expect(obca.status).toBe(410);
    expect(zbudujStrumien).toHaveBeenCalledTimes(1);

    konto.id = "konto-a";
    const wlasna = await odpowiedz(zadanie("rozmowa/odpowiedz", { id_sesji: id, doprecyzowanie: "kaucja" }));
    expect(wlasna.status).toBe(200);
    expect(zbudujStrumien).toHaveBeenCalledTimes(2);
  });

  it("bez zweryfikowanego konta obie trasy odpowiadają 401", async () => {
    konto.id = null;
    expect((await otworz(zadanie("rozmowa", { fraza: "najem lokalu" }))).status).toBe(401);
    expect((await odpowiedz(zadanie("rozmowa/odpowiedz", { id_sesji: "x", doprecyzowanie: "y" }))).status).toBe(401);
  });
});
