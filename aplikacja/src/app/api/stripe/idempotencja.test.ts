import { describe, expect, it } from "vitest";
import { kluczIdempotencji } from "./idempotencja";

describe("kluczIdempotencji", () => {
  const p = new URLSearchParams({ mode: "payment", "metadata[caseId]": "x" });
  const dzien = Date.UTC(2026, 9, 8, 10);

  it("jest stały dla tych samych parametrów w ciągu doby UTC", () => {
    expect(kluczIdempotencji("sprawa", p, dzien)).toBe(kluczIdempotencji("sprawa", new URLSearchParams(p), dzien + 3_600_000));
  });

  it("zmienia się z parametrami, rodzajem i dniem", () => {
    const inny = new URLSearchParams(p);
    inny.set("metadata[caseId]", "y");
    const bazowy = kluczIdempotencji("sprawa", p, dzien);
    expect(kluczIdempotencji("sprawa", inny, dzien)).not.toBe(bazowy);
    expect(kluczIdempotencji("produkt", p, dzien)).not.toBe(bazowy);
    expect(kluczIdempotencji("sprawa", p, dzien + 86_400_000)).not.toBe(bazowy);
  });
});
