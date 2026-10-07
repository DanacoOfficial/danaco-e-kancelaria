import { mkdtemp, readdir, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  BrakPisma, dokumentPdf, kluczDokumentu, maPismo, nazwaPlikuDokumentu, przygotujDokumenty,
} from "./dokumenty-pdf";

const PDF = new TextEncoder().encode("%PDF-1.7 próba");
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
    expect(await readdir(katalog)).toHaveLength(1);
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
