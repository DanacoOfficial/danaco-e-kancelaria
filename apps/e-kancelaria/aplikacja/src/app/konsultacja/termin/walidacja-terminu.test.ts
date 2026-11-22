// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { describe, expect, it } from "vitest";
import { bladFormularzaTerminu, nazwaFormy, terminyDoWyslania } from "./walidacja-terminu";

const TERAZ = Date.parse("2026-10-19T10:00:00Z");
const PRZYSZLY = "2026-10-25T12:00";

describe("walidacja terminu konsultacji", () => {
  it("forma pisemna nie wymaga terminu ani telefonu", () => {
    expect(bladFormularzaTerminu({ terminy: ["", "", ""], forma: "pisemna", telefon: "" }, TERAZ)).toBeNull();
  });

  it("telefon wymaga numeru z co najmniej 9 cyframi", () => {
    expect(bladFormularzaTerminu({ terminy: [PRZYSZLY], forma: "telefon", telefon: "123" }, TERAZ)).toMatch(/telefonu/);
    expect(bladFormularzaTerminu({ terminy: [PRZYSZLY], forma: "telefon", telefon: "+48 600 100 200" }, TERAZ)).toBeNull();
  });

  it("rozmowa telefoniczna i wideo wymagają przyszłego terminu", () => {
    expect(bladFormularzaTerminu({ terminy: ["", "", ""], forma: "wideo", telefon: "" }, TERAZ)).toMatch(/termin/);
    expect(bladFormularzaTerminu({ terminy: ["2020-01-01T10:00"], forma: "wideo", telefon: "" }, TERAZ)).toMatch(/termin/);
    expect(bladFormularzaTerminu({ terminy: [PRZYSZLY], forma: "wideo", telefon: "" }, TERAZ)).toBeNull();
  });

  it("nieznana forma jest odrzucona", () => {
    expect(bladFormularzaTerminu({ terminy: [PRZYSZLY], forma: "gołąb", telefon: "" }, TERAZ)).toMatch(/formę/);
  });

  it("do wysłania trafiają tylko poprawne przyszłe terminy, maksymalnie trzy", () => {
    expect(terminyDoWyslania(["", "błąd", "2020-01-01T10:00"], TERAZ)).toEqual([]);
    expect(terminyDoWyslania([PRZYSZLY, "2026-10-26T12:00", "2026-10-27T12:00", "2026-10-28T12:00"], TERAZ)).toHaveLength(3);
  });

  it("forma wyświetlana jest nazwą, nie identyfikatorem", () => {
    expect(nazwaFormy("telefon")).toBe("Telefoniczna");
    expect(nazwaFormy(null)).toBe("");
  });
});
