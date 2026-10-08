import { describe, expect, it } from "vitest";
import { brakiZakresu, opisBrakow } from "./braki-zakresu";

describe("braki zakresu pakietu (ARCH-01)", () => {
  it("czyta tablicę braków z metadanych silnika", () => {
    expect(brakiZakresu(["pismo", "mapa", 3, ""])).toEqual(["pismo", "mapa"]);
    expect(brakiZakresu(undefined)).toEqual([]);
    expect(brakiZakresu("pismo")).toEqual([]);
  });

  it("opisuje braki po polsku, nieznany klucz czytelnie", () => {
    expect(opisBrakow(["pismo", "mapa", "nowy_element"])).toBe("pismo procesowe, mapa sprawy, nowy element");
  });

  it("rozpoznaje braki kontroli realizacji: drugi przebieg i audyt", () => {
    expect(opisBrakow(brakiZakresu(["drugi_przebieg", "audyt"]))).toBe("dodatkowy przebieg analizy, kontrola jakości");
  });
});
