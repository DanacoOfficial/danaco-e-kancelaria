// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET as raportGet, POST as raportPost } from "./route";
import { GET as pismoGet, POST as pismoPost } from "../pismo/route";
import { GET as dokumentyGet } from "../dokumenty/route";

// Trasy PDF: dostęp tokenem sprawy (sprawdza Worker), skład w generatorze, pamięć na dysku.
const ID = "aced3172-bab1-4761-8a73-c6e8c6c44026";
const TOKEN = "t".repeat(32);
// Kompletny PDF (nagłówek i %%EOF): generator z niepełną odpowiedzią jest odrzucany przez lib/dokumenty-pdf.
const PDF = new TextEncoder().encode("%PDF-1.7\n1 0 obj <<>> endobj\n%%EOF\n");
const WYNIK = { findings: [], pismo: { rodzaj: "Sprzeciw", petitum: "Wnoszę.", uzasadnienie: "Bo." } };

let katalog: string;
let wywolania: string[];

function swiat(opcje: { worker?: number; wynik?: unknown; generator?: number } = {}) {
  wywolania = [];
  vi.stubGlobal("fetch", vi.fn(async (adres: string) => {
    wywolania.push(adres);
    if (adres.startsWith("https://api.e-kancelaria.app/cases/")) {
      if (opcje.worker && opcje.worker !== 200) return Response.json({ error: "x" }, { status: opcje.worker });
      return Response.json({ status: "completed", result: opcje.wynik ?? WYNIK });
    }
    if (adres.startsWith("http://generator.test/")) {
      const kod = opcje.generator ?? 200;
      return kod === 200 ? new Response(PDF, { status: 200 }) : Response.json({ blad: "x" }, { status: kod });
    }
    throw new Error(`nieoczekiwany adres ${adres}`);
  }));
}

const zadanie = (adres: string, init?: RequestInit) => new NextRequest(new URL(adres, "https://e-kancelaria.app"), init as never);

beforeEach(async () => {
  katalog = await mkdtemp(path.join(os.tmpdir(), "trasy-pdf-"));
  vi.stubEnv("DOKUMENTY_PDF_KATALOG", katalog);
  vi.stubEnv("GENERATOR_PDF_URL", "http://generator.test");
  vi.stubEnv("GENERATOR_PDF_SEKRET", "s".repeat(40));
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(async () => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  await rm(katalog, { recursive: true, force: true });
});

describe("/api/raport", () => {
  it("GET z tokenem zwraca PDF z generatora", async () => {
    swiat();
    const res = await raportGet(zadanie(`/api/raport?id=${ID}&token=${TOKEN}`));
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toBe("application/pdf");
    expect(res.headers.get("Content-Disposition")).toContain("raport_analizy_aced3172.pdf");
    expect(wywolania[0]).toContain(`/cases/${ID}?token=${TOKEN}`);
    expect(wywolania[1]).toBe("http://generator.test/raport");
  });

  it("POST (dotychczasowe wywołanie) też zwraca PDF", async () => {
    swiat();
    const res = await raportPost(zadanie("/api/raport", { method: "POST", body: JSON.stringify({ id: ID, token: TOKEN }) }));
    expect(res.status).toBe(200);
  });

  it("odrzuca niepoprawny identyfikator i przekazuje brak dostępu z Workera", async () => {
    swiat({ worker: 403 });
    expect((await raportGet(zadanie("/api/raport?id=../x"))).status).toBe(400);
    expect((await raportGet(zadanie(`/api/raport?id=${ID}&token=${TOKEN}`))).status).toBe(403);
  });

  it("niedostępny generator daje 503, a następna próba składa plik od nowa", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    swiat({ generator: 502 });
    expect((await raportGet(zadanie(`/api/raport?id=${ID}&token=${TOKEN}`))).status).toBe(503);
    swiat();
    expect((await raportGet(zadanie(`/api/raport?id=${ID}&token=${TOKEN}`))).status).toBe(200);
    vi.useRealTimers();
  });
});

describe("/api/pismo", () => {
  it("PDF pisma przez GET i POST {format: pdf}", async () => {
    swiat();
    expect((await pismoGet(zadanie(`/api/pismo?id=${ID}&token=${TOKEN}`))).status).toBe(200);
    const res = await pismoPost(zadanie("/api/pismo", { method: "POST", body: JSON.stringify({ format: "pdf", id: ID, token: TOKEN }) }));
    expect(res.headers.get("Content-Type")).toBe("application/pdf");
  });

  it("wynik bez pisma daje 404", async () => {
    swiat({ wynik: { findings: [] } });
    expect((await pismoGet(zadanie(`/api/pismo?id=${ID}&token=${TOKEN}`))).status).toBe(404);
  });

  it("pisma nie wydajemy w DOCX — prośba o DOCX dostaje 400", async () => {
    swiat();
    const res = await pismoPost(zadanie("/api/pismo", {
      method: "POST",
      body: JSON.stringify({ format: "docx", pismo: { rodzaj: "Sprzeciw", petitum: "Wnoszę.", uzasadnienie: "Bo." } }),
    }));
    expect(res.status).toBe(400);
    expect(wywolania).toHaveLength(0);
  });
});

describe("/api/dokumenty", () => {
  it("przygotowuje raport i pismo po zakończeniu analizy", async () => {
    swiat();
    const res = await dokumentyGet(zadanie(`/api/dokumenty?id=${ID}&token=${TOKEN}`));
    expect(await res.json()).toEqual({ raport: "gotowy", pismo: "gotowy" });
  });

  it("wynik niegotowy przekazuje 409 z Workera", async () => {
    swiat();
    vi.stubGlobal("fetch", vi.fn(async () => Response.json({ status: "processing" })));
    expect((await dokumentyGet(zadanie(`/api/dokumenty?id=${ID}&token=${TOKEN}`))).status).toBe(409);
  });
});

describe("dane stron od klienta w trasach PDF", () => {
  const PESEL = "44051401359";
  const DANE = { klient: { imie_nazwisko: "Jan Kowalski", pesel: PESEL }, sygnatura: "VI Nc-e 1234567/26" };

  function swiatZDanymi() {
    const generator: Array<{ adres: string; tresc: Record<string, unknown> }> = [];
    vi.stubGlobal("fetch", vi.fn(async (adres: string, init?: RequestInit) => {
      if (adres.startsWith("https://api.e-kancelaria.app/cases/")) {
        return Response.json({ status: "completed", result: WYNIK, danePisma: DANE });
      }
      generator.push({ adres, tresc: JSON.parse(String(init?.body ?? "{}")) });
      return new Response(PDF, { status: 200 });
    }));
    return generator;
  }

  it("pismo dostaje dane_pisma z PESEL, raport bez PESEL", async () => {
    const generator = swiatZDanymi();
    expect((await pismoGet(zadanie(`/api/pismo?id=${ID}&token=${TOKEN}`))).status).toBe(200);
    expect((await raportGet(zadanie(`/api/raport?id=${ID}&token=${TOKEN}`))).status).toBe(200);
    const [pismo, raport] = generator;
    expect(pismo.adres).toBe("http://generator.test/pismo");
    expect(pismo.tresc.dane_pisma).toEqual(DANE);
    expect(raport.tresc.dane_pisma).toEqual({ klient: { imie_nazwisko: "Jan Kowalski" }, sygnatura: "VI Nc-e 1234567/26" });
    expect(JSON.stringify(raport.tresc)).not.toContain(PESEL);
  });

  it("przygotowanie dokumentów po zapisie danych składa oba pliki z nowymi danymi", async () => {
    const generator = swiatZDanymi();
    const res = await dokumentyGet(zadanie(`/api/dokumenty?id=${ID}&token=${TOKEN}`));
    expect(await res.json()).toEqual({ raport: "gotowy", pismo: "gotowy" });
    expect(generator.map((g) => g.adres).sort()).toEqual(["http://generator.test/pismo", "http://generator.test/raport"]);
  });
});
