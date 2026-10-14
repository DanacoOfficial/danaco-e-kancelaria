import { describe, it, expect } from "vitest";
import { SEGMENTY_MAPY, segmentMapy } from "./mapa-witryny";
import { PRIORYTET_INDEKSACJI } from "@/data/priorytet-indeksacji";

const BAZA = "https://e-kancelaria.app";

describe("mapy witryny", () => {
  it("segmenty 0–6, każdy niepusty i bez powtórzeń adresów", async () => {
    expect(SEGMENTY_MAPY).toEqual([0, 1, 2, 3, 4, 5, 6]);
    for (const id of SEGMENTY_MAPY) {
      const wpisy = await segmentMapy(id);
      expect(wpisy.length, `segment ${id}`).toBeGreaterThan(0);
      const adresy = wpisy.map((w) => w.url);
      expect(new Set(adresy).size, `segment ${id}`).toBe(adresy.length);
    }
  });

  it("lastmod każdego wpisu to poprawna data ISO", async () => {
    for (const id of SEGMENTY_MAPY) {
      for (const w of await segmentMapy(id)) {
        expect(Number.isNaN(new Date(w.lastModified as string).getTime()), `${w.url}`).toBe(false);
      }
    }
  });

  it("każdy adres priorytetowy istnieje też w mapie swojej grupy (nie ma martwych adresów)", async () => {
    const inne = new Set<string>();
    for (const id of SEGMENTY_MAPY.filter((i) => i !== 6)) {
      for (const w of await segmentMapy(id)) inne.add(w.url);
    }
    const brakujace = PRIORYTET_INDEKSACJI.filter((s) => !inne.has(`${BAZA}${s}`));
    expect(brakujace).toEqual([]);
  });

  it("mapa priorytetowa trzyma kolejność z danych i nie przekracza 100 adresów", async () => {
    const wpisy = await segmentMapy(6);
    expect(wpisy.map((w) => w.url)).toEqual(PRIORYTET_INDEKSACJI.map((s) => `${BAZA}${s}`));
    expect(wpisy.length).toBeLessThanOrEqual(100);
  });
});
