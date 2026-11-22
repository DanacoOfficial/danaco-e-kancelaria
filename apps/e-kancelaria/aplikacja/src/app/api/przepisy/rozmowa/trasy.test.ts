// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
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
import { pobierzSesje } from "@/lib/rozmowa-sesja";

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

  it("odpowiedź na pytanie przejmuje zwrot zapytania rozliczonego przy otwarciu (jeden raz)", async () => {
    const start = await otworz(zadanie("rozmowa", { fraza: "zachowek po rodzicach" }));
    const id = start.headers.get("X-Id-Sesji") as string;
    const sesja = pobierzSesje(id, "konto-a");
    if (!sesja) throw new Error("brak sesji");
    const zwrot = vi.fn();
    sesja.zwrot_oczekujacy = zwrot;
    sesja.pytanie_otwarte = { id_pytania: "p1", wymiar: "akt", wystawione_ms: Date.now(), numer: 1 };

    const res = await odpowiedz(zadanie("rozmowa/odpowiedz", { id_sesji: id, id_pytania: "p1", wybrana_opcja: "KC" }));
    expect(res.status).toBe(200);
    const opcje = vi.mocked(zbudujStrumien).mock.calls.at(-1)?.[1];
    expect(opcje?.poNiepowodzeniu).toBe(zwrot);
    expect(sesja.zwrot_oczekujacy).toBeNull();
  });

  it("bez zweryfikowanego konta obie trasy odpowiadają 401", async () => {
    konto.id = null;
    expect((await otworz(zadanie("rozmowa", { fraza: "najem lokalu" }))).status).toBe(401);
    expect((await odpowiedz(zadanie("rozmowa/odpowiedz", { id_sesji: "x", doprecyzowanie: "y" }))).status).toBe(401);
  });
});
