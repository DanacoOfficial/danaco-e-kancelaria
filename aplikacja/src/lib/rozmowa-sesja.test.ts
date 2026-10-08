import { describe, expect, it } from "vitest";
import { pobierzSesje, utworzSesje } from "./rozmowa-sesja";

describe("sesja rozmowy należy do konta (SEC-06)", () => {
  it("inne konto nie dostaje cudzej sesji i nie przedłuża jej czasu życia", () => {
    const s = utworzSesje("przedawnienie roszczeń", false, "konto-a");
    const dotknieta = s.dotknieta_ms - 1000;
    s.dotknieta_ms = dotknieta;

    expect(pobierzSesje(s.id, "konto-b")).toBeNull();
    expect(pobierzSesje(s.id)).toBeNull();
    expect(s.dotknieta_ms).toBe(dotknieta);

    expect(pobierzSesje(s.id, "konto-a")).toBe(s);
    expect(s.dotknieta_ms).toBeGreaterThan(dotknieta);
  });

  it("nieznany identyfikator daje null", () => {
    expect(pobierzSesje("brak", "konto-a")).toBeNull();
  });
});
