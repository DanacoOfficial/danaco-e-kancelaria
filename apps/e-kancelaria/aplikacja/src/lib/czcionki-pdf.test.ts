// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { readFileSync } from "fs";
import path from "path";
import { afterEach, describe, expect, it, vi } from "vitest";

// Produkcja (danaco-server) nie ma /usr/share/fonts/truetype/dejavu — PDF musi
// działać na czcionkach z repozytorium, niezależnie od systemu.
describe("czcionki PDF", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("kopia DejaVu jest w repozytorium (assets/fonts)", () => {
    for (const plik of ["DejaVuSans.ttf", "DejaVuSans-Bold.ttf"]) {
      const dane = readFileSync(path.join(process.cwd(), "assets", "fonts", plik));
      expect(dane.length).toBeGreaterThan(500_000);
    }
  });

  it("pierwszeństwo ma katalog z repozytorium, nie systemowy", async () => {
    const { katalogiCzcionek } = await import("./czcionki-pdf");
    const katalogi = katalogiCzcionek();
    expect(katalogi[0]).toBe(path.join(process.cwd(), "assets", "fonts"));
    expect(katalogi.indexOf("/usr/share/fonts/truetype/dejavu")).toBe(katalogi.length - 1);
  });

  it("niepoprawny katalog z env przechodzi na kopię z repozytorium", async () => {
    vi.stubEnv("CZCIONKI_PDF_KATALOG", "/nie/ma/takiego/katalogu");
    const { czcionkiPdf } = await import("./czcionki-pdf");
    const czcionki = await czcionkiPdf();
    const wzor = readFileSync(path.join(process.cwd(), "assets", "fonts", "DejaVuSans.ttf"));
    expect(Buffer.from(czcionki.zwykla).equals(wzor)).toBe(true);
  });
});
