import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

// SALES-05: lejek formularza B2B (start, sukces po potwierdzeniu zaplecza, błąd) bez danych osobowych.
// Białą listę Workera pilnuje worker/test/lejek.test.ts (każde trackFunnel ma wpis w ZDARZENIA_PRZEGLADARKI).
const zrodlo = readFileSync(join(__dirname, "ContactB2BForm.tsx"), "utf8");
const wywolania = [...zrodlo.matchAll(/trackFunnel\("(kontakt_firmowy_\w+)", (\{[^}]*\})\)/g)];

describe("zdarzenia formularza B2B", () => {
  it("start, wysłanie i błąd idą przez trackFunnel (zgoda analityczna i atrybucja źródła)", () => {
    expect(wywolania.map((m) => m[1]).sort()).toEqual(["kontakt_firmowy_blad", "kontakt_firmowy_start", "kontakt_firmowy_wyslany"]);
  });

  it("niosą tylko rodzaj formularza i kod błędu, bez treści pól", () => {
    for (const [, , props] of wywolania) expect(props).toMatch(/^\{ typ: type(, kod)? \}$/);
  });

  it("wysłanie liczy się dopiero po odpowiedzi zaplecza 2xx", () => {
    const poSprawdzeniu = zrodlo.indexOf("if (!res.ok)");
    expect(poSprawdzeniu).toBeGreaterThan(0);
    expect(zrodlo.indexOf('trackFunnel("kontakt_firmowy_wyslany"')).toBeGreaterThan(poSprawdzeniu);
  });
});
