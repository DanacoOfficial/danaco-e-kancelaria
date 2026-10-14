import { describe, expect, it } from "vitest";
import { komunikatStanuKoncowego } from "./stan-sprawy";

describe("Stan sprawy na stronie wyniku", () => {
  it("sprawa po zwrocie płatności kończy odpytywanie komunikatem zamiast 35 minut „analizy”", () => {
    expect(komunikatStanuKoncowego("refunded")).toMatch(/zwrócona/);
  });

  it("stany w toku i oczekiwania na płatność nie kończą odpytywania", () => {
    for (const status of ["pending", "paid", "analyzing"]) expect(komunikatStanuKoncowego(status)).toBeNull();
  });
});
