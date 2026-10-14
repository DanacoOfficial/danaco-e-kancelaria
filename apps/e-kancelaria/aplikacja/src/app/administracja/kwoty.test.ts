import { describe, expect, it } from "vitest";
import { kwota, wplywy } from "./kwoty";

const bezSpacji = (s: string) => s.replace(/\s/g, " ");

describe("kwoty w administracji", () => {
  it("pokazuje walutę płatności, nie zawsze złote", () => {
    expect(bezSpacji(kwota(49, "eur"))).toBe("49 €");
    expect(bezSpacji(kwota(149, "pln"))).toBe("149 zł");
    expect(bezSpacji(kwota(10, "zły kod"))).toBe("10 zł");
  });

  it("wpływy w EUR podaje osobno", () => {
    expect(bezSpacji(wplywy(1490, 98))).toBe("1490 zł + 98 €");
    expect(bezSpacji(wplywy(1490, 0))).toBe("1490 zł");
  });
});
