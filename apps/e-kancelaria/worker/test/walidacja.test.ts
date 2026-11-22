// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { afterEach, describe, expect, it, vi } from "vitest";
import worker from "../src/index";
import { oczyscOdpowiedzi, zawartoscZgodnaZTypem } from "../src/routes/cases";
import { mockFetch, bazaD1, dodajSprawe, kontekst, srodowisko, type BazaTestowa } from "./mocks";

afterEach(() => vi.unstubAllGlobals());

let licznikIp = 0;
const noweIp = () => `198.18.0.${1 + ++licznikIp % 250}`;
const ZGODY = { regulamin: true, owu: true, rodo: true, zadanieSwiadczenia: true, utrataOdstapienia: true, wersja: "regulamin:2026-10-07" };

async function zapytaj(db: BazaTestowa, sciezka: string, opcje: RequestInit = {}, nadpisz: Parameters<typeof srodowisko>[1] = {}) {
  const naglowki = new Headers(opcje.headers);
  naglowki.set("cf-connecting-ip", noweIp());
  const ctx = kontekst();
  const odp = await worker.fetch(new Request(`https://api.e-kancelaria.app${sciezka}`, { ...opcje, headers: naglowki }),
    srodowisko(db, nadpisz), ctx as unknown as ExecutionContext);
  await ctx.dokoncz();
  return odp;
}

const utworz = (db: BazaTestowa, pola: Record<string, unknown>) =>
  zapytaj(db, "/cases", { method: "POST", body: JSON.stringify({ email: "klient@example.com", category: "windykacja", zgody: ZGODY, ...pola }) });

describe("POST /cases: walidacja (WORKER-DANE-12)", () => {
  it("niepoprawny JSON to 400, a nie 500", async () => {
    const odp = await zapytaj(bazaD1(), "/cases", { method: "POST", body: "{nie-json" });
    expect(odp.status).toBe(400);
    expect(await odp.json()).toEqual({ error: "Nieprawidłowy JSON" });
  });

  it("ciało inne niż obiekt to 400", async () => {
    for (const cialo of ["null", "[]", '"tekst"', "42"]) {
      expect((await zapytaj(bazaD1(), "/cases", { method: "POST", body: cialo })).status).toBe(400);
    }
  });

  it("ciało powyżej 1 MB odrzucone także bez nagłówka Content-Length", async () => {
    const db = bazaD1();
    const duze = JSON.stringify({ email: "klient@example.com", category: "windykacja", zgody: ZGODY, answers: { opis: "a".repeat(1_100_000) } });
    const odp = await zapytaj(db, "/cases", { method: "POST", body: duze });
    expect(odp.status).toBe(413);
    expect(db.surowa.prepare("SELECT COUNT(*) AS n FROM cases").get()).toEqual({ n: 0 });
  });

  it("adres e-mail jest przycinany i zapisywany małymi literami", async () => {
    const db = bazaD1();
    const odp = await utworz(db, { email: "  Klient.Imie@Example.COM " });
    expect(odp.status).toBe(200);
    expect(db.surowa.prepare("SELECT email FROM cases").get()).toEqual({ email: "klient.imie@example.com" });
  });

  it("kategorie kreatora „spadek” i „konsument” zakładają sprawę (wcześniej 400 „Nieprawidłowa kategoria”)", async () => {
    for (const category of ["spadek", "konsument"]) {
      const db = bazaD1();
      expect((await utworz(db, { category })).status).toBe(200);
      expect(db.surowa.prepare("SELECT category FROM cases").get()).toEqual({ category });
    }
    expect((await utworz(bazaD1(), { category: "nieznana" })).status).toBe(400);
  });

  it("e-mail nie będący tekstem to 400", async () => {
    for (const email of [5, null, ["a@b.pl"], { a: 1 }]) {
      expect((await utworz(bazaD1(), { email })).status).toBe(400);
    }
  });

  it("odpowiedzi: liczby i wartości logiczne zamieniane na tekst, null pomijany", async () => {
    const db = bazaD1();
    const odp = await utworz(db, { answers: { kwota: 1200, pilne: true, opis: "Tekst", brak: null } });
    expect(odp.status).toBe(200);
    const zapisane = db.surowa.prepare("SELECT answers FROM cases").get() as { answers: string };
    expect(JSON.parse(zapisane.answers)).toEqual({ kwota: "1200", pilne: "true", opis: "Tekst" });
  });

  it.each([
    ["tablica zamiast obiektu", [1, 2]],
    ["tekst zamiast obiektu", "opis"],
    ["zagnieżdżony obiekt", { a: { b: "c" } }],
    ["tablica jako wartość", { a: ["x"] }],
    ["klucz ze znakami specjalnymi", { "a b<script>": "x" }],
    ["za dużo pytań", Object.fromEntries(Array.from({ length: 201 }, (_, i) => [`q${i}`, "x"]))],
  ])("odpowiedzi: %s to 400 i brak sprawy", async (_opis, answers) => {
    const db = bazaD1();
    expect((await utworz(db, { answers })).status).toBe(400);
    expect(db.surowa.prepare("SELECT COUNT(*) AS n FROM cases").get()).toEqual({ n: 0 });
  });

  it("pojedyncza odpowiedź ponad 50 000 znaków to 413", async () => {
    expect((await utworz(bazaD1(), { answers: { opis: "x".repeat(50_001) } })).status).toBe(413);
  });

  it("brak odpowiedzi jest dozwolony i daje pusty obiekt", async () => {
    const db = bazaD1();
    expect((await utworz(db, {})).status).toBe(200);
    expect(db.surowa.prepare("SELECT answers FROM cases").get()).toEqual({ answers: "{}" });
  });

  it("identyfikatory pytań jak w kreatorze przechodzą walidację", () => {
    const wynik = oczyscOdpowiedzi({ "windykacja.kwota": "100", opis_sprawy: "x", "krok-1": "y" });
    expect(wynik).toEqual({ ok: true, odpowiedzi: { "windykacja.kwota": "100", opis_sprawy: "x", "krok-1": "y" } });
  });
});

describe("POST /files: zawartość pliku zgodna z typem", () => {
  const PDF = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34, 0x0a, 0x25]);
  const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0x0d]);
  const JPG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0x10, 0x4a, 0x46]);
  const ZIP = new Uint8Array([0x50, 0x4b, 0x03, 0x04, 0x14, 0, 0, 0]);
  const OLE = new Uint8Array([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1, 0, 0]);
  const TEKST = new TextEncoder().encode("<html><script>alert(1)</script></html>");

  // Mock R2 z operacjami używanymi przez upload: put, head, list (stronicowany prefiksem) i delete.
  function magazyn() {
    const zapisane: string[] = [];
    const obiekty = new Map<string, number>();
    const FILES = {
      put: async (klucz: string, tresc: ReadableStream) => {
        const bajty = await new Response(tresc).arrayBuffer();
        obiekty.set(klucz, bajty.byteLength);
        zapisane.push(klucz);
      },
      head: async (klucz: string) => (obiekty.has(klucz) ? { key: klucz, size: obiekty.get(klucz) } : null),
      list: async (opcje: { prefix?: string } = {}) => ({
        objects: [...obiekty].filter(([k]) => k.startsWith(opcje.prefix ?? "")).map(([key, size]) => ({ key, size })),
        truncated: false,
      }),
      delete: async (klucz: string | string[]) => {
        for (const k of Array.isArray(klucz) ? klucz : [klucz]) obiekty.delete(k);
      },
    } as unknown as R2Bucket;
    return { FILES, zapisane, obiekty };
  }

  async function wyslij(db: BazaTestowa, id: string, bajty: Uint8Array, typ: string, nazwa = "dokument.pdf") {
    const { FILES, zapisane } = magazyn();
    const formularz = new FormData();
    formularz.append("file", new File([bajty], nazwa, { type: typ }));
    formularz.append("caseId", id);
    const odp = await zapytaj(db, "/files", { method: "POST", body: formularz }, { FILES });
    return { odp, zapisane };
  }

  it.each([
    ["application/pdf", PDF], ["image/png", PNG], ["image/jpeg", JPG],
    ["application/vnd.openxmlformats-officedocument.wordprocessingml.document", ZIP], ["application/msword", OLE],
  ])("plik typu %s z właściwą sygnaturą jest przyjęty i dopisany do sprawy", async (typ, bajty) => {
    const db = bazaD1();
    const id = dodajSprawe(db, { status: "pending", file_keys: "[]" });
    const { odp, zapisane } = await wyslij(db, id, bajty, typ);
    expect(odp.status).toBe(200);
    expect(zapisane).toHaveLength(1);
    const sprawa = db.surowa.prepare("SELECT file_keys FROM cases WHERE id = ?").get(id) as { file_keys: string };
    expect(JSON.parse(sprawa.file_keys)).toEqual(zapisane);
  });

  it.each([
    ["HTML podpisany jako PDF", TEKST, "application/pdf"],
    ["PNG podpisany jako PDF", PNG, "application/pdf"],
    ["PDF podpisany jako JPEG", PDF, "image/jpeg"],
    ["plik z samymi zerami", new Uint8Array(32), "image/png"],
    ["zbyt krótki plik", new Uint8Array([0x25, 0x50]), "application/pdf"],
  ])("%s jest odrzucony (400) i nie trafia do R2", async (_opis, bajty, typ) => {
    const db = bazaD1();
    const id = dodajSprawe(db, { status: "pending", file_keys: "[]" });
    const { odp, zapisane } = await wyslij(db, id, bajty, typ);
    expect(odp.status).toBe(400);
    expect(zapisane).toEqual([]);
    expect(db.surowa.prepare("SELECT file_keys FROM cases WHERE id = ?").get(id)).toEqual({ file_keys: "[]" });
  });

  it("przy PLIKI_WYMAGAJA_TOKENU=1 plik przyjmuje tylko z tokenem sprawy (porównanie stałoczasowe)", async () => {
    const db = bazaD1();
    const id = dodajSprawe(db, { status: "pending", file_keys: "[]", access_token: "token-dostepu" });
    const { FILES, zapisane } = magazyn();
    const wyslijZ = async (token?: string) => {
      const formularz = new FormData();
      formularz.append("file", new File([PDF], "a.pdf", { type: "application/pdf" }));
      formularz.append("caseId", id);
      if (token !== undefined) formularz.append("accessToken", token);
      return (await zapytaj(db, "/files", { method: "POST", body: formularz }, { FILES, PLIKI_WYMAGAJA_TOKENU: "1" })).status;
    };
    expect(await wyslijZ()).toBe(403);
    expect(await wyslijZ("zly-token")).toBe(403);
    expect(await wyslijZ("token-dostepu")).toBe(200);
    expect(zapisane).toHaveLength(1);
  });

  it("przy PLIKI_WYMAGAJA_TOKENU=1 sprawa bez tokenu (zanonimizowana) nie przyjmuje pliku", async () => {
    const db = bazaD1();
    const id = dodajSprawe(db, { status: "pending", file_keys: "[]", access_token: null });
    const { FILES, zapisane } = magazyn();
    const formularz = new FormData();
    formularz.append("file", new File([PDF], "a.pdf", { type: "application/pdf" }));
    formularz.append("caseId", id);
    formularz.append("accessToken", "dowolny");
    const odp = await zapytaj(db, "/files", { method: "POST", body: formularz }, { FILES, PLIKI_WYMAGAJA_TOKENU: "1" });
    expect(odp.status).toBe(403);
    expect(zapisane).toEqual([]);
  });

  it("brak limitu sumy rozmiarów: pliki już zapisane w R2 (także spoza file_keys) nie blokują kolejnego", async () => {
    const db = bazaD1();
    const id = dodajSprawe(db, { status: "pending", file_keys: "[]" });
    const { FILES, obiekty } = magazyn();
    // Dawniej obiekt zbliżony do 60 MB powodował 413; teraz limit sumy nie istnieje (rejestr § 14 pkt 1).
    obiekty.set(`${id}/stary-plik.pdf`, 60 * 1024 * 1024 - 5);
    const formularz = new FormData();
    formularz.append("file", new File([PDF], "a.pdf", { type: "application/pdf" }));
    formularz.append("caseId", id);
    const odp = await zapytaj(db, "/files", { method: "POST", body: formularz }, { FILES });
    expect(odp.status).toBe(200);
  });

  it("brak limitu liczby plików: dwanaście kolejnych plików zgłoszenia jest przyjętych", async () => {
    const db = bazaD1();
    const id = dodajSprawe(db, { status: "pending", file_keys: "[]" });
    for (let i = 0; i < 12; i++) {
      const { odp } = await wyslij(db, id, PDF, "application/pdf", `dokument-${i}.pdf`);
      expect(odp.status).toBe(200);
    }
    const sprawa = db.surowa.prepare("SELECT file_keys FROM cases WHERE id = ?").get(id) as { file_keys: string };
    expect(JSON.parse(sprawa.file_keys)).toHaveLength(12);
  });

  it("limit 20 MB na plik z rejestru zostaje", async () => {
    const db = bazaD1();
    const id = dodajSprawe(db, { status: "pending", file_keys: "[]" });
    const za_duzy = new Uint8Array(20 * 1024 * 1024 + 1);
    za_duzy.set(PDF);
    expect((await wyslij(db, id, za_duzy, "application/pdf")).odp.status).toBe(413);
  });

  it("niedozwolony typ MIME nadal jest odrzucany", async () => {
    const db = bazaD1();
    const id = dodajSprawe(db, { status: "pending", file_keys: "[]" });
    expect((await wyslij(db, id, TEKST, "text/html", "x.html")).odp.status).toBe(400);
  });

  it("PDF z kilkoma bajtami śmieci przed nagłówkiem (BOM, nowe linie) jest przyjęty", () => {
    const zeSmieciami = new Uint8Array([0xef, 0xbb, 0xbf, 0x0a, 0x0d, ...PDF]);
    expect(zawartoscZgodnaZTypem("application/pdf", zeSmieciami)).toBe(true);
    // Śmieci przed sygnaturą nie dotyczą obrazów i dokumentów Word.
    expect(zawartoscZgodnaZTypem("image/png", new Uint8Array([0x0a, ...PNG]))).toBe(false);
  });

  it("zawartoscZgodnaZTypem: nieznany typ nigdy nie jest zgodny", () => {
    expect(zawartoscZgodnaZTypem("application/zip", ZIP)).toBe(false);
    expect(zawartoscZgodnaZTypem("application/pdf", PDF)).toBe(true);
  });
});
