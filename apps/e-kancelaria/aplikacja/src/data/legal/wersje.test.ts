import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { WERSJE_DOKUMENTOW, PLIKI_DOKUMENTOW } from "./wersje";
import { legalContent } from "./content";
import { wersjaDokumentow } from "@/lib/zgody";

const KATALOG_MD = join(__dirname, "md");

function dataObowiazywania(tresc: string): string | null {
  const m = tresc.match(/Obowiązuje od:\s*(\d{2})\.(\d{2})\.(\d{4})/);
  return m ? `${m[3]}-${m[2]}-${m[1]}` : null;
}

describe("Wersje dokumentów zapisywane ze zgodami", () => {
  for (const [nazwa, data] of Object.entries(WERSJE_DOKUMENTOW)) {
    it(`${nazwa}: data zgodna z „Obowiązuje od” w pliku md`, () => {
      const plik = PLIKI_DOKUMENTOW[nazwa as keyof typeof WERSJE_DOKUMENTOW];
      const tresc = readFileSync(join(KATALOG_MD, plik), "utf8");
      expect(dataObowiazywania(tresc)).toBe(data);
    });
  }

  it("content.ts jest wygenerowany z aktualnych plików md", () => {
    for (const plik of Object.values(PLIKI_DOKUMENTOW)) {
      const klucz = plik.replace(/\.md$/, "");
      const tresc = readFileSync(join(KATALOG_MD, plik), "utf8");
      expect(legalContent[klucz]).toBe(tresc);
    }
  });

  it("format wersji przyjmowany przez Worker", () => {
    expect(wersjaDokumentow()).toMatch(/^[a-z-]+:\d{4}-\d{2}-\d{2}(;[a-z-]+:\d{4}-\d{2}-\d{2}){0,9}$/);
  });
});
