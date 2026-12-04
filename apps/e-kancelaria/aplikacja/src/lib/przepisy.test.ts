// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { afterEach, describe, expect, it, vi } from "vitest";
import { DOCZYT_ROWNOLEGLE, LIMIT_SZUKAJ_MS, LIMIT_SZYBKI_MS, dopasujKomentarz, materialOmowienia, szukajWBazie } from "./przepisy";

afterEach(() => {
  vi.unstubAllGlobals();
});

const odp = (dane: unknown) => new Response(JSON.stringify({ ok: true, dane }), { status: 200 });

function trafienia(zakres: string): Record<string, unknown>[] {
  if (zakres === "przepisy") return [1, 2, 3, 4].map((n) => ({ akt_skrot: `A${n}`, numer: String(n), migawka: "m" }));
  if (zakres === "orzecznictwo") return [1, 2, 3, 4].map((n) => ({ _id: n, sygnatura: `I C ${n}/20`, migawka: "m" }));
  if (zakres === "komentarze") return [1, 2, 3].map((n) => ({ kodeks: `K${n}`, numer_artykulu: String(n), autor: "Autor A", migawka: "m" }));
  return [];
}

describe("doczyt pełnych treści wyników", () => {
  it("jedna strona wyników nie przekracza czterech żądań naraz do proxy", async () => {
    let wToku = 0;
    let szczyt = 0;
    vi.stubGlobal("fetch", vi.fn(async (adres: string, init: RequestInit) => {
      const cialo = JSON.parse(String(init.body));
      if (adres.endsWith("/szukaj")) return odp({ scalone: trafienia(cialo.zakres) });
      wToku++;
      szczyt = Math.max(szczyt, wToku);
      await new Promise((r) => setTimeout(r, 15));
      wToku--;
      if (adres.endsWith("/komentarz")) return odp({ komentarze: [{ autor: "Autor A", tresc: "pełna treść" }] });
      return odp({ znaleziono: true, teza: "teza", artykul: { tekst: "brzmienie" } });
    }));

    const wynik = await szukajWBazie("przedawnienie roszczeń", 12);

    expect(wynik?.przepisy).toHaveLength(4);
    expect(wynik?.komentarze.every((k) => k.tresc_pelna === "pełna treść")).toBe(true);
    expect(szczyt).toBeLessThanOrEqual(DOCZYT_ROWNOLEGLE);
  });

  it("komentarz innego autora nie zastępuje treści trafienia ani nie wchodzi do omówienia jako całość", async () => {
    vi.stubGlobal("fetch", vi.fn(async (adres: string, init: RequestInit) => {
      const cialo = JSON.parse(String(init.body));
      if (adres.endsWith("/szukaj")) {
        return odp({ scalone: cialo.zakres === "komentarze" ? [{ kodeks: "KC", numer_artykulu: "118", autor: "Autor A", migawka: "fragment A" }] : [] });
      }
      return odp({ komentarze: [{ autor: "Autor B", tresc: "treść autora B" }] });
    }));

    const wynik = await szukajWBazie("przedawnienie roszczeń", 12, { zakresy: ["komentarze"] });

    expect(wynik?.komentarze[0].tresc_pelna).toBeUndefined();
    expect(wynik?.komentarze[0].brak_pelnej).toBe(true);
    const pozycja = materialOmowienia(wynik!).pozycje[0];
    expect(pozycja.tresc).toBe("fragment A");
    expect(pozycja.calosc).toBe(false);
  });
});

describe("dopasujKomentarz", () => {
  const migawka = "Termin przedawnienia roszczeń majątkowych wynosi sześć lat";
  it("ten sam autor przy innej pisowni odstępów i wielkości liter", () => {
    expect(dopasujKomentarz({ autor: "Jan  Nowak", migawka }, [{ autor: "jan nowak", tresc: "x" }])).toBe("x");
  });

  it("brak autora w trafieniu nie dobiera treści autora podpisanego", () => {
    expect(dopasujKomentarz({ autor: null, migawka }, [{ autor: "Jan Nowak", tresc: "x" }])).toBeNull();
  });

  it("dwa opracowania tego samego autora: wybiera to, które zawiera migawkę; bez rozstrzygnięcia — null", () => {
    const dwa = [
      { autor: "Jan Nowak", tresc: `Wstęp. ${migawka}, chyba że przepis szczególny stanowi inaczej.` },
      { autor: "Jan Nowak", tresc: "Inne opracowanie o czym innym." },
    ];
    expect(dopasujKomentarz({ autor: "Jan Nowak", migawka }, dwa)).toBe(dwa[0].tresc);
    expect(dopasujKomentarz({ autor: "Jan Nowak", migawka: "krótka" }, dwa)).toBeNull();
  });
});

describe("budżet czasu klienta przepisy-proxy", () => {
  it("obejmuje czekanie w kolejce proxy (8 s) i limit API (8 s / 25 s)", () => {
    expect(LIMIT_SZYBKI_MS).toBeGreaterThan((8 + 8) * 1000);
    expect(LIMIT_SZUKAJ_MS).toBeGreaterThan((8 + 25) * 1000);
  });
});
