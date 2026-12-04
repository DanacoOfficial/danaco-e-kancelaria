// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { mkdtemp, readdir, rm, utimes, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  BrakPisma, SprawaUsunieta, danePismaDla, dokumentPdf, kluczDokumentu, maPismo, nazwaPlikuDokumentu, przygotujDokumenty,
  sprzatnijPamiec, usunDokumentySprawy, wygladaNaPdf,
} from "./dokumenty-pdf";

const PDF = new TextEncoder().encode("%PDF-1.7 próba\n%%EOF\n");
const WYNIK = {
  findings: [{ number: "I", description: "Termin", legalBasis: "art. 505 KPC" }],
  pismo: { rodzaj: "Sprzeciw", petitum: "Wnoszę o oddalenie.", uzasadnienie: "Przedawnienie." },
  _meta: { generatedAt: "2026-10-07T14:49:40Z" },
};
const ID = "aced3172-bab1-4761-8a73-c6e8c6c44026";

let katalog: string;

beforeEach(async () => {
  katalog = await mkdtemp(path.join(os.tmpdir(), "dokumenty-pdf-"));
  vi.stubEnv("DOKUMENTY_PDF_KATALOG", katalog);
  vi.stubEnv("GENERATOR_PDF_URL", "http://generator.test");
  vi.stubEnv("GENERATOR_PDF_SEKRET", "s".repeat(40));
});

afterEach(async () => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  await rm(katalog, { recursive: true, force: true });
});

const PESEL = "44051401359";
const DANE = {
  klient: { imie_nazwisko: "Jan Kowalski", adres: "ul. Długa 5/7", miejscowosc: "Warszawa", pesel: PESEL },
  strona_przeciwna: { nazwa: "Kredyt-Pol Sp. z o.o." },
  sygnatura: "VI Nc-e 1234567/26",
};

describe("dane stron w dokumentach PDF", () => {
  it("klucz zależy od danych stron; bez danych jest taki jak dotąd", () => {
    expect(kluczDokumentu("pismo", WYNIK, DANE)).not.toBe(kluczDokumentu("pismo", WYNIK));
    expect(kluczDokumentu("pismo", WYNIK, null)).toBe(kluczDokumentu("pismo", WYNIK));
    expect(kluczDokumentu("pismo", WYNIK, DANE)).toBe(kluczDokumentu("pismo", WYNIK, { ...DANE }));
    expect(kluczDokumentu("pismo", WYNIK, DANE)).not.toBe(kluczDokumentu("pismo", WYNIK, { ...DANE, sygnatura: "I C 1/26" }));
    expect(kluczDokumentu("pismo", { ...WYNIK, sprawa: { sad: "Sąd Rejonowy w Lublinie" } })).not.toBe(kluczDokumentu("pismo", WYNIK));
  });

  it("raport nie dostaje PESEL, pismo tak", () => {
    expect(danePismaDla("pismo", DANE)?.klient?.pesel).toBe(PESEL);
    expect(danePismaDla("raport", DANE)?.klient).toEqual({ imie_nazwisko: "Jan Kowalski", adres: "ul. Długa 5/7", miejscowosc: "Warszawa" });
    expect(danePismaDla("raport", null)).toBeNull();
    // Zmiana samego PESEL nie składa raportu od nowa (raport go nie używa).
    expect(kluczDokumentu("raport", WYNIK, DANE)).toBe(kluczDokumentu("raport", WYNIK, { ...DANE, klient: { ...DANE.klient, pesel: "02070803628" } }));
  });

  it("generator dostaje dane_pisma; zmiana danych składa plik od nowa i usuwa poprzednią wersję", async () => {
    const fetchMock = vi.fn(async () => new Response(PDF, { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    await dokumentPdf("pismo", ID, WYNIK, DANE);
    const wyslane = JSON.parse((fetchMock.mock.calls[0] as unknown as [string, RequestInit])[1].body as string);
    expect(wyslane.dane_pisma).toEqual(DANE);
    await dokumentPdf("pismo", ID, WYNIK, DANE);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    await dokumentPdf("pismo", ID, WYNIK, { ...DANE, klient: { ...DANE.klient, pesel: "02070803628" } });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    const pliki = await readdir(path.join(katalog, ID));
    expect(pliki).toHaveLength(1);
    await dokumentPdf("raport", ID, WYNIK, DANE);
    const raport = JSON.parse((fetchMock.mock.calls[2] as unknown as [string, RequestInit])[1].body as string);
    expect(JSON.stringify(raport)).not.toContain(PESEL);
    expect(raport.dane_pisma.klient.pesel).toBeUndefined();
    expect(await readdir(path.join(katalog, ID))).toHaveLength(2);
  });

  it("retencja usuwa pliki starsze niż 30 dni w katalogach spraw i w dawnym płaskim układzie", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(PDF, { status: 200 })));
    await dokumentPdf("raport", ID, WYNIK);
    const stary = path.join(katalog, "11111111-2222-4333-8444-555555555555-pismo-stary.pdf");
    const swiezy = path.join(katalog, "22222222-2222-4333-8444-555555555555-pismo-swiezy.pdf");
    await writeFile(stary, "%PDF");
    await writeFile(swiezy, "%PDF");
    const trzydziesciJedenDniTemu = new Date(Date.now() - 31 * 24 * 60 * 60 * 1000);
    await utimes(stary, trzydziesciJedenDniTemu, trzydziesciJedenDniTemu);
    const [plikSprawy] = await readdir(path.join(katalog, ID));
    await utimes(path.join(katalog, ID, plikSprawy), trzydziesciJedenDniTemu, trzydziesciJedenDniTemu);
    expect(await sprzatnijPamiec()).toBe(2);
    const pliki = await readdir(katalog);
    expect(pliki).not.toContain(path.basename(stary));
    expect(pliki).not.toContain(ID);
    expect(pliki).toContain(path.basename(swiezy));
  });

  it("nowy plik nie skanuje całej pamięci w ścieżce odpowiedzi", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(PDF, { status: 200 })));
    const obcy = path.join(katalog, "33333333-2222-4333-8444-555555555555-pismo-x.pdf");
    await writeFile(obcy, "%PDF");
    await sprzatnijPamiec();
    const staro = new Date(Date.now() - 31 * 24 * 60 * 60 * 1000);
    await utimes(obcy, staro, staro);
    await dokumentPdf("raport", ID, WYNIK);
    expect(await readdir(katalog)).toContain(path.basename(obcy));
  });

  it("usuwa wszystkie pliki sprawy (usunięcie konta) i tylko jej", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(PDF, { status: 200 })));
    const inny = "11111111-2222-4333-8444-555555555555";
    await dokumentPdf("pismo", ID, WYNIK, DANE);
    await dokumentPdf("raport", ID, WYNIK, DANE);
    await dokumentPdf("raport", inny, WYNIK);
    expect(await usunDokumentySprawy(ID)).toBe(2);
    expect((await readdir(katalog)).filter((w) => !w.startsWith("."))).toEqual([inny]);
    expect(await usunDokumentySprawy("../x")).toBe(0);
  });

  it("usunięcie w trakcie składania: generator kończy później, a plik nie wraca na dysk ani do odbiorcy", async () => {
    let oddaj: (r: Response) => void = () => {};
    vi.stubGlobal("fetch", vi.fn(() => new Promise<Response>((r) => { oddaj = r; })));
    const w = dokumentPdf("pismo", ID, WYNIK, DANE);
    await new Promise((r) => setTimeout(r, 5));
    await usunDokumentySprawy(ID);
    oddaj(new Response(PDF, { status: 200 }));
    await expect(w).rejects.toBeInstanceOf(SprawaUsunieta);
    expect((await readdir(katalog)).filter((x) => !x.startsWith("."))).toEqual([]);
  });
});

describe("dokumenty PDF z generatora", () => {
  it("klucz zależy od treści, nazwa pliku od rodzaju i sprawy", () => {
    expect(kluczDokumentu("raport", WYNIK)).toBe(kluczDokumentu("raport", { ...WYNIK }));
    expect(kluczDokumentu("raport", WYNIK)).not.toBe(kluczDokumentu("raport", { ...WYNIK, findings: [] }));
    expect(nazwaPlikuDokumentu("pismo", ID)).toBe("pismo_aced3172.pdf");
    expect(nazwaPlikuDokumentu("raport", ID)).toBe("raport_analizy_aced3172.pdf");
    expect(maPismo(WYNIK)).toBe(true);
    expect(maPismo({ pismo: null })).toBe(false);
  });

  it("wysyła sekret i wynik, zapisuje plik w pamięci i drugi raz nie woła generatora", async () => {
    const fetchMock = vi.fn(async () => new Response(PDF, { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    const pierwszy = await dokumentPdf("raport", ID, WYNIK);
    expect(Buffer.from(pierwszy.plik).toString("latin1")).toContain("%PDF");
    const [adres, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(adres).toBe("http://generator.test/raport");
    expect((init.headers as Record<string, string>)["X-Generator-Sekret"]).toBe("s".repeat(40));
    expect(JSON.parse(init.body as string)).toMatchObject({ sprawa: { id: ID }, wynik: { pismo: { rodzaj: "Sprzeciw" } } });
    expect(await readdir(path.join(katalog, ID))).toHaveLength(1);
    await dokumentPdf("raport", ID, WYNIK);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("ponawia przy błędzie 5xx i braku połączenia", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const fetchMock = vi.fn()
      .mockRejectedValueOnce(new Error("ECONNREFUSED"))
      .mockResolvedValueOnce(new Response("{}", { status: 503 }))
      .mockResolvedValueOnce(new Response(PDF, { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    const dokument = await dokumentPdf("pismo", ID, WYNIK);
    expect(dokument.nazwa).toBe("pismo_aced3172.pdf");
    expect(fetchMock).toHaveBeenCalledTimes(3);
    vi.useRealTimers();
  });

  it("odpowiedź 200 bez PDF (HTML proxy, pusta, ucięta) nie trafia do pamięci; następne pobranie woła generator", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const html = new Response("<html>proxy</html>", { status: 200, headers: { "Content-Type": "text/html" } });
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(html)
      .mockResolvedValueOnce(new Response("", { status: 200 }))
      .mockResolvedValueOnce(new Response(PDF.subarray(0, 10), { status: 200 }))
      .mockResolvedValue(new Response(PDF, { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    await expect(dokumentPdf("raport", ID, WYNIK)).rejects.toThrow("nie jest kompletnym PDF");
    expect(await readdir(katalog)).toEqual([]);
    const dokument = await dokumentPdf("raport", ID, WYNIK);
    expect(wygladaNaPdf(dokument.plik)).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(4);
    vi.useRealTimers();
  }, 20_000);

  it("wygladaNaPdf wymaga nagłówka i znacznika końca", () => {
    expect(wygladaNaPdf(PDF)).toBe(true);
    expect(wygladaNaPdf(new TextEncoder().encode("<!doctype html><html></html>%%EOF"))).toBe(false);
    expect(wygladaNaPdf(new TextEncoder().encode("%PDF-1.7 bez końca pliku ............"))).toBe(false);
  });

  it("nie ponawia przy błędzie danych (4xx)", async () => {
    const fetchMock = vi.fn(async () => new Response("{}", { status: 422 }));
    vi.stubGlobal("fetch", fetchMock);
    await expect(dokumentPdf("raport", ID, WYNIK)).rejects.toThrow("generator 422");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("pismo bez treści pisma zgłasza BrakPisma bez wołania generatora", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    await expect(dokumentPdf("pismo", ID, { findings: [] })).rejects.toBeInstanceOf(BrakPisma);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("przygotowanie zwraca stan obu dokumentów; błąd raportu nie blokuje pisma", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.stubGlobal("fetch", vi.fn(async (adres: string) =>
      adres.endsWith("/raport") ? new Response("{}", { status: 500 }) : new Response(PDF, { status: 200 })));
    expect(await przygotujDokumenty(ID, WYNIK)).toEqual({ raport: "blad", pismo: "gotowy" });
    expect(await przygotujDokumenty(ID, { findings: [] })).toEqual({ raport: "blad", pismo: "brak" });
    vi.useRealTimers();
  }, 20_000);
});
