import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

// Decyzja właściciela z 09.10.2026: pomoc pro bono uznaniowa, rozpatrywana indywidualnie przez support.
const SRC = join(__dirname, "..", "..");
const zrodlo = (plik: string) => readFileSync(join(SRC, plik), "utf8");

const PROGI_I_KRYTERIA = /zł\/mc|MOPS|MOPR|PUP|500\+|próg|1-for-1|× ?\d+ pakiet|Enterprise = \d|Pierwsza pomoc prawna/i;

describe("pomoc pro bono", () => {
  it("strona kieruje prośby do supportu i opisuje pomoc jako uznaniową", () => {
    const strona = zrodlo("app/pro-bono/page.tsx");
    expect(strona).toContain("support@e-kancelaria.app");
    expect(strona).toMatch(/uznaniow/);
    expect(strona).toMatch(/indywidualnie/);
  });

  it("strona i odsyłacze nie zawierają progów dochodowych ani automatycznych kryteriów", () => {
    for (const plik of ["app/pro-bono/page.tsx", "app/wkrotce/page.tsx", "app/dla-mediow/page.tsx", "components/layout/Footer.tsx", "app/mapa-strony/page.tsx"]) {
      const bledy = zrodlo(plik).split("\n").filter((l) => /pro.?bono/i.test(l) && PROGI_I_KRYTERIA.test(l));
      expect(bledy, plik).toEqual([]);
    }
    expect(zrodlo("app/pro-bono/page.tsx")).not.toMatch(PROGI_I_KRYTERIA);
  });
});
